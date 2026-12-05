  // ===== Assista e ganhe: marca "Feito" nos 3 passos =====
  function marcarPasso(id,v){var el=$(id);if(!el)return;el.classList.toggle('feito',!!v);el.querySelector('.ag-feito').hidden=!v}
  function desenharPassos(){
    var a1=$('ag-a1'),a3=$('ag-a3');if(!a1)return;
    var live=window.bnhLiveOn,recente=live===true&&!!usuario&&ext.instalada&&ext.conectada&&mesmoDono();
    marcarPasso('ag-p1',usuario);
    if(usuario){a1.innerHTML='<p class="ok"></p>';a1.firstChild.textContent='Você entrou como '+($('mc-nome').textContent||'viewer')+'.'}
    else{a1.innerHTML='<button class="btn btn-roxo" type="button">Entrar com a Twitch</button>';a1.firstChild.onclick=login}
    marcarPasso('ag-p2',usuario&&ext.instalada&&ext.conectada&&mesmoDono());
    marcarPasso('ag-p3',usuario&&live===true&&recente);
    var t;
    if(recente)t='<p class="ok">Você está farmando agora. Deixe a live aberta e tocando. Bom farm!</p>';
    else if(live===true)t='<p><span class="vivo">O BNH está ao vivo agora!</span> Abra a live e dê play.</p>';
    else if(live===false)t='<p>O BNH está offline agora.'+(ext.conectada?' A extensão abre a live sozinha quando ele entrar.':'')+'</p>';
    else t='';
    a3.innerHTML=t+'<a class="btn btn-roxo" href="https://www.twitch.tv/bnhsz" target="_blank" rel="noopener">Assistir na Twitch</a>';
  }

