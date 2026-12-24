  // ===== página do admin: pedidos de prêmios =====
  var pedidosPremio=[],ST_PR={pendente:'Pendente',enviado:'Enviado',recusado:'Recusado'};
  function desenharAdminPremios(){
    var ul=$('ad-premios');ul.textContent='';
    var lista=ordemPagos(pedidosPremio.filter(function(p){return filtro==='todos'||p.status===filtro||(filtro==='pago'&&p.status==='enviado')}));
    if(!lista.length){ul.appendChild(el('li','vazio',filtro==='pendente'?'Nenhum prêmio esperando envio.':'Nada por aqui.'));return}
    lista.forEach(function(p){
      var li=el('li'),esq=el('div');
      esq.appendChild(el('span','ad-pers',p.premio_nome));
      esq.appendChild(el('span','ad-info','Twitch: '+(p.twitch_login||p.apelido||'?')+' · pedido em '+dataHora(p.criado_em)+(p.resolvido_em?' · resolvido em '+dataHora(p.resolvido_em):'')+(p.rastreio?' · rastreio '+p.rastreio:'')));
      if(p.twitch_login){var lk=el('a','mc-link','Abrir o perfil na Twitch');lk.href='https://www.twitch.tv/'+encodeURIComponent(p.twitch_login);lk.target='_blank';lk.rel='noopener';esq.appendChild(lk)}
      var qtd=el('div','ad-qtd',fmt(p.preco));qtd.appendChild(el('small',null,'Points'));
      var acoes=el('div','ad-acoes');acoes.appendChild(el('span','st st-'+p.status,ST_PR[p.status]||p.status));
      if(p.status==='pendente'){
        var rast=el('div','ad-rastreio'),inp=el('input');inp.placeholder='Código de rastreio (opcional)';inp.maxLength=40;rast.appendChild(inp);
        var env=el('button','btn btn-verde','Marcar como enviado'),rec=el('button','btn btn-vermelho','Recusar');
        env.type=rec.type='button';
        env.addEventListener('click',function(){marcarPremio(p,'enviado',inp.value,[env,rec])});
        rec.addEventListener('click',function(){
          if(rec.dataset.certeza!=='1'){rec.dataset.certeza='1';rec.textContent='Confirmar recusa (devolve os Points)';return}
          marcarPremio(p,'recusado','',[env,rec]);
        });
        acoes.appendChild(rast);acoes.appendChild(env);acoes.appendChild(rec);
      }
      li.appendChild(esq);li.appendChild(qtd);li.appendChild(acoes);ul.appendChild(li);
    });
  }
  function marcarPremio(p,status,rastreio,bts){
    bts.forEach(function(b){b.disabled=true});
    sb.rpc('marcar_premio',{p_id:p.id,p_status:status,p_rastreio:rastreio||null}).then(function(r){
      if(r.error){bts.forEach(function(b){b.disabled=false});alertaAdmin(r.error.message==='Esse pedido já foi resolvido'?'Esse pedido já tinha sido resolvido.':'Não deu pra salvar. Tente de novo.');carregarPedidosPremio();return}
      p.status=status;p.rastreio=rastreio||null;p.resolvido_em=new Date().toISOString();desenharAdminPremios();
    });
  }
  function carregarPedidosPremio(){
    sb.from('premio_pedidos').select('*').order('criado_em',{ascending:false}).limit(500).then(function(r){
      pedidosPremio=(r&&r.data)||[];desenharAdminPremios();
    },function(){});
  }
  $('ad-atualizar').addEventListener('click',carregarPedidosPremio);
  [].forEach.call(document.querySelectorAll('[data-filtro]'),function(b){b.addEventListener('click',desenharAdminPremios)});

