// Servidor do "Assista e ganhe" do site bnhsz.com.br
// Roda junto com o site na Fly.io. Sem bibliotecas extras: só o Node.
//
// O que ele faz:
//  - de minuto em minuto pergunta à Twitch se o BNH está ao vivo
//  - fica "ouvindo" o chat da live (sem login, só lendo) pra saber quem falou e quem é sub
//  - de 10 em 10 minutos, se o BNH autorizou, baixa a lista de inscritos (subs)
//  - FARM PELA TWITCH: de 5 em 5 minutos, durante a live, pega na Twitch a lista de quem
//    está no chat da live (mesmo calado) e soma os ganhos de quem tem conta no site
//  - ainda aceita o aviso da extensão antiga (quem já tem instalada); as duas formas
//    usam a mesma trava, então ninguém ganha em dobro
//  - DROPS NO CHAT (09/12; 21/12: 3 por hora na Twitch + 3 na Kick, com /api/kick/autorizar): durante a live, drops em horários aleatórios
//    (baús e chaves Madeira..Diamante, baús e chaves de raridade Comum..Mítico, addons do Jester).
//    SORTEIO (22/12): um aviso só, com o comando do drop (muda sempre, ex.: !RW74F3; aparece também no
//    overlay ?overlay=drops). Quem mandar o comando em 60 s concorre e um deles leva.
//    Os avisos saem no chat pela conta do BNH; o item cai no Inventário (supabase/drops-twitch.sql)
//  - EMBLEMAS DO CHAT (14/12): conta as mensagens de cada pessoa no chat durante a live e soma no
//    banco de minuto em minuto (supabase/emblemas-chat.sql); o banco entrega os emblemas Tagarela I..X
//  - ESPECTADORES (16/12): /api/espectadores devolve quantas pessoas assistem na Twitch e na Kick
//    (overlay ?overlay=espectadores). Busca de 30 em 30 s, só enquanto o overlay estiver aberto em algum lugar.
//
// Variáveis (ficam nos "Secrets" da Fly, nunca no código):
//  SUPABASE_SECRET       chave secreta do Supabase (sb_secret_...)
//  TWITCH_CLIENT_ID      do app "bnhsz-robo" na Twitch
//  TWITCH_CLIENT_SECRET  do app "bnhsz-robo" na Twitch
//  EXT_SEGREDO           frase aleatória usada pra assinar o "crachá" da extensão
//  KICK_CLIENT_ID        do app do BNH no painel de desenvolvedor da Kick (kick.com/settings/developer)
//  KICK_CLIENT_SECRET    do mesmo app da Kick (sem as duas, o overlay mostra só a Twitch)

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import * as chatBnh from './chat-unificado.mjs'; // 24/12: página bnhsz.com.br/chat/ (chat Twitch + Kick e eventos)

const PORTA = Number(process.env.PORTA || 3000);
const CANAL = (process.env.CANAL || 'bnhsz').toLowerCase();
const SITE = process.env.SITE || 'https://bnhsz.com.br';
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://gsjecjeozodbcxontbsr.supabase.co';
const SUPABASE_PUBLICA = process.env.SUPABASE_PUBLICA || 'sb_publishable_owJ1aRu5gNC-ck2hW4EbCw_2Cro075_';
const SUPABASE_SECRET = process.env.SUPABASE_SECRET || '';
const TWITCH_ID = process.env.TWITCH_CLIENT_ID || '';
const TWITCH_SEGREDO = process.env.TWITCH_CLIENT_SECRET || '';
const EXT_SEGREDO = process.env.EXT_SEGREDO || '';
const KICK_ID = process.env.KICK_CLIENT_ID || '';
const KICK_SEGREDO = process.env.KICK_CLIENT_SECRET || '';
const KICK_CANAL = (process.env.KICK_CANAL || 'bnhsz').toLowerCase();
const PASTA_DADOS = process.env.PASTA_DADOS || '/data';
const ARQ_TWITCH = PASTA_DADOS + '/twitch-bnh.json';
const TESTE = process.env.MODO_TESTE === '1'; // só pra testar sem Twitch/Supabase de verdade

const log = (...a) => console.log(new Date().toISOString(), ...a);

// ---------- estado ----------
const live = { aoVivo: false, id: null, inicio: null, titulo: '', jogo: '', espectadores: 0, conferidoEm: 0 };
const falouEm = new Map();   // twitch_id -> último horário que mandou mensagem
const subsChat = new Map();  // twitch_id -> horário em que vimos o selo de sub no chat
let subs = new Set();        // lista oficial de subs (precisa da autorização do BNH)
let subsAtualizadoEm = 0;
const ultimoAviso = new Map(); // perfil -> horário (trava rápida antes do banco)
const cachePerfil = new Map(); // perfil -> { twitch_id, login, nome, em }
const vistoNoChat = new Map();  // twitch_id -> última vez que apareceu na lista do chat da live
const contouEm = new Map();     // perfil -> última vez que o tempo contou (pelo chat)
const extAtivaEm = new Map();   // perfil -> último sinal da extensão conectada (só diagnóstico: o +1 Point saiu em 22/12)
const EXT_JANELA = 6 * 60000;   // a extensão avisa de 2 em 2 min; sem sinal por 6 min = desligada
const extAtiva = (perfilId) => Date.now() - (extAtivaEm.get(perfilId) || 0) < EXT_JANELA;
const leituraChat = { ok: null, em: 0, total: 0, comConta: 0, contaram: 0, erro: '' };
const ESCOPOS = 'channel:read:subscriptions moderator:read:chatters user:write:chat moderator:manage:announcements moderator:read:followers channel:read:redemptions moderator:manage:banned_users';
// ---------- contador de mensagens (emblemas do chat) ----------
// Só conta durante a live, não conta o BNH nem os robôs, e no máximo 1 mensagem a cada 3 s por pessoa
// (quem floda o chat não sobe de nível mais rápido).
const ROBOS = new Set(['nightbot', 'streamelements', 'streamlabs', 'moobot', 'fossabot', 'wizebot', 'sery_bot', 'soundalerts', 'botrixoficial', 'kofistreambot']);
const INTERVALO_MSG = 3000;
const ultimaContada = new Map(); // twitch_id -> horário da última mensagem que contou
let msgsParaSomar = new Map();   // twitch_id -> { login, n }
export function contarMensagem(id, login, agora = Date.now()) {
  if (!live.aoVivo && !TESTE) return false;
  login = String(login || '').toLowerCase();
  if (!id || login === CANAL || ROBOS.has(login)) return false;
  if (agora - (ultimaContada.get(id) || 0) < INTERVALO_MSG) return false;
  ultimaContada.set(id, agora);
  const c = msgsParaSomar.get(id) || { login, n: 0 };
  c.n++; c.login = login || c.login;
  msgsParaSomar.set(id, c);
  return true;
}
export function mensagensPendentes() { return msgsParaSomar; }
// 24/12: mensagens no chat da Kick (Rankings > Mensagens), mesmas regras, guardadas separadas da Twitch.
// Não contam pros emblemas Tagarela (esses são só do chat da Twitch).
const ultimaContadaKick = new Map(); // kick user_id -> horário da última mensagem que contou
let msgsKickParaSomar = new Map();   // kick user_id -> { login, n }
export function contarMensagemKick(id, login, agora = Date.now()) {
  if (!liveKick.aoVivo && !TESTE) return false;
  login = String(login || '').toLowerCase();
  if (!/^\d+$/.test(id) || login === KICK_CANAL || ROBOS.has(login)) return false;
  if (agora - (ultimaContadaKick.get(id) || 0) < INTERVALO_MSG) return false;
  ultimaContadaKick.set(id, agora);
  const c = msgsKickParaSomar.get(id) || { login, n: 0 };
  c.n++; c.login = login || c.login;
  msgsKickParaSomar.set(id, c);
  return true;
}
export function mensagensKickPendentes() { return msgsKickParaSomar; }
let erroMsgsKick = '';
async function somarMensagensKick() {
  if (!msgsKickParaSomar.size) return;
  const lote = msgsKickParaSomar;
  msgsKickParaSomar = new Map();
  const lista = [...lote].map(([id, c]) => ({ id, login: c.login, n: c.n }));
  try {
    if (!TESTE) await rest('rpc/somar_mensagens_kick', { method: 'POST', body: JSON.stringify({ p_lista: lista }) });
    erroMsgsKick = '';
  } catch (e) {
    if (erroMsgsKick !== e.message) log('erro ao somar mensagens do chat da Kick:', e.message);
    erroMsgsKick = e.message;
    for (const [id, c] of lote) { // devolve pra tentar de novo no próximo minuto
      const d = msgsKickParaSomar.get(id);
      if (d) d.n += c.n; else msgsKickParaSomar.set(id, c);
    }
  }
}
async function somarMensagens() {
  if (!msgsParaSomar.size) return;
  const lote = msgsParaSomar;
  msgsParaSomar = new Map();
  const lista = [...lote].map(([id, c]) => ({ id, login: c.login, n: c.n }));
  try {
    if (!TESTE) await rest('rpc/somar_mensagens_chat', { method: 'POST', body: JSON.stringify({ p_lista: lista }) });
  } catch (e) {
    log('erro ao somar mensagens do chat:', e.message);
    for (const [id, c] of lote) { // devolve pra tentar de novo no próximo minuto
      const d = msgsParaSomar.get(id);
      if (d) d.n += c.n; else msgsParaSomar.set(id, c);
    }
  }
}

// ---------- emblema Cadeira: quem manda !cadeira no chat ganha (uma vez por pessoa) ----------
// Só avisa o banco; não responde nada no chat (o !cadeira já tem resposta de outro bot do BNH).
const cadeiraFeita = new Set(); // twitch_id que o banco já guardou
const cadeiraEnviando = new Set();
export async function registrarCadeira(id, login) {
  login = String(login || '').toLowerCase();
  if (!id || ROBOS.has(login) || cadeiraFeita.has(id) || cadeiraEnviando.has(id)) return false;
  cadeiraEnviando.add(id);
  try {
    if (!TESTE) await rest('rpc/registrar_cadeira', { method: 'POST', body: JSON.stringify({ p_twitch_id: id, p_login: login }) });
    cadeiraFeita.add(id);
    return true;
  } catch (e) {
    log('erro no !cadeira:', e.message); // na próxima vez que a pessoa mandar, tenta de novo
    return false;
  } finally {
    cadeiraEnviando.delete(id);
  }
}

const DROPS_LIGADOS = process.env.DROPS !== '0'; // DROPS=0 nos Secrets da Fly desliga os drops

// ---------- Twitch: chave do app ----------
let tokenApp = null, tokenAppExpira = 0;
async function chaveApp() {
  if (tokenApp && Date.now() < tokenAppExpira - 60000) return tokenApp;
  const r = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: TWITCH_ID, client_secret: TWITCH_SEGREDO, grant_type: 'client_credentials' }),
  });
  if (!r.ok) throw new Error('twitch token app ' + r.status);
  const j = await r.json();
  tokenApp = j.access_token; tokenAppExpira = Date.now() + j.expires_in * 1000;
  return tokenApp;
}

async function helix(caminho, token) {
  const r = await fetch('https://api.twitch.tv/helix/' + caminho, {
    headers: { 'Client-Id': TWITCH_ID, Authorization: 'Bearer ' + token },
  });
  if (!r.ok) throw new Error('helix ' + caminho.split('?')[0] + ' ' + r.status);
  return r.json();
}

// ---------- a mesma live, mesmo se ela cair ----------
// Cada live vira UMA linha no extrato (uma da Twitch e uma da Kick), que vai somando pelo id da live.
// Se a transmissão cai e volta, a Twitch e a Kick dão um id novo; aqui, voltando em até 30 min,
// continua valendo o id de antes (guardado em /data/lives.json, pra sobreviver a uma publicação do site).
const ARQ_LIVES = PASTA_DADOS + '/lives.json';
const LIVE_VOLTA = 30 * 60000;
let livesGuardadas = null;
export function mesmaLive(plat, real, inicio, agora = Date.now()) {
  if (!livesGuardadas) { try { livesGuardadas = JSON.parse(fs.readFileSync(ARQ_LIVES, 'utf8')) || {}; } catch { livesGuardadas = {}; } }
  let g = livesGuardadas[plat];
  if (!g || (g.real !== real && agora - g.visto > LIVE_VOLTA)) g = { id: real, inicio };
  else if (g.real !== real) log('live da ' + plat + ' voltou: ' + real + ' continua como ' + g.id);
  livesGuardadas[plat] = { ...g, real, visto: agora };
  try { fs.mkdirSync(PASTA_DADOS, { recursive: true }); fs.writeFileSync(ARQ_LIVES, JSON.stringify(livesGuardadas)); }
  catch (e) { log('erro ao guardar a live:', e.message); }
  return { id: g.id, inicio: g.inicio };
}

// ---------- está ao vivo? ----------
async function conferirLive() {
  if (TESTE) { Object.assign(live, { aoVivo: true, id: 'teste-1', inicio: new Date().toISOString(), titulo: 'Live de teste', conferidoEm: Date.now() }); return; }
  if (!TWITCH_ID || !TWITCH_SEGREDO) return;
  try {
    const j = await helix('streams?user_login=' + CANAL, await chaveApp());
    const s = j.data && j.data[0];
    const antes = live.aoVivo;
    if (s && s.type === 'live') {
      Object.assign(live, { aoVivo: true, ...mesmaLive('twitch', s.id, s.started_at), titulo: s.title, jogo: s.game_name, espectadores: s.viewer_count });
    } else {
      Object.assign(live, { aoVivo: false, espectadores: 0 });
    }
    live.conferidoEm = Date.now();
    if (antes !== live.aoVivo) log(live.aoVivo ? 'LIVE COMEÇOU ' + live.id : 'live terminou');
  } catch (e) { log('erro ao conferir live:', e.message); }
}

