  /* ===== Overlay dos drops do chat (09/12): bnhsz.com.br/?overlay=drops, aberto no OBS como "Navegador".
     Fundo transparente; quando o servidor anuncia um drop "no chão" aparece um cartão pequeno com o ícone do item,
     o contador de 60 s, "!resgatar" embaixo e o aviso do delay da live. Quando zera: "DROPOU!"; depois mostra quem pegou.
     Os dados vêm de /api/drop-agora (servidor/servidor.mjs), perguntado a cada 2 segundos.
     ?overlay=drops&teste=1 mostra drops de mentira (pra posicionar no OBS sem esperar a live). ===== */
  if(/[?&]overlay=drops\b/.test(location.search))(function(){
    var caixa=$('ov-drops');if(!caixa)return;
    var TESTE=/[?&]teste=1\b/.test(location.search),atual=null,fimLocal=0,totalMs=60000,ultNum=null,escondeT=null;
    function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
    function addonDe(item){var m=/^addon-([12])-(.+)$/.exec(item||'');return m?{tipo:'addon',addon:+m[1],outfit:m[2]}:null}
    function icone(item){return addonDe(item)?'<canvas class="od-of" width="96" height="96" aria-hidden="true"></canvas>':itemIcoHtml(item)}
    var R=52,VOLTA=2*Math.PI*R;
    function montar(d){
      clearTimeout(escondeT);
      caixa.innerHTML='<div class="od-card"><div class="od-topo"><span class="od-titulo">Vai dropar!</span></div>'+
        '<div class="od-corpo"><div class="od-item"><div class="od-ico">'+icone(d.item)+'</div><strong class="od-nome">'+esc(d.nome)+'</strong></div>'+
        '<div class="od-lado"><div class="od-relogio"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="od-trilho" cx="60" cy="60" r="'+R+'"/><circle class="od-arco" cx="60" cy="60" r="'+R+'" stroke-dasharray="'+VOLTA+'" stroke-dashoffset="0"/></svg><b class="od-num">60</b></div>'+
        '<div class="od-cmd">!resgatar</div></div></div>'+
        '<div class="od-aviso">Cuidado com o Delay da Live!</div></div>';
      var a=addonDe(d.item),cv=caixa.querySelector('.od-of');
      if(a&&cv&&typeof ofDesenhar==='function'){ofMeu=Object.assign({},OF_PADRAO);ofDesenhar(cv,premioDesenho(a,{centrar:true}))}
      requestAnimationFrame(function(){caixa.classList.add('od-on')});
      somAlerta();
    }
    function fase(d){
      var card=caixa.querySelector('.od-card');if(!card)return;
      card.className='od-card od-'+d.fase;
      var t=caixa.querySelector('.od-titulo'),num=caixa.querySelector('.od-num');
      if(d.fase==='preparando')t.textContent='Vai dropar!';
      else if(d.fase==='aberto'){t.textContent='Dropou! Digite agora';num.textContent='JÁ!';somAbriu()}
      else if(d.fase==='ganhou'){t.innerHTML='<b>'+esc(d.ganhador)+'</b> pegou!';num.textContent='✓';somFim(true)}
      else if(d.fase==='ninguem'){t.textContent='Ninguém pegou';num.textContent='✕';somFim(false)}
      if(d.fase==='ganhou'||d.fase==='ninguem')escondeT=setTimeout(esconder,d.fase==='ganhou'?7000:4500);
    }
    function esconder(){caixa.classList.remove('od-on');setTimeout(function(){if(!caixa.classList.contains('od-on')){caixa.innerHTML='';atual=null}},700)}
    // sons pequenos (os mesmos da roleta dos baús): tic nos últimos 5 s, acorde quando cai
    function somTic(n){if(typeof rlNota==='function')rlNota(n<=3?1320:990,0,.08,.1,'square')}
    // alerta quando o cartão aparece: duas subidas rápidas + brilho no fim (chama a atenção de quem assiste)
    function somAlerta(){if(typeof rlNota!=='function')return;[[523,0],[784,.08],[1047,.16],[523,.34],[784,.42],[1047,.5],[1568,.6]].forEach(function(x,i){rlNota(x[0],x[1],i===6?.55:.14,.17,i===6?'triangle':'square')});rlNota(2093,.6,.5,.06,'sine')}
    function somAbriu(){if(typeof rlNota==='function')[[784,0],[1047,.09],[1319,.18],[1568,.28]].forEach(function(x){rlNota(x[0],x[1],.3,.16)})}
    function somFim(ok){if(typeof rlNota==='function')(ok?[[1047,0],[1568,.12]]:[[440,0],[330,.14]]).forEach(function(x){rlNota(x[0],x[1],.25,.12)})}
    function receber(d){
      if(!d||d.fase==='nada'){if(atual&&(atual.fase==='preparando'||atual.fase==='aberto'))esconder();return}
      var novo=!atual||atual.n!==d.n;
      if(novo){if(d.fase==='ganhou'||d.fase==='ninguem')return;montar(d)}
      var mudou=novo||atual.fase!==d.fase;
      if(d.falta_ms!=null){var f=performance.now()+d.falta_ms;if(mudou||Math.abs(f-fimLocal)>1500)fimLocal=f;totalMs=d.total_ms||60000}
      atual=d;if(mudou){ultNum=null;fase(d)}
    }
    // contador (anda sozinho entre uma pergunta e outra)
    setInterval(function(){
      if(!atual||(atual.fase!=='preparando'&&atual.fase!=='aberto'))return;
      var falta=Math.max(0,fimLocal-performance.now()),arco=caixa.querySelector('.od-arco'),num=caixa.querySelector('.od-num');
      if(arco)arco.style.strokeDashoffset=String(VOLTA*(1-falta/totalMs));
      if(atual.fase==='preparando'&&num){var s=Math.ceil(falta/1000);if(s!==ultNum){ultNum=s;num.textContent=s;if(s<=5&&s>0)somTic(s);var card=caixa.querySelector('.od-card');if(card)card.classList.toggle('od-quase',s<=10)}}
    },100);
    if(TESTE){
      var ITENS=[['bau-ouro','Baú de Ouro'],['chave-diamante','Chave de Diamante'],['bau-lendario','Baú Lendário'],['addon-2-jester','Addon 2 Jester'],['chave-raro','Chave do Baú Raro']],n=0,PREP=+(/[?&]seg=(\d+)/.exec(location.search)||[0,60])[1];
      var ciclo=function(){
        var fx=/[?&]item=([a-z0-9-]+)/.exec(location.search),it=fx?[fx[1],decodeURIComponent((/[?&]nome=([^&]+)/.exec(location.search)||[0,fx[1]])[1])]:ITENS[n%ITENS.length],id=++n,t0=Date.now();
        var passo=function(){
          var e=Date.now()-t0;
          if(e<PREP*1000)receber({n:id,fase:'preparando',item:it[0],nome:it[1],falta_ms:PREP*1000-e,total_ms:PREP*1000});
          else if(e<PREP*1000+6000)receber({n:id,fase:'aberto',item:it[0],nome:it[1],falta_ms:PREP*1000+60000-e,total_ms:60000});
          else{receber({n:id,fase:'ganhou',item:it[0],nome:it[1],ganhador:'Fulano'});setTimeout(ciclo,10000);return}
          setTimeout(passo,500);
        };passo();
      };
      setTimeout(ciclo,800);
    }else{
      var perguntar=function(){
        fetch('/api/drop-agora',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(receber,function(){}).then(function(){setTimeout(perguntar,2000)});
      };perguntar();
    }
  })();
