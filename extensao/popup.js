const SITE = 'https://bnhsz.com.br';
const $ = (id) => document.getElementById(id);
const abrir = (url) => (e) => { e.preventDefault(); chrome.tabs.create({ url }); window.close(); };

$('abrir-live').onclick = abrir('https://www.twitch.tv/bnhsz');
$('site').onclick = abrir(SITE + '/#recompensas');
$('auto').onchange = (e) => chrome.storage.local.set({ autoAbrir: e.target.checked });

async function mostrar() {
  const d = await chrome.storage.local.get(['aoVivo', 'titulo', 'autoAbrir']);
  $('status').classList.toggle('on', !!d.aoVivo);
  $('status-txt').textContent = d.aoVivo ? 'BNH está AO VIVO' : 'BNH está offline';
  $('titulo').textContent = d.aoVivo && d.titulo ? d.titulo : '';
  $('auto').checked = d.autoAbrir !== false;
}
mostrar();
