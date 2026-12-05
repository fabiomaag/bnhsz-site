  // ===== Aviso "não está farmando" à esquerda do botão Status do farm =====
  $('br-nofarm').addEventListener('click',function(e){e.stopPropagation();$('br-farm').click()});
  // aparece quando falta algo: não entrou no site, ou a live está no ar e a Twitch ainda não mostrou a pessoa no chat
  function desenharNoFarm(falta){
    var el=$('br-nofarm');if(!el)return;
    el.hidden=!falta;if(falta)posNoFarm();
  }

  // fica à esquerda da barra; se não couber (tela menor), desce para logo abaixo dela
  function posNoFarm(){
    var el=$('br-nofarm');if(!el||el.hidden||el.parentNode!==barra||brMq.matches||barra.closest('.centro'))return;
    el.classList.remove('embaixo');
    if(barra.getBoundingClientRect().left-14-el.offsetWidth<12)el.classList.add('embaixo');
  }
  window.addEventListener('resize',posNoFarm);
