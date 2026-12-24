  // ===== painel de cima (no topo da coluna do meio; no celular e tablet fica no cabeçalho) =====
  var barra=$('barra'),brNav=document.querySelector('header .nav'),brMenu=document.querySelector('.menu-btn'),brMq=window.matchMedia('(max-width:1023px)');
  var brAtalhos=$('br-atalhos'),brFaixa=document.createElement('div'),brMqP=window.matchMedia('(max-width:1023px)');brFaixa.className='br-faixa';brNav.insertAdjacentElement('afterend',brFaixa);
  var brLv=$('br-lv');function posAtalhos(){if(brMqP.matches){if(brAtalhos.parentNode!==brFaixa)brFaixa.appendChild(brAtalhos);if(brLv.parentNode!==brAtalhos)brAtalhos.appendChild(brLv)}else{if(brAtalhos.parentNode!==barra)barra.insertBefore(brAtalhos,barra.firstChild);if(brLv.parentNode!==barra.querySelector('.br-dentro'))barra.querySelector('.br-dentro').insertBefore(brLv,barra.querySelector('.br-foto'))}}
  posAtalhos();brMqP.addEventListener?brMqP.addEventListener('change',posAtalhos):brMqP.addListener(posAtalhos);
  function posBarra(){if(brMq.matches){if(barra.parentNode!==brNav)brNav.insertBefore(barra,brMenu)}else{var centro=document.querySelector('.centro');if(barra.parentNode!==centro)centro.insertBefore(barra,centro.firstChild)}}
  if(brMq.addEventListener)brMq.addEventListener('change',posBarra);else brMq.addListener(posBarra);posBarra();
  var brCal=$('br-cal'),brPop=$('br-pop');
  // Botões Twitch e Kick (24/12): conta ligada = canal com on/off da live; conta não ligada = "Conectar Twitch"/"Conectar Kick".
  // ligada: null = ainda conferindo (mostra só o nome, sem piscar "Conectar"), true ou false. live: null = sem resposta ainda.
  var brCanais={twitch:{nome:'Twitch',ligada:null,live:null},kick:{nome:'Kick',ligada:null,live:null}};
  function brCanal(id,muda){
    var c=Object.assign(brCanais[id],muda),el=$('br-'+id),est=el.querySelector('.br-canal-est'),con=c.ligada===false;
    el.querySelector('.br-canal-txt').textContent=(con?'Conectar ':'')+c.nome;
    est.hidden=con||c.live===null;est.querySelector('span').textContent=c.live?'on':'off';
    el.classList.toggle('conectar',con);el.classList.toggle('on',!con&&c.live===true);el.classList.toggle('off',!con&&c.live===false);
    el.title=con?(id==='kick'&&brCanais.twitch.ligada===false?'Conectar a sua Kick (primeiro entra com a Twitch)':'Conectar a sua conta da '+c.nome):c.live?'Live on: assistir agora na '+c.nome:c.live===false?'Live off: abrir o canal na '+c.nome:'Abrir o canal na '+c.nome;
  }
  (function(){
    var bx=$('bx-live');
    // painel "Status da live" da coluna da direita (usa a mesma conferência da barra)
    function bxLive(j){
      if(!bx)return;var on=!!(j&&j.aoVivo),img=$('bx-live-img');
      bx.classList.remove('conferindo');bx.classList.toggle('on',on);
      $('bx-live-estado').textContent=on?'Ao vivo':'Offline';
      var info='';if(on&&j.inicio){var min=Math.max(0,Math.round((Date.now()-new Date(j.inicio).getTime())/60000)),h=Math.floor(min/60),m=min%60;info='No ar há '+(h?h+'h'+(m<10?'0':'')+m:m+' min')}
      $('bx-live-info').textContent=on?info:'Siga o canal pra saber quando a live começar.';
      $('bx-live-btn-txt').textContent=on?'Assistir agora':'Seguir na Twitch';
      if(on){img.onerror=function(){img.hidden=true};img.src='https://static-cdn.jtvnw.net/previews-ttv/live_user_bnhsz-640x360.jpg?t='+Math.floor(Date.now()/60000);img.hidden=false}else{img.hidden=true;img.removeAttribute('src')}
    }
    if(bx)bx.classList.add('conferindo');
    function poe(on){window.bnhLiveOn=on;if(window.bnhStatus)window.bnhStatus();brCanal('twitch',{live:on})}
    function confere(){fetch('/api/status',{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){poe(!!j.aoVivo);brCanal('kick',{live:!!j.kickAoVivo});bxLive(j)}).catch(function(){if(window.bnhLiveOn===undefined){window.bnhLiveOn=null;if(window.bnhStatus)window.bnhStatus();if(bx){bx.classList.remove('conferindo');$('bx-live-estado').textContent='Sem sinal';$('bx-live-info').textContent='Não deu pra conferir a live agora.';$('bx-live-btn-txt').textContent='Abrir na Twitch'}}})}
    confere();setInterval(confere,60000);
  })();
  function popCal(abrir){brPop.hidden=!abrir;brCal.setAttribute('aria-expanded',abrir?'true':'false');if(abrir&&window.bnhDiaria)window.bnhDiaria()}
  brCal.addEventListener('click',function(e){e.stopPropagation();popCal(brPop.hidden)});
  brPop.addEventListener('click',function(e){e.stopPropagation()});
  document.addEventListener('click',function(e){if(!brPop.hidden&&!brPop.contains(e.target))popCal(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!brPop.hidden){popCal(false);brCal.focus()}});
  var entrar=$('entrar'),aviso=document.querySelector('.eb-btn'),erro=$('conta-erro');
  var fora=document.querySelector('.conta-fora'),dentro=document.querySelector('.conta-dentro');
  var mcFora=$('mc-fora'),mcDentro=$('mc-dentro'),mcForaTxt=$('mc-fora-txt');
  var botoesEntrar=[entrar].concat([].slice.call(document.querySelectorAll('[data-entrar]')));
  function fmt(n){return (Number(n)||0).toLocaleString('pt-BR')}
  // Quantas horas de live pra juntar um preço: 60 Points por hora, sub ganha +30% (78)
  function mostrarErro(t){erro.textContent=t;erro.hidden=!t}

  // "Minha conta" funciona como uma página separada
  function rota(){
    var h=/^#[a-z][a-z0-9-]*$/.test(location.hash)?location.hash:'';
    var on=h==='#minha-conta',ad=h==='#admin-resgates';
    var pg=h?document.querySelector('main>section.pagina'+h):null,alvo=null;
    // um pedaço de dentro de uma página (ex.: #extensao no Assista e ganhe) abre a página dele
    if(h&&!pg&&!on&&!ad){alvo=document.querySelector(h);pg=alvo&&alvo.closest?alvo.closest('main>section.pagina'):null;if(!pg)alvo=null}
    document.querySelectorAll('main>section.pagina.ativa').forEach(function(x){x.classList.remove('ativa')});if(pg)pg.classList.add('ativa');
    document.body.classList.toggle('pagina-extra',!!pg);document.body.classList.toggle('pagina-conta',on);document.body.classList.toggle('pagina-admin',ad);
    // marca no menu da esquerda a aba aberta (as páginas do Como correr hunt? ficam dentro de Guias)
    var aba=pg?pg.id:'';if(/^pv[pe]/.test(aba))aba='guias';if(aba==='fast-hands'||aba==='hordas')aba='games';if(pg&&pg.id==='recompensas')aba='recompensas';
    document.querySelectorAll('.lat-nav [data-sec]').forEach(function(i){i.classList.toggle('ativo',i.getAttribute('data-sec')===aba)});
    if(ad&&window.bnhAbrirAdmin)window.bnhAbrirAdmin();
    if(alvo){setTimeout(function(){alvo.scrollIntoView({block:'start'})},30);return}
    // leva pro começo da caixa do meio (sem pular pro topo se ela já está na tela)
    if(!rota.feita){rota.feita=true;if(!pg&&!on&&!ad)return}
    var cx=document.querySelector('main.principal');if(!cx)return;
    var y=cx.getBoundingClientRect().top+window.pageYOffset-12;
    if(brMq.matches||window.pageYOffset>y)window.scrollTo(0,Math.max(0,y));
  }
  window.addEventListener('hashchange',rota);rota();

  var configurado=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(SUPABASE_URL)&&SUPABASE_KEY.indexOf('COLE_')!==0;
  if(!configurado||!window.supabase){
    botoesEntrar.forEach(function(b){b.disabled=true});
    mcForaTxt.textContent='O login com a Twitch chega em breve. Aqui você vai ver seus Points e Rubini Coins.';
    return;
  }
  var sb=window.supabase.createClient(SUPABASE_URL.replace(/\/$/,''),SUPABASE_KEY,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},
    // 17/12: ao abrir baú, o número que decide a ordem da roleta (rlSementeEnviar) vai junto no pedido; o banco guarda
    // e o overlay da live monta a faixa igualzinha (supabase/roleta-igual-overlay.sql). Não é um pedido a mais.
    global:{fetch:function(u,o){if(rlSementeEnviar&&/\/rpc\/abrir_bau/.test(String(u))){o=Object.assign({},o);var h=new Headers(o.headers);h.set('x-roleta',String(rlSementeEnviar));o.headers=h}return fetch(u,o)}}});
  var rlSementeEnviar=0;
  // 15/12: tabelas que quase nunca mudam (preços da Loja, prêmios dos baús, hunts...) ficam guardadas no navegador
  // por um tempo, pra não perguntar ao banco toda vez que a página abre (o Supabase grátis cobra cada pedido nos logs).
  // pedir = função que faz o pedido ao banco; forcar = ignora o guardado (ex.: depois de uma compra).
  function guardado(chave,min,pedir,forcar){
    var k='bnh-g-'+chave;
    if(!forcar)try{var g=JSON.parse(localStorage.getItem(k)||'null');if(g&&g.data&&Date.now()-g.em>=0&&Date.now()-g.em<min*60000)return Promise.resolve({data:g.data,error:null})}catch(e){}
    return Promise.resolve(pedir()).then(function(r){
      if(r&&!r.error&&r.data&&(!Array.isArray(r.data)||r.data.length))try{localStorage.setItem(k,JSON.stringify({em:Date.now(),data:r.data}))}catch(e){}
      return r;
    });
  }

  // liberar o botão
  entrar.disabled=false;entrar.removeAttribute('aria-disabled');entrar.title='Entrar com a sua conta da Twitch';aviso.hidden=true;

  // erro vindo da Twitch (ex.: a pessoa clicou em Cancelar)
  var q=new URLSearchParams(location.search);
  if(q.get('error')){try{sessionStorage.removeItem('bnh-kick-depois')}catch(e){}mostrarErro(q.get('error')==='access_denied'?'Login cancelado. Tente de novo quando quiser.':'Não deu pra entrar agora. Tente de novo em alguns minutos.');limparEndereco()}

  function limparEndereco(){if(location.search){history.replaceState(null,'',location.pathname+location.hash)}}

  function login(){
    mostrarErro('');
    botoesEntrar.forEach(function(b){b.disabled=true});
    try{sessionStorage.setItem('bnh-pos-login','1')}catch(e){}
    sb.auth.signInWithOAuth({provider:'twitch',options:{redirectTo:location.origin+location.pathname}}).then(function(r){
      if(r.error){mostrarErro('Não deu pra abrir a Twitch. Tente de novo.');botoesEntrar.forEach(function(b){b.disabled=false})}
    });
  }
  botoesEntrar.forEach(function(b){b.addEventListener('click',login)});
  $('br-twitch').addEventListener('click',function(e){if(brCanais.twitch.ligada!==false)return;e.preventDefault();login()});
  $('br-kick').addEventListener('click',function(e){
    if(brCanais.kick.ligada!==false)return;e.preventDefault();
    // sem login: entra com a Twitch e, na volta, segue sozinho pra Kick (kickDoPerfil, em 04-farm-pela-twitch)
    if(!usuario){try{sessionStorage.setItem('bnh-kick-depois',String(Date.now()))}catch(x){}login();return}
    brLigarKick();
  });
  function brLigarKick(){
    var t=$('br-kick').querySelector('.br-canal-txt');t.textContent='Abrindo a Kick…';
    ligarKick().catch(function(){t.textContent='Tente de novo';setTimeout(function(){brCanal('kick')},4000)});
  }

  function sair(){sb.auth.signOut().finally(function(){mostrarDeslogado();if(location.hash==='#minha-conta'||location.hash==='#admin-resgates')location.hash='#inicio'})}
  $('sair').addEventListener('click',sair);$('br-sair').addEventListener('click',sair);

  function mostrarDeslogado(){
    brCanal('twitch',{ligada:false});brCanal('kick',{ligada:false});
    dentro.hidden=true;fora.hidden=false;setTimeout(desenharLoja);barra.querySelector('.br-dentro').hidden=true;barra.querySelector('.br-fora').hidden=false;mcDentro.hidden=true;mcFora.hidden=false;$('lv-fora').hidden=false;$('lv-dentro').hidden=true;$('br-lv').hidden=true;meusBoosts={};meuInventario={};desenharInventario();setTimeout(desenharBoosts);usuario=null;ultimaContagem=null;setTimeout(desenharStatus);$('mc-tempo').hidden=true;setTimeout(desenharExt);$('mc-foto-msg').textContent='';admin=false;$('lat-admin').hidden=true;minhaExp=0;minhaHunt=1;desenharLevel();desenharHunts();outfitSair();$('ad-aviso').textContent='Entre com a conta da Twitch do BNH pra ver os pedidos.';$('ad-aviso').hidden=false;$('ad-painel').hidden=true;
    botoesEntrar.forEach(function(b){b.disabled=false});
    if(window.bnhDiaria)window.bnhDiaria();
  }

  function preencher(nome,login,foto,points,rubini){
    $('conta-nome').textContent=nome;$('mc-nome').textContent=nome;
    $('mc-login').textContent=login?'twitch.tv/'+login:'';
    mostrarFoto(foto);
    $('mc-points').textContent=fmt(points);saldoRubini=Number(rubini)||0;$('mc-rubini').textContent=fmt(saldoRubini);
    $('br-points').textContent=fmt(points);$('br-rubini').textContent=fmt(saldoRubini);
    saldoPoints=Number(points)||0;desenharLoja();$('mk-points').textContent=fmt(saldoPoints);$('mk-rubini').textContent=fmt(saldoRubini);
  }
  function mostrarGold(g){saldoGold=Number(g)||0;desenharBausLoja();$('mc-gold').textContent=fmt(saldoGold);$('br-gold').textContent=curto(saldoGold);$('br-gold').title=fmt(saldoGold)+' Cash';$('mk-gold').textContent=fmt(saldoGold)}
  function atualizarSaldos(p,r,g){
    if(p!=null){saldoPoints=Number(p)||0;$('mc-points').textContent=fmt(saldoPoints);$('br-points').textContent=fmt(saldoPoints);$('mk-points').textContent=fmt(saldoPoints)}
    if(r!=null){saldoRubini=Number(r)||0;$('mc-rubini').textContent=fmt(saldoRubini);$('br-rubini').textContent=fmt(saldoRubini);$('mk-rubini').textContent=fmt(saldoRubini)}
    if(g!=null)mostrarGold(g);
    desenharLoja();
  }
  function mostrarFoto(foto){
    if(foto){$('conta-foto').src=foto;$('mc-foto').src=foto}
    if(foto)$('br-foto').src=foto;$('br-foto').hidden=!foto;$('br-inicial').hidden=!!foto;$('br-inicial').textContent=($('mc-nome').textContent||'?').charAt(0).toUpperCase();
    $('conta-foto').hidden=!foto;$('mc-foto').hidden=!foto;$('mc-foto-vazia').hidden=!!foto;
    $('mc-foto-vazia').textContent=($('mc-nome').textContent||'?').charAt(0).toUpperCase();
    $('mc-foto-twitch').hidden=!(foto&&foto.indexOf('/storage/v1/object/public/avatares/')>-1);
  }

  var NOMES={points:'Points',rubini_coins:'Rubini Coins',gold_coins:'Cash'};
  function comMoeda(elem,texto,moeda){elem.textContent='';var c=document.createElement('span');c.className=CLASSE_MOEDA[moeda]||'rc';c.setAttribute('aria-hidden','true');elem.appendChild(c);elem.appendChild(document.createTextNode(' '+texto))}
  /* Extrato em 3 abas (05/12): Recompensas (ganhos + resgates de Rubini Coins), Gastos (loja, boosts, mercado; aba chamava Resgates até 15/12) e Baús (bau_aberturas) */
  var POR_PAGINA=10,extratoPag=0,extratoTotal=0,extratoNovo=true,extratoAba='ganhos';
  var EXT_VAZIO={ganhos:'Nada por aqui ainda. Tudo que você ganhar nas lives e nas recompensas diárias, e seus resgates de Rubini Coins, aparece nesta lista.',gastos:'Nada por aqui ainda. Compras na Loja (baús, chaves, boosts, Rubini Coins) e no Mercado aparecem nesta lista.',baus:'Você ainda não abriu nenhum baú. Cada baú aberto aparece aqui com o que veio dentro.'};
  function extVazio(){var ul=$('mc-extrato');ul.textContent='';var li=document.createElement('li');li.className='vazio';li.textContent=EXT_VAZIO[extratoAba];ul.appendChild(li);$('mc-extrato-pags').hidden=true}
  function carregarExtrato(pag){
    if(!usuario)return;pag=Math.max(0,pag||0);
    var de=pag*POR_PAGINA,ate=de+POR_PAGINA-1,aba=extratoAba;
    function chegou(r,desenhar){
      if(aba!==extratoAba)return;
      if(!r.data){if(r.error)extVazio();return}
      if(!r.data.length&&pag>0){carregarExtrato(pag-1);return}
      extratoPag=pag;extratoTotal=r.count||r.data.length;
      if(!r.data.length){extVazio();return}
      desenhar(r.data);
    }
    if(aba==='baus'){
      sb.from('bau_aberturas').select('id,bau_id,tipo,quantidade,outfit,addon,repetido,aberto_em',{count:'exact'}).eq('perfil_id',usuario.id).order('aberto_em',{ascending:false}).order('id',{ascending:false}).range(de,ate).then(function(r){chegou(r,extratoBaus)});
      return;
    }
    function pedir(cols){
      var q=sb.from('extrato').select(cols,{count:'exact'}).eq('perfil_id',usuario.id);
      // Gastos = tudo que saiu (valor negativo, menos o resgate de Rubini Coins) + as Rubini Coins que entram junto com a compra do pacote + devoluções de prêmio
      if(aba==='gastos')q=q.or('and(quantidade.lt.0,or(motivo.is.null,motivo.not.like."Resgate para *")),motivo.eq."Compra na loja",motivo.like."Devolução*"');
      // Recompensas = ganhos (lives, diárias, créditos) + resgates de Rubini Coins ("Resgate para ..."); baús abertos ficam na aba Baús
      else q=q.or('and(quantidade.gte.0,motivo.neq."Compra na loja",motivo.not.like."Devolução*",motivo.not.like."Abriu *"),motivo.like."Resgate para *"');
      return q.order('criado_em',{ascending:false}).order('id',{ascending:false}).range(de,ate);
    }
    pedir(extratoNovo?'id,moeda,quantidade,cash,exp,motivo,criado_em':'id,moeda,quantidade,motivo,criado_em').then(function(r){
      if(r.error&&extratoNovo){extratoNovo=false;carregarExtrato(pag);return}
      chegou(r,extrato);
    });
  }
  function pedacoMoeda(q,moeda){
    var sp=document.createElement('b');var txt=(q>0?'+':'')+fmt(q)+' '+(NOMES[moeda]||moeda);
    if(CLASSE_MOEDA[moeda])comMoeda(sp,txt,moeda);else sp.textContent=txt;
    sp.className=q<0?'menos':'mais';return sp;
  }
  function dataExtrato(d){return new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
  function linhaExtrato(titulo,quando,ul){
    var li=document.createElement('li'),sp=document.createElement('span'),sm=document.createElement('small'),dir=document.createElement('div');
    sp.textContent=String(titulo==null?"":titulo).replace(/\[([a-z0-9-]+)\]/g,function(m,i){return mkNome(i)});sm.textContent=dataExtrato(quando);sp.appendChild(sm);dir.className='mc-ext-valores';
    li.appendChild(sp);li.appendChild(dir);(ul||$('mc-extrato')).appendChild(li);return dir;
  }
  function paginasExtrato(){
    var nav=$('mc-extrato-pags'),tot=Math.max(1,Math.ceil(extratoTotal/POR_PAGINA));
    nav.hidden=tot<2;$('mc-ext-pag').textContent='Página '+(extratoPag+1)+' de '+tot;
    $('mc-ext-ant').disabled=extratoPag<=0;$('mc-ext-prox').disabled=extratoPag>=tot-1;
  }
  function extrato(lista,ul){
    var alvo=ul||$('mc-extrato');alvo.textContent='';
    lista.forEach(function(m){
      var dir=linhaExtrato(m.motivo,m.criado_em,alvo);
      var q=Number(m.quantidade)||0;
      // 15/12 (supabase/admin-painel.sql): item ou emblema enviado pelo BNH (o nome já vem no motivo)
      if(m.moeda==='item'||m.moeda==='emblema'){var it=document.createElement('b');it.className='mais';it.textContent=m.moeda==='emblema'?'Emblema':'+'+fmt(q)+(q>1?' itens':' item');dir.appendChild(it);return}
      if(q||!(m.cash||m.exp))dir.appendChild(pedacoMoeda(q,m.moeda));
      if(Number(m.cash))dir.appendChild(pedacoMoeda(Number(m.cash),'gold_coins'));
      if(Number(m.exp)){var e=document.createElement('b');e.className='mais mc-ext-exp';e.innerHTML='<i class="ico-xp" title="EXP"></i>';e.appendChild(document.createTextNode('+'+fmt(Number(m.exp))));dir.appendChild(e)}
    });
    if(!ul)paginasExtrato();
  }
  // nome do baú e do que veio dentro (usa os nomes da página Baús)
  function extNomeBau(id){
    if(id==='diario')return 'Baú Diário';if(id==='semanal')return 'Baú Semanal';if(id==='mensal')return 'Baú Mensal';if(id==='kick-diario')return 'Baú Diário Kick';if(id==='kick-semanal')return 'Baú Semanal Kick';if(id==='kick-mensal')return 'Baú Mensal Kick';if(id==='twitch')return 'Baú da Twitch';if(typeof BAUS_RAR!=='undefined'&&BAUS_RAR[id])return BAUS_RAR[id];
    var l=(bausLoja&&bausLoja.length?bausLoja:BAUS_PADRAO);for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i].nome;
    return 'Baú '+id;
  }
  function extNomeItem(item){
    if(ITENS_SEASON[item])return ITENS_SEASON[item].nome;
    if(typeof itemNomePremio==='function'&&itemNomePremio(item))return itemNomePremio(item);
    var m=/^(bau|chave)-(.+)$/.exec(item||'');if(!m)return item;
    var RAR={comum:'Baú Comum',incomum:'Baú Incomum',raro:'Baú Raro',epico:'Baú Épico'},nb=RAR[m[2]]?RAR[m[2]]:m[2]==='lendario'?'Baú Lendário':m[2]==='mitico'?'Baú Mítico':m[2]==='haha'?'Baú Haha':extNomeBau(m[2]);
    return m[1]==='bau'?nb:'Chave do '+nb;
  }
  function extratoBaus(lista,ul){
    var alvo=ul||$('mc-extrato');alvo.textContent='';
    lista.forEach(function(a){
      var dir=linhaExtrato('Abriu '+extNomeBau(a.bau_id),a.aberto_em,alvo),q=Number(a.quantidade)||0,t=a.tipo;
      if(t==='gold_coins'||t==='points'||t==='rubini_coins'){dir.appendChild(pedacoMoeda(q,t));return}
      var b=document.createElement('b');b.className='mais';
      if(t==='addon'){var sx=(a.bau_id==='twitch'&&a.addon===2)||a.bau_id==='semanal'||a.bau_id==='mensal'||a.bau_id==='kick-semanal'||a.bau_id==='kick-mensal'?(a.outfit==='mage'?'male':a.outfit==='summoner'?'female':null):null;b.textContent=addonTxt({addon:a.addon,outfit:a.outfit,sexo:sx})}
      else if(t==='outfit')b.textContent=(/Outfit$/.test(outfitNome(a.outfit))?'':'Outfit ')+outfitNome(a.outfit);
      else b.textContent='+'+(q>1?q:1)+' '+extNomeItem(t);
      if(a.repetido){b.className='mc-ext-rep';b.textContent+=' (repetido)';dir.appendChild(b);if(q)dir.appendChild(pedacoMoeda(q,'gold_coins'));return}
      dir.appendChild(b);
    });
    if(!ul)paginasExtrato();
  }
  document.querySelectorAll('[data-ext]').forEach(function(bt){bt.addEventListener('click',function(){
    if(extratoAba===bt.getAttribute('data-ext'))return;extratoAba=bt.getAttribute('data-ext');
    document.querySelectorAll('[data-ext]').forEach(function(o){var on=o===bt;o.classList.toggle('on',on);o.setAttribute('aria-pressed',on?'true':'false')});
    extVazio();carregarExtrato(0);
  })});
  $('mc-ext-ant').addEventListener('click',function(){carregarExtrato(extratoPag-1)});
  $('mc-ext-prox').addEventListener('click',function(){carregarExtrato(extratoPag+1)});

  var usuario=null,admin=false,saldoRubini=0,saldoPoints=0,saldoGold=0;

