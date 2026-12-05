// BNH - Live automática: confere de minuto em minuto se o BNH está ao vivo
// e, quando ele entra, abre a live na Twitch (uma vez por live).
// Não conta tempo assistido (isso é feito pelo site, olhando quem está no chat da live).
// Se estiver conectada à conta do site, avisa "estou ligada" de 2 em 2 minutos durante a live:
// isso dá +1 Point a cada 10 minutos pra quem também está no chat.
const SITE = 'https://bnhsz.com.br';
const CANAL = 'bnhsz';
const LIVE_URL = 'https://www.twitch.tv/' + CANAL;

const ler = (k) => chrome.storage.local.get(k);
const gravar = (o) => chrome.storage.local.set(o);

function ligarAlarmes() {
  chrome.alarms.create('status', { periodInMinutes: 1 });
  conferirStatus();
}
chrome.runtime.onInstalled.addListener(async (d) => {
  // restos da versão antiga (1.0), que contava o tempo pela extensão
  await chrome.storage.local.remove(['ultimo', 'ultimoAviso']);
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
  avisarLigada();

  // abre a live sozinha, uma vez por live (se a pessoa fechar, não reabre)
  const { autoAbrir, abertoPara } = await ler(['autoAbrir', 'abertoPara']);
  if (autoAbrir === false || abertoPara === s.liveId) return;
  await gravar({ abertoPara: s.liveId });
  const abas = await chrome.tabs.query({ url: LIVE_URL + '*' });
  if (abas.length) return;
  const aba = await chrome.tabs.create({ url: LIVE_URL, active: false });
  // pede pro Chrome não "dormir" a aba pra economizar memória (senão a pessoa sai do chat)
  try { await chrome.tabs.update(aba.id, { autoDiscardable: false }); } catch (e) {}
}

// ---------- bônus da extensão (+1 Point a cada 10 min) ----------
const DOIS_MIN = 2 * 60 * 1000;
async function avisarLigada() {
  const { token, ultimoSinal = 0 } = await ler(['token', 'ultimoSinal']);
  if (!token || Date.now() - ultimoSinal < DOIS_MIN - 5000) return;
  await gravar({ ultimoSinal: Date.now() });
  try {
    const r = await fetch(SITE + '/api/extensao/ativa', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
    if (r.status === 401) await gravar({ token: null, id: '', nome: '' }); // conexão venceu: conecta de novo no site
  } catch (e) {}
}

chrome.runtime.onMessage.addListener((msg, quem, responder) => {
  (async () => {
    if (msg.tipo === 'conectar' && msg.token) {
      await gravar({ token: msg.token, id: msg.id || '', nome: msg.nome || '', ultimoSinal: 0 });
      conferirStatus();
      responder({ ok: true, conectado: true });
    } else if (msg.tipo === 'estado') {
      const { token, id, nome } = await ler(['token', 'id', 'nome']);
      responder({ instalada: true, conectado: !!token, id: id || '', nome: nome || '', versao: chrome.runtime.getManifest().version });
    } else {
      responder({ ok: false });
    }
  })();
  return true;
});
