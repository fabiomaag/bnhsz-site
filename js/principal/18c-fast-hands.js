  /* ===== 14/12 Games > Fast Hands (#fast-hands, supabase/fast-hands.sql) =====
     Grade 4x4 com 3 quadrados roxos. Clicou num roxo: +1 ponto e ele pula pra outro lugar.
     Começa com 10 s; a cada 40 pontos +10 s (21/12: no celular a cada 50; ranking e emblemas separados por aparelho). Clicou fora de um roxo (até nas divisórias entre os quadrados) ou o tempo acabou: perdeu.
     Em cada centena de pontos (15/12): CHUVA DE ROXOS (os 16 ficam roxos num ponto entre o 60 e o 99; limpou todos, volta ao normal),
     1 quadrado DOURADO (+2 s e +100 Cash; aparece num ponto entre o 10 e o 54) e 1 BOMBA (quadrado vermelho: clicou perde 2 s e
     100 Cash, não é erro; aparece entre o 10 e o 54 e some sozinha depois de 15 pontos). Tudo sorteado pela semente.
     Ao perder (logado) pode pagar Points pra continuar: 100, 250, 500 (máx. 3 vezes), com confirmação. Continuar dá
     +10 s no tempo que sobrava (se o tempo acabou, volta com 10 s). Enquanto escolhe, o relógio do jogo fica parado.
     Logado: a partida começa no banco (fh_iniciar devolve a "semente" que sorteia os quadrados), cada continuar é
     pago no banco (fh_continuar) e no fim o site manda os cliques (fh_terminar). O BANCO refaz a partida com as
     MESMAS regras daqui (fh_contar): se mudar alguma regra aqui, mude lá também. Sem login: joga sem prêmio. */
  // 15/12: continuar pagando foi DESLIGADO a pedido (perdeu, perdeu). O código fica, só não aparece; o banco também recusa (fh_continuar).
  var FH_CONTINUAR=false;
  var FH_INI=10000,FH_MAIS=10000,FH_LIMITE=1000000,FH_PRECOS=[100,250,500],FH_CASH=5;
  // 21/12: dois rankings, COMPUTADOR ('pc') e CELULAR ('cel'). O aparelho é decidido aqui no começo da partida e o banco guarda.
  // No celular o +10 s vem a cada 50 pontos (no computador, a cada 40).
  var FH_AP=(/Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&window.matchMedia&&matchMedia('(pointer:coarse)').matches))?'cel':'pc';
  var FH_A_CADA={pc:40,cel:50};
  // emblemas (pontos numa partida, sem errar): computador = fh-pontos-1..10, celular = fh-jogos-1..10 (as imagens antigas de partidas)
  var FH_PONTOS=[20,60,100,200,400,600,1000,1500,2000,3000],FH_PONTOS_CEL=[50,100,500,1000,2000,5000,7500,10000,15000,20000];
  var FH_EMB={pc:{tipo:'pontos',alvos:FH_PONTOS},cel:{tipo:'jogos',alvos:FH_PONTOS_CEL}};
  var fh={aba:FH_AP,minha:{},estado:'parado',jogo:null,partida:null,meu:null,top:null,ult:null,pedindo:false,raf:0,espera:0};
  // MOTOR-INICIO: regras puras do jogo (o banco repete tudo em fh_contar; mudou aqui, mude lá)
  function fhH(sem,b,k){var x=((sem%1000003)*7+b*7919+k*104729+1)%2147483647;x=(x*48271)%2147483647;x=(x*48271)%2147483647;return x}
  function fhLimF(j,b){return 100*b+60+fhH(j.s0,b,1)%40}
  function fhLimO(j,b){return 100*b+10+fhH(j.s0,b,2)%45}
  function fhLimB(j,b){var x=100*b+10+fhH(j.s0,b,3)%45;return x===fhLimO(j,b)?x+5:x}
  function fhSorteia(j,c){j.s=(j.s*48271)%2147483647;var l=[];for(var g=0;g<16;g++)if(j.at.indexOf(g)<0&&g!==c&&g!==j.bomba)l.push(g);return l[j.s%l.length]}
  function fhNovoJogo(sem,ac){var j={ac:ac||40,s:sem,s0:sem,at:[],resta:FH_INI,pts:0,sem:null,perdas:0,pagos:0,livre:false,t:[],c:[],base:0,ult:0,ouro:-1,bomba:-1,bombaAte:0,chuva:false,bf:0,bo:0,bb:0,bonus:0,b40:0};for(var k=0;k<3;k++)j.at.push(fhSorteia(j,-1));return j}
  // um clique que já passou pela regra do tempo: 'ponto', 'ouro', 'bomba', 'bomba-tempo' (a bomba zerou o tempo) ou 'erro'
  function fhToque(j,i){
    if(i>=0&&i===j.bomba){j.bomba=-1;j.bonus-=100;j.resta-=2000;return j.resta<=0?'bomba-tempo':'bomba'}
    var k=j.at.indexOf(i);if(k<0)return 'erro';
    var r='ponto',novo=-1;j.pts++;if((j.pts-j.b40)%j.ac===0)j.resta+=FH_MAIS;
    if(i===j.ouro){j.ouro=-1;j.resta+=2000;j.bonus+=100;r='ouro'}
    j.at.splice(k,1);
    if(j.chuva){if(!j.at.length){j.chuva=false;for(var n=0;n<3;n++){novo=fhSorteia(j,i);j.at.push(novo)}}}
    else{novo=fhSorteia(j,i);j.at.push(novo)}
    if(!j.chuva)fhDepois(j,i,novo);
    return r;
  }
  function fhDepois(j,c,novo){
    if(j.pts>=fhLimF(j,j.bf)){j.bf++;j.chuva=true;j.bomba=-1;j.at=[];for(var g=0;g<16;g++)j.at.push(g);return}
    if(j.ouro<0&&j.pts>=fhLimO(j,j.bo)){j.bo++;j.ouro=novo}
    if(j.bomba>=0&&j.pts>=j.bombaAte)j.bomba=-1;
    if(j.bomba<0&&j.pts>=fhLimB(j,j.bb)){j.bb++;j.s=(j.s*48271)%2147483647;var l=[];for(var h=0;h<16;h++)if(j.at.indexOf(h)<0&&h!==c)l.push(h);j.bomba=l[j.s%l.length];j.bombaAte=j.pts+15}
  }
  // MOTOR-FIM
  // base = performance.now() no instante 0 do relógio do jogo (o relógio não anda nas pausas)
  function fhAgora(j){return Math.round(performance.now()-j.base)}
  function fhFalta(j){return fh.estado==='jogando'?j.resta-(fhAgora(j)-j.ult):j.resta}

  // ===== 15/12 Janela separada "sempre por cima" (Document Picture-in-Picture: Chrome e Edge no computador) =====
  // O jogo (.fh-jogo) muda para uma janelinha que fica por cima de tudo; fechar a janela ou apertar o botão de novo traz de volta.
  // Enquanto isso, $() procura também dentro da janelinha (os ids do jogo vão junto).
  (function(){var velho=$;$=function(id){return velho(id)||(fh.pip&&fh.pip.document.getElementById(id))}})();
  function fhPipPode(){return 'documentPictureInPicture' in window}
  function fhPip(){
    if(fh.pip){fh.pip.close();return}
    if(!fhPipPode())return;
    var jogo=document.querySelector('.fh-jogo');if(!jogo)return;
    window.documentPictureInPicture.requestWindow({width:440,height:640}).then(function(w){
      fh.pip=w;
      [].forEach.call(document.querySelectorAll('style,link[rel=stylesheet]'),function(st){w.document.head.appendChild(st.cloneNode(true))});
      w.document.title='Fast Hands';
      w.document.body.className='fh-pip-corpo';
      var lugar=document.createElement('div');lugar.className='fh-pip-lugar';lugar.id='fh-pip-lugar';
      lugar.innerHTML='<p>O Fast Hands está numa janela separada, por cima das outras.</p><button type="button" class="btn btn-roxo" id="fh-pip-voltar">Trazer o jogo de volta</button>';
      jogo.parentNode.insertBefore(lugar,jogo);
      w.document.body.appendChild(jogo);
      $('fh-pip-btn').classList.add('on');$('fh-pip-btn').title='Voltar o jogo para o site';
      lugar.querySelector('button').addEventListener('click',function(){if(fh.pip)fh.pip.close()});
      if(fh.estado==='jogando')fhLoop();
      w.addEventListener('pagehide',function(){
        var l=document.getElementById('fh-pip-lugar');
        if(l){l.parentNode.insertBefore(jogo,l);l.remove()}
        fh.pip=null;
        var b=document.getElementById('fh-pip-btn');if(b){b.classList.remove('on');b.title='Abrir o jogo numa janela separada, sempre por cima'}
        if(fh.estado==='jogando')fhLoop();
      });
    }).catch(function(){});
  }

  // monta os 16 quadrados uma vez
  (function(){var tab=$('fh-tab');if(!tab)return;
    for(var i=0;i<16;i++){var b=document.createElement('button');b.type='button';b.className='fh-q';b.setAttribute('data-fh',i);b.setAttribute('aria-label','Quadrado '+(i+1));tab.appendChild(b)}
    // clique na divisória ou na borda da grade = casa -1 (conta como erro, igual quadrado escuro)
    tab.addEventListener('pointerdown',function(ev){var b=ev.target.closest&&ev.target.closest('.fh-q');ev.preventDefault();fhClique(b?+b.getAttribute('data-fh'):-1,b)});
    tab.addEventListener('contextmenu',function(ev){ev.preventDefault()});
    // emblemas da lateral
    function lista(el,ids,alvos,txt){if(!el)return;el.innerHTML=alvos.map(function(a,i){return '<span class="fh-emb" title="'+txt(a)+'">'+embImg('fh-'+ids+'-'+(i+1))+'<small>'+fmt(a)+'</small></span>'}).join('')}
    lista($('fh-embs-pontos'),'pontos',FH_PONTOS,function(a){return 'Fazer '+fmt(a)+' pontos numa partida no computador, sem errar'});
    lista($('fh-embs-jogos'),'jogos',FH_PONTOS_CEL,function(a){return 'Fazer '+fmt(a)+' pontos numa partida no celular, sem errar'});
    var ac=$('fh-regra-ac');if(ac)ac.textContent=FH_A_CADA[FH_AP]+' pontos';var px=$('fh-prox');if(px)px.textContent='+10s em '+FH_A_CADA[FH_AP]+' pontos';
    // abas do ranking: Computador | Celular (começa na do aparelho da pessoa)
    [].forEach.call(document.querySelectorAll('[data-fhrk]'),function(b){b.addEventListener('click',function(){if(fh.aba===b.getAttribute('data-fhrk'))return;fh.aba=b.getAttribute('data-fhrk');fhAbas();fhTop(undefined);fhCarregarPlacar(true)})});
    fhAbas();
    var pb=$('fh-pip-btn');if(pb){if(fhPipPode())pb.addEventListener('click',fhPip);else pb.hidden=true}
    fhTela();fhCarregarPlacar();
  })();

  function fhAbas(){[].forEach.call(document.querySelectorAll('[data-fhrk]'),function(b){var on=b.getAttribute('data-fhrk')===fh.aba;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')})}
  function fhDesenharTab(){var j=fh.jogo;$('fh-tab').classList.toggle('chuva',!!j&&j.chuva);[].forEach.call($('fh-tab').querySelectorAll('.fh-q'),function(b,i){b.classList.toggle('on',!!j&&j.at.indexOf(i)>=0);b.classList.toggle('ouro',!!j&&j.ouro===i);b.classList.toggle('bomba',!!j&&j.bomba===i)})}
  function fhAtualizaNum(){$('fh-pts').textContent=fmt(fh.jogo?fh.jogo.pts:0);$('fh-rec').textContent=fmt(fh.meu?fh.meu.recorde:fhRecLocal())}
  function fhRecLocal(){try{return Number(localStorage.getItem('bnh-fh-rec-'+FH_AP))||0}catch(e){return 0}}

  function fhClique(i,b){
    var j=fh.jogo;if(fh.estado!=='pronto'&&fh.estado!=='jogando')return;
    if(fh.estado==='pronto'){
      if(j.at.indexOf(i)<0)return; // começa só clicando num roxo
      fh.estado='jogando';j.base=performance.now();j.ult=0;$('fh-tela').hidden=true;
      j.t.push(0);j.c.push(i);fhResultado(j,fhToque(j,i),b);fhLoop();return;
    }
    var t=fhAgora(j),dt=t-j.ult;
    if(dt<0||(dt<25&&!j.livre))return;
    if(dt>=j.resta){fhPerdeu('tempo');return}
    j.resta-=dt;j.ult=t;j.livre=false;j.t.push(t);j.c.push(i);
    fhResultado(j,fhToque(j,i),b);
  }
  // mostra o que o clique fez (o motor já mudou o jogo)
  function fhResultado(j,r,b){
    var chuvaAntes=$('fh-tab').classList.contains('chuva');
    if(r==='erro'){if(b)b.classList.add('erro');else $('fh-tab').classList.add('erro-borda');fhPerdeu('erro');return}
    if(r==='bomba'||r==='bomba-tempo'){if(b){b.classList.remove('explodiu');void b.offsetWidth;b.classList.add('explodiu')}fhMais('-2s · -100 Cash','ruim');fhDesenharTab();if(r==='bomba-tempo')fhPerdeu('bomba');return}
    if(b){b.classList.remove('pegou','pegou-ouro');void b.offsetWidth;b.classList.add(r==='ouro'?'pegou-ouro':'pegou')}
    if(r==='ouro')fhMais('+2s · +100 Cash','ouro');else if((j.pts-j.b40)%j.ac===0)fhMais('+10s');
    if(j.chuva&&!chuvaAntes)fhMais('Chuva de roxos!','chuva');
    fhDesenharTab();fhAtualizaNum();
  }
  function fhMais(txt,tipo){var el=$('fh-mais');if(!el)return;el.textContent=txt;el.className='fh-mais'+(tipo?' fh-mais-'+tipo:'');void el.offsetWidth;el.classList.add('on')}
  function fhRelogio(){
    var j=fh.jogo,f=j?Math.max(0,fhFalta(j)):FH_INI;
    $('fh-seg').textContent=(f/1000).toFixed(1).replace('.',',')+'s';
    $('fh-energia').style.transform='scaleX('+Math.min(1,f/FH_INI)+')';
    $('fh-energia').classList.toggle('baixa',f<3000);$('fh-seg').classList.toggle('baixa',f<3000);
    var ac=j?j.ac:FH_A_CADA[FH_AP],faltam=ac-((j?j.pts-j.b40:0)%ac);$('fh-prox').textContent='+10s em '+faltam+(faltam===1?' ponto':' pontos');
  }
  function fhLoop(){
    // cada chamada começa uma volta nova; a anterior (talvez na outra janela) para sozinha
    if(fh.rafWin)try{fh.rafWin.cancelAnimationFrame(fh.raf)}catch(e){}
    var volta=fh.volta=(fh.volta||0)+1;
    (function passo(){
      var j=fh.jogo;if(volta!==fh.volta||fh.estado!=='jogando'||!j)return;
      fhRelogio();
      if(fhAgora(j)-j.ult>=j.resta){fhPerdeu('tempo');return}
      fh.rafWin=fh.pip||window;fh.raf=fh.rafWin.requestAnimationFrame(passo);
    })();
  }
  // perdeu: logado e com "continuar" sobrando, pergunta; senão acaba
  function fhPerdeu(motivo){
    var j=fh.jogo;(fh.pip||window).cancelAnimationFrame(fh.raf);
    if(motivo==='tempo')j.ult=j.ult+j.resta;
    if(motivo!=='erro')j.resta=0; // tempo acabou ou a bomba zerou o tempo
    j.perdas++;if(j.sem==null)j.sem=j.pts;
    fhRelogio();
    if(FH_CONTINUAR&&fh.partida&&j.perdas<=FH_PRECOS.length){
      fh.estado='pausa';fh.pausa={motivo:motivo,preco:FH_PRECOS[j.perdas-1],erro:'',pagando:false,seg:20};
      $('fh-tab').classList.add('acabou');fhTela();
      clearInterval(fh.espera);fh.espera=setInterval(function(){if(fh.estado!=='pausa'||fh.pausa.pagando||fh.pausa.confirmar)return;fh.pausa.seg--;if(fh.pausa.seg<=0){fhFim(motivo)}else{var e=$('fh-p-seg');if(e)e.textContent=fh.pausa.seg}},1000);
      return;
    }
    fhFim(motivo);
  }
  function fhContinuar(){
    var p=fh.pausa,j=fh.jogo;if(!p||p.pagando||fh.estado!=='pausa')return;
    p.pagando=true;p.erro='';fhTela();
    sb.rpc('fh_continuar',{p_id:fh.partida}).then(function(r){
      var d=r.data||{};p.pagando=false;if(fh.estado!=='pausa')return;
      if(r.error||!d.ok){p.erro=(d&&d.erro)||'Não deu pra continuar agora.';fhTela();return}
      if(d.points!=null)atualizarSaldos(d.points,null,null);carregarExtrato(0);
      clearInterval(fh.espera);j.pagos=d.continuacoes;
      j.resta+=FH_MAIS;j.b40=j.pts; // +10 s de novo só depois de mais 40 pontos
      j.livre=true;j.base=performance.now()-j.ult;
      [].forEach.call($('fh-tab').querySelectorAll('.fh-q'),function(b){b.classList.remove('erro')});$('fh-tab').classList.remove('acabou','erro-borda');
      fh.estado='jogando';fh.pausa=null;$('fh-tela').hidden=true;fhLoop();
    },function(){p.pagando=false;p.erro='Sem conexão. Tente de novo.';fhTela()});
  }
  function fhFim(motivo){
    var j=fh.jogo;fh.estado='fim';(fh.pip||window).cancelAnimationFrame(fh.raf);clearInterval(fh.espera);fh.pausa=null;
    $('fh-tab').classList.add('acabou');
    fh.ult={pts:j.pts,motivo:motivo,cash:null,emblemas:[],erro:''};
    if(!fh.partida){var r=fhRecLocal();if(j.pts>r)try{localStorage.setItem('bnh-fh-rec-'+FH_AP,j.pts)}catch(e){}fhAtualizaNum();setTimeout(fhTela,450);return}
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
        if(fh.aba!==FH_AP){fh.aba=FH_AP;fhAbas()}fhCarregarPlacar(true); // o ranking mostra partidas e emblemas: atualiza depois de toda partida
      }
      fhAtualizaNum();if(fh.estado==='fim')fhTela();
    },function(){fh.ult.enviando=false;fh.ult.erro='Não deu pra registrar a partida agora.';if(fh.estado==='fim')fhTela()});
  }
  // saiu da página no meio da escolha: encerra e registra
  window.addEventListener('hashchange',function(){if(!fh.pip&&fh.estado==='pausa'&&location.hash!=='#fast-hands')fhFim(fh.pausa.motivo);if(location.hash==='#fast-hands'&&fh.placarVelho)fhCarregarPlacar()});

  // apertou Jogar: logado pede a partida ao banco; sem login sorteia aqui
  function fhJogar(){
    if(fh.pedindo)return;
    function comecar(sem,ac){fh.jogo=fhNovoJogo(sem,ac||FH_A_CADA[FH_AP]);fh.estado='pronto';$('fh-tab').classList.remove('acabou','erro-borda');[].forEach.call($('fh-tab').querySelectorAll('.fh-q'),function(b){b.classList.remove('erro','pegou','pegou-ouro','explodiu')});
      fhDesenharTab();fhRelogio();fhAtualizaNum();fhTela()}
    if(!usuario){fh.partida=null;comecar(1+Math.floor(Math.random()*2147483645));return}
    fh.pedindo=true;fhTela();
    sb.rpc('fh_iniciar',{p_aparelho:FH_AP}).then(function(r){
      fh.pedindo=false;var d=r.data||{};
      if(r.error||!d.ok){
        var msg=(d&&d.erro)||'';
        if(/2 segundinhos/.test(msg)){fh.pedindo=true;setTimeout(function(){fh.pedindo=false;fhJogar()},2100);return}
        fh.aviso=msg||'O jogo ainda não está ligado no site. Dá pra treinar, mas sem prêmio por enquanto.';fh.partida=null;comecar(1+Math.floor(Math.random()*2147483645));return}
      fh.aviso='';fh.partida=d.id;comecar(d.semente,d.a_cada);
    },function(){fh.pedindo=false;fh.aviso='Sem conexão: jogando sem prêmio.';fh.partida=null;comecar(1+Math.floor(Math.random()*2147483645))});
  }

  function fhMotivo(m){return m==='erro'?'Errou o quadrado!':m==='bomba'?'O quadrado vermelho acabou com seu tempo!':'O tempo acabou!'}
  // tela por cima da grade (começo, "clique num roxo", continuar, fim) + linha da conta embaixo
  function fhTela(){
    var tela=$('fh-tela'),inn=$('fh-tela-in');if(!tela)return;var h='';
    if(fh.estado==='jogando'){tela.hidden=true;return}
    tela.hidden=false;tela.classList.toggle('fh-dica',fh.estado==='pronto');
    if(fh.pedindo&&fh.estado!=='pronto'){h='<p class="fh-t-sub">Preparando a partida...</p>'}
    else if(fh.estado==='pronto'){h='<p class="fh-t-dica">Clique num quadrado <b>roxo</b> para começar</p>'}
    else if(fh.estado==='pausa'&&fh.pausa){
      var p=fh.pausa,n=fh.jogo.perdas;
      h='<p class="fh-t-motivo">'+fhMotivo(p.motivo)+'</p><p class="fh-t-pts"><b>'+fmt(fh.jogo.pts)+'</b>'+(fh.jogo.pts===1?'ponto':'pontos')+'</p>'+
        (p.confirmar||p.pagando
          ?'<p class="fh-t-conf">Gastar <span class="rc pc" aria-hidden="true"></span><b>'+fmt(p.preco)+' Points</b> para continuar com +10 segundos?</p>'+
           '<div class="fh-t-botoes"><button type="button" class="btn btn-roxo fh-btn" data-fh-sim'+(p.pagando?' disabled':'')+'>'+(p.pagando?'Pagando...':'Sim, continuar')+'</button>'+
           '<button type="button" class="btn fh-btn fh-btn-sec" data-fh-nao'+(p.pagando?' disabled':'')+'>Não</button></div>'
          :'<button type="button" class="btn btn-roxo fh-btn" data-fh-parar><span>Encerrar e receber <small class="fh-p-seg">(<span id="fh-p-seg">'+p.seg+'</span>s)</small></span></button>'+
           '<button type="button" class="btn fh-btn fh-btn-sec fh-btn-cont" data-fh-cont>Continuar por <span class="rc pc" aria-hidden="true"></span>'+fmt(p.preco)+' Points</button>'+
           '<p class="fh-t-sub">Continuar dá +10 segundos. Continuar '+n+' de 3.</p>')+
        (p.erro?'<p class="fh-t-sub fh-t-erro">'+ppEsc(p.erro)+'</p>':'');
    }
    else if(fh.estado==='fim'&&fh.ult){
      var u=fh.ult;
      h='<p class="fh-t-motivo">'+fhMotivo(u.motivo)+'</p><p class="fh-t-pts"><b>'+fmt(u.pts)+'</b>'+(u.pts===1?'ponto':'pontos')+'</p>';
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
    bt=inn.querySelector('[data-fh-cont]');if(bt)bt.addEventListener('click',function(){if(fh.pausa){fh.pausa.confirmar=true;fh.pausa.erro='';fhTela()}});
    bt=inn.querySelector('[data-fh-sim]');if(bt)bt.addEventListener('click',fhContinuar);
    bt=inn.querySelector('[data-fh-nao]');if(bt)bt.addEventListener('click',function(){if(fh.pausa&&!fh.pausa.pagando){fh.pausa.confirmar=false;fhTela()}});
    bt=inn.querySelector('[data-fh-parar]');if(bt)bt.addEventListener('click',function(){if(fh.estado==='pausa')fhFim(fh.pausa.motivo)});
    fhConta();
  }
  function fhConta(){
    var el=$('fh-conta');if(!el)return;
    if(!usuario){el.innerHTML='Você está jogando sem prêmio. <button type="button" class="fh-link" data-entrar-fh>Entre com a Twitch</button> para ganhar Cash e emblemas.';var b=el.querySelector('[data-entrar-fh]');if(b)b.addEventListener('click',function(){entrar.click()});return}
    if(fh.aviso){el.textContent=fh.aviso;return}
    var m=fh.meu;if(!m){el.textContent='';return}
    el.innerHTML='Jogando no <b>'+(FH_AP==='cel'?'celular':'computador')+'</b> · Cash de hoje: <b>'+fmt(m.cash_hoje||0)+'</b> de '+fmt(m.limite||FH_LIMITE)+' · Partidas jogadas: <b>'+fmt(m.partidas||0)+'</b>';
  }
  // 15/12: o placar só é pedido ao banco com a página do Fast Hands aberta (antes era em toda visita ao site)
  function fhCarregarPlacar(forcar){
    if(!forcar&&location.hash!=='#fast-hands'){fh.placarVelho=true;return}
    fh.placarVelho=false;
    var aba=fh.aba;
    sb.rpc('fh_placar',{p_aparelho:aba}).then(function(r){
      var d=r.data;if(!r.error)fhGuardaMinha(aba,d);
      if(aba!==fh.aba)return; // trocou de aba enquanto carregava
      if(r.error||!d){fhTop(null);return}
      fh.top=d.top||[];if(d.meu&&aba===FH_AP)fh.meu=d.meu;fhTop(fh.top);fhAtualizaNum();if(fh.estado!=='jogando')fhConta();
    },function(){fhTop(null)});
  }
  // 21/12: "Sua posição" nos DOIS rankings (computador e celular), em cima da lista. Cada resposta do placar traz a linha da
  // pessoa logada (eu); a do outro aparelho é pedida uma vez só. fh.minha[ap]: undefined = não sei, null = ainda não jogou nele.
  function fhGuardaMinha(ap,d){
    if(!usuario||!d||!d.meu)return;
    fh.minha[ap]=(d.top||[]).filter(function(x){return x.eu})[0]||null;fhMinhas();
    var outro=ap==='pc'?'cel':'pc',conta=fh.minha;
    if(conta[outro]!==undefined||conta.pedi)return;
    conta.pedi=true;
    sb.rpc('fh_placar',{p_aparelho:outro}).then(function(r){if(conta===fh.minha&&!r.error)fhGuardaMinha(outro,r.data)},function(){});
  }
  function fhMinhas(){
    var cx=$('fh-minhas');if(!cx)return;
    cx.hidden=!usuario||(fh.minha.pc===undefined&&fh.minha.cel===undefined);if(cx.hidden)return;
    cx.innerHTML=[['pc','computador'],['cel','celular']].map(function(a){
      var m=fh.minha[a[0]];
      return '<div class="fh-minha'+(m?'':' vazia')+'"><small>Sua posição no '+a[1]+'</small><b>'+(m?fmt(m.posicao)+'º':'-')+'</b><span>'
        +(m?'Recorde: '+fmt(m.pontos)+(m.pontos===1?' ponto':' pontos'):m===null?'Jogue no '+a[1]+' para entrar':'Carregando...')+'</span></div>'}).join('');
  }
  function fhTop(l){
    var ol=$('fh-top');if(!ol)return;
    if(l===undefined){ol.innerHTML='<li class="vazio">Carregando...</li>';return}
    if(!l){ol.innerHTML='<li class="vazio">O placar aparece aqui assim que o jogo estiver ligado.</li>';return}
    if(!l.length){ol.innerHTML='<li class="vazio">Ninguém jogou no '+(fh.aba==='cel'?'celular':'computador')+' ainda. Seja o primeiro!</li>';return}
    var E=FH_EMB[fh.aba]||FH_EMB.pc,onde=fh.aba==='cel'?' no celular':' no computador';
    // nível mais alto de cada emblema (são cumulativos: quantos alvos a pessoa já passou)
    function nivel(alvos,v){var n=0;alvos.forEach(function(a){if((v||0)>=a)n++});return n}
    function emb(tipo,alvos,v,txt){var n=nivel(alvos,v);if(!n)return '<span class="fh-rk-emb vazio" title="Ainda sem emblema"></span>';return '<span class="fh-rk-emb" title="'+txt(alvos[n-1])+'">'+embImg('fh-'+tipo+'-'+n)+'</span>'}
    ol.innerHTML=l.map(function(x){
      var nome=x.login?'<button type="button" class="fh-top-nome" data-perfil="'+ppEsc(x.login)+'">'+ppEsc(x.nome)+'</button>':'<span class="fh-top-nome">'+ppEsc(x.nome)+'</span>';
      return '<li'+(x.eu?' class="eu"':'')+'><span class="fh-top-pos">'+x.posicao+'</span><span class="fh-rk-quem">'+(x.foto?'<img src="'+ppEsc(x.foto)+'" alt="" loading="lazy">':'<i></i>')+nome+'</span>'
        +'<span class="fh-rk-embs">'+emb(E.tipo,E.alvos,x.sem_erro,function(a){return 'Fez '+fmt(a)+' pontos numa partida'+onde})+'</span>'
        +'<span class="fh-rk-num" data-rot="Partidas">'+fmt(x.partidas||0)+'</span><b class="fh-rk-num" data-rot="Recorde">'+fmt(x.pontos)+'</b></li>'}).join('');
  }
  // chamado no login/logout (19-rankings-e-inicio)
  function fhContaMudou(logado){fh.meu=null;fh.minha={};fhMinhas();fh.aviso='';if(fh.estado==='pausa')fhFim(fh.pausa.motivo);if(fh.estado==='pronto'){fh.estado='parado';fh.partida=null}fhCarregarPlacar();fhAtualizaNum();if(fh.estado!=='jogando')fhTela()}
