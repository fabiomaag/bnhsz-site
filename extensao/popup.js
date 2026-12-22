const SITE = 'https://bnhsz.com.br';
const $ = (id) => document.getElementById(id);
const abrir = (url) => (e) => { e.preventDefault(); chrome.tabs.create({ url }); window.close(); };

$('abrir-live').onclick = abrir('https://www.twitch.tv/bnhsz');
$('abrir-kick').onclick = abrir('https://kick.com/bnhsz');
$('auto-kick').onchange = (e) => chrome.storage.local.set({ autoAbrirKick: e.target.checked });
$('site').onclick = abrir(SITE + '/#recompensas');
$('auto').onchange = (e) => chrome.storage.local.set({ autoAbrir: e.target.checked });

async function mostrar() {
  const d = await chrome.storage.local.get(['aoVivo', 'titulo', 'autoAbrir', 'autoAbrirKick', 'kickAoVivo', 'token', 'nome']);
  $('status').classList.toggle('on', !!d.aoVivo);
  $('status').classList.toggle('kick-on', !d.aoVivo && !!d.kickAoVivo);
  $('status-txt').textContent = d.aoVivo && d.kickAoVivo ? 'BNH está AO VIVO na Twitch e na Kick'
    : d.aoVivo ? 'BNH está AO VIVO na Twitch' : d.kickAoVivo ? 'BNH está AO VIVO na Kick' : 'BNH está offline';
  $('titulo').textContent = d.aoVivo && d.titulo ? d.titulo : '';
  $('auto').checked = d.autoAbrir !== false;
  $('auto-kick').checked = d.autoAbrirKick !== false;
  const conta = $('conta');
  if (d.token) {
    conta.className = 'conta';
    conta.innerHTML = '<b>Conectada</b>' + (d.nome ? ' na conta de ' + d.nome.replace(/[<>&"]/g, '') : '') + '. Com a aba da live da Kick aberta, o seu tempo na Kick conta.';
  } else {
    conta.className = 'conta fora';
    conta.innerHTML = 'Conecte à sua conta do site pra farmar na Kick com a aba da live aberta.<a class="btn" id="conectar" href="#">Conectar minha conta</a>';
    $('conectar').onclick = abrir(SITE + '/#extensao');
  }
}
mostrar();
