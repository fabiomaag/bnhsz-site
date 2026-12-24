  // ===== Assista e ganhe: marca "Feito" nos 3 passos =====
  function marcarPasso(id,v){var el=$(id);if(!el)return;el.classList.toggle('feito',!!v);el.querySelector('.ag-feito').hidden=!v}
  function desenharPassos(){
    var a1=$('ag-a1'),a2=$('ag-a2'),a3=$('ag-a3');if(!a1)return;
    var live=window.bnhLiveOn,ok=farmando(),conta=loginTwitch();
    marcarPasso('ag-p1',usuario);
    if(usuario){a1.innerHTML='<p class="ok"></p>';a1.firstChild.textContent='Você entrou como '+($('mc-nome').textContent||'viewer')+'.'}
    else{a1.innerHTML='<button class="btn btn-roxo" type="button">Entrar com a Twitch</button>';a1.firstChild.onclick=login}
    marcarPasso('ag-p2',ok);
    a2.innerHTML='<p></p><a class="btn btn-roxo" href="https://www.twitch.tv/bnhsz" target="_blank" rel="noopener">Abrir a live na Twitch</a>';
    a2.firstChild.textContent=usuario&&conta?'Na Twitch, use a conta '+conta+'.':'Na Twitch, use a mesma conta com que entrou aqui.';
    marcarPasso('ag-p3',ok);
    var t;
    if(ok)t='<p class="ok">Você está farmando agora. Bom farm!</p>';
    else if(live===true)t='<p><span class="vivo">O BNH está ao vivo agora!</span> Assim que a Twitch mostrar você no chat da live (até 5 minutos), começa a contar.</p>';
    else if(live===false)t='<p>O BNH está offline agora. Os ganhos contam só com a live no ar.</p>';
    else t='';
    a3.innerHTML=t;
  }
  // Como ganhar (24/12): 4 caixas largas (.gu-box) e cada uma abre a sua página: #ag-twitch, #ag-kick, #extensao e #divulgacao (quem troca é a rota, em 02-barra-de-cima)
