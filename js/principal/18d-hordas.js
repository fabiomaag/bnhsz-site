  /* ===== 21/12 Games > Hordas (#hordas) =====
     Jogo de sobreviver às hordas (gênero "survivors"), original do BNH, com desenhos do Tibia:
     - chão: grama do Tibia (hordas/grama.png, 5 variações de 32x32);
     - personagem: o outfit e os addons da Minha conta (ofMeu, do 15-set-outfit), andando com os quadros de
       outfit-andar/<looktype>.png (linhas = addon*4 + direção N/L/S/O, colunas = passo*2 + [desenho, máscara]);
     - monstros: hordas/monstros.png (uma linha por monstro, 8 quadros de 64x64, na ordem de HD_MON);
     - magias/flechas: hordas/efeitos.png (efeitos e mísseis do cliente do Tibia, linhas em HD_EF/HD_MI).
     Começa escolhendo a vocação (Knight, Paladin, Sorcerer, Druid). A cada level: 3 opções de magia/melhoria da vocação.
     Os monstros entram em ordem (mais fracos primeiro); a cada minuto vem uma horda; aos 10 min (e a cada 5 depois) um Demon.
     Por enquanto só diversão: recorde guardado no navegador (localStorage bnh-hordas-rec). */
  var HD_T=32,HD_VW=17,HD_VH=12;// tela = 17x12 sqm
  // [arquivo, nome, vida, velocidade (sqm/s), dano, exp, entra aos (s), raio, quadros]
  var HD_MON=[
    ['rat','Rat',8,1.6,2,2,0,10,8],['cave-rat','Cave Rat',12,1.7,3,3,20,10,8],['snake','Snake',14,1.4,3,3,45,10,8],
    ['wolf','Wolf',18,2.2,4,4,70,11,8],['bug','Bug',20,1.8,4,4,100,10,8],['troll','Troll',30,1.7,5,5,130,12,8],
    ['orc','Orc',40,1.8,6,6,160,12,8],['rotworm','Rotworm',50,1.3,7,7,200,12,8],['skeleton','Skeleton',55,1.8,7,8,240,12,8],
    ['orc-warrior','Orc Warrior',80,1.9,9,10,280,12,8],['minotaur','Minotaur',90,1.9,10,11,330,12,8],['amazon','Amazon',100,2,11,12,380,12,8],
    ['ghoul','Ghoul',120,1.6,12,14,430,12,8],['dwarf-guard','Dwarf Guard',180,1.8,14,17,480,12,8],['cyclops','Cyclops',240,1.7,18,20,540,18,8],
    ['orc-berserker','Orc Berserker',220,2.4,18,21,600,12,8],['necromancer','Necromancer',300,1.8,20,24,660,12,8],['giant-spider','Giant Spider',500,2,28,30,720,18,8],
    ['dragon','Dragon',600,1.6,32,34,780,18,8],['hero','Hero',650,2,34,36,840,12,2],['warlock','Warlock',800,1.7,38,42,900,12,8],
    ['dragon-lord','Dragon Lord',1000,1.8,44,50,960,18,8],['hydra','Hydra',1200,1.7,48,56,1020,18,8],['behemoth','Behemoth',1500,2,56,64,1080,18,8],
    ['demon','Demon',3000,1.5,60,600,-1,18,8]
  ];
  var HD_DEMON=HD_MON.length-1;
  // efeitos: [linha no efeitos.png, quadros]; mísseis: linha (9 direções, a do meio vazia)
  var HD_EF={sangue:[0,6],puff:[1,8],bloq:[2,9],explo:[3,8],fogoArea:[4,14],golpe:[5,8],cura:[6,22],fogo:[7,9],santo:[8,7],geloArea:[9,17],gelo:[10,12],terra:[11,12],energia:[12,17],veneno:[13,12]};
  var HD_MI={lanca:14,virote:15,flecha:16,fogo:17,energia:18,gelo:19,terra:20,santo:21};
  // cor do número de dano (igual ao Tibia: cada elemento uma cor)
  var HD_COR={fisico:'#ff3b3b',fogo:'#ff9a1f',energia:'#d070ff',gelo:'#7fe7ff',terra:'#5cff5c',santo:'#ffe14d'};
  var HD_VOC={
    knight:{nome:'Knight',vida:220,porLv:20,ini:'kn-golpe',desc:'Muita vida e golpes corpo a corpo em volta de você.',ico:['e','golpe']},
    paladin:{nome:'Paladin',vida:160,porLv:12,ini:'pa-flecha',desc:'Flechas de longe e magias sagradas.',ico:['m','flecha']},
    sorcerer:{nome:'Sorcerer',vida:120,porLv:7,ini:'so-vis',desc:'Pouca vida, muito dano de energia e fogo em área.',ico:['m','energia']},
    druid:{nome:'Druid',vida:130,porLv:8,ini:'dr-frigo',desc:'Gelo e terra: deixa os monstros lentos e se cura.',ico:['m','gelo']}
  };
  // magias e melhorias de cada vocação (nível 1 a 5). tipo: tiro (míssil no mais perto), golpe (corpo a corpo), area (em volta),
  // onda (na frente), runa (área em cima de um monstro); passivas: vida, regen, forca, escudo, vel, lento (gelo deixa lento)
  function hdN(a,b){return function(n){return a+b*(n-1)}}
  var HD_SP={
    'kn-golpe':{voc:'knight',nome:'Golpe de espada',tipo:'golpe',el:'fisico',ef:'sangue',cd:hdN(.65,-.04),dano:hdN(14,5),qtd:function(n){return n<3?1:n<5?2:3},alc:2.2,txt:'Ataca o monstro mais perto'},
    'kn-exori':{voc:'knight',nome:'Exori',tipo:'area',el:'fisico',ef:'golpe',cd:hdN(4,-.3),dano:hdN(18,7),raio:hdN(1.5,.15),txt:'Golpe em todos em volta'},
    'kn-gran':{voc:'knight',nome:'Exori Gran',tipo:'area',el:'fisico',ef:'explo',cd:hdN(8,-.6),dano:hdN(32,12),raio:hdN(2.5,.2),txt:'Golpe forte numa área maior'},
    'kn-min':{voc:'knight',nome:'Exori Min',tipo:'onda',el:'fisico',ef:'golpe',cd:hdN(3,-.2),dano:hdN(22,8),alc:hdN(3,.25),txt:'Golpe na frente, para onde você anda'},
    'kn-hur':{voc:'knight',nome:'Exori Hur',tipo:'tiro',el:'fisico',mi:'lanca',ef:'sangue',cd:hdN(2.2,-.15),dano:hdN(20,7),qtd:hdN(1,0),fura:hdN(1,1),txt:'Arremessa a arma e atravessa monstros'},
    'kn-vida':{voc:'knight',nome:'Vida',tipo:'vida',val:35,txt:'+35 de vida máxima'},
    'kn-ico':{voc:'knight',nome:'Exura Ico',tipo:'regen',val:1.5,txt:'Recupera 1,5 de vida por segundo'},
    'kn-tempo':{voc:'knight',nome:'Utito Tempo',tipo:'forca',val:.12,txt:'+12% de dano'},
    'kn-escudo':{voc:'knight',nome:'Escudo',tipo:'escudo',val:.08,txt:'-8% de dano recebido'},
    'kn-utani':{voc:'knight',nome:'Utani Hur',tipo:'vel',val:.08,txt:'+8% de velocidade'},

    'pa-flecha':{voc:'paladin',nome:'Flechas',tipo:'tiro',el:'fisico',mi:'flecha',ef:'sangue',cd:hdN(.7,-.04),dano:hdN(10,3.5),qtd:function(n){return 1+Math.floor((n-1)/2)},fura:function(n){return n>=4?2:1},txt:'Atira no monstro mais perto'},
    'pa-san':{voc:'paladin',nome:'Exori San',tipo:'tiro',el:'santo',mi:'santo',ef:'santo',cd:hdN(1.8,-.12),dano:hdN(24,9),qtd:function(n){return n<4?1:2},fura:hdN(1,0),txt:'Raio sagrado no monstro mais perto'},
    'pa-con':{voc:'paladin',nome:'Exori Con',tipo:'tiro',el:'fisico',mi:'virote',ef:'bloq',cd:hdN(2.6,-.15),dano:hdN(30,10),qtd:hdN(1,0),fura:hdN(3,1),txt:'Lança etérea que atravessa vários monstros'},
    'pa-caldera':{voc:'paladin',nome:'Exevo Mas San',tipo:'area',el:'santo',ef:'santo',cd:hdN(6,-.4),dano:hdN(26,9),raio:hdN(2.3,.2),txt:'Luz sagrada em volta de você'},
    'pa-burst':{voc:'paladin',nome:'Burst Arrow',tipo:'runa',el:'fogo',mi:'fogo',ef:'fogoArea',cd:hdN(3.6,-.2),dano:hdN(18,7),raio:hdN(1.3,.1),qtd:function(n){return n<3?1:n<5?2:3},txt:'Flecha que explode em área'},
    'pa-vida':{voc:'paladin',nome:'Vida',tipo:'vida',val:25,txt:'+25 de vida máxima'},
    'pa-exura':{voc:'paladin',nome:'Exura San',tipo:'regen',val:1.1,txt:'Recupera 1,1 de vida por segundo'},
    'pa-dist':{voc:'paladin',nome:'Distance Fighting',tipo:'forca',val:.12,txt:'+12% de dano'},
    'pa-tempo':{voc:'paladin',nome:'Utito Tempo San',tipo:'pressa',val:.07,txt:'Ataques e magias 7% mais rápidos'},
    'pa-utani':{voc:'paladin',nome:'Utani Hur',tipo:'vel',val:.08,txt:'+8% de velocidade'},

    'so-vis':{voc:'sorcerer',nome:'Exori Vis',tipo:'tiro',el:'energia',mi:'energia',ef:'energia',cd:hdN(.8,-.04),dano:hdN(12,4),qtd:function(n){return 1+Math.floor((n-1)/2)},fura:hdN(1,0),txt:'Energia no monstro mais perto'},
    'so-flam':{voc:'sorcerer',nome:'Exori Flam',tipo:'tiro',el:'fogo',mi:'fogo',ef:'fogo',cd:hdN(1.4,-.08),dano:hdN(15,5),qtd:function(n){return n<3?1:2},fura:hdN(1,0),txt:'Bola de fogo no monstro mais perto'},
    'so-gfb':{voc:'sorcerer',nome:'Great Fireball',tipo:'runa',el:'fogo',mi:'fogo',ef:'fogoArea',cd:hdN(3.5,-.2),dano:hdN(24,8),raio:hdN(1.6,.15),qtd:function(n){return n<4?1:2},txt:'Runa de fogo em área'},
    'so-onda':{voc:'sorcerer',nome:'Exevo Vis Hur',tipo:'onda',el:'energia',ef:'energia',cd:hdN(5,-.35),dano:hdN(30,10),alc:hdN(4,.4),txt:'Onda de energia na frente'},
    'so-ue':{voc:'sorcerer',nome:'Exevo Gran Mas Vis',tipo:'area',el:'energia',ef:'energia',cd:hdN(14,-1),dano:hdN(45,15),raio:hdN(4,.25),txt:'Explosão de energia enorme em volta'},
    'so-vida':{voc:'sorcerer',nome:'Vida',tipo:'vida',val:15,txt:'+15 de vida máxima'},
    'so-exura':{voc:'sorcerer',nome:'Exura Vita',tipo:'regen',val:.9,txt:'Recupera 0,9 de vida por segundo'},
    'so-ml':{voc:'sorcerer',nome:'Magic Level',tipo:'forca',val:.13,txt:'+13% de dano'},
    'so-utamo':{voc:'sorcerer',nome:'Utamo Vita',tipo:'escudo',val:.09,txt:'-9% de dano recebido'},
    'so-utani':{voc:'sorcerer',nome:'Utani Hur',tipo:'vel',val:.08,txt:'+8% de velocidade'},

    'dr-frigo':{voc:'druid',nome:'Exori Frigo',tipo:'tiro',el:'gelo',mi:'gelo',ef:'gelo',cd:hdN(.8,-.04),dano:hdN(12,4),qtd:function(n){return 1+Math.floor((n-1)/2)},fura:hdN(1,0),txt:'Gelo no monstro mais perto'},
    'dr-tera':{voc:'druid',nome:'Exori Tera',tipo:'tiro',el:'terra',mi:'terra',ef:'terra',cd:hdN(1.4,-.08),dano:hdN(15,5),qtd:function(n){return n<3?1:2},fura:hdN(1,0),txt:'Terra no monstro mais perto'},
    'dr-ava':{voc:'druid',nome:'Avalanche',tipo:'runa',el:'gelo',mi:'gelo',ef:'geloArea',cd:hdN(3.5,-.2),dano:hdN(22,8),raio:hdN(1.6,.15),qtd:function(n){return n<4?1:2},txt:'Runa de gelo em área'},
    'dr-onda':{voc:'druid',nome:'Exevo Frigo Hur',tipo:'onda',el:'gelo',ef:'gelo',cd:hdN(5,-.35),dano:hdN(28,10),alc:hdN(4,.4),txt:'Onda de gelo na frente'},
    'dr-eq':{voc:'druid',nome:'Exevo Gran Mas Frigo',tipo:'area',el:'gelo',ef:'geloArea',cd:hdN(14,-1),dano:hdN(42,14),raio:hdN(4,.25),txt:'Tempestade de gelo enorme em volta'},
    'dr-lento':{voc:'druid',nome:'Paralyze',tipo:'lento',val:.12,txt:'Gelo deixa os monstros 12% mais lentos'},
    'dr-vida':{voc:'druid',nome:'Vida',tipo:'vida',val:16,txt:'+16 de vida máxima'},
    'dr-exura':{voc:'druid',nome:'Exura Gran',tipo:'regen',val:1.3,txt:'Recupera 1,3 de vida por segundo'},
    'dr-ml':{voc:'druid',nome:'Magic Level',tipo:'forca',val:.12,txt:'+12% de dano'},
    'dr-utani':{voc:'druid',nome:'Utani Hur',tipo:'vel',val:.08,txt:'+8% de velocidade'}
  };
  var HD_ICO={vida:['p'],regen:['e','cura'],forca:['e','explo'],escudo:['e','bloq'],vel:['e','puff'],pressa:['e','santo'],lento:['e','gelo']};
  var HD_MAX=5;
  var hd={estado:'menu',img:{},pronto:0,raf:0,teclas:{},toque:null};
  ['grama','monstros','efeitos','pocao'].forEach(function(n){var i=new Image();i.onload=function(){hd.pronto++;if(hd.estado==='menu')setTimeout(hdMenu,30);if(hd.pronto===4&&hd.estado==='espera')hdVocacoes()};hd.img[n]=i});
  var hdCarregou=false;
  function hdCarregar(){if(hdCarregou)return;hdCarregou=true;['grama','monstros','efeitos','pocao'].forEach(function(n){hd.img[n].src='hordas/'+n+'.png'})}
  var hdCv=$('hd-canvas'),hdCtx=hdCv.getContext('2d');
  function hdXpPara(l){return 8+Math.floor(4*Math.pow(l,1.7))}
  function hdRec(){try{return JSON.parse(localStorage.getItem('bnh-hordas-rec'))||{}}catch(e){return{}}}
  function hdFmt(s){s=Math.floor(s);return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
  function hdEsc(t){return String(t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

  // ===== personagem: outfit da conta, colorido igual ao Set outfit =====
  function hdMeuOutfit(){
    var o=ofMeu;if(!ofPodeOutfit(o.outfit))o=Object.assign({},o,{outfit:'citizen',addons:0});
    return Object.assign({},o,{addons:o.addons&ofAddonsDe(o.outfit,o.sexo)});
  }
  // pinta um quadro (desenho + máscara de cor) num canvas 64x64
  function hdPintar(img,dx,dy,mx,my,cs,dst){
    var t=document.createElement('canvas');t.width=t.height=64;var c=t.getContext('2d',{willReadFrequently:true});
    c.drawImage(img,mx,my,64,64,0,0,64,64);var mas=c.getImageData(0,0,64,64).data;
    c.clearRect(0,0,64,64);c.drawImage(img,dx,dy,64,64,0,0,64,64);var q=c.getImageData(0,0,64,64),p=q.data;
    for(var i=0;i<p.length;i+=4){
      if(!mas[i+3]||!p[i+3])continue;var r=mas[i]>127,g=mas[i+1]>127,b=mas[i+2]>127,k=-1;
      if(r&&g&&!b)k=0;else if(r&&!g&&!b)k=1;else if(!r&&g&&!b)k=2;else if(!r&&!g&&b)k=3;
      if(k<0)continue;var cc=cs[k];p[i]=p[i]*cc[0]/255;p[i+1]=p[i+1]*cc[1]/255;p[i+2]=p[i+2]*cc[2]/255;
    }
    c.putImageData(q,0,0);dst.getContext('2d').drawImage(t,0,0);
  }
  // hd.boneco[dir][0] = parado, [1..8] = passos da caminhada
  function hdMontarBoneco(cb){
    var o=hdMeuOutfit(),info=ofAchar(o.outfit),lt=o.sexo==='female'?info.f:info.m;
    var cs=o.cores.map(function(c){var v=OF_CORES[c]||0;return[v>>16&255,v>>8&255,v&255]});
    var cam=[0];if(o.addons&1)cam.push(1);if(o.addons&2)cam.push(2);
    var anda=new Image(),fim=0;
    function pronto(){if(++fim<2)return;
      var b=[];for(var d=0;d<4;d++){b[d]=[];for(var f=0;f<9;f++){var cv=document.createElement('canvas');cv.width=cv.height=64;b[d].push(cv)}}
      cam.forEach(function(a){
        for(var d=0;d<4;d++){
          if(ofImgs[lt]&&ofImgs[lt].pronta){var im=ofImgs[lt].img,x=((a*4+d)*2)*64;if(x+128<=im.width)hdPintar(im,x,0,x+64,0,cs,b[d][0])}
          if(anda.width&&(a*4+d+1)*64<=anda.height)for(var f=0;f<8;f++)hdPintar(anda,f*128,(a*4+d)*64,f*128+64,(a*4+d)*64,cs,b[d][f+1]);
        }
      });
      hd.boneco=b;hd.bonecoNome=info.nome;if(cb)cb();
    }
    anda.onload=pronto;anda.onerror=pronto;anda.src='outfit-andar/'+lt+'.png';
    ofImg(lt,function(){pronto()});
  }

  // ===== telas (menu, vocação, level, pausa, morreu) =====
  function hdTela(html){var t=$('hd-tela');t.hidden=!html;$('hd-tela-in').innerHTML=html||''}
  function hdIco(ico){
    // ícone pequeno (canvas 48x48) com um quadro de efeito ou míssil do Tibia
    var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');x.imageSmoothingEnabled=false;
    var ef=hd.img.efeitos;
    if(ico[0]==='p'){x.drawImage(hd.img.pocao,0,0,32,32,8,8,48,48)}
    else if(ico[0]==='m'){x.drawImage(ef,5*64+26,HD_MI[ico[1]]*64+26,44,44,0,0,64,64)}
    else{var e=HD_EF[ico[1]];x.drawImage(ef,Math.floor(e[1]/2)*64+20,e[0]*64+20,44,44,0,0,64,64)}
    return c.toDataURL();
  }
  function hdIcoSp(id){var s=HD_SP[id];return s.ef&&s.tipo!=='lento'?(s.mi?['m',s.mi]:['e',s.ef]):HD_ICO[s.tipo]}
  function hdMenu(){
    hd.estado='menu';$('hd-hud').hidden=true;$('hd-magias').innerHTML='';hdRecs();
    var logado=!!usuario;$('hd-tela').classList.add('hd-tela-menu');
    hdTela('<h3 class="hd-t">Hordas</h3><p class="hd-sub">Sobreviva o máximo que conseguir</p>'+
      '<button type="button" class="btn btn-roxo hd-jogar" data-hd="jogar">Jogar</button>'+
      (logado?'':'<p class="hd-dica">Entre com a Twitch para jogar com o seu outfit e os seus addons. Sem entrar, você joga de Citizen.</p>'));
    hdDesenharFundo();
  }
  function hdVocacoes(){
    $('hd-tela').classList.remove('hd-tela-menu');
    if(hd.pronto<4){hd.estado='espera';hdTela('<p class="hd-sub">Carregando os monstros...</p>');return}
    hd.estado='voc';
    var h='<h3 class="hd-t hd-t-p">Escolha sua vocação</h3><div class="hd-cartas hd-cartas-4">';
    Object.keys(HD_VOC).forEach(function(k){var v=HD_VOC[k];
      h+='<button type="button" class="hd-carta" data-voc="'+k+'"><img src="'+hdIco(v.ico)+'" alt=""><b>'+v.nome+'</b><span>'+v.desc+'</span><small>'+v.vida+' de vida · '+HD_SP[v.ini].nome+'</small></button>'});
    hdTela(h+'</div>');
  }
  function hdNivel(){
    hd.estado='nivel';var j=hd.j,pool=Object.keys(HD_SP).filter(function(id){return HD_SP[id].voc===j.voc&&(j.sp[id]||0)<HD_MAX});
    var op=[];while(op.length<3&&pool.length){op.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])}
    var h='<h3 class="hd-t hd-t-p">Level '+j.lv+'!</h3><p class="hd-sub">Escolha uma melhoria</p><div class="hd-cartas">';
    op.forEach(function(id){var s=HD_SP[id],n=(j.sp[id]||0)+1;
      h+='<button type="button" class="hd-carta" data-sp="'+id+'"><img src="'+hdIco(hdIcoSp(id))+'" alt=""><b>'+s.nome+'</b><em>'+(n===1?'Nova!':'Nível '+n)+'</em><span>'+hdDesc(id,n)+'</span></button>'});
    if(!op.length)h+='<button type="button" class="hd-carta" data-sp="pocao"><img src="'+hdIco(['p'])+'" alt=""><b>Poção</b><span>Recupera toda a vida</span></button>';
    hdTela(h+'</div>');
  }
  function hdDesc(id,n){
    var s=HD_SP[id];if(!s.cd)return s.txt;var t=s.txt;
    if(n>1){var d=[];var a=Math.round(s.dano(n)),b=Math.round(s.dano(n-1));if(a!==b)d.push('dano '+b+' → '+a);
      if(s.qtd&&s.qtd(n)!==s.qtd(n-1))d.push(s.qtd(n)+' alvos');if(s.fura&&s.fura(n)!==s.fura(n-1))d.push('atravessa '+s.fura(n));
      if(s.raio&&n>1)d.push('área maior');if(s.cd(n)<s.cd(n-1))d.push('mais rápido');t=d.join(', ')}
    else t+=' ('+Math.round(s.dano(1))+' de dano)';
    return t;
  }
  function hdPausa(){if(hd.estado!=='jogando')return;hd.estado='pausa';hdTela('<h3 class="hd-t">Pausado</h3><button type="button" class="btn btn-roxo" data-hd="voltar">Continuar</button><button type="button" class="btn btn-linha hd-sair" data-hd="sair">Desistir</button>')}
  function hdMorreu(){
    var j=hd.j;hd.estado='morto';var r=hdRec(),novo=false;
    if(!r[j.voc]||j.t>r[j.voc].t){r[j.voc]={t:Math.floor(j.t),lv:j.lv,k:j.mortos};novo=true;try{localStorage.setItem('bnh-hordas-rec',JSON.stringify(r))}catch(e){}}
    hdRecs();
    hdTela('<h3 class="hd-t hd-t-morte">Você morreu</h3>'+(novo?'<p class="hd-novo">Novo recorde de '+HD_VOC[j.voc].nome+'!</p>':'')+
      '<div class="hd-res"><span><small>Tempo</small><b>'+hdFmt(j.t)+'</b></span><span><small>Level</small><b>'+j.lv+'</b></span><span><small>Monstros</small><b>'+j.mortos+'</b></span></div>'+
      '<button type="button" class="btn btn-roxo" data-hd="jogar">Jogar de novo</button>');
  }
  function hdRecs(){var r=hdRec(),h='';Object.keys(HD_VOC).forEach(function(k){var x=r[k];h+='<div><b>'+HD_VOC[k].nome+'</b><span>'+(x?hdFmt(x.t)+' · Lv '+x.lv:'-')+'</span></div>'});$('hd-recs').innerHTML=h}
  $('hd-tela').addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    if(b.dataset.hd==='jogar'){hdCarregar();hdMontarBoneco();hdVocacoes()}
    else if(b.dataset.hd==='voltar'){hdTela('');hd.estado='jogando';hd.ult=performance.now();hdLoop()}
    else if(b.dataset.hd==='sair'){hdMorreu()}
    else if(b.dataset.voc){hdComecar(b.dataset.voc)}
    else if(b.dataset.sp){hdEscolher(b.dataset.sp)}
  });
  $('hd-pausa-btn').addEventListener('click',hdPausa);

  // ===== partida =====
  function hdComecar(voc){
    var v=HD_VOC[voc];
    hd.j={voc:voc,t:0,lv:1,xp:0,mortos:0,sp:{},cds:{},vida:v.vida,vidaMax:v.vida,x:0,y:0,dir:2,fx:0,fy:1,anda:0,passo:0,
      mon:[],tiros:[],efs:[],txts:[],itens:[],spawn:0,horda:60,demon:600,niveis:0,banner:null};
    hd.j.sp[v.ini]=1;hdTela('');$('hd-hud').hidden=false;hd.estado='jogando';hdMagias();hd.ult=performance.now();hdLoop();
  }
  function hdEscolher(id){
    var j=hd.j;if(id==='pocao')j.vida=j.vidaMax;else{j.sp[id]=(j.sp[id]||0)+1;var s=HD_SP[id];if(s.tipo==='vida'){j.vidaMax+=s.val;j.vida+=s.val}}
    hdMagias();j.niveis--;if(j.niveis>0){hdSobe();hdNivel();return}
    hdTela('');hd.estado='jogando';hd.ult=performance.now();hdLoop();
  }
  function hdSobe(){var j=hd.j,p=HD_VOC[j.voc].porLv;j.lv++;j.vidaMax+=p;j.vida+=p;j.subiu={t:0,de:j.lv-1}}
  function hdSoma(tipo){var j=hd.j,t=0;for(var id in j.sp){var s=HD_SP[id];if(s.tipo===tipo)t+=s.val*j.sp[id]}return t}
  function hdMagias(){
    var j=hd.j,h='';Object.keys(j.sp).forEach(function(id){h+='<span class="hd-mg" title="'+hdEsc(HD_SP[id].nome)+'"><img src="'+hdIco(hdIcoSp(id))+'" alt=""><b>'+j.sp[id]+'</b></span>'});$('hd-magias').innerHTML=h;
  }

  // ===== controles =====
  var HD_TEC={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
  document.addEventListener('keydown',function(e){
    if(location.hash!=='#hordas')return;
    if(e.code==='Escape'||e.code==='KeyP'){if(hd.estado==='jogando'){hdPausa();e.preventDefault()}else if(hd.estado==='pausa'){hdTela('');hd.estado='jogando';hd.ult=performance.now();hdLoop();e.preventDefault()}return}
    var k=HD_TEC[e.code];if(!k||hd.estado!=='jogando')return;hd.teclas[k]=true;e.preventDefault();
  });
  document.addEventListener('keyup',function(e){var k=HD_TEC[e.code];if(k)hd.teclas[k]=false});
  window.addEventListener('blur',function(){hd.teclas={};hdPausa()});
  document.addEventListener('visibilitychange',function(){if(document.hidden)hdPausa()});
  window.addEventListener('hashchange',function(){if(location.hash!=='#hordas')hdPausa();else if(hd.estado==='menu'){hdCarregar();setTimeout(hdMenu,60)}});
  // toque/arrastar: o personagem anda na direção do dedo em relação a onde ele encostou
  hdCv.addEventListener('pointerdown',function(e){if(hd.estado!=='jogando')return;hd.toque={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};try{hdCv.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
  hdCv.addEventListener('pointermove',function(e){var t=hd.toque;if(!t||t.id!==e.pointerId)return;t.dx=e.clientX-t.x;t.dy=e.clientY-t.y});
  function hdSolta(e){if(hd.toque&&hd.toque.id===e.pointerId)hd.toque=null}
  hdCv.addEventListener('pointerup',hdSolta);hdCv.addEventListener('pointercancel',hdSolta);

  // ===== laço do jogo =====
  function hdLoop(){cancelAnimationFrame(hd.raf);hd.raf=requestAnimationFrame(hdQuadro)}
  function hdQuadro(agora){
    if(hd.estado!=='jogando'){hdDesenhar();return}
    var dt=Math.min(.05,(agora-hd.ult)/1000);hd.ult=agora;
    hdPasso(dt);hdDesenhar();
    if(hd.estado==='jogando')hd.raf=requestAnimationFrame(hdQuadro);
  }
  function hdPerto(x,y,max,pula){
    var j=hd.j,m=null,d=max*max;for(var i=0;i<j.mon.length;i++){var o=j.mon[i];if(o.hp<=0||(pula&&pula.indexOf(o)>=0))continue;var dx=o.x-x,dy=o.y-y,q=dx*dx+dy*dy;if(q<d){d=q;m=o}}return m;
  }
  function hdDano(base){var j=hd.j;return base*(1+hdSoma('forca'))*(1+.02*(j.lv-1))*(.85+Math.random()*.3)}
  function hdBate(m,d,el){
    var j=hd.j;if(m.hp<=0)return;d=Math.max(1,Math.round(d));m.hp-=d;m.pisca=.12;
    j.txts.push({x:m.x,y:m.y-20,t:0,dur:.8,txt:d,cor:HD_COR[el]||'#fff'});
    if(el==='gelo'&&j.sp['dr-lento'])m.lento=1.6;
    if(m.hp<=0){
      j.mortos++;var M=HD_MON[m.t];j.efs.push({x:m.x,y:m.y,ef:'puff',t:0});
      j.txts.push({x:m.x,y:m.y-28,t:0,dur:1,txt:m.xp,cor:'#fff'});j.xp+=m.xp;
      if(Math.random()<(m.t===HD_DEMON?1:.018))j.itens.push({x:m.x,y:m.y});
      while(j.xp>=hdXpPara(j.lv+j.niveis)){j.xp-=hdXpPara(j.lv+j.niveis);j.niveis++}
    }
  }
  function hdEf(x,y,ef){hd.j.efs.push({x:x,y:y,ef:ef,t:0})}
  function hdTile(v){return Math.floor(v/HD_T)*HD_T+HD_T/2}
  // efeito em cada sqm dentro do raio (igual às magias de área do Tibia)
  function hdAreaEf(cx,cy,r,ef){var tx=hdTile(cx),ty=hdTile(cy),R=Math.ceil(r);for(var a=-R;a<=R;a++)for(var b=-R;b<=R;b++)if(a*a+b*b<=r*r+.3)hdEf(tx+a*HD_T,ty+b*HD_T,ef)}
  function hdArea(cx,cy,r,dano,el){var j=hd.j,R=r*HD_T;for(var i=0;i<j.mon.length;i++){var m=j.mon[i],dx=m.x-cx,dy=m.y-cy;if(dx*dx+dy*dy<=(R+m.r*.6)*(R+m.r*.6))hdBate(m,hdDano(dano),el)}}
  function hdLanca(id,n){
    var j=hd.j,s=HD_SP[id],dano=s.dano(n);
    if(s.tipo==='golpe'){var pula=[];for(var q=0;q<s.qtd(n);q++){var m=hdPerto(j.x,j.y,s.alc*HD_T+12,pula);if(!m)break;pula.push(m);hdBate(m,hdDano(dano),s.el);hdEf(m.x,m.y,s.ef);hdVira(m.x-j.x,m.y-j.y)}return pula.length>0}
    if(s.tipo==='tiro'){
      var alvos=[],k;for(k=0;k<s.qtd(n);k++){var a=hdPerto(j.x,j.y,8*HD_T,alvos);if(!a)a=alvos[k%Math.max(1,alvos.length)];if(!a)break;if(alvos.indexOf(a)<0)alvos.push(a);
        var dx=a.x-j.x,dy=a.y-j.y,l=Math.hypot(dx,dy)||1,ang=k&&alvos.length<=k?(k%2?.25:-.25):0,c=Math.cos(ang),sn=Math.sin(ang),vx=(dx*c-dy*sn)/l,vy=(dx*sn+dy*c)/l;
        j.tiros.push({x:j.x,y:j.y-6,vx:vx*430,vy:vy*430,vida:1.4,dano:dano,el:s.el,mi:s.mi,ef:s.ef,fura:s.fura(n),ja:[]})}
      return alvos.length>0;
    }
    if(s.tipo==='area'){if(!hdPerto(j.x,j.y,(s.raio(n)+1)*HD_T))return false;hdAreaEf(j.x,j.y,s.raio(n),s.ef);hdArea(j.x,j.y,s.raio(n),dano,s.el);return true}
    if(s.tipo==='runa'){
      var usados=[];for(var r=0;r<s.qtd(n);r++){var t=hdPerto(j.x,j.y,8*HD_T,usados);if(!t)break;usados.push(t);
        (function(t){var tx=hdTile(t.x),ty=hdTile(t.y),dx=tx-j.x,dy=ty-j.y,l=Math.hypot(dx,dy)||1;
          j.tiros.push({x:j.x,y:j.y-6,vx:dx/l*430,vy:dy/l*430,vida:l/430,dano:0,el:s.el,mi:s.mi,runa:{x:tx,y:ty,r:s.raio(n),dano:dano,ef:s.ef},ja:[]})})(t)}
      return usados.length>0;
    }
    if(s.tipo==='onda'){
      var alvo=hdPerto(j.x,j.y,(s.alc(n)+1)*HD_T);if(!alvo)return false;var fx=alvo.x-j.x,fy=alvo.y-j.y,fl=Math.hypot(fx,fy)||1;fx/=fl;fy/=fl;hdVira(fx,fy);
      var A=s.alc(n);for(var p=1;p<=Math.floor(A);p++){var w=Math.floor(p*.5);for(var z=-w;z<=w;z++)hdEf(j.x+fx*p*HD_T-fy*z*HD_T,j.y+fy*p*HD_T+fx*z*HD_T,s.ef)}
      for(var i=0;i<j.mon.length;i++){var m2=j.mon[i],rx=m2.x-j.x,ry=m2.y-j.y,al=rx*fx+ry*fy,lat=Math.abs(rx*fy-ry*fx);if(al>-8&&al<=A*HD_T+m2.r&&lat<=16+al*.5+m2.r*.5)hdBate(m2,hdDano(dano),s.el)}
      return true;
    }
    return false;
  }
  function hdVira(dx,dy){var j=hd.j;if(Math.abs(dx)>Math.abs(dy))j.dir=dx>0?1:3;else j.dir=dy>0?2:0}
  function hdNasce(t,ang,dist){
    var j=hd.j,M=HD_MON[t],esc=1+Math.max(0,j.t-900)/600;
    j.mon.push({t:t,x:j.x+Math.cos(ang)*dist,y:j.y+Math.sin(ang)*dist,hp:M[2]*esc,hpMax:M[2]*esc,vel:M[3]*HD_T,dano:M[4],xp:M[5],r:M[7],cd:.5,flip:false,f:Math.random()*8,lento:0,pisca:0});
  }
  function hdTipo(){
    var j=hd.j,ok=[];for(var i=0;i<HD_DEMON;i++)if(HD_MON[i][6]<=j.t)ok.push(i);
    var pesos=[],tot=0;for(var k=0;k<ok.length;k++){var a=ok.length-1-k,p=a<4?[5,4,3,2][a]:a<8?.4:0;pesos.push(p);tot+=p}
    var r=Math.random()*tot;for(k=0;k<ok.length;k++){r-=pesos[k];if(r<=0)return ok[k]}return ok[ok.length-1];
  }
  function hdPasso(dt){
    var j=hd.j;j.t+=dt;
    // andar
    var mx=0,my=0,T=hd.teclas;if(T.u)my--;if(T.d)my++;if(T.l)mx--;if(T.r)mx++;
    if(hd.toque){var tq=hd.toque,l0=Math.hypot(tq.dx,tq.dy);if(l0>8){mx=tq.dx/l0;my=tq.dy/l0}}
    var ml=Math.hypot(mx,my);
    if(ml>0){mx/=ml;my/=ml;var v=3.4*HD_T*(1+hdSoma('vel'));j.x+=mx*v*dt;j.y+=my*v*dt;j.anda+=v*dt;j.fx=mx;j.fy=my;hdVira(mx,my);j.andando=true}else j.andando=false;
    // regeneração
    j.vida=Math.min(j.vidaMax,j.vida+hdSoma('regen')*dt);
    // magias (cada uma no seu tempo)
    var pressa=1-hdSoma('pressa');
    for(var id in j.sp){j.cds[id]=(j.cds[id]||0)-dt;if(j.cds[id]<=0){var s=HD_SP[id];if(!s.cd)continue;if(hdLanca(id,j.sp[id]))j.cds[id]=s.cd(j.sp[id])*pressa;else j.cds[id]=.15}}
    // nascer monstros
    var maxVivos=Math.min(300,40+j.t*.3),porSeg=Math.min(9,.7+j.t*.015),dist=Math.hypot(HD_VW,HD_VH)*HD_T/2+40;
    j.spawn+=dt*porSeg;while(j.spawn>=1){j.spawn--;if(j.mon.length<maxVivos)hdNasce(hdTipo(),Math.random()*Math.PI*2,dist+Math.random()*60)}
    if(j.t>=j.horda){j.horda+=60;var nt=hdTipo(),qt=Math.min(60,22+Math.floor(j.t/15));for(var h=0;h<qt;h++)hdNasce(nt,h/qt*Math.PI*2,dist);j.banner={txt:'Uma horda de '+HD_MON[nt][1]+'s está chegando!',t:0}}
    if(j.t>=j.demon){j.demon+=300;hdNasce(HD_DEMON,Math.random()*Math.PI*2,dist);j.banner={txt:'Um Demon apareceu!',t:0,cor:'#ff5050'}}
    if(j.banner){j.banner.t+=dt;if(j.banner.t>3.5)j.banner=null}
    // monstros andam até você (e se afastam um pouco uns dos outros)
    var esc=1-hdSoma('escudo'),grade={},G=40,i,m;
    for(i=0;i<j.mon.length;i++){m=j.mon[i];var key=Math.floor(m.x/G)+','+Math.floor(m.y/G);(grade[key]||(grade[key]=[])).push(m)}
    for(i=0;i<j.mon.length;i++){
      m=j.mon[i];var dx=j.x-m.x,dy=j.y-m.y,d=Math.hypot(dx,dy)||1;
      if(d>Math.hypot(HD_VW,HD_VH)*HD_T*.9){var an=Math.atan2(dy,dx)+(Math.random()-.5);m.x=j.x+Math.cos(an)*dist;m.y=j.y+Math.sin(an)*dist;continue}
      var vel=m.vel*(m.lento>0?1-Math.min(.6,hdSoma('lento')):1);m.lento-=dt;m.pisca-=dt;
      var sx=0,sy=0,gx=Math.floor(m.x/G),gy=Math.floor(m.y/G);
      for(var a=-1;a<=1;a++)for(var b=-1;b<=1;b++){var cel=grade[(gx+a)+','+(gy+b)];if(!cel)continue;for(var c=0;c<cel.length;c++){var o=cel[c];if(o===m)continue;var ox=m.x-o.x,oy=m.y-o.y,od=ox*ox+oy*oy,mr=m.r+o.r;if(od<mr*mr&&od>.01){od=Math.sqrt(od);sx+=ox/od*(mr-od);sy+=oy/od*(mr-od)}}}
      var enc=m.r+12;
      if(d>enc){m.x+=dx/d*vel*dt;m.y+=dy/d*vel*dt}
      m.x+=sx*.25;m.y+=sy*.25;if(Math.abs(dx)>4)m.flip=dx>0;m.f+=dt*10;
      m.cd-=dt;if(d<=enc+4&&m.cd<=0){m.cd=1;var dn=Math.max(1,Math.round(m.dano*esc*(.8+Math.random()*.4)));j.vida-=dn;j.txts.push({x:j.x,y:j.y-30,t:0,dur:.8,txt:dn,cor:'#ff3b3b'});hdEf(j.x,j.y,'sangue')}
    }
    // tiros
    for(i=j.tiros.length-1;i>=0;i--){
      var t=j.tiros[i];t.x+=t.vx*dt;t.y+=t.vy*dt;t.vida-=dt;
      if(t.runa){if(t.vida<=0){hdAreaEf(t.runa.x,t.runa.y,t.runa.r,t.runa.ef);hdArea(t.runa.x,t.runa.y,t.runa.r,t.runa.dano,t.el);j.tiros.splice(i,1)}continue}
      for(var k=0;k<j.mon.length&&t.fura>0;k++){var mm=j.mon[k];if(mm.hp<=0||t.ja.indexOf(mm)>=0)continue;var qx=mm.x-t.x,qy=mm.y-t.y+6;if(qx*qx+qy*qy<(mm.r+8)*(mm.r+8)){t.ja.push(mm);t.fura--;hdBate(mm,hdDano(t.dano),t.el);hdEf(mm.x,mm.y,t.ef)}}
      if(t.vida<=0||t.fura<=0)j.tiros.splice(i,1);
    }
    j.mon=j.mon.filter(function(o){return o.hp>0});
    // poções
    for(i=j.itens.length-1;i>=0;i--){var it=j.itens[i];if(Math.hypot(it.x-j.x,it.y-j.y)<22){j.itens.splice(i,1);var cu=Math.round(j.vidaMax*.3);j.vida=Math.min(j.vidaMax,j.vida+cu);hdEf(j.x,j.y,'cura');j.txts.push({x:j.x,y:j.y-30,t:0,dur:1,txt:cu,cor:'#5cff5c'})}}
    // efeitos e textos
    for(i=j.efs.length-1;i>=0;i--){j.efs[i].t+=dt;var e=HD_EF[j.efs[i].ef];if(j.efs[i].t>=e[1]*(e[1]>18?.05:.1))j.efs.splice(i,1)}
    if(j.efs.length>600)j.efs.splice(0,j.efs.length-600);
    for(i=j.txts.length-1;i>=0;i--){j.txts[i].t+=dt;if(j.txts[i].t>=j.txts[i].dur)j.txts.splice(i,1)}
    if(j.txts.length>150)j.txts.splice(0,j.txts.length-150);
    hdHud();
    if(j.vida<=0){j.vida=0;hdHud();hdDesenhar();hdMorreu();return}
    if(j.niveis>0){hdSobe();hdHud();hd.teclas={};hd.toque=null;hdDesenhar();hdNivel()}
  }
  function hdHud(){
    var j=hd.j;$('hd-vida-i').style.width=(j.vida/j.vidaMax*100)+'%';$('hd-vida-t').textContent=Math.ceil(j.vida)+' / '+j.vidaMax;
    var p=hdXpPara(j.lv);$('hd-xp-i').style.width=Math.min(100,j.xp/p*100)+'%';$('hd-xp-t').textContent='Level '+j.lv;
    $('hd-tempo').textContent=hdFmt(j.t);$('hd-mortos').textContent=j.mortos;
  }

  // ===== desenho =====
  function hdTamanho(){
    var w=hdCv.clientWidth||672,dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(w*dpr),H=Math.round(W*HD_VH/HD_VW);
    if(hdCv.width!==W||hdCv.height!==H){hdCv.width=W;hdCv.height=H}
    return W/(HD_VW*HD_T);
  }
  function hdCorVida(p){return p>.92?'#00bc00':p>.6?'#50a150':p>.3?'#a1a100':p>.08?'#bf0a0a':'#910f0f'}
  function hdNome(c,x,y,nome,p,s){
    // nome e barra de vida em cima da criatura, do jeito do Tibia
    c.font='bold 11px Verdana,Tahoma,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';var cor=hdCorVida(p);
    if(nome){c.strokeText(nome,x,y-6);c.fillStyle=cor;c.fillText(nome,x,y-6)}
    c.fillStyle='#000';c.fillRect(x-14,y-3,28,5);c.fillStyle=cor;c.fillRect(x-13,y-2,Math.max(0,Math.round(26*p)),3);
  }
  function hdDesenharFundo(){
    var S=hdTamanho(),c=hdCtx;c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
    if(!hd.img.grama.complete||!hd.img.grama.naturalWidth){c.fillStyle='#2e5a1c';c.fillRect(0,0,hdCv.width,hdCv.height);return}
    c.setTransform(S,0,0,S,0,0);hdGrama(c,HD_VW*HD_T/2,HD_VH*HD_T/2);
  }
  function hdGrama(c,cx,cy){
    var g=hd.img.grama,x0=Math.floor((cx-HD_VW*HD_T/2)/HD_T)-1,y0=Math.floor((cy-HD_VH*HD_T/2)/HD_T)-1;
    for(var x=x0;x<x0+HD_VW+3;x++)for(var y=y0;y<y0+HD_VH+3;y++){var h=((x*73856093)^(y*19349663))>>>0;c.drawImage(g,(h%5)*32,0,32,32,x*HD_T,y*HD_T,HD_T,HD_T)}
  }
  function hdDesenhar(){
    var j=hd.j;if(!j||hd.estado==='menu'){hdDesenharFundo();return}
    var S=hdTamanho(),c=hdCtx,W=hdCv.width,H=hdCv.height;c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
    var cx=Math.round(j.x*S)/S,cy=Math.round(j.y*S)/S;
    c.setTransform(S,0,0,S,Math.round(W/2-cx*S),Math.round(H/2-cy*S));
    hdGrama(c,cx,cy);
    var I=hd.img,i;
    for(i=0;i<j.itens.length;i++)c.drawImage(I.pocao,j.itens[i].x-16,j.itens[i].y-16);
    // criaturas por ordem de altura (quem está mais embaixo fica na frente)
    var lista=j.mon.slice();lista.push({eu:true,y:j.y});lista.sort(function(a,b){return a.y-b.y});
    for(i=0;i<lista.length;i++){
      var m=lista[i];
      if(m.eu){
        var fr=j.andando?1+Math.floor(j.anda/8)%8:0,bn=hd.boneco&&hd.boneco[j.dir][fr];
        if(bn)c.drawImage(bn,Math.round(j.x)-48,Math.round(j.y)-50);else{c.fillStyle='#c13cff';c.beginPath();c.arc(j.x,j.y,10,0,7);c.fill()}
        continue;
      }
      var M=HD_MON[m.t],q=Math.floor(m.f)%M[8],big=m.t===HD_DEMON?1.25:1;
      c.save();c.translate(Math.round(m.x),Math.round(m.y));if(m.flip)c.scale(-1,1);if(big!==1)c.scale(big,big);
      if(m.pisca>0)c.globalAlpha=.75;
      c.drawImage(I.monstros,q*64,m.t*64,64,64,-40,-52,64,64);c.restore();
    }
    // tiros e efeitos (por cima de tudo, como no Tibia)
    for(i=0;i<j.tiros.length;i++){var t=j.tiros[i],l=Math.hypot(t.vx,t.vy),ax=t.vx/l,ay=t.vy/l,d9=(ay<-.38?0:ay>.38?2:1)*3+(ax<-.38?0:ax>.38?2:1);c.drawImage(I.efeitos,d9*64,HD_MI[t.mi]*64,64,64,Math.round(t.x)-48,Math.round(t.y)-48,64,64)}
    for(i=0;i<j.efs.length;i++){var e=j.efs[i],E=HD_EF[e.ef],ph=Math.min(E[1]-1,Math.floor(e.t/(E[1]>18?.05:.1)));c.drawImage(I.efeitos,ph*64,E[0]*64,64,64,Math.round(e.x)-48,Math.round(e.y)-48,64,64)}
    // nomes e barras
    for(i=0;i<j.mon.length;i++){var o=j.mon[i],Mo=HD_MON[o.t],top=o.y-(o.r>14?58:34)*(o.t===HD_DEMON?1.25:1);hdNome(c,Math.round(o.x),Math.round(top),j.mon.length<90||o.r>14?Mo[1]:'',o.hp/o.hpMax)}
    hdNome(c,Math.round(j.x),Math.round(j.y-36),usuario?($('mc-nome').textContent||'Você'):'Você',j.vida/j.vidaMax);
    // números de dano e de experiência
    c.font='bold 11px Verdana,Tahoma,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';
    for(i=0;i<j.txts.length;i++){var x=j.txts[i],yy=x.y-x.t*28;c.globalAlpha=Math.min(1,(x.dur-x.t)*3);c.strokeText(x.txt,x.x,yy);c.fillStyle=x.cor;c.fillText(x.txt,x.x,yy)}
    c.globalAlpha=1;
    // mensagens no meio da tela
    c.setTransform(S,0,0,S,0,0);
    if(j.banner){c.globalAlpha=Math.min(1,(3.5-j.banner.t)*2);c.font='bold 15px Verdana,Tahoma,sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#000';c.strokeText(j.banner.txt,HD_VW*HD_T/2,60);c.fillStyle=j.banner.cor||'#ff9a1f';c.fillText(j.banner.txt,HD_VW*HD_T/2,60);c.globalAlpha=1}
    if(j.subiu){j.subiu.t+=1/60;if(j.subiu.t<3){c.font='bold 13px Verdana,Tahoma,sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#000';var msg='Você subiu do Level '+j.subiu.de+' para o Level '+j.lv+'.';c.strokeText(msg,HD_VW*HD_T/2,HD_VH*HD_T-40);c.fillStyle='#fff';c.fillText(msg,HD_VW*HD_T/2,HD_VH*HD_T-40)}else j.subiu=null}
    if(hd.toque&&Math.hypot(hd.toque.dx,hd.toque.dy)>8){var r=hdCv.getBoundingClientRect(),k=HD_VW*HD_T/r.width,px=(hd.toque.x-r.left)*k,py=(hd.toque.y-r.top)*k;c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;c.beginPath();c.arc(px,py,26,0,7);c.stroke();var dl=Math.min(26,Math.hypot(hd.toque.dx,hd.toque.dy)*k),an=Math.atan2(hd.toque.dy,hd.toque.dx);c.fillStyle='rgba(193,60,255,.6)';c.beginPath();c.arc(px+Math.cos(an)*dl,py+Math.sin(an)*dl,11,0,7);c.fill()}
  }
  window.addEventListener('resize',function(){if(location.hash==='#hordas')hdDesenhar()});
  if(window.ResizeObserver)new ResizeObserver(function(){if(location.hash==='#hordas'&&hd.estado!=='jogando')hdDesenhar()}).observe(hdCv);
  if(location.hash==='#hordas')hdCarregar();
  // ?teste=1: ganchos só para testar a prévia (avançar o tempo, trocar o outfit)
  if(/[?&]teste=1/.test(location.search))window.bnhHordas={hd:hd,passo:function(n,dt){for(var i=0;i<n&&hd.estado==='jogando';i++)hdPasso(dt||1/30);hdDesenhar()},
    outfit:function(o){ofMeu=Object.assign({},ofMeu,o);ofGanhos[o.outfit]={tem:true,addons:3};hdMontarBoneco()},escolher:hdEscolher};
  hdMenu();
