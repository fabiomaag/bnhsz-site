  // ===== Farm pela Twitch (sem extensão) =====
  // O servidor olha, de 5 em 5 minutos, quem está no chat da live do BNH (mesmo calado)
  // e soma os ganhos de quem tem conta no site. Aqui o site só pergunta "estou farmando?".
  var farm={estado:null,dados:null},farmPedindo=false;// estado: null = conferindo, 'ok' = respondeu, 'erro' = não deu pra conferir
  function carregarFarm(){
    if(!usuario){farm.estado=null;farm.dados=null;desenharStatus();return}
    if(farmPedindo)return;farmPedindo=true;
    sb.auth.getSession().then(function(r){
      var s=r.data&&r.data.session;if(!s)return null;
      return fetch('/api/meu-farm',{headers:{Authorization:'Bearer '+s.access_token},cache:'no-store'}).then(function(x){return x.json()});
    }).then(function(j){farm.dados=(j&&!j.erro)?j:null;farm.estado=farm.dados?'ok':'erro'})
      .catch(function(){farm.estado='erro'})
      .finally(function(){farmPedindo=false;desenharStatus()});
  }
  setInterval(function(){if(usuario&&window.bnhLiveOn)carregarFarm()},60000);
  // está contando? (a Twitch mostra a pessoa no chat da live, ou o tempo contou há pouco)
  function farmando(){return !!usuario&&window.bnhLiveOn===true&&!!farm.dados&&(farm.dados.contando||farm.dados.noChat)}
  function loginTwitch(){return (farm.dados&&farm.dados.login)||($('mc-login').textContent||'').replace('twitch.tv/','')||$('mc-nome').textContent||''}

