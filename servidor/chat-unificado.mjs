// CHAT DO BNH (24/12): junta o chat da Twitch, o chat da Kick e os eventos (seguidor, sub, bits, raid...)
// na página bnhsz.com.br/chat/ (pasta chat/). Só o BNH abre: quem confere é o servidor.mjs.
//
// De onde vem cada coisa:
//  - mensagens, subs, presentes, bits e raids da Twitch: o mesmo leitor do chat que o farm usa (IRC, sem login)
//  - seguidores e resgates de pontos da Twitch: EventSub (precisa do BNH autorizar em /api/twitch/autorizar)
//  - mensagens, mensagens apagadas, bans e hosts da Kick: o leitor em tempo real (Pusher)
//  - seguidores e subs da Kick: webhook oficial (/api/kick/eventos); subs também podem vir pelo tempo real
//
// As últimas mensagens ficam só na memória; os últimos eventos ficam em /data/chat-eventos.json,
// pra não sumirem quando o site é publicado.
import fs from 'node:fs';
import crypto from 'node:crypto';

const MAX_MSGS = 250, MAX_EVENTOS = 300;
const PASTA = process.env.PASTA_DADOS || '/data';
const ARQ = PASTA + '/chat-eventos.json';
const mensagens = [];
let eventos = null;
const ouvintes = new Set(); // páginas abertas (respostas HTTP que ficam abertas)

function listaEventos() {
  if (!eventos) { try { eventos = JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch { eventos = []; } if (!Array.isArray(eventos)) eventos = []; }
  return eventos;
}
let gravar = null;
function guardarEventos() {
  if (gravar) return;
  gravar = setTimeout(() => {
    gravar = null;
    try { fs.mkdirSync(PASTA, { recursive: true }); fs.writeFileSync(ARQ, JSON.stringify(eventos)); }
    catch (e) { console.log(new Date().toISOString(), 'erro ao guardar os eventos do chat:', e.message); }
  }, 2000);
  gravar.unref?.();
}

// ---------- páginas abertas ----------
const pacote = (tipo, dados) => 'event: ' + tipo + '\ndata: ' + JSON.stringify(dados) + '\n\n';
function espalhar(tipo, dados) {
  if (!ouvintes.size) return;
  const p = pacote(tipo, dados);
  for (const res of ouvintes) {
    if (res.writableLength > 1e6) { ouvintes.delete(res); res.destroy(); continue; } // página travada: ela religa sozinha
    res.write(p);
  }
}
export const temPaginaAberta = () => ouvintes.size > 0;
export function mandarEstado(estado) { espalhar('estado', estado); }
export function abrirPagina(req, res, estado) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  res.write(pacote('inicio', { mensagens, eventos: listaEventos(), estado }));
  ouvintes.add(res);
  // sinal de vida: o nginx corta conexão calada por 20 s
  const vivo = setInterval(() => res.write(': vivo\n\n'), 10000);
  const fim = () => { clearInterval(vivo); ouvintes.delete(res); };
  res.on('close', fim); res.on('error', fim);
}

// ---------- guardar e mandar ----------
function novaMensagem(m) {
  if (mensagens.some((x) => x.id === m.id)) return;
  mensagens.push(m);
  if (mensagens.length > MAX_MSGS) mensagens.shift();
  espalhar('mensagem', m);
}
// chave + origem: o mesmo sub da Kick pode chegar pelo tempo real e, minutos depois, pelo webhook. Conta uma vez só.
const vistos = new Map(); // chave -> { origem, em }
export function novoEvento(ev, chave, origem, agora = Date.now()) {
  if (chave) {
    for (const [k, v] of vistos) if (agora - v.em > 15 * 60000) vistos.delete(k);
    const v = vistos.get(chave);
    if (v && v.origem !== origem) { vistos.delete(chave); return false; }
    vistos.set(chave, { origem, em: agora });
  }
  const e = { id: crypto.randomUUID(), em: agora, ...ev };
  const l = listaEventos();
  l.push(e);
  if (l.length > MAX_EVENTOS) l.splice(0, l.length - MAX_EVENTOS);
  guardarEventos();
  espalhar('evento', e);
  return true;
}
export function apagar(a) { // { plat, id } uma mensagem | { plat, uid } todas da pessoa | { plat, tudo } o chat todo
  for (const m of mensagens) if (m.plat === a.plat && (a.tudo || (a.id && m.id === a.id) || (a.uid && m.uid === a.uid))) m.apagada = true;
  espalhar('apagar', a);
}
export const _estadoChat = { mensagens, eventos: listaEventos, vistos };

