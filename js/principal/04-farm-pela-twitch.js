  // ===== Farm pela Twitch (sem extensão) =====
  // O servidor olha, de 5 em 5 minutos, quem está no chat da live do BNH (mesmo calado)
  // e soma os ganhos de quem tem conta no site. Aqui o site só pergunta "estou farmando?".
  var farm={estado:null,dados:null},farmPedindo=false,kickPerfil={login:null};// kickPerfil: conta da Kick ligada (21/12); estado: null = conferindo, 'ok' = respondeu, 'erro' = não deu pra conferir
  function carregarFarm(){
    extTalvezConectar();desenharExt();
    if(!usuario){farm.estado=null;farm.dados=null;kickPerfil.login=null;desenharStatus();desenharKick();return}
    if(farmPedindo)return;farmPedindo=true;
    sb.auth.getSession().then(function(r){
      var s=r.data&&r.data.session;if(!s)return null;
      return fetch('/api/meu-farm',{headers:{Authorization:'Bearer '+s.access_token},cache:'no-store'}).then(function(x){return x.json()});
    }).then(function(j){farm.dados=(j&&!j.erro)?j:null;farm.estado=farm.dados?'ok':'erro'})
      .catch(function(){farm.estado='erro'})
      .finally(function(){farmPedindo=false;desenharStatus();desenharKick()});
  }
  setInterval(function(){if(usuario&&(window.bnhLiveOn||(farm.dados&&farm.dados.kick&&farm.dados.kick.aoVivo))&&!document.hidden)carregarFarm()},120000);
  // está contando? (a Twitch mostra a pessoa no chat da live, ou o tempo contou há pouco)
  function farmando(){return !!usuario&&window.bnhLiveOn===true&&!!farm.dados&&(farm.dados.contando||farm.dados.noChat)}
  function loginTwitch(){return (farm.dados&&farm.dados.login)||($('mc-login').textContent||'').replace('twitch.tv/','')||$('mc-nome').textContent||''}


  // ===== Extensão do BNH (opcional): abre a live sozinha (o +1 Point saiu em 22/12) =====
  // A extensão avisa que está instalada; se a pessoa está logada, o site conecta a extensão
  // à conta sozinho (sem botão). A conta ligada serve pra contar o tempo na Kick.
  var ext={instalada:false,conectada:false,id:'',nome:''},extConectando=false,extTentativas=0;
  window.addEventListener('message',function(e){
    if(e.source!==window||!e.data||e.data.tipo!=='bnh-extensao')return;
    ext.instalada=true;ext.conectada=!!e.data.conectado;ext.id=e.data.id||'';ext.nome=e.data.nome||'';
    extConectando=false;extTalvezConectar();desenharExt();
  });
  window.postMessage({tipo:'bnh-pergunta'},location.origin);
  function extTalvezConectar(){
    if(!ext.instalada||!usuario||extConectando||extTentativas>=3)return;
    if(ext.conectada&&ext.id===usuario.id)return;
    extConectando=true;extTentativas++;desenharExt();
    sb.auth.getSession().then(function(r){
      var s=r.data&&r.data.session;if(!s)throw new Error('sem sessão');
      return fetch('/api/extensao/conectar',{method:'POST',headers:{Authorization:'Bearer '+s.access_token}}).then(function(x){return x.json().then(function(j){
        if(!x.ok||!j.token)throw new Error(j.erro||'erro');
        window.postMessage({tipo:'bnh-conectar',token:j.token,id:j.id||usuario.id,nome:j.nome},location.origin);
      })});
    }).catch(function(){extConectando=false;desenharExt()});
  }
  // página Extensão (#extensao): marca os passos e mostra se ela já está ligada na conta
  function extLigada(){return !!(ext.instalada&&ext.conectada&&usuario&&ext.id===usuario.id)}
  function desenharExt(){
    if(!$('ex-estado'))return;
    var ok=extLigada();
    marcarPasso('ex-p1',ext.instalada);marcarPasso('ex-p2',ext.instalada);marcarPasso('ex-p3',ok);
    $('ex-loja').hidden=ext.instalada;$('ex-entrar').hidden=!!usuario;
    passoTxt('ex-estado',!ext.instalada?'':ok?'Extensão ligada na sua conta. Está tudo certo!'
      :!usuario?'Extensão instalada! Agora entre com a Twitch.'
      :extConectando?'Ligando na sua conta…'
      :'Não deu pra ligar na sua conta. Recarregue a página.',ok?'ok':'');
    desenharKick();
  }

  // ===== 21/12: Kick (Como ganhar > Kick) =====
  // A pessoa liga a conta da Kick (o servidor faz o login da Kick e guarda kick_id/kick_login no perfil).
  // O estado ao vivo vem do /api/meu-farm (campo kick).
  function kickDoPerfil(p){
    kickPerfil.login=(p&&p.kick_login)||null;desenharKick();kickBotao(!kickPerfil.login);
    // clicou em "Entrar com a Kick" no menu sem estar logado: acabou de entrar com a Twitch, agora segue pra Kick
    var em=0;try{em=Number(sessionStorage.getItem('bnh-kick-depois'))||0;sessionStorage.removeItem('bnh-kick-depois')}catch(e){}
    if(em&&!kickPerfil.login&&Date.now()-em<10*60000)kickLigar();
  }
  // abre o login da Kick (usado aqui e no botão do menu da esquerda)
  function ligarKick(){
    return sb.auth.getSession().then(function(r){
      var s=r.data&&r.data.session;if(!s)throw new Error('Entre com a Twitch primeiro.');
      return fetch('/api/kick/ligar',{method:'POST',headers:{Authorization:'Bearer '+s.access_token}}).then(function(x){return x.json()});
    }).then(function(j){if(!j||!j.url)throw new Error((j&&j.erro)||'Não deu pra abrir a Kick agora.');location.href=j.url});
  }
  // página da Kick (#ag-kick): os 3 passos. O botão "Entrar com a Kick" é um [data-kick] (clique em 02-barra-de-cima)
  function desenharKick(){
    if(!$('ag-kick-txt'))return;
    var k=usuario&&farm.dados&&farm.dados.kick,ligada=!!(usuario&&kickPerfil.login),naLive=!!(k&&k.extensao),extOk=extLigada()||naLive,ganhando=!!(k&&k.aoVivo&&k.extensao&&k.contando);
    marcarPasso('ag-k1',ligada);$('ag-kick-ligar').hidden=ligada;$('ag-kick-desligar').hidden=!ligada;
    passoTxt('ag-kick-txt',ligada?'Você entrou como '+kickPerfil.login+'.':'','ok');
    marcarPasso('ag-k2',extOk);$('ag-kick-instalar').hidden=extOk;
    $('ag-kick-instalar').textContent=ext.instalada?'Ver a extensão':'Instalar a extensão';
    passoTxt('ag-kick-ext',extOk?'Extensão ligada na sua conta.':ext.instalada?(usuario?'Extensão instalada, falta ligar na sua conta.':'Extensão instalada. Entre com a Twitch pra ligar na sua conta.'):'',extOk?'ok':'');
    marcarPasso('ag-k3',ganhando);
    if(!k)passoTxt('ag-kick-live','');
    else if(ganhando)passoTxt('ag-kick-live','Você está ganhando na Kick agora. Boa live!','ok');
    else if(k.aoVivo&&naLive)passoTxt('ag-kick-live','Vimos você na live! Os ganhos caem em até 10 minutos.','ok');
    else if(k.aoVivo)passoTxt('ag-kick-live','O BNH está ao vivo na Kick!','vivo');
    else passoTxt('ag-kick-live','O BNH está offline na Kick agora.');
  }
  $('ag-kick-desligar').addEventListener('click',function(){
    if(!confirm('Desconectar a sua conta da Kick do site? Você fica sem os bônus de sub e chat e sem os drops da Kick até ligar de novo.'))return;
    var bt=this;bt.disabled=true;
    sb.rpc('desligar_kick').then(function(r){bt.disabled=false;if(r.data&&r.data.ok){kickPerfil.login=null;desenharKick();kickBotao(true)}});
  });
  // voltou da Kick depois de ligar a conta
  if(/[?&]kick=ok\b/.test(location.search)){
    try{history.replaceState(null,'',location.pathname+'#ag-kick')}catch(e){}
    rota();// abre a página da Kick, onde aparece a conta ligada
  }
