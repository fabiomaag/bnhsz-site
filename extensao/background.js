// BNH - Live automática: confere de minuto em minuto se o BNH está ao vivo
// e, quando ele entra, abre a live na Twitch e/ou na Kick (cada uma pode ser desligada no ícone).
// Abre uma vez por live; se a pessoa fechar o navegador e abrir de novo com a live no ar, abre de novo (2.1.1).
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
chrome.runtime.onStartup.addListener(() => { chrome.alarms.create('status', { periodInMinutes: 1 }); navegadorAbriu(); });
// No Mac (e às vezes no Windows) o Chrome continua ligado depois de fechar todas as janelas, e o onStartup não
// acontece quando a pessoa volta. A primeira janela aberta conta como "abriu o navegador".
chrome.windows.onCreated.addListener(async (j) => {
  if (j.type !== 'normal') return;
  const janelas = await chrome.windows.getAll({ windowTypes: ['normal'] });
  if (janelas.length === 1) navegadorAbriu();
}, { windowTypes: ['normal'] });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'status') conferirStatus(); });

// Abriu o navegador: esquece o que já foi aberto antes, pra abrir as lives de novo se o BNH estiver ao vivo.
// Espera um pouco antes, pro Chrome terminar de trazer de volta as abas da última vez (senão abriria repetido).
async function navegadorAbriu() {
  await new Promise((ok) => setTimeout(ok, 3000));
  await conferirStatus(true);
}

// A aba está na live mesmo? (twitch.tv/bnhsz ou kick.com/bnhsz; página de vídeos ou clipes não conta)
function ehLive(aba, url) {
  try {
    const u = new URL(aba.pendingUrl || aba.url), alvo = new URL(url);
    return u.hostname.replace(/^www\./, '') === alvo.hostname.replace(/^www\./, '')
      && u.pathname.replace(/\/+$/, '').toLowerCase() === alvo.pathname;
  } catch (e) { return false; }
}
// Devolve true se a live ficou aberta; false (ex.: nenhuma janela aberta) = tenta de novo no próximo minuto.
async function abrirAba(url) {
  try {
    const abas = (await chrome.tabs.query({})).filter((a) => ehLive(a, url));
    if (abas.length) {
      if (abas.every((a) => a.discarded)) await chrome.tabs.reload(abas[0].id); // aba "dormindo": acorda
      return true;
    }
    const aba = await chrome.tabs.create({ url, active: false });
    // pede pro Chrome não "dormir" a aba pra economizar memória (senão a pessoa sai da live)
    try { await chrome.tabs.update(aba.id, { autoDiscardable: false }); } catch (e) {}
    return true;
  } catch (e) { return false; }
}
const PADROES_KICK = ['https://kick.com/' + CANAL + '*', 'https://www.kick.com/' + CANAL + '*'];

// Uma conferência de cada vez: duas juntas (abrir o navegador + a do minuto) abririam a live repetida.
let fila = Promise.resolve();
function conferirStatus(abriuNavegador) {
  fila = fila.then(() => conferir(abriuNavegador)).catch(() => {});
  return fila;
}
async function conferir(abriuNavegador) {
  if (abriuNavegador) await chrome.storage.local.remove(['abertoPara', 'abertoParaKick']);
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

  // abre a live sozinha, uma vez por live (se a pessoa fechar só a aba, não reabre)
  const { autoAbrir, abertoPara, autoAbrirKick, abertoParaKick } = await ler(['autoAbrir', 'abertoPara', 'autoAbrirKick', 'abertoParaKick']);
  if (s.aoVivo && autoAbrir !== false && abertoPara !== s.liveId) {
    if (await abrirAba(LIVE_URL)) await gravar({ abertoPara: s.liveId });
  }
  if (s.kickAoVivo && autoAbrirKick !== false && abertoParaKick !== s.kickLiveId) {
    if (await abrirAba(KICK_URL)) await gravar({ abertoParaKick: s.kickLiveId });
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
