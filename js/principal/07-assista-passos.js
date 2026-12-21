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

  // ===== 21/12: Assista e ganhe em 3 caixas (Twitch, Kick, Extensão) =====
  // Clicar numa caixa abre o passo a passo dela embaixo (uma aberta por vez); clicar de novo fecha.
  // Links de fora (#ag-twitch, #ag-kick, #extensao, ex.: a extensão abre /#extensao ao instalar) abrem a caixa certa.
  var AG_CXS=['ag-twitch','ag-kick','extensao'];
  function agAbrir(id,rolar){
    var aberta=null;
    AG_CXS.forEach(function(x){var p=$(x);if(!p)return;var on=x===id;p.hidden=!on;if(on)aberta=p});
    document.querySelectorAll('.ag-cx').forEach(function(c){var on=c.getAttribute('data-agcx')===id;c.classList.toggle('on',on);c.setAttribute('aria-expanded',on?'true':'false')});
    if(aberta&&rolar)setTimeout(function(){aberta.scrollIntoView({behavior:'smooth',block:'start'})},40);
  }
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('[data-agcx]');
    if(a){
      var id=a.getAttribute('data-agcx'),p=$(id);if(!p)return;e.preventDefault();
      var fechar=a.classList.contains('ag-cx')&&!p.hidden;
      if(!document.getElementById('recompensas').classList.contains('ativa')){location.hash='#'+id;return}
      agAbrir(fechar?null:id,!fechar);
      try{history.replaceState(null,'',fechar?'#recompensas':'#'+id)}catch(_){}
      return;
    }
    var f=e.target.closest&&e.target.closest('.ag-fechar');
    if(f){agAbrir(null);try{history.replaceState(null,'','#recompensas')}catch(_){}var cx=document.querySelector('.ag-cxs');if(cx)cx.scrollIntoView({behavior:'smooth',block:'center'})}
  });
  function agPeloEndereco(){var h=location.hash.slice(1);if(AG_CXS.indexOf(h)>=0)agAbrir(h,false)}
  window.addEventListener('hashchange',agPeloEndereco);agPeloEndereco();
