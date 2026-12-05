  // ===== Aviso "não está farmando" à esquerda do botão Status do farm =====
  $('br-nofarm').addEventListener('click',function(e){e.stopPropagation();$('br-farm').click()});
  function desenharNoFarm(itens,falta,live,recente,celular){
    var el=$('br-nofarm');if(!el)return;
    var conferindo=!extRespondeu;
    var mostra=!conferindo&&falta>0;
    if(celular&&extRespondeu)mostra=true;
    el.hidden=!mostra;if(mostra)posNoFarm();
  }

  // fica à esquerda da barra; se não couber (tela menor), desce para logo abaixo dela
  function posNoFarm(){
    var el=$('br-nofarm');if(!el||el.hidden||el.parentNode!==barra||brMq.matches)return;
    el.classList.remove('embaixo');
    var lat=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lat'))||0;
    if(barra.getBoundingClientRect().left-14-el.offsetWidth<lat+12)el.classList.add('embaixo');
  }
  window.addEventListener('resize',posNoFarm);
