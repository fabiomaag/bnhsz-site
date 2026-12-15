  // ===== Loja: trocar Points por Rubini Coins =====
  // Os preços de verdade ficam no banco (tabela loja_pacotes). Esta lista só aparece se o banco não responder.
  var PACOTES_PADRAO=[{id:'rc-25',quantidade:25,preco:2500},{id:'rc-50',quantidade:50,preco:4750},{id:'rc-100',quantidade:100,preco:9000,destaque:'Mais pedido'},{id:'rc-250',quantidade:250,preco:21250,destaque:'Melhor preço'}];
  // true = cada cartão mostra "Restam X". Com false o limite continua valendo, só não aparece o número.
  var MOSTRAR_ESTOQUE_RC=true;
  var pacotes=null,pacoteEscolhido=null,ljJanela=$('loja-janela');
  function carregarPacotes(forcar){
    guardado('loja_pacotes',60,function(){return sb.from('loja_pacotes').select('*').eq('ativo',true).order('ordem')},forcar).then(function(r){
      pacotes=(r.data&&r.data.length)?r.data:PACOTES_PADRAO;desenharLoja();
    },function(){pacotes=PACOTES_PADRAO;desenharLoja()});
  }
  function desenharLoja(){desenharBausLoja();
    var grade=$('lj-grade');if(!grade)return;
    $('lj-topo-fora').hidden=!!usuario;$('lj-topo-dentro').hidden=!usuario;$('lj-entrar').hidden=!!usuario;$('lj-resgatar').hidden=!usuario;
    $('lj-points').textContent=fmt(saldoPoints);$('lj-rubini').textContent=fmt(saldoRubini);$('lj-gold').textContent=fmt(saldoGold);
    desenharPremios();desenharBoosts();
    if(!pacotes)return;
    grade.textContent='';
    var base=pacotes.reduce(function(m,p){var v=p.preco/p.quantidade;return m===null||v>m?v:m},null);
    pacotes.forEach(function(p){
      var esg=p.estoque!=null&&p.estoque<1;
      var c=document.createElement('article');c.className='lj-card'+(p.destaque&&!esg?' destaque':'')+(esg?' esgotado':'');
      var n=p.quantidade>=250?4:p.quantidade>=100?3:p.quantidade>=50?2:1,pilha='';
      for(var i=0;i<n;i++)pilha+='<span class="rc" aria-hidden="true"></span>';
      var desc=Math.round((1-(p.preco/p.quantidade)/base)*100);
      c.innerHTML=(p.destaque?'<span class="lj-selo"></span>':'')+'<div class="lj-pilha">'+pilha+'</div><div class="lj-qtd"><b>'+fmt(p.quantidade)+'</b><span>Rubini Coins</span></div><div class="lj-preco"><span class="rc pc" aria-hidden="true"></span>'+fmt(p.preco)+' <small>Points</small></div><p class="lj-desc">'+(desc>0?'Economize '+desc+'%':'')+'</p>';
      if(p.destaque)c.querySelector('.lj-selo').textContent=p.destaque;
      c.insertBefore(horasLive(p.preco),c.querySelector('.lj-desc'));
      if(p.estoque!=null&&(esg||MOSTRAR_ESTOQUE_RC)){var rs=document.createElement('p');rs.className='lj-restam';
        if(esg)rs.textContent='Esgotado';else rs.innerHTML='Restam <b>'+fmt(p.estoque)+'</b>';c.insertBefore(rs,c.querySelector('.lj-desc'))}
      var b=document.createElement('button');b.type='button';b.className='btn btn-roxo';
      if(esg){b.textContent='Esgotado';b.disabled=true;b.setAttribute('aria-disabled','true');c.appendChild(b)}
      else if(!usuario){b.textContent='Entrar pra trocar';b.onclick=login;c.appendChild(b)}
      else if(saldoPoints>=p.preco){b.textContent='Trocar';b.onclick=function(){abrirCompra(p)};c.appendChild(b)}
      else{
        var f=document.createElement('div'),falta=p.preco-saldoPoints,horas=Math.ceil(falta/60);
        f.className='lj-falta';
        f.innerHTML='<div class="lj-barra"><i style="width:'+Math.max(2,Math.floor(saldoPoints/p.preco*100))+'%"></i></div><p>Faltam <b>'+fmt(falta)+'</b> Points</p>';
        b.textContent='Points insuficientes';b.disabled=true;b.setAttribute('aria-disabled','true');f.appendChild(b);c.appendChild(f);
      }
      grade.appendChild(c);
    });
  }
  function abrirCompra(p){
    pacoteEscolhido=p;$('lj-confirmar').hidden=false;$('lj-feito').hidden=true;$('lj-j-erro').textContent='';
    $('lj-j-preco').textContent=fmt(p.preco);$('lj-j-qtd').textContent=fmt(p.quantidade);$('lj-j-sobra').textContent=fmt(saldoPoints-p.preco);
    $('lj-j-ok').disabled=false;$('lj-j-ok').textContent='Confirmar troca';
    if(ljJanela.showModal)ljJanela.showModal();else ljJanela.setAttribute('open','');
  }
  function fecharCompra(){if(ljJanela.close)ljJanela.close();else ljJanela.removeAttribute('open')}
  $('lj-j-cancelar').addEventListener('click',fecharCompra);
  $('lj-j-fechar').addEventListener('click',fecharCompra);
  ljJanela.addEventListener('click',function(e){if(e.target===ljJanela)fecharCompra()});
  $('lj-j-resgatar').addEventListener('click',function(){fecharCompra();abrirResgate()});
  $('lj-resgatar').addEventListener('click',function(){abrirResgate()});
  $('lj-j-ok').addEventListener('click',function(){
    var p=pacoteEscolhido,bt=$('lj-j-ok');if(!p)return;
    bt.disabled=true;bt.textContent='Trocando…';$('lj-j-erro').textContent='';
    sb.rpc('comprar_pacote',{p_pacote:p.id}).then(function(r){
      if(r.error){
        var m=r.error.message||'';
        $('lj-j-erro').textContent=/insuficientes/.test(m)?'Você não tem Points suficientes pra esse pacote.':/esgotado/.test(m)?'Esse pacote acabou de esgotar.':/não está à venda/.test(m)?'Esse pacote saiu da loja. Atualize a página.':/Entre com/.test(m)?'Sua sessão acabou. Entre com a Twitch de novo.':'Não deu pra trocar agora. Tente de novo em alguns minutos.';
        bt.disabled=false;bt.textContent='Confirmar troca';if(/esgotado|não está/.test(m))carregarPacotes(true);return;
      }
      var d=r.data||{};if(d.estoque!=null)p.estoque=Number(d.estoque);saldoPoints=Number(d.points)||0;saldoRubini=Number(d.rubini_coins)||0;
      $('mc-points').textContent=fmt(saldoPoints);$('br-points').textContent=fmt(saldoPoints);$('mc-rubini').textContent=fmt(saldoRubini);$('br-rubini').textContent=fmt(saldoRubini);
      $('lj-feito-txt').textContent=fmt(p.quantidade)+' Rubini Coins foram pro seu saldo do site (agora você tem '+fmt(saldoRubini)+'). Pra receber no jogo, peça o resgate e o BNH envia pro seu personagem.';
      $('lj-confirmar').hidden=true;$('lj-feito').hidden=false;desenharLoja();
      carregarExtrato(0);
    });
  });
  carregarPacotes();

