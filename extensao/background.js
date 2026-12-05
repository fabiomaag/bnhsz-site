// BNH - Live automática: confere de minuto em minuto se o BNH está ao vivo
// e, quando ele entra, abre a live na Twitch (uma vez por live).
// Não liga a nenhuma conta e não conta tempo assistido: o farm agora é feito
// pelo próprio site, olhando quem está no chat da live.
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
  // versão antiga guardava um código da conta: não serve mais, apaga
  await chrome.storage.local.remove(['token', 'nome', 'ultimo', 'ultimoAviso']);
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
