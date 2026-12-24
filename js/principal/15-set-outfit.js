  // ===== Set outfit (igual ao outfitter do Tibia) =====
  // desenhos: outfit/<looktype>.png = 24 quadros de 64x64: [addon 0,1,2] x [norte, leste, sul, oeste] x [desenho, máscara de cor]
  var OUTFITS=[
    {id:'citizen',nome:'Citizen',m:128,f:136,g:'livre'},{id:'hunter',nome:'Hunter',m:129,f:137,g:'livre'},{id:'mage',nome:'Mage',m:130,f:138,g:'livre'},{id:'knight',nome:'Knight',m:131,f:139,g:'livre'},{id:'monk',nome:'Monk',m:1824,f:1825,g:'livre'},
    {id:'barbarian',nome:'Barbarian',m:143,f:147,g:'livre'},{id:'druid',nome:'Druid',m:144,f:148,g:'livre'},{id:'nobleman',nome:'Nobleman',m:132,f:140,g:'livre'},{id:'oriental',nome:'Oriental',m:146,f:150,g:'livre'},{id:'summoner',nome:'Summoner',m:133,f:141,g:'livre'},{id:'warrior',nome:'Warrior',m:134,f:142,g:'livre'},{id:'wizard',nome:'Wizard',m:145,f:149,g:'livre'},{id:'beggar',nome:'Beggar',m:153,f:157,g:'livre'},{id:'assassin',nome:'Assassin',m:152,f:156,g:'livre'},
    {id:'pirate',nome:'Pirate',m:151,f:155,g:'livre'},{id:'shaman',nome:'Shaman',m:154,f:158,g:'livre'},{id:'norseman',nome:'Norseman',m:251,f:252,g:'livre'},{id:'jester',nome:'Jester',m:273,f:270,g:'livre'},
    {id:'retro-knight',nome:'Retro Knight',m:970,f:971,g:'diario'},{id:'retro-citizen',nome:'Retro Citizen',m:974,f:975,g:'diario'},{id:'retro-warrior',nome:'Retro Warrior',m:962,f:963,g:'diario'},{id:'retro-summoner',nome:'Retro Summoner',m:964,f:965,g:'diario'},{id:'retro-hunter',nome:'Retro Hunter',m:972,f:973,g:'diario'},{id:'retro-mage',nome:'Retro Mage',m:968,f:969,g:'diario'},{id:'retro-nobleman',nome:'Retro Nobleman',m:966,f:967,g:'diario'},
    // 24/12 (supabase/bau-obsidiana.sql): saem no Baú de Obsidiana; +2,5% Cash e +2,5% EXP cada um completo
    {id:'brotherhood',nome:'Brotherhood',m:278,f:279,g:'obsidiana'},{id:'nightmare',nome:'Nightmare',m:268,f:269,g:'obsidiana'},
    {id:'golden',nome:'Golden Outfit',m:1210,f:1211,g:'twitch'},
    // 12/12 (supabase/divulgacao.sql): metas de divulgação (25/50/100 pessoas), já com os 2 addons; só aparecem pra quem ganhou
    {id:'recruiter',nome:'Recruiter',m:746,f:745,g:'twitch'},{id:'entrepreneur',nome:'Entrepreneur',m:472,f:471,g:'twitch'},{id:'royal-costume',nome:'Royal Costume',m:1457,f:1456,g:'twitch'}
    // 08/12: os 4 Bringers do Baú Semanal viraram as 4 auras (supabase/auras.sql)
  ];
  var OF_CORES=[0xFFFFFF,0xFFD4BF,0xFFE9BF,0xFFFFBF,0xE9FFBF,0xD4FFBF,0xBFFFBF,0xBFFFD4,0xBFFFE9,0xBFFFFF,0xBFE9FF,0xBFD4FF,0xBFBFFF,0xD4BFFF,0xE9BFFF,0xFFBFFF,0xFFBFE9,0xFFBFD4,0xFFBFBF,0xDADADA,0xBF9F8F,0xBFAF8F,0xBFBF8F,0xAFBF8F,0x9FBF8F,0x8FBF8F,0x8FBF9F,0x8FBFAF,0x8FBFBF,0x8FAFBF,0x8F9FBF,0x8F8FBF,0x9F8FBF,0xAF8FBF,0xBF8FBF,0xBF8FAF,0xBF8F9F,0xBF8F8F,0xB6B6B6,0xBF7F5F,0xBFAF8F,0xBFBF5F,0x9FBF5F,0x7FBF5F,0x5FBF5F,0x5FBF7F,0x5FBF9F,0x5FBFBF,0x5F9FBF,0x5F7FBF,0x5F5FBF,0x7F5FBF,0x9F5FBF,0xBF5FBF,0xBF5F9F,0xBF5F7F,0xBF5F5F,0x919191,0xBF6A3F,0xBF943F,0xBFBF3F,0x94BF3F,0x6ABF3F,0x3FBF3F,0x3FBF6A,0x3FBF94,0x3FBFBF,0x3F94BF,0x3F6ABF,0x3F3FBF,0x6A3FBF,0x943FBF,0xBF3FBF,0xBF3F94,0xBF3F6A,0xBF3F3F,0x6D6D6D,0xFF5500,0xFFAA00,0xFFFF00,0xAAFF00,0x54FF00,0x00FF00,0x00FF54,0x00FFAA,0x00FFFF,0x00A9FF,0x0055FF,0x0000FF,0x5500FF,0xA900FF,0xFE00FF,0xFF00AA,0xFF0055,0xFF0000,0x484848,0xBF3F00,0xBF7F00,0xBFBF00,0x7FBF00,0x3FBF00,0x00BF00,0x00BF3F,0x00BF7F,0x00BFBF,0x007FBF,0x003FBF,0x0000BF,0x3F00BF,0x7F00BF,0xBF00BF,0xBF007F,0xBF003F,0xBF0000,0x242424,0x7F2A00,0x7F5500,0x7F7F00,0x557F00,0x2A7F00,0x007F00,0x007F2A,0x007F55,0x007F7F,0x00547F,0x002A7F,0x00007F,0x2A007F,0x54007F,0x7F007F,0x7F0055,0x7F002A,0x7F0000];
  var OF_PADRAO={outfit:'citizen',sexo:'male',cores:[78,69,58,76],addons:0,aura:null};
  var ofMeu=Object.assign({},OF_PADRAO),ofEdit=null,ofDir=2,ofParte=0,ofSub=false,ofGanhos={},ofImgs={},ofAuras={},ofTab='outfits';
  function ofAchar(id){for(var i=0;i<OUTFITS.length;i++)if(OUTFITS[i].id===id)return OUTFITS[i];return OUTFITS[0]}
  function ofImg(lt,cb){
    var o=ofImgs[lt];
    if(!o){o=ofImgs[lt]={pronta:false,esperando:[],img:new Image()};o.img.onload=function(){o.caixa=ofCaixa(o.img);o.pronta=true;o.esperando.forEach(function(f){f()});o.esperando=[]};o.img.src='outfit/'+lt+'.png'}
    if(o.pronta)cb(o.img,o.caixa);else o.esperando.push(function(){cb(o.img,o.caixa)});
  }
  // pedaço do quadro onde o personagem aparece (somando os 4 lados e os addons), pra deixar ele centralizado
  function ofCaixa(img){
    var c=document.createElement('canvas');c.width=img.width;c.height=64;var x=c.getContext('2d');x.drawImage(img,0,0);var d=x.getImageData(0,0,img.width,64).data,w=img.width,x0=64,y0=64,x1=0,y1=0;
    for(var y=0;y<64;y++)for(var xx=0;xx<w;xx++){if((xx>>6)%2)continue;if(d[(y*w+xx)*4+3]){var fx=xx&63;if(fx<x0)x0=fx;if(fx>x1)x1=fx;if(y<y0)y0=y;if(y>y1)y1=y}}
    return{dx:Math.round(32-(x0+x1+1)/2),dy:Math.round(32-(y0+y1+1)/2)};
  }
  var ofTmp=document.createElement('canvas');ofTmp.width=ofTmp.height=64;var ofTmpC=ofTmp.getContext('2d',{willReadFrequently:true});
  var ofJunta=document.createElement('canvas');ofJunta.width=ofJunta.height=64;var ofJuntaC=ofJunta.getContext('2d',{willReadFrequently:true});
  // desenha o outfit no canvas (64x64): camada base + addons, depois pinta pela máscara (amarelo=cabeça, vermelho=corpo, verde=pernas, azul=pés)
  function ofDesenhar(canvas,o){
    var info=ofAchar(o.outfit),lt=o.sexo==='female'?info.f:info.m,dir=o.dir==null?2:o.dir;
    if(!lt)return ofSemDesenho(canvas,info);
    ofImg(lt,function(img,cx){
      var cam=[0];if(o.addons&1)cam.push(1);if(o.addons&2)cam.push(2);
      // cada camada (corpo, addon 1, addon 2) é pintada só pela própria máscara e depois empilhada:
      // assim um addon sem cor (ex.: cajado azul do Mage) não pega a cor da roupa que fica embaixo dele
      var cs=o.cores.map(function(c){var v=OF_CORES[c]||0;return[v>>16&255,v>>8&255,v&255]});
      var jc=ofJuntaC;jc.clearRect(0,0,64,64);
      cam.forEach(function(a){
        ofTmpC.clearRect(0,0,64,64);ofTmpC.drawImage(img,((a*4+dir)*2+1)*64,0,64,64,0,0,64,64);var mas=ofTmpC.getImageData(0,0,64,64).data;
        ofTmpC.clearRect(0,0,64,64);ofTmpC.drawImage(img,((a*4+dir)*2)*64,0,64,64,0,0,64,64);var cam1=ofTmpC.getImageData(0,0,64,64),q=cam1.data;
        for(var i=0;i<mas.length;i+=4){
          if(!mas[i+3]||!q[i+3])continue;var r=mas[i]>127,g=mas[i+1]>127,b=mas[i+2]>127,k=-1;
          if(r&&g&&!b)k=0;else if(r&&!g&&!b)k=1;else if(!r&&g&&!b)k=2;else if(!r&&!g&&b)k=3;
          if(k<0)continue;var c=cs[k];q[i]=q[i]*c[0]/255;q[i+1]=q[i+1]*c[1]/255;q[i+2]=q[i+2]*c[2]/255;
        }
        ofTmpC.putImageData(cam1,0,0);jc.drawImage(ofTmp,0,0);
      });
      var base=jc.getImageData(0,0,64,64),px=base.data;
      var ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
      if(o.centrar){
        // quadro da Minha conta: recorta só o personagem e põe bem no meio, no maior tamanho que couber
        var x0=64,y0=64,x1=-1,y1=-1;for(var p=0;p<px.length;p+=4){if(px[p+3]){var q=p>>2,xx=q&63,yy=q>>6;if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(yy<y0)y0=yy;if(yy>y1)y1=yy}}
        if(x1<0)return;var w=x1-x0+1,hh=y1-y0+1,W=canvas.width,esc=Math.max(1,Math.floor((W-8)/Math.max(w,hh)));
        ofTmpC.clearRect(0,0,64,64);ofTmpC.putImageData(base,0,0);ctx.imageSmoothingEnabled=false;
        ctx.drawImage(ofTmp,x0,y0,w,hh,Math.round((W-w*esc)/2),Math.round((canvas.height-hh*esc)/2),w*esc,hh*esc);return;
      }
      if(o.pe){
        // pódio dos Rankings: tamanho fixo (o.esc), pés encostados embaixo e personagem no meio
        var a0=64,a1=-1,b1=-1;for(var p2=0;p2<px.length;p2+=4){if(px[p2+3]){var q2=p2>>2,x2=q2&63,y2=q2>>6;if(x2<a0)a0=x2;if(x2>a1)a1=x2;if(y2>b1)b1=y2}}
        if(a1<0)return;var e=o.pe;ofTmpC.clearRect(0,0,64,64);ofTmpC.putImageData(base,0,0);ctx.imageSmoothingEnabled=false;
        ctx.drawImage(ofTmp,0,0,64,b1+1,Math.round(canvas.width/2-(a0+a1+1)/2*e),canvas.height-(b1+1)*e,64*e,(b1+1)*e);return;
      }
      ctx.putImageData(base,cx.dx,cx.dy);
    });
  }
  // outfit que ainda não tem desenho: esfera brilhante na cor do elemento
  function ofSemDesenho(canvas,info){
    var ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,r=Math.min(W,H)*.3,cx=W/2,cy=H/2,c=info.cor||'#c13cff';
    ctx.clearRect(0,0,W,H);var g=ctx.createRadialGradient(cx-r*.3,cy-r*.35,r*.1,cx,cy,r*1.5);g.addColorStop(0,'#fff');g.addColorStop(.25,c);g.addColorStop(.7,c+'55');g.addColorStop(1,c+'00');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r*1.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.9)';ctx.font='bold '+Math.round(r*.9)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✦',cx,cy+1);
  }
  function ofPodeOutfit(id){var i=ofAchar(id);return i.g==='livre'||(i.g==='sub'&&ofSub)||!!(ofGanhos[id]&&ofGanhos[id].tem)}
  function ofAddonsDe(id,sexo){var a=(ofGanhos[id]&&ofGanhos[id].addons)||0;return (a&3)|((a>>(sexo==='female'?4:2))&3)} // 1/2 valem nos dois sexos; 4/8 só male; 16/32 só female (Ferumbras' Hat)
  function ofMostrarMeu(){
    var o=ofMeu;if(!ofPodeOutfit(o.outfit))o=Object.assign({},o,{outfit:'citizen',addons:0});
    o=Object.assign({},o,{addons:o.addons&ofAddonsDe(o.outfit,o.sexo)});
    ofDesenhar($('of-mini'),Object.assign({centrar:true},o));$('of-mini-nome').textContent=ofAchar(o.outfit).nome;
    // aura escolhida: em volta do Meu outfit e da foto da Minha conta
    auraPor($('of-mini').parentNode,ofMeu.aura);auraPor(document.querySelector('.mc-foto-box'),ofMeu.aura);
    gwDesenharVocs();cfDesenharOutfits();
  }
  // Página inicial > Outfits e bônus: Hunter, Assassin e Mage completos nas cores da conta (sempre male: o bônus de 10%/5% é do Mage Male); sem login fica a imagem roxa
  function cfDesenharOutfits(){
    [].forEach.call(document.querySelectorAll('[data-cf-of]'),function(cv){
      cv.hidden=!usuario;cv.parentNode.classList.toggle('cf-of-conta',!!usuario);
      // brilho de trás na cor da roupa da pessoa (cor muito escura fica no roxo, senão não aparece)
      var c=usuario?OF_CORES[ofMeu.cores[1]]||0:0,forte=Math.max(c>>16&255,c>>8&255,c&255)>90;
      if(forte)cv.parentNode.style.setProperty('--br','#'+('00000'+c.toString(16)).slice(-6));else cv.parentNode.style.removeProperty('--br');
      if(usuario)ofDesenhar(cv,{outfit:cv.dataset.cfOf,sexo:'male',cores:ofMeu.cores,addons:3,centrar:true});
    });
  }
  // Guias > Wheel of Destiny e páginas de hunt (#pvp-h-<hunt>): outfits das 5 vocações com os 2 addons, nas cores e no sexo do outfit da conta (sem login: roxo)
  var GW_OUTFIT={knight:'knight',paladin:'hunter',sorcerer:'mage',druid:'druid',monk:'monk'},GW_SEM_LOGIN=[95,90,90,90];
  function gwDesenharVocs(){
    if(!/^#(guia-wheel|pvp-h-[\w-]+)$/.test(location.hash))return;
    [].forEach.call(document.querySelectorAll(location.hash+' [data-gw-of]'),function(cv){ofDesenhar(cv,{outfit:GW_OUTFIT[cv.dataset.gwOf],sexo:ofMeu.sexo,cores:usuario?ofMeu.cores:GW_SEM_LOGIN,addons:3,centrar:true})});
  }
  window.addEventListener('hashchange',gwDesenharVocs);
  function outfitDoPerfil(p){
    ofMeu={outfit:p.outfit||'citizen',sexo:p.outfit_sexo==='female'?'female':'male',cores:(p.outfit_cores&&p.outfit_cores.length===4)?p.outfit_cores.slice():OF_PADRAO.cores.slice(),addons:p.outfit_addons||0,aura:auraDe(p.aura)?p.aura:null};
    ofMostrarMeu();
  }
  // Bônus das outfits completas (Addon 1 + Addon 2), 07/12, supabase/bonus-outfits.sql: tabela outfit_bonus e meus_bonus_outfits()
  var ofBonusTab={},ofBonusAtivos={};
  function ofPct(n){return '+'+Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%'}
  function ofTxtBonus(b){var t=[];if(Number(b.cash)>0)t.push(ofPct(b.cash)+' Cash');if(Number(b.exp)>0)t.push(ofPct(b.exp)+' EXP');return t.join(' · ')}
  function ofMostrarBonus(){
    var el=$('mc-bonus'),nomes=Object.keys(ofBonusAtivos).map(function(k){return ofBonusAtivos[k].nome});
    var c=0,x=0;Object.keys(ofBonusAtivos).forEach(function(k){c+=Number(ofBonusAtivos[k].cash)||0;x+=Number(ofBonusAtivos[k].exp)||0});
    // Minha conta > Meu outfit: só o total, outfits completos + auras somados; à direita do "Bônus:", Cash em cima e EXP embaixo, alinhados (24/12)
    $('mc-bonus-v').innerHTML=[[c,'Cash'],[x,'EXP']].map(function(v){return '<span><b>'+(ofPct(v[0]))+'</b> '+v[1]+'</span>'}).join('');el.title=nomes.length?'A cada 10 min de live. Outfits completos e auras: '+nomes.join(', '):'';
  }
  // tabela de bônus de cada outfit (pública: a janela de prêmios dos baús também usa, mesmo sem login).
  // so_outfit (15/12, supabase/bonus-auras-outfits.sql) = vale só de ter o outfit (Retros, que não têm addon)
  var ofBonusLido=false;
  function carregarBonusTab(cb){
    function por(r){if(r.error||!r.data)return false;ofBonusTab={};r.data.forEach(function(b){ofBonusTab[b.outfit+'|'+(b.sexo||'')]={sexo:b.sexo,cash:b.cash_pct,exp:b.exp_pct,so:!!b.so_outfit}});ofBonusLido=true;if(cb)cb();return true}
    if(ofBonusLido){if(cb)cb();return}
    guardado('outfit_bonus',60,function(){return sb.from('outfit_bonus').select('outfit,sexo,cash_pct,exp_pct,so_outfit')}).then(function(r){if(!por(r))sb.from('outfit_bonus').select('outfit,sexo,cash_pct,exp_pct').then(por)});
  }
  function carregarBonusOutfits(){
    carregarBonusTab(function(){if(ofJanela.open)ofDesenharJanela()});
    sb.rpc('meus_bonus_outfits').then(function(r){var d=r.data;if(!d||!d.ok)return;ofBonusAtivos={};(d.lista||[]).forEach(function(b){ofBonusAtivos[b.outfit]=b});ofMostrarBonus();if(ofJanela.open)ofDesenharJanela();bnDesenhar()});
  }
  // Janela "Ver meus bônus" (Set outfit): só os outfits completos que a pessoa tem aplicados na conta (mesma conta do banco: meus_bonus_outfits)
  var bnJanela=$('bonus-janela');
  function bnDesenhar(){
    if(!bnJanela||!bnJanela.open)return;
    var l=Object.keys(ofBonusAtivos).map(function(k){return ofBonusAtivos[k]}),c=0,x=0;
    l.forEach(function(b){c+=Number(b.cash)||0;x+=Number(b.exp)||0});
    $('bn-total').hidden=!l.length;$('bn-total').innerHTML='<small>Total dos outfits e auras</small><b>'+(ofTxtBonus({cash:c,exp:x})||'+0%')+'</b><span>a cada 10 min de live</span>';
    if(!l.length){$('bn-lista').innerHTML='<li class="bn-vazio">Você ainda não tem nenhum outfit completo. Quando aplicar o Addon 1 e o Addon 2 do mesmo outfit (eles saem nos baús e nos drops do chat), o bônus dele aparece aqui.</li>';return}
    $('bn-lista').innerHTML=l.map(function(b,i){var sx=b.sexo?' ('+(b.sexo==='female'?'Female':'Male')+')':'',v=[];
      if(Number(b.cash)>0)v.push('<span class="bn-v"><span class="rc gc" aria-hidden="true"></span>'+ofPct(b.cash)+' de Cash</span>');
      if(Number(b.exp)>0)v.push('<span class="bn-v"><span class="ico-xp" aria-hidden="true"></span>'+ofPct(b.exp)+' de EXP</span>');
      return '<li><span class="of-palco bn-palco'+(b.aura?auraCls(b.aura):'')+'"><canvas width="64" height="64" data-bn="'+i+'" aria-hidden="true"></canvas></span><div><b>'+(b.nome||ofAchar(b.outfit).nome)+'</b><small>'+(b.aura?'Aura aplicada na conta':'Addon 1 + Addon 2'+sx)+'</small><p>'+v.join('')+'</p></div></li>'}).join('');
    l.forEach(function(b,i){var cv=$('bn-lista').querySelector('[data-bn="'+i+'"]');if(cv&&b.aura)ofDesenhar(cv,{outfit:ofMeu.outfit,sexo:ofMeu.sexo,cores:ofMeu.cores,addons:ofMeu.addons&ofAddonsDe(ofMeu.outfit,ofMeu.sexo),centrar:true});else if(cv)ofDesenhar(cv,{outfit:b.outfit,sexo:b.sexo||ofMeu.sexo,cores:ofMeu.cores,addons:3,centrar:true})});
  }
  function abrirBonus(){
    if(!usuario)return login();
    $('bn-lista').innerHTML='<li class="bn-vazio">Carregando…</li>';$('bn-total').hidden=true;
    if(bnJanela.showModal)bnJanela.showModal();else bnJanela.setAttribute('open','');
    sb.rpc('meus_bonus_outfits').then(function(r){var d=r.data;if(d&&d.ok){ofBonusAtivos={};(d.lista||[]).forEach(function(b){ofBonusAtivos[b.outfit]=b});ofMostrarBonus()}bnDesenhar()},function(){bnDesenhar()});
  }
  function fecharBonus(){if(bnJanela.close)bnJanela.close();else bnJanela.removeAttribute('open')}
  $('of-ver-bonus').addEventListener('click',abrirBonus);$('bn-fechar').addEventListener('click',fecharBonus);
  bnJanela.addEventListener('click',function(e){if(e.target===bnJanela)fecharBonus()});
  function carregarMeusOutfits(){
    sb.rpc('meus_outfits').then(function(r){
      var d=r.data;if(!d||!d.ok)return;ofSub=!!d.sub;ofGanhos={};(d.ganhos||[]).forEach(function(x){ofGanhos[x.outfit]=x});
      ofMostrarMeu();if(ofJanela.open)ofDesenharJanela();ivDesenhar();
    });
    carregarBonusOutfits();carregarMinhasAuras();
  }
  // auras que a pessoa já aplicou na conta (filtra pelo próprio id)
  function carregarMinhasAuras(){
    if(!usuario)return;
    sb.from('perfil_auras').select('aura').eq('perfil_id',usuario.id).then(function(r){if(r.error||!r.data)return;ofAuras={};r.data.forEach(function(x){ofAuras[x.aura]=true});if(ofJanela.open)ofDesenharJanela();ivDesenhar()});
  }
  function outfitSair(){if(ivJanela&&ivJanela.open)ivFechar();ofMeu=Object.assign({},OF_PADRAO,{cores:OF_PADRAO.cores.slice()});ofSub=false;ofGanhos={};ofAuras={};ofBonusAtivos={};ofMostrarBonus();ofMostrarMeu()}
  var ofJanela=$('outfit-janela');
  // monta a paleta (19 colunas x 7 linhas, igual ao Tibia)
  (function(){var box=$('of-cores'),h='';for(var i=0;i<OF_CORES.length;i++){h+='<button type="button" data-cor="'+i+'" style="background:#'+('00000'+OF_CORES[i].toString(16)).slice(-6)+'" aria-label="Cor '+i+'"></button>'}box.innerHTML=h})();
  function ofHex(c){return '#'+('00000'+OF_CORES[c].toString(16)).slice(-6)}
  function ofDesenharJanela(){
    var e=ofEdit,pode=ofAddonsDe(e.outfit,e.sexo),outro=ofAddonsDe(e.outfit,e.sexo==='male'?'female':'male');
    ofDesenhar($('of-tela'),Object.assign({dir:ofDir},e));$('of-nome').textContent=ofAchar(e.outfit).nome;auraPor($('of-tela').parentNode,e.aura);
    [].forEach.call(ofJanela.querySelectorAll('[data-of-tab]'),function(b){var on=b.dataset.ofTab===ofTab;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});
    $('of-lista').hidden=ofTab!=='outfits';$('of-auras').hidden=ofTab!=='auras';$('of-n-auras').textContent=Object.keys(ofAuras).length;
    if(ofTab==='auras')ofDesenharAuras();
    [].forEach.call(ofJanela.querySelectorAll('[data-sexo]'),function(b){b.classList.toggle('ativo',b.dataset.sexo===e.sexo)});
    [1,2].forEach(function(n){var bit=n,tem=!!(pode&bit),cx=$('of-a'+n);cx.disabled=!tem;cx.checked=tem&&!!(e.addons&bit);$('of-a'+n+'-box').classList.toggle('trava',!tem);$('of-a'+n+'-trava').hidden=tem;$('of-a'+n+'-box').title=tem?'':(outro&bit)?'Esse addon é só no '+(e.sexo==='male'?'Female':'Male'):'Você ainda não conquistou esse addon'});
    $('of-addon-dica').hidden=!(outro&~pode);$('of-addon-dica').textContent=(outro&~pode)?'O addon '+((outro&~pode)&2?2:1)+' do '+ofAchar(e.outfit).nome+' que você ganhou é só no '+(e.sexo==='male'?'Female':'Male')+'. Troque pra '+(e.sexo==='male'?'Female':'Male')+' pra usar.':'';
    [].forEach.call(ofJanela.querySelectorAll('[data-parte]'),function(b){var p=+b.dataset.parte;b.classList.toggle('ativo',p===ofParte);b.querySelector('i').style.background=ofHex(e.cores[p])});
    [].forEach.call($('of-cores').children,function(b){b.classList.toggle('ativo',+b.dataset.cor===e.cores[ofParte])});
    var lista=$('of-lista'),h='',grupos=[['livre','Liberados',''],['diario','Saem no Baú Diário',''],['obsidiana','Saem no Baú de Obsidiana',''],['twitch','Especiais','']];
    grupos.forEach(function(g){
      // 07/12: o Golden Outfit não sai mais em baú nenhum (Baú da Twitch acabou); só aparece pra quem já tem
      if(g[0]==='twitch'&&!OUTFITS.some(function(o){return o.g==='twitch'&&o.m&&ofPodeOutfit(o.id)}))return;
      h+='<p class="of-grupo">'+g[1]+' <span>'+g[2]+'</span></p><div class="of-itens">';
      OUTFITS.forEach(function(o){if(o.g!==g[0]||!o.m)return;var ok=ofPodeOutfit(o.id);if(o.g==='twitch'&&!ok)return;
        h+='<button type="button" class="of-item'+(o.id===e.outfit?' ativo':'')+(ok?'':' trava')+'" data-outfit="'+o.id+'"'+(ok?'':' aria-disabled="true"')+'><canvas width="64" height="64"></canvas><span>'+o.nome+'</span>'+(ok?'':'<b aria-hidden="true">🔒</b>')+'</button>'});
      h+='</div>';
    });
    lista.innerHTML=h;
    [].forEach.call(lista.querySelectorAll('.of-item'),function(b){ofDesenhar(b.querySelector('canvas'),{outfit:b.dataset.outfit,sexo:e.sexo,cores:e.cores,addons:ofAddonsDe(b.dataset.outfit,e.sexo)})});
  }
  // aba Auras: Nenhuma + as 4 (as que a pessoa não tem ficam com cadeado)
  function ofDesenharAuras(){
    var e=ofEdit,h='<div class="au-itens">';
    h+='<button type="button" class="au-item'+(!e.aura?' ativo':'')+'" data-aura=""><span class="au-quadro au-nenhuma" aria-hidden="true">∅</span><span>Nenhuma</span></button>';
    AURAS.forEach(function(a){var ok=!!ofAuras[a.id];
      h+='<button type="button" class="au-item'+(e.aura===a.id?' ativo':'')+(ok?'':' trava')+'" data-aura="'+a.id+'"'+(ok?'':' aria-disabled="true"')+'><span class="au-quadro'+auraCls(a.id)+'"><canvas width="64" height="64"></canvas></span><span>'+a.nome+'</span>'+(ok?'':'<b aria-hidden="true">🔒</b>')+'</button>'});
    h+='</div><p class="au-dica">A aura fica em volta da sua foto e do seu outfit, aqui na Minha conta e nos Rankings. As auras saem nos baús (passe o mouse em cima pra ver o bônus e onde sai): depois de ganhar, aplique pelo Inventário. As auras dos Baús da Loja (Pedra a Obsidiana) também dão bônus de Cash/EXP enquanto estiverem na sua conta.</p>';
    $('of-auras').innerHTML=h;
    [].forEach.call($('of-auras').querySelectorAll('.au-quadro canvas'),function(cv){ofDesenhar(cv,{outfit:e.outfit,sexo:e.sexo,cores:e.cores,addons:e.addons,centrar:true})});
  }
  // 24/12: caixinha "Bônus" que aparece na hora ao passar o mouse (ou tocar, no celular) em cima de um outfit ou aura
  var ofDica=document.createElement('div');ofDica.className='of-bdica';ofDica.setAttribute('role','tooltip');ofDica.hidden=true;ofJanela.appendChild(ofDica);
  // [bônus, observação]: a observação diz quando vale e, no que está com cadeado, onde sai
  function ofDicaTxt(b){
    if(b.dataset.aura)return [auraBonusTxt(b.dataset.aura),ofAuras[b.dataset.aura]?'':auraOnde(b.dataset.aura).replace(/ \(.*\)$/,'')];
    var id=b.dataset.outfit,o=ofAchar(id),sx=ofEdit.sexo,bn=ofBonusTab[id+'|'+sx]||ofBonusTab[id+'|'],outro=ofBonusTab[id+'|'+(sx==='male'?'female':'male')],ob=[];
    if(bn&&!bn.so)ob.push('Com o Addon 1 e o Addon 2');
    if(!bn&&outro)ob.push('No '+(sx==='male'?'Female':'Male')+' completo: '+ofTxtBonus(outro));
    if(!ofPodeOutfit(id))ob.push(o.g==='diario'?'Sai no Baú Diário':o.g==='obsidiana'?'Os addons saem no Baú de Obsidiana':'');
    return [bn?ofTxtBonus(bn):'',ob.filter(Boolean).join('<br>')];
  }
  function ofDicaSumir(){ofDica.hidden=true}
  function ofDicaMostrar(ev){ofDicaEm(ev.target.closest('[data-outfit],[data-aura]'))}
  function ofDicaEm(b){
    if(!b||!ofEdit||b.dataset.aura===''||(b.dataset.outfit&&!ofBonusLido))return ofDicaSumir();
    var t=ofDicaTxt(b);ofDica.innerHTML='<small>Bônus</small><b>'+(t[0]||'Sem bônus')+'</b>'+(t[1]?'<span>'+t[1]+'</span>':'');
    ofDica.hidden=false;ofDica.style.left=ofDica.style.top='0px';
    var q=b.getBoundingClientRect(),z=ofDica.getBoundingClientRect(),x=q.left+q.width/2-z.width/2,y=q.top-z.height-8;
    x=Math.max(8,Math.min(x,document.documentElement.clientWidth-z.width-8));if(y<8)y=q.bottom+8;
    ofDica.style.left=x-z.left+'px';ofDica.style.top=y-z.top+'px';
  }
  ['of-lista','of-auras'].forEach(function(id){var l=$(id);l.addEventListener('pointerover',function(ev){if(ev.pointerType!=='touch')ofDicaMostrar(ev)});l.addEventListener('focusin',ofDicaMostrar);l.addEventListener('pointerleave',function(ev){if(ev.pointerType!=='touch')ofDicaSumir()});l.addEventListener('focusout',ofDicaSumir);l.addEventListener('scroll',ofDicaSumir)});
  ofJanela.addEventListener('scroll',ofDicaSumir);ofJanela.addEventListener('close',ofDicaSumir);
  function abrirOutfit(){
    if(!usuario)return login();
    var o=ofMeu;ofEdit={outfit:ofPodeOutfit(o.outfit)?o.outfit:'citizen',sexo:o.sexo,cores:o.cores.slice(),addons:0,aura:o.aura||null};
    ofEdit.addons=ofAddonsDe(ofEdit.outfit,ofEdit.sexo);ofDir=2;ofParte=0;$('of-erro').textContent='';$('of-salvar').disabled=false;
    ofDesenharJanela();ofJanela.showModal();
  }
  $('of-abrir').addEventListener('click',abrirOutfit);
  $('of-cancelar').addEventListener('click',function(){ofJanela.close()});
  $('of-girar-e').addEventListener('click',function(){ofDir=(ofDir+1)%4;ofDesenharJanela()});
  $('of-girar-d').addEventListener('click',function(){ofDir=(ofDir+3)%4;ofDesenharJanela()});
  ofJanela.addEventListener('click',function(ev){
    var b=ev.target.closest('button');if(!b||!ofEdit)return;
    if(b.dataset.ofTab){ofTab=b.dataset.ofTab;ofDesenharJanela();return}
    if(b.dataset.aura!=null){var au=b.dataset.aura||null;
      if(au&&!ofAuras[au])return; // aura que a pessoa não tem: sem mensagem (pedido 24/12); onde sai aparece ao passar o mouse
      $('of-erro').textContent='';ofEdit.aura=au;ofDesenharJanela();return}
    if(b.dataset.sexo){ofEdit.sexo=b.dataset.sexo;ofEdit.addons=ofAddonsDe(ofEdit.outfit,ofEdit.sexo);ofDesenharJanela()}
    else if(b.dataset.parte!=null){ofParte=+b.dataset.parte;ofDesenharJanela()}
    else if(b.dataset.cor!=null){ofEdit.cores[ofParte]=+b.dataset.cor;ofDesenharJanela()}
    else if(b.dataset.outfit){
      if(!ofPodeOutfit(b.dataset.outfit)){var o=ofAchar(b.dataset.outfit);$('of-erro').textContent=o.g==='twitch'?'O '+o.nome+' sai no Baú da Twitch (Lendário). O baú e a chave vêm nas recompensas diárias de dezembro.':o.g==='diario'?'O '+o.nome+' sai no Baú Diário (Lendário). Abra o seu na página Baús!':o.g==='sub'?'O '+o.nome+' é só para subs do canal. Se você é sub, assista uma live com a extensão ligada que ele libera sozinho.':'O '+o.nome+' ainda vai poder ser conquistado no site. Em breve!';return}
      $('of-erro').textContent='';ofEdit.outfit=b.dataset.outfit;ofEdit.addons=ofAddonsDe(ofEdit.outfit,ofEdit.sexo);ofDesenharJanela();
    }
  });
  // o clique redesenha a lista: mostra a caixinha de novo em cima do mesmo item (no celular é o toque que mostra)
  ofJanela.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-outfit],[data-aura]');if(!b)return ofDicaSumir();
    ofDicaEm(ofJanela.querySelector(b.dataset.outfit?'[data-outfit="'+b.dataset.outfit+'"]':'[data-aura="'+b.dataset.aura+'"]'));
  });
  [1,2].forEach(function(n){$('of-a'+n).addEventListener('change',function(){if(!ofEdit)return;if(this.checked)ofEdit.addons|=n;else ofEdit.addons&=~n;ofDesenharJanela()})});
  $('of-salvar').addEventListener('click',function(){
    var e=ofEdit,bt=this;bt.disabled=true;$('of-erro').textContent='';
    sb.rpc('salvar_outfit',{p_outfit:e.outfit,p_sexo:e.sexo,p_cores:e.cores,p_addons:e.addons}).then(function(r){
      if(r.error)throw r.error;if(!r.data||!r.data.ok){$('of-erro').textContent=(r.data&&r.data.erro)||'Não deu pra salvar agora. Tente de novo.';return}
      ofMeu={outfit:e.outfit,sexo:e.sexo,cores:e.cores.slice(),addons:e.addons,aura:ofMeu.aura};
      if((e.aura||null)===(ofMeu.aura||null)){ofMostrarMeu();ofJanela.close();return}
      // a aura é salva separada (salvar_aura, supabase/auras.sql)
      return sb.rpc('salvar_aura',{p_aura:e.aura||null}).then(function(r2){
        ofMostrarMeu();
        if(r2.error){$('of-erro').textContent=/salvar_aura|function|schema/i.test(r2.error.message||'')?'O outfit foi salvo. As auras ainda estão sendo preparadas: tente de novo mais tarde.':'O outfit foi salvo, mas a aura não. Tente de novo.';return}
        if(!r2.data||!r2.data.ok){$('of-erro').textContent='O outfit foi salvo, mas a aura não: '+((r2.data&&r2.data.erro)||'tente de novo.');return}
        ofMeu.aura=e.aura||null;ofMostrarMeu();rkRecarregar();ofJanela.close();
      });
    }).catch(function(){$('of-erro').textContent='Não deu pra salvar agora. Tente de novo.'}).finally(function(){bt.disabled=false});
  });
  ofMostrarMeu();

