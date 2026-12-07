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
//  - DROPS NO CHAT: durante a live, 7 drops por hora (3 baús, 3 chaves, 1 Boost de EXP;
//    raramente um baú/chave vira um addon do Jester, que só sai aqui)
//    sorteados entre quem está no chat e tem conta no site. O aviso sai no chat pela conta
//    do BNH; quem digitar !resgatar em 60 s recebe o item no Inventário (supabase/drops-twitch.sql)
//
// Variáveis (ficam nos "Secrets" da Fly, nunca no código):
//  SUPABASE_SECRET       chave secreta do Supabase (sb_secret_...)
//  TWITCH_CLIENT_ID      do app "bnhsz-robo" na Twitch
//  TWITCH_CLIENT_SECRET  do app "bnhsz-robo" na Twitch
//  EXT_SEGREDO           frase aleatória usada pra assinar o "crachá" da extensão

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';

const PORTA = Number(process.env.PORTA || 3000);
const CANAL = (process.env.CANAL || 'bnhsz').toLowerCase();
const SITE = process.env.SITE || 'https://bnhsz.com.br';
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://gsjecjeozodbcxontbsr.supabase.co';
const SUPABASE_PUBLICA = process.env.SUPABASE_PUBLICA || 'sb_publishable_owJ1aRu5gNC-ck2hW4EbCw_2Cro075_';
const SUPABASE_SECRET = process.env.SUPABASE_SECRET || '';
const TWITCH_ID = process.env.TWITCH_CLIENT_ID || '';
const TWITCH_SEGREDO = process.env.TWITCH_CLIENT_SECRET || '';
const EXT_SEGREDO = process.env.EXT_SEGREDO || '';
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
const extAtivaEm = new Map();   // perfil -> último sinal da extensão conectada (dá +1 Point a cada 10 min)
const EXT_JANELA = 6 * 60000;   // a extensão avisa de 2 em 2 min; sem sinal por 6 min = desligada
const extAtiva = (perfilId) => Date.now() - (extAtivaEm.get(perfilId) || 0) < EXT_JANELA;
const leituraChat = { ok: null, em: 0, total: 0, comConta: 0, contaram: 0, erro: '' };
const ESCOPOS = 'channel:read:subscriptions moderator:read:chatters user:write:chat';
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

// ---------- está ao vivo? ----------
async function conferirLive() {
  if (TESTE) { Object.assign(live, { aoVivo: true, id: 'teste-1', inicio: new Date().toISOString(), titulo: 'Live de teste', conferidoEm: Date.now() }); return; }
  if (!TWITCH_ID || !TWITCH_SEGREDO) return;
  try {
    const j = await helix('streams?user_login=' + CANAL, await chaveApp());
    const s = j.data && j.data[0];
    const antes = live.aoVivo;
    if (s && s.type === 'live') {
      Object.assign(live, { aoVivo: true, id: s.id, inicio: s.started_at, titulo: s.title, jogo: s.game_name, espectadores: s.viewer_count });
    } else {
      Object.assign(live, { aoVivo: false, espectadores: 0 });
    }
    live.conferidoEm = Date.now();
    if (antes !== live.aoVivo) log(live.aoVivo ? 'LIVE COMEÇOU ' + live.id : 'live terminou');
  } catch (e) { log('erro ao conferir live:', e.message); }
}

