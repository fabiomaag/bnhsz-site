  // ===== Farm pela Twitch (sem extensão) =====
  // O servidor olha, de 5 em 5 minutos, quem está no chat da live do BNH (mesmo calado)
  // e soma os ganhos de quem tem conta no site. Aqui o site só pergunta "estou farmando?".
  var farm={estado:null,dados:null},farmPedindo=false,kickPerfil={login:null};// kickPerfil: conta da Kick ligada (21/12); estado: null = conferindo, 'ok' = respondeu, 'erro' = não deu pra conferir
  function carregarFarm(){
    extTalvezConectar();desenharDica();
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
    extConectando=false;extTalvezConectar();desenharDica();
  });
  window.postMessage({tipo:'bnh-pergunta'},location.origin);
  function extTalvezConectar(){
    if(!ext.instalada||!usuario||extConectando||extTentativas>=3)return;
    if(ext.conectada&&ext.id===usuario.id)return;
    extConectando=true;extTentativas++;desenharDica();
    sb.auth.getSession().then(function(r){
      var s=r.data&&r.data.session;if(!s)throw new Error('sem sessão');
      return fetch('/api/extensao/conectar',{method:'POST',headers:{Authorization:'Bearer '+s.access_token}}).then(function(x){return x.json().then(function(j){
        if(!x.ok||!j.token)throw new Error(j.erro||'erro');
        window.postMessage({tipo:'bnh-conectar',token:j.token,id:j.id||usuario.id,nome:j.nome},location.origin);
      })});
    }).catch(function(){extConectando=false;desenharDica()});
  }
  function desenharDica(){
    var box=$('ag-dica'),est=$('ag-dica-estado');if(!box||!est)return;
    var ok=ext.instalada&&ext.conectada&&usuario&&ext.id===usuario.id;
    box.classList.toggle('conectada',!!ok);
    $('ag-dica-loja').hidden=ext.instalada;
    est.className='ag-dica-estado'+(ok?' ok':'');
    if(!ext.instalada){est.hidden=true;return}
    est.hidden=false;
    est.textContent=ok?'Extensão conectada na sua conta. Está tudo certo!'
      :!usuario?'Extensão instalada. Entre com a Twitch (passo 1) pra ela se conectar à sua conta.'
      :extConectando?'Conectando a extensão à sua conta…'
      :'Não deu pra conectar a extensão agora. Recarregue a página pra tentar de novo.';
    desenharPaginaExt(ok);
  }
  // página Extensão (#extensao): mostra se já está instalada e ligada na conta
  function desenharPaginaExt(ok){
    var est=$('ex-estado'),bt=$('ex-loja'),topo=est&&est.closest('.ex-topo');if(!est)return;
    if(topo)topo.classList.toggle('conectada',!!ok);
    if(bt)bt.hidden=ext.instalada;
    if(!ext.instalada){est.hidden=true;return}
    est.hidden=false;est.className='ex-estado'+(ok?' ok':'');
    est.textContent=ok?'✓ Instalada e ligada na sua conta. Está tudo certo!'
      :!usuario?'Instalada! Agora entre com a Twitch aqui no site pra ela se ligar na sua conta.'
      :extConectando?'Instalada. Ligando na sua conta…'
      :'Instalada, mas não deu pra ligar na sua conta agora. Recarregue a página pra tentar de novo.';
  }
  function desenharExt(){desenharDica()}// chamada ao sair da conta

  // ===== 21/12: Kick (Assista e ganhe > caixa da Kick) =====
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
  function desenharKick(){
    var txt=$('ag-kick-txt'),lig=$('ag-kick-ligar'),des=$('ag-kick-desligar');if(!txt)return;
    var k=farm.dados&&farm.dados.kick,esc=function(t){return String(t).replace(/[<>&"]/g,'')};
    if(!usuario){txt.innerHTML='Entre com a Twitch aqui no site e depois ligue a sua conta da Kick.';lig.hidden=false;lig.textContent='Entrar com a Twitch';des.hidden=true;return}
    lig.textContent='Conectar Kick';
    if(!kickPerfil.login){
      txt.innerHTML='Sua conta da Kick ainda não está ligada. Ligue pra ganhar os bônus de sub e chat e participar dos drops da Kick. Pra farmar, precisa da extensão do BNH.'+(k&&k.extensao?' <span class="ok">Extensão com a live da Kick aberta: seu tempo já está contando.</span>':'');
      lig.hidden=false;des.hidden=true;return;
    }
    lig.hidden=true;des.hidden=false;
    var linha='Kick ligada: <b>'+esc(kickPerfil.login)+'</b>.';
    if(k&&k.aoVivo){
      linha+=' <span class="vivo">● BNH ao vivo na Kick.</span> ';
      linha+=k.contando?'<span class="ok">Você está farmando na Kick.</span>'
        :k.extensao?'<span class="ok">Vimos você na Kick, os ganhos caem em até 10 minutos.</span>'
        :'Pra farmar na Kick, precisa estar com a extensão do BNH e a aba da live aberta.';
    }else if(k){linha+=' Quando o BNH entrar ao vivo na Kick, é só deixar a aba da live aberta com a extensão do BNH.'}
    txt.innerHTML=linha;
  }
  $('ag-kick-ligar').addEventListener('click',function(){
    var bt=this;if(!usuario){var e=document.querySelector('[data-entrar]');if(e)e.click();return}
    bt.disabled=true;bt.textContent='Abrindo a Kick…';
    ligarKick()
      .catch(function(e){bt.disabled=false;bt.textContent='Conectar Kick';$('ag-kick-txt').textContent=e.message||'Não deu pra abrir a Kick agora. Tente de novo.'});
  });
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