// ---------- Twitch (IRC) ----------
const ESC = { s: ' ', ':': ';', '\\': '\\', r: '', n: ' ' };
export function lerLinha(linha) {
  const tags = {};
  let resto = linha;
  if (resto[0] === '@') {
    const f = resto.indexOf(' ');
    for (const par of resto.slice(1, f).split(';')) {
      const i = par.indexOf('=');
      if (i > 0) tags[par.slice(0, i)] = par.slice(i + 1).replace(/\\(.)/g, (_, c) => ESC[c] ?? c);
    }
    resto = resto.slice(f + 1);
  }
  let login = '';
  if (resto[0] === ':') { const f = resto.indexOf(' '); login = resto.slice(1, f).split('!')[0]; resto = resto.slice(f + 1); }
  const d = resto.indexOf(' :');
  const texto = d >= 0 ? resto.slice(d + 2) : '';
  const comando = (d >= 0 ? resto.slice(0, d) : resto).split(' ')[0];
  return { tags, login, comando, texto };
}
// texto + "25:0-4,12-16/1902:6-10" -> [['t','oi '],['e',endereço,'Kappa']] (posições contadas em letras, não em bytes)
export function partesTwitch(texto, emotes) {
  if (!emotes) return [['t', texto]];
  const letras = [...texto], marcas = [];
  for (const e of emotes.split('/')) {
    const [id, onde] = e.split(':');
    for (const p of (onde || '').split(',')) { const [a, b] = p.split('-').map(Number); if (id && b >= a) marcas.push([a, b, id]); }
  }
  marcas.sort((x, y) => x[0] - y[0]);
  const partes = []; let i = 0;
  for (const [a, b, id] of marcas) {
    if (a < i || b >= letras.length) continue;
    if (a > i) partes.push(['t', letras.slice(i, a).join('')]);
    partes.push(['e', 'https://static-cdn.jtvnw.net/emoticons/v2/' + encodeURIComponent(id) + '/default/dark/2.0', letras.slice(a, b + 1).join('')]);
    i = b + 1;
  }
  if (i < letras.length) partes.push(['t', letras.slice(i).join('')]);
  return partes;
}
const SELOS_TWITCH = { broadcaster: 'dono', moderator: 'mod', lead_moderator: 'supermod', vip: 'vip', subscriber: 'sub', founder: 'sub' };
const SELOS_KICK = { broadcaster: 'dono', moderator: 'mod', super_moderator: 'supermod', super_mod: 'supermod', lead_moderator: 'supermod', // o nome certo do supermod na Kick não é documentado
   vip: 'vip', subscriber: 'sub', founder: 'sub', og: 'og' };
const selosDe = (nomes, mapa) => [...new Set(nomes.map((n) => mapa[n]).filter(Boolean))];
const plano = (t) => (t === 'Prime' ? 'Prime' : t ? 'Tier ' + (Number(t) / 1000 || 1) : '');
// imagens oficiais dos selos da Twitch: "moderator/1" -> endereço (servidor.mjs busca na Twitch)
let imagensSelos = new Map();
export function trocarImagensSelos(mapa) { imagensSelos = mapa; }
function imagensDe(badges) {
  const r = {};
  for (const b of badges) { const tipo = SELOS_TWITCH[b.split('/')[0]], img = imagensSelos.get(b); if (tipo && img && !r[tipo]) r[tipo] = img; }
  return Object.keys(r).length ? r : undefined;
}
const presentesVistos = new Map(); // id do pacote de presentes -> horário