// ---------- espectadores na Twitch e na Kick (overlay ?overlay=espectadores) ----------
// API oficial da Kick (docs.kick.com): chave do app em id.kick.com/oauth/token (client_credentials)
// e GET api.kick.com/public/v1/channels?slug=<canal> -> data[0].stream.{is_live, viewer_count}.
// Só busca enquanto alguém (o OBS) pediu /api/espectadores nos últimos 5 min; cada plataforma é
// independente: se uma falhar, a outra continua aparecendo.
const ESPECT_INTERVALO = 30000;
const espect = {
  twitch: { aoVivo: false, espectadores: 0, ok: null, erro: '', okEm: 0 },
  kick: { aoVivo: false, espectadores: 0, ok: null, erro: '', okEm: 0 },
  em: 0, pedidoEm: 0, buscando: null,
};
let tokenKick = null, tokenKickExpira = 0;
async function chaveKick() {
  if (tokenKick && Date.now() < tokenKickExpira - 60000) return tokenKick;
  const r = await fetch('https://id.kick.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: KICK_ID, client_secret: KICK_SEGREDO, grant_type: 'client_credentials' }),
  });
  if (!r.ok) throw new Error('kick token app ' + r.status);
  const j = await r.json();
  tokenKick = j.access_token; tokenKickExpira = Date.now() + (Number(j.expires_in) || 3600) * 1000;
  return tokenKick;
}
async function espectTwitch() {
  if (!TWITCH_ID || !TWITCH_SEGREDO) throw new Error('twitch não configurada');
  const j = await helix('streams?user_login=' + CANAL, await chaveApp());
  const s = j.data && j.data[0];
  return s && s.type === 'live' ? { aoVivo: true, espectadores: s.viewer_count || 0 } : { aoVivo: false, espectadores: 0 };
}
async function espectKick() {
  if (!KICK_ID || !KICK_SEGREDO) throw new Error('kick não configurada');
  const pedir = async () => fetch('https://api.kick.com/public/v1/channels?slug=' + encodeURIComponent(KICK_CANAL), {
    headers: { Authorization: 'Bearer ' + await chaveKick(), Accept: 'application/json' },
  });
  let r = await pedir();
  if (r.status === 401) { tokenKick = null; r = await pedir(); } // chave venceu antes da hora: pega outra
  if (!r.ok) throw new Error('kick channels ' + r.status);
  const j = await r.json();
  const st = j.data && j.data[0] && j.data[0].stream;
  return st && st.is_live ? { aoVivo: true, espectadores: Number(st.viewer_count) || 0 } : { aoVivo: false, espectadores: 0 };
}
async function buscarEspectadores() {
  if (TESTE) {
    Object.assign(espect.twitch, { aoVivo: true, espectadores: 120 + Math.round(Math.random() * 20), ok: true });
    Object.assign(espect.kick, { aoVivo: true, espectadores: 40 + Math.round(Math.random() * 10), ok: true });
    espect.em = Date.now(); return;
  }
  const [t, k] = await Promise.allSettled([espectTwitch(), espectKick()]);
  for (const [nome, r] of [['twitch', t], ['kick', k]]) {
    const e = espect[nome];
    if (r.status === 'fulfilled') Object.assign(e, r.value, { ok: true, erro: '', okEm: Date.now() });
    else {
      if (e.erro !== r.reason.message && !/não configurada/.test(r.reason.message)) log('erro espectadores ' + nome + ':', r.reason.message);
      e.erro = r.reason.message;
      // uma falha isolada não zera o número: segura o último valor por até 2 min
      if (!e.okEm || Date.now() - e.okEm > 2 * 60000) Object.assign(e, { aoVivo: false, espectadores: 0, ok: false });
    }
  }
  espect.em = Date.now();
}
function cuidarDosEspectadores(forcar) {
  if (!forcar && Date.now() - espect.pedidoEm > 5 * 60000) return null; // ninguém olhando: não busca
  if (espect.buscando) return espect.buscando;
  if (Date.now() - espect.em < ESPECT_INTERVALO - 2000) return null;
  espect.buscando = buscarEspectadores().catch((e) => log('erro espectadores:', e.message)).finally(() => { espect.buscando = null; });
  return espect.buscando;
}
export async function espectadoresAgora() {
  const primeira = !espect.pedidoEm || Date.now() - espect.pedidoEm > 5 * 60000;
  espect.pedidoEm = Date.now();
  if (primeira || !espect.em) await cuidarDosEspectadores(true); // overlay acabou de abrir: busca na hora
  const parte = (e, configurada) => ({ aoVivo: e.aoVivo, espectadores: e.aoVivo ? e.espectadores : 0, ok: e.ok !== false, configurada });
  const twitch = parte(espect.twitch, !!(TWITCH_ID && TWITCH_SEGREDO) || TESTE);
  const kick = parte(espect.kick, !!(KICK_ID && KICK_SEGREDO) || TESTE);
  return { twitch, kick, total: twitch.espectadores + kick.espectadores, atualizado_ha_seg: espect.em ? Math.round((Date.now() - espect.em) / 1000) : null };
}

// ---------- chat (leitura anônima) ----------
let ws = null, wsTentativas = 0;
function ligarChat() {
  if (TESTE) return;
  try { ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443'); } catch (e) { return setTimeout(ligarChat, 15000); }
  ws.onopen = () => {
    wsTentativas = 0;
    ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands'); // commands: sem isso os anúncios (USERNOTICE) não chegam
    ws.send('PASS SCHMOOPIIE');
    ws.send('NICK justinfan' + Math.floor(10000 + Math.random() * 80000));
    ws.send('JOIN #' + CANAL);
    log('chat conectado');
  };
  ws.onmessage = (ev) => {
    for (const linha of String(ev.data).split('\r\n')) {
      if (!linha) continue;
      if (linha.startsWith('PING')) { ws.send('PONG :tmi.twitch.tv'); continue; }
      try { chatBnh.feedTwitch(linha); } catch (e) { log('erro no chat do BNH (Twitch):', e.message); }
      if (linha.includes(' PRIVMSG #')) lerMensagem(linha);
    }
  };
  ws.onclose = () => {
    wsTentativas++;
    const espera = Math.min(60000, 2000 * wsTentativas);
    log('chat caiu, religando em', espera / 1000, 's');
    setTimeout(ligarChat, espera);
  };
  ws.onerror = () => {};
}

export function lerMensagem(linha) {
  if (!linha.startsWith('@')) return;
  const tags = {};
  for (const par of linha.slice(1, linha.indexOf(' ')).split(';')) {
    const i = par.indexOf('=');
    tags[par.slice(0, i)] = par.slice(i + 1);
  }
  const id = tags['user-id'];
  if (!id) return;
  falouEm.set(id, Date.now());
  const prefixo = /^\S+ :([^!\s]+)!/.exec(linha); // ":login!login@login.tmi.twitch.tv PRIVMSG ..."
  contarMensagem(id, (prefixo && prefixo[1]) || tags['display-name'] || '');
  const ini = linha.indexOf(' PRIVMSG #');
  const doisPontos = ini >= 0 ? linha.indexOf(' :', ini) : -1;
  const texto = doisPontos >= 0 ? linha.slice(doisPontos + 2).trim() : '';
  participarDoDrop(texto, id, tags['display-name'] || '');
  if (/^!cadeira\b/i.test(texto)) registrarCadeira(id, (prefixo && prefixo[1]) || tags['display-name'] || '');
  const selos = (tags['badges'] || '') + ',' + (tags['badge-info'] || '');
  if (/(^|,)(subscriber|founder)\//.test(selos)) subsChat.set(id, Date.now());
}

// ---------- lista de subs (com autorização do BNH) ----------
function lerAutorizacao() {
  try { return JSON.parse(fs.readFileSync(ARQ_TWITCH, 'utf8')); } catch { return null; }
}
function salvarAutorizacao(dados) {
  fs.mkdirSync(PASTA_DADOS, { recursive: true });
  fs.writeFileSync(ARQ_TWITCH, JSON.stringify(dados), { mode: 0o600 });
}
async function chaveBnh() {
  const a = lerAutorizacao();
  if (!a) return null;
  if (a.access_token && Date.now() < (a.expira || 0) - 60000) return a;
  const r = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: TWITCH_ID, client_secret: TWITCH_SEGREDO, grant_type: 'refresh_token', refresh_token: a.refresh_token }),
  });
  if (!r.ok) { log('autorização do BNH expirou (' + r.status + '), precisa autorizar de novo'); return null; }
  const j = await r.json();
  const novo = { ...a, access_token: j.access_token, refresh_token: j.refresh_token || a.refresh_token, expira: Date.now() + j.expires_in * 1000 };
  salvarAutorizacao(novo);
  return novo;
}
async function atualizarSubs() {
  if (TESTE || !live.aoVivo) return;
  try {
    const a = await chaveBnh();
    if (!a) return;
    const nova = new Set();
    let cursor = '';
    for (let pag = 0; pag < 100; pag++) {
      const j = await helix('subscriptions?broadcaster_id=' + a.user_id + '&first=100' + (cursor ? '&after=' + cursor : ''), a.access_token);
      for (const s of j.data || []) if (s.user_id !== a.user_id) nova.add(s.user_id);
      cursor = j.pagination && j.pagination.cursor;
      if (!cursor) break;
    }
    subs = nova; subsAtualizadoEm = Date.now();
    log('subs atualizados:', subs.size);
  } catch (e) { log('erro ao baixar subs:', e.message); }
}
function ehSub(twitchId) {
  if (subs.has(twitchId)) return true;
  const visto = subsChat.get(twitchId);
  return !!visto && Date.now() - visto < 12 * 3600 * 1000;
}

// ---------- farm pela Twitch: quem está no chat da live ----------
async function listaDoChat() {
  const a = await chaveBnh();
  if (!a) throw new Error('o BNH ainda não autorizou');
  const ids = new Set();
  let cursor = '';
  for (let pag = 0; pag < 100; pag++) {
    const j = await helix('chat/chatters?broadcaster_id=' + a.user_id + '&moderator_id=' + a.user_id + '&first=1000' + (cursor ? '&after=' + cursor : ''), a.access_token);
    for (const c of j.data || []) ids.add(c.user_id);
    cursor = j.pagination && j.pagination.cursor;
    if (!cursor) break;
  }
  return ids;
}
let farmRodando = false;
export async function farmarPeloChat(lerLista = listaDoChat) {
  if (farmRodando || !live.aoVivo || !live.id) return;
  farmRodando = true;
  try {
    const agora = Date.now();
    let ids = new Set();
    try {
      ids = await lerLista();
      Object.assign(leituraChat, { ok: true, em: agora, total: ids.size, erro: '' });
    } catch (e) {
      Object.assign(leituraChat, { ok: false, em: agora, total: 0, erro: e.message });
      log('erro ao ler quem está no chat:', e.message, /40[13]/.test(e.message) ? '(o BNH precisa autorizar de novo em /api/twitch/autorizar)' : '');
    }
    // quem mandou mensagem nos últimos minutos também conta (a lista da Twitch às vezes atrasa)
    for (const [id, t] of falouEm) if (agora - t < 6 * 60000) ids.add(id);
    for (const id of ids) vistoNoChat.set(id, agora);
    if (!ids.size) return;
    // de quem está no chat, quem tem conta no site?
    const lista = [...ids].filter((id) => /^\d+$/.test(id));
    const contas = [];
    for (let i = 0; i < lista.length; i += 100) {
      if (TESTE) { contas.push(...lista.slice(i, i + 100).map((t) => ({ id: 'perfil-' + t, twitch_id: t }))); continue; }
      const r = await rest('perfis?select=id,twitch_id&twitch_id=in.(' + lista.slice(i, i + 100).join(',') + ')');
      contas.push(...(r || []));
    }
    let contaram = 0;
    // 15/12 (2): em lote: 1 pedido ao banco a cada 25 pessoas (era 1 por pessoa). Cada pedido vira uma linha nos
    // logs do Supabase, e o plano grátis só tem 1 GB de logs por mês. Se a função do lote ainda não existe no banco
    // (supabase/farm-em-lote.sql não rodado), cai no jeito antigo, 1 por pessoa.
    const pendentes = contas.filter((c) => Date.now() - (ultimoAviso.get(c.id) || 0) >= 4.5 * 60000);
    if (await registrarEmLote(pendentes, (c, r) => { if (r.contou !== false) contaram++; contouEm.set(c.id, Date.now()); })) {
      Object.assign(leituraChat, { comConta: contas.length, contaram });
      log('farm pela Twitch (lote):', ids.size, 'no chat,', contas.length, 'com conta no site,', contaram, 'contaram');
      return;
    }
    const fila = contas.slice();
    async function trabalhar() {
      for (let c = fila.shift(); c; c = fila.shift()) {
        const ant = ultimoAviso.get(c.id) || 0;
        if (Date.now() - ant < 4.5 * 60000) continue; // já contou agora há pouco
        ultimoAviso.set(c.id, Date.now());
        const falou = (Date.now() - (falouEm.get(c.twitch_id) || 0)) < 5.5 * 60000;
        try {
          const r = await registrar(c.id, ehSub(c.twitch_id), falou, false); // extensão não dá mais +1 Point (22/12)
          if (r) { if (r.contou !== false) contaram++; contouEm.set(c.id, Date.now()); }
        } catch (e) { ultimoAviso.delete(c.id); log('erro ao registrar (chat):', e.message); }
      }
    }
    // 15/12: 3 de cada vez (eram 8): o Supabase grátis tem pouca memória e caía com a live cheia
    await Promise.all(Array.from({ length: 3 }, trabalhar));
    Object.assign(leituraChat, { comConta: contas.length, contaram });
    log('farm pela Twitch:', ids.size, 'no chat,', contas.length, 'com conta no site,', contaram, 'contaram');
  } catch (e) { log('erro no farm pela Twitch:', e.message); }
  finally { farmRodando = false; }
}

