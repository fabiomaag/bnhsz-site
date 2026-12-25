  // ===== painel de cima (no topo da coluna do meio; no celular e tablet fica no cabeçalho) =====
  var barra=$('barra'),brNav=document.querySelector('header .nav'),brMenu=document.querySelector('.menu-btn'),brMq=window.matchMedia('(max-width:1023px)');
  var brAtalhos=$('br-atalhos'),brFaixa=document.createElement('div'),brMqP=window.matchMedia('(max-width:1023px)');brFaixa.className='br-faixa';brNav.insertAdjacentElement('afterend',brFaixa);
  var brLv=$('br-lv'),brKick=$('br-kick');function posAtalhos(){if(brMqP.matches){if(brAtalhos.parentNode!==brFaixa)brFaixa.appendChild(brAtalhos);if(brLv.parentNode!==brAtalhos){brAtalhos.appendChild(brLv);brAtalhos.appendChild(brKick)}}else{if(brAtalhos.parentNode!==barra)barra.insertBefore(brAtalhos,barra.firstChild);if(brLv.parentNode!==barra.querySelector('.br-dentro'))barra.querySelector('.br-dentro').insertBefore(brLv,barra.querySelector('.br-foto'));var bd=barra.querySelector('.br-dentro');if(brKick.parentNode!==bd)bd.insertBefore(brKick,bd.firstChild)}}
  posAtalhos();brMqP.addEventListener?brMqP.addEventListener('change',posAtalhos):brMqP.addListener(posAtalhos);
  function posBarra(){if(brMq.matches){if(barra.parentNode!==brNav)brNav.insertBefore(barra,brMenu)}else{var centro=document.querySelector('.centro');if(barra.parentNode!==centro)centro.insertBefore(barra,centro.firstChild)}}
  if(brMq.addEventListener)brMq.addEventListener('change',posBarra);else brMq.addListener(posBarra);posBarra();
  var brCal=$('br-cal'),brPop=$('br-pop');
  (function(){
    var bx=$('bx-live');
    // painel "Status da live" da coluna da direita: um botão da Twitch e um da Kick, cada um fica verde
    // quando a live está no ar naquele site e vermelho quando não está (usa a mesma conferência da barra)
    function bxCanal(id,on,texto){var c=$(id);c.classList.toggle('on',on);c.classList.toggle('off',!on&&!texto);c.querySelector('.bx-estado span').textContent=texto||(on?'Online':'Offline')}
    function bxLive(j){
      if(!bx)return;var tw=!!j.aoVivo,kk=!!j.kickAoVivo;
      bx.classList.toggle('on',tw||kk);bxCanal('bx-live-twitch',tw);bxCanal('bx-live-kick',kk);
    }
    function poe(on){window.bnhLiveOn=on;if(window.bnhStatus)window.bnhStatus()}
    function confere(){fetch('/api/status',{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){poe(!!j.aoVivo);bxLive(j)}).catch(function(){if(window.bnhLiveOn===undefined){window.bnhLiveOn=null;if(window.bnhStatus)window.bnhStatus();if(bx){bxCanal('bx-live-twitch',false,'Sem sinal');bxCanal('bx-live-kick',false,'Sem sinal')}}})}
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

  // subabas do menu da esquerda: só um grupo aberto por vez
  function abrirSubabas(aba){document.querySelectorAll('.lat-nav a[aria-controls]').forEach(function(a){
    var v=a.getAttribute('data-sec')===aba;a.setAttribute('aria-expanded',v?'true':'false');$(a.getAttribute('aria-controls')).classList.toggle('aberto',v)})}
  // clicar de novo na aba em que a pessoa já está fecha (ou reabre) as subabas
  document.querySelectorAll('.lat-nav a[aria-controls]').forEach(function(a){a.addEventListener('click',function(e){
    if(location.hash!==a.getAttribute('href'))return;
    e.preventDefault();abrirSubabas(a.getAttribute('aria-expanded')==='true'?'':a.getAttribute('data-sec'))})});

  function marcarSubaba(sub){document.querySelectorAll('.lat-nav [data-sub]').forEach(function(i){if(i.getAttribute('data-sub')===sub)i.setAttribute('aria-current','page');else i.removeAttribute('aria-current')})}

  // abas da Loja: cada uma tem o seu endereço (#loja-baus...), usado pelas subabas do menu
  var LOJA_ABAS={'loja-rubini-coins':'rc','loja-dinheiro':'pix','loja-baus':'baus','loja-premios':'premios','loja-boosts':'leveling'};
  var ljBotoes=[].slice.call(document.querySelectorAll('.lj-abas [data-aba]'));
  function lojaEndereco(){var b=ljBotoes.filter(function(x){return x.classList.contains('on')})[0];return Object.keys(LOJA_ABAS).filter(function(k){return b&&LOJA_ABAS[k]===b.dataset.aba})[0]||''}
  ljBotoes.forEach(function(b){b.addEventListener('click',function(){
    ljBotoes.forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false');$('lj-aba-'+x.dataset.aba).hidden=!on});
    // clicou na aba de dentro da Loja: o endereço e a subaba do menu acompanham
    if(/^#loja(-|$)/.test(location.hash)){var e=lojaEndereco();if(location.hash!=='#'+e)history.replaceState(null,'',location.pathname+location.search+'#'+e);marcarSubaba(e)}
  })});

  // "Minha conta" funciona como uma página separada
  function rota(){
    // o jogo mudou de nome em 24/12: o link antigo continua abrindo
    if(location.hash==='#hordas')history.replaceState(null,'',location.pathname+location.search+'#tibia-survivors');
    var h=/^#[a-z][a-z0-9-]*$/.test(location.hash)?location.hash:'';
    var lj=LOJA_ABAS[h.slice(1)];if(lj){h='#loja';ljBotoes.forEach(function(b){if(b.dataset.aba===lj&&!b.classList.contains('on'))b.click()})}
    var on=h==='#minha-conta',ad=h==='#admin-resgates';
    var pg=h?document.querySelector('main>section.pagina'+h):null,alvo=null;
    // um pedaço de dentro de uma página (ex.: #dv-abrir no Divulgue e Ganhe) abre a página dele
    if(h&&!pg&&!on&&!ad){alvo=document.querySelector(h);pg=alvo&&alvo.closest?alvo.closest('main>section.pagina'):null;if(!pg)alvo=null}
    document.querySelectorAll('main>section.pagina.ativa').forEach(function(x){x.classList.remove('ativa')});if(pg)pg.classList.add('ativa');
    document.body.classList.toggle('pagina-extra',!!pg);document.body.classList.toggle('pagina-conta',on);document.body.classList.toggle('pagina-admin',ad);
    // marca no menu da esquerda a aba aberta (as páginas do Como correr hunt? ficam dentro de Guias)
    var aba=pg?pg.id:'';if(/^pv[pe]/.test(aba)||aba==='guia-wheel')aba='guias';if(aba==='fast-hands'||aba==='tibia-survivors')aba='games';if(aba==='ag-twitch'||aba==='ag-kick'||aba==='extensao'||aba==='divulgacao')aba='recompensas';
    document.querySelectorAll('.lat-nav [data-sec]').forEach(function(i){i.classList.toggle('ativo',i.getAttribute('data-sec')===aba)});
    // subabas: abre só as da aba atual (as das outras somem) e marca a subaba em que a pessoa está
    var sub=alvo?alvo.id:pg?pg.id:'';if(/^pvp-/.test(sub))sub='pvp-presets';if(sub==='loja')sub=lojaEndereco();
    abrirSubabas(aba);
    marcarSubaba(sub);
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
  // "Entrar com a Kick" (24/12): no menu da esquerda e no painel de cima (texto curto, data-kick="curto"). Aparece deslogado e, logado, até a pessoa ligar a Kick:
  // no menu entre Minha conta e Sair; no painel entre o calendário e os saldos (#br-kick; no celular vai pra faixa da Loja, posAtalhos).
  // Sem login, a janela #kick-antes explica que a Twitch vem primeiro, abre a Twitch e, na volta, segue sozinho pra Kick (kickDoPerfil, em 04-farm-pela-twitch).
  var kickBts=[].slice.call(document.querySelectorAll('[data-kick]')),kaJan=$('kick-antes'),kaTempo=null;
  function kickBotao(mostrar){dentro.querySelector('[data-kick]').hidden=!mostrar;brKick.hidden=!mostrar;kickTexto('Entrar com a Kick',false);cfFim()}
  // Página inicial > Pronto pra começar?: cada botão vira "Abrir a live" quando a pessoa já entrou com a Twitch / já ligou a Kick
  function cfFim(){
    var tw=!!usuario,ki=tw&&!!(kickPerfil&&kickPerfil.login);
    $('cf-tw-entrar').hidden=tw;$('cf-tw-live').hidden=!tw;$('cf-kick-entrar').hidden=ki;$('cf-kick-live').hidden=!ki;
  }
  function kickTexto(t,parado){kickBts.forEach(function(b){b.disabled=parado;b.querySelector('span').textContent=b.getAttribute('data-kick')==='curto'?t.replace(/ (com )?a Kick/,''):t})}
  function kickLigar(){
    kickTexto('Abrindo a Kick…',true);
    ligarKick().catch(function(){kickTexto('Tente de novo',false);setTimeout(function(){kickTexto('Entrar com a Kick',false)},4000)});
  }
  function kaIr(){kaJan.close();try{sessionStorage.setItem('bnh-kick-depois',String(Date.now()))}catch(x){}login()}
  kickBts.forEach(function(b){b.addEventListener('click',function(){
    if(usuario){kickLigar();return}
    var s=8;$('kick-antes-seg').textContent=s;kaJan.showModal();
    clearInterval(kaTempo);kaTempo=setInterval(function(){s--;$('kick-antes-seg').textContent=s;if(s<=0)kaIr()},1000);
  })});
  $('kick-antes-ir').addEventListener('click',kaIr);
  kaJan.addEventListener('close',function(){clearInterval(kaTempo)});
  // voltou da Kick pelo botão Voltar do navegador: o botão não pode ficar preso em "Abrindo a Kick…"
  window.addEventListener('pageshow',function(e){if(e.persisted)kickTexto('Entrar com a Kick',false)});

  function sair(){sb.auth.signOut().finally(function(){mostrarDeslogado();if(location.hash==='#minha-conta'||location.hash==='#admin-resgates')location.hash='#inicio'})}
  $('sair').addEventListener('click',sair);$('br-sair').addEventListener('click',sair);

  function mostrarDeslogado(){
    kickBotao(false);
    dentro.hidden=true;fora.hidden=false;setTimeout(desenharLoja);barra.querySelector('.br-dentro').hidden=true;barra.querySelector('.br-fora').hidden=false;mcDentro.hidden=true;mcFora.hidden=false;$('lv-fora').hidden=false;$('lv-dentro').hidden=true;$('br-lv').hidden=true;meusBoosts={};meuInventario={};desenharInventario();setTimeout(desenharBoosts);usuario=null;cfFim();ultimaContagem=null;setTimeout(desenharStatus);$('mc-tempo').hidden=true;setTimeout(desenharExt);$('mc-foto-msg').textContent='';admin=false;$('lat-admin').hidden=true;minhaExp=0;minhaHunt=1;desenharLevel();desenharHunts();outfitSair();$('ad-aviso').textContent='Entre com a conta da Twitch do BNH pra ver os pedidos.';$('ad-aviso').hidden=false;$('ad-painel').hidden=true;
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
  }

  var NOMES={points:'Points',rubini_coins:'Rubini Coins',gold_coins:'Cash'};
  function comMoeda(elem,texto,moeda){elem.textContent='';var c=document.createElement('span');c.className=CLASSE_MOEDA[moeda]||'rc';c.setAttribute('aria-hidden','true');elem.appendChild(c);elem.appendChild(document.createTextNode(' '+texto))}
  /* Extrato em 4 abas (24/12, nesta ordem): Ganhos ('ganhos', só as lives: Twitch e Kick), Baús (tabela bau_aberturas),
     Jogos ('games', ganhos nos jogos) e Outros (o que entra e não é live, jogo nem baú: presente do dia, vendas no Mercado, enviado pelo BNH, resgates de Rubini Coins).
     Jogo novo: pôr o começo do motivo dele em EXT_JOGOS ('Endless Respawn' = nome antigo do Tibia Survivors, é assim que o banco grava; linhaExtrato mostra o nome novo). */
  var POR_PAGINA=10,extratoPag=0,extratoTotal=0,extratoNovo=true,extratoAba='ganhos';
  var EXT_VAZIO={ganhos:'Nada por aqui ainda. O que você ganhar assistindo a live na Twitch e na Kick aparece nesta lista.',games:'Nada por aqui ainda. Tudo que você ganhar nos jogos aparece nesta lista.',baus:'Você ainda não abriu nenhum baú. Cada baú aberto aparece aqui com o que veio dentro.',outros:'Nada por aqui ainda. Presentes do dia, vendas no Mercado, prêmios enviados pelo BNH e seus resgates de Rubini Coins aparecem nesta lista.'};
  var EXT_LIVES=['Live de ','Live na Kick de ','Assistiu a live de '],EXT_JOGOS=['Fast Hands','Endless Respawn','Tibia Survivors'];
  // escolhe as linhas de cada aba (usado também no Extrato do painel ADMIN)
  function extFiltro(q,aba){
    function como(l,nao){return l.map(function(t){return 'motivo.'+(nao?'not.':'')+'like."'+t+'*"'}).join(',')}
    if(aba==='ganhos')return q.gte('quantidade',0).or(como(EXT_LIVES));
    if(aba==='games')return q.gte('quantidade',0).or(como(EXT_JOGOS));
    // a aba Gastos saiu a pedido em 24/12: o que foi gasto continua gravado no banco, mas só aparece na aba Tudo do painel ADMIN
    if(aba==='outros')return q.or('and(quantidade.gte.0,motivo.neq."Compra na loja",'+como(EXT_LIVES.concat(EXT_JOGOS,['Devolução','Abriu ']),true)+'),motivo.like."Resgate para *"');
    return q;
  }
  // o banco escreve "Live de 24/12" na live da Twitch; na tela aparece "Live na Twitch de 24/12"
  function extTitulo(t){t=String(t||'').replace(/^Endless Respawn/,'Tibia Survivors');return String(t==null?'':t).replace(/^(?:Live de|Assistiu a live de) /,'Live na Twitch de ').replace(/\[([a-z0-9-]+)\]/g,function(m,i){return mkNome(i)})}
  function extVazio(){var ul=$('mc-extrato');ul.textContent='';var li=document.createElement('li');li.className='vazio';li.textContent=EXT_VAZIO[extratoAba];ul.appendChild(li);$('mc-extrato-pags').hidden=true}
  /* Trocar de aba ou de página não encolhe a caixa (24/12): ela guarda a altura que já tem e a lista antiga fica apagadinha até a nova chegar.
     Só volta ao tamanho normal ao fechar o Extrato na seta (ou se a largura da tela mudar). */
  var extCorpo=$('mc-ext-cx').querySelector('.mc-caixa-corpo'),extLargura=window.innerWidth;
  function extSegurar(){
    if($('mc-ext-cx').open&&extCorpo.offsetHeight)extCorpo.style.minHeight=extCorpo.offsetHeight+'px';
    $('mc-extrato').classList.add('carregando');
  }
  function extSoltar(){extCorpo.style.minHeight=''}
  $('mc-ext-cx').addEventListener('toggle',function(){if(!this.open)extSoltar()});
  window.addEventListener('resize',function(){if(window.innerWidth!==extLargura){extLargura=window.innerWidth;extSoltar()}});
  function carregarExtrato(pag){
    if(!usuario)return;pag=Math.max(0,pag||0);
    var de=pag*POR_PAGINA,ate=de+POR_PAGINA-1,aba=extratoAba;
    function chegou(r,desenhar){
      if(aba!==extratoAba)return;
      $('mc-extrato').classList.remove('carregando');
      if(!r.data){extVazio();return}
      if(!r.data.length&&pag>0){carregarExtrato(pag-1);return}
      extratoPag=pag;extratoTotal=r.count||r.data.length;
      if(!r.data.length){extVazio();return}
      desenhar(r.data);
    }
    if(aba==='baus'){
      sb.from('bau_aberturas').select('id,bau_id,tipo,quantidade,outfit,addon,repetido,aberto_em',{count:'exact'}).eq('perfil_id',usuario.id).order('aberto_em',{ascending:false}).order('id',{ascending:false}).range(de,ate).then(function(r){chegou(r,extratoBaus)});
      return;
    }
    if(aba==='games'){extJogos(usuario.id,pag,POR_PAGINA,function(r){chegou(r,extrato)});return}
    function pedir(cols){
      var q=sb.from('extrato').select(cols,{count:'exact'}).eq('perfil_id',usuario.id);
      q=extFiltro(q,aba);
      return q.order('criado_em',{ascending:false}).order('id',{ascending:false}).range(de,ate);
    }
    pedir(extratoNovo?'id,moeda,quantidade,cash,exp,motivo,criado_em':'id,moeda,quantidade,motivo,criado_em').then(function(r){
      if(r.error&&extratoNovo){extratoNovo=false;carregarExtrato(pag);return}
      chegou(r,extrato);
    });
  }
  /* Aba Games (24/12): uma linha por jogo por dia (dia de Brasília), somando todas as partidas. O banco continua com uma linha por partida;
     a soma é feita aqui, então vale também para as partidas antigas. Lê de 1000 em 1000 (limite do banco) e guarda para trocar de página sem pedir de novo.
     Usado também no Extrato do painel ADMIN. cb recebe {data,count,error}, igual às outras abas. */
  var extJogosGuarda=null,extDia=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric'});
  function extJogosSomar(linhas){
    var dias={},lista=[];
    linhas.forEach(function(m){
      var jogo=EXT_JOGOS.filter(function(j){return String(m.motivo||'').indexOf(j)===0})[0];if(!jogo)return;
      jogo=extTitulo(jogo);
      var dia=extDia.format(new Date(m.criado_em)),k=jogo+dia,g=dias[k],q=Number(m.quantidade)||0;
      if(!g){g=dias[k]={motivo:jogo+' de '+dia.slice(0,5),criado_em:m.criado_em,moeda:'points',quantidade:0,cash:0};lista.push(g)}
      if(m.moeda==='gold_coins')g.cash+=q;else if(m.moeda==='points')g.quantidade+=q;
    });
    return lista;
  }
  function extJogos(perfil,pag,por,cb){
    function entregar(l){cb({data:l.slice(pag*por,(pag+1)*por),count:l.length})}
    if(pag>0&&extJogosGuarda&&extJogosGuarda.perfil===perfil){entregar(extJogosGuarda.lista);return}
    var tudo=[];
    (function mais(antes){
      var q=extFiltro(sb.from('extrato').select('id,moeda,quantidade,motivo,criado_em').eq('perfil_id',perfil),'games');
      if(antes!=null)q=q.lt('id',antes);
      q.order('id',{ascending:false}).limit(1000).then(function(r){
        if(r.error){cb({data:null,error:r.error});return}
        tudo=tudo.concat(r.data);
        if(r.data.length===1000){mais(r.data[999].id);return}
        var l=extJogosSomar(tudo);extJogosGuarda={perfil:perfil,lista:l};entregar(l);
      });
    })(null);
  }
  function pedacoMoeda(q,moeda){
    var sp=document.createElement('b');var txt=(q>0?'+':'')+fmt(q)+' '+(NOMES[moeda]||moeda);
    if(CLASSE_MOEDA[moeda])comMoeda(sp,txt,moeda);else sp.textContent=txt;
    sp.className=q<0?'menos':'mais';return sp;
  }
  function dataExtrato(d){return new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
  // símbolo da plataforma à esquerda das lives (24/12): "Live na Twitch de..." e "Live na Kick de..."
  var EXT_PLAT={
    Twitch:'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0 1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
    Kick:'M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z'
  };
  function linhaExtrato(titulo,quando,ul){
    var li=document.createElement('li'),sp=document.createElement('span'),sm=document.createElement('small'),dir=document.createElement('div');
    sp.textContent=extTitulo(titulo);sm.textContent=dataExtrato(quando);sp.appendChild(sm);dir.className='mc-ext-valores';
    var pl=/^Live na (Twitch|Kick) de /.exec(extTitulo(titulo));
    if(pl){li.className='ext-live ext-live-'+pl[1].toLowerCase();li.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+EXT_PLAT[pl[1]]+'"/></svg>'}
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
      // desenho do baú aberto à esquerda (24/12)
      var ico=document.createElement('i');ico.className='ext-bau-ico';ico.setAttribute('aria-hidden','true');ico.style.backgroundImage='var(--bau-'+a.bau_id+')';
      dir.parentNode.classList.add('ext-bau');dir.parentNode.insertBefore(ico,dir.parentNode.firstChild);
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
    extSegurar();if(usuario)carregarExtrato(0);else{$('mc-extrato').classList.remove('carregando');extVazio()}
  })});
  $('mc-ext-ant').addEventListener('click',function(){extSegurar();carregarExtrato(extratoPag-1)});
  $('mc-ext-prox').addEventListener('click',function(){extSegurar();carregarExtrato(extratoPag+1)});

  var usuario=null,admin=false,saldoRubini=0,saldoPoints=0,saldoGold=0;