export function feedTwitch(linha, agora = Date.now()) {
  const { tags: t, login, comando, texto: cru } = lerLinha(linha);
  if (comando === 'CLEARMSG') return apagar({ plat: 'twitch', id: 't-' + t['target-msg-id'] });
  if (comando === 'CLEARCHAT') return apagar(t['target-user-id'] ? { plat: 'twitch', uid: t['target-user-id'] } : { plat: 'twitch', tudo: true });
  if (comando !== 'PRIVMSG' && comando !== 'USERNOTICE') return;

  const aviso = comando === 'USERNOTICE' ? t['msg-id'] : '';
  const nome = t['display-name'] || t.login || login;
  const acao = /^\x01ACTION ([\s\S]*?)\x01?$/.exec(cru);
  const texto = acao ? acao[1] : cru;
  if (texto) {
    const badges = (t.badges || '').split(',').filter(Boolean);
    novaMensagem({
      id: 't-' + (t.id || crypto.randomUUID()), plat: 'twitch', em: Number(t['tmi-sent-ts']) || agora, uid: t['user-id'] || '', nome,
      cor: t.color || '', selos: selosDe(badges.map((b) => b.split('/')[0]), SELOS_TWITCH), imgs: imagensDe(badges),
      partes: partesTwitch(texto, t.emotes), primeira: t['first-msg'] === '1' || undefined, destaque: aviso || undefined,
    });
  }
  const ev = (tipo, extra) => novoEvento({ plat: 'twitch', tipo, nome, texto: texto || undefined, ...extra }, null, '', agora);
  if (Number(t.bits) > 0) ev('bits', { n: Number(t.bits) });
  const p = (n) => t['msg-param-' + n];
  if (aviso === 'sub' || aviso === 'primepaidupgrade' || aviso === 'giftpaidupgrade' || aviso === 'anongiftpaidupgrade') ev('sub', { plano: plano(p('sub-plan')) });
  else if (aviso === 'resub') ev('resub', { plano: plano(p('sub-plan')), n: Number(p('cumulative-months')) || 0 });
  else if (aviso === 'raid') ev('raid', { nome: p('displayName') || nome, n: Number(p('viewerCount')) || 0 });
  else if (aviso === 'submysterygift' || aviso === 'subgift') {
    const de = t.login === 'ananonymousgifter' ? 'Anônimo' : nome;
    const pacotes = [p('community-gift-id'), p('origin-id')].filter(Boolean);
    if (aviso === 'submysterygift') {
      for (const [k, v] of presentesVistos) if (agora - v > 10 * 60000) presentesVistos.delete(k);
      for (const x of pacotes) presentesVistos.set(x, agora);
      ev('presente', { nome: de, n: Number(p('mass-gift-count')) || 1, plano: plano(p('sub-plan')) });
    } else if (!pacotes.some((x) => presentesVistos.has(x))) { // os subgift de um pacote já foram contados juntos
      ev('presente', { nome: de, n: 1, para: p('recipient-display-name') || p('recipient-user-name'), plano: plano(p('sub-plan')) });
    }
  }
}