// ---------- chat (leitura anônima) ----------
let ws = null, wsTentativas = 0;
function ligarChat() {
  if (TESTE) return;
  try { ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443'); } catch (e) { return setTimeout(ligarChat, 15000); }
  ws.onopen = () => {
    wsTentativas = 0;
    ws.send('CAP REQ :twitch.tv/tags');
    ws.send('PASS SCHMOOPIIE');
    ws.send('NICK justinfan' + Math.floor(10000 + Math.random() * 80000));
    ws.send('JOIN #' + CANAL);
    log('chat conectado');
  };
  ws.onmessage = (ev) => {
    for (const linha of String(ev.data).split('\r\n')) {
      if (!linha) continue;
      if (linha.startsWith('PING')) { ws.send('PONG :tmi.twitch.tv'); continue; }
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
  const ini = linha.indexOf(' PRIVMSG #');
  const doisPontos = ini >= 0 ? linha.indexOf(' :', ini) : -1;
  const texto = doisPontos >= 0 ? linha.slice(doisPontos + 2).trim() : '';
  if (/^!resgatar\b/i.test(texto)) resgatarDoChat(id, tags['display-name'] || '').catch((e) => log('erro no !resgatar:', e.message));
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
    const fila = contas.slice();
    async function trabalhar() {
      for (let c = fila.shift(); c; c = fila.shift()) {
        const ant = ultimoAviso.get(c.id) || 0;
        if (Date.now() - ant < 4.5 * 60000) continue; // já contou agora há pouco
        ultimoAviso.set(c.id, Date.now());
        const falou = (Date.now() - (falouEm.get(c.twitch_id) || 0)) < 5.5 * 60000;
        try {
          const r = await registrar(c.id, ehSub(c.twitch_id), falou, extAtiva(c.id));
          if (r) { if (r.contou !== false) contaram++; contouEm.set(c.id, Date.now()); }
        } catch (e) { ultimoAviso.delete(c.id); log('erro ao registrar (chat):', e.message); }
      }
    }
    await Promise.all(Array.from({ length: 8 }, trabalhar));
    Object.assign(leituraChat, { comConta: contas.length, contaram });
    log('farm pela Twitch:', ids.size, 'no chat,', contas.length, 'com conta no site,', contaram, 'contaram');
  } catch (e) { log('erro no farm pela Twitch:', e.message); }
  finally { farmRodando = false; }
}

// ---------- DROPS no chat da Twitch ----------
// Chances de cada baú/chave (somam 100): os comuns caem mais, diamante é raro.
export const CHANCES_DROP = [
  ['madeira', 'Madeira', 30], ['pedra', 'Pedra', 22], ['bronze', 'Bronze', 16], ['ferro', 'Ferro', 12],
  ['prata', 'Prata', 9], ['ouro', 'Ouro', 6], ['platina', 'Platina', 3.5], ['diamante', 'Diamante', 1.5],
];
const DROP_SEGUNDOS = 60;
const DROPS_POR_HORA = ['bau', 'bau', 'bau', 'chave', 'chave', 'chave', 'boost'];
const drops = { plano: null, pendentes: new Map(), ganhouEm: new Map(), feitos: 0, resgatados: 0, ultimo: null, erro: '' };
export const _drops = drops;
export const _live = live;
const dropsDeps = { rest: (...a) => rest(...a), enviar: (m) => enviarChat(m), autorizou: () => { const a = lerAutorizacao(); return !!(a && (a.escopos || []).includes('user:write:chat')); } };
export function _trocarDepsDrops(d) { Object.assign(dropsDeps, d); }

// Addons do Jester (07/12): só saem nos drops, e bem raro. Em cada drop de baú ou chave há
// CHANCE_JESTER % de virar um addon do Jester (metade Addon 1, metade Addon 2).
// Com 6 drops de baú/chave por hora, dá mais ou menos 1 addon do Jester a cada 33 horas de live.
export const CHANCE_JESTER = 0.5;
export function sortearItem(tipo, rnd = Math.random) {
  if (tipo === 'boost') return { item: 'boost-exp', nome: 'Boost de EXP (1 hora)', artigo: 'um' };
  if (rnd() * 100 < CHANCE_JESTER) {
    const n = rnd() < 0.5 ? 1 : 2;
    return { item: 'addon-' + n + '-jester', nome: 'Addon ' + n + ' Jester', artigo: 'um' };
  }
  let r = rnd() * 100;
  let b = CHANCES_DROP[0];
  for (const x of CHANCES_DROP) { if (r < x[2]) { b = x; break; } r -= x[2]; }
  return tipo === 'chave'
    ? { item: 'chave-' + b[0], nome: 'Chave de ' + b[1], artigo: 'uma' }
    : { item: 'bau-' + b[0], nome: 'Baú de ' + b[1], artigo: 'um' };
}
// plano da hora: os 7 drops embaralhados, um em cada pedaço de ~8,5 min da hora
export function planoDaHora(inicio, rnd = Math.random) {
  const tipos = DROPS_POR_HORA.slice();
  for (let i = tipos.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [tipos[i], tipos[j]] = [tipos[j], tipos[i]]; }
  const pedaco = 3600000 / tipos.length;
  return { inicio, fim: inicio + 3600000, itens: tipos.map((tipo, i) => ({ tipo, em: Math.round(inicio + i * pedaco + 60000 + rnd() * (pedaco - 150000)), feito: false })) };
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
// quem pode ganhar: está no chat agora (últimos 7 min), tem conta no site e não é o BNH
async function candidatosDrop() {
  const agora = Date.now();
  const ids = [...vistoNoChat].filter(([, t]) => agora - t < 7 * 60000).map(([id]) => id).filter((id) => /^\d+$/.test(id));
  const contas = [];
  for (let i = 0; i < ids.length; i += 100) {
    const r = await dropsDeps.rest('perfis?select=id,twitch_id,twitch_login,nome&twitch_id=in.(' + ids.slice(i, i + 100).join(',') + ')');
    contas.push(...(r || []));
  }
  const a = lerAutorizacao();
  return contas.filter((c) => c.twitch_login && c.twitch_login.toLowerCase() !== CANAL && (!a || c.twitch_id !== a.user_id) && !drops.pendentes.has(c.twitch_id));
}
async function fazerDrop(tipo) {
  const lista = await candidatosDrop();
  if (!lista.length) return false;
  // quem já ganhou na última hora só entra se não tiver mais ninguém
  const novos = lista.filter((c) => Date.now() - (drops.ganhouEm.get(c.twitch_id) || 0) > 3600000);
  const pool = novos.length ? novos : lista;
  const c = pool[Math.floor(Math.random() * pool.length)];
  const it = sortearItem(tipo);
  const id = await dropsDeps.rest('rpc/criar_drop', { method: 'POST', body: JSON.stringify({ p_perfil: c.id, p_item: it.item, p_live_id: live.id, p_login: c.twitch_login, p_segundos: DROP_SEGUNDOS }) });
  const p = { id, item: it.item, nome: it.nome, login: c.twitch_login, expira: Date.now() + DROP_SEGUNDOS * 1000 };
  drops.pendentes.set(c.twitch_id, p);
  drops.ganhouEm.set(c.twitch_id, Date.now());
  try {
    await dropsDeps.enviar('@' + c.twitch_login + ', você acabou de dropar ' + it.artigo + ' "' + it.nome + '", você tem ' + DROP_SEGUNDOS + ' segundos para resgatar. Digite !resgatar');
  } catch (e) { drops.pendentes.delete(c.twitch_id); throw e; }
  drops.feitos++; drops.ultimo = { item: it.item, login: c.twitch_login, em: Date.now() };
  log('DROP:', it.item, 'para', c.twitch_login);
  return true;
}
export async function resgatarDoChat(twitchId, nome) {
  const p = drops.pendentes.get(twitchId);
  if (!p) return;
  drops.pendentes.delete(twitchId);
  const quem = '@' + (nome || p.login);
  if (Date.now() > p.expira + 5000) { await dropsDeps.enviar(quem + ', o tempo acabou e o "' + p.nome + '" se foi. Fica pro próximo drop!').catch(() => {}); return; }
  const r = await dropsDeps.rest('rpc/resgatar_drop', { method: 'POST', body: JSON.stringify({ p_id: p.id }) });
  if (r && r.ok) {
    drops.resgatados++;
    log('DROP resgatado:', p.item, 'por', p.login);
    await dropsDeps.enviar(quem + ' resgatou "' + p.nome + '"! Já está no seu Inventário em bnhsz.com.br').catch((e) => log('erro ao avisar resgate:', e.message));
  } else if (r && r.erro === 'expirou') {
    await dropsDeps.enviar(quem + ', o tempo acabou e o "' + p.nome + '" se foi. Fica pro próximo drop!').catch(() => {});
  }
}
let dropRodando = false;
export async function cuidarDosDrops(agora = Date.now()) {
  if (dropRodando) return;
  dropRodando = true;
  try {
    // passou o tempo e ninguém resgatou: avisa no chat que perdeu
    for (const [k, p] of drops.pendentes) {
      if (agora <= p.expira + 3000) continue;
      drops.pendentes.delete(k);
      log('DROP perdido:', p.item, 'de', p.login);
      await dropsDeps.enviar('@' + p.login + ', o tempo acabou! Você não resgatou o "' + p.nome + '" e perdeu o drop.').catch((e) => log('erro ao avisar drop perdido:', e.message));
    }
    if (!DROPS_LIGADOS || !live.aoVivo || !live.id) { drops.plano = null; return; }
    if (!dropsDeps.autorizou()) { drops.erro = 'o BNH precisa autorizar de novo em /api/twitch/autorizar (permissão de escrever no chat)'; return; }
    if (!drops.plano || agora >= drops.plano.fim) drops.plano = planoDaHora(agora);
    if (drops.pendentes.size) return; // um drop por vez
    const prox = drops.plano.itens.find((x) => !x.feito && x.em <= agora);
    if (!prox) return;
    try {
      if (await fazerDrop(prox.tipo)) { prox.feito = true; drops.erro = ''; }
      else if (agora > prox.em + 5 * 60000) prox.feito = true; // ninguém com conta no chat: perde esse drop
    } catch (e) {
      drops.erro = e.message; log('erro no drop:', e.message);
      if (agora > prox.em + 5 * 60000) prox.feito = true;
    }
  } finally { dropRodando = false; }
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
  if (c && Date.now() - c.em < 60000) return c.u;
  const u = await usuarioDoSite(tokenSite).catch(() => null);
  if (u && u.id) cacheUsuario.set(tokenSite, { u, em: Date.now() });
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
  const l = await rest('perfis?select=twitch_id,twitch_login,nome,points&id=eq.' + encodeURIComponent(id));
  if (!l || !l[0]) return null;
  const p = { twitch_id: l[0].twitch_id, login: l[0].twitch_login, nome: l[0].nome, points: l[0].points, em: Date.now() };
  cachePerfil.set(id, p);
  return p;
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
function bearer(req) { const h = req.headers.authorization || ''; return h.startsWith('Bearer ') ? h.slice(7) : ''; }

const estadosOAuth = new Map();

async function rotear(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (req.method === 'OPTIONS') return json(res, 204, {});

  // a live está no ar? (a extensão pergunta de minuto em minuto)
  if (p === '/api/status') {
    return json(res, 200, { canal: CANAL, aoVivo: live.aoVivo, liveId: live.aoVivo ? live.id : null, titulo: live.aoVivo ? live.titulo : '', inicio: live.aoVivo ? live.inicio : null });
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
  // o tempo conta pelo chat da Twitch; isso só dá o bônus de +1 Point a cada 10 min.
  // /api/assistindo é o endereço da extensão antiga (1.0), que agora também só vale como sinal.
  if ((p === '/api/extensao/ativa' || p === '/api/assistindo') && req.method === 'POST') {
    const c = conferirCracha(bearer(req));
    if (!c) return json(res, 401, { erro: 'Conecte a extensão de novo.' });
    await lerCorpo(req).catch(() => ({}));
    if (!live.aoVivo || !live.id) return json(res, 200, { ativa: false, contou: false, motivo: 'offline' });
    extAtivaEm.set(c.p, Date.now());
    return json(res, 200, { ativa: true, contou: false, motivo: 'chat' });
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
    atualizarSubs();
    return html(res, 200, 'Pronto!', 'O site agora consegue ver quem está no chat da live (para dar os Points), quem é inscrito (Points em dobro para os subs) e mandar os avisos de drop no chat pela sua conta.');
  }

  // painel rápido pro BNH conferir se está tudo ligado
  if (p === '/api/saude-assista') {
    const a = lerAutorizacao();
    return json(res, 200, {
      twitch_configurada: !!(TWITCH_ID && TWITCH_SEGREDO), supabase_configurado: !!SUPABASE_SECRET, extensao_configurada: !!EXT_SEGREDO,
      bnh_autorizou_subs: !!a, bnh_autorizou_lista_do_chat: !!(a && (a.escopos || []).includes('moderator:read:chatters')),
      lista_do_chat: { ok: leituraChat.ok, ha_seg: leituraChat.em ? Math.round((Date.now() - leituraChat.em) / 1000) : null, no_chat: leituraChat.total, com_conta: leituraChat.comConta, contaram: leituraChat.contaram, erro: leituraChat.erro || undefined },
      chat_conectado: !!ws && ws.readyState === 1, ao_vivo: live.aoVivo,
      drops: { ligados: DROPS_LIGADOS, bnh_autorizou_escrever_no_chat: !!(a && (a.escopos || []).includes('user:write:chat')), feitos: drops.feitos, resgatados: drops.resgatados, esperando_resgate: drops.pendentes.size,
        faltam_nesta_hora: drops.plano ? drops.plano.itens.filter((x) => !x.feito).length : null, ultimo: drops.ultimo ? { item: drops.ultimo.item, para: drops.ultimo.login, ha_seg: Math.round((Date.now() - drops.ultimo.em) / 1000) } : null, erro: drops.erro || undefined },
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
  setInterval(() => cuidarDosDrops().catch((e) => log('erro nos drops:', e.message)), 5000);
  // limpa a memória de vez em quando
  setInterval(() => {
    const limite = Date.now() - 24 * 3600 * 1000;
    for (const [k, v] of falouEm) if (v < limite) falouEm.delete(k);
    for (const [k, v] of ultimoAviso) if (v < limite) ultimoAviso.delete(k);
    for (const [k, v] of vistoNoChat) if (v < limite) vistoNoChat.delete(k);
    for (const [k, v] of contouEm) if (v < limite) contouEm.delete(k);
    for (const [k, v] of extAtivaEm) if (v < limite) extAtivaEm.delete(k);
    for (const [k, v] of drops.ganhouEm) if (v < limite) drops.ganhouEm.delete(k);
    for (const [k, v] of cacheUsuario) if (v.em < Date.now() - 120000) cacheUsuario.delete(k);
    for (const [k, v] of estadosOAuth) if (v < Date.now() - 600000) estadosOAuth.delete(k);
  }, 3600 * 1000);
  return { srv, live };
}

if (import.meta.url === 'file://' + process.argv[1]) iniciar();