// ---------- FARM NA KICK (21/12) ----------
// A Kick NÃO tem lista de quem está assistindo (a Twitch tem). Então na Kick conta quem:
//  - mandou mensagem no chat da Kick nos últimos minutos, com a conta da Kick ligada no site
//    (o chat chega por webhook da Kick em /api/kick/eventos; precisa ligar o webhook no app da Kick), ou
//  - está com a extensão do BNH conectada e a live da Kick aberta numa aba (POST /api/extensao/kick).
// Ganhos separados da Twitch (supabase/kick.sql): quem está nas duas ganha nas duas.
const liveKick = { aoVivo: false, id: null, inicio: null, broadcasterId: null, conferidoEm: 0, erro: '' };
const falouKick = new Map();   // kick user_id -> último horário que mandou mensagem no chat da Kick
const subKick = new Map();     // kick user_id -> horário em que vimos o selo de sub
const kickExtEm = new Map();   // perfil -> último sinal da extensão com a live da Kick aberta
const ultimoAvisoKick = new Map(); // perfil -> horário (trava rápida antes do banco)
const contouKickEm = new Map();    // perfil -> última vez que o tempo na Kick contou
const farmKick = { em: 0, chat: 0, ext: 0, contas: 0, contaram: 0, erro: '', eventos: 0, eventoEm: 0, assinatura: null, assinaturaErro: '' };
const kickConfigurada = () => !!(KICK_ID && KICK_SEGREDO);
const kickExtAtiva = (perfilId) => Date.now() - (kickExtEm.get(perfilId) || 0) < EXT_JANELA;