// ---------- Twitch (EventSub: seguidores e resgates de pontos do canal) ----------
export function feedEventSub(tipo, e, agora = Date.now()) {
  if (tipo === 'channel.follow') novoEvento({ plat: 'twitch', tipo: 'seguiu', nome: e.user_name }, null, '', agora);
  else if (tipo === 'channel.channel_points_custom_reward_redemption.add') {
    novoEvento({ plat: 'twitch', tipo: 'resgate', nome: e.user_name, premio: e.reward?.title || '', n: e.reward?.cost || 0, texto: e.user_input || undefined }, null, '', agora);
  }
}
const eventSub = { ligado: false, erro: '' };
let wsES = null, esTempo = null, esReligar = null, esFalhas = 0;
export const estadoEventSub = () => ({ ...eventSub });
// deps: chave() -> { access_token, user_id, escopos } | null, clientId, log
export function ligarEventSub(deps, endereco) {
  clearTimeout(esReligar);
  const religar = (ms) => { clearTimeout(esReligar); esReligar = setTimeout(() => ligarEventSub(deps), ms); };
  (async () => {
    const a = await deps.chave();
    const pode = (s) => !!a && (a.escopos || []).includes(s);
    if (!pode('moderator:read:followers') && !pode('channel:read:redemptions')) {
      Object.assign(eventSub, { ligado: false, erro: 'falta autorizar' });
      return religar(10 * 60000);
    }
    const antigo = wsES;
    const w = new WebSocket(endereco || 'wss://eventsub.wss.twitch.tv/ws?keepalive_timeout_seconds=30');
    wsES = w;
    const cao = () => { clearTimeout(esTempo); esTempo = setTimeout(() => { if (w === wsES) w.close(); }, 45000); }; // calou: religa
    cao();
    w.onmessage = async (m) => {
      if (w !== wsES) return;
      cao();
      let j; try { j = JSON.parse(String(m.data)); } catch { return; }
      const tipo = j.metadata?.message_type;
      if (tipo === 'notification') return feedEventSub(j.metadata.subscription_type, j.payload.event);
      if (tipo === 'session_reconnect') return ligarEventSub(deps, j.payload.session.reconnect_url);
      if (tipo === 'revocation') { eventSub.erro = 'autorização retirada'; return; }
      if (tipo !== 'session_welcome') return;
      if (endereco) { if (antigo) antigo.close(); eventSub.ligado = true; return; } // troca de servidor da Twitch: as assinaturas vêm junto
      const erros = [];
      const assinar = async (type, version, condition) => {
        const r = await fetch('https://api.twitch.tv/helix/eventsub/subscriptions', {
          method: 'POST',
          headers: { 'Client-Id': deps.clientId, Authorization: 'Bearer ' + a.access_token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, version, condition, transport: { method: 'websocket', session_id: j.payload.session.id } }),
        });
        if (!r.ok) erros.push(type + ' ' + r.status);
      };
      try {
        if (pode('moderator:read:followers')) await assinar('channel.follow', '2', { broadcaster_user_id: a.user_id, moderator_user_id: a.user_id });
        if (pode('channel:read:redemptions')) await assinar('channel.channel_points_custom_reward_redemption.add', '1', { broadcaster_user_id: a.user_id });
      } catch (e) { erros.push(e.message); }
      Object.assign(eventSub, { ligado: !erros.length, erro: erros.join(', ') });
      if (erros.length) deps.log('eventos da Twitch:', eventSub.erro); else esFalhas = 0;
    };
    w.onclose = () => {
      if (w !== wsES) return; // já foi trocado por outro
      eventSub.ligado = false; esFalhas++;
      religar(Math.min(10 * 60000, 5000 * 2 ** Math.min(esFalhas, 7)));
    };
    w.onerror = () => {};
  })().catch((e) => { eventSub.erro = e.message; religar(60000); });
}

