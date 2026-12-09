
(function(){
  // Twitch player (a Twitch exige o domínio do site no parâmetro "parent")
  var host=location.hostname;
  if(host && host.indexOf('.')>-1 && document.getElementById('twitch') && !/[?&]overlay=/.test(location.search)){
    var f=document.createElement('iframe');
    f.src='https://player.twitch.tv/?channel=bnhsz&muted=true&parent='+encodeURIComponent(host);
    f.title='Live do bnhsz na Twitch';f.allowFullscreen=true;
    document.getElementById('twitch').appendChild(f);
  }
  // menu lateral
  var lat=document.getElementById('lateral'),b=document.querySelector('.menu-btn'),fundo=document.querySelector('.lat-fundo');
  function abrir(v){lat.classList.toggle('aberto',v);document.body.classList.toggle('menu-aberto',v);b.setAttribute('aria-expanded',v);if(v)lat.querySelector('.lat-fechar').focus()}
  b.addEventListener('click',function(){abrir(true)});
  lat.querySelector('.lat-fechar').addEventListener('click',function(){abrir(false);b.focus()});
  fundo.addEventListener('click',function(){abrir(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&lat.classList.contains('aberto')){abrir(false);b.focus()}});
  lat.addEventListener('click',function(e){var a=e.target.closest('a');if(a)abrir(false)});
  // abrir e fechar as subopções
  var grupos=lat.querySelectorAll('button.lat-item');
  grupos.forEach(function(g){g.addEventListener('click',function(){
    var s=document.getElementById(g.getAttribute('aria-controls')),v=g.getAttribute('aria-expanded')!=='true';
    g.setAttribute('aria-expanded',v);s.classList.toggle('aberto',v);
    // ao abrir, também leva para a parte do site
    var destino={}[g.getAttribute('aria-controls')];
    if(v&&destino){
      if(location.hash!==destino)location.hash=destino;
      else{var d=document.querySelector(destino);if(d)d.scrollIntoView({behavior:'smooth',block:'start'})}
    }
  })});
  // a aba aberta fica marcada no menu pela função rota (js/principal/02-barra-de-cima.js)
  // modo leve
  var t=document.getElementById('leve'),k='bnh-leve';
  // logo 3D: no Chrome/Firefox/Edge/Android toca o vídeo com fundo transparente (leve);
  // no Safari/iPhone (que não mostram esse vídeo transparente) usa a imagem animada.
  // Modo leve ou "reduzir movimento" do aparelho: fica a imagem parada.
  var ua=navigator.userAgent,safari=/AppleWebKit/.test(ua)&&!/Chrome|Chromium|Edg|OPR|SamsungBrowser|Android/.test(ua);
  var calmo=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  function logos(parado){document.querySelectorAll('img.logo-anim').forEach(function(im){
    var v=im.previousElementSibling;if(!(v&&v.classList.contains('logo-video')))v=null;
    if(parado){if(v){v.pause();v.hidden=true}im.hidden=false;im.src=im.dataset.parada;return}
    if(!safari&&im.dataset.video&&!im.dataset.semvideo){
      if(!v){v=document.createElement('video');v.className='logo-video';v.muted=true;v.loop=true;v.autoplay=true;v.playsInline=true;
        v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('role','img');v.setAttribute('aria-label',im.alt||'BNH');
        v.width=+im.getAttribute('width');v.height=+im.getAttribute('height');v.poster=im.dataset.parada;
        v.addEventListener('error',function(){im.dataset.semvideo='1';v.remove();im.hidden=false;im.src=im.dataset.anim},true);
        v.src=im.dataset.video;im.parentNode.insertBefore(v,im)}
      v.hidden=false;im.hidden=true;var pr=v.play();if(pr&&pr.catch)pr.catch(function(){});return}
    if(v){v.pause();v.hidden=true}im.hidden=false;im.src=im.dataset.anim})}
  function set(v){document.body.classList.toggle('leve',v);logos(v);t.setAttribute('aria-pressed',v);t.textContent=v?'Ativar animações':'Pausar animações (modo leve)';try{localStorage.setItem(k,v?'1':'0')}catch(e){}}
  var salvo=null;try{salvo=localStorage.getItem(k)}catch(e){}
  if(salvo==='1')set(true);else logos(salvo==='0'?false:calmo);
  t.addEventListener('click',function(){set(!document.body.classList.contains('leve'))});
  // revelar ao rolar
  var els=document.querySelectorAll('.rev');
  if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{threshold:.12});els.forEach(function(el){io.observe(el)})}
  else els.forEach(function(el){el.classList.add('on')});
})();
