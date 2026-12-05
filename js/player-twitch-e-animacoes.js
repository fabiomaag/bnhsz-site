
(function(){
  // Twitch player (a Twitch exige o domínio do site no parâmetro "parent")
  var host=location.hostname;
  if(host && host.indexOf('.')>-1 && document.getElementById('twitch')){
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
  // marcar no menu a parte do site que está na tela
  var itens=lat.querySelectorAll('[data-sec]');
  if('IntersectionObserver' in window){
    var vis=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var id=e.target.id;itens.forEach(function(i){i.classList.toggle('ativo',i.getAttribute('data-sec')===id)})}})},{rootMargin:'-45% 0px -50% 0px'});
    itens.forEach(function(i){var s=document.getElementById(i.getAttribute('data-sec'));if(s)vis.observe(s)});
  }
  // modo leve
  var t=document.getElementById('leve'),k='bnh-leve';
  function set(v){document.body.classList.toggle('leve',v);document.querySelectorAll('img.logo-anim').forEach(function(im){if(!im.dataset.anim)im.dataset.anim=im.getAttribute('src');im.src=v?im.dataset.parada:im.dataset.anim});t.setAttribute('aria-pressed',v);t.textContent=v?'Ativar animações':'Pausar animações (modo leve)';try{localStorage.setItem(k,v?'1':'0')}catch(e){}}
  try{if(localStorage.getItem(k)==='1')set(true)}catch(e){}
  t.addEventListener('click',function(){set(!document.body.classList.contains('leve'))});
  // revelar ao rolar
  var els=document.querySelectorAll('.rev');
  if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{threshold:.12});els.forEach(function(el){io.observe(el)})}
  else els.forEach(function(el){el.classList.add('on')});
})();