async function kickApi(caminho, opcoes = {}, tokenUsuario = null) {
  const pedir = async () => fetch('https://api.kick.com/public/v1/' + caminho, {
    ...opcoes,
    headers: { Authorization: 'Bearer ' + (tokenUsuario || await chaveKick()), Accept: 'application/json', ...(opcoes.body ? { 'Content-Type': 'application/json' } : {}), ...(opcoes.headers || {}) },
  });
  let r = await pedir();
  if (r.status === 401 && !tokenUsuario) { tokenKick = null; r = await pedir(); }
  const txt = await r.text();
  if (!r.ok) throw new Error('kick ' + caminho.split('?')[0] + ' ' + r.status + ' ' + txt.slice(0, 150));
  return txt ? JSON.parse(txt) : null;
}
async function canalKick() {
  const j = await kickApi('channels?slug=' + encodeURIComponent(KICK_CANAL));
  const c = j && j.data && j.data[0];
  if (!c) throw new Error('canal da Kick não encontrado');
  return c;
}
export function aplicarCanalKick(c, agora = Date.now()) {
  const st = c.stream || {};
  if (c.broadcaster_user_id) liveKick.broadcasterId = c.broadcaster_user_id;
  const antes = liveKick.aoVivo;
  if (st.is_live) {
    const ini = st.start_time && !/^0001/.test(st.start_time) ? st.start_time : null;
    // id da live = horário em que começou (a API pública da Kick não dá um número da live)
    if (ini) liveKick.real = ini;
    else if (!liveKick.aoVivo || !liveKick.real) liveKick.real = new Date(agora).toISOString();
    Object.assign(liveKick, mesmaLive('kick', 'kick-' + liveKick.real, liveKick.real, agora));
    liveKick.aoVivo = true;
  } else {
    liveKick.aoVivo = false;
  }
  liveKick.conferidoEm = agora; liveKick.erro = '';
  if (antes !== liveKick.aoVivo) log(liveKick.aoVivo ? 'LIVE NA KICK COMEÇOU ' + liveKick.id : 'live na Kick terminou');
  // aproveita pro overlay de espectadores
  Object.assign(espect.kick, st.is_live ? { aoVivo: true, espectadores: Number(st.viewer_count) || 0 } : { aoVivo: false, espectadores: 0 }, { ok: true, erro: '', okEm: agora });
}
async function conferirLiveKick() {
  if (TESTE) { if (!liveKick.aoVivo) Object.assign(liveKick, { aoVivo: true, id: 'kick-teste', inicio: new Date().toISOString(), broadcasterId: 1 }); return; }
  if (!kickConfigurada()) return;
  try { aplicarCanalKick(await canalKick()); }
  catch (e) { if (liveKick.erro !== e.message) log('erro ao conferir live na Kick:', e.message); liveKick.erro = e.message; }
}
// pede pra Kick mandar as mensagens do chat do BNH pro site (o endereço do webhook fica no app da Kick)
async function assinarChatKick() {
  if (TESTE || !kickConfigurada() || !liveKick.broadcasterId) return;
  try {
    const bnh = await chaveKickBnh().catch(() => null); // com a autorização do BNH (se tiver), senão com a chave do app
    const tk = bnh ? bnh.access_token : null;
    const j = await kickApi('events/subscriptions?broadcaster_user_id=' + liveKick.broadcasterId, {}, tk);
    farmKick.assinaturas = (j && j.data || []).map((x) => ({ id: x.id, evento: x.event, canal: x.broadcaster_user_id, metodo: x.method, criada: x.created_at }));
    const jaTem = (nome) => (j && j.data || []).find((x) => x.event === nome && String(x.broadcaster_user_id) === String(liveKick.broadcasterId));
    await assinarEventosKick(chatBnh.EVENTOS_KICK.filter((nome) => !jaTem(nome)), tk);
    const tem = jaTem('chat.message.sent');
    if (tem) { farmKick.assinatura = tem.id || true; farmKick.assinaturaErro = ''; return; }
    const r = await kickApi('events/subscriptions', { method: 'POST', body: JSON.stringify({ broadcaster_user_id: Number(liveKick.broadcasterId), events: [{ name: 'chat.message.sent', version: 1 }], method: 'webhook' }) }, tk);
    const d = r && r.data && r.data[0];
    if (d && d.error) throw new Error(d.error);
    farmKick.assinatura = (d && d.subscription_id) || true; farmKick.assinaturaErro = '';
    log('chat da Kick assinado (webhook)');
  } catch (e) {
    if (farmKick.assinaturaErro !== e.message) log('erro ao assinar o chat da Kick:', e.message);
    farmKick.assinaturaErro = e.message;
  }
}
// 24/12: seguidores, subs etc. da Kick pra página do chat. Um pedido por evento: se a Kick recusar um, os outros valem.
async function assinarEventosKick(nomes, tk) {
  const erros = [];
  for (const name of nomes) {
    try {
      const r = await kickApi('events/subscriptions', { method: 'POST', body: JSON.stringify({ broadcaster_user_id: Number(liveKick.broadcasterId), events: [{ name, version: 1 }], method: 'webhook' }) }, tk);
      const d = r && r.data && r.data[0];
      if (d && d.error) throw new Error(d.error);
    } catch (e) { erros.push(name + ': ' + e.message); }
  }
  farmKick.eventosErro = erros;
}
// assinatura do webhook: a Kick assina "id.horário.corpo" com a chave dela (RSA/SHA-256)
let chavePublicaKick = null, chavePublicaKickEm = 0;
async function chaveKickPublica(forcar) {
  if (chavePublicaKick && !forcar && Date.now() - chavePublicaKickEm < 24 * 3600 * 1000) return chavePublicaKick;
  const r = await fetch('https://api.kick.com/public/v1/public-key', { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('kick public-key ' + r.status);
  const j = await r.json();
  chavePublicaKick = (j.data && j.data.public_key) || j.public_key; chavePublicaKickEm = Date.now();
  return chavePublicaKick;
}
export function conferirAssinaturaKick(chave, id, quando, corpo, assinatura) {
  try { return crypto.verify('sha256', Buffer.from(id + '.' + quando + '.' + corpo), chave, Buffer.from(String(assinatura || ''), 'base64')); }
  catch { return false; }
}
// 22/12: a mensagem pode chegar por dois caminhos (webhook oficial e leitor do chat em tempo real); conta uma vez só
const msgsKickVistas = new Map(); // id da mensagem -> horário
const ultimasKick = [];           // pra conferir no /api/saude-assista: de onde e quando cada mensagem chegou
export function lerMensagemKick(ev, agora = Date.now(), origem = 'webhook') {
  const s = ev && ev.sender;
  const uid = s && (s.user_id != null ? s.user_id : s.id);
  if (!s || uid == null) return false;
  const mid = ev.message_id || ev.id;
  if (mid) {
    if (msgsKickVistas.has(mid)) return false;
    msgsKickVistas.set(mid, agora);
    if (msgsKickVistas.size > 3000) for (const [k, t] of msgsKickVistas) if (agora - t > 600000) msgsKickVistas.delete(k);
  }
  const conteudo = String(ev.content || '').trim();
  ultimasKick.push({ de: origem, u: s.username || '', c: conteudo.slice(0, 30), criada: ev.created_at || null, chegou: new Date(agora).toISOString() });
  if (ultimasKick.length > 12) ultimasKick.shift();
  try { chatBnh.feedKickMensagem(ev, agora); } catch (e) { log('erro no chat do BNH (Kick):', e.message); }
  const id = String(uid);
  if ((s.username || s.slug || '').toLowerCase() === KICK_CANAL) return false;
  falouKick.set(id, agora);
  contarMensagemKick(id, s.username || s.slug || '', agora);
  const selos = (s.identity && s.identity.badges) || [];
  if (selos.some((b) => /^(subscriber|founder|og)$/.test(String(b.type || '')))) subKick.set(id, agora);
  farmKick.eventos++; farmKick.eventoEm = agora;
  participarDoDrop(conteudo, id, s.username || '', 'kick');
  return true;
}

// ---------- 22/12: leitor do chat da Kick em tempo real (o mesmo canal que o site da Kick usa, sem login) ----------
// O webhook oficial da Kick deixou mensagens pelo caminho (inclusive o comando dos drops). Este leitor é como o "justinfan" da
// Twitch: só lê. Precisa do número da sala do chat (chatroom): pega em kick.com/api/v2/channels/<canal> ou no secret
// KICK_CHATROOM_ID da Fly.
const PUSHER_URL = 'wss://ws-us2.pusher.com/app/' + (process.env.KICK_PUSHER_KEY || '34bf7a0ff419a2a775b9') + '?protocol=7&client=js&version=8.4.0-rc2&flash=false';
const chatKick = { sala: process.env.KICK_CHATROOM_ID || '93521963', ligado: false, erro: '', msgs: 0, tentativas: 0 };
let wsKick = null;
async function acharSalaKick() {
  if (chatKick.sala) return chatKick.sala;
  const r = await fetch('https://kick.com/api/v2/channels/' + encodeURIComponent(KICK_CANAL), {
    headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' },
  });
  if (!r.ok) throw new Error('kick.com/api/v2/channels ' + r.status);
  const j = await r.json();
  const id = j && j.chatroom && j.chatroom.id;
  if (!id) throw new Error('sala do chat não veio');
  chatKick.sala = String(id);
  return chatKick.sala;
}
async function ligarChatKick() {
  if (TESTE) return;
  let sala;
  try { sala = await acharSalaKick(); }
  catch (e) {
    if (chatKick.erro !== e.message) log('chat da Kick (tempo real): ' + e.message);
    chatKick.erro = e.message;
    return setTimeout(ligarChatKick, 10 * 60000); // tenta de novo em 10 min
  }
  try { wsKick = new WebSocket(PUSHER_URL); } catch (e) { chatKick.erro = 'ws: ' + e.message; return setTimeout(ligarChatKick, 30000); }
  wsKick.onopen = () => { chatKick.abriu = (chatKick.abriu || 0) + 1; };
  wsKick.onmessage = (ev) => {
    let m; try { m = JSON.parse(String(ev.data)); } catch { return; }
    chatKick.ultimo = String(m.event || '') + (m.event === 'pusher:error' ? ' ' + JSON.stringify(m.data).slice(0, 120) : '');
    if (m.event === 'pusher:connection_established') {
      wsKick.send(JSON.stringify({ event: 'pusher:subscribe', data: { auth: '', channel: 'chatrooms.' + sala + '.v2' } }));
    } else if (m.event === 'pusher_internal:subscription_succeeded') {
      chatKick.ligado = true; chatKick.erro = ''; chatKick.tentativas = 0; log('chat da Kick conectado (tempo real), sala ' + sala);
    } else if (m.event === 'pusher:ping') {
      wsKick.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
    } else if (m.event === 'App\\Events\\ChatMessageEvent') {
      let d; try { d = typeof m.data === 'string' ? JSON.parse(m.data) : m.data; } catch { return; }
      chatKick.msgs++;
      lerMensagemKick(d, Date.now(), 'tempo-real');
    } else if (String(m.event).startsWith('App\\Events\\')) {
      try { chatBnh.feedKickTempoReal(m.event, typeof m.data === 'string' ? JSON.parse(m.data) : m.data); } catch (e) { log('erro no evento da Kick:', e.message); }
    }
  };
  wsKick.onclose = (e) => {
    chatKick.fechou = (e && e.code) + ' ' + ((e && e.reason) || '');
    chatKick.ligado = false; chatKick.tentativas++;
    setTimeout(ligarChatKick, Math.min(60000, 2000 * chatKick.tentativas));
  };
  wsKick.onerror = (e) => { chatKick.erro = 'ws: ' + ((e && (e.message || (e.error && e.error.message))) || 'erro'); };
}
const ehSubKick = (kickId) => { const t = subKick.get(String(kickId)); return !!t && Date.now() - t < 12 * 3600 * 1000; };

let farmKickRodando = false;
export async function farmarNaKick() {
  if (farmKickRodando || !liveKick.aoVivo || !liveKick.id) return;
  farmKickRodando = true;
  try {
    const agora = Date.now();
    const kickIds = [...falouKick].filter(([, t]) => agora - t < 6 * 60000).map(([id]) => id).filter((id) => /^\d+$/.test(id));
    const extPerfis = [...kickExtEm].filter(([, t]) => agora - t < EXT_JANELA).map(([p]) => p).filter((p) => /^[0-9a-f-]{36}$/i.test(p));
    const contas = new Map(); // perfil -> { id, kick_id }
    for (let i = 0; i < kickIds.length; i += 100) {
      const r = TESTE ? kickIds.slice(i, i + 100).map((k) => ({ id: 'perfil-k' + k, kick_id: k }))
        : await rest('perfis?select=id,kick_id&kick_id=in.(' + kickIds.slice(i, i + 100).join(',') + ')');
      for (const x of r || []) contas.set(x.id, x);
    }
    const faltam = extPerfis.filter((p) => !contas.has(p));
    for (let i = 0; i < faltam.length; i += 100) {
      const r = TESTE ? faltam.slice(i, i + 100).map((p) => ({ id: p, kick_id: null }))
        : await rest('perfis?select=id,kick_id&id=in.(' + faltam.slice(i, i + 100).join(',') + ')');
      for (const x of r || []) contas.set(x.id, x);
    }
    Object.assign(farmKick, { em: agora, chat: kickIds.length, ext: extPerfis.length, contas: contas.size, contaram: 0, erro: '' });
    const lista = [...contas.values()].filter((c) => agora - (ultimoAvisoKick.get(c.id) || 0) >= 4.5 * 60000);
    let contaram = 0;
    for (let i = 0; i < lista.length; i += LOTE) {
      const parte = lista.slice(i, i + LOTE);
      for (const c of parte) ultimoAvisoKick.set(c.id, Date.now());
      const pedido = parte.map((c) => ({ p: c.id, sub: c.kick_id != null && ehSubKick(c.kick_id), falou: c.kick_id != null && Date.now() - (falouKick.get(String(c.kick_id)) || 0) < 5.5 * 60000 }));
      try {
        const res = TESTE ? pedido.map((x) => ({ p: x.p, ok: true, r: { contou: true } }))
          : await rest('rpc/registrar_assistindo_kick_lote', { method: 'POST', body: JSON.stringify({ p_live_id: liveKick.id, p_live_inicio: liveKick.inicio, p_lista: pedido }) });
        for (const x of res || []) {
          if (x.ok && x.r) { if (x.r.contou !== false) contaram++; contouKickEm.set(x.p, Date.now()); }
          else { ultimoAvisoKick.delete(x.p); log('erro ao registrar Kick (' + x.p + '):', x.erro || 'sem resposta'); }
        }
      } catch (e) {
        for (const c of parte) ultimoAvisoKick.delete(c.id);
        farmKick.erro = e.message; log('erro no farm da Kick:', e.message);
      }
    }
    farmKick.contaram = contaram;
    if (contas.size) log('farm na Kick:', kickIds.length, 'falaram no chat,', extPerfis.length, 'com a extensão,', contas.size, 'contas,', contaram, 'contaram');
  } catch (e) { farmKick.erro = e.message; log('erro no farm da Kick:', e.message); }
  finally { farmKickRodando = false; }
}

// ---------- autorização do BNH na Kick (pra mandar os avisos de drop no chat da Kick) ----------
const ARQ_KICK = PASTA_DADOS + '/kick-bnh.json';
const ESCOPOS_KICK_BNH = 'user:read channel:read chat:write events:subscribe moderation:ban'; // moderation:ban também precisa estar marcado no app da Kick
function lerAutorizacaoKick() { try { return JSON.parse(fs.readFileSync(ARQ_KICK, 'utf8')); } catch { return null; } }
function salvarAutorizacaoKick(d) { fs.mkdirSync(PASTA_DADOS, { recursive: true }); fs.writeFileSync(ARQ_KICK, JSON.stringify(d), { mode: 0o600 }); }
async function chaveKickBnh() {
  const a = lerAutorizacaoKick();
  if (!a) return null;
  if (a.access_token && Date.now() < (a.expira || 0) - 60000) return a;
  const r = await fetch('https://id.kick.com/oauth/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id: KICK_ID, client_secret: KICK_SEGREDO, refresh_token: a.refresh_token }),
  });
  if (!r.ok) { log('autorização do BNH na Kick expirou (' + r.status + '), precisa autorizar de novo em /api/kick/autorizar'); return null; }
  const j = await r.json();
  const novo = { ...a, access_token: j.access_token, refresh_token: j.refresh_token || a.refresh_token, expira: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  salvarAutorizacaoKick(novo);
  return novo;
}
const kickPodeEscrever = () => { const a = lerAutorizacaoKick(); return !!(a && String(a.escopos || '').includes('chat:write')); };
async function enviarKick(mensagem) {
  if (TESTE) { log('[teste] chat da Kick:', mensagem); return; }
  const a = await chaveKickBnh();
  if (!a) throw new Error('o BNH ainda não autorizou a Kick');
  const id = Number(liveKick.broadcasterId || a.user_id);
  await kickApi('chat', { method: 'POST', body: JSON.stringify({ broadcaster_user_id: id, content: mensagem.slice(0, 500), type: 'user' }) }, a.access_token);
}

// ---------- ligar a conta da Kick na conta do site (OAuth da Kick, com PKCE) ----------
const estadosKick = new Map(); // estado -> { perfil, verificador, em }
async function contaKickDoToken(tokenUsuario) {
  const r = await fetch('https://api.kick.com/public/v1/users', { headers: { Authorization: 'Bearer ' + tokenUsuario, Accept: 'application/json' } });
  if (!r.ok) throw new Error('kick users ' + r.status);
  const j = await r.json();
  const u = j && j.data && j.data[0];
  if (!u || u.user_id == null) throw new Error('kick users sem conta');
  return { id: u.user_id, login: u.name || '' };
}

// ---------- DROPS no chat da Twitch ----------
// 08/12: tabela nova. Cada drop sorteia um TIPO abaixo (somam 100%) e depois, meio a meio,
// se cai o baú ou a chave daquele tipo. Ex.: Madeira 11% = Baú de Madeira 5,5% + Chave de Madeira 5,5%.
// 14/12: Jester 10% -> Addon 1 2% + Addon 2 2%; entram as 4 auras (1% cada) e as boosts de 1 hora
// (EXP +50% 2%, EXP +100% 1%, Cash +50% 2%, Cash +100% 1%); o resto saiu da Madeira (15 -> 11).
// Linhas com 'item' dão sempre aquele item (sem meio a meio).
export const CHANCES_DROP = [
  ['madeira', 'Madeira', 11], ['pedra', 'Pedra', 12.5], ['bronze', 'Bronze', 11], ['ferro', 'Ferro', 10],
  ['prata', 'Prata', 8.5], ['ouro', 'Ouro', 7.5], ['platina', 'Platina', 5], ['diamante', 'Diamante', 2.5],
  ['comum', 'Comum', 6, 'r'], ['incomum', 'Incomum', 4.5, 'r'], ['raro', 'Raro', 3.5, 'r'], ['epico', 'Épico', 2.5, 'r'],
  ['lendario', 'Lendário', 1, 'r'], ['mitico', 'Mítico', 0.5, 'r'],
  ['addon-1-jester', 'Addon 1 Jester', 2, 'item', 'um'], ['addon-2-jester', 'Addon 2 Jester', 2, 'item', 'um'],
  ['aura-fogo', 'Aura de Fogo', 1, 'item', 'uma'], ['aura-veneno', 'Aura de Veneno', 1, 'item', 'uma'],
  ['aura-energia', 'Aura de Energia', 1, 'item', 'uma'], ['aura-gelo', 'Aura de Gelo', 1, 'item', 'uma'],
  ['boost-exp-50-1h', 'Boost +50% EXP (1 hora)', 2, 'item', 'uma'], ['boost-exp-100-1h', 'Boost +100% EXP (1 hora)', 1, 'item', 'uma'],
  ['boost-cash-50-1h', 'Boost +50% Cash (1 hora)', 2, 'item', 'uma'], ['boost-cash-100-1h', 'Boost +100% Cash (1 hora)', 1, 'item', 'uma'],
];
// 22/12: SORTEIO no lugar do "primeiro que digitar leva". Sai um aviso só no chat, com um comando novo a cada drop
// (3 letras e 3 números misturados, ex.: !RW74F3; assim macro não adianta). Quem mandar esse comando em 60 s
// concorre, e um deles (com conta no site) leva o item, todos com a mesma chance.
const DROP_INSCRICAO_SEG = 60; // tempo pra mandar o comando
const DROP_FOLGA_MS = 2000;    // folga pra mensagem mandada no último segundo chegar até aqui
const DROPS_POR_HORA = 6; // 21/12: 3 na Twitch + 3 na Kick (se a Kick estiver fora do ar, os dela não acontecem)
const drops = { historico: [], plano: null, ganhouEm: new Map(), corrida: null, fim: null, feitos: 0, resgatados: 0, ultimo: null, erro: '' };
export const _drops = drops;
export const _live = live;
export const _liveKick = liveKick;
const dropsDeps = {
  rest: (...a) => rest(...a), enviar: (m) => enviarChat(m), anunciar: (m, cor) => anunciarChat(m, cor), enviarKick: (m) => enviarKick(m),
  kickAutorizou: () => TESTE || kickPodeEscrever(),
  kickLendo: () => TESTE || chatKick.ligado,
  autorizou: () => { const a = lerAutorizacao(); return !!(a && (a.escopos || []).includes('user:write:chat')); },
  agendar: (f, ms) => setTimeout(f, ms), agora: () => Date.now(), sortear: (n) => crypto.randomInt(n),
};
export function _trocarDepsDrops(d) { Object.assign(dropsDeps, d); }

export function sortearItem(rnd = Math.random) {
  let r = rnd() * 100;
  let b = CHANCES_DROP[0];
  for (const x of CHANCES_DROP) { if (r < x[2]) { b = x; break; } r -= x[2]; }
  const chave = rnd() < 0.5;
  if (b[3] === 'item') return { item: b[0], nome: b[1], artigo: b[4] };
  if (b[3] === 'r') return chave ? { item: 'chave-' + b[0], nome: 'Chave do Baú ' + b[1], artigo: 'uma' } : { item: 'bau-' + b[0], nome: 'Baú ' + b[1], artigo: 'um' };
  return chave ? { item: 'chave-' + b[0], nome: 'Chave de ' + b[1], artigo: 'uma' } : { item: 'bau-' + b[0], nome: 'Baú de ' + b[1], artigo: 'um' };
}
// comando do drop: 3 letras e 3 números misturados. Sem vogais (não forma palavra) e sem os que se confundem (0/O, 1/I/L, 2/Z, 5/S, 8/B)
export function novoCodigo(sortear = dropsDeps.sortear) {
  const LETRAS = 'CDFGHJKMNPQRTVWXY', NUMEROS = '2345679';
  const x = [LETRAS, LETRAS, LETRAS, NUMEROS, NUMEROS, NUMEROS].map((t) => t[sortear(t.length)]);
  for (let i = x.length - 1; i > 0; i--) { const j = sortear(i + 1); [x[i], x[j]] = [x[j], x[i]]; }
  return x.join('');
}
// plano da hora: 6 horários aleatórios, com pelo menos 6 min entre um e outro
export function planoDaHora(inicio, rnd = Math.random) {
  const MIN = 60000, GAP = 6 * 60000, ULT = 56 * 60000, N = DROPS_POR_HORA;
  let tempos = null;
  for (let t = 0; t < 300 && !tempos; t++) {
    const x = Array.from({ length: N }, () => MIN + rnd() * (ULT - MIN)).sort((a, b) => a - b);
    if (x.every((v, i) => i === 0 || v - x[i - 1] >= GAP)) tempos = x;
  }
  if (!tempos) tempos = Array.from({ length: N }, (_, i) => MIN + i * (ULT - MIN) / (N - 1));
  // metade Twitch, metade Kick, em ordem sorteada
  const plats = Array.from({ length: N }, (_, i) => (i < N / 2 ? 'twitch' : 'kick'));
  for (let i = plats.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [plats[i], plats[j]] = [plats[j], plats[i]]; }
  return { inicio, fim: inicio + 3600000, itens: tempos.map((em, i) => ({ tipo: 'corrida', plat: plats[i], em: Math.round(inicio + em), feito: false })) };
}
async function enviarChat(mensagem) {
  const a = await chaveBnh();
  if (!a) throw new Error('o BNH ainda não autorizou');
  const r = await fetch('https://api.twitch.tv/helix/chat/messages', {
    method: 'POST',
    headers: { 'Client-Id': TWITCH_ID, Authorization: 'Bearer ' + a.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ broadcaster_id: a.user_id, sender_id: a.user_id, message: mensagem.slice(0, 480) }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('enviar no chat ' + r.status + ' ' + (j.message || ''));
  const d = j.data && j.data[0];
  if (d && d.is_sent === false) throw new Error('a Twitch não mostrou a mensagem: ' + ((d.drop_reason && d.drop_reason.message) || ''));
}
// 09/12: avisos dos drops saem como ANÚNCIO no chat (faixa colorida em destaque).
// Precisa da permissão moderator:manage:announcements (o BNH autoriza de novo em /api/twitch/autorizar);
// sem ela, ou se a Twitch recusar, manda como mensagem normal.
async function anunciarChat(mensagem, cor = 'purple') {
  const a = await chaveBnh();
  if (!a) throw new Error('o BNH ainda não autorizou');
  if (!(a.escopos || []).includes('moderator:manage:announcements')) return enviarChat(mensagem);
  const r = await fetch('https://api.twitch.tv/helix/chat/announcements?broadcaster_id=' + a.user_id + '&moderator_id=' + a.user_id, {
    method: 'POST',
    headers: { 'Client-Id': TWITCH_ID, Authorization: 'Bearer ' + a.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: mensagem.slice(0, 480), color: cor }),
  });
  if (r.ok) return;
  const j = await r.json().catch(() => ({}));
  log('anúncio recusado (' + r.status + ' ' + (j.message || '') + '), mandando como mensagem normal');
  return enviarChat(mensagem);
}
// avisa no chat com o comando novo, junta quem mandou em 60 s e sorteia um
// 21/12: avisos no chat da plataforma do drop (Twitch = anúncio colorido; Kick = mensagem normal)
function avisarDrop(c, msg, cor) { return c.plat === 'kick' ? dropsDeps.enviarKick(msg) : dropsDeps.anunciar(msg, cor); }
function falarDrop(c, msg) { return c.plat === 'kick' ? dropsDeps.enviarKick(msg) : dropsDeps.enviar(msg); }
async function fazerCorrida(plat = 'twitch') {
  const it = sortearItem();
  const agora = dropsDeps.agora();
  const c = { ...it, plat, fecha: agora + DROP_INSCRICAO_SEG * 1000, codigo: novoCodigo(), aberta: false, inscritos: new Map(), acabou: false, sorteando: false, n: drops.feitos + 1 };
  drops.corrida = c; drops.fim = null;
  try {
    await avisarDrop(c, 'Atenção, chat! Tem drop de ' + it.artigo + ' "' + it.nome + '"! Mande !' + c.codigo + ' aqui no chat nos próximos ' + DROP_INSCRICAO_SEG + ' segundos para entrar no sorteio!' + (plat === 'kick' ? ' (precisa conectar a Kick em bnhsz.com.br, no Assista e ganhe)' : ''), 'purple');
  } catch (e) { if (drops.corrida === c) drops.corrida = null; throw e; }
  drops.feitos++;
  log('DROP corrida anunciado (' + plat + '):', it.item);
  carregarContasDoChat(c).catch((e) => log('erro ao buscar contas do chat:', e.message));
  // os 60 s contam a partir da hora em que o aviso saiu no chat
  c.aberta = true; c.fecha = dropsDeps.agora() + DROP_INSCRICAO_SEG * 1000;
  dropsDeps.agendar(() => sortearGanhador(c).catch((e) => log('erro no sorteio do drop:', e.message)), DROP_INSCRICAO_SEG * 1000 + DROP_FOLGA_MS);
  return true;
}
// durante os 60 s, já busca no banco as contas de quem está no chat (pra o sorteio sair na hora)
async function carregarContasDoChat(c) {
  const agora = Date.now(), ids = new Set();
  if (c.plat === 'kick') {
    const kids = [...falouKick].filter(([, t]) => agora - t < 30 * 60000).map(([id]) => id).filter((id) => /^\d+$/.test(id));
    c.contas = new Map();
    for (let i = 0; i < kids.length; i += 100) {
      const r = await dropsDeps.rest('perfis?select=id,kick_id,kick_login,twitch_login&kick_id=in.(' + kids.slice(i, i + 100).join(',') + ')');
      for (const x of r || []) c.contas.set(String(x.kick_id), x);
    }
    return;
  }
  for (const [id, t] of vistoNoChat) if (agora - t < 10 * 60000) ids.add(id);
  for (const [id, t] of falouEm) if (agora - t < 30 * 60000) ids.add(id);
  const lista = [...ids].filter((id) => /^\d+$/.test(id));
  c.contas = new Map();
  for (let i = 0; i < lista.length; i += 100) {
    const r = await dropsDeps.rest('perfis?select=id,twitch_id,twitch_login&twitch_id=in.(' + lista.slice(i, i + 100).join(',') + ')');
    for (const x of r || []) c.contas.set(String(x.twitch_id), x);
  }
}
function it2(c) { return (c.artigo === 'uma' ? 'A ' : 'O ') + '"' + c.nome + '"'; }
function terminar(c, ganhador) {
  c.acabou = true;
  if (drops.corrida === c) drops.corrida = null;
  drops.historico.push({ plat: c.plat, fim: new Date().toISOString(), item: c.item, ganhador: ganhador || null, participantes: c.inscritos.size }); drops.historico = drops.historico.slice(-10);
  drops.fim = { n: c.n, plat: c.plat, item: c.item, nome: c.nome, ganhador: ganhador || null, em: dropsDeps.agora() };
}
// alguém falou no chat: se for o comando do drop de agora, entra no sorteio (uma vez só por pessoa)
export function participarDoDrop(texto, idNaPlataforma, nome, plat = 'twitch') {
  const c = drops.corrida;
  if (!c || c.plat !== plat || c.sorteando || c.acabou) return false;
  const m = /^!([a-z0-9]+)/i.exec(texto);
  if (!m || m[1].toUpperCase() !== c.codigo) return false;
  if (c.aberta && dropsDeps.agora() > c.fecha + DROP_FOLGA_MS) return false;
  if (!c.inscritos.has(idNaPlataforma)) c.inscritos.set(idNaPlataforma, nome);
  return true;
}
// contas do site de quem entrou no sorteio (quase todas já vieram durante os 60 s; as que faltam, pergunta ao banco)
async function contasDosInscritos(c) {
  const kick = c.plat === 'kick', coluna = kick ? 'kick_id' : 'twitch_id';
  const contas = new Map(c.contas || []);
  const faltam = [...c.inscritos.keys()].filter((id) => !contas.has(id) && /^\d+$/.test(id));
  for (let i = 0; i < faltam.length; i += 100) {
    const caminho = 'perfis?select=id,' + coluna + ',' + (kick ? 'kick_login,' : '') + 'twitch_login&' + coluna + '=in.(' + faltam.slice(i, i + 100).join(',') + ')';
    const r = await dropsDeps.rest(caminho).catch(() => dropsDeps.rest(caminho)); // falhou: tenta mais uma vez
    for (const x of r || []) contas.set(String(x[coluna]), x);
  }
  return contas;
}
async function sortearGanhador(c) {
  if (drops.corrida !== c || c.sorteando || c.acabou) return;
  c.sorteando = true;
  let contas = c.contas || new Map(), conferiu = true;
  try { contas = await contasDosInscritos(c); }
  catch (e) { conferiu = false; log('DROP: erro ao buscar contas do sorteio:', e.message); } // sorteia entre as que já tinha
  const bnh = c.plat === 'kick' ? null : (lerAutorizacao() || {}).user_id;
  const concorrem = [], semConta = [];
  for (const [id, nome] of c.inscritos) {
    const conta = contas.get(id);
    if (id === bnh || (conta && (conta.twitch_login || '').toLowerCase() === CANAL)) continue; // o BNH não participa
    if (conta) concorrem.push({ id, conta, nome: nome || conta.kick_login || conta.twitch_login });
    else if (nome) semConta.push(nome);
  }
  const falar = (msg) => falarDrop(c, msg).catch((e) => log('erro ao avisar o sorteio:', e.message));
  if (!concorrem.length) {
    terminar(c, null);
    log('DROP sem ganhador:', c.item, '(' + c.inscritos.size + ' mandaram o comando)');
    await falar((c.inscritos.size ? 'Ninguém com conta no site entrou no sorteio d' : 'Ninguém entrou no sorteio d') + it2(c).replace(/^./, (x) => x.toLowerCase()) + '. Fica pro próximo drop!');
  } else {
    const g = concorrem[dropsDeps.sortear(concorrem.length)];
    let entregue = false;
    try {
      const id = await dropsDeps.rest('rpc/criar_drop', { method: 'POST', body: JSON.stringify({ p_perfil: g.conta.id, p_item: c.item, p_live_id: (c.plat === 'kick' ? liveKick.id : live.id) || null, p_login: g.conta.twitch_login, p_segundos: 60 }) });
      const r = await dropsDeps.rest('rpc/resgatar_drop', { method: 'POST', body: JSON.stringify({ p_id: id }) });
      entregue = !!(r && r.ok);
      if (!entregue) log('DROP: entrega recusada', JSON.stringify(r));
    } catch (e) { log('DROP: erro ao gravar o item de', g.conta.twitch_login, e.message); }
    terminar(c, g.nome);
    if (entregue) drops.resgatados++;
    drops.ganhouEm.set(g.id, dropsDeps.agora());
    drops.ultimo = { item: c.item, login: g.conta.twitch_login, plat: c.plat, em: dropsDeps.agora() };
    log('DROP sorteado:', c.item, 'para', g.conta.twitch_login, 'entre', concorrem.length);
    await falar('@' + g.nome + ' ganhou o sorteio' + (concorrem.length > 1 ? ' entre ' + concorrem.length + ' participantes' : '') + '! ' + it2(c)
      + (entregue ? ' foi para o seu Inventário em bnhsz.com.br!' : ' é seu, mas deu um erro na entrega: fale com o BNH.'));
  }
  if (semConta.length && conferiu) {
    await falar(semConta.slice(0, 8).map((n) => '@' + n).join(' ') + (semConta.length > 8 ? ' e mais ' + (semConta.length - 8) : '')
      + (c.plat === 'kick' ? ': para entrar no sorteio dos drops, conecte a sua Kick em bnhsz.com.br (na aba Como ganhar).' : ': para entrar no sorteio dos drops, entre em bnhsz.com.br com a sua Twitch.'));
  }
}
// o que o overlay da live (?overlay=drops) precisa saber: o drop de agora e quanto falta
export function dropAgora(agora = dropsDeps.agora()) {
  const c = drops.corrida;
  if (c && !c.acabou) {
    const sorteio = c.sorteando || (c.aberta && agora >= c.fecha);
    return { n: c.n, plat: c.plat, fase: sorteio ? 'sorteando' : 'aberto', item: c.item, nome: c.nome,
      comando: '!' + c.codigo,
      falta_ms: Math.max(0, c.fecha - agora), total_ms: DROP_INSCRICAO_SEG * 1000 };
  }
  const f = drops.fim;
  if (f && agora - f.em < 12000) return { n: f.n, plat: f.plat || 'twitch', fase: f.ganhador ? 'ganhou' : 'ninguem', item: f.item, nome: f.nome, ganhador: f.ganhador };
  return { fase: 'nada' };
}
let dropRodando = false;
export async function cuidarDosDrops(agora = dropsDeps.agora()) {
  if (dropRodando) return;
  dropRodando = true;
  try {
    const c = drops.corrida;
    if (c && c.aberta && !c.sorteando && agora > c.fecha + 5000) await sortearGanhador(c); // garantia, se o relógio do sorteio falhar
    const twitchOk = live.aoVivo && !!live.id, kickOk = liveKick.aoVivo && !!liveKick.id;
    if (!DROPS_LIGADOS || (!twitchOk && !kickOk)) { drops.plano = null; return; }
    // 21/12: cada plataforma só dropa se estiver ao vivo e com a autorização de escrever no chat
    const pode = { twitch: twitchOk && dropsDeps.autorizou(), kick: kickOk && dropsDeps.kickAutorizou() };
    drops.erro = twitchOk && !pode.twitch ? 'o BNH precisa autorizar de novo em /api/twitch/autorizar (permissão de escrever no chat)'
      : kickOk && !pode.kick ? 'o BNH precisa autorizar a Kick em /api/kick/autorizar (drops na Kick)' : '';
    if (!drops.plano || agora >= drops.plano.fim) drops.plano = planoDaHora(agora);
    if (drops.corrida) return; // um drop por vez
    // drop extra pedido pelo BNH (secret DROP_AGORA = horário em ms; vale por 10 min depois de mudar)
    if (drops.forcar && agora > drops.forcar) drops.forcar = 0;
    if (drops.forcar) {
      if (!pode.twitch && !pode.kick) return;
      try { await fazerCorrida(pode.twitch ? 'twitch' : 'kick'); drops.forcar = 0; drops.erro = ''; log('DROP extra pedido pelo BNH'); }
      catch (e) { drops.erro = e.message; log('erro no drop extra:', e.message); }
      return;
    }
    const prox = drops.plano.itens.find((x) => !x.feito && x.em <= agora);
    if (!prox) return;
    const plat = prox.plat || 'twitch';
    if (!pode[plat]) { prox.feito = true; prox.pulou = true; return; } // plataforma fora do ar: esse drop não acontece
    // o leitor do chat da Kick caiu: sem ele ninguém consegue participar. Espera ele voltar (até 5 min)
    if (plat === 'kick' && !dropsDeps.kickLendo()) {
      drops.erro = 'drop da Kick esperando o leitor do chat da Kick voltar';
      if (agora > prox.em + 5 * 60000) { prox.feito = true; prox.pulou = true; }
      return;
    }
    try {
      await fazerCorrida(plat); prox.feito = true;
      drops.historico.push({ plat, em: new Date(agora).toISOString(), item: drops.corrida && drops.corrida.item }); drops.historico = drops.historico.slice(-10);
    } catch (e) {
      drops.erro = e.message; log('erro no drop (' + plat + '):', e.message);
      prox.erro = e.message; drops.historico.push({ plat, em: new Date(agora).toISOString(), erro: e.message }); drops.historico = drops.historico.slice(-10);
      if (agora > prox.em + 5 * 60000) prox.feito = true;
    }
  } finally { dropRodando = false; }
}

// ---------- anúncios no chat (09/12): site e Instagram ----------
// Só com a live no ar, anúncios (roxos, salvo os que têm cor própria) que se repetem; os textos de cada um se revezam.
//  - site: 1º aos 10 min de live, depois de 30 em 30 min
//  - Instagram: 1º aos 20 min de live, depois de 50 em 50 min
//  - RubinOT (azul): 1º aos 30 min, depois de 60 em 60 min
//  - Dracoins (laranja; a Twitch não tem vermelho): 1º aos 45 min, depois de 60 em 60 min
// Nunca saem perto de um drop nem colados um no outro (a Twitch recusa anúncios seguidos):
// se tiver drop acontecendo, drop nos últimos 3 min, drop marcado pros próximos 3 min ou
// outro anúncio nos últimos 3 min, espera e tenta de novo.
// ANUNCIO_SITE=0 / ANUNCIO_INSTA=0 / ANUNCIO_RUBINOT=0 / ANUNCIO_DRACOINS=0 nos Secrets da Fly desligam cada um.
const ANUNCIO_FOLGA = 3 * 60000;
export const ANUNCIOS = [
  { id: 'site', ligado: process.env.ANUNCIO_SITE !== '0', primeiro: 10 * 60000, cada: 30 * 60000, textos: [
  '💜 Sabia que assistir a live dá prêmio? Entre em bnhsz.com.br com a sua Twitch e ganhe Points só por estar aqui no chat, nem precisa falar! Depois é só trocar por Rubini Coins na Loja. 👉 bnhsz.com.br',
  '🎁 Já abriu seus baús hoje? No bnhsz.com.br tem Baú Diário, Semanal e Mensal que abrem com as suas horas de live, e os itens que você ganha no sorteio dos drops aqui do chat vão direto pro seu Inventário. Entre com a Twitch: bnhsz.com.br',
  '🏆 Quer aparecer no Ranking? No bnhsz.com.br você ganha Points assistindo, monta seu outfit (outfit completo dá bônus nos Points) e sobe no Top. Entre com a sua Twitch e confira: bnhsz.com.br',
  ] },
  { id: 'instagram', ligado: process.env.ANUNCIO_INSTA !== '0', primeiro: 20 * 60000, cada: 50 * 60000, textos: [
    '📸 Quer me conhecer na vida real? Me segue no Instagram! Lá eu mostro o Fábio fora da live e posto Reels de Tibia direto. 👉 https://www.instagram.com/fabio.bnh/',
    '🎬 Tem Reels de Tibia saindo toda hora no meu Instagram, e também um pouco da minha vida fora do jogo. Chega mais e me segue: https://www.instagram.com/fabio.bnh/',
  ] },
  { id: 'rubinot', cor: 'blue', ligado: process.env.ANUNCIO_RUBINOT !== '0', primeiro: 30 * 60000, cada: 60 * 60000, textos: [
    '⚔️ Bora jogar junto? O RubinOT é o maior servidor alternativo de Tibia da história, e é lá que eu estou jogando agora! Crie sua conta pelo meu link e venha fazer parte: https://rubinot.com.br/r/BNHSZ',
    '🔥 Tá curtindo a gameplay? Tudo isso que você vê aqui é no RubinOT, o maior servidor alternativo da história! Cadastre-se pelo meu link e comece hoje mesmo: https://rubinot.com.br/r/BNHSZ',
  ] },
  { id: 'dracoins', cor: 'orange', ligado: process.env.ANUNCIO_DRACOINS !== '0', primeiro: 45 * 60000, cada: 60 * 60000, textos: [
    '💰 Tá precisando de coins no RubinOT? O Dracoins é o melhor revendedor de coins do servidor! Garanta já as suas pelo link: https://dracoins.com.br/rubinicoins?ref=BNH',
    '🔥 Faltou coin pra aquele item ou pro seu boost? Garanta já as suas no Dracoins, o melhor revendedor de coins do RubinOT: https://dracoins.com.br/rubinicoins?ref=BNH',
  ] },
];
const anuncio = { liveId: null, ultimoEm: 0, porId: {} };
for (const c of ANUNCIOS) anuncio.porId[c.id] = { proximo: 0, vez: 0, feitos: 0, ultimoEm: 0, erro: '' };
export const _anuncio = anuncio;
export function pertoDeDrop(agora = dropsDeps.agora()) {
  if (drops.corrida) return true;
  if (drops.fim && agora - drops.fim.em < ANUNCIO_FOLGA) return true;
  const p = drops.plano;
  if (DROPS_LIGADOS && p && p.itens.some((x) => !x.feito && x.em - agora < ANUNCIO_FOLGA)) return true;
  return false;
}
let anuncioRodando = false;
export async function cuidarDoAnuncio(agora = dropsDeps.agora()) {
  if (anuncioRodando) return;
  if (!live.aoVivo || !live.id) { anuncio.liveId = null; return; }
  if (anuncio.liveId !== live.id) {
    // live nova: cada anúncio sai pela 1ª vez X min depois de começar (ou de o servidor ligar)
    const comecou = Date.parse(live.inicio) || agora;
    anuncio.liveId = live.id;
    for (const c of ANUNCIOS) anuncio.porId[c.id].proximo = Math.max(agora, comecou + c.primeiro);
  }
  if (pertoDeDrop(agora) || agora - anuncio.ultimoEm < ANUNCIO_FOLGA) return;
  // o que está mais atrasado vai primeiro; um por vez
  const c = ANUNCIOS.filter((x) => x.ligado && agora >= anuncio.porId[x.id].proximo).sort((x, y) => anuncio.porId[x.id].proximo - anuncio.porId[y.id].proximo)[0];
  if (!c || !dropsDeps.autorizou()) return;
  const e = anuncio.porId[c.id];
  anuncioRodando = true;
  try {
    await dropsDeps.anunciar(c.textos[e.vez % c.textos.length], c.cor || 'purple');
    e.vez++; e.feitos++; e.ultimoEm = agora; e.erro = ''; anuncio.ultimoEm = agora;
    e.proximo = agora + c.cada;
    log('anúncio ' + c.id + ' no chat (' + e.feitos + ')');
  } catch (err) {
    e.erro = err.message; log('erro no anúncio ' + c.id + ':', err.message);
    e.proximo = agora + 2 * 60000; // tenta de novo em 2 min
  } finally { anuncioRodando = false; }
}

// ---------- crachá da extensão ----------
function b64u(buf) { return Buffer.from(buf).toString('base64url'); }
export function assinar(dados) {
  const corpo = b64u(JSON.stringify(dados));
  const sig = b64u(crypto.createHmac('sha256', EXT_SEGREDO).update(corpo).digest());
  return corpo + '.' + sig;
}
export function conferirCracha(token) {
  if (!token || !EXT_SEGREDO) return null;
  const [corpo, sig] = String(token).split('.');
  if (!corpo || !sig) return null;
  const esperado = b64u(crypto.createHmac('sha256', EXT_SEGREDO).update(corpo).digest());
  const a = Buffer.from(sig), b = Buffer.from(esperado);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { return JSON.parse(Buffer.from(corpo, 'base64url').toString()); } catch { return null; }
}

// ---------- Supabase ----------
async function usuarioDoSite(tokenSite) {
  if (TESTE) return tokenSite === 'teste' ? { id: '00000000-0000-0000-0000-000000000001' } : null;
  const r = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SUPABASE_PUBLICA, Authorization: 'Bearer ' + tokenSite } });
  if (!r.ok) return null;
  return r.json();
}
const cacheUsuario = new Map(); // chave do site -> { u, em } (o site pergunta de minuto em minuto)
async function usuarioCache(tokenSite) {
  if (!tokenSite) return null;
  const c = cacheUsuario.get(tokenSite);
  if (c && Date.now() - c.em < 10 * 60000) return c.u; // 15/12: era 1 min; poupa o login do Supabase grátis
  const u = await usuarioDoSite(tokenSite).catch(() => null);
  if (u && u.id) {
    if (cacheUsuario.size > 5000) for (const [k, v] of cacheUsuario) if (Date.now() - v.em >= 10 * 60000) cacheUsuario.delete(k);
    cacheUsuario.set(tokenSite, { u, em: Date.now() });
  }
  return u;
}
async function rest(caminho, opcoes = {}) {
  const r = await fetch(SUPABASE_URL + '/rest/v1/' + caminho, {
    ...opcoes,
    headers: { apikey: SUPABASE_SECRET, Authorization: 'Bearer ' + SUPABASE_SECRET, 'Content-Type': 'application/json', ...(opcoes.headers || {}) },
  });
  const txt = await r.text();
  if (!r.ok) throw new Error('supabase ' + r.status + ' ' + txt.slice(0, 200));
  return txt ? JSON.parse(txt) : null;
}
async function perfil(id) {
  const c = cachePerfil.get(id);
  if (c && Date.now() - c.em < 10 * 60000) return c;
  if (TESTE) { const t = { twitch_id: '111', login: 'viewer_teste', nome: 'Viewer Teste', points: 0, em: Date.now() }; cachePerfil.set(id, t); return t; }
  let l;
  try { l = await rest('perfis?select=twitch_id,twitch_login,nome,points,kick_id,kick_login&id=eq.' + encodeURIComponent(id)); }
  catch (e) { // 21/12: antes de rodar supabase/kick.sql as colunas da Kick não existem
    if (!/kick_/.test(e.message)) throw e;
    l = await rest('perfis?select=twitch_id,twitch_login,nome,points&id=eq.' + encodeURIComponent(id));
  }
  if (!l || !l[0]) return null;
  const p = { twitch_id: l[0].twitch_id, login: l[0].twitch_login, nome: l[0].nome, points: l[0].points, kick_id: l[0].kick_id ?? null, kick_login: l[0].kick_login || null, em: Date.now() };
  cachePerfil.set(id, p);
  return p;
}
let loteExiste = true, loteFaltouEm = 0;
const LOTE = 25;
// Registra o farm de várias pessoas, 25 por pedido, um pedido de cada vez. Devolve false se a função do lote não
// existe no banco (aí o farm usa o jeito antigo); confere de novo de hora em hora.
async function registrarEmLote(contas, contou) {
  if (!loteExiste && Date.now() - loteFaltouEm < 3600 * 1000) return false;
  for (let i = 0; i < contas.length; i += LOTE) {
    const parte = contas.slice(i, i + LOTE);
    for (const c of parte) ultimoAviso.set(c.id, Date.now());
    const lista = parte.map((c) => ({ p: c.id, sub: ehSub(c.twitch_id), falou: (Date.now() - (falouEm.get(c.twitch_id) || 0)) < 5.5 * 60000, ext: false }));
    let res;
    try {
      res = TESTE
        ? lista.map((x) => ({ p: x.p, ok: true, r: { contou: true } }))
        : await rest('rpc/registrar_assistindo_lote', { method: 'POST', body: JSON.stringify({ p_live_id: live.id, p_live_inicio: live.inicio, p_lista: lista }) });
      loteExiste = true;
    } catch (e) {
      for (const c of contas.slice(i)) ultimoAviso.delete(c.id);
      if (/PGRST202|registrar_assistindo_lote|\b404\b/.test(e.message) && i === 0) {
        loteExiste = false; loteFaltouEm = Date.now();
        log('função registrar_assistindo_lote não existe no banco: farm 1 por pessoa (rode supabase/farm-em-lote.sql)');
        return false;
      }
      log('erro ao registrar (lote):', e.message);
      return true;
    }
    const porId = new Map(parte.map((c) => [c.id, c]));
    for (const x of res || []) {
      const c = porId.get(x.p);
      if (!c) continue;
      if (x.ok && x.r) contou(c, x.r);
      else { ultimoAviso.delete(c.id); log('erro ao registrar (lote, ' + c.id + '):', x.erro || 'sem resposta'); }
    }
  }
  return true;
}
async function registrar(perfilId, sub, falou, extensao) {
  if (TESTE) return { contou: true, minutos: 5, points_live: 0, ganho: 0, saldo: 0, sub, extensao };
  return rest('rpc/registrar_assistindo', {
    method: 'POST',
    body: JSON.stringify({ p_perfil: perfilId, p_live_id: live.id, p_live_inicio: live.inicio, p_sub: sub, p_falou: falou, p_extensao: !!extensao }),
  });
}

