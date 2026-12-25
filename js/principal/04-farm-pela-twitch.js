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
  // página Extensão (#extensao): cada passo tem um botão; feito, vira o botão apagado com o selo (.ag-ligada)
  function extLigada(){return !!(ext.instalada&&ext.conectada&&usuario&&ext.id===usuario.id)}
  function desenharExt(){
    if(!$('ex-estado'))return;
    var ok=extLigada(),falhou=!!(ext.instalada&&usuario&&!ok&&!extConectando);
    $('ex-loja').hidden=$('ex-ja').hidden=ext.instalada;$('ex-loja-ok').hidden=$('ex-ja-ok').hidden=!ext.instalada;
    passoTxt('ex-falta',extProcurou&&!ext.instalada?'Ainda não achamos a extensão neste navegador.':'');
    $('ex-entrar').hidden=!!usuario;$('ex-denovo').hidden=!falhou;
    $('ex-conta-ok').hidden=!usuario||falhou;$('ex-conta-ok').textContent=ok?'Extensão ligada':'Conta conectada';
    passoTxt('ex-estado',!ext.instalada||ok||!usuario?'':extConectando?'Ligando na sua conta…':'Não deu pra ligar na sua conta.');
    desenharKick();
  }
  // "Já instalei": o navegador só enxerga a extensão nova depois de recarregar a página; se ela não aparecer, avisa
  var extProcurou=false;
  try{extProcurou=sessionStorage.getItem('bnh-ext-procura')==='1';sessionStorage.removeItem('bnh-ext-procura')}catch(e){}
  if(extProcurou)setTimeout(desenharExt,1500);
  $('ex-ja').addEventListener('click',function(){try{sessionStorage.setItem('bnh-ext-procura','1')}catch(e){}location.reload()});
  $('ex-denovo').addEventListener('click',function(){location.reload()});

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
  // página da Kick (#ag-kick): os 3 passos em caixas, como os da Twitch (sem "Feito" e sem aviso online/offline). O botão "Entrar com a Kick" é um [data-kick] (clique em 02-barra-de-cima)
  function desenharKick(){
    if(!$('ag-kick-ligar'))return;
    var k=usuario&&farm.dados&&farm.dados.kick,ligada=!!(usuario&&kickPerfil.login),extOk=extLigada()||!!(k&&k.extensao);
    $('ag-kick-ligar').hidden=ligada;$('ag-kick-ligada').hidden=!ligada;$('ag-kick-desligar').hidden=!ligada;
    botaoExtensao('ag-kick',extOk);botaoExtensao('ag-tw',extOk);
  }
  // passo 2 da Kick (ag-kick) e da Twitch (ag-tw): instalar a extensão ou, já ligada na conta, o botão apagado com o selo
  function botaoExtensao(p,ok){
    var b=$(p+'-instalar');b.hidden=ok;$(p+'-ext-ok').hidden=!ok;
    b.textContent=ext.instalada?'Ver a extensão':'Instalar a extensão';
    passoTxt(p+'-ext',ok||!ext.instalada?'':usuario?'Extensão instalada, falta ligar na sua conta.':'Extensão instalada. Entre com a Twitch pra ligar na sua conta.');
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
