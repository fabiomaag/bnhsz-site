const SITE = 'https://bnhsz.com.br';
const $ = (id) => document.getElementById(id);
const fmt = (n) => (Number(n) || 0).toLocaleString('pt-BR');
const abrir = (url) => (e) => { e.preventDefault(); chrome.tabs.create({ url }); window.close(); };

$('conectar').onclick = abrir(SITE + '/#extensao');
$('abrir-live').onclick = abrir('https://www.twitch.tv/bnhsz');
$('minha-conta').onclick = abrir(SITE + '/#minha-conta');
$('auto').onchange = (e) => chrome.storage.local.set({ autoAbrir: e.target.checked });
$('sair').onclick = async () => { await chrome.storage.local.set({ token: null, nome: '' }); mostrar(); };

async function mostrar() {
  const d = await chrome.storage.local.get(['token', 'nome', 'aoVivo', 'titulo', 'autoAbrir', 'ultimo', 'liveId']);
  $('status').classList.toggle('on', !!d.aoVivo);
  $('status-txt').textContent = d.aoVivo ? 'BNH está AO VIVO' : 'BNH está offline';
  $('fora').hidden = !!d.token;
  $('dentro').hidden = !d.token;
  $('auto').checked = d.autoAbrir !== false;
  if (!d.token) return;
  if (d.nome) $('nome').textContent = 'Points de ' + d.nome;
  const u = d.ultimo;
  const recente = u && Date.now() - u.em < 15 * 60000;
  $('nesta-live').textContent = d.aoVivo
    ? (recente ? `Nesta live: ${u.minutos} min assistidos e +${fmt(u.pointsLive)} Points.${u.sub ? ' Você é sub: Points em dobro!' : ''}` : 'Deixe a live aberta e tocando. A cada 10 minutos você ganha Points.')
    : 'Quando o BNH entrar ao vivo, é só deixar a live aberta e tocando.';
  try {
    const r = await fetch(SITE + '/api/extensao/eu', { headers: { Authorization: 'Bearer ' + d.token } });
    if (r.status === 401) { await chrome.storage.local.set({ token: null }); return mostrar(); }
    const j = await r.json();
    if (j.nome) $('nome').textContent = 'Points de ' + j.nome;
    $('points').textContent = fmt(j.points);
  } catch (e) {}
}
mostrar();