// ---------- respostas ----------
function json(res, codigo, dados) {
  res.writeHead(codigo, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(dados));
}
function html(res, codigo, titulo, texto) {
  res.writeHead(codigo, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#140c18;color:#f3eaff;font:16px/1.5 system-ui,sans-serif;padding:16px}
div{max-width:460px;text-align:center}h1{font:400 34px Anton,Impact,sans-serif;text-transform:uppercase;color:#c13cff;margin:0 0 8px}a{color:#c13cff}</style>
<div><h1>${titulo}</h1><p>${texto}</p><p><a href="${SITE}">Voltar para o site</a></p></div>`);
}
function lerCorpo(req) {
  return new Promise((ok) => {
    let d = ''; req.on('data', (c) => { d += c; if (d.length > 4096) req.destroy(); });
    req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch { ok({}); } });
  });
}
function lerCorpoCru(req) {
  return new Promise((ok) => {
    let d = ''; req.setEncoding('utf8');
    req.on('data', (c) => { d += c; if (d.length > 65536) req.destroy(); });
    req.on('end', () => ok(d)); req.on('error', () => ok(''));
  });
}
function bearer(req) { const h = req.headers.authorization || ''; return h.startsWith('Bearer ') ? h.slice(7) : ''; }

const estadosOAuth = new Map();

// ---------- 24/12: página do chat do BNH (bnhsz.com.br/chat/) ----------
// Só o admin do site abre (sou_admin no banco, com o login da própria pessoa).
const adminsVistos = new Map(); // chave do site -> { ok, em }
async function ehAdmin(tokenSite) {
  if (!tokenSite) return false;
  if (TESTE) return tokenSite === 'teste';
  const c = adminsVistos.get(tokenSite);
  if (c && Date.now() - c.em < 10 * 60000) return c.ok;
  const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/sou_admin', {
    method: 'POST', headers: { apikey: SUPABASE_PUBLICA, Authorization: 'Bearer ' + tokenSite, 'Content-Type': 'application/json' }, body: '{}',
  });
  if (r.status >= 500) throw new Error('sou_admin ' + r.status); // banco fora do ar: não é "não é admin"
  const ok = r.ok && (await r.json()) === true;
  if (adminsVistos.size > 200) adminsVistos.clear();
  adminsVistos.set(tokenSite, { ok, em: Date.now() });
  return ok;
}
async function estadoDoChat() {
  const e = await espectadoresAgora(), a = lerAutorizacao();
  return {
    twitch: { chat: TESTE || (!!ws && ws.readyState === 1), aoVivo: e.twitch.aoVivo, espectadores: e.twitch.espectadores },
    kick: { chat: TESTE || chatKick.ligado, aoVivo: e.kick.aoVivo, espectadores: e.kick.espectadores },
    faltaAutorizarTwitch: !(a && (a.escopos || []).includes('moderator:read:followers')),
    podeModerar: { twitch: podeModerar('twitch'), kick: podeModerar('kick') },
  };
}
// timeout e ban pelo chat do BNH (24/12). minutos: um dos TEMPOS_TIMEOUT, 0 = ban, null = tirar o timeout ou ban.
const TEMPOS_TIMEOUT = [1, 3, 5, 10, 30, 60, 300, 600, 1440, 10080]; // 10080 min = 1 semana, o máximo da Kick
function podeModerar(plat) {
  if (TESTE) return true;
  const a = plat === 'kick' ? lerAutorizacaoKick() : lerAutorizacao();
  return !!a && (plat === 'kick' ? String(a.escopos || '').includes('moderation:ban') : (a.escopos || []).includes('moderator:manage:banned_users'));
}
async function moderar(plat, uid, minutos) {
  if (TESTE) { log('[teste] moderar', plat, uid, minutos); return; }
  const tirar = minutos === null, a = await (plat === 'kick' ? chaveKickBnh() : chaveBnh());
  if (!a) throw new Error('moderar 401 sem autorização');
  if (plat === 'kick') { // na Kick o tempo vai em minutos
    await kickApi('moderation/bans', { method: tirar ? 'DELETE' : 'POST',
      body: JSON.stringify({ broadcaster_user_id: Number(liveKick.broadcasterId || a.user_id), user_id: Number(uid), ...(minutos ? { duration: minutos } : {}) }) }, a.access_token);
    return;
  }
  const r = await fetch('https://api.twitch.tv/helix/moderation/bans?broadcaster_id=' + a.user_id + '&moderator_id=' + a.user_id + (tirar ? '&user_id=' + uid : ''), {
    method: tirar ? 'DELETE' : 'POST',
    headers: { 'Client-Id': TWITCH_ID, Authorization: 'Bearer ' + a.access_token, 'Content-Type': 'application/json' },
    ...(tirar ? {} : { body: JSON.stringify({ data: { user_id: uid, ...(minutos ? { duration: minutos * 60 } : {}) } }) }), // na Twitch, em segundos
  });
  if (!r.ok) throw new Error('twitch moderar ' + r.status + ' ' + (await r.text()).slice(0, 150));
}
// ícones oficiais de mod, sub etc. da Twitch; os do canal (selo de sub do BNH) valem sobre os gerais
async function buscarSelosTwitch() {
  if (TESTE || !TWITCH_ID) return;
  try {
    const tk = await chaveApp(), u = await helix('users?login=' + CANAL, tk), mapa = new Map();
    for (const caminho of ['chat/badges/global', 'chat/badges?broadcaster_id=' + u.data[0].id]) {
      for (const s of (await helix(caminho, tk)).data || []) for (const v of s.versions) mapa.set(s.set_id + '/' + v.id, v.image_url_2x);
    }
    chatBnh.trocarImagensSelos(mapa); selosTwitch = mapa.size;
  } catch (e) { log('erro ao buscar os selos da Twitch:', e.message); }
}
let selosTwitch = 0;
const ligarEventosTwitch = () => { if (!TESTE && TWITCH_ID) chatBnh.ligarEventSub({ chave: chaveBnh, clientId: TWITCH_ID, log }); };

async function rotear(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (req.method === 'OPTIONS') return json(res, 204, {});

  // a live está no ar? (a extensão pergunta de minuto em minuto)
  if (p === '/api/status') {
    return json(res, 200, { canal: CANAL, aoVivo: live.aoVivo, liveId: live.aoVivo ? live.id : null, titulo: live.aoVivo ? live.titulo : '', inicio: live.aoVivo ? live.inicio : null,
      kick: KICK_CANAL, kickAoVivo: liveKick.aoVivo, kickLiveId: liveKick.aoVivo ? liveKick.id : null });
  }

  // o site entrega à extensão um "crachá" da pessoa logada
  if (p === '/api/extensao/conectar' && req.method === 'POST') {
    const u = await usuarioDoSite(bearer(req));
    if (!u || !u.id) return json(res, 401, { erro: 'Entre no site com a Twitch primeiro.' });
    const pf = await perfil(u.id).catch(() => null);
    return json(res, 200, { token: assinar({ p: u.id, em: Date.now() }), id: u.id, nome: pf ? pf.nome || pf.login : '' });
  }

  // a extensão pergunta "quem sou eu e quanto tenho"
  if (p === '/api/extensao/eu') {
    const c = conferirCracha(bearer(req));
    if (!c) return json(res, 401, { erro: 'Conecte a extensão de novo.' });
    cachePerfil.delete(c.p);
    const pf = await perfil(c.p).catch(() => null);
    if (!pf) return json(res, 404, { erro: 'Conta não encontrada.' });
    return json(res, 200, { nome: pf.nome || pf.login, login: pf.login, points: pf.points || 0, aoVivo: live.aoVivo });
  }

  // a extensão conectada avisa "estou ligada" (de 2 em 2 min). Não conta tempo sozinha:
  // o tempo conta pelo chat da Twitch; desde 22/12 não dá mais bônus (só as versões até a 2.1.0 ainda mandam).
  // /api/assistindo é o endereço da extensão antiga (1.0), que agora também só vale como sinal.
  if ((p === '/api/extensao/ativa' || p === '/api/assistindo') && req.method === 'POST') {
    const c = conferirCracha(bearer(req));
    if (!c) return json(res, 401, { erro: 'Conecte a extensão de novo.' });
    await lerCorpo(req).catch(() => ({}));
    if (!live.aoVivo || !live.id) return json(res, 200, { ativa: false, contou: false, motivo: 'offline' });
    extAtivaEm.set(c.p, Date.now());
    return json(res, 200, { ativa: true, contou: false, motivo: 'chat' });
  }

  // 21/12: a extensão avisa "a live da Kick está aberta numa aba" (de 2 em 2 min): conta como assistindo na Kick
  if (p === '/api/extensao/kick' && req.method === 'POST') {
    const c = conferirCracha(bearer(req));
    if (!c) return json(res, 401, { erro: 'Conecte a extensão de novo.' });
    await lerCorpo(req).catch(() => ({}));
    if (!liveKick.aoVivo || !liveKick.id) return json(res, 200, { ativa: false, motivo: 'offline' });
    kickExtEm.set(c.p, Date.now());
    return json(res, 200, { ativa: true });
  }

  // 21/12: o site pede o link pra pessoa ligar a conta da Kick dela
  if (p === '/api/kick/ligar' && req.method === 'POST') {
    if (!kickConfigurada()) return json(res, 503, { erro: 'A Kick ainda não foi configurada no site.' });
    const u = await usuarioCache(bearer(req));
    if (!u || !u.id) return json(res, 401, { erro: 'Entre no site com a Twitch primeiro.' });
    const estado = crypto.randomBytes(16).toString('hex');
    const verificador = crypto.randomBytes(32).toString('base64url');
    estadosKick.set(estado, { perfil: u.id, verificador, em: Date.now() });
    const q = new URLSearchParams({ response_type: 'code', client_id: KICK_ID, redirect_uri: SITE + '/api/kick/retorno', scope: 'user:read', state: estado,
      code_challenge: crypto.createHash('sha256').update(verificador).digest('base64url'), code_challenge_method: 'S256' });
    return json(res, 200, { url: 'https://id.kick.com/oauth/authorize?' + q });
  }
  // o BNH autoriza o site a escrever no chat da Kick pela conta dele (avisos dos drops). Uma vez só.
  if (p === '/api/kick/autorizar') {
    if (!kickConfigurada()) return html(res, 500, 'Falta configurar', 'O app da Kick ainda não foi colocado no servidor.');
    const estado = crypto.randomBytes(16).toString('hex');
    const verificador = crypto.randomBytes(32).toString('base64url');
    estadosKick.set(estado, { bnh: true, verificador, em: Date.now() });
    const q = new URLSearchParams({ response_type: 'code', client_id: KICK_ID, redirect_uri: SITE + '/api/kick/retorno', scope: ESCOPOS_KICK_BNH, state: estado,
      code_challenge: crypto.createHash('sha256').update(verificador).digest('base64url'), code_challenge_method: 'S256' });
    res.writeHead(302, { Location: 'https://id.kick.com/oauth/authorize?' + q });
    return res.end();
  }
  if (p === '/api/kick/retorno') {
    const estado = url.searchParams.get('state'), code = url.searchParams.get('code');
    const e = estado && estadosKick.get(estado);
    if (!e || Date.now() - e.em > 15 * 60000) return html(res, 400, 'Tente de novo', 'O link expirou. Volte ao site e clique em Conectar Kick outra vez.');
    estadosKick.delete(estado);
    if (!code) return html(res, 400, 'Cancelado', 'A conexão com a Kick foi cancelada.');
    try {
      const r = await fetch('https://id.kick.com/oauth/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', client_id: KICK_ID, client_secret: KICK_SEGREDO, redirect_uri: SITE + '/api/kick/retorno', code_verifier: e.verificador, code }),
      });
      if (!r.ok) throw new Error('kick token ' + r.status);
      const j = await r.json();
      const k = await contaKickDoToken(j.access_token);
      if (e.bnh) {
        if (k.login.toLowerCase() !== KICK_CANAL) return html(res, 403, 'Conta errada', 'Só a conta da Kick do canal ' + KICK_CANAL + ' pode autorizar. Saia da Kick e entre com a conta certa.');
        salvarAutorizacaoKick({ user_id: k.id, login: k.login, access_token: j.access_token, refresh_token: j.refresh_token, expira: Date.now() + (Number(j.expires_in) || 3600) * 1000, escopos: j.scope || ESCOPOS_KICK_BNH });
        farmKick.assinatura = null; assinarChatKick();
        log('BNH autorizou a Kick');
        return html(res, 200, 'Pronto!', 'O site agora consegue mandar os avisos dos drops no chat da Kick pela sua conta, ler o chat da Kick e dar timeout e ban pelo Chat da live.');
      }
      const g = await rest('rpc/ligar_kick', { method: 'POST', body: JSON.stringify({ p_perfil: e.perfil, p_kick_id: Number(k.id), p_kick_login: k.login }) });
      if (!g || !g.ok) {
        if (g && g.erro === 'outra_conta') return html(res, 409, 'Kick já ligada', 'Essa conta da Kick (' + k.login.replace(/[<>&"]/g, '') + ') já está ligada em outra conta do site. Cada conta da Kick só pode ficar em uma conta do site.');
        throw new Error('ligar_kick ' + JSON.stringify(g));
      }
      cachePerfil.delete(e.perfil);
      log('Kick ligada:', k.login);
      res.writeHead(302, { Location: SITE + '/?kick=ok#recompensas' });
      return res.end();
    } catch (err) {
      log('erro ao ligar a Kick:', err.message);
      return html(res, 500, 'Não deu certo', 'Não conseguimos falar com a Kick agora. Volte ao site e tente de novo daqui a pouco.');
    }
  }
  // 21/12: a Kick manda aqui as mensagens do chat (webhook configurado no app da Kick)
  if (p === '/api/kick/eventos' && req.method === 'POST') {
    const corpo = await lerCorpoCru(req);
    const id = req.headers['kick-event-message-id'], quando = req.headers['kick-event-message-timestamp'], sig = req.headers['kick-event-signature'];
    let ok = false;
    if (TESTE) ok = true;
    else if (id && quando && sig) {
      try {
        ok = conferirAssinaturaKick(await chaveKickPublica(), id, quando, corpo, sig);
        if (!ok) ok = conferirAssinaturaKick(await chaveKickPublica(true), id, quando, corpo, sig); // a Kick pode ter trocado a chave
      } catch (e) { log('erro na chave da Kick:', e.message); }
    }
    farmKick.chegaram = (farmKick.chegaram || 0) + 1;
    if (!ok) { farmKick.recusados = (farmKick.recusados || 0) + 1; return json(res, 401, { erro: 'assinatura' }); }
    if (req.headers['kick-event-type'] === 'chat.message.sent') { try { lerMensagemKick(JSON.parse(corpo), Date.now(), 'webhook'); } catch {} }
    else { try { chatBnh.feedKickWebhook(req.headers['kick-event-type'], JSON.parse(corpo), id); } catch (e) { log('erro no evento da Kick:', e.message); } }
    return json(res, 200, { ok: true });
  }

  // o site pergunta "estou farmando?" (Status do farm e Assista e ganhe)
  if (p === '/api/meu-farm') {
    const u = await usuarioCache(bearer(req));
    if (!u || !u.id) return json(res, 401, { erro: 'Entre no site com a Twitch primeiro.' });
    const pf = await perfil(u.id).catch(() => null);
    if (!pf || !pf.twitch_id) return json(res, 404, { erro: 'Conta não encontrada.' });
    const agora = Date.now();
    const visto = vistoNoChat.get(pf.twitch_id) || 0;
    const contou = contouEm.get(u.id) || 0;
    return json(res, 200, {
      aoVivo: live.aoVivo,
      login: pf.login,
      noChat: live.aoVivo && agora - visto < 7 * 60000,
      contando: live.aoVivo && agora - contou < 7 * 60000,
      extensao: live.aoVivo && extAtiva(u.id),
      vistoHaSeg: visto ? Math.round((agora - visto) / 1000) : null,
      leituraOk: leituraChat.ok !== false,
      proximaLeituraSeg: leituraChat.em ? Math.max(0, Math.round((leituraChat.em + 5 * 60000 - agora) / 1000)) : null,
      kick: {
        configurada: kickConfigurada() || TESTE, aoVivo: liveKick.aoVivo, login: pf.kick_login || null,
        contando: liveKick.aoVivo && agora - (contouKickEm.get(u.id) || 0) < 7 * 60000,
        extensao: liveKick.aoVivo && kickExtAtiva(u.id),
        falou: liveKick.aoVivo && pf.kick_id != null && agora - (falouKick.get(String(pf.kick_id)) || 0) < 6 * 60000,
      },
    });
  }

  // o BNH autoriza o site a ver a lista de subs e quem está no chat (uma vez só)
  if (p === '/api/twitch/autorizar') {
    if (!TWITCH_ID) return html(res, 500, 'Falta configurar', 'O app da Twitch ainda não foi colocado no servidor.');
    const estado = crypto.randomBytes(16).toString('hex');
    estadosOAuth.set(estado, Date.now());
    const q = new URLSearchParams({ client_id: TWITCH_ID, redirect_uri: SITE + '/api/twitch/retorno', response_type: 'code', scope: ESCOPOS, state: estado, force_verify: 'true' });
    res.writeHead(302, { Location: 'https://id.twitch.tv/oauth2/authorize?' + q });
    return res.end();
  }
  if (p === '/api/twitch/retorno') {
    const estado = url.searchParams.get('state'), code = url.searchParams.get('code');
    if (!estado || !estadosOAuth.has(estado) || Date.now() - estadosOAuth.get(estado) > 10 * 60000) return html(res, 400, 'Tente de novo', 'O link expirou. Abra o endereço de autorizar outra vez.');
    estadosOAuth.delete(estado);
    if (!code) return html(res, 400, 'Cancelado', 'A autorização foi cancelada.');
    const r = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      body: new URLSearchParams({ client_id: TWITCH_ID, client_secret: TWITCH_SEGREDO, code, grant_type: 'authorization_code', redirect_uri: SITE + '/api/twitch/retorno' }),
    });
    if (!r.ok) return html(res, 400, 'Não deu certo', 'A Twitch recusou. Tente de novo.');
    const j = await r.json();
    const v = await fetch('https://id.twitch.tv/oauth2/validate', { headers: { Authorization: 'OAuth ' + j.access_token } }).then((x) => x.json());
    if ((v.login || '').toLowerCase() !== CANAL) return html(res, 403, 'Conta errada', 'Só a conta da Twitch do canal ' + CANAL + ' pode autorizar. Saia da Twitch e entre com a conta certa.');
    salvarAutorizacao({ user_id: v.user_id, login: v.login, access_token: j.access_token, refresh_token: j.refresh_token, expira: Date.now() + j.expires_in * 1000, escopos: v.scopes || [] });
    atualizarSubs(); ligarEventosTwitch();
    return html(res, 200, 'Pronto!', 'O site agora consegue ver quem está no chat da live (para dar os Points), quem é inscrito, os novos seguidores e resgates de pontos (para o feed de eventos) mandar os avisos de drop no chat pela sua conta e dar timeout e ban pelo Chat da live.');
  }

  // página do chat do BNH: a conexão fica aberta e as mensagens vão chegando por ela
  if (p === '/api/chat/aovivo') {
    if (!await ehAdmin(bearer(req))) return json(res, 403, { erro: 'Esta página é só do BNH.' });
    return chatBnh.abrirPagina(req, res, await estadoDoChat());
  }
  if (p === '/api/chat/enviar' && req.method === 'POST') {
    if (!await ehAdmin(bearer(req))) return json(res, 403, { erro: 'Esta página é só do BNH.' });
    const c = await lerCorpo(req), texto = String(c.texto || '').trim();
    if (!texto || texto.length > 480) return json(res, 400, { erro: 'Escreva uma mensagem de até 480 letras.' });
    const para = [['twitch', c.twitch, enviarChat], ['kick', c.kick, enviarKick]].filter((x) => x[1]);
    if (!para.length) return json(res, 400, { erro: 'Escolha pelo menos um chat.' });
    const r = await Promise.allSettled(para.map((x) => x[2](texto)));
    const erros = {};
    r.forEach((x, i) => { if (x.status === 'rejected') { erros[para[i][0]] = true; log('erro ao mandar no chat (' + para[i][0] + '):', x.reason.message); } });
    return json(res, 200, { erros });
  }
  if (p === '/api/chat/moderar' && req.method === 'POST') {
    if (!await ehAdmin(bearer(req))) return json(res, 403, { erro: 'Esta página é só do BNH.' });
    const c = await lerCorpo(req), nome = c.plat === 'kick' ? 'Kick' : 'Twitch';
    if (!['twitch', 'kick'].includes(c.plat) || !/^\d{1,20}$/.test(String(c.uid)) || !(c.minutos === null || c.minutos === 0 || TEMPOS_TIMEOUT.includes(c.minutos))) return json(res, 400, { erro: 'Pedido inválido.' });
    if (!podeModerar(c.plat)) return json(res, 409, { erro: 'Falta liberar o timeout e o ban na ' + nome + '.' });
    try {
      await moderar(c.plat, String(c.uid), c.minutos);
    } catch (e) {
      log('erro ao moderar:', e.message);
      if (/ 40[13]( |$)/.test(e.message)) return json(res, 502, { erro: 'A ' + nome + ' não deixou. Libere a ' + nome + ' de novo e tente outra vez.' });
      if (/ 4\d\d( |$)/.test(e.message)) return json(res, 502, { erro: c.minutos === null ? 'A ' + nome + ' recusou. A pessoa pode já estar sem timeout e sem ban.' : 'A ' + nome + ' recusou. A pessoa pode já estar banida.' });
      return json(res, 502, { erro: 'A ' + nome + ' não respondeu. Tente de novo.' });
    }
    if (c.minutos !== null) chatBnh.apagar({ plat: c.plat, uid: String(c.uid) });
    return json(res, 200, { ok: true });
  }

  // overlay da live (?overlay=drops): o drop de agora e quanto falta
  if (p === '/api/drop-agora') {
    res.setHeader('Cache-Control', 'no-store');
    return json(res, 200, dropAgora());
  }

  // overlay da live (?overlay=espectadores): quantos assistem na Twitch e na Kick
  if (p === '/api/espectadores') {
    res.setHeader('Cache-Control', 'no-store');
    return json(res, 200, await espectadoresAgora());
  }

  // painel rápido pro BNH conferir se está tudo ligado
  if (p === '/api/saude-assista') {
    const a = lerAutorizacao();
    return json(res, 200, {
      twitch_configurada: !!(TWITCH_ID && TWITCH_SEGREDO), supabase_configurado: !!SUPABASE_SECRET, extensao_configurada: !!EXT_SEGREDO,
      bnh_autorizou_subs: !!a, bnh_autorizou_lista_do_chat: !!(a && (a.escopos || []).includes('moderator:read:chatters')),
      lista_do_chat: { ok: leituraChat.ok, ha_seg: leituraChat.em ? Math.round((Date.now() - leituraChat.em) / 1000) : null, no_chat: leituraChat.total, com_conta: leituraChat.comConta, contaram: leituraChat.contaram, erro: leituraChat.erro || undefined },
      chat_conectado: !!ws && ws.readyState === 1, ao_vivo: live.aoVivo,
      drops: { ligados: DROPS_LIGADOS, bnh_autorizou_escrever_no_chat: !!(a && (a.escopos || []).includes('user:write:chat')), bnh_autorizou_anuncios: !!(a && (a.escopos || []).includes('moderator:manage:announcements')), feitos: drops.feitos, resgatados: drops.resgatados, corrida: drops.corrida ? { item: drops.corrida.item, caiu: drops.corrida.aberta } : null,
        plano: drops.plano ? drops.plano.itens.map((x) => ({ plat: x.plat, em_min: Math.round((x.em - Date.now()) / 60000), feito: x.feito, pulou: x.pulou || undefined, erro: x.erro || undefined })) : null,
        historico: drops.historico,
        faltam_nesta_hora: drops.plano ? drops.plano.itens.filter((x) => !x.feito).length : null, ultimo: drops.ultimo ? { item: drops.ultimo.item, para: drops.ultimo.login, ha_seg: Math.round((Date.now() - drops.ultimo.em) / 1000) } : null, erro: drops.erro || undefined },
      anuncios: Object.fromEntries(ANUNCIOS.map((c) => { const e = anuncio.porId[c.id]; return [c.id, { ligado: c.ligado, feitos: e.feitos, ultimo_ha_min: e.ultimoEm ? Math.round((Date.now() - e.ultimoEm) / 60000) : null, proximo_em_min: live.aoVivo && e.proximo ? Math.max(0, Math.round((e.proximo - Date.now()) / 60000)) : null, erro: e.erro || undefined }]; })),
      espectadores: { kick_configurada: !!(KICK_ID && KICK_SEGREDO), twitch: { ok: espect.twitch.ok, erro: espect.twitch.erro || undefined }, kick: { ok: espect.kick.ok, erro: espect.kick.erro || undefined }, atualizado_ha_seg: espect.em ? Math.round((Date.now() - espect.em) / 1000) : null },
      kick: { configurada: kickConfigurada(), bnh_autorizou_chat: kickPodeEscrever(), ao_vivo: liveKick.aoVivo, live_id: liveKick.id, erro: liveKick.erro || undefined,
        chat_assinado: !!farmKick.assinatura, erro_assinatura: farmKick.assinaturaErro || undefined, assinaturas: farmKick.assinaturas, canal_id: liveKick.broadcasterId,
        chat_tempo_real: { ligado: chatKick.ligado, sala: chatKick.sala, mensagens: chatKick.msgs, erro: chatKick.erro || undefined, abriu: chatKick.abriu || 0, tentativas: chatKick.tentativas, ultimo_evento: chatKick.ultimo, fechou: chatKick.fechou }, ultimas_mensagens: ultimasKick,
        webhooks_chegaram: farmKick.chegaram || 0, webhooks_recusados: farmKick.recusados || 0,
        mensagens_recebidas: farmKick.eventos, ultima_mensagem_ha_seg: farmKick.eventoEm ? Math.round((Date.now() - farmKick.eventoEm) / 1000) : null,
        farm: { ha_seg: farmKick.em ? Math.round((Date.now() - farmKick.em) / 1000) : null, falaram_no_chat: farmKick.chat, com_extensao: farmKick.ext, contas: farmKick.contas, contaram: farmKick.contaram, erro: farmKick.erro || undefined } },
      chat_do_bnh: { selos_twitch: selosTwitch, selos_kick_vistos: [...chatBnh.selosKickVistos], eventos_twitch: chatBnh.estadoEventSub(), eventos_kick_erros: farmKick.eventosErro },
      subs_na_lista: subs.size, extensoes_ativas: [...extAtivaEm.values()].filter((t) => Date.now() - t < EXT_JANELA).length, conferido_ha_seg: live.conferidoEm ? Math.round((Date.now() - live.conferidoEm) / 1000) : null,
    });
  }

  return json(res, 404, { erro: 'não encontrado' });
}

export function iniciar() {
  const srv = http.createServer((req, res) => {
    rotear(req, res).catch((e) => { log('erro:', e.message); try { json(res, 500, { erro: 'erro interno' }); } catch {} });
  });
  srv.listen(PORTA, '127.0.0.1', () => log('servidor do Assista e ganhe na porta', PORTA, TESTE ? '(MODO TESTE)' : ''));
  conferirLive(); setInterval(conferirLive, 60000);
  ligarChat();
  setTimeout(atualizarSubs, 15000); setInterval(atualizarSubs, 10 * 60000);
  setTimeout(farmarPeloChat, 30000); setInterval(farmarPeloChat, 5 * 60000);
  const pedido = Number(process.env.DROP_AGORA || 0);
  if (pedido && Date.now() - pedido < 10 * 60000) drops.forcar = pedido + 10 * 60000;
  setInterval(() => cuidarDosDrops().catch((e) => log('erro nos drops:', e.message)), 5000);
  setInterval(() => { somarMensagens(); somarMensagensKick(); }, 60000);
  setInterval(() => cuidarDosEspectadores(), ESPECT_INTERVALO);
  setInterval(() => cuidarDoAnuncio().catch((e) => log('erro no anúncio:', e.message)), 30000);
  // 21/12: Kick
  conferirLiveKick().then(assinarChatKick); setInterval(conferirLiveKick, 60000);
  ligarChatKick();
  setInterval(assinarChatKick, 30 * 60000);
  // 24/12: página do chat
  buscarSelosTwitch(); setInterval(buscarSelosTwitch, 3600 * 1000);
  ligarEventosTwitch();
  setInterval(async () => { if (chatBnh.temPaginaAberta()) try { chatBnh.mandarEstado(await estadoDoChat()); } catch {} }, 15000);
  setTimeout(farmarNaKick, 45000); setInterval(farmarNaKick, 5 * 60000);
  // limpa a memória de vez em quando
  setInterval(() => {
    const limite = Date.now() - 24 * 3600 * 1000;
    for (const [k, v] of falouEm) if (v < limite) falouEm.delete(k);
    for (const [k, v] of ultimoAviso) if (v < limite) ultimoAviso.delete(k);
    for (const [k, v] of vistoNoChat) if (v < limite) vistoNoChat.delete(k);
    for (const [k, v] of contouEm) if (v < limite) contouEm.delete(k);
    for (const [k, v] of ultimaContada) if (v < limite) ultimaContada.delete(k);
    for (const [k, v] of extAtivaEm) if (v < limite) extAtivaEm.delete(k);
    for (const m of [falouKick, ultimaContadaKick, subKick, kickExtEm, ultimoAvisoKick, contouKickEm]) for (const [k, v] of m) if (v < limite) m.delete(k);
    for (const [k, v] of estadosKick) if (v.em < Date.now() - 900000) estadosKick.delete(k);
    for (const [k, v] of drops.ganhouEm) if (v < limite) drops.ganhouEm.delete(k);
    for (const [k, v] of cacheUsuario) if (v.em < Date.now() - 120000) cacheUsuario.delete(k);
    for (const [k, v] of estadosOAuth) if (v < Date.now() - 600000) estadosOAuth.delete(k);
  }, 3600 * 1000);
  return { srv, live };
}

if (import.meta.url === 'file://' + process.argv[1]) iniciar();
