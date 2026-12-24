  // ===== Assista e ganhe: marca "Feito" nos 3 passos =====
  function marcarPasso(id,v){var el=$(id);if(!el)return;el.classList.toggle('feito',!!v);el.querySelector('.ag-feito').hidden=!v}
  // texto curto dentro de um passo: cls 'ok' = verde, 'vivo' = vermelho, '' = normal; sem texto, some
  function passoTxt(id,t,cls){var p=$(id);if(!p)return;p.textContent=t||'';p.className=cls||'';p.hidden=!t}
  function desenharPassos(){
    var a1=$('ag-a1'),a2=$('ag-a2'),a3=$('ag-a3');if(!a1)return;
    var live=window.bnhLiveOn,ok=farmando(),conta=loginTwitch();
    marcarPasso('ag-p1',usuario);
    if(usuario){a1.innerHTML='<p class="ok"></p>';a1.firstChild.textContent='Você entrou como '+($('mc-nome').textContent||'viewer')+'.'}
    else{a1.innerHTML='<button class="btn btn-roxo" type="button">Entrar com a Twitch</button>';a1.firstChild.onclick=login}
    marcarPasso('ag-p2',ok);
    a2.innerHTML='<p></p><a class="btn btn-roxo" href="https://www.twitch.tv/bnhsz" target="_blank" rel="noopener">Abrir a live na Twitch</a>';
    if(usuario&&conta)a2.firstChild.textContent='Na Twitch, use a conta '+conta+'.';else a2.firstChild.remove();
    marcarPasso('ag-p3',ok);
    var t='';
    if(ok)t='<p class="ok">Você está ganhando agora. Boa live!</p>';
    else if(live===true)t='<p><span class="vivo">O BNH está ao vivo!</span> Entre na live e espere até 5 minutos pra começar a contar.</p>';
    else if(live===false)t='<p>O BNH está offline agora.</p>';
    a3.innerHTML=t;
  }
  // Como ganhar (24/12): 4 caixas largas (.gu-box) e cada uma abre a sua página: #ag-twitch, #ag-kick, #extensao e #divulgacao (quem troca é a rota, em 02-barra-de-cima)
