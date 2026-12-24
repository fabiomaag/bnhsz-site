
  /* ===== 12/12 Mercado (#mercado, supabase/mercado.sql) =====
     Os espectadores vendem itens do Inventário (Points, Rubini Coins ou Cash) e mandam propostas de troca.
     Tudo acontece no banco: mercado_listar (público), mercado_meu, mercado_anunciar, mercado_cancelar, mercado_comprar,
     mercado_itens_de, mercado_propor, mercado_responder, mercado_avisos_vistos.
     Item anunciado/oferecido sai do Inventário e fica guardado; taxa de 5% em quem recebe moedas (abaixo de 20 não paga).
     14/12 Ofertas de compra (supabase/mercado-ofertas.sql): mercado_ofertar, mercado_oferta_cancelar, mercado_vender_oferta;
     mercado_listar traz 'ofertas' e 'existem' (itens que já existem no site), mercado_meu traz 'ofertas' (as minhas). */
  var mk={lista:null,meu:null,aba:'anuncios',cat:'todos',moeda:'todas',busca:'',carregando:false,meuCarregando:false,em:0,
    vItem:null,vMoeda:'points',cAnuncio:null,oItem:null,oMoeda:'points',oCat:'todos',oBusca:'',ofVer:'todas',ofBusca:'',aOferta:null,p:{login:null,dele:[],da:{},pede:{}},ocupado:false,confirma:null};
  var MK_MOEDAS={points:{nome:'Points',ico:'rc pc'},rubini_coins:{nome:'Rubini Coins',ico:'rc'},gold_coins:{nome:'Cash',ico:'rc gc'}};
  var MK_MAX={points:10000000,rubini_coins:100000,gold_coins:10000000};
  function mkEsc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  // nome bonito de qualquer item do Inventário (também usado no Extrato: "[bau-raro]" vira "Baú Raro")
  function mkNome(item){
    try{var p=ivParse(item);if(p)return ivNomeOutfit(p);if(IV_BOOSTS[item])return IV_BOOSTS[item].nome;var a=auraItem(item);if(a)return auraDe(a).nome;return ivNome(item)}catch(e){return item}
  }
  function mkCat(item){if(ivParse(item))return 'outfits';if(IV_BOOSTS[item])return 'boosts';if(auraItem(item))return 'auras';return /^chave-/.test(item)?'chaves':'baus'}
  function mkIco(item){var c=mkCat(item);return c==='outfits'?'<canvas width="128" height="128" data-mk-of="'+mkEsc(item)+'" aria-hidden="true"></canvas>':'<span class="iv-ico">'+(c==='boosts'?boostIcoHtml(item):itemIcoHtml(item))+'</span>'}
  function mkPintar(box){[].forEach.call(box.querySelectorAll('canvas[data-mk-of]'),function(c){var x=ivParse(c.getAttribute('data-mk-of'));if(x)ofDesenhar(c,ivDesenhoOutfit(x))})}
  function mkValor(m,v){return '<span class="mk-valor"><span class="'+MK_MOEDAS[m].ico+'" aria-hidden="true"></span>'+fmt(v)+'<span class="sr"> '+MK_MOEDAS[m].nome+'</span></span>'}
  function mkTaxa(v){v=Number(v)||0;return v<20?0:Math.floor(v*5/100)}
  function mkQuando(d){var t=new Date(d),s=(Date.now()-t)/1000;if(isNaN(t))return '';if(s<60)return 'agora';if(s<3600)return 'há '+Math.floor(s/60)+' min';if(s<86400)return 'há '+Math.floor(s/3600)+'h';return t.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}
  function mkFalta(d){var s=(new Date(d)-Date.now())/1000;if(!(s>0))return 'vencendo';if(s<3600)return 'vence em '+Math.max(1,Math.floor(s/60))+' min';if(s<86400)return 'vence em '+Math.floor(s/3600)+'h';return 'vence em '+Math.floor(s/86400)+(s<172800?' dia':' dias')}
  function mkPessoa(nome,login){return login?'<button type="button" class="mk-quem" data-perfil="'+mkEsc(login)+'">'+mkEsc(nome||login)+'</button>':mkEsc(nome||'alguém')}
  function mkTexto(t){return mkEsc(t).replace(/\[([a-z0-9-]+)\]/g,function(m,i){return '<b>'+mkEsc(mkNome(i))+'</b>'}).replace(/\b(\d{4,})\b/g,function(m){return fmt(m)})}
  function mkMedia(item,moeda){var x=mk.lista&&mk.lista.medias&&mk.lista.medias[item+'|'+moeda];return x&&x.media?x:null}
  function mkErroRpc(r,fn){var m=(r&&r.error&&r.error.message)||'';return new RegExp(fn+'|function|schema','i').test(m)?'O Mercado ainda está sendo preparado. Volte daqui a pouco!':'Não deu agora. Tente de novo.'}
  function mkPode(){return !!(usuario&&mk.meu&&mk.meu.ok&&mk.meu.pode)}

  // ---- carregar ----
  function mkCarregar(forcar){
    if(location.hash!=='#mercado'&&!forcar)return;
    if(mk.carregando)return;mk.carregando=true;
    sb.rpc('mercado_listar').then(function(r){mk.carregando=false;
      if(r.error||!r.data){mk.lista={ok:false,erro:mkErroRpc(r,'mercado_listar')}}else{mk.lista=r.data;mk.em=Date.now()}mkDesenhar()},function(){mk.carregando=false});
    mkCarregarMeu();
  }
  function mkCarregarMeu(){
    if(!usuario){mk.meu=null;mkBolinha();mkDesenhar();return}
    if(mk.meuCarregando)return;mk.meuCarregando=true;
    sb.rpc('mercado_meu').then(function(r){mk.meuCarregando=false;mk.meu=r.error?null:r.data;mkBolinha();mkDesenhar()},function(){mk.meuCarregando=false});
  }
  // bolinha no menu: avisos novos + propostas recebidas esperando
  function mkBolinha(){var d=mk.meu,n=d&&d.ok?(Number(d.nao_vistos)||0):0,el=$('mk-bolinha');el.hidden=!n;el.textContent=n>9?'9+':n;el.title=n?n+(n===1?' novidade':' novidades')+' no Mercado':''}
  // chamado no login e na saída (19-rankings-e-inicio.js)
  function mkConta(logado){mk.meu=null;mkBolinha();if(logado)mkCarregarMeu();mkDesenhar()}

  // ---- desenhar a página ----
  function mkDesenhar(){
    var logado=!!usuario,d=mk.meu&&mk.meu.ok?mk.meu:null;
    $('mk-topo-fora').hidden=logado;$('mk-topo-dentro').hidden=!logado;$('mk-entrar').hidden=logado;
    $('mk-bt-vender').hidden=!logado;$('mk-bt-ofertar').hidden=!logado;$('mk-bt-trocar').hidden=!logado;
    if(logado){$('mk-points').textContent=fmt(saldoPoints);$('mk-rubini').textContent=fmt(saldoRubini);$('mk-gold').textContent=fmt(saldoGold)}
    $('mk-trava').hidden=!(d&&!d.pode&&d.motivo);if(d&&!d.pode)$('mk-trava').textContent=d.motivo||'';
    // novidades
    var av=d?(d.avisos||[]).filter(function(a){return !a.visto||(Date.now()-new Date(a.criado_em))<864e5}).slice(0,5):[];
    $('mk-avisos').hidden=!av.length;
    $('mk-avisos-lista').innerHTML=av.map(function(a){return '<li class="'+(a.visto?'':'novo')+'"><span>'+mkTexto(a.texto)+'</span><small>'+mkQuando(a.criado_em)+'</small></li>'}).join('');
    if(d&&Number(d.nao_vistos)>0&&location.hash==='#mercado'){d.nao_vistos=0;sb.rpc('mercado_avisos_vistos').then(function(){},function(){});setTimeout(mkBolinha,1500)}
    // abas
    [].forEach.call(document.querySelectorAll('[data-mk-aba]'),function(b){var on=b.dataset.mkAba===mk.aba;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});
    ['anuncios','ofertas','propostas','meus','historico'].forEach(function(a){$('mk-aba-'+a).hidden=a!==mk.aba});
    var nRec=d?(d.recebidas||[]).length:0;$('mk-n-propostas').hidden=!nRec;$('mk-n-propostas').textContent=nRec;
    $('mk-n-meus').textContent=d?(d.anuncios||[]).length+(d.ofertas||[]).length:0;
    mkDesenharAnuncios();mkDesenharOfertas();mkDesenharPropostas();mkDesenharMeus();mkDesenharHistorico();
  }
  function mkCartao(a,meu){
    var m=mkMedia(a.item,a.moeda),nome=mkNome(a.item);
    var h='<article class="mk-card rar-'+mkCat(a.item)+(meu?' mk-meu':'')+'"><div class="mk-card-ico">'+mkIco(a.item)+'<em class="iv-qtd">x'+fmt(a.q)+'</em></div>'+
      '<b class="mk-card-nome">'+mkEsc(nome)+'</b>'+
      '<div class="mk-card-preco">'+mkValor(a.moeda,a.preco)+(a.q>1?'<small>cada</small>':'')+'</div>';
    if(m){var dif=Math.round((a.preco-m.media)/m.media*100);h+='<p class="mk-card-media">Média: '+fmt(m.media)+(dif<=-10?' <i class="mk-barato">'+dif+'%</i>':dif>=10?' <i class="mk-caro">+'+dif+'%</i>':'')+'</p>'}
    else h+='<p class="mk-card-media">Sem vendas recentes</p>';
    h+='<p class="mk-card-quem">'+(meu?'<span class="pp-voce">Seu anúncio</span> · '+mkFalta(a.expira_em):'por '+mkPessoa(a.nome,a.login)+' · '+mkQuando(a.criado_em))+'</p>';
    if(meu)h+='<button type="button" class="btn btn-linha" data-mk-cancelar="'+a.id+'">Cancelar anúncio</button>';
    else{h+='<button type="button" class="btn btn-roxo" data-mk-comprar="'+a.id+'">Comprar</button>';
      if(typeof admin!=='undefined'&&admin)h+='<button type="button" class="mk-adm" data-mk-cancelar="'+a.id+'">Tirar anúncio (admin)</button>'}
    return h+'</article>';
  }
  function mkDesenharAnuncios(){
    var box=$('mk-grade'),L=mk.lista;
    [].forEach.call(document.querySelectorAll('[data-mk-cat]'),function(b){b.classList.toggle('on',b.dataset.mkCat===mk.cat)});
    [].forEach.call(document.querySelectorAll('[data-mk-moeda]'),function(b){b.classList.toggle('on',b.dataset.mkMoeda===mk.moeda)});
    if(!L){box.innerHTML='<p class="lj-msg">Carregando o Mercado…</p>';return}
    if(!L.ok){box.innerHTML='<p class="lj-msg">'+mkEsc(L.erro)+'</p>';return}
    var q=ivSemAcento(mk.busca.trim());
    var lista=(L.anuncios||[]).filter(function(a){return (mk.cat==='todos'||mkCat(a.item)===mk.cat)&&(mk.moeda==='todas'||a.moeda===mk.moeda)&&(!q||ivSemAcento(mkNome(a.item)).indexOf(q)>=0)});
    $('mk-n-anuncios').textContent=(L.anuncios||[]).length;
    if(!lista.length){box.innerHTML='<div class="mk-vazio"><b>'+((L.anuncios||[]).length?'Nada encontrado':'Nenhum anúncio ainda')+'</b><p>'+((L.anuncios||[]).length?'Tente outro nome ou filtro.':'Seja o primeiro: anuncie um baú, chave, outfit, boost ou aura que está parado no seu Inventário.')+'</p>'+(usuario&&!(L.anuncios||[]).length?'<button type="button" class="btn btn-roxo" data-mk-vender>Anunciar item</button>':'')+'</div>';return}
    box.innerHTML=lista.map(function(a){return mkCartao(a,a.meu)}).join('');mkPintar(box);
  }
  function mkLadoHtml(itens,moeda,valor){
    var h=(itens||[]).map(function(x){return '<span class="mk-pp-item" title="'+mkEsc(mkNome(x.item))+'">'+mkIco(x.item)+'<em>'+(x.q>1?x.q+'x ':'')+mkEsc(mkNome(x.item))+'</em></span>'}).join('');
    if(valor>0)h+='<span class="mk-pp-item mk-pp-moeda">'+mkValor(moeda,valor)+'</span>';
    return h||'<span class="mk-pp-nada">Nada</span>';
  }
  function mkProposta(p,recebida){
    // recebida: a pessoa dá "da" e pede "pede"; do meu ponto de vista eu recebo "da" e dou "pede"
    var euDou=recebida?mkLadoHtml(p.pede_itens,p.pede_moeda,p.pede_valor):mkLadoHtml(p.da_itens,p.da_moeda,p.da_valor);
    var euRecebo=recebida?mkLadoHtml(p.da_itens,p.da_moeda,p.da_valor):mkLadoHtml(p.pede_itens,p.pede_moeda,p.pede_valor);
    var tx=recebida?mkTaxa(p.da_valor):mkTaxa(p.pede_valor);
    var h='<article class="mk-pp"><div class="mk-pp-cab">'+(recebida?'<span>De '+mkPessoa(p.nome,p.login)+'</span>':'<span>Pra '+mkPessoa(p.nome,p.login)+'</span>')+'<small>'+mkQuando(p.criado_em)+' · '+mkFalta(p.expira_em)+'</small></div>'+
      (p.mensagem?'<p class="mk-pp-msg">“'+mkEsc(p.mensagem)+'”</p>':'')+
      '<div class="mk-pp-lados"><div><small>Você dá</small><div class="mk-pp-lista">'+euDou+'</div></div><i class="mk-p-setas" aria-hidden="true"></i><div><small>Você recebe</small><div class="mk-pp-lista">'+euRecebo+'</div>'+(tx?'<p class="mk-pp-taxa">Taxa de 5%: chegam '+fmt((recebida?p.da_valor:p.pede_valor)-tx)+'</p>':'')+'</div></div><div class="mk-pp-bts">';
    if(recebida)h+='<button type="button" class="btn btn-verde" data-mk-resp="aceitar" data-id="'+p.id+'"'+(mkPode()?'':' disabled')+'>Aceitar</button><button type="button" class="btn btn-linha" data-mk-resp="recusar" data-id="'+p.id+'">Recusar</button>';
    else h+='<button type="button" class="btn btn-linha" data-mk-resp="cancelar" data-id="'+p.id+'">Cancelar proposta</button>';
    return h+'</div></article>';
  }
  function mkDesenharPropostas(){
    var d=mk.meu&&mk.meu.ok?mk.meu:null,fora='<p class="mk-nada">Entre com a Twitch pra ver as suas propostas.</p>';
    $('mk-recebidas').innerHTML=!usuario?fora:!d?'<p class="mk-nada">Carregando…</p>':(d.recebidas||[]).length?d.recebidas.map(function(p){return mkProposta(p,true)}).join(''):'<p class="mk-nada">Nenhuma proposta esperando a sua resposta.</p>';
    $('mk-enviadas').innerHTML=!usuario?'':!d?'':(d.enviadas||[]).length?d.enviadas.map(function(p){return mkProposta(p,false)}).join(''):'<p class="mk-nada">Você não tem propostas esperando resposta. <button type="button" class="mk-link" data-mk-trocar>Propor uma troca</button></p>';
    mkPintar($('mk-recebidas'));mkPintar($('mk-enviadas'));
  }
  function mkDesenharMeus(){
    var d=mk.meu&&mk.meu.ok?mk.meu:null,box=$('mk-meus');
    if(!usuario){box.innerHTML='<p class="mk-nada">Entre com a Twitch pra anunciar.</p>';return}
    if(!d){box.innerHTML='<p class="mk-nada">Carregando…</p>';return}
    var l=d.anuncios||[];
    box.innerHTML=(l.length?l.map(function(a){return mkCartao(a,true)}).join(''):'')+'<button type="button" class="mk-card mk-card-novo" data-mk-vender><span aria-hidden="true">+</span><b>Anunciar item</b><small>Até 10 anúncios ao mesmo tempo</small></button>';
    mkPintar(box);
    var o=d.ofertas||[],bo=$('mk-minhas-ofertas');
    bo.innerHTML=o.map(function(x){return mkCartaoOferta(x,true)}).join('')+'<button type="button" class="mk-card mk-card-novo" data-mk-ofertar><span aria-hidden="true">+</span><b>Quero comprar</b><small>Até 10 ofertas de compra ao mesmo tempo</small></button>';
    mkPintar(bo);
  }
  function mkDesenharHistorico(){
    var d=mk.meu&&mk.meu.ok?mk.meu:null,L=mk.lista&&mk.lista.ok?mk.lista:null;
    var meu=!usuario?'<li class="mk-nada">Entre com a Twitch pra ver as suas negociações.</li>':!d?'<li class="mk-nada">Carregando…</li>':(d.historico||[]).length?d.historico.map(function(v){
      if(v.tipo==='troca'){var p=v.proposta||{},eu=p.eu_propus,dou=eu?mkLadoHtml(p.da_itens,p.da_moeda,p.da_valor):mkLadoHtml(p.pede_itens,p.pede_moeda,p.pede_valor),rec=eu?mkLadoHtml(p.pede_itens,p.pede_moeda,p.pede_valor):mkLadoHtml(p.da_itens,p.da_moeda,p.da_valor);
        return '<li><span class="mk-tag mk-tag-troca">Troca</span><span class="mk-h-txt">com '+mkPessoa(v.com,v.com_login)+'</span><span class="mk-h-troca"><span class="mk-pp-lista">'+dou+'</span><i class="mk-p-setas" aria-hidden="true"></i><span class="mk-pp-lista">'+rec+'</span></span><small>'+mkQuando(v.criado_em)+'</small></li>'}
      var venda=v.tipo==='venda';
      return '<li><span class="mk-tag mk-tag-'+v.tipo+'">'+(venda?'Venda':'Compra')+'</span><span class="mk-h-ico">'+mkIco(v.item)+'</span><span class="mk-h-txt">'+fmt(v.q)+'x <b>'+mkEsc(mkNome(v.item))+'</b> '+(venda?'pra ':'de ')+mkPessoa(v.com,v.com_login)+(v.oferta?' <em class="mk-h-of">(oferta de compra)</em>':'')+'</span><span class="mk-h-val mk-h-'+(venda?'mais':'menos')+'">'+mkValor(v.moeda,venda?v.total-v.taxa:v.total)+(venda&&v.taxa?'<small>taxa '+fmt(v.taxa)+'</small>':'')+'</span><small>'+mkQuando(v.criado_em)+'</small></li>'}).join(''):'<li class="mk-nada">Você ainda não comprou nem vendeu nada.</li>';
    $('mk-hist-meu').innerHTML=meu;
    $('mk-hist-todos').innerHTML=!L?'<li class="mk-nada">Carregando…</li>':(L.vendas||[]).length?L.vendas.map(function(v){
      return '<li><span class="mk-h-ico">'+mkIco(v.item)+'</span><span class="mk-h-txt">'+mkPessoa(v.comprador,v.comprador_login)+' comprou '+fmt(v.q)+'x <b>'+mkEsc(mkNome(v.item))+'</b> de '+mkPessoa(v.vendedor,v.vendedor_login)+'</span><span class="mk-h-val">'+mkValor(v.moeda,v.total)+'</span><small>'+mkQuando(v.criado_em)+'</small></li>'}).join(''):'<li class="mk-nada">Nenhuma venda ainda. As vendas do Mercado aparecem aqui.</li>';
    mkPintar($('mk-hist-meu'));mkPintar($('mk-hist-todos'));
  }

  // ---- 14/12 ofertas de compra (supabase/mercado-ofertas.sql) ----
  // "Compro X, pago Y": as moedas da oferta já ficam guardadas no banco; quem tem o item vende direto (mercado_vender_oferta)
  var MK_FIXOS=['comum','incomum','raro','epico','lendario','mitico','divulgador','madeira','pedra','bronze','ferro','prata','ouro','platina','diamante','obsidiana'];
  function mkItemValido(k){return /^(bau|chave|outfit|addon|aura|boost|full|pacote)-[a-z0-9-]{1,60}$/.test(k)&&!/^(bau|chave)-(diario|twitch|haha)$/.test(k)}
  // tudo que dá pra ofertar: baús e chaves conhecidos, boosts, auras e qualquer item que já exista no site (outfits/addons)
  function mkCatalogo(){
    var l=[];MK_FIXOS.forEach(function(id){l.push('bau-'+id,'chave-'+id)});
    Object.keys(BOOST_ITENS).forEach(function(k){l.push(k)});AURAS.forEach(function(a){l.push('aura-'+a.id)});
    ((mk.lista&&mk.lista.existem)||[]).concat(Object.keys(meuInventario||{})).forEach(function(k){if(l.indexOf(k)<0)l.push(k)});
    var ordem=['baus','chaves','outfits','boosts','auras'];
    return l.filter(mkItemValido).sort(function(a,b){return (ordem.indexOf(mkCat(a))-ordem.indexOf(mkCat(b)))||mkNome(a).localeCompare(mkNome(b))});
  }
  function mkMenorAnuncio(item,moeda){var m=null;((mk.lista&&mk.lista.anuncios)||[]).forEach(function(a){if(a.item===item&&a.moeda===moeda&&!a.meu&&(!m||a.preco<m.preco))m=a});return m}
  function mkCartaoOferta(o,meu){
    var tem=usuario?(meuInventario[o.item]||0):0,m=mkMedia(o.item,o.moeda);
    var h='<article class="mk-card mk-oferta'+(meu?' mk-meu':'')+(tem&&!meu?' mk-tenho':'')+'"><span class="mk-of-tag">Compro</span><div class="mk-card-ico">'+mkIco(o.item)+'<em class="iv-qtd">x'+fmt(o.q)+'</em></div>'+
      '<b class="mk-card-nome">'+mkEsc(mkNome(o.item))+'</b>'+
      '<div class="mk-card-preco"><small>paga</small>'+mkValor(o.moeda,o.preco)+(o.q>1?'<small>cada</small>':'')+'</div>'+
      '<p class="mk-card-media">'+(o.q>1?'Quer '+fmt(o.q)+' · ':'')+(m?'Média: '+fmt(m.media):'Sem vendas recentes')+'</p>';
    h+='<p class="mk-card-quem">'+(meu?'<span class="pp-voce">Sua oferta</span> · '+mkFalta(o.expira_em):'por '+mkPessoa(o.nome,o.login)+' · '+mkQuando(o.criado_em))+'</p>';
    if(meu)h+='<button type="button" class="btn btn-linha" data-mk-ofcancelar="'+o.id+'">Cancelar oferta</button>';
    else{h+=tem?'<button type="button" class="btn btn-verde" data-mk-atender="'+o.id+'">Vender (tem '+fmt(tem)+')</button>':'<button type="button" class="btn btn-linha mk-of-sem" data-mk-atender="'+o.id+'">Você não tem esse item</button>';
      if(typeof admin!=='undefined'&&admin)h+='<button type="button" class="mk-adm" data-mk-ofcancelar="'+o.id+'">Tirar oferta (admin)</button>'}
    return h+'</article>';
  }
  function mkDesenharOfertas(){
    var box=$('mk-ofertas'),L=mk.lista;
    [].forEach.call(document.querySelectorAll('[data-mk-ofver]'),function(b){b.classList.toggle('on',b.dataset.mkOfver===mk.ofVer)});
    if(!L){box.innerHTML='<p class="lj-msg">Carregando…</p>';return}
    if(!L.ok){box.innerHTML='<p class="lj-msg">'+mkEsc(L.erro)+'</p>';return}
    var todas=L.ofertas||[],q=ivSemAcento(mk.ofBusca.trim());$('mk-n-ofertas').textContent=todas.length;
    var lista=todas.filter(function(o){return (mk.ofVer==='todas'||(!o.meu&&meuInventario[o.item]>0))&&(!q||ivSemAcento(mkNome(o.item)).indexOf(q)>=0)});
    if(!lista.length){box.innerHTML='<div class="mk-vazio"><b>'+(todas.length?'Nada encontrado':'Nenhuma oferta ainda')+'</b><p>'+(todas.length?(mk.ofVer==='tenho'?'Você não tem nenhum item que alguém quer comprar agora.':'Tente outro nome.'):'Quer um item e ninguém anunciou? Diga quanto você paga e espere alguém vender pra você.')+'</p>'+(usuario?'<button type="button" class="btn btn-roxo" data-mk-ofertar>Criar oferta de compra</button>':'')+'</div>';return}
    box.innerHTML=lista.map(function(o){return mkCartaoOferta(o,o.meu)}).join('');mkPintar(box);
  }
  // janela Criar oferta de compra
  function mkOfertar(item){
    if(!mkPodeOuAvisa())return;
    mk.oItem=item&&mkItemValido(item)?item:null;mk.oBusca='';mk.oCat='todos';$('mk-o-busca').value='';$('mk-o-erro').textContent='';$('mk-o-preco').value='';$('mk-o-qtd').value=1;
    mkOfertarDesenhar();mkAbrirJ($('mk-ofertar'));
  }
  function mkOfertarDesenhar(){
    var esc=$('mk-o-escolha');esc.hidden=!!mk.oItem;$('mk-o-form').hidden=!mk.oItem;$('mk-o-ok').hidden=!mk.oItem;
    if(!mk.oItem){
      [].forEach.call(document.querySelectorAll('[data-mk-ocat]'),function(b){b.classList.toggle('on',b.dataset.mkOcat===mk.oCat)});
      var q=ivSemAcento(mk.oBusca.trim()),itens=mkCatalogo().filter(function(k){return (mk.oCat==='todos'||mkCat(k)===mk.oCat)&&(!q||ivSemAcento(mkNome(k)).indexOf(q)>=0)});
      $('mk-o-grade').innerHTML='<div class="iv-quadros mk-quadros mk-o-quadros">'+(itens.length?itens.map(function(k){return '<button type="button" class="iv-q" data-mk-oitem="'+mkEsc(k)+'" title="'+mkEsc(mkNome(k))+'" aria-label="'+mkEsc(mkNome(k))+'">'+mkIco(k)+'<span class="mk-o-nome">'+mkEsc(mkNome(k))+'</span></button>'}).join(''):'<p class="mk-nada">Nenhum item com esse nome.</p>')+'</div>';
      mkPintar($('mk-o-grade'));return;
    }
    $('mk-o-item').innerHTML='<span class="mk-sel-ico">'+mkIco(mk.oItem)+'</span><div><b>'+mkEsc(mkNome(mk.oItem))+'</b><small>'+(meuInventario[mk.oItem]>0?'Você já tem '+fmt(meuInventario[mk.oItem]):'Você ainda não tem')+'</small></div><button type="button" class="mk-link" id="mk-o-trocar-item">Trocar item</button>';
    mkPintar($('mk-o-item'));
    [].forEach.call(document.querySelectorAll('[data-mk-om]'),function(b){b.classList.toggle('on',b.dataset.mkOm===mk.oMoeda)});
    mkOfertarConta();
  }
  function mkOfertarConta(){
    if(!mk.oItem)return;
    var q=Math.max(1,parseInt($('mk-o-qtd').value,10)||1),pr=parseInt($('mk-o-preco').value,10)||0,m=mkMedia(mk.oItem,mk.oMoeda),barato=mkMenorAnuncio(mk.oItem,mk.oMoeda),tot=q*pr,s=moedaSaldo(mk.oMoeda);
    var t=m?'Preço médio no Mercado (14 dias): '+mkValor(mk.oMoeda,m.media)+' <button type="button" class="mk-link" id="mk-o-usar-media">usar</button>':'Ainda não teve venda desse item em '+MK_MOEDAS[mk.oMoeda].nome+'. Você decide quanto paga!';
    if(barato)t+='<br><span class="mk-o-aviso">Já tem anúncio desse item por '+mkValor(mk.oMoeda,barato.preco)+'. <button type="button" class="mk-link" data-mk-comprar="'+barato.id+'">Comprar direto</button></span>';
    $('mk-o-media').innerHTML=t;
    $('mk-o-conta').innerHTML=pr>0?'Fica guardado agora: <b>'+mkValor(mk.oMoeda,tot)+'</b>'+(tot>s?' <span class="mk-o-falta">(você tem '+fmt(s)+')</span>':' · sobram '+fmt(s-tot)):'Coloque quanto você paga por cada um.';
  }
  function mkOfertarOk(bt){
    if(mk.ocupado)return;var q=parseInt($('mk-o-qtd').value,10),pr=parseInt($('mk-o-preco').value,10),e=$('mk-o-erro'),mo=mk.oMoeda;e.textContent='';
    if(!(q>=1)||q>1000)return e.textContent='Quantidade de 1 a 1.000.';
    if(!(pr>=1))return e.textContent='Coloque quanto você paga por cada um.';
    if(pr>MK_MAX[mo])return e.textContent='Preço máximo: '+fmt(MK_MAX[mo])+' '+MK_MOEDAS[mo].nome+'.';
    if(q*pr>moedaSaldo(mo))return e.textContent='Você tem só '+fmt(moedaSaldo(mo))+' '+MK_MOEDAS[mo].nome+'. A oferta precisa de '+fmt(q*pr)+'.';
    mk.ocupado=true;bt.disabled=true;
    sb.rpc('mercado_ofertar',{p_item:mk.oItem,p_qtd:q,p_moeda:mo,p_preco:pr}).then(function(r){
      if(r.error){e.textContent=mkErroRpc(r,'mercado_ofertar');return}
      var d=r.data||{};if(!d.ok){e.textContent=d.erro||'Não deu agora. Tente de novo.';return}
      if(d.saldos)atualizarSaldos(d.saldos.points,d.saldos.rubini_coins,d.saldos.gold_coins);carregarExtrato(0);
      mkFecharJ($('mk-ofertar'));mkOk('Sua oferta de compra de <b>'+fmt(q)+'x '+mkEsc(mkNome(mk.oItem))+'</b> por '+mkValor(mo,pr)+(q>1?' cada':'')+' está no Mercado. As moedas ficaram guardadas: quando alguém vender, o item cai direto no seu Inventário.',false);
      mk.aba='meus';mkCarregar(true);
    }).catch(function(){e.textContent='Não deu agora. Tente de novo.'}).finally(function(){mk.ocupado=false;bt.disabled=false});
  }
  function mkOfCancelar(id,bt){
    if(mk.ocupado)return;
    if(mk.confirma!==bt){mkConfirmar(bt,'Tem certeza?');return}
    mk.confirma=null;mk.ocupado=true;bt.disabled=true;
    sb.rpc('mercado_oferta_cancelar',{p_id:Number(id)}).then(function(r){
      var d=r.data||{};if(r.error||!d.ok){mkFeitoErro(r.error?mkErroRpc(r,'mercado_oferta_cancelar'):d.erro);return}
      if(d.saldos&&!(typeof admin!=='undefined'&&admin))atualizarSaldos(d.saldos.points,d.saldos.rubini_coins,d.saldos.gold_coins);
      carregarExtrato(0);mkCarregar(true);
    }).finally(function(){mk.ocupado=false;bt.disabled=false});
  }
  // janela Vender pra oferta
  function mkAtender(id){
    if(!mkPodeOuAvisa())return;
    var o=((mk.lista&&mk.lista.ofertas)||[]).filter(function(x){return String(x.id)===String(id)})[0];if(!o)return;
    var tem=meuInventario[o.item]||0;
    if(!tem){mkFeitoErro('Você não tem '+mkNome(o.item)+' no Inventário. Quando tiver, é só voltar aqui e vender pra essa oferta.');return}
    mk.aOferta=o;var max=Math.min(tem,o.q);$('mk-a-erro').textContent='';$('mk-a-qtd').value=max;$('mk-a-qtd').max=max;$('mk-a-qtd-cx').hidden=max<2;
    $('mk-a-item').innerHTML='<span class="mk-sel-ico">'+mkIco(o.item)+'</span><div><b>'+mkEsc(mkNome(o.item))+'</b><small>'+mkEsc(o.nome)+' paga '+mkValor(o.moeda,o.preco)+(o.q>1?' cada · quer '+fmt(o.q):'')+' · você tem '+fmt(tem)+'</small></div>';
    mkPintar($('mk-a-item'));$('mk-a-ico').className=MK_MOEDAS[o.moeda].ico;$('mk-a-moeda').textContent=MK_MOEDAS[o.moeda].nome;
    mkAtenderConta();mkAbrirJ($('mk-atender'));
  }
  function mkAtenderQ(){var o=mk.aOferta;return Math.min(o.q,meuInventario[o.item]||0,Math.max(1,parseInt($('mk-a-qtd').value,10)||1))}
  function mkAtenderConta(){var o=mk.aOferta;if(!o)return;var q=mkAtenderQ(),tot=q*o.preco,tx=mkTaxa(tot);
    $('mk-a-entrega').textContent=fmt(q)+'x';$('mk-a-total').textContent=fmt(tot-tx);
    $('mk-a-taxa').innerHTML=tx?'Venda de '+mkValor(o.moeda,tot)+' − taxa de 5% ('+fmt(tx)+') = <b>'+fmt(tot-tx)+'</b> pra você.':'Sem taxa (abaixo de 20).'}
  function mkAtenderOk(bt){
    var o=mk.aOferta,q=mkAtenderQ(),e=$('mk-a-erro');if(mk.ocupado||!o)return;mk.ocupado=true;bt.disabled=true;e.textContent='';
    sb.rpc('mercado_vender_oferta',{p_id:o.id,p_qtd:q}).then(function(r){
      if(r.error){e.textContent=mkErroRpc(r,'mercado_vender_oferta');return}
      var d=r.data||{};if(!d.ok){e.textContent=d.erro||'Não deu agora. Tente de novo.';mkCarregar(true);return}
      if(d.saldos)atualizarSaldos(d.saldos.points,d.saldos.rubini_coins,d.saldos.gold_coins);
      meuInventario[o.item]=Number(d.item_tem)||0;desenharInventario();carregarExtrato(0);
      mkFecharJ($('mk-atender'));mkOk('Você vendeu <b>'+fmt(q)+'x '+mkEsc(mkNome(o.item))+'</b> pra '+mkEsc(o.nome)+' e recebeu '+mkValor(o.moeda,(Number(d.total)||0)-(Number(d.taxa)||0))+'.',false);
      mkCarregar(true);
    }).catch(function(){e.textContent='Não deu agora. Tente de novo.'}).finally(function(){mk.ocupado=false;bt.disabled=false});
  }

  // ---- janelas ----
  function mkAbrirJ(j){if(!j.open){if(j.showModal)j.showModal();else j.setAttribute('open','')}}
  function mkFecharJ(j){if(j.close)j.close();else j.removeAttribute('open')}
  function mkFeito(txt){$('mk-f-txt').innerHTML=txt;mkAbrirJ($('mk-feito'))}
  function mkPodeOuAvisa(){if(!usuario){login();return false}if(mk.meu&&mk.meu.ok&&!mk.meu.pode){mkFeitoErro(mk.meu.motivo);return false}return true}
  function mkFeitoErro(t){$('mk-f-tit').textContent='Ainda não';$('mk-f-txt').textContent=t||'';$('mk-f-inv').hidden=true;mkAbrirJ($('mk-feito'))}
  function mkOk(t,inv){$('mk-f-tit').textContent='Pronto!';$('mk-f-inv').hidden=!inv;mkFeito(t)}
  // itens que eu tenho e dá pra negociar
  function mkMeusItens(){return Object.keys(meuInventario).filter(function(k){return meuInventario[k]>0&&/^(bau|chave|outfit|addon|aura|boost|full|pacote)-[a-z0-9-]+$/.test(k)}).sort(function(a,b){return mkNome(a).localeCompare(mkNome(b))})}
  function mkGradeItens(itens,qtd,attr,sel){
    return itens.length?itens.map(function(k){var q=qtd(k);return '<button type="button" class="iv-q'+(sel&&sel(k)?' ativo':'')+'" '+attr+'="'+mkEsc(k)+'" title="'+mkEsc(mkNome(k))+'" aria-label="'+mkEsc(mkNome(k))+', '+fmt(q)+'">'+mkIco(k)+'<em class="iv-qtd">x'+fmt(q)+'</em></button>'}).join(''):'<p class="mk-nada">Nenhum item pra negociar.</p>';
  }
  // Vender
  function mkVender(item){
    if(!mkPodeOuAvisa())return;
    mk.vItem=item&&meuInventario[item]>0?item:null;$('mk-v-erro').textContent='';$('mk-v-preco').value='';$('mk-v-qtd').value=1;
    mkVenderDesenhar();mkAbrirJ($('mk-vender'));
    if(!mk.vItem)carregarInventario();
  }
  function mkVenderDesenhar(){
    var itens=mkMeusItens(),esc=$('mk-v-escolha');
    esc.hidden=!!mk.vItem;$('mk-v-form').hidden=!mk.vItem;$('mk-v-ok').hidden=!mk.vItem;
    if(!mk.vItem){esc.innerHTML='<small>Escolha o item</small><div class="iv-quadros mk-quadros">'+mkGradeItens(itens,function(k){return meuInventario[k]},'data-mk-vitem')+'</div>';mkPintar(esc);return}
    var tem=meuInventario[mk.vItem]||0;
    $('mk-v-item').innerHTML='<span class="mk-sel-ico">'+mkIco(mk.vItem)+'</span><div><b>'+mkEsc(mkNome(mk.vItem))+'</b><small>Você tem '+fmt(tem)+'</small></div><button type="button" class="mk-link" id="mk-v-trocar-item">Trocar item</button>';
    mkPintar($('mk-v-item'));$('mk-v-qtd').max=tem;
    [].forEach.call(document.querySelectorAll('[data-mk-vm]'),function(b){b.classList.toggle('on',b.dataset.mkVm===mk.vMoeda)});
    mkVenderConta();
  }
  function mkVenderConta(){
    if(!mk.vItem)return;
    var q=Math.max(1,parseInt($('mk-v-qtd').value,10)||1),pr=parseInt($('mk-v-preco').value,10)||0,m=mkMedia(mk.vItem,mk.vMoeda),tot=q*pr,tx=mkTaxa(tot);
    $('mk-v-media').innerHTML=m?'Preço médio no Mercado (14 dias): '+mkValor(mk.vMoeda,m.media)+' <button type="button" class="mk-link" id="mk-v-usar-media">usar</button>':'Ainda não teve venda desse item em '+MK_MOEDAS[mk.vMoeda].nome+'. Você decide o preço!';
    $('mk-v-conta').innerHTML=pr>0?'Se vender tudo: '+mkValor(mk.vMoeda,tot)+(tx?' − taxa de 5% ('+fmt(tx)+') = <b>'+fmt(tot-tx)+'</b> pra você':' (sem taxa)'):'Coloque o preço de cada um.';
  }
  function mkVenderOk(bt){
    if(mk.ocupado)return;var q=parseInt($('mk-v-qtd').value,10),pr=parseInt($('mk-v-preco').value,10),e=$('mk-v-erro');e.textContent='';
    if(!(q>=1)||q>(meuInventario[mk.vItem]||0))return e.textContent='Quantidade inválida: você tem '+fmt(meuInventario[mk.vItem]||0)+'.';
    if(!(pr>=1))return e.textContent='Coloque o preço de cada um.';
    if(pr>MK_MAX[mk.vMoeda])return e.textContent='Preço máximo: '+fmt(MK_MAX[mk.vMoeda])+' '+MK_MOEDAS[mk.vMoeda].nome+'.';
    mk.ocupado=true;bt.disabled=true;
    sb.rpc('mercado_anunciar',{p_item:mk.vItem,p_qtd:q,p_moeda:mk.vMoeda,p_preco:pr}).then(function(r){
      if(r.error){e.textContent=mkErroRpc(r,'mercado_anunciar');return}
      var d=r.data||{};if(!d.ok){e.textContent=d.erro||'Não deu agora. Tente de novo.';return}
      meuInventario[mk.vItem]=Number(d.item_tem)||0;desenharInventario();if(ivJanela.open)ivDesenhar();
      mkFecharJ($('mk-vender'));mkOk('Seu anúncio de <b>'+fmt(q)+'x '+mkEsc(mkNome(mk.vItem))+'</b> está no Mercado por '+mkValor(mk.vMoeda,pr)+(q>1?' cada':'')+'. Quando alguém comprar, as moedas caem direto no seu saldo e aparece um aviso aqui.',false);
      mk.aba='meus';mkCarregar(true);
    }).catch(function(){e.textContent='Não deu agora. Tente de novo.'}).finally(function(){mk.ocupado=false;bt.disabled=false});
  }
  // Comprar
  function mkComprar(id){
    if(!mkPodeOuAvisa())return;
    var a=(mk.lista&&mk.lista.anuncios||[]).filter(function(x){return String(x.id)===String(id)})[0];if(!a)return;
    mk.cAnuncio=a;$('mk-c-erro').textContent='';$('mk-c-qtd').value=1;$('mk-c-qtd').max=a.q;$('mk-c-qtd-cx').hidden=a.q<2;
    $('mk-c-item').innerHTML='<span class="mk-sel-ico">'+mkIco(a.item)+'</span><div><b>'+mkEsc(mkNome(a.item))+'</b><small>de '+mkEsc(a.nome)+' · '+mkValor(a.moeda,a.preco)+(a.q>1?' cada · '+fmt(a.q)+' à venda':'')+'</small></div>';
    mkPintar($('mk-c-item'));$('mk-c-ico').className=MK_MOEDAS[a.moeda].ico;$('mk-c-moeda').textContent=MK_MOEDAS[a.moeda].nome;
    mkComprarConta();mkAbrirJ($('mk-comprar'));
  }
  function mkComprarConta(){var a=mk.cAnuncio;if(!a)return;var q=Math.min(a.q,Math.max(1,parseInt($('mk-c-qtd').value,10)||1)),tot=q*a.preco,s=moedaSaldo(a.moeda);
    $('mk-c-total').textContent=fmt(tot);$('mk-c-recebe').textContent=q+'x';
    $('mk-c-sobra').innerHTML=s>=tot?'Depois da compra você fica com <b>'+fmt(s-tot)+'</b> '+MK_MOEDAS[a.moeda].nome+'.':'Você tem só <b>'+fmt(s)+'</b> '+MK_MOEDAS[a.moeda].nome+'.';$('mk-c-ok').disabled=s<tot}
  function mkComprarOk(bt){
    var a=mk.cAnuncio,q=Math.min(a.q,Math.max(1,parseInt($('mk-c-qtd').value,10)||1)),e=$('mk-c-erro');if(mk.ocupado)return;mk.ocupado=true;bt.disabled=true;e.textContent='';
    sb.rpc('mercado_comprar',{p_id:a.id,p_qtd:q}).then(function(r){
      if(r.error){e.textContent=mkErroRpc(r,'mercado_comprar');return}
      var d=r.data||{};if(!d.ok){e.textContent=d.erro||'Não deu agora. Tente de novo.';mkCarregar(true);return}
      if(d.saldos)atualizarSaldos(d.saldos.points,d.saldos.rubini_coins,d.saldos.gold_coins);
      meuInventario[a.item]=Number(d.item_tem)||0;desenharInventario();carregarExtrato(0);
      mkFecharJ($('mk-comprar'));mkOk('Você comprou <b>'+fmt(q)+'x '+mkEsc(mkNome(a.item))+'</b> de '+mkEsc(a.nome)+'. Já está no seu Inventário.',true);
      mkCarregar(true);
    }).catch(function(){e.textContent='Não deu agora. Tente de novo.'}).finally(function(){mk.ocupado=false;bt.disabled=false});
  }
  function mkCancelar(id,bt){
    if(mk.ocupado)return;
    if(mk.confirma!==bt){mkConfirmar(bt,'Tem certeza?');return}
    mk.ocupado=true;bt.disabled=true;
    sb.rpc('mercado_cancelar',{p_id:Number(id)}).then(function(r){
      var d=r.data||{};if(r.error||!d.ok){mkFeitoErro(r.error?mkErroRpc(r,'mercado_cancelar'):d.erro);return}
      carregarInventario();mkCarregar(true);
    }).finally(function(){mk.ocupado=false;bt.disabled=false});
  }
  // segundo clique confirma (sem janela de "tem certeza?" do navegador)
  function mkConfirmar(bt,txt){var old=bt.textContent;mk.confirma=bt;bt.textContent=txt;bt.classList.add('mk-confirma');setTimeout(function(){if(mk.confirma===bt){mk.confirma=null;bt.textContent=old;bt.classList.remove('mk-confirma')}},4000)}
  function mkResponder(id,acao,bt){
    if(mk.ocupado)return;
    if(mk.confirma!==bt){mkConfirmar(bt,acao==='aceitar'?'Confirmar troca':acao==='recusar'?'Recusar mesmo?':'Cancelar mesmo?');return}
    mk.confirma=null;mk.ocupado=true;bt.disabled=true;
    sb.rpc('mercado_responder',{p_id:Number(id),p_acao:acao}).then(function(r){
      var d=r.data||{};if(r.error||!d.ok){mkFeitoErro(r.error?mkErroRpc(r,'mercado_responder'):d.erro);mkCarregarMeu();return}
      if(d.saldos)atualizarSaldos(d.saldos.points,d.saldos.rubini_coins,d.saldos.gold_coins);
      carregarInventario();carregarExtrato(0);mkCarregarMeu();
      if(acao==='aceitar')mkOk('Troca feita! Os itens que você recebeu já estão no seu Inventário.',true);
    }).finally(function(){mk.ocupado=false;bt.disabled=false});
  }
  // Propor troca
  function mkPropor(login,item){
    if(!mkPodeOuAvisa())return;
    mk.p={login:null,dele:[],da:{},pede:{}};if(item&&meuInventario[item]>0)mk.p.da[item]=1;
    $('mk-p-login').value=login||'';$('mk-p-quem-erro').textContent='';$('mk-p-erro').textContent='';$('mk-p-msg').value='';
    ['da','pede'].forEach(function(l){$('mk-p-'+l+'-moeda').value='';$('mk-p-'+l+'-valor').value='';$('mk-p-'+l+'-valor').disabled=true});
    $('mk-p-lados').hidden=true;$('mk-p-msg-cx').hidden=true;$('mk-p-ok').hidden=true;
    mkAbrirJ($('mk-propor'));
    if(login)mkProporBuscar();else setTimeout(function(){$('mk-p-login').focus()},50);
  }
  function mkProporBuscar(){
    var l=$('mk-p-login').value.trim().replace(/^@/,''),e=$('mk-p-quem-erro');e.textContent='';
    if(!/^[A-Za-z0-9_]{2,30}$/.test(l)){e.textContent='Escreva o nome da pessoa na Twitch.';return}
    $('mk-p-buscar').disabled=true;
    sb.rpc('mercado_itens_de',{p_login:l}).then(function(r){
      var d=r.data||{};if(r.error||!d.ok){e.textContent=r.error?mkErroRpc(r,'mercado_itens_de'):d.erro;$('mk-p-lados').hidden=true;$('mk-p-ok').hidden=true;return}
      mk.p.login=d.login;mk.p.nome=d.nome;mk.p.dele=d.itens||[];mk.p.pede={};
      $('mk-p-dele-txt').textContent='Itens de '+d.nome+': clique no que você quer';
      $('mk-p-lados').hidden=false;$('mk-p-msg-cx').hidden=false;$('mk-p-ok').hidden=false;mkProporDesenhar();
    }).finally(function(){$('mk-p-buscar').disabled=false});
  }
  function mkDeleQ(k){var x=mk.p.dele.filter(function(i){return i.item===k})[0];return x?Number(x.q)||0:0}
  function mkSelHtml(sel,lado){var ks=Object.keys(sel);return ks.length?ks.map(function(k){return '<span class="mk-p-chip">'+mkIco(k)+'<em>'+mkEsc(mkNome(k))+'</em><span class="mk-p-q"><button type="button" data-mk-q="'+lado+'|'+mkEsc(k)+'|-1" aria-label="Menos">−</button><b>'+sel[k]+'</b><button type="button" data-mk-q="'+lado+'|'+mkEsc(k)+'|1" aria-label="Mais">+</button></span></span>'}).join(''):'<span class="mk-pp-nada">Nenhum item escolhido</span>'}
  function mkProporDesenhar(){
    var p=mk.p;
    $('mk-p-da-sel').innerHTML=mkSelHtml(p.da,'da');$('mk-p-pede-sel').innerHTML=mkSelHtml(p.pede,'pede');
    $('mk-p-da-itens').innerHTML='<div class="iv-quadros mk-quadros">'+mkGradeItens(mkMeusItens(),function(k){return meuInventario[k]},'data-mk-da',function(k){return p.da[k]})+'</div>';
    var dele=p.dele.map(function(x){return x.item}).sort(function(a,b){return mkNome(a).localeCompare(mkNome(b))});
    $('mk-p-pede-itens').innerHTML='<div class="iv-quadros mk-quadros">'+(dele.length?mkGradeItens(dele,mkDeleQ,'data-mk-pede',function(k){return p.pede[k]}):'<p class="mk-nada">Essa pessoa não tem itens agora. Dá pra pedir só moedas.</p>')+'</div>';
    ['mk-p-da-sel','mk-p-pede-sel','mk-p-da-itens','mk-p-pede-itens'].forEach(function(i){mkPintar($(i))});
  }
  function mkProporMexer(lado,k,dq){
    var sel=mk.p[lado],max=lado==='da'?(meuInventario[k]||0):mkDeleQ(k),n=(sel[k]||0)+dq;
    if(n<=0){delete sel[k]}else{if(!sel[k]&&Object.keys(sel).length>=4){$('mk-p-erro').textContent='No máximo 4 itens diferentes de cada lado.';return}sel[k]=Math.min(n,max)}
    $('mk-p-erro').textContent='';mkProporDesenhar();
  }
  function mkProporOk(bt){
    var p=mk.p,e=$('mk-p-erro');e.textContent='';if(mk.ocupado||!p.login)return;
    var dm=$('mk-p-da-moeda').value,dv=dm?parseInt($('mk-p-da-valor').value,10)||0:0,pm=$('mk-p-pede-moeda').value,pv=pm?parseInt($('mk-p-pede-valor').value,10)||0:0;
    var lista=function(s){return Object.keys(s).map(function(k){return {item:k,q:s[k]}})};
    if(!Object.keys(p.da).length&&!dv)return e.textContent='Escolha o que você vai dar.';
    if(!Object.keys(p.pede).length&&!pv)return e.textContent='Escolha o que você quer receber.';
    if(!Object.keys(p.da).length&&!Object.keys(p.pede).length)return e.textContent='Uma troca precisa ter pelo menos um item. Pra vender por moedas, use Anunciar item.';
    if(dv&&dv>moedaSaldo(dm))return e.textContent='Você tem só '+fmt(moedaSaldo(dm))+' '+MK_MOEDAS[dm].nome+'.';
    if((dm&&dv>MK_MAX[dm])||(pm&&pv>MK_MAX[pm]))return e.textContent='Valor alto demais.';
    mk.ocupado=true;bt.disabled=true;
    sb.rpc('mercado_propor',{p_login:p.login,p_da_itens:lista(p.da),p_da_moeda:dv?dm:null,p_da_valor:dv,p_pede_itens:lista(p.pede),p_pede_moeda:pv?pm:null,p_pede_valor:pv,p_mensagem:$('mk-p-msg').value}).then(function(r){
      var d=r.data||{};if(r.error||!d.ok){e.textContent=r.error?mkErroRpc(r,'mercado_propor'):d.erro;return}
      Object.keys(p.da).forEach(function(k){meuInventario[k]=Math.max(0,(meuInventario[k]||0)-p.da[k])});desenharInventario();
      if(dv)atualizarSaldos(dm==='points'?saldoPoints-dv:null,dm==='rubini_coins'?saldoRubini-dv:null,dm==='gold_coins'?saldoGold-dv:null);
      mkFecharJ($('mk-propor'));mkOk('Proposta enviada pra <b>'+mkEsc(p.nome)+'</b>! O que você ofereceu fica guardado até a resposta (até 48 horas). Se a pessoa recusar ou não responder, tudo volta pra você.',false);
      mk.aba='propostas';mkCarregarMeu();carregarInventario();
    }).catch(function(){e.textContent='Não deu agora. Tente de novo.'}).finally(function(){mk.ocupado=false;bt.disabled=false});
  }

  // ---- cliques ----
  document.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('[data-mk-aba],[data-mk-cat],[data-mk-moeda],[data-mk-comprar],[data-mk-cancelar],[data-mk-resp],[data-mk-vender],[data-mk-trocar],[data-mk-vitem],[data-mk-vm],[data-mk-da],[data-mk-pede],[data-mk-q],[data-mk-fechar],[data-mk-troca],#mk-v-trocar-item,#mk-v-usar-media,[data-mk-ofertar],[data-mk-ofver],[data-mk-ocat],[data-mk-oitem],[data-mk-om],[data-mk-ofcancelar],[data-mk-atender],#mk-o-trocar-item,#mk-o-usar-media');
    if(!t)return;
    if(t.dataset.mkAba){mk.aba=t.dataset.mkAba;mkDesenhar();return}
    if(t.dataset.mkCat){mk.cat=t.dataset.mkCat;mkDesenharAnuncios();return}
    if(t.dataset.mkMoeda){mk.moeda=t.dataset.mkMoeda;mkDesenharAnuncios();return}
    if(t.dataset.mkComprar){if($('mk-ofertar').open)mkFecharJ($('mk-ofertar'));return mkComprar(t.dataset.mkComprar)}
    if(t.hasAttribute('data-mk-ofertar'))return mkOfertar();
    if(t.dataset.mkOfver){mk.ofVer=t.dataset.mkOfver;mkDesenharOfertas();return}
    if(t.dataset.mkOcat){mk.oCat=t.dataset.mkOcat;mkOfertarDesenhar();return}
    if(t.dataset.mkOitem){mk.oItem=t.dataset.mkOitem;mkOfertarDesenhar();setTimeout(function(){$('mk-o-preco').focus()},30);return}
    if(t.id==='mk-o-trocar-item'){mk.oItem=null;mkOfertarDesenhar();return}
    if(t.id==='mk-o-usar-media'){var om=mkMedia(mk.oItem,mk.oMoeda);if(om){$('mk-o-preco').value=om.media;mkOfertarConta()}return}
    if(t.dataset.mkOm){mk.oMoeda=t.dataset.mkOm;mkOfertarDesenhar();return}
    if(t.dataset.mkOfcancelar)return mkOfCancelar(t.dataset.mkOfcancelar,t);
    if(t.dataset.mkAtender)return mkAtender(t.dataset.mkAtender);
    if(t.dataset.mkCancelar)return mkCancelar(t.dataset.mkCancelar,t);
    if(t.dataset.mkResp)return mkResponder(t.dataset.id,t.dataset.mkResp,t);
    if(t.hasAttribute('data-mk-vender'))return mkVender();
    if(t.hasAttribute('data-mk-trocar'))return mkPropor();
    if(t.dataset.mkVitem){mk.vItem=t.dataset.mkVitem;mkVenderDesenhar();return}
    if(t.id==='mk-v-trocar-item'){mk.vItem=null;mkVenderDesenhar();return}
    if(t.id==='mk-v-usar-media'){var m=mkMedia(mk.vItem,mk.vMoeda);if(m){$('mk-v-preco').value=m.media;mkVenderConta()}return}
    if(t.dataset.mkVm){mk.vMoeda=t.dataset.mkVm;mkVenderDesenhar();return}
    if(t.dataset.mkDa)return mkProporMexer('da',t.dataset.mkDa,mk.p.da[t.dataset.mkDa]?-mk.p.da[t.dataset.mkDa]:1);
    if(t.dataset.mkPede)return mkProporMexer('pede',t.dataset.mkPede,mk.p.pede[t.dataset.mkPede]?-mk.p.pede[t.dataset.mkPede]:1);
    if(t.dataset.mkQ){var x=t.dataset.mkQ.split('|');return mkProporMexer(x[0],x[1],Number(x[2]))}
    if(t.dataset.mkTroca){var lg=t.dataset.mkTroca;ppFechar();setTimeout(function(){mkPropor(lg)},120);return}
    if(t.hasAttribute('data-mk-fechar')){var j=t.closest('dialog');if(j)mkFecharJ(j)}
  });
  $('mk-bt-vender').addEventListener('click',function(){mkVender()});
  $('mk-bt-trocar').addEventListener('click',function(){mkPropor()});
  $('mk-v-ok').addEventListener('click',function(){mkVenderOk(this)});
  $('mk-c-ok').addEventListener('click',function(){mkComprarOk(this)});
  $('mk-p-ok').addEventListener('click',function(){mkProporOk(this)});
  $('mk-bt-ofertar').addEventListener('click',function(){mkOfertar()});
  $('mk-o-ok').addEventListener('click',function(){mkOfertarOk(this)});
  $('mk-a-ok').addEventListener('click',function(){mkAtenderOk(this)});
  $('mk-a-qtd').addEventListener('input',mkAtenderConta);
  ['mk-o-qtd','mk-o-preco'].forEach(function(i){$(i).addEventListener('input',mkOfertarConta);$(i).addEventListener('keydown',function(e){if(e.key==='Enter')e.preventDefault()})});
  $('mk-o-busca').addEventListener('input',function(){mk.oBusca=this.value;mkOfertarDesenhar()});
  $('mk-o-busca').addEventListener('keydown',function(e){if(e.key==='Enter')e.preventDefault()});
  $('mk-of-busca').addEventListener('input',function(){mk.ofBusca=this.value;mkDesenharOfertas()});
  $('mk-p-buscar').addEventListener('click',mkProporBuscar);
  $('mk-p-login').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();mkProporBuscar()}});
  ['mk-v-qtd','mk-v-preco'].forEach(function(i){$(i).addEventListener('input',mkVenderConta);$(i).addEventListener('keydown',function(e){if(e.key==='Enter')e.preventDefault()})});
  $('mk-c-qtd').addEventListener('input',mkComprarConta);
  ['da','pede'].forEach(function(l){$('mk-p-'+l+'-moeda').addEventListener('change',function(){var v=$('mk-p-'+l+'-valor');v.disabled=!this.value;if(!this.value)v.value='';else v.focus()})});
  $('mk-p-msg').addEventListener('keydown',function(e){if(e.key==='Enter')e.preventDefault()});
  $('mk-f-inv').addEventListener('click',function(){mkFecharJ($('mk-feito'));setTimeout(function(){abrirInventario()},120)});
  $('mk-busca').addEventListener('input',function(){mk.busca=this.value;mkDesenharAnuncios()});
  window.addEventListener('hashchange',function(){if(location.hash==='#mercado'){if(!mk.lista||Date.now()-mk.em>20000)mkCarregar(true);else{mkCarregarMeu();mkDesenhar()}}});
  // de tempos em tempos confere se chegou proposta ou venda (bolinha no menu)
  // 15/12: de 2 em 2 min só com o Mercado aberto; fora dele, de 10 em 10 min (poupa o Supabase grátis)
  var mkMeuEm=0;
  setInterval(function(){if(usuario&&!document.hidden&&(location.hash==='#mercado'||Date.now()-mkMeuEm>=10*60000-5000)){mkMeuEm=Date.now();mkCarregarMeu()}},120000);
  mkCarregar(false);
