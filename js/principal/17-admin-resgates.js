  // ===== página do admin: pedidos de resgate =====
  var pedidos=[],filtro='pendente';
  var ST={pendente:'Pendente',pago:'Pago',recusado:'Recusado'};
  function dataHora(d){return new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})}
  function el(t,c,txt){var e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e}
  // na aba Pagos, o último que foi marcado como pago aparece primeiro (vale também para prêmios e PIX)
  function ordemPagos(lista){
    if(filtro!=='pago')return lista;
    return lista.sort(function(a,b){return new Date(b.resolvido_em||b.criado_em)-new Date(a.resolvido_em||a.criado_em)});
  }
  function desenharAdmin(){
    var pend=pedidos.filter(function(p){return p.status==='pendente'});
    $('ad-n-pend').textContent=fmt(pend.length);
    comMoeda($('ad-q-pend'),fmt(pend.reduce(function(a,p){return a+p.quantidade},0)));
    comMoeda($('ad-q-pago'),fmt(pedidos.filter(function(p){return p.status==='pago'}).reduce(function(a,p){return a+p.quantidade},0)));
    var ul=$('ad-lista');ul.textContent='';
    var lista=ordemPagos(pedidos.filter(function(p){return filtro==='todos'||p.status===filtro}));
    if(!lista.length){ul.appendChild(el('li','vazio',filtro==='pendente'?'Nenhum pedido esperando. Tudo em dia!':'Nada por aqui.'));return}
    lista.forEach(function(p){
      var li=el('li'),esq=el('div'),pers=el('span','ad-pers',p.personagem),cp=el('button','mc-link','Copiar');
      cp.type='button';cp.addEventListener('click',function(){navigator.clipboard&&navigator.clipboard.writeText(p.personagem).then(function(){cp.textContent='Copiado!';setTimeout(function(){cp.textContent='Copiar'},1500)})});
      pers.appendChild(cp);esq.appendChild(pers);
      esq.appendChild(el('span','ad-info','Twitch: '+(p.twitch_login||p.nome||'?')+' · pedido em '+dataHora(p.criado_em)+(p.resolvido_em?' · resolvido em '+dataHora(p.resolvido_em):'')));
      var qtd=el('div','ad-qtd');comMoeda(qtd,fmt(p.quantidade));qtd.appendChild(el('small',null,'Rubini Coins'));
      var acoes=el('div','ad-acoes');acoes.appendChild(el('span','st st-'+p.status,ST[p.status]||p.status));
      if(p.status==='pendente'){
        var pago=el('button','btn btn-verde','Marcar como pago'),rec=el('button','btn btn-vermelho','Recusar');
        pago.type=rec.type='button';
        pago.addEventListener('click',function(){marcar(p,'pago',[pago,rec])});
        rec.addEventListener('click',function(){
          if(rec.dataset.certeza!=='1'){rec.dataset.certeza='1';rec.textContent='Confirmar recusa (devolve as moedas)';return}
          marcar(p,'recusado',[pago,rec]);
        });
        acoes.appendChild(pago);acoes.appendChild(rec);
      }
      li.appendChild(esq);li.appendChild(qtd);li.appendChild(acoes);ul.appendChild(li);
    });
  }
  function marcar(p,status,bts){
    bts.forEach(function(b){b.disabled=true});
    sb.rpc('marcar_resgate',{p_id:p.id,p_status:status}).then(function(r){
      if(r.error){bts.forEach(function(b){b.disabled=false});alertaAdmin(r.error.message==='Esse pedido já foi resolvido'?'Esse pedido já tinha sido resolvido.':'Não deu pra salvar. Tente de novo.');carregarPedidos();return}
      p.status=status;p.resolvido_em=new Date().toISOString();desenharAdmin();
    });
  }
  function alertaAdmin(t){var a=$('ad-aviso');a.textContent=t;a.hidden=false;setTimeout(function(){a.hidden=true},4000)}
  function carregarPedidos(){
    sb.from('resgates').select('id,twitch_login,nome,personagem,quantidade,status,criado_em,resolvido_em').order('criado_em',{ascending:false}).limit(500).then(function(r){
      if(r.error){$('ad-aviso').textContent='Não deu pra carregar os pedidos. Atualize a página.';$('ad-aviso').hidden=false;return}
      pedidos=r.data||[];$('ad-aviso').hidden=true;$('ad-painel').hidden=false;desenharAdmin();carregarPedidosPremio();carregarPedidosPix();
    });
  }
  function abrirAdmin(){
    if(!usuario){$('ad-aviso').textContent='Entre com a conta da Twitch do BNH pra ver os pedidos.';$('ad-aviso').hidden=false;$('ad-painel').hidden=true;return}
    if(!admin){$('ad-aviso').textContent='Esta página é só do BNH.';$('ad-aviso').hidden=false;$('ad-painel').hidden=true;return}
    carregarPedidos();
  }
  window.bnhAbrirAdmin=function(){if(usuario)abrirAdmin()};
  [].forEach.call(document.querySelectorAll('[data-filtro]'),function(b){
    b.addEventListener('click',function(){
      filtro=b.dataset.filtro;
      [].forEach.call(document.querySelectorAll('[data-filtro]'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
      desenharAdmin();
    });
  });
  $('ad-atualizar').addEventListener('click',carregarPedidos);

