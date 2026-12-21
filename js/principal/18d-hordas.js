  /* ===== 21/12 Games > Hordas (#hordas, supabase/hordas.sql) =====
     Jogo de sobreviver às hordas (gênero "survivors"), original do BNH, com desenhos do Tibia:
     - chão: grama do Tibia (hordas/grama.png, 5 variações de 32x32);
     - personagem: o outfit e os addons da Minha conta (ofMeu, do 15-set-outfit), andando com os quadros de
       outfit-andar/<looktype>.png (linhas = addon*4 + direção N/L/S/O, colunas = passo*2 + [desenho, máscara]);
     - monstros: os das hunts do Leveling (hordas/monstros.webp, uma linha por monstro, até 8 quadros de 64x64, ordem de HD_MON);
     - magias/mísseis: hordas/efeitos.webp (efeitos e mísseis do cliente do Tibia, linhas em HD_EF/HD_MI); gold coin: hordas/ouro.png.
     Regras (pedido do BNH 21/12 16:21):
     - partida SEM FIM: os monstros vêm das hunts do Leveling em ordem (uma hunt nova a cada 45 s) e depois só ficam mais fortes;
       a cada minuto uma horda, a cada 5 minutos um chefe. Morreu: acabou, os pontos dessa partida vão pro ranking.
     - PONTOS = monstros mortos (1 por monstro). Cada monstro deixa 1 gold coin no chão.
     - todas as vocações têm ataque automático de longe: Knight machado, Paladin flecha, Sorcerer bolinha de fogo, Druid bolinha de gelo.
     - começa escolhendo a vocação; a cada level, 3 opções da vocação (4 magias do Tibia, 1 magia ativável, velocidade,
       vida, velocidade do ataque e pontos de magia/armadura/distance), cada uma até o nível 5.
     - logado: hd_iniciar no começo e hd_terminar no fim (o banco confere se os pontos cabem no tempo); ranking = hd_placar. */
  var HD_T=32,HD_VW=17,HD_VH=12;// tela = 17x12 sqm
  // monstros: [nome, vida, quadros, centro x, centro y, topo do desenho, raio]. Vida = 1,3 x (vida no Tibia)^0,7
  var HD_MON=[
    ['Rat',11,8,32,47,32,11],['Cave Rat',14,8,32,48,33,11],['Snake',9,8,32,48,32,11],['Bug',14,8,32,50,39,11],
    ['Spider',11,8,32,48,36,11],['Troll',20,8,32,32,15,14],['Orc',25,8,32,48,32,11],['Minotaur',33,8,32,32,16,11],
    ['Orc Spearman',34,8,32,32,16,11],['Orc Warrior',38,8,32,32,16,11],['Orc Berserker',55,8,32,32,16,11],['Minotaur Archer',33,8,32,32,15,14],
    ['Minotaur Guard',50,8,32,32,16,11],['Minotaur Mage',44,8,32,32,16,11],['Dwarf',30,8,34,34,19,11],['Dwarf Soldier',40,8,34,34,19,11],
    ['Dwarf Guard',61,8,34,34,19,11],['Cyclops',64,8,32,32,0,18],['Cyclops Drone',75,8,32,38,12,18],['Cyclops Smith',91,2,32,36,7,18],
    ['Stonerefiner',140,8,32,42,21,11],['Dragon',164,8,32,32,0,18],['Adept of the Cult',91,8,32,46,30,11],['Acolyte of the Cult',85,8,32,46,30,11],
    ['Enlightened of the Cult',128,4,32,48,32,14],['Ghoul',33,8,32,32,16,11],['Mummy',60,8,32,48,32,14],['Vampire',97,8,32,32,16,11],
    ['Stalker',37,8,32,32,16,11],['Larva',25,8,34,32,17,11],['Scarab',74,8,32,32,16,11],['Ancient Scarab',164,8,32,35,7,18],
    ['Dragon Lord',256,8,32,32,0,18],['Lizard Chosen',357,2,32,32,0,18],['Hero',207,2,32,48,32,11],['Renegade Knight',212,8,32,32,8,18],
    ['Cult Believer',161,8,32,47,30,14],['Vicious Squire',164,8,32,32,16,14],['Midnight Asura',361,8,32,32,16,11],['Dawnfire Asura',345,8,32,32,16,11],
    ['Frost Flower Asura',393,8,32,32,14,11],['Hellspawn',393,2,32,34,3,11],['Lumbering Carnivor',319,8,34,34,4,18],['Spiky Carnivor',336,8,34,34,4,18],
    ['Menacing Carnivor',393,8,34,32,0,18],['Medusa',469,2,32,36,8,18],['Serpent Spawn',353,2,32,35,6,14],['Hydra',298,8,34,32,0,18],
    ['Eternal Guardian',311,2,32,40,16,18],['Lava Golem',762,8,33,34,4,18],['Weeper',626,2,32,32,1,18],['Magma Crawler',491,8,32,32,11,14],
    ['Lost Berserker',567,2,32,46,29,11],['Frazzlemaw',439,2,32,34,19,11],['Silencer',533,2,32,38,11,18],['Choking Fear',560,8,36,40,17,18],
    ['Retching Horror',526,2,33,39,14,18],['Flimsy Lost Soul',432,8,32,32,6,18],['Mean Lost Soul',505,8,32,32,6,18],['Grim Reaper',424,2,32,32,12,18],
    ['Guzzlemaw',600,8,31,36,9,18],['Crazed Winter Vanguard',560,8,32,32,15,14],['Crazed Winter Rearguard',519,8,32,32,15,14],['Crazed Summer Vanguard',540,8,32,44,27,14],
    ['Crazed Summer Rearguard',526,8,32,42,25,14]
  ];
  var HD_HUNTS=[[0,1],[2,3,4],[5,6,7],[8,9,10],[7,11,12,13],[14,15,16],[17,18,19],[20],[21],[22,23,24],[25,26,27,28],[29,30,31],[21,32],[33],[34,35,36,37],[38,39,40,41],[42,43,44],[45,46,47,48],[49,50,51,52],[53,54],[55,56],[57,58,59],[60,53,54],[61,62,63,64]];
  var HD_HUNT_SEG=45;// uma hunt nova a cada 45 s (as 24 do Leveling = 18 minutos), depois os monstros só ficam mais fortes
  // efeitos: [linha no efeitos.webp, quadros]; mísseis: linha (9 direções, a do meio vazia)
  var HD_EF={sangue:[0,6],paralisa:[1,12],puff:[2,8],bloq:[3,9],explo:[4,8],fogoArea:[5,14],golpe:[6,8],azul:[7,22],vermelho:[8,22],fogo:[9,9],morte:[10,11],santo:[11,7],geloArea:[12,17],gelo:[13,12],terra:[14,12],energia:[15,17],veneno:[16,12]};
  var HD_MI={lanca:17,virote:18,flecha:19,fogo:20,energia:21,gelo:22,terra:23,santo:24,espada:25,machado:26,eterea:27,morte:28,geloP:29,santoP:30};
  // cor do número de dano (igual ao Tibia: cada elemento uma cor)
  var HD_COR={fisico:'#ff3b3b',fogo:'#ff9a1f',energia:'#d070ff',gelo:'#7fe7ff',terra:'#5cff5c',santo:'#ffe14d',morte:'#b04cff'};
  var HD_VOC={
    knight:{nome:'Knight',vida:240,porLv:18,desc:'Muita vida e defesa. Joga machados e bate em área.',auto:{nome:'Machado',mi:'machado',ef:'sangue',el:'fisico',dano:13,cd:.85},ico:['m','machado']},
    paladin:{nome:'Paladin',vida:170,porLv:11,desc:'Flechas rápidas e magias sagradas.',auto:{nome:'Flecha',mi:'flecha',ef:'sangue',el:'fisico',dano:11,cd:.62},ico:['m','flecha']},
    sorcerer:{nome:'Sorcerer',vida:130,porLv:7,desc:'Pouca vida, muito dano de fogo e morte.',auto:{nome:'Bola de fogo',mi:'fogo',ef:'fogo',el:'fogo',dano:12,cd:.72},ico:['m','fogo']},
    druid:{nome:'Druid',vida:140,porLv:8,desc:'Gelo e terra, e paralisa os monstros.',auto:{nome:'Bola de gelo',mi:'geloP',ef:'gelo',el:'gelo',dano:12,cd:.72},ico:['m','geloP']}
  };
  function hdN(a,b){return function(n){return a+b*(n-1)}}
  // magias e melhorias de cada vocação (nível 1 a 5).
  // tipos: tiro (míssil no mais perto), area (em volta de você), onda (na frente), alvoArea (míssil + área no monstro; eco = 2ª área 1 s depois),
  // corrente (pula de monstro em monstro), granada (marca no chão que explode depois); ativavel (botão/Espaço);
  // passivas: vida, vel (velocidade), atk (velocidade do ataque automático), forca (+dano), escudo (-dano recebido)
  var HD_SP={
    'kn-hur':{voc:'knight',nome:'Exori Hur',tipo:'tiro',el:'fisico',mi:'machado',ef:'sangue',cd:hdN(2.4,-.15),dano:hdN(26,9),qtd:function(n){return n<3?1:n<5?2:3},fura:hdN(2,0),txt:'Whirlwind Throw: arremessa a arma com força'},
    'kn-gran':{voc:'knight',nome:'Exori Gran',tipo:'area',el:'fisico',ef:'golpe',cd:hdN(5,-.35),dano:hdN(30,11),raio:hdN(1.7,.15),txt:'Fierce Berserk: golpe forte em todos em volta'},
    'kn-mas':{voc:'knight',nome:'Exori Mas',tipo:'area',el:'fisico',ef:'explo',cd:hdN(8,-.6),dano:hdN(26,10),raio:hdN(3.4,.2),txt:'Groundshaker: treme o chão numa área grande'},
    'kn-amp':{voc:'knight',nome:'Exori Amp Kor',tipo:'corrente',el:'fisico',mi:'espada',ef:'sangue',cd:hdN(10,-1),dano:hdN(34,12),pulos:function(n){return 1+n},execu:function(n){return 2+.25*(n-1)},txt:'Executioner\'s Throw: a arma ricocheteia e dá dano extra em quem tem menos de 30% de vida'},
    'kn-utamo':{voc:'knight',nome:'Utamo Tempo',tipo:'ativavel',cd:hdN(35,-3),dur:hdN(5,1),txt:'Ativável: fica muito tank (85% menos dano) por alguns segundos'},
    'kn-arm':{voc:'knight',nome:'Pontos de Armadura',tipo:'escudo',val:.07,txt:'-7% de dano recebido'},
    'kn-vida':{voc:'knight',nome:'Pontos de HP',tipo:'vida',val:40,txt:'+40 de vida máxima'},
    'kn-vel':{voc:'knight',nome:'Velocidade',tipo:'vel',val:.08,txt:'+8% de velocidade'},
    'kn-atk':{voc:'knight',nome:'Velocidade de ataque',tipo:'atk',val:.09,txt:'Machado 9% mais rápido'},

    'pa-gcon':{voc:'paladin',nome:'Exori Gran Con',tipo:'tiro',el:'fisico',mi:'eterea',ef:'bloq',cd:hdN(3.6,-.25),dano:hdN(48,16),qtd:hdN(1,0),fura:hdN(1,0),grande:1,txt:'Strong Ethereal Spear: lança fortíssima no monstro mais perto'},
    'pa-caldera':{voc:'paladin',nome:'Exevo Mas San',tipo:'area',el:'santo',ef:'santo',cd:hdN(6,-.4),dano:hdN(30,10),raio:hdN(2.6,.2),txt:'Divine Caldera: luz sagrada em volta de você'},
    'pa-moe':{voc:'paladin',nome:'Exori Dir Moe',tipo:'alvoArea',el:'fisico',mi:'eterea',ef:'bloq',cd:hdN(4,-.25),dano:hdN(22,8),raio:hdN(1.5,.1),qtd:function(n){return n<4?1:2},txt:'Ethereal Barrage: rajada no monstro e em volta dele'},
    'pa-grenade':{voc:'paladin',nome:'Exevo Tempo Mas San',tipo:'granada',el:'santo',ef:'santo',cd:hdN(14,-1.5),dano:hdN(80,28),raio:hdN(2.2,.2),txt:'Divine Grenade: marca o chão e explode depois de 3 segundos'},
    'pa-utito':{voc:'paladin',nome:'Utito Tempo San',tipo:'ativavel',cd:hdN(35,-3),dur:hdN(6,1),txt:'Ativável: dobra todo o seu dano por alguns segundos'},
    'pa-dist':{voc:'paladin',nome:'Distance Fighting',tipo:'forca',val:.13,txt:'+13% de dano'},
    'pa-vida':{voc:'paladin',nome:'Pontos de HP',tipo:'vida',val:28,txt:'+28 de vida máxima'},
    'pa-vel':{voc:'paladin',nome:'Velocidade',tipo:'vel',val:.08,txt:'+8% de velocidade'},
    'pa-atk':{voc:'paladin',nome:'Velocidade de ataque',tipo:'atk',val:.09,txt:'Flechas 9% mais rápidas'},

    'so-maxflam':{voc:'sorcerer',nome:'Exori Max Flam',tipo:'tiro',el:'fogo',mi:'fogo',ef:'fogoArea',cd:hdN(5,-.4),dano:hdN(60,20),qtd:hdN(1,0),fura:hdN(1,0),grande:1,txt:'Ultimate Flame Strike: fogo fortíssimo no monstro mais perto'},
    'so-gfw':{voc:'sorcerer',nome:'Exevo Gran Flam Hur',tipo:'onda',el:'fogo',ef:'fogo',cd:hdN(5,-.35),dano:hdN(30,11),alc:hdN(4,.4),txt:'Great Fire Wave: onda de fogo na frente'},
    'so-echo':{voc:'sorcerer',nome:'Death Echo',tipo:'alvoArea',el:'morte',mi:'morte',ef:'morte',cd:hdN(6,-.4),dano:hdN(24,9),raio:hdN(1.3,.1),eco:2.4,qtd:hdN(1,0),txt:'Death Echo: morte numa área e, 1 segundo depois, numa área maior com 50% a mais'},
    'so-hell':{voc:'sorcerer',nome:'Exevo Gran Mas Flam',tipo:'area',el:'fogo',ef:'fogoArea',cd:hdN(14,-1),dano:hdN(45,16),raio:hdN(4,.25),txt:'Hell\'s Core: explosão de fogo enorme em volta'},
    'so-doom':{voc:'sorcerer',nome:'Doom',tipo:'ativavel',cd:hdN(45,-4),dano:hdN(220,90),txt:'Ativável: magia que bate na tela toda com o maior dano do jogo'},
    'so-ml':{voc:'sorcerer',nome:'Pontos de magia',tipo:'forca',val:.13,txt:'+13% de dano'},
    'so-vida':{voc:'sorcerer',nome:'Pontos de HP',tipo:'vida',val:18,txt:'+18 de vida máxima'},
    'so-vel':{voc:'sorcerer',nome:'Velocidade',tipo:'vel',val:.08,txt:'+8% de velocidade'},
    'so-atk':{voc:'sorcerer',nome:'Velocidade de ataque',tipo:'atk',val:.09,txt:'Bolas de fogo 9% mais rápidas'},

    'dr-maxfrigo':{voc:'druid',nome:'Exori Max Frigo',tipo:'tiro',el:'gelo',mi:'gelo',ef:'gelo',cd:hdN(5,-.4),dano:hdN(58,19),qtd:hdN(1,0),fura:hdN(1,0),grande:1,txt:'Ultimate Ice Strike: gelo fortíssimo no monstro mais perto'},
    'dr-terra':{voc:'druid',nome:'Exevo Tera Hur',tipo:'onda',el:'terra',ef:'terra',cd:hdN(5,-.35),dano:hdN(28,10),alc:hdN(4,.4),txt:'Terra Wave: onda de terra na frente'},
    'dr-fork':{voc:'druid',nome:'Exevo Fur Frigo',tipo:'corrente',el:'gelo',mi:'geloP',ef:'gelo',cd:hdN(6,-.4),dano:hdN(22,8),pulos:function(n){return 1+n},txt:'Forked Glacier: o gelo pula do monstro para os que estão perto'},
    'dr-winter':{voc:'druid',nome:'Exevo Gran Mas Frigo',tipo:'area',el:'gelo',ef:'geloArea',cd:hdN(14,-1),dano:hdN(43,15),raio:hdN(4,.25),txt:'Eternal Winter: tempestade de gelo enorme em volta'},
    'dr-para':{voc:'druid',nome:'Paralyze',tipo:'ativavel',cd:hdN(35,-3),raio:hdN(4,.5),dur:hdN(3,.6),txt:'Ativável: runa Paralyze em área, os monstros ficam parados alguns segundos'},
    'dr-ml':{voc:'druid',nome:'Pontos de magia',tipo:'forca',val:.13,txt:'+13% de dano'},
    'dr-vida':{voc:'druid',nome:'Pontos de HP',tipo:'vida',val:20,txt:'+20 de vida máxima'},
    'dr-vel':{voc:'druid',nome:'Velocidade',tipo:'vel',val:.08,txt:'+8% de velocidade'},
    'dr-atk':{voc:'druid',nome:'Velocidade de ataque',tipo:'atk',val:.09,txt:'Bolas de gelo 9% mais rápidas'}
  };
  var HD_ICO={vida:['p'],forca:['e','vermelho'],escudo:['e','bloq'],vel:['e','puff'],atk:null};
  var HD_ATIV_ICO={'kn-utamo':['e','azul'],'pa-utito':['e','vermelho'],'so-doom':['e','morte'],'dr-para':['e','paralisa']};
  var HD_MAX=5;
  var HD_IMGS={grama:'grama.png',monstros:'monstros.webp',efeitos:'efeitos.webp',pocao:'pocao.png',ouro:'ouro.png'};
  var hd={estado:'menu',img:{},pronto:0,raf:0,teclas:{},toque:null,top:null};
  Object.keys(HD_IMGS).forEach(function(n){var i=new Image();i.onload=function(){hd.pronto++;if(hd.estado==='menu')setTimeout(hdMenu,30);if(hd.pronto===5&&hd.estado==='espera')hdVocacoes()};hd.img[n]=i});
  var hdCarregou=false;
  function hdCarregar(){if(hdCarregou)return;hdCarregou=true;Object.keys(HD_IMGS).forEach(function(n){hd.img[n].src='hordas/'+HD_IMGS[n]})}
  var hdCv=$('hd-canvas'),hdCtx=hdCv.getContext('2d');
  function hdXpPara(l){return 8+Math.floor(4*Math.pow(l,1.7))}
  function hdRec(){try{return JSON.parse(localStorage.getItem('bnh-hordas-rec2'))||{}}catch(e){return{}}}
  function hdFmt(s){s=Math.floor(s);return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
  function hdEsc(t){return String(t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function hdMil(n){return Math.floor(n).toLocaleString('pt-BR')}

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
    // ícone (canvas 64x64) com um quadro de efeito ou míssil do Tibia
    var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');x.imageSmoothingEnabled=false;
    var ef=hd.img.efeitos;
    if(!ico){}
    else if(ico[0]==='p'){x.drawImage(hd.img.pocao,0,0,32,32,8,8,48,48)}
    else if(ico[0]==='o'){x.drawImage(hd.img.ouro,0,0,32,32,8,8,48,48)}
    else if(ico[0]==='m'){x.drawImage(ef,5*64+26,HD_MI[ico[1]]*64+26,44,44,0,0,64,64)}
    else{var e=HD_EF[ico[1]];x.drawImage(ef,Math.floor(e[1]/2)*64+20,e[0]*64+20,44,44,0,0,64,64)}
    return c.toDataURL();
  }
  function hdIcoSp(id){
    var s=HD_SP[id];if(s.tipo==='ativavel')return HD_ATIV_ICO[id];
    if(s.tipo==='atk')return['m',HD_VOC[s.voc].auto.mi];
    if(HD_ICO.hasOwnProperty(s.tipo))return HD_ICO[s.tipo];
    return s.mi&&s.tipo!=='area'?['m',s.mi]:['e',s.ef];
  }
  function hdMenu(){
    hd.estado='menu';$('hd-hud').hidden=true;$('hd-magias').innerHTML='';$('hd-ativ').hidden=true;hdRecs();
    var logado=!!usuario;$('hd-tela').classList.add('hd-tela-menu');
    hdTela('<h3 class="hd-t">Hordas</h3><p class="hd-sub">Sobreviva o máximo que conseguir</p>'+
      '<button type="button" class="btn btn-roxo hd-jogar" data-hd="jogar">Jogar</button>'+
      (logado?'<p class="hd-dica">Cada monstro morto vale 1 ponto. Quando você morre, os pontos da partida vão para o ranking.</p>':'<p class="hd-dica">Entre com a Twitch para jogar com o seu outfit e para os seus pontos irem para o ranking. Sem entrar, você joga de Citizen e só por diversão.</p>'));
    hdDesenharFundo();
  }
  function hdVocacoes(){
    $('hd-tela').classList.remove('hd-tela-menu');
    if(hd.pronto<5){hd.estado='espera';hdTela('<p class="hd-sub">Carregando os monstros...</p>');return}
    hd.estado='voc';
    var h='<h3 class="hd-t hd-t-p">Escolha sua vocação</h3><div class="hd-cartas hd-cartas-4">';
    Object.keys(HD_VOC).forEach(function(k){var v=HD_VOC[k];
      h+='<button type="button" class="hd-carta" data-voc="'+k+'"><img src="'+hdIco(v.ico)+'" alt=""><b>'+v.nome+'</b><span>'+v.desc+'</span><small>'+v.vida+' de vida · ataque: '+v.auto.nome.toLowerCase()+'</small></button>'});
    hdTela(h+'</div>');
  }
  function hdNivel(){
    hd.estado='nivel';var j=hd.j,pool=Object.keys(HD_SP).filter(function(id){return HD_SP[id].voc===j.voc&&(j.sp[id]||0)<HD_MAX});
    var op=[];while(op.length<3&&pool.length){op.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])}
    var h='<h3 class="hd-t hd-t-p">Level '+j.lv+'!</h3><p class="hd-sub">Escolha uma melhoria</p><div class="hd-cartas">';
    op.forEach(function(id){var s=HD_SP[id],n=(j.sp[id]||0)+1;
      h+='<button type="button" class="hd-carta'+(s.tipo==='ativavel'?' hd-carta-ativ':'')+'" data-sp="'+id+'"><img src="'+hdIco(hdIcoSp(id))+'" alt=""><b>'+s.nome+'</b><em>'+(n===1?'Nova!':'Nível '+n)+'</em><span>'+hdDesc(id,n)+'</span></button>'});
    if(!op.length)h+='<button type="button" class="hd-carta" data-sp="pocao"><img src="'+hdIco(['p'])+'" alt=""><b>Poção</b><span>Recupera toda a vida</span></button>';
    hdTela(h+'</div>');
  }
  function hdDesc(id,n){
    var s=HD_SP[id];
    if(s.tipo==='ativavel'){
      if(n===1)return s.txt+(id==='so-doom'?' ('+Math.round(s.dano(1))+' de dano)':'')+'. Use com Espaço ou no botão.';
      var d=['recarrega em '+Math.round(s.cd(n))+' s'];if(s.dur)d.push('dura '+(+s.dur(n).toFixed(1)).toLocaleString('pt-BR')+' s');if(s.dano)d.push('dano '+Math.round(s.dano(n)));if(s.raio)d.push('área maior');return d.join(', ');
    }
    if(!s.cd)return s.txt;var t=s.txt;
    if(n>1){var d2=[];var a=Math.round(s.dano(n)),b=Math.round(s.dano(n-1));if(a!==b)d2.push('dano '+b+' → '+a);
      if(s.qtd&&s.qtd(n)!==s.qtd(n-1))d2.push(s.qtd(n)+' alvos');if(s.pulos&&s.pulos(n)!==s.pulos(n-1))d2.push('pula em '+s.pulos(n)+' monstros');
      if((s.raio||s.alc)&&n>1)d2.push('área maior');if(s.cd(n)<s.cd(n-1))d2.push('mais rápido');t=d2.join(', ')}
    else t+=' ('+Math.round(s.dano(1))+' de dano)';
    return t;
  }
  function hdPausa(){if(hd.estado!=='jogando')return;hd.estado='pausa';hdTela('<h3 class="hd-t">Pausado</h3><button type="button" class="btn btn-roxo" data-hd="voltar">Continuar</button><button type="button" class="btn btn-linha hd-sair" data-hd="sair">Desistir</button>')}
  function hdMorreu(){
    var j=hd.j;hd.estado='morto';$('hd-ativ').hidden=true;var r=hdRec(),novo=false;
    if(!r[j.voc]||j.mortos>r[j.voc].p){r[j.voc]={p:j.mortos,t:Math.floor(j.t),lv:j.lv};novo=true;try{localStorage.setItem('bnh-hordas-rec2',JSON.stringify(r))}catch(e){}}
    hdRecs();
    hdTela('<h3 class="hd-t hd-t-morte">Você morreu</h3>'+(novo?'<p class="hd-novo">Seu melhor de '+HD_VOC[j.voc].nome+'!</p>':'')+
      '<div class="hd-res"><span><small>Pontos</small><b>'+hdMil(j.mortos)+'</b></span><span><small>Tempo</small><b>'+hdFmt(j.t)+'</b></span><span><small>Level</small><b>'+j.lv+'</b></span><span><small>Gold</small><b>'+hdMil(j.ouro)+'</b></span></div>'+
      '<p class="hd-dica" id="hd-envio">'+(usuario?(hd.partida?'Mandando seus pontos para o ranking...':'Seus pontos não foram para o ranking: a partida não foi registrada no começo.'):'Entre com a Twitch para seus pontos irem para o ranking.')+'</p>'+
      '<button type="button" class="btn btn-roxo" data-hd="jogar">Jogar de novo</button>');
    hdTerminar();
  }
  function hdRecs(){var r=hdRec(),h='';Object.keys(HD_VOC).forEach(function(k){var x=r[k];h+='<div><b>'+HD_VOC[k].nome+'</b><span>'+(x?hdMil(x.p)+' pontos · '+hdFmt(x.t):'-')+'</span></div>'});$('hd-recs').innerHTML=h}
  $('hd-tela').addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    if(b.dataset.hd==='jogar'){hdCarregar();hdMontarBoneco();hdVocacoes()}
    else if(b.dataset.hd==='voltar'){hdTela('');hd.estado='jogando';hd.ult=performance.now();hdLoop()}
    else if(b.dataset.hd==='sair'){hdMorreu()}
    else if(b.dataset.voc){hdComecar(b.dataset.voc)}
    else if(b.dataset.sp){hdEscolher(b.dataset.sp)}
  });
  $('hd-pausa-btn').addEventListener('click',hdPausa);
  $('hd-ativ').addEventListener('click',function(){hdAtivar()});

  // ===== banco: começo e fim da partida, ranking (supabase/hordas.sql) =====
  function hdIniciar(voc){
    hd.partida=null;if(!usuario)return;var j=hd.j;
    sb.rpc('hd_iniciar',{p_vocacao:voc}).then(function(r){if(hd.j===j&&r.data&&r.data.ok)hd.partida=r.data.id},function(){});
  }
  function hdTerminar(){
    var j=hd.j,id=hd.partida,el;hd.partida=null;if(!id||!usuario)return;
    sb.rpc('hd_terminar',{p_id:id,p_pontos:j.mortos,p_segundos:Math.floor(j.t),p_level:j.lv,p_gold:j.ouro}).then(function(r){
      el=$('hd-envio');var d=r.data;
      if(r.error||!d||!d.ok){if(el)el.textContent=(d&&d.erro)||'Não deu pra mandar os pontos agora.';return}
      if(el)el.innerHTML='Pontos no ranking! Seu recorde: <b>'+hdMil(d.recorde)+'</b>'+(d.posicao?' · '+d.posicao+'º lugar':'');
      hdCarregarPlacar(true);
    },function(){el=$('hd-envio');if(el)el.textContent='Não deu pra mandar os pontos agora.'});
  }
  function hdCarregarPlacar(forcar){
    if(!forcar&&location.hash!=='#hordas'){hd.placarVelho=true;return}
    hd.placarVelho=false;
    sb.rpc('hd_placar').then(function(r){var d=r.data;if(r.error||!d){hdTop(null);return}hd.top=d.top||[];hdTop(hd.top)},function(){hdTop(null)});
  }
  function hdTop(l){
    var ol=$('hd-top');if(!ol)return;
    if(!l){ol.innerHTML='<li class="vazio">O ranking aparece aqui assim que o jogo estiver ligado.</li>';return}
    if(!l.length){ol.innerHTML='<li class="vazio">Ninguém entrou no ranking ainda. Seja o primeiro!</li>';return}
    ol.innerHTML=l.map(function(x){
      var nome=x.login?'<button type="button" class="fh-top-nome" data-perfil="'+ppEsc(x.login)+'">'+ppEsc(x.nome)+'</button>':'<span class="fh-top-nome">'+ppEsc(x.nome)+'</span>';
      var v=HD_VOC[x.vocacao];
      return '<li'+(x.eu?' class="eu"':'')+'><span class="fh-top-pos">'+x.posicao+'</span><span class="fh-rk-quem">'+(x.foto?'<img src="'+ppEsc(x.foto)+'" alt="" loading="lazy">':'<i></i>')+nome+'</span>'
        +'<span class="fh-rk-num" data-rot="Vocação">'+(v?v.nome:'-')+'</span><span class="fh-rk-num" data-rot="Tempo">'+hdFmt(x.segundos||0)+'</span><b class="fh-rk-num" data-rot="Pontos">'+hdMil(x.pontos)+'</b></li>'}).join('');
  }
  // chamado no login/logout (19-rankings-e-inicio)
  function hdContaMudou(){if(hd.estado==='menu')hdMenu();hdCarregarPlacar()}

  // ===== partida =====
  function hdComecar(voc){
    var v=HD_VOC[voc];
    hd.j={voc:voc,t:0,lv:1,xp:0,mortos:0,ouro:0,sp:{},cds:{auto:0},vida:v.vida,vidaMax:v.vida,x:0,y:0,dir:2,anda:0,
      mon:[],tiros:[],efs:[],txts:[],itens:[],marcas:[],ecos:[],spawn:0,horda:60,chefe:300,niveis:0,banner:null,ativ:null,ativCd:0,utamo:0,utito:0,clarao:0};
    hdTela('');$('hd-hud').hidden=false;hd.estado='jogando';hdMagias();hdIniciar(voc);hd.ult=performance.now();hdLoop();
  }
  function hdEscolher(id){
    var j=hd.j;if(id==='pocao')j.vida=j.vidaMax;else{j.sp[id]=(j.sp[id]||0)+1;var s=HD_SP[id];if(s.tipo==='vida'){j.vidaMax+=s.val;j.vida+=s.val}if(s.tipo==='ativavel'){j.ativ=id;if(j.sp[id]===1)j.ativCd=0}}
    hdMagias();j.niveis--;if(j.niveis>0){hdSobe();hdNivel();return}
    hdTela('');hd.estado='jogando';hd.ult=performance.now();hdLoop();
  }
  function hdSobe(){var j=hd.j,p=HD_VOC[j.voc].porLv;j.lv++;j.vidaMax+=p;j.vida+=p;j.subiu={t:0,de:j.lv-1}}
  function hdSoma(tipo){var j=hd.j,t=0;for(var id in j.sp){var s=HD_SP[id];if(s.tipo===tipo)t+=s.val*j.sp[id]}return t}
  function hdMagias(){
    var j=hd.j,v=HD_VOC[j.voc],h='<span class="hd-mg" title="Ataque automático: '+v.auto.nome+'"><img src="'+hdIco(['m',v.auto.mi])+'" alt=""></span>';
    Object.keys(j.sp).forEach(function(id){if(HD_SP[id].tipo==='ativavel')return;h+='<span class="hd-mg" title="'+hdEsc(HD_SP[id].nome)+'"><img src="'+hdIco(hdIcoSp(id))+'" alt=""><b>'+j.sp[id]+'</b></span>'});$('hd-magias').innerHTML=h;
    var a=$('hd-ativ');a.hidden=!j.ativ;if(j.ativ){a.querySelector('img').src=hdIco(HD_ATIV_ICO[j.ativ]);a.querySelector('.hd-ativ-nome').textContent=HD_SP[j.ativ].nome+' ('+j.sp[j.ativ]+')';hdAtivHud()}
  }
  function hdAtivHud(){
    var j=hd.j,a=$('hd-ativ');if(!j||!j.ativ)return;var s=HD_SP[j.ativ],tot=s.cd(j.sp[j.ativ]),p=Math.max(0,j.ativCd)/tot;
    a.classList.toggle('pronto',j.ativCd<=0);a.querySelector('.hd-ativ-cd').style.height=(p*100)+'%';a.querySelector('.hd-ativ-seg').textContent=j.ativCd>0?Math.ceil(j.ativCd):'';
  }
  function hdAtivar(){
    var j=hd.j;if(!j||hd.estado!=='jogando'||!j.ativ||j.ativCd>0)return;
    var id=j.ativ,s=HD_SP[id],n=j.sp[id];j.ativCd=s.cd(n);
    if(id==='kn-utamo'){j.utamo=s.dur(n);hdEf(j.x,j.y,'azul')}
    else if(id==='pa-utito'){j.utito=s.dur(n);hdEf(j.x,j.y,'vermelho')}
    else if(id==='dr-para'){var R=s.raio(n)*HD_T;j.mon.forEach(function(m){if(Math.hypot(m.x-j.x,m.y-j.y)<=R+m.r){m.para=s.dur(n);hdEf(m.x,m.y,'paralisa')}});hdAreaEf(j.x,j.y,s.raio(n),'paralisa',.35)}
    else if(id==='so-doom'){
      // bate em todos os monstros que estão na tela
      var w=HD_VW*HD_T/2+20,h=HD_VH*HD_T/2+20;j.clarao=.5;
      for(var a=-Math.ceil(HD_VW/2);a<=Math.ceil(HD_VW/2);a++)for(var b=-Math.ceil(HD_VH/2);b<=Math.ceil(HD_VH/2);b++)if((a+b)%2===0)hdEf(hdTile(j.x)+a*HD_T,hdTile(j.y)+b*HD_T,'morte');
      j.mon.slice().forEach(function(m){if(Math.abs(m.x-j.x)<=w&&Math.abs(m.y-j.y)<=h)hdBate(m,hdDano(s.dano(n)),'morte')});
    }
    hdAtivHud();
  }

  // ===== controles =====
  var HD_TEC={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
  document.addEventListener('keydown',function(e){
    if(location.hash!=='#hordas')return;
    if(e.code==='Escape'||e.code==='KeyP'){if(hd.estado==='jogando'){hdPausa();e.preventDefault()}else if(hd.estado==='pausa'){hdTela('');hd.estado='jogando';hd.ult=performance.now();hdLoop();e.preventDefault()}return}
    if((e.code==='Space'||e.code==='KeyQ')&&hd.estado==='jogando'){hdAtivar();e.preventDefault();return}
    var k=HD_TEC[e.code];if(!k||hd.estado!=='jogando')return;hd.teclas[k]=true;e.preventDefault();
  });
  document.addEventListener('keyup',function(e){var k=HD_TEC[e.code];if(k)hd.teclas[k]=false});
  window.addEventListener('blur',function(){hd.teclas={};hdPausa()});
  document.addEventListener('visibilitychange',function(){if(document.hidden)hdPausa()});
  window.addEventListener('hashchange',function(){if(location.hash!=='#hordas')hdPausa();else{if(hd.estado==='menu'){hdCarregar();setTimeout(hdMenu,60)}if(hd.top===null||hd.placarVelho)hdCarregarPlacar()}});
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
  function hdDano(base){var j=hd.j;return base*(1+hdSoma('forca'))*(1+.03*(j.lv-1))*(j.utito>0?2:1)*(.85+Math.random()*.3)}
  function hdBate(m,d,el){
    var j=hd.j;if(m.hp<=0)return;d=Math.max(1,Math.round(d));m.hp-=d;m.pisca=.12;
    j.txts.push({x:m.x,y:m.y-m.alto,t:0,dur:.8,txt:d,cor:HD_COR[el]||'#fff'});
    if(m.hp<=0){
      j.mortos++;j.efs.push({x:m.x,y:m.y,ef:'puff',t:0});
      j.txts.push({x:m.x,y:m.y-m.alto-8,t:0,dur:1,txt:m.xp,cor:'#fff'});j.xp+=m.xp;
      for(var g=0;g<(m.chefe?10:1);g++)j.itens.push({x:m.x+(g?(Math.random()-.5)*40:0),y:m.y+(g?(Math.random()-.5)*40:0),ouro:true});
      if(m.chefe||Math.random()<.012)j.itens.push({x:m.x+12,y:m.y+6});
      if(j.itens.length>500)j.itens.splice(0,j.itens.length-500);
      while(j.xp>=hdXpPara(j.lv+j.niveis)){j.xp-=hdXpPara(j.lv+j.niveis);j.niveis++}
    }
  }
  function hdEf(x,y,ef,esc){hd.j.efs.push({x:x,y:y,ef:ef,t:0,esc:esc||1})}
  function hdTile(v){return Math.floor(v/HD_T)*HD_T+HD_T/2}
  // efeito em cada sqm dentro do raio (igual às magias de área do Tibia); salto = só alguns sqm (pra não pesar)
  function hdAreaEf(cx,cy,r,ef,salto){var tx=hdTile(cx),ty=hdTile(cy),R=Math.ceil(r);for(var a=-R;a<=R;a++)for(var b=-R;b<=R;b++)if(a*a+b*b<=r*r+.3&&(!salto||Math.random()<salto))hdEf(tx+a*HD_T,ty+b*HD_T,ef)}
  function hdArea(cx,cy,r,dano,el){var j=hd.j,R=r*HD_T,l=j.mon.slice();for(var i=0;i<l.length;i++){var m=l[i],dx=m.x-cx,dy=m.y-cy;if(dx*dx+dy*dy<=(R+m.r*.6)*(R+m.r*.6))hdBate(m,hdDano(dano),el)}}
  function hdTiro(o){var j=hd.j,dx=o.ax-j.x,dy=o.ay-j.y,l=Math.hypot(dx,dy)||1;o.x=j.x;o.y=j.y-6;o.vx=dx/l*440;o.vy=dy/l*440;if(o.vida==null)o.vida=1.5;o.ja=[];j.tiros.push(o)}
  function hdVira(dx,dy){var j=hd.j;if(Math.abs(dx)>Math.abs(dy))j.dir=dx>0?1:3;else j.dir=dy>0?2:0}
  function hdLanca(id,n){
    var j=hd.j,s=HD_SP[id],dano=s.dano(n),alc=9*HD_T;
    if(s.tipo==='tiro'){
      var alvos=[];for(var k=0;k<s.qtd(n);k++){var a=hdPerto(j.x,j.y,alc,alvos);if(!a)break;alvos.push(a);hdTiro({ax:a.x,ay:a.y,dano:dano,el:s.el,mi:s.mi,ef:s.ef,fura:s.fura(n),esc:s.grande?1.6:1})}
      return alvos.length>0;
    }
    if(s.tipo==='area'){if(!hdPerto(j.x,j.y,(s.raio(n)+.8)*HD_T))return false;hdAreaEf(j.x,j.y,s.raio(n),s.ef,s.raio(n)>3?.6:0);hdArea(j.x,j.y,s.raio(n),dano,s.el);return true}
    if(s.tipo==='alvoArea'||s.tipo==='granada'){
      var usados=[];for(var r=0;r<(s.qtd?s.qtd(n):1);r++){var t=hdPerto(j.x,j.y,alc,usados);if(!t)break;usados.push(t);
        var tx=hdTile(t.x),ty=hdTile(t.y);
        if(s.tipo==='granada'){j.marcas.push({x:tx,y:ty,t:3,r:s.raio(n),dano:dano,el:s.el,ef:s.ef});continue}
        hdTiro({ax:tx,ay:ty,dano:0,el:s.el,mi:s.mi,vida:Math.hypot(tx-j.x,ty-j.y)/440,area:{x:tx,y:ty,r:s.raio(n),dano:dano,ef:s.ef,eco:s.eco}})}
      return usados.length>0;
    }
    if(s.tipo==='corrente'){
      var p=hdPerto(j.x,j.y,alc);if(!p)return false;var cad=[p],ult=p;
      for(var c=1;c<s.pulos(n)+1;c++){var prox=hdPerto(ult.x,ult.y,3.5*HD_T,cad);if(!prox)break;cad.push(prox);ult=prox}
      var ox=j.x,oy=j.y;cad.forEach(function(m,i){j.ecos.push({t:i*.12,de:{x:ox,y:oy},m:m,dano:dano,el:s.el,mi:s.mi,ef:s.ef,execu:s.execu?s.execu(n):0});ox=m.x;oy=m.y});
      return true;
    }
    if(s.tipo==='onda'){
      var alvo=hdPerto(j.x,j.y,(s.alc(n)+1)*HD_T);if(!alvo)return false;var fx=alvo.x-j.x,fy=alvo.y-j.y,fl=Math.hypot(fx,fy)||1;fx/=fl;fy/=fl;hdVira(fx,fy);
      var A=s.alc(n);for(var q=1;q<=Math.floor(A);q++){var w=Math.floor(q*.5);for(var z=-w;z<=w;z++)hdEf(j.x+fx*q*HD_T-fy*z*HD_T,j.y+fy*q*HD_T+fx*z*HD_T,s.ef)}
      var l=j.mon.slice();for(var i=0;i<l.length;i++){var m2=l[i],rx=m2.x-j.x,ry=m2.y-j.y,al=rx*fx+ry*fy,lat=Math.abs(rx*fy-ry*fx);if(al>-8&&al<=A*HD_T+m2.r&&lat<=16+al*.5+m2.r*.5)hdBate(m2,hdDano(dano),s.el)}
      return true;
    }
    return false;
  }
  function hdNasce(t,ang,dist,chefe){
    var j=hd.j,M=HD_MON[t],tier=Math.min(HD_HUNTS.length-1,Math.floor(j.t/HD_HUNT_SEG)),fim=Math.max(0,j.t-HD_HUNTS.length*HD_HUNT_SEG);
    var hp=M[1]*(1+fim/200)*(chefe?15:1),dano=(1.5+.55*Math.pow(M[1],.6))*(1+fim/400)*(chefe?2:1);
    j.mon.push({t:t,x:j.x+Math.cos(ang)*dist,y:j.y+Math.sin(ang)*dist,hp:hp,hpMax:hp,vel:Math.min(2.4,1.5+.025*tier+Math.random()*.2)*HD_T*(chefe?.85:1),
      dano:dano,xp:Math.round((1+Math.pow(M[1],.75)/2)*(chefe?20:1)),r:M[6]*(chefe?1.4:1),esc:chefe?1.4:1,chefe:!!chefe,alto:(M[4]-M[5])*(chefe?1.4:1)+4,
      cd:.5,flip:false,f:Math.random()*8,para:0,pisca:0});
  }
  // monstro da hunt atual (peso 3), da anterior (1,5) ou da de antes (0,5)
  function hdTipo(){
    var j=hd.j,h=Math.min(HD_HUNTS.length-1,Math.floor(j.t/HD_HUNT_SEG)),r=Math.random()*5,k=r<3?h:r<4.5?h-1:h-2;if(k<0)k=0;
    var l=HD_HUNTS[k];return l[Math.floor(Math.random()*l.length)];
  }
  function hdPasso(dt){
    var j=hd.j;j.t+=dt;
    // andar
    var mx=0,my=0,T=hd.teclas;if(T.u)my--;if(T.d)my++;if(T.l)mx--;if(T.r)mx++;
    if(hd.toque){var tq=hd.toque,l0=Math.hypot(tq.dx,tq.dy);if(l0>8){mx=tq.dx/l0;my=tq.dy/l0}}
    var ml=Math.hypot(mx,my);
    if(ml>0){mx/=ml;my/=ml;var v=3.4*HD_T*(1+hdSoma('vel'));j.x+=mx*v*dt;j.y+=my*v*dt;j.anda+=v*dt;hdVira(mx,my);j.andando=true}else j.andando=false;
    // magia ativável e os efeitos dela
    if(j.ativCd>0){j.ativCd-=dt;hdAtivHud()}
    if(j.utamo>0){j.utamo-=dt;if(Math.floor(j.utamo*2)!==Math.floor((j.utamo+dt)*2))hdEf(j.x,j.y,'azul')}
    if(j.utito>0){j.utito-=dt;if(Math.floor(j.utito*2)!==Math.floor((j.utito+dt)*2))hdEf(j.x,j.y,'vermelho')}
    if(j.clarao>0)j.clarao-=dt;
    // ataque automático (de longe, no monstro mais perto)
    var V=HD_VOC[j.voc];j.cds.auto-=dt;
    if(j.cds.auto<=0){var al=hdPerto(j.x,j.y,9*HD_T);if(al){hdTiro({ax:al.x,ay:al.y,dano:V.auto.dano,el:V.auto.el,mi:V.auto.mi,ef:V.auto.ef,fura:1});if(!j.andando)hdVira(al.x-j.x,al.y-j.y);j.cds.auto=V.auto.cd*Math.max(.35,1-hdSoma('atk'))}else j.cds.auto=.1}
    // magias (cada uma no seu tempo)
    for(var id in j.sp){var s=HD_SP[id];if(!s.cd||s.tipo==='ativavel')continue;j.cds[id]=(j.cds[id]||0)-dt;if(j.cds[id]<=0){if(hdLanca(id,j.sp[id]))j.cds[id]=s.cd(j.sp[id]);else j.cds[id]=.15}}
    // nascer monstros (cada vez mais e mais fortes)
    var maxVivos=Math.min(320,40+j.t*.3),porSeg=Math.min(12,.8+j.t*.01),dist=Math.hypot(HD_VW,HD_VH)*HD_T/2+40;
    j.spawn+=dt*porSeg;while(j.spawn>=1){j.spawn--;if(j.mon.length<maxVivos)hdNasce(hdTipo(),Math.random()*Math.PI*2,dist+Math.random()*60)}
    if(j.t>=j.horda){j.horda+=60;var hh=Math.min(HD_HUNTS.length-1,Math.floor(j.t/HD_HUNT_SEG)),lh=HD_HUNTS[hh],qt=Math.min(70,22+Math.floor(j.t/12));for(var h=0;h<qt;h++)hdNasce(lh[h%lh.length],h/qt*Math.PI*2,dist);j.banner={txt:'Uma horda está chegando!',t:0}}
    if(j.t>=j.chefe){j.chefe+=300;var lc=HD_HUNTS[Math.min(HD_HUNTS.length-1,Math.floor(j.t/HD_HUNT_SEG))],forte=lc.reduce(function(a,b){return HD_MON[b][1]>HD_MON[a][1]?b:a},lc[0]);hdNasce(forte,Math.random()*Math.PI*2,dist,true);j.banner={txt:'Um chefe apareceu: '+HD_MON[forte][0]+'!',t:0,cor:'#ff5050'}}
    if(j.banner){j.banner.t+=dt;if(j.banner.t>3.5)j.banner=null}
    // monstros andam até você (e se afastam um pouco uns dos outros)
    var esc=(1-Math.min(.6,hdSoma('escudo')))*(j.utamo>0?.15:1),grade={},G=40,i,m;
    for(i=0;i<j.mon.length;i++){m=j.mon[i];var key=Math.floor(m.x/G)+','+Math.floor(m.y/G);(grade[key]||(grade[key]=[])).push(m)}
    for(i=0;i<j.mon.length;i++){
      m=j.mon[i];var dx=j.x-m.x,dy=j.y-m.y,d=Math.hypot(dx,dy)||1;
      if(d>Math.hypot(HD_VW,HD_VH)*HD_T*.9&&!m.chefe){var an=Math.atan2(dy,dx)+(Math.random()-.5);m.x=j.x+Math.cos(an)*dist;m.y=j.y+Math.sin(an)*dist;continue}
      m.pisca-=dt;m.f+=dt*10;
      if(m.para>0){m.para-=dt;continue}
      var sx=0,sy=0,gx=Math.floor(m.x/G),gy=Math.floor(m.y/G);
      for(var a=-1;a<=1;a++)for(var b=-1;b<=1;b++){var cel=grade[(gx+a)+','+(gy+b)];if(!cel)continue;for(var c=0;c<cel.length;c++){var o=cel[c];if(o===m)continue;var ox=m.x-o.x,oy=m.y-o.y,od=ox*ox+oy*oy,mr=m.r+o.r;if(od<mr*mr&&od>.01){od=Math.sqrt(od);sx+=ox/od*(mr-od);sy+=oy/od*(mr-od)}}}
      var enc=m.r+12;
      if(d>enc){m.x+=dx/d*m.vel*dt;m.y+=dy/d*m.vel*dt}
      m.x+=sx*.25;m.y+=sy*.25;if(Math.abs(dx)>4)m.flip=dx>0;
      m.cd-=dt;if(d<=enc+4&&m.cd<=0){m.cd=1;var dn=Math.max(1,Math.round(m.dano*esc*(.8+Math.random()*.4)));j.vida-=dn;j.txts.push({x:j.x,y:j.y-30,t:0,dur:.8,txt:dn,cor:'#ff3b3b'});hdEf(j.x,j.y,'sangue')}
    }
    // tiros
    for(i=j.tiros.length-1;i>=0;i--){
      var t=j.tiros[i];t.x+=t.vx*dt;t.y+=t.vy*dt;t.vida-=dt;
      if(t.area){if(t.vida<=0){var A=t.area;hdAreaEf(A.x,A.y,A.r,A.ef);hdArea(A.x,A.y,A.r,A.dano,t.el);if(A.eco)j.marcas.push({x:A.x,y:A.y,t:1,r:A.eco,dano:A.dano*1.5,el:t.el,ef:A.ef,eco:true});j.tiros.splice(i,1)}continue}
      for(var k=0;k<j.mon.length&&t.fura>0;k++){var mm=j.mon[k];if(mm.hp<=0||t.ja.indexOf(mm)>=0)continue;var qx=mm.x-t.x,qy=mm.y-t.y+6;if(qx*qx+qy*qy<(mm.r+8)*(mm.r+8)){t.ja.push(mm);t.fura--;hdBate(mm,hdDano(t.dano),t.el);hdEf(mm.x,mm.y,t.ef,t.esc)}}
      if(t.vida<=0||t.fura<=0)j.tiros.splice(i,1);
    }
    // correntes (Forked Glacier, Executioner's Throw): um monstro de cada vez
    for(i=j.ecos.length-1;i>=0;i--){var e=j.ecos[i];e.t-=dt;if(e.t>0)continue;j.ecos.splice(i,1);if(e.m.hp<=0)continue;
      var dd=hdDano(e.dano);if(e.execu&&e.m.hp<e.m.hpMax*.3)dd*=e.execu;hdBate(e.m,dd,e.el);hdEf(e.m.x,e.m.y,e.ef);
      j.voos=j.voos||[];j.voos.push({x0:e.de.x,y0:e.de.y,x1:e.m.x,y1:e.m.y,mi:e.mi,t:0})}
    if(j.voos)for(i=j.voos.length-1;i>=0;i--){j.voos[i].t+=dt;if(j.voos[i].t>.15)j.voos.splice(i,1)}
    // marcas no chão (Divine Grenade, 2ª área do Death Echo)
    for(i=j.marcas.length-1;i>=0;i--){var mk=j.marcas[i];mk.t-=dt;if(mk.t<=0){hdAreaEf(mk.x,mk.y,mk.r,mk.ef,mk.r>2?.7:0);hdArea(mk.x,mk.y,mk.r,mk.dano,mk.el);j.marcas.splice(i,1)}}
    j.mon=j.mon.filter(function(o){return o.hp>0});
    // gold coins e poções: as moedas perto voam até você
    for(i=j.itens.length-1;i>=0;i--){var it=j.itens[i],ix=j.x-it.x,iy=j.y-it.y,id2=Math.hypot(ix,iy);
      if(it.ouro&&id2<2*HD_T){var vv=Math.min(id2,420*dt);it.x+=ix/(id2||1)*vv;it.y+=iy/(id2||1)*vv;id2-=vv}
      if(id2<16){j.itens.splice(i,1);if(it.ouro){j.ouro++;continue}var cu=Math.round(j.vidaMax*.3);j.vida=Math.min(j.vidaMax,j.vida+cu);hdEf(j.x,j.y,'azul');j.txts.push({x:j.x,y:j.y-30,t:0,dur:1,txt:cu,cor:'#5cff5c'})}}
    // efeitos e textos
    for(i=j.efs.length-1;i>=0;i--){j.efs[i].t+=dt;var E=HD_EF[j.efs[i].ef];if(j.efs[i].t>=E[1]*(E[1]>18?.05:.1))j.efs.splice(i,1)}
    if(j.efs.length>700)j.efs.splice(0,j.efs.length-700);
    for(i=j.txts.length-1;i>=0;i--){j.txts[i].t+=dt;if(j.txts[i].t>=j.txts[i].dur)j.txts.splice(i,1)}
    if(j.txts.length>150)j.txts.splice(0,j.txts.length-150);
    hdHud();
    if(j.vida<=0){j.vida=0;hdHud();hdDesenhar();hdMorreu();return}
    if(j.niveis>0){hdSobe();hdHud();hd.teclas={};hd.toque=null;hdDesenhar();hdNivel()}
  }
  function hdHud(){
    var j=hd.j;$('hd-vida-i').style.width=(j.vida/j.vidaMax*100)+'%';$('hd-vida-t').textContent=Math.ceil(j.vida)+' / '+j.vidaMax;
    var p=hdXpPara(j.lv);$('hd-xp-i').style.width=Math.min(100,j.xp/p*100)+'%';$('hd-xp-t').textContent='Level '+j.lv;
    $('hd-tempo').textContent=hdFmt(j.t);$('hd-mortos').textContent=hdMil(j.mortos);$('hd-ouro').textContent=hdMil(j.ouro);
  }

  // ===== desenho =====
  function hdTamanho(){
    var w=hdCv.clientWidth||672,dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(w*dpr),H=Math.round(W*HD_VH/HD_VW);
    if(hdCv.width!==W||hdCv.height!==H){hdCv.width=W;hdCv.height=H}
    return W/(HD_VW*HD_T);
  }
  function hdCorVida(p){return p>.92?'#00bc00':p>.6?'#50a150':p>.3?'#a1a100':p>.08?'#bf0a0a':'#910f0f'}
  function hdNome(c,x,y,nome,p){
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
  function hdD9(ax,ay){return (ay<-.38?0:ay>.38?2:1)*3+(ax<-.38?0:ax>.38?2:1)}
  function hdDesenhar(){
    var j=hd.j;if(!j||hd.estado==='menu'){hdDesenharFundo();return}
    var S=hdTamanho(),c=hdCtx,W=hdCv.width,H=hdCv.height;c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
    var cx=Math.round(j.x*S)/S,cy=Math.round(j.y*S)/S,vw=HD_VW*HD_T/2+40,vh=HD_VH*HD_T/2+60;
    c.setTransform(S,0,0,S,Math.round(W/2-cx*S),Math.round(H/2-cy*S));
    hdGrama(c,cx,cy);
    var I=hd.img,i;
    for(i=0;i<j.itens.length;i++){var it=j.itens[i];if(Math.abs(it.x-j.x)>vw||Math.abs(it.y-j.y)>vh)continue;c.drawImage(it.ouro?I.ouro:I.pocao,Math.round(it.x)-16,Math.round(it.y)-16)}
    // marcas da Divine Grenade piscando no chão
    for(i=0;i<j.marcas.length;i++){var mk=j.marcas[i];if(mk.eco)continue;c.globalAlpha=.35+.25*Math.sin(j.t*12);c.strokeStyle='#ffe14d';c.lineWidth=2;c.beginPath();c.arc(mk.x,mk.y,mk.r*HD_T,0,7);c.stroke();c.globalAlpha=1;var E0=HD_EF.santo;c.drawImage(I.efeitos,(Math.floor(j.t*10)%E0[1])*64,E0[0]*64,64,64,mk.x-48,mk.y-48,64,64)}
    // criaturas por ordem de altura (quem está mais embaixo fica na frente)
    var lista=[];for(i=0;i<j.mon.length;i++){var mo=j.mon[i];if(Math.abs(mo.x-j.x)<=vw&&Math.abs(mo.y-j.y)<=vh)lista.push(mo)}
    lista.push({eu:true,y:j.y});lista.sort(function(a,b){return a.y-b.y});
    for(i=0;i<lista.length;i++){
      var m=lista[i];
      if(m.eu){
        var fr=j.andando?1+Math.floor(j.anda/8)%8:0,bn=hd.boneco&&hd.boneco[j.dir][fr];
        if(bn)c.drawImage(bn,Math.round(j.x)-48,Math.round(j.y)-50);else{c.fillStyle='#c13cff';c.beginPath();c.arc(j.x,j.y,10,0,7);c.fill()}
        continue;
      }
      var M=HD_MON[m.t],q=Math.floor(m.f)%M[2];if(m.para>0)q=0;
      c.save();c.translate(Math.round(m.x),Math.round(m.y));if(m.flip)c.scale(-1,1);if(m.esc!==1)c.scale(m.esc,m.esc);
      if(m.pisca>0)c.globalAlpha=.75;
      c.drawImage(I.monstros,q*64,m.t*64,64,64,-M[3],-M[4],64,64);c.restore();
    }
    // tiros e efeitos (por cima de tudo, como no Tibia)
    for(i=0;i<j.tiros.length;i++){var t=j.tiros[i],l=Math.hypot(t.vx,t.vy);c.drawImage(I.efeitos,hdD9(t.vx/l,t.vy/l)*64,HD_MI[t.mi]*64,64,64,Math.round(t.x)-48,Math.round(t.y)-48,64,64)}
    if(j.voos)for(i=0;i<j.voos.length;i++){var vo=j.voos[i],p=Math.min(1,vo.t/.15),vx=vo.x1-vo.x0,vy=vo.y1-vo.y0,vl=Math.hypot(vx,vy)||1;c.drawImage(I.efeitos,hdD9(vx/vl,vy/vl)*64,HD_MI[vo.mi]*64,64,64,Math.round(vo.x0+vx*p)-48,Math.round(vo.y0+vy*p)-48,64,64)}
    for(i=0;i<j.efs.length;i++){var e=j.efs[i];if(Math.abs(e.x-j.x)>vw||Math.abs(e.y-j.y)>vh)continue;var E=HD_EF[e.ef],ph=Math.min(E[1]-1,Math.floor(e.t/(E[1]>18?.05:.1)));
      if(e.esc&&e.esc!==1){var z=64*e.esc;c.drawImage(I.efeitos,ph*64,E[0]*64,64,64,Math.round(e.x-48*e.esc),Math.round(e.y-48*e.esc),z,z)}else c.drawImage(I.efeitos,ph*64,E[0]*64,64,64,Math.round(e.x)-48,Math.round(e.y)-48,64,64)}
    // nomes e barras
    var poucos=lista.length<45;
    for(i=0;i<lista.length;i++){var o=lista[i];if(o.eu)continue;hdNome(c,Math.round(o.x),Math.round(o.y-o.alto),poucos||o.chefe||o.r>14?HD_MON[o.t][0]:'',o.hp/o.hpMax)}
    hdNome(c,Math.round(j.x),Math.round(j.y-36),usuario?($('mc-nome').textContent||'Você'):'Você',j.vida/j.vidaMax);
    // números de dano e de experiência
    c.font='bold 11px Verdana,Tahoma,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';
    for(i=0;i<j.txts.length;i++){var x=j.txts[i],yy=x.y-x.t*28;c.globalAlpha=Math.min(1,(x.dur-x.t)*3);c.strokeText(x.txt,x.x,yy);c.fillStyle=x.cor;c.fillText(x.txt,x.x,yy)}
    c.globalAlpha=1;
    // mensagens no meio da tela
    c.setTransform(S,0,0,S,0,0);
    if(j.clarao>0){c.fillStyle='rgba(120,40,200,'+(j.clarao*.6)+')';c.fillRect(0,0,HD_VW*HD_T,HD_VH*HD_T)}
    if(j.utamo>0||j.utito>0){c.fillStyle=j.utamo>0?'rgba(60,140,255,.08)':'rgba(255,60,60,.08)';c.fillRect(0,0,HD_VW*HD_T,HD_VH*HD_T)}
    if(j.banner){c.globalAlpha=Math.min(1,(3.5-j.banner.t)*2);c.font='bold 15px Verdana,Tahoma,sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#000';c.strokeText(j.banner.txt,HD_VW*HD_T/2,60);c.fillStyle=j.banner.cor||'#ff9a1f';c.fillText(j.banner.txt,HD_VW*HD_T/2,60);c.globalAlpha=1}
    if(j.subiu){j.subiu.t+=1/60;if(j.subiu.t<3){c.font='bold 13px Verdana,Tahoma,sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#000';var msg='Você subiu do Level '+j.subiu.de+' para o Level '+j.lv+'.';c.strokeText(msg,HD_VW*HD_T/2,HD_VH*HD_T-40);c.fillStyle='#fff';c.fillText(msg,HD_VW*HD_T/2,HD_VH*HD_T-40)}else j.subiu=null}
    if(hd.toque&&Math.hypot(hd.toque.dx,hd.toque.dy)>8){var r=hdCv.getBoundingClientRect(),k=HD_VW*HD_T/r.width,px=(hd.toque.x-r.left)*k,py=(hd.toque.y-r.top)*k;c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;c.beginPath();c.arc(px,py,26,0,7);c.stroke();var dl=Math.min(26,Math.hypot(hd.toque.dx,hd.toque.dy)*k),an=Math.atan2(hd.toque.dy,hd.toque.dx);c.fillStyle='rgba(193,60,255,.6)';c.beginPath();c.arc(px+Math.cos(an)*dl,py+Math.sin(an)*dl,11,0,7);c.fill()}
  }
  window.addEventListener('resize',function(){if(location.hash==='#hordas')hdDesenhar()});
  if(window.ResizeObserver)new ResizeObserver(function(){if(location.hash==='#hordas'&&hd.estado!=='jogando')hdDesenhar()}).observe(hdCv);
  if(location.hash==='#hordas'){hdCarregar();hdCarregarPlacar(true)}
  // ?teste=1: ganchos só para testar a prévia (avançar o tempo, trocar o outfit)
  if(/[?&]teste=1/.test(location.search))window.bnhHordas={hd:hd,passo:function(n,dt){for(var i=0;i<n&&hd.estado==='jogando';i++)hdPasso(dt||1/30);hdDesenhar()},
    outfit:function(o){ofMeu=Object.assign({},ofMeu,o);ofGanhos[o.outfit]={tem:true,addons:3};hdMontarBoneco()},escolher:hdEscolher,ativar:hdAtivar,top:hdTop};
  hdMenu();
