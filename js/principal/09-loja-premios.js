  // ===== Loja > Prêmios: trocar Points por prêmios físicos =====
  // Preço e estoque de verdade ficam no banco (tabela loja_premios). Esta lista só aparece se o banco não responder.
  var PREMIOS_PADRAO=[
    {id:'teclado-hyperx-mkw100',nome:'Teclado HyperX Alloy MKW100',descricao:'Teclado Mecânico Gamer HyperX Alloy MKW100, RGB, Switch Red, Full Size, US, Preto',imagem:'/premios/teclado-hyperx-mkw100.webp',preco:158000,estoque:1},
    {id:'mouse-attack-shark-x11',nome:'Mouse Attack Shark X11',descricao:'Mouse Gamer sem Fio Attack Shark X11 com Base de Carregamento Magnético RGB, Tri-Mode, 22.000 DPI, 5 Botões, Preto',imagem:'/premios/mouse-attack-shark-x11.webp',preco:95000,estoque:1}
  ];
  // Fotos guardadas no próprio site (sem fundo). Valem no lugar do link do banco.
  var FOTOS_PREMIOS={'teclado-hyperx-mkw100':'/premios/teclado-hyperx-mkw100.webp','mouse-attack-shark-x11':'/premios/mouse-attack-shark-x11.webp'};
  function fotoDe(p){return FOTOS_PREMIOS[p.id]||p.imagem}
  var premios=null,premioEscolhido=null,pjJanela=$('premio-janela');
  function carregarPremios(forcar){
    guardado('loja_premios',10,function(){return sb.from('loja_premios').select('id,nome,descricao,imagem,preco,estoque,ordem').eq('ativo',true).order('ordem')},forcar).then(function(r){
      premios=(r.data&&r.data.length)?r.data:PREMIOS_PADRAO;desenharPremios();
    },function(){premios=PREMIOS_PADRAO;desenharPremios()});
  }
  function fotoPremio(src,alt){
    var box=document.createElement('div');box.className='lj-foto';
    if(!src){box.classList.add('sem-foto');return box}
    var i=document.createElement('img');i.alt=alt||'';i.loading='lazy';i.referrerPolicy='no-referrer';i.src=src;
    i.onerror=function(){i.remove();box.classList.add('sem-foto')};box.appendChild(i);return box;
  }
  function desenharPremios(){
    var grade=$('lj-premios');if(!grade||!premios)return;
    grade.textContent='';
    premios.forEach(function(p){
      var esgotado=p.estoque!=null&&p.estoque<1;
      var c=document.createElement('article');c.className='lj-card lj-premio'+(esgotado?' esgotado':'');
      c.appendChild(fotoPremio(fotoDe(p),p.nome));
      var n=document.createElement('div');n.className='lj-nome';n.textContent=p.nome;c.appendChild(n);
      if(p.descricao){var d=document.createElement('p');d.className='lj-full';d.textContent=p.descricao;c.appendChild(d)}
      var pr=document.createElement('div');pr.className='lj-preco';pr.innerHTML='<span class="rc pc" aria-hidden="true"></span>'+fmt(p.preco)+' <small>Points</small>';c.appendChild(pr);
      c.appendChild(horasLive(p.preco));
      var e=document.createElement('p');e.className='lj-estoque';
      e.textContent=esgotado?'Esgotado':p.estoque==null?'':p.estoque===1?'Só 1 unidade':'Restam '+fmt(p.estoque)+' unidades';c.appendChild(e);
      var b=document.createElement('button');b.type='button';b.className='btn btn-roxo';
      if(esgotado){b.textContent='Esgotado';b.disabled=true;c.appendChild(b)}
      else if(!usuario){b.textContent='Entrar pra trocar';b.onclick=login;c.appendChild(b)}
      else if(saldoPoints>=p.preco){b.textContent='Trocar';b.onclick=function(){abrirPremio(p)};c.appendChild(b)}
      else{
        var f=document.createElement('div'),falta=p.preco-saldoPoints,horas=Math.ceil(falta/60);
        f.className='lj-falta';
        f.innerHTML='<div class="lj-barra"><i style="width:'+Math.max(2,Math.floor(saldoPoints/p.preco*100))+'%"></i></div><p>Faltam <b>'+fmt(falta)+'</b> Points</p>';
        b.textContent='Points insuficientes';b.disabled=true;b.setAttribute('aria-disabled','true');f.appendChild(b);c.appendChild(f);
      }
      grade.appendChild(c);
    });
  }
  function abrirPremio(p){
    premioEscolhido=p;$('pj-passo1').hidden=false;$('pj-feito').hidden=true;$('pj-erro').textContent='';
    var img=$('pj-img');img.onerror=function(){img.hidden=true};if(fotoDe(p)){img.hidden=false;img.src=fotoDe(p)}else img.hidden=true;
    $('pj-nome').textContent=p.nome;$('pj-preco').textContent=fmt(p.preco);$('pj-sobra').textContent=fmt(saldoPoints-p.preco);
    $('pj-ok').disabled=false;$('pj-ok').textContent='Confirmar troca';
    if(pjJanela.showModal)pjJanela.showModal();else pjJanela.setAttribute('open','');
  }
  function fecharPremio(){if(pjJanela.close)pjJanela.close();else pjJanela.removeAttribute('open')}
  $('pj-cancelar').addEventListener('click',fecharPremio);
  $('pj-fechar').addEventListener('click',fecharPremio);
  pjJanela.addEventListener('click',function(e){if(e.target===pjJanela)fecharPremio()});
  $('pj-ok').addEventListener('click',function(){
    var p=premioEscolhido,bt=$('pj-ok');if(!p)return;
    bt.disabled=true;bt.textContent='Trocando…';$('pj-erro').textContent='';
    sb.rpc('trocar_premio',{p_premio:p.id}).then(function(r){
      if(r.error){
        var m=r.error.message||'';
        $('pj-erro').textContent=/insuficientes/.test(m)?'Você não tem Points suficientes pra esse prêmio.':/esgotado/.test(m)?'Esse prêmio acabou de esgotar.':/não está à venda/.test(m)?'Esse prêmio saiu da loja. Atualize a página.':/Entre com/.test(m)?'Sua sessão acabou. Entre com a Twitch de novo.':'Não deu pra trocar agora. Tente de novo em alguns minutos.';
        bt.disabled=false;bt.textContent='Confirmar troca';if(/esgotado|não está/.test(m))carregarPremios(true);return;
      }
      var d=r.data||{};saldoPoints=Number(d.points)||0;
      $('mc-points').textContent=fmt(saldoPoints);$('br-points').textContent=fmt(saldoPoints);
      $('pj-feito-txt').textContent='Seu pedido do '+p.nome+' foi registrado. O BNH vai chamar você pela Twitch pra combinar a entrega.';
      $('pj-passo1').hidden=true;$('pj-feito').hidden=false;
      carregarPremios(true);desenharLoja();
      carregarExtrato(0);
    });
  });
