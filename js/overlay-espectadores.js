/* ===== Overlay de espectadores (16/12): bnhsz.com.br/?overlay=espectadores, aberto no OBS como "Navegador".
   Fundo transparente; um cartão com o ícone da Twitch e da Kick, quantas pessoas assistem em cada uma e o total.
   Os números vêm de /api/espectadores (servidor/servidor.mjs, que pergunta à Twitch e à Kick de 30 em 30 s).
   Se uma plataforma estiver fora do ar (ou a Kick ainda sem as chaves), ela aparece apagada com "OFF" e o total
   soma só a outra. Os números mudam contando devagar até o valor novo.
   ?overlay=espectadores&teste=1 mostra números de mentira (pra posicionar no OBS sem esperar a live).
   Este arquivo não faz nada fora desse endereço. ===== */
(function(){
  if(!/[?&]overlay=espectadores\b/.test(location.search))return;
  var caixa=document.getElementById('ov-espect');if(!caixa)return;
  var TESTE=/[?&]teste=1\b/.test(location.search);
  var ICO={
    twitch:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"/></svg>',
    kick:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z"/></svg>'
  };
  caixa.innerHTML='<div class="oe-card">'+
    '<div class="oe-titulo">Assistindo agora</div>'+
    '<div class="oe-linha">'+
      '<div class="oe-plat oe-twitch oe-off" data-p="twitch"><span class="oe-ico">'+ICO.twitch+'</span><span class="oe-num">0</span><span class="oe-offtxt">Off</span></div>'+
      '<div class="oe-plat oe-kick oe-off" data-p="kick"><span class="oe-ico">'+ICO.kick+'</span><span class="oe-num">0</span><span class="oe-offtxt">Off</span></div>'+
      '<div class="oe-total"><span class="oe-rot">Total</span><span class="oe-num">0</span></div>'+
    '</div></div>';
  var el={
    twitch:caixa.querySelector('.oe-twitch'),kick:caixa.querySelector('.oe-kick'),
    total:caixa.querySelector('.oe-total')
  };
  var fmt=function(n){return Math.round(n).toLocaleString('pt-BR')};
  // conta do número antigo até o novo em ~1,2 s (devagar no fim) e dá um pulinho
  function animar(alvo,novo){
    var num=alvo.querySelector('.oe-num'),de=+(num.dataset.v||0);
    if(de===novo)return;
    num.dataset.v=novo;
    cancelAnimationFrame(num._raf);
    var t0=performance.now(),dur=1200;
    (function passo(t){
      var k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);
      num.textContent=fmt(de+(novo-de)*e);
      if(k<1)num._raf=requestAnimationFrame(passo);
    })(t0);
    num.classList.remove('oe-pulo','oe-sobe','oe-desce');void num.offsetWidth;
    num.classList.add('oe-pulo',novo>de?'oe-sobe':'oe-desce');
  }
  function receber(d){
    if(!d)return;
    ['twitch','kick'].forEach(function(p){
      var x=d[p]||{},on=!!x.aoVivo;
      el[p].classList.toggle('oe-off',!on);
      animar(el[p],on?(+x.espectadores||0):0);
    });
    animar(el.total,(d.twitch&&d.twitch.aoVivo?+d.twitch.espectadores||0:0)+(d.kick&&d.kick.aoVivo?+d.kick.espectadores||0:0));
    caixa.classList.add('oe-on');
  }
  if(TESTE){
    var tw=128,kk=43,n=0;
    var ciclo=function(){
      n++;
      tw=Math.max(0,tw+Math.round((Math.random()-.4)*14));
      kk=Math.max(0,kk+Math.round((Math.random()-.4)*8));
      // de vez em quando a Kick "cai" por um tempo, pra ver como fica com uma só no ar
      var kickOn=(n%8)<6;
      receber({twitch:{aoVivo:true,espectadores:tw},kick:{aoVivo:kickOn,espectadores:kk}});
      setTimeout(ciclo,4000);
    };
    setTimeout(ciclo,300);
  }else{
    var perguntar=function(){
      fetch('/api/espectadores',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(receber,function(){}).then(function(){setTimeout(perguntar,15000)});
    };
    perguntar();
  }
})();
