const SITE = 'https://bnhsz.com.br';
const $ = (id) => document.getElementById(id);
const abrir = (url) => (e) => { e.preventDefault(); chrome.tabs.create({ url }); window.close(); };

$('abrir-live').onclick = abrir('https://www.twitch.tv/bnhsz');
$('site').onclick = abrir(SITE + '/#recompensas');
$('auto').onchange = (e) => chrome.storage.local.set({ autoAbrir: e.target.checked });

async function mostrar() {
  const d = await chrome.storage.local.get(['aoVivo', 'titulo', 'autoAbrir', 'token', 'nome']);
  $('status').classList.toggle('on', !!d.aoVivo);
  $('status-txt').textContent = d.aoVivo ? 'BNH está AO VIVO' : 'BNH está offline';
  $('titulo').textContent = d.aoVivo && d.titulo ? d.titulo : '';
  $('auto').checked = d.autoAbrir !== false;
  const conta = $('conta');
  if (d.token) {
    conta.className = 'conta';
    conta.innerHTML = '<b>Conectada</b>' + (d.nome ? ' na conta de ' + d.nome.replace(/[<>&"]/g, '') : '') + '. Você ganha <b>+1 Point</b> a cada 10 minutos de live.';
  } else {
    conta.className = 'conta fora';
    conta.innerHTML = 'Conecte à sua conta do site e ganhe <b>+1 Point</b> a cada 10 minutos de live.<a class="btn" id="conectar" href="#">Conectar minha conta</a>';
    $('conectar').onclick = abrir(SITE + '/#extensao');
  }
}
mostrar();
