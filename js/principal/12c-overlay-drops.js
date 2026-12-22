  /* ===== Overlay dos drops do chat (09/12): bnhsz.com.br/?overlay=drops, aberto no OBS como "Navegador".
     Fundo transparente; quando o servidor anuncia um drop "no chão" aparece um cartão pequeno: "DROP EM 60 SEGUNDOS",
     o ícone do item e o comando do drop embaixo (muda sempre, ex.: !RW74F3; 22/12), com "Espere o DROPOU!" (sem contador, a pedido 09/12).
     Quando o DROPOU! sai no chat: 20 s pra mandar, "Sorteando" e quem ganhou.
     Os dados vêm de /api/drop-agora (servidor/servidor.mjs), perguntado a cada 1 segundo.
     ?overlay=drops&teste=1 mostra drops de mentira (pra posicionar no OBS sem esperar a live). ===== */
  if(/[?&]overlay=drops\b/.test(location.search))(function(){
    var caixa=$('ov-drops');if(!caixa)return;
    var TESTE=/[?&]teste=1\b/.test(location.search),atual=null,escondeT=null;
    function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
    function addonDe(item){var m=/^addon-([12])-(.+)$/.exec(item||'');return m?{tipo:'addon',addon:+m[1],outfit:m[2]}:null}
    function icone(item){return addonDe(item)?'<canvas class="od-of" width="96" height="96" aria-hidden="true"></canvas>':itemIcoHtml(item)}
    function montar(d){
      clearTimeout(escondeT);
      caixa.innerHTML='<div class="od-card"><div class="od-titulo">'+(d.plat==='kick'?'Drop na Kick em 60 segundos':'Drop em 60 segundos')+'</div>'+
        '<div class="od-ico">'+icone(d.item)+'</div><strong class="od-nome">'+esc(d.nome)+'</strong>'+
        '<div class="od-cmd">'+esc(d.comando)+'</div><div class="od-aviso">Espere o DROPOU!</div></div>';
      var a=addonDe(d.item),cv=caixa.querySelector('.od-of');
      if(a&&cv&&typeof ofDesenhar==='function'){ofMeu=Object.assign({},OF_PADRAO);ofDesenhar(cv,premioDesenho(a,{centrar:true}))}
      requestAnimationFrame(function(){caixa.classList.add('od-on')});
      somAlerta();
    }
    function fase(d){
      var card=caixa.querySelector('.od-card');if(!card)return;
      card.className='od-card od-'+d.fase;
      var t=caixa.querySelector('.od-titulo');
      var cmd=caixa.querySelector('.od-cmd');
      var k=d.plat==='kick';// 21/12: drops também no chat da Kick
      if(d.fase==='preparando')t.textContent=k?'Drop na Kick em 60 segundos':'Drop em 60 segundos';
      else if(d.fase==='aberto'){t.textContent=k?'Dropou! Mande no chat da Kick':'Dropou! Mande no chat';cmd.className='od-cmd';cmd.textContent=d.comando||''}
      else if(d.fase==='sorteando'){t.textContent='Sorteando...';cmd.className='od-cmd od-espera';cmd.textContent='Quem vai levar?'}
      else if(d.fase==='ganhou'){
        t.textContent='Sorteado!';
        cmd.className='od-cmd';cmd.innerHTML='<b>'+esc(d.ganhador)+'</b> Ganhou';
        var ico=caixa.querySelector('.od-ico');if(ico&&!ico.querySelector('.od-selo'))ico.insertAdjacentHTML('beforeend','<span class="od-selo" aria-hidden="true">✓</span>');
        somResgate();
      }
      else if(d.fase==='ninguem'){t.textContent='Ninguém ganhou';cmd.className='od-cmd od-espera';cmd.textContent='Fica pro próximo'}
      if(d.fase==='ganhou'||d.fase==='ninguem')escondeT=setTimeout(esconder,d.fase==='ganhou'?7000:4500);
    }
    function esconder(){caixa.classList.remove('od-on');setTimeout(function(){if(!caixa.classList.contains('od-on')){caixa.innerHTML='';atual=null}},700)}
    // alerta quando o cartão aparece: duas subidas rápidas + brilho no fim (chama a atenção de quem assiste)
    function somAlerta(){if(typeof rlNota!=='function')return;[[523,0],[784,.08],[1047,.16],[523,.34],[784,.42],[1047,.5],[1568,.6]].forEach(function(x,i){rlNota(x[0],x[1],i===6?.55:.14,.17,i===6?'triangle':'square')});rlNota(2093,.6,.5,.06,'sine')}
    // som de prêmio (só quando alguém ganha): moedinha + acorde subindo
    function somResgate(){if(typeof rlNota!=='function')return;rlNota(988,0,.08,.16,'square');rlNota(1319,.08,.35,.16,'square');[[784,.22],[988,.3],[1175,.38],[1568,.48]].forEach(function(x){rlNota(x[0],x[1],.4,.13,'triangle')});rlNota(2349,.5,.6,.05,'sine')}
    function receber(d){
      if(!d||d.fase==='nada'){if(atual&&/^(preparando|aberto|sorteando)$/.test(atual.fase))esconder();return}
      var novo=!atual||atual.n!==d.n;
      if(novo){if(d.fase==='ganhou'||d.fase==='ninguem')return;montar(d)}
      var mudou=novo||atual.fase!==d.fase;
      atual=d;if(mudou)fase(d);
    }
    if(TESTE){
      var ITENS=[['bau-ouro','Baú de Ouro'],['chave-diamante','Chave de Diamante'],['bau-lendario','Baú Lendário'],['addon-2-jester','Addon 2 Jester'],['chave-raro','Chave do Baú Raro']],n=0,PREP=+(/[?&]seg=(\d+)/.exec(location.search)||[0,60])[1];
      var ciclo=function(){
        var fx=/[?&]item=([a-z0-9-]+)/.exec(location.search),it=fx?[fx[1],decodeURIComponent((/[?&]nome=([^&]+)/.exec(location.search)||[0,fx[1]])[1])]:ITENS[n%ITENS.length],id=++n,t0=Date.now();
        var passo=function(){
          var e=Date.now()-t0;
          if(e<PREP*1000)receber({n:id,fase:'preparando',item:it[0],nome:it[1],comando:'!RW74F3',falta_ms:PREP*1000-e,total_ms:PREP*1000});
          else if(e<PREP*1000+20000)receber({n:id,fase:'aberto',item:it[0],nome:it[1],comando:'!RW74F3',falta_ms:PREP*1000+20000-e,total_ms:20000});
          else if(e<PREP*1000+22500)receber({n:id,fase:'sorteando',item:it[0],nome:it[1]});
          else{receber({n:id,fase:'ganhou',item:it[0],nome:it[1],ganhador:'Fulano'});setTimeout(ciclo,12000);return}
          setTimeout(passo,500);
        };passo();
      };
      setTimeout(ciclo,800);
    }else{
      var perguntar=function(){
        fetch('/api/drop-agora',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(receber,function(){}).then(function(){setTimeout(perguntar,1000)});
      };perguntar();
    }
  })();
