  // ===== Como ganhar: marca "Feito" nos 3 passos da Kick e da Extensão (na Twitch saiu a pedido em 24/12) =====
  function marcarPasso(id,v){var el=$(id);if(!el)return;el.classList.toggle('feito',!!v);el.querySelector('.ag-feito').hidden=!v}
  // texto curto dentro de um passo: cls 'ok' = verde, 'vivo' = vermelho, '' = normal; sem texto, some
  function passoTxt(id,t,cls){var p=$(id);if(!p)return;p.textContent=t||'';p.className=cls||'';p.hidden=!t}
  // Twitch: 3 passos em caixas; com a conta ligada o botão do passo 1 fica apagado, e o passo 3 é fixo no pagina.html
  function desenharPassos(){
    var a1=$('ag-a1'),a2=$('ag-a2');if(!a1)return;
    var conta=loginTwitch();
    if(usuario)a1.innerHTML='<button class="btn btn-roxo ag-ligada" type="button" disabled>Conta conectada</button>';
    else{a1.innerHTML='<button class="btn btn-roxo" type="button">Entrar com a Twitch</button>';a1.firstChild.onclick=login}
    a2.innerHTML='<p></p><a class="btn btn-roxo" href="https://www.twitch.tv/bnhsz" target="_blank" rel="noopener">Abrir a live na Twitch</a>';
    if(usuario&&conta)a2.firstChild.textContent='Na Twitch, use a conta '+conta+'.';else a2.firstChild.remove();
  }
  // botão Extrato: vai pra Minha conta já com a caixa do Extrato aberta
  document.addEventListener('click',function(e){
    if(!e.target.closest||!e.target.closest('[data-extrato]'))return;
    var cx=$('mc-ext-cx');cx.open=true;setTimeout(function(){if(cx.offsetHeight)cx.scrollIntoView({block:'start'})},60);
  });
  // Como ganhar (24/12): 4 caixas largas (.gu-box) e cada uma abre a sua página: #ag-twitch, #ag-kick, #extensao e #divulgacao (quem troca é a rota, em 02-barra-de-cima)