// ---------- Kick ----------
export function partesKick(texto) {
  const partes = []; let i = 0;
  for (const m of texto.matchAll(/\[emote:(\d+):([^\]]*)\]/g)) {
    if (m.index > i) partes.push(['t', texto.slice(i, m.index)]);
    partes.push(['e', 'https://files.kick.com/emotes/' + m[1] + '/fullsize', m[2] || 'emote']);
    i = m.index + m[0].length;
  }
  if (i < texto.length) partes.push(['t', texto.slice(i)]);
  return partes;
}
export const selosKickVistos = new Set(); // nomes de selo que a Kick já mandou (aparecem no /api/saude-assista)
export function feedKickMensagem(ev, agora = Date.now()) {
  const s = ev.sender || {}, texto = String(ev.content || '').trim();
  if (!texto) return;
  for (const b of s.identity?.badges || []) if (selosKickVistos.size < 40) selosKickVistos.add(String(b.type));
  const original = ev.metadata?.original_sender || ev.replies_to?.sender;
  novaMensagem({
    id: 'k-' + (ev.message_id || ev.id || crypto.randomUUID()), plat: 'kick', em: Date.parse(ev.created_at) || agora, uid: String(s.user_id ?? s.id ?? ''),
    nome: s.username || s.slug || '', cor: s.identity?.color || s.identity?.username_color || '',
    selos: selosDe((s.identity?.badges || []).map((b) => String(b.type || '')), SELOS_KICK),
    partes: partesKick(texto), resposta: original?.username || undefined,
  });
}
const min = (x) => String(x || '').toLowerCase();
// eventos do canal em tempo real (não são documentados pela Kick: se vier faltando algo, ignora)
export function feedKickTempoReal(evento, d, agora = Date.now()) {
  if (!d) return;
  const nome = String(evento).split('\\').pop();
  if (nome === 'MessageDeletedEvent' && d.message?.id) apagar({ plat: 'kick', id: 'k-' + d.message.id });
  else if (nome === 'UserBannedEvent' && d.user?.id != null) apagar({ plat: 'kick', uid: String(d.user.id) });
  else if (nome === 'ChatroomClearEvent') apagar({ plat: 'kick', tudo: true });
  else if (nome === 'StreamHostEvent' && d.host_username) novoEvento({ plat: 'kick', tipo: 'raid', nome: d.host_username, n: Number(d.number_viewers) || 0 }, null, '', agora);
  else if (nome === 'SubscriptionEvent' && d.username) {
    const n = Number(d.months) || 1;
    novoEvento({ plat: 'kick', tipo: n > 1 ? 'resub' : 'sub', nome: d.username, n }, 'sub|' + min(d.username), 'tempo-real', agora);
  } else if (nome === 'GiftedSubscriptionsEvent' && Array.isArray(d.gifted_usernames) && d.gifted_usernames.length) {
    const n = d.gifted_usernames.length, de = d.gifter_username || 'Anônimo';
    novoEvento({ plat: 'kick', tipo: 'presente', nome: de, n, para: n === 1 ? d.gifted_usernames[0] : undefined }, 'presente|' + min(de) + '|' + n, 'tempo-real', agora);
  }
}
// eventos oficiais (webhook). Podem chegar com alguns minutos de atraso.
export const EVENTOS_KICK = ['channel.followed', 'channel.subscription.new', 'channel.subscription.renewal', 'channel.subscription.gifts', 'channel.reward.redemption.updated', 'kicks.gifted'];
const webhooksVistos = new Set(); // a Kick repete o aviso se achar que não chegou
export function feedKickWebhook(tipo, d, id, agora = Date.now()) {
  if (id) {
    if (webhooksVistos.has(id)) return;
    webhooksVistos.add(id);
    if (webhooksVistos.size > 1000) webhooksVistos.delete(webhooksVistos.values().next().value);
  }
  const k = { plat: 'kick' };
  if (tipo === 'channel.followed' && d.follower) novoEvento({ ...k, tipo: 'seguiu', nome: d.follower.username }, null, '', agora);
  else if ((tipo === 'channel.subscription.new' || tipo === 'channel.subscription.renewal') && d.subscriber) {
    const n = Number(d.duration) || 1;
    novoEvento({ ...k, tipo: tipo.endsWith('renewal') ? 'resub' : 'sub', nome: d.subscriber.username, n }, 'sub|' + min(d.subscriber.username), 'webhook', agora);
  } else if (tipo === 'channel.subscription.gifts') {
    const g = d.giftees || [], n = g.length || 1, de = (d.gifter && !d.gifter.is_anonymous && d.gifter.username) || 'Anônimo';
    novoEvento({ ...k, tipo: 'presente', nome: de, n, para: n === 1 ? g[0]?.username : undefined }, 'presente|' + min(de) + '|' + n, 'webhook', agora);
  } else if (tipo === 'kicks.gifted' && d.sender) novoEvento({ ...k, tipo: 'kicks', nome: d.sender.username, n: Number(d.gift?.amount) || 0, texto: d.gift?.message || undefined }, null, '', agora);
  else if (tipo === 'channel.reward.redemption.updated' && d.redeemer && (d.status || 'pending') === 'pending') {
    novoEvento({ ...k, tipo: 'resgate', nome: d.redeemer.username, premio: d.reward?.title || '', n: d.reward?.cost || 0, texto: d.user_input || undefined }, null, '', agora);
  }
}
