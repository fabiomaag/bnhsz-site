  /* ===== 14/12 Games > Fast Hands (#fast-hands, supabase/fast-hands.sql) =====
     Grade 4x4 com 3 quadrados roxos. Clicou num roxo: +1 ponto e ele pula pra outro lugar.
     Clicou num escuro ou a barra de tempo acabou: fim. A barra começa com 5 s, ganha 0,5 s por acerto
     e esvazia (1 + pontos/1000)x mais rápido (no máximo 3,5x).
     Logado: a partida começa no banco (fh_iniciar devolve a "semente" que sorteia os quadrados) e no fim
     o site manda os cliques (fh_terminar). O BANCO refaz a partida com as MESMAS regras daqui e conta os pontos:
     se mudar alguma regra aqui, mude também em fh_contar no SQL. Sem login: joga sem prêmio. */
  var FH_EMAX=5000000,FH_BONUS=500000,FH_LIMITE=1000000;
  var FH_PONTOS=[20,60,100,200,400,600,1000,1500,2000,3000],FH_JOGOS=[1,5,10,25,50,75,100,150,200,500];
  var fh={estado:'parado',jogo:null,partida:null,meu:null,top:null,ult:null,pedindo:false,raf:0};
  function fhVelocidade(p){return Math.min(3500,1000+p)}
  function fhSorteia(j,c){j.s=(j.s*48271)%2147483647;var l=[];for(var g=0;g<16;g++)if(j.at.indexOf(g)<0&&g!==c)l.push(g);return l[j.s%l.length]}
  function fhNovoJogo(sem){var j={s:sem,at:[],e:FH_EMAX,pts:0,t:[],c:[],t0:0,ult:0};for(var k=0;k<3;k++)j.at.push(fhSorteia(j,-1));return j}
  function fhEnergia(j,agora){if(!j.t.length)return j.e;return j.e-(agora-j.ult)*fhVelocidade(j.pts)}

  // monta os 16 quadrados uma vez
  (function(){var tab=$('fh-tab');if(!tab)return;
    for(var i=0;i<16;i++){var b=document.createElement('button');b.type='button';b.className='fh-q';b.setAttribute('data-fh',i);b.setAttribute('aria-label','Quadrado '+(i+1));tab.appendChild(b)}
    tab.addEventListener('pointerdown',function(ev){var b=ev.target.closest&&ev.target.closest('.fh-q');if(!b)return;ev.preventDefault();fhClique(+b.getAttribute('data-fh'),b)});
    tab.addEventListener('contextmenu',function(ev){ev.preventDefault()});
    // emblemas da lateral
    function lista(el,ids,alvos,txt){if(!el)return;el.innerHTML=alvos.map(function(a,i){return '<span class="fh-emb" title="'+txt(a)+'">'+embImg('fh-'+ids+'-'+(i+1))+'<small>'+fmt(a)+'</small></span>'}).join('')}
    lista($('fh-embs-pontos'),'pontos',FH_PONTOS,function(a){return 'Fazer '+fmt(a)+' pontos numa partida'});
    lista($('fh-embs-jogos'),'jogos',FH_JOGOS,function(a){return 'Jogar '+fmt(a)+(a===1?' partida':' partidas')});
    fhTela();fhCarregarPlacar();
  })();

  function fhDesenharTab(){var j=fh.jogo;[].forEach.call(document.querySelectorAll('#fh-tab .fh-q'),function(b,i){b.classList.toggle('on',!!j&&j.at.indexOf(i)>=0)})}
  function fhAtualizaNum(){$('fh-pts').textContent=fmt(fh.jogo?fh.jogo.pts:0);$('fh-rec').textContent=fmt(fh.meu?fh.meu.recorde:fhRecLocal())}
  function fhRecLocal(){try{return Number(localStorage.getItem('bnh-fh-rec'))||0}catch(e){return 0}}

  function fhClique(i,b){
    var j=fh.jogo;if(fh.estado!=='pronto'&&fh.estado!=='jogando')return;
    var agora=Math.round(performance.now());
    if(fh.estado==='pronto'){
      if(j.at.indexOf(i)<0)return; // começa só clicando num roxo
      fh.estado='jogando';j.t0=agora;$('fh-tela').hidden=true;fhLoop();
    }
    var t=agora-j.t0;
    if(j.t.length){
      var dt=t-j.ult;if(dt<25)return;
      j.e-=dt*fhVelocidade(j.pts);
      if(j.e<=0){fhFim('tempo');return}
    }
    j.t.push(t);j.c.push(i);j.ult=t;
    if(j.at.indexOf(i)<0){b.classList.add('erro');fhFim('erro');return}
    j.pts++;j.e=Math.min(FH_EMAX,j.e+FH_BONUS);
    var novo=fhSorteia(j,i);j.at.splice(j.at.indexOf(i),1);j.at.push(novo);
    b.classList.remove('pegou');void b.offsetWidth;b.classList.add('pegou');
    fhDesenharTab();fhAtualizaNum();
  }
  function fhLoop(){
    cancelAnimationFrame(fh.raf);
    (function passo(){
      var j=fh.jogo;if(fh.estado!=='jogando'||!j)return;
      var e=fhEnergia(j,Math.round(performance.now())-j.t0);
      $('fh-energia').style.transform='scaleX('+Math.max(0,e/FH_EMAX)+')';
      $('fh-energia').classList.toggle('baixa',e<FH_EMAX*.3);
      if(e<=0){fhFim('tempo');return}
      fh.raf=requestAnimationFrame(passo);
    })();
  }
  function fhFim(motivo){
    var j=fh.jogo;fh.estado='fim';cancelAnimationFrame(fh.raf);
    $('fh-tab').classList.add('acabou');
    fh.ult={pts:j.pts,motivo:motivo,cash:null,emblemas:[],erro:''};
    if(!fh.partida){var r=fhRecLocal();if(j.pts>r)try{localStorage.setItem('bnh-fh-rec',j.pts)}catch(e){}fhAtualizaNum();setTimeout(fhTela,450);return}
    var id=fh.partida;fh.partida=null;fh.ult.enviando=true;setTimeout(fhTela,450);
    sb.rpc('fh_terminar',{p_id:id,p_tempos:j.t,p_casas:j.c}).then(function(r){
      var d=r.data||{};fh.ult.enviando=false;
      if(r.error||!d.ok){fh.ult.erro=(d&&d.erro)||'Não deu pra registrar a partida agora.'}
      else{
        fh.ult.pts=d.pontos;fh.ult.cash=d.cash;fh.ult.emblemas=d.emblemas||[];
        fh.meu=fh.meu||{};fh.meu.recorde=d.recorde;fh.meu.cash_hoje=d.cash_hoje;fh.meu.limite=d.limite;
        if(d.pontos>0)fh.meu.partidas=(fh.meu.partidas||0)+1;
        if(d.gold_coins!=null)mostrarGold(d.gold_coins);
        if(d.cash>0)carregarExtrato(0);
        if(d.pontos>=((fh.top&&fh.top.length>=10)?fh.top[9].pontos:1))fhCarregarPlacar();
      }
      fhAtualizaNum();if(fh.estado==='fim')fhTela();
    },function(){fh.ult.enviando=false;fh.ult.erro='Não deu pra registrar a partida agora.';if(fh.estado==='fim')fhTela()});
  }

  // apertou Jogar: logado pede a partida ao banco; sem login sorteia aqui
  function fhJogar(){
    if(fh.pedindo)return;
    function comecar(sem){fh.jogo=fhNovoJogo(sem);fh.estado='pronto';$('fh-tab').classList.remove('acabou');[].forEach.call(document.querySelectorAll('#fh-tab .fh-q'),function(b){b.classList.remove('erro','pegou')});
      $('fh-energia').style.transform='scaleX(1)';$('fh-energia').classList.remove('baixa');fhDesenharTab();fhAtualizaNum();fhTela()}
    if(!usuario){fh.partida=null;comecar(1+Math.floor(Math.random()*2147483645));return}
    fh.pedindo=true;fhTela();
    sb.rpc('fh_iniciar').then(function(r){
      fh.pedindo=false;var d=r.data||{};
      if(r.error||!d.ok){
        var msg=(d&&d.erro)||'';
        if(/2 segundinhos/.test(msg)){fh.pedindo=true;setTimeout(function(){fh.pedindo=false;fhJogar()},2100);return}
        fh.aviso=msg||'O jogo ainda não está ligado no site. Dá pra treinar, mas sem prêmio por enquanto.';fh.partida=null;comecar(1+Math.floor(Math.random()*2147483645));return}
      fh.aviso='';fh.partida=d.id;comecar(d.semente);
    },function(){fh.pedindo=false;fh.aviso='Sem conexão: jogando sem prêmio.';fh.partida=null;comecar(1+Math.floor(Math.random()*2147483645))});
  }

  // tela por cima da grade (começo, "clique num roxo", fim) + linha da conta embaixo
  function fhTela(){
    var tela=$('fh-tela'),inn=$('fh-tela-in');if(!tela)return;var h='';
    if(fh.estado==='jogando'){tela.hidden=true;return}
    tela.hidden=false;tela.classList.toggle('fh-dica',fh.estado==='pronto');
    if(fh.pedindo&&fh.estado!=='pronto'){h='<p class="fh-t-sub">Preparando a partida...</p>'}
    else if(fh.estado==='pronto'){h='<p class="fh-t-dica">Clique num quadrado <b>roxo</b> para começar</p>'}
    else if(fh.estado==='fim'&&fh.ult){
      var u=fh.ult;
      h='<p class="fh-t-motivo">'+(u.motivo==='erro'?'Errou o quadrado!':'O tempo acabou!')+'</p><p class="fh-t-pts"><b>'+fmt(u.pts)+'</b>'+(u.pts===1?'ponto':'pontos')+'</p>';
      if(u.enviando)h+='<p class="fh-t-sub">Registrando a partida...</p>';
      else if(u.erro)h+='<p class="fh-t-sub fh-t-erro">'+ppEsc(u.erro)+'</p>';
      else if(u.cash!=null)h+=u.cash>0?'<p class="fh-t-cash"><span class="rc gc" aria-hidden="true"></span>+'+fmt(u.cash)+' Cash</p>':(u.pts>0?'<p class="fh-t-sub">Você já pegou o limite de '+fmt(FH_LIMITE)+' Cash de hoje.</p>':'');
      if(u.emblemas&&u.emblemas.length)h+='<div class="fh-t-embs"><small>'+(u.emblemas.length>1?'Emblemas novos!':'Emblema novo!')+'</small><div>'+u.emblemas.map(function(e){return '<span title="'+ppEsc(e.nome)+'">'+embImg(e.id)+'</span>'}).join('')+'</div></div>';
      h+='<button type="button" class="btn btn-roxo fh-btn" data-fh-jogar>Jogar de novo</button>';
    }else{
      h='<p class="fh-t-tit">Fast Hands</p><p class="fh-t-sub">Treine a velocidade do seu mouse.</p><button type="button" class="btn btn-roxo fh-btn" data-fh-jogar>Jogar</button>';
    }
    inn.innerHTML=h;
    var bt=inn.querySelector('[data-fh-jogar]');if(bt)bt.addEventListener('click',fhJogar);
    fhConta();
  }
  function fhConta(){
    var el=$('fh-conta');if(!el)return;
    if(!usuario){el.innerHTML='Você está jogando sem prêmio. <button type="button" class="fh-link" data-entrar-fh>Entre com a Twitch</button> para ganhar Cash e emblemas.';var b=el.querySelector('[data-entrar-fh]');if(b)b.addEventListener('click',function(){entrar.click()});return}
    if(fh.aviso){el.textContent=fh.aviso;return}
    var m=fh.meu;if(!m){el.textContent='';return}
    el.innerHTML='Cash de hoje: <b>'+fmt(m.cash_hoje||0)+'</b> de '+fmt(m.limite||FH_LIMITE)+' · Partidas jogadas: <b>'+fmt(m.partidas||0)+'</b>';
  }
  function fhCarregarPlacar(){
    sb.rpc('fh_placar').then(function(r){
      var d=r.data;if(r.error||!d){fhTop(null);return}
      fh.top=d.top||[];if(d.meu)fh.meu=d.meu;fhTop(fh.top);fhAtualizaNum();if(fh.estado!=='jogando')fhConta();
    },function(){fhTop(null)});
  }
  function fhTop(l){
    var ol=$('fh-top');if(!ol)return;
    if(!l){ol.innerHTML='<li class="vazio">O placar aparece aqui assim que o jogo estiver ligado.</li>';return}
    if(!l.length){ol.innerHTML='<li class="vazio">Ninguém jogou ainda. Seja o primeiro!</li>';return}
    ol.innerHTML=l.map(function(x){return '<li'+(x.eu?' class="eu"':'')+'><span class="fh-top-pos">'+x.posicao+'</span>'+(x.foto?'<img src="'+ppEsc(x.foto)+'" alt="" loading="lazy">':'<i></i>')+'<span class="fh-top-nome">'+ppEsc(x.nome)+'</span><b>'+fmt(x.pontos)+'</b></li>'}).join('');
  }
  // chamado no login/logout (19-rankings-e-inicio)
  function fhContaMudou(logado){fh.meu=null;fh.aviso='';if(fh.estado==='pronto'){fh.estado='parado';fh.partida=null}fhCarregarPlacar();fhAtualizaNum();if(fh.estado!=='jogando')fhTela()}
