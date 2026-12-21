// BNH - Live automática: confere de minuto em minuto se o BNH está ao vivo
// e, quando ele entra, abre a live na Twitch e/ou na Kick (uma vez por live; cada uma pode ser desligada no ícone).
// Não conta tempo assistido na Twitch (isso é feito pelo site, olhando quem está no chat da live).
// Se estiver conectada à conta do site, avisa durante a live, de 2 em 2 minutos:
//  - "estou ligada": +1 Point a cada 10 minutos pra quem também está no chat da Twitch
//  - (2.1.0) "a live da Kick está aberta numa aba": é assim que o site sabe que a pessoa está assistindo na Kick
//    (a Kick não mostra pro site quem está assistindo).
const SITE = 'https://bnhsz.com.br';
const CANAL = 'bnhsz';
const LIVE_URL = 'https://www.twitch.tv/' + CANAL;
const KICK_URL = 'https://kick.com/' + CANAL;

const ler = (k) => chrome.storage.local.get(k);
const gravar = (o) => chrome.storage.local.set(o);

function ligarAlarmes() {
  chrome.alarms.create('status', { periodInMinutes: 1 });
  conferirStatus();
}
chrome.runtime.onInstalled.addListener(async (d) => {
  // restos da versão antiga (1.0), que contava o tempo pela extensão
  await chrome.storage.local.remove(['ultimo', 'ultimoAviso']);
  const { autoAbrir, autoAbrirKick } = await ler(['autoAbrir', 'autoAbrirKick']);
  if (autoAbrir === undefined) await gravar({ autoAbrir: true });
  if (autoAbrirKick === undefined) await gravar({ autoAbrirKick: true }); // vem marcada (também pra quem atualizou)
  ligarAlarmes();
  if (d.reason === 'install') chrome.tabs.create({ url: SITE + '/#extensao' });
});
chrome.runtime.onStartup.addListener(ligarAlarmes);
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'status') conferirStatus(); });

async function abrirAba(url, padroes) {
  const abas = await chrome.tabs.query({ url: padroes });
  if (abas.length) return;
  const aba = await chrome.tabs.create({ url, active: false });
  // pede pro Chrome não "dormir" a aba pra economizar memória (senão a pessoa sai da live)
  try { await chrome.tabs.update(aba.id, { autoDiscardable: false }); } catch (e) {}
}
const PADROES_TWITCH = [LIVE_URL + '*'];
const PADROES_KICK = ['https://kick.com/' + CANAL + '*', 'https://www.kick.com/' + CANAL + '*'];

async function conferirStatus() {
  let s;
  try {
    const r = await fetch(SITE + '/api/status', { cache: 'no-store' });
    s = await r.json();
  } catch (e) { return; }
  const algumaOn = !!(s.aoVivo || s.kickAoVivo);
  await gravar({ aoVivo: !!s.aoVivo, liveId: s.liveId || null, titulo: s.titulo || '', kickAoVivo: !!s.kickAoVivo, kickLiveId: s.kickLiveId || null });
  chrome.action.setBadgeText({ text: algumaOn ? 'LIVE' : '' });
  chrome.action.setBadgeBackgroundColor({ color: s.aoVivo ? '#c13cff' : '#53fc18' });
  if (!algumaOn) return;
  if (s.aoVivo) avisarLigada();
  if (s.kickAoVivo) avisarKick();

  // abre a live sozinha, uma vez por live (se a pessoa fechar, não reabre)
  const { autoAbrir, abertoPara, autoAbrirKick, abertoParaKick } = await ler(['autoAbrir', 'abertoPara', 'autoAbrirKick', 'abertoParaKick']);
  if (s.aoVivo && autoAbrir !== false && abertoPara !== s.liveId) {
    await gravar({ abertoPara: s.liveId });
    await abrirAba(LIVE_URL, PADROES_TWITCH);
  }
  if (s.kickAoVivo && autoAbrirKick !== false && abertoParaKick !== s.kickLiveId) {
    await gravar({ abertoParaKick: s.kickLiveId });
    await abrirAba(KICK_URL, PADROES_KICK);
  }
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
// ---------- Kick: avisa o site que a live da Kick está aberta numa aba ----------
async function avisarKick() {
  const { token, ultimoSinalKick = 0 } = await ler(['token', 'ultimoSinalKick']);
  if (!token || Date.now() - ultimoSinalKick < DOIS_MIN - 5000) return;
  const abas = await chrome.tabs.query({ url: PADROES_KICK });
  const aberta = abas.some((a) => !a.discarded);
  await gravar({ kickAberta: aberta });
  if (!aberta) return;
  await gravar({ ultimoSinalKick: Date.now() });
  try {
    const r = await fetch(SITE + '/api/extensao/kick', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
    if (r.status === 401) await gravar({ token: null, id: '', nome: '' });
  } catch (e) {}
}

chrome.runtime.onMessage.addListener((msg, quem, responder) => {
  (async () => {
    if (msg.tipo === 'conectar' && msg.token) {
      await gravar({ token: msg.token, id: msg.id || '', nome: msg.nome || '', ultimoSinal: 0, ultimoSinalKick: 0 });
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
