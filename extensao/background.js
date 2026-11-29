// BNH - Assista e ganhe: a parte que fica rodando por trás
const SITE = 'https://bnhsz.com.br';
const CANAL = 'bnhsz';
const LIVE_URL = 'https://www.twitch.tv/' + CANAL;
const CINCO_MIN = 5 * 60 * 1000;

const ler = (k) => chrome.storage.local.get(k);
const gravar = (o) => chrome.storage.local.set(o);

function ligarAlarmes() {
  chrome.alarms.create('status', { periodInMinutes: 1 });
  conferirStatus();
}
chrome.runtime.onInstalled.addListener(async (d) => {
  const { autoAbrir } = await ler('autoAbrir');
  if (autoAbrir === undefined) await gravar({ autoAbrir: true });
  ligarAlarmes();
  if (d.reason === 'install') chrome.tabs.create({ url: SITE + '/#extensao' });
});
chrome.runtime.onStartup.addListener(ligarAlarmes);
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'status') conferirStatus(); });

async function conferirStatus() {
  let s;
  try {
    const r = await fetch(SITE + '/api/status', { cache: 'no-store' });
    s = await r.json();
  } catch (e) { return; }
  await gravar({ aoVivo: !!s.aoVivo, liveId: s.liveId || null, titulo: s.titulo || '' });
  chrome.action.setBadgeText({ text: s.aoVivo ? 'LIVE' : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#c13cff' });
  if (!s.aoVivo) return;

  // abre a live sozinha, uma vez por live
  const { autoAbrir, abertoPara, token } = await ler(['autoAbrir', 'abertoPara', 'token']);
  if (autoAbrir === false || !token || abertoPara === s.liveId) return;
  await gravar({ abertoPara: s.liveId });
  const abas = await chrome.tabs.query({ url: 'https://www.twitch.tv/' + CANAL + '*' });
  if (abas.length) return;
  chrome.tabs.create({ url: LIVE_URL, active: false });
}

async function avisarAssistindo() {
  const { token, ultimoAviso = 0 } = await ler(['token', 'ultimoAviso']);
  if (!token) return;
  if (Date.now() - ultimoAviso < CINCO_MIN) return;
  await gravar({ ultimoAviso: Date.now() }); // marca antes, pra várias abas não contarem junto
  try {
    const r = await fetch(SITE + '/api/assistindo', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ tocando: true }),
    });
    const j = await r.json();
    if (r.status === 401) { await gravar({ token: null, nome: '' }); return; }
    if (j.contou) {
      await gravar({ ultimo: { minutos: j.minutos, pointsLive: j.points_live, saldo: j.saldo, ganho: j.ganho, sub: j.sub, falou: j.falou, em: Date.now() } });
    } else if (j.motivo === 'offline' || j.motivo === 'cedo') {
      // não contou: deixa tentar de novo no próximo minuto
      await gravar({ ultimoAviso: Date.now() - CINCO_MIN + 60000 });
    }
  } catch (e) {
    await gravar({ ultimoAviso: Date.now() - CINCO_MIN + 60000 });
  }
}

chrome.runtime.onMessage.addListener((msg, quem, responder) => {
  (async () => {
    if (msg.tipo === 'tocando') {
      const { aoVivo } = await ler('aoVivo');
      if (aoVivo) await avisarAssistindo();
      responder({ ok: true });
    } else if (msg.tipo === 'conectar' && msg.token) {
      await gravar({ token: msg.token, nome: msg.nome || '' });
      conferirStatus();
      responder({ ok: true, conectado: true });
    } else if (msg.tipo === 'estado') {
      const { token, nome } = await ler(['token', 'nome']);
      responder({ instalada: true, conectado: !!token, nome: nome || '', versao: chrome.runtime.getManifest().version });
    } else {
      responder({ ok: false });
    }
  })();
  return true;
});
