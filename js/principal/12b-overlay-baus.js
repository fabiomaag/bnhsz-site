  /* ===== Overlay da live (09/12): bnhsz.com.br/?overlay=baus, aberto no OBS como "Navegador".
     Fundo transparente; toda vez que alguém abre um baú no site aparece "<nome> acabou de abrir um Baú de X"
     + a mesma roleta da janela de abrir baú, parando no prêmio que a pessoa ganhou. Um de cada vez (fila).
     Os dados vêm da função overlay_baus do banco (supabase/overlay-baus.sql), perguntada a cada 6 segundos com a live no ar.
     17/12: a faixa usa a mesma "semente" (a.roleta) que o site usou, então passam os mesmos prêmios na mesma ordem.
     ?overlay=baus&teste=1 mostra aberturas de mentira (pra posicionar no OBS sem ninguém abrir baú). ===== */
  var OV_LIGADO=/[?&]overlay=baus\b/.test(location.search);
  if(OV_LIGADO)(function(){
    var caixa=$('ov-baus');if(!caixa||!sb)return;
    var TESTE=/[?&]teste=1\b/.test(location.search),ultimo=null,fila=[],ocupado=false,MOEDAS=/^(points|gold_coins|rubini_coins|outfit|addon)$/;
    function bauDe(id){
      if(id==='diario')return BAU_DIARIO;
      if(id==='semanal')return {id:'semanal',nome:'Baú Semanal',porHoras:true};
      if(id==='mensal')return {id:'mensal',nome:'Baú Mensal',porHoras:true};
      if(/^kick-(diario|semanal|mensal)$/.test(id))return bauHorasObj(id);
      if(BAUS_RAR[id])return bauRaridade(id);
      var l=(bausLoja||BAUS_PADRAO).filter(function(x){return x.id===id})[0];
      return l||{id:id,nome:'Baú'};
    }
    // linha do banco -> prêmio no formato da roleta
    function premioDe(a){return MOEDAS.test(a.tipo)?{tipo:a.tipo,quantidade:a.quantidade,outfit:a.outfit,addon:a.addon}:{tipo:'item',item:a.tipo,quantidade:a.quantidade}}
    function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
    function mostrar(a){
      ocupado=true;
      var b=bauDe(a.bau_id),d=premioDe(a),dono={outfit:a.of_outfit||'citizen',sexo:a.of_sexo||'male',cores:a.of_cores||OF_PADRAO.cores,addons:Number(a.of_addons)||0,aura:a.of_aura};
      // a roleta desenha addons/auras no outfit de quem abriu
      ofMeu=Object.assign({},OF_PADRAO,dono);
      caixa.innerHTML='<div class="ov-card'+(b.raridade?' ov-rar-'+b.id:'')+'"><div class="ov-topo">'+
        auraEnvolve('<canvas class="ov-of" width="96" height="96" aria-hidden="true"></canvas>',dono.aura,'ov-of-aura')+
        '<div class="ov-txt"><b class="ov-nome">'+esc(a.nome)+'</b><span class="ov-acao">acabou de abrir '+(/^Chave/.test(b.nome)?'uma':'um')+'</span></div>'+
        '<div class="ov-bau">'+bauIco(b,true)+'<strong>'+esc(b.nome)+'</strong></div></div>'+
        '<div class="ov-palco"></div><div class="ov-ganhou" hidden></div></div>';
      var cv=caixa.querySelector('.ov-of');if(cv&&typeof ofDesenhar==='function')ofDesenhar(cv,{outfit:dono.outfit,sexo:dono.sexo,cores:dono.cores,addons:dono.addons,dir:2,pe:2});
      requestAnimationFrame(function(){caixa.classList.add('ov-on')});
      setTimeout(function(){
        rlGirar(b,d,function(){
          var l=rlLista(b),g=(l&&rlAchar(l,d))||d,res=caixa.querySelector('.ov-ganhou');
          res.innerHTML='Ganhou <b class="ov-cor-'+(g._cor||rlCor(g))+'">'+esc(rlNome(g))+'</b>';res.hidden=false;
          setTimeout(function(){caixa.classList.remove('ov-on');setTimeout(function(){caixa.innerHTML='';ocupado=false;proximo()},700)},g._cor==='dourado'?7000:4500);
        },false,caixa.querySelector('.ov-palco'),Number(a.roleta)||0);
      },900);
    }
    function proximo(){if(!ocupado&&fila.length)mostrar(fila.shift())}
    // 15/12: o OBS deixa o overlay aberto o dia todo. Só pergunta ao banco com a live no ar (confere no nosso servidor
    // de minuto em minuto, sem gastar o Supabase), e de 6 em 6 s (era 4). Quando a live volta, recomeça do zero.
    var noAr=true,arEm=0;
    function conferirAr(){arEm=Date.now();return fetch('/api/status',{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){var on=!!(j&&j.aoVivo);if(on&&!noAr)ultimo=null;noAr=on},function(){})}
    function perguntar(){
      if(Date.now()-arEm>=60000){conferirAr().then(perguntar);return}
      if(!noAr){setTimeout(perguntar,15000);return}
      sb.rpc('overlay_baus',{p_depois:ultimo||0}).then(function(r){
        var l=(r&&r.data)||[];
        // na primeira pergunta só marca onde parou (não repete o que foi aberto antes de ligar o overlay)
        if(ultimo===null){ultimo=l.length?l[l.length-1].id:0;return}
        l.forEach(function(a){if(a.id>ultimo){ultimo=a.id;fila.push(a)}});proximo();
      },function(){}).then(function(){setTimeout(perguntar,6000)});
    }
    if(TESTE){
      var EX=[{nome:'Fulano',bau_id:'prata',tipo:'gold_coins',quantidade:96000,of_outfit:'mage',of_sexo:'female',of_addons:3,of_aura:'fogo'},
        {nome:'Ciclano',bau_id:'semanal',tipo:'bau-raro',quantidade:1,of_outfit:'knight',of_sexo:'male',of_addons:1,of_aura:'gelo'},
        {nome:'Beltrano',bau_id:'lendario',tipo:'pacote-ferumbras-hat',quantidade:1,of_outfit:'summoner',of_sexo:'female',of_addons:2,of_aura:'lendario'}],n=0;
      var teste=function(){fila.push(Object.assign({id:++n},EX[(n-1)%EX.length]));proximo();setTimeout(teste,16000)};
      setTimeout(teste,1500);
    }else perguntar();
  })();
