  // ===== resgatar Rubini Coins =====
  var janela=$('resgate-janela'),rjErro=$('rj-erro'),rjPers=$('rj-personagem'),rjQtd=$('rj-qtd'),rjEnviar=$('rj-enviar');
  function abrirResgate(){
    rjErro.textContent='';$('rj-pedido').hidden=false;$('rj-ok').hidden=true;
    $('rj-saldo').textContent=fmt(saldoRubini);rjQtd.max=saldoRubini;rjQtd.value=saldoRubini>0?saldoRubini:'';
    try{rjPers.value=localStorage.getItem('bnh-personagem')||''}catch(e){}
    if(saldoRubini<1)rjErro.textContent='Você ainda não tem Rubini Coins pra resgatar.';
    rjEnviar.disabled=saldoRubini<1;
    if(janela.showModal)janela.showModal();else janela.setAttribute('open','');
    setTimeout(function(){(rjPers.value?rjQtd:rjPers).focus()},30);
  }
  function fecharResgate(){if(janela.close)janela.close();else janela.removeAttribute('open')}
  $('mc-resgatar').addEventListener('click',abrirResgate);
  $('rj-cancelar').addEventListener('click',fecharResgate);
  $('rj-fechar').addEventListener('click',fecharResgate);
  janela.addEventListener('click',function(e){if(e.target===janela)fecharResgate()});
  var ERROS={'Saldo insuficiente':'Você não tem Rubini Coins suficientes.','Nome de personagem inválido':'Confira o nome do personagem (só letras e espaços, de 2 a 30).','Quantidade inválida':'Escolha uma quantidade a partir de 1.'};
  $('rj-form').addEventListener('submit',function(e){
    e.preventDefault();rjErro.textContent='';
    var nome=rjPers.value.replace(/\s+/g,' ').trim(),q=Number(rjQtd.value);
    if(!/^[A-Za-z][A-Za-z' -]{1,29}$/.test(nome)){rjErro.textContent=ERROS['Nome de personagem inválido'];rjPers.focus();return}
    if(!Number.isInteger(q)||q<1){rjErro.textContent=ERROS['Quantidade inválida'];rjQtd.focus();return}
    if(q>saldoRubini){rjErro.textContent='Você só tem '+fmt(saldoRubini)+' Rubini Coins.';rjQtd.focus();return}
    rjEnviar.disabled=true;rjEnviar.textContent='Enviando…';
    sb.rpc('pedir_resgate',{p_personagem:nome,p_quantidade:q}).then(function(r){
      if(r.error){var m=r.error.message||'';rjErro.textContent=ERROS[m]||'Não deu pra enviar agora. Tente de novo.';return}
      try{localStorage.setItem('bnh-personagem',nome)}catch(e){}
      saldoRubini=Number(r.data)||0;$('mc-rubini').textContent=fmt(saldoRubini);$('br-rubini').textContent=fmt(saldoRubini);desenharLoja();
      comMoeda($('rj-ok-txt'),fmt(q)+' Rubini Coins para '+nome+'. O BNH vai mandar no jogo, é só aguardar.');
      $('rj-pedido').hidden=true;$('rj-ok').hidden=false;
      carregarExtrato(0);
    }).finally(function(){rjEnviar.disabled=false;rjEnviar.textContent='Pedir resgate'});
  });

