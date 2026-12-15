  // ===== Farm pela Twitch (sem extensão) =====
  // O servidor olha, de 5 em 5 minutos, quem está no chat da live do BNH (mesmo calado)
  // e soma os ganhos de quem tem conta no site. Aqui o site só pergunta "estou farmando?".
  var farm={estado:null,dados:null},farmPedindo=false;// estado: null = conferindo, 'ok' = respondeu, 'erro' = não deu pra conferir
  function carregarFarm(){
    extTalvezConectar();desenharDica();
    if(!usuario){farm.estado=null;farm.dados=null;desenharStatus();return}
    if(farmPedindo)return;farmPedindo=true;
    sb.auth.getSession().then(function(r){
      var s=r.data&&r.data.session;if(!s)return null;
      return fetch('/api/meu-farm',{headers:{Authorization:'Bearer '+s.access_token},cache:'no-store'}).then(function(x){return x.json()});
    }).then(function(j){farm.dados=(j&&!j.erro)?j:null;farm.estado=farm.dados?'ok':'erro'})
      .catch(function(){farm.estado='erro'})
      .finally(function(){farmPedindo=false;desenharStatus()});
  }
  setInterval(function(){if(usuario&&window.bnhLiveOn&&!document.hidden)carregarFarm()},120000);
  // está contando? (a Twitch mostra a pessoa no chat da live, ou o tempo contou há pouco)
  function farmando(){return !!usuario&&window.bnhLiveOn===true&&!!farm.dados&&(farm.dados.contando||farm.dados.noChat)}
  function loginTwitch(){return (farm.dados&&farm.dados.login)||($('mc-login').textContent||'').replace('twitch.tv/','')||$('mc-nome').textContent||''}


  // ===== Extensão do BNH (opcional): abre a live sozinha e dá +1 Point a cada 10 min =====
  // A extensão avisa que está instalada; se a pessoa está logada, o site conecta a extensão
  // à conta sozinho (sem botão). O servidor dá o bônus pra quem está no chat E com a extensão ligada.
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
    est.textContent=ok?'Extensão conectada na sua conta. Você ganha +1 Point a cada 10 minutos em que estiver na live.'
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
