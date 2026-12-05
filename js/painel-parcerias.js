/* Painel "Parcerias" da coluna da direita: alterna sozinho entre RubinOT e Dracoins.
   Para de trocar enquanto o mouse está em cima, e não anima no modo leve. */
(function(){
  var box=document.getElementById('bx-slides');if(!box)return;
  var slides=box.querySelectorAll('.bx-slide'),pontos=document.querySelectorAll('.bx-pontos button'),atual=0,parado=false,timer;
  function mostra(n){
    if(n===atual)return;
    slides[atual].classList.remove('on');slides[atual].classList.add('sai');
    var velho=slides[atual];setTimeout(function(){velho.classList.remove('sai')},650);
    atual=n;slides[atual].classList.add('on');
    pontos.forEach(function(p,i){p.classList.toggle('on',i===atual);p.setAttribute('aria-pressed',i===atual?'true':'false')});
  }
  function proximo(){if(!parado&&!document.body.classList.contains('leve')&&!document.hidden)mostra((atual+1)%slides.length)}
  function liga(){clearInterval(timer);timer=setInterval(proximo,6000)}
  pontos.forEach(function(p,i){p.addEventListener('click',function(){mostra(i);liga()})});
  var bx=document.getElementById('bx-parc');
  bx.addEventListener('mouseenter',function(){parado=true});bx.addEventListener('mouseleave',function(){parado=false});
  bx.addEventListener('focusin',function(){parado=true});bx.addEventListener('focusout',function(){parado=false});
  liga();
})();
