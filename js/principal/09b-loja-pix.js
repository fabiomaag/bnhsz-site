  // ===== Loja > PIX: trocar Points por dinheiro no PIX (o BNH paga à mão) =====
  // Preço de verdade fica no banco (tabela loja_pix). Esta lista só aparece se o banco não responder.
  // Conta: 1.000 Rubini Coins = R$ 83 e 1 RC = 100 Points; o PIX paga 90% do valor das RC
  // (preço em Points = valor do PIX / 0,9 / 0,083 x 100, arredondado pra cima de 100 em 100).
  var PIX_PADRAO=[{id:'pix-5',valor:5,preco:6700},{id:'pix-10',valor:10,preco:13400},{id:'pix-25',valor:25,preco:33500},{id:'pix-50',valor:50,preco:67000}];
  var ofertasPix=null,pixEscolhido=null,pxJanela=$('pix-janela');
  function reais(v){v=Number(v)||0;return 'R$ '+(v%1?v.toFixed(2).replace('.',','):fmt(v))}
  function carregarPix(forcar){
    guardado('loja_pix',60,function(){return sb.from('loja_pix').select('id,valor,preco,estoque,ordem').eq('ativo',true).order('ordem')},forcar).then(function(r){
      ofertasPix=(r.data&&r.data.length)?r.data:PIX_PADRAO;desenharPix();
    },function(){ofertasPix=PIX_PADRAO;desenharPix()});
  }
  function desenharPix(){
    var grade=$('lj-pix');if(!grade||!ofertasPix)return;
    grade.textContent='';
    ofertasPix.forEach(function(p){
      var esg=p.estoque!=null&&p.estoque<1;
      var c=document.createElement('article');c.className='lj-card lj-pix'+(esg?' esgotado':'');
      c.innerHTML='<div class="lj-pilha px-pilha"><span class="px-nota" aria-hidden="true">R$</span><span class="rc lc" aria-hidden="true"></span></div><div class="lj-qtd px-qtd"><b></b><span>no PIX</span></div><div class="lj-preco"><span class="rc pc" aria-hidden="true"></span>'+fmt(p.preco)+' <small>Points</small></div>';
      c.querySelector('.px-qtd b').textContent=reais(p.valor);
      if(p.estoque!=null){var rs=document.createElement('p');rs.className='lj-restam';if(esg)rs.textContent='Esgotado';else rs.innerHTML='Restam <b>'+fmt(p.estoque)+'</b>';c.appendChild(rs)}
      var b=document.createElement('button');b.type='button';b.className='btn btn-roxo';
      if(esg){b.textContent='Esgotado';b.disabled=true;b.setAttribute('aria-disabled','true');c.appendChild(b)}
      else if(!usuario){b.textContent='Entrar pra trocar';b.onclick=login;c.appendChild(b)}
      else if(saldoPoints>=p.preco){b.textContent='Trocar';b.onclick=function(){abrirPix(p)};c.appendChild(b)}
      else{
        var f=document.createElement('div'),falta=p.preco-saldoPoints;
        f.className='lj-falta';
        f.innerHTML='<div class="lj-barra"><i style="width:'+Math.max(2,Math.floor(saldoPoints/p.preco*100))+'%"></i></div><p>Faltam <b>'+fmt(falta)+'</b> Points</p>';
        b.textContent='Points insuficientes';b.disabled=true;b.setAttribute('aria-disabled','true');f.appendChild(b);c.appendChild(f);
      }
      grade.appendChild(c);
    });
  }
  function abrirPix(p){
    pixEscolhido=p;$('px-passo1').hidden=false;$('px-feito').hidden=true;$('px-erro').textContent='';
    $('px-nome').textContent='PIX de '+reais(p.valor);$('px-preco').textContent=fmt(p.preco);$('px-sobra').textContent=fmt(saldoPoints-p.preco);
    $('px-ok').disabled=false;$('px-ok').textContent='Confirmar troca';
    if(pxJanela.showModal)pxJanela.showModal();else pxJanela.setAttribute('open','');
    setTimeout(function(){$('px-chave').focus()},30);
  }
  function fecharPix(){if(pxJanela.close)pxJanela.close();else pxJanela.removeAttribute('open')}
  $('px-cancelar').addEventListener('click',fecharPix);
  $('px-fechar').addEventListener('click',fecharPix);
  pxJanela.addEventListener('click',function(e){if(e.target===pxJanela)fecharPix()});
  $('px-form').addEventListener('submit',function(e){
    e.preventDefault();
    var p=pixEscolhido,bt=$('px-ok'),er=$('px-erro');if(!p)return;er.textContent='';
    var chave=$('px-chave').value.trim(),nome=$('px-titular').value.replace(/\s+/g,' ').trim();
    if(chave.length<5){er.textContent='Escreva a sua chave PIX (CPF, celular, e-mail ou chave aleatória).';$('px-chave').focus();return}
    if(nome.length<3){er.textContent='Escreva o nome de quem vai receber, igual ao do banco.';$('px-titular').focus();return}
    bt.disabled=true;bt.textContent='Trocando…';
    sb.rpc('trocar_pix',{p_oferta:p.id,p_chave:chave,p_nome:nome}).then(function(r){
      if(r.error){
        var m=r.error.message||'';
        er.textContent=/insuficientes/.test(m)?'Você não tem Points suficientes pra essa oferta.':/assista/.test(m)?'Pra trocar por PIX você precisa ter pelo menos 2 horas de live assistida.':/esgotad/.test(m)?'Essa oferta acabou de esgotar.':/não está à venda/.test(m)?'Essa oferta saiu da loja. Atualize a página.':/chave/i.test(m)?'Confira a sua chave PIX.':/Nome inválido/.test(m)?'Confira o nome de quem recebe.':/Entre com/.test(m)?'Sua sessão acabou. Entre com a Twitch de novo.':'Não deu pra trocar agora. Tente de novo em alguns minutos.';
        bt.disabled=false;bt.textContent='Confirmar troca';if(/esgotad|não está/.test(m))carregarPix(true);return;
      }
      var d=r.data||{};saldoPoints=Number(d.points)||0;if(d.estoque!=null)p.estoque=Number(d.estoque);
      $('mc-points').textContent=fmt(saldoPoints);$('br-points').textContent=fmt(saldoPoints);
      $('px-feito-txt').textContent='Seu pedido de PIX de '+reais(p.valor)+' foi registrado. O BNH vai fazer o PIX pra chave que você informou, é só aguardar.';
      $('px-passo1').hidden=true;$('px-feito').hidden=false;$('px-chave').value='';
      desenharLoja();carregarExtrato(0);
    });
  });
  // ===== página do admin: pedidos de PIX =====
  var pedidosPix=[],ST_PX={pendente:'Pendente',pago:'Pago',recusado:'Recusado'};
  function desenharAdminPix(){
    var ul=$('ad-pix');if(!ul)return;ul.textContent='';
    var lista=ordemPagos(pedidosPix.filter(function(p){return filtro==='todos'||p.status===filtro}));
    if(!lista.length){ul.appendChild(el('li','vazio',filtro==='pendente'?'Nenhum PIX esperando pagamento.':'Nada por aqui.'));return}
    lista.forEach(function(p){
      var li=el('li'),esq=el('div'),ch=el('span','ad-pers','Chave: '+p.chave),cp=el('button','mc-link','Copiar');
      cp.type='button';cp.addEventListener('click',function(){navigator.clipboard&&navigator.clipboard.writeText(p.chave).then(function(){cp.textContent='Copiado!';setTimeout(function(){cp.textContent='Copiar'},1500)})});
      ch.appendChild(cp);esq.appendChild(ch);
      esq.appendChild(el('span','ad-info','Recebe: '+(p.titular||'?')+' · Twitch: '+(p.twitch_login||p.apelido||'?')+' · '+fmt(p.preco)+' Points · pedido em '+dataHora(p.criado_em)+(p.resolvido_em?' · resolvido em '+dataHora(p.resolvido_em):'')));
      var qtd=el('div','ad-qtd',reais(p.valor));qtd.appendChild(el('small',null,'no PIX'));
      var acoes=el('div','ad-acoes');acoes.appendChild(el('span','st st-'+p.status,ST_PX[p.status]||p.status));
      if(p.status==='pendente'){
        var pago=el('button','btn btn-verde','Marcar como pago'),rec=el('button','btn btn-vermelho','Recusar');
        pago.type=rec.type='button';
        pago.addEventListener('click',function(){marcarPix(p,'pago',[pago,rec])});
        rec.addEventListener('click',function(){
          if(rec.dataset.certeza!=='1'){rec.dataset.certeza='1';rec.textContent='Confirmar recusa (devolve os Points)';return}
          marcarPix(p,'recusado',[pago,rec]);
        });
        acoes.appendChild(pago);acoes.appendChild(rec);
      }
      li.appendChild(esq);li.appendChild(qtd);li.appendChild(acoes);ul.appendChild(li);
    });
  }
  function marcarPix(p,status,bts){
    bts.forEach(function(b){b.disabled=true});
    sb.rpc('marcar_pix',{p_id:p.id,p_status:status}).then(function(r){
      if(r.error){bts.forEach(function(b){b.disabled=false});alertaAdmin(r.error.message==='Esse pedido já foi resolvido'?'Esse pedido já tinha sido resolvido.':'Não deu pra salvar. Tente de novo.');carregarPedidosPix();return}
      p.status=status;p.resolvido_em=new Date().toISOString();desenharAdminPix();
    });
  }
  function carregarPedidosPix(){
    sb.from('pix_pedidos').select('*').order('criado_em',{ascending:false}).limit(200).then(function(r){
      pedidosPix=(r&&!r.error&&r.data)||[];desenharAdminPix();
    },function(){});
  }
  [].forEach.call(document.querySelectorAll('[data-filtro]'),function(b){b.addEventListener('click',function(){setTimeout(desenharAdminPix,0)})});
  // As ofertas só são pedidas ao banco quando a pessoa abre a aba PIX (e ficam guardadas por 1 hora).
  (function(){var ab=document.querySelector('.lj-abas [data-aba="pix"]');if(!ab)return;ab.addEventListener('click',function(){if(!ofertasPix)carregarPix()});if(ab.classList.contains('on'))carregarPix()})();
