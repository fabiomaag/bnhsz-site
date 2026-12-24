  /* ===== 21/12 Games > Tibia Survivors (#tibia-survivors; antes Hordas e Endless Respawn; no código continua hd-/hordas, supabase/hordas.sql) =====
     Jogo de sobreviver às hordas (gênero "survivors"), original do BNH, com desenhos do Tibia:
     - mapa: gerado na hora com o chão do Tibia (grama, deserto, pedra cinza, rios e lagos) e as bordas do jogo, mais pedras e
       cactos que não deixam passar e flores; desenhos em hordas/mapa.webp (células de 64x64, posições em HD_MP);
     - personagem: o outfit e os addons da Minha conta (ofMeu, do 15-set-outfit), andando com os quadros de
       outfit-andar/<looktype>.png (linhas = addon*4 + direção N/L/S/O, colunas = passo*2 + [desenho, máscara]);
     - monstros: os das hunts do Leveling, com o desenho do Tibia nas 4 direções (hordas/monstros.webp: uma linha por monstro na
       ordem de HD_MON, colunas = direção*8 + passo da caminhada);
     - magias/mísseis: hordas/efeitos.webp (efeitos e mísseis do cliente do Tibia, linhas em HD_EF/HD_MI).
     Regras (pedidos do BNH 21/12):
     - ao jogar, o jogo ocupa a tela inteira e você fica sempre no meio; rios/lagos, pedras e cactos não deixam passar
       (os monstros contornam pelo caminho calculado em hdCampo).
     - partida SEM FIM: os monstros vêm das hunts do Leveling em ordem (uma hunt nova a cada 30 s) e depois só ficam mais fortes;
       a cada minuto uma horda, a cada 5 minutos um chefe. Morreu: acabou, os pontos dessa partida vão pro ranking.
     - PONTOS = monstros mortos (1 por monstro). Cada monstro deixa experiência no chão: só sobe de level pegando.
     - todas as vocações têm ataque automático de longe: Knight machado, Paladin flecha, Sorcerer bolinha de fogo, Druid bolinha de gelo.
     - começa escolhendo a vocação (o ícone é o outfit dela com as cores da conta); a cada level, 3 opções da vocação.
     - BUILD (24/12, ideia do Vampire Survivors): só cabem HD_VAGAS.mag magias e HD_VAGAS.pas passivas por partida (encheu, as outras
       somem); HD_RIVAL = pares em que pegar um trava o outro; HD_EVO = magia no nível 10 + a passiva certa libera a evolução.
     - todas as vocações têm as armas giratórias (tipo 'giro': o míssil do ataque automático rodando em volta, com rastro). O Doom e a magia ativável saíram em 24/12.
     - 1 em cada 6 monstros atira reto de onde está (dá para desviar) e os chefes, maiores e com contorno vermelho, arremessam mais.
     - sem nome nem barra de vida em cima das criaturas e sem mostrar o tempo; as melhorias ficam embaixo, no meio,
       com o botão de pausa (que mostra a build).
     - logado: hd_iniciar no começo e hd_terminar no fim (o banco confere se os pontos cabem no tempo); ranking = hd_placar. */
  var HD_T=32,HD_VW=17,HD_VH=12;// na página (fora da tela cheia) mostra 17x12 sqm
  // monstros: [nome, vida, passos da caminhada, altura do desenho, raio]. Vida = 1,3 x (vida no Tibia)^0,7 (do level 400 em diante, metade do aumento e um mínimo por hunt, para dar para chegar no level 1000)
  var HD_MON=[
    ['Rat',11,8,18,11],['Cave Rat',14,8,18,11],['Snake',9,8,18,11],['Bug',14,8,11,11],['Spider',11,8,16,11],['Troll',20,8,19,14],
    ['Orc',25,8,18,11],['Minotaur',33,8,17,11],['Orc Spearman',34,8,18,11],['Orc Warrior',38,8,18,11],['Orc Berserker',55,8,18,11],['Minotaur Archer',33,8,18,14],
    ['Minotaur Guard',50,8,17,11],['Minotaur Mage',44,8,17,11],['Dwarf',30,8,15,11],['Dwarf Soldier',40,8,15,11],['Dwarf Guard',61,8,15,11],['Cyclops',64,8,50,18],
    ['Cyclops Drone',75,8,34,18],['Cyclops Smith',91,8,42,18],['Stonerefiner',140,8,29,11],['Dragon',164,8,48,18],['Adept of the Cult',91,8,17,11],['Acolyte of the Cult',85,8,17,11],
    ['Enlightened of the Cult',128,2,18,14],['Ghoul',33,8,18,11],['Mummy',60,8,18,14],['Vampire',97,8,18,11],['Stalker',37,8,18,11],['Larva',25,8,16,11],
    ['Scarab',74,8,19,11],['Ancient Scarab',164,8,40,18],['Dragon Lord',256,8,48,18],['Lizard Chosen',357,2,50,18],['Hero',207,2,18,11],['Renegade Knight',212,8,31,18],
    ['Cult Believer',161,8,19,14],['Vicious Squire',164,8,18,14],['Midnight Asura',361,8,18,11],['Dawnfire Asura',345,8,18,11],['Frost Flower Asura',393,8,21,11],['Hellspawn',393,2,48,11],
    ['Lumbering Carnivor',319,8,42,18],['Spiky Carnivor',336,8,42,18],['Menacing Carnivor',393,8,47,18],['Medusa',469,2,25,18],['Serpent Spawn',353,2,43,14],['Hydra',298,8,48,18],
    ['Eternal Guardian',311,2,31,18],['Lava Golem',762,8,45,18],['Weeper',626,2,49,18],['Magma Crawler',491,8,29,14],['Lost Berserker',567,2,21,11],['Frazzlemaw',439,2,12,11],
    ['Silencer',533,2,37,18],['Choking Fear',560,8,31,18],['Retching Horror',526,2,36,18],['Flimsy Lost Soul',432,8,36,18],['Mean Lost Soul',505,8,36,18],['Grim Reaper',424,2,29,18],
    ['Guzzlemaw',600,8,41,18],['Crazed Winter Vanguard',560,8,22,14],['Crazed Winter Rearguard',519,8,24,14],['Crazed Summer Vanguard',540,8,22,14],['Crazed Summer Rearguard',526,8,24,14],
    // 24/12: hunts 25 a 45 (level 400 a 1000+), desenhos em hordas/monstros2.webp (HD_MON1 = quantos estão no primeiro arquivo)
    ['Naga Warrior',581,8,39,18],['Naga Archer',560,8,34,18],['Makara',564,8,39,18],['Falcon Knight',691,8,20,14],['Falcon Paladin',676,8,23,14],
    ['Cobra Assassin',667,8,18,14],['Cobra Scout',676,8,20,14],['Cobra Vizier',676,8,18,14],['Energetic Book',941,8,46,18],['Brain Squid',929,8,49,14],
    ['Energuardian of Tales',829,8,49,18],['Icecold Book',1000,8,46,18],['Squid Warden',892,8,49,14],['Animated Feather',803,8,50,18],['Burning Book',929,8,46,18],
    ['Rage Squid',904,8,49,14],['Guardian of Tales',854,8,49,18],['Spellreaper Inferniarch',770,8,38,18],['Hellhunter Inferniarch',757,8,47,18],['Brinebrute Inferniarch',1236,8,47,18],
    ['Bulltaur Brute',770,8,42,18],['Bulltaur Alchemist',770,8,45,18],['Bulltaur Forgepriest',770,8,42,18],['True Midnight Asura',800,8,33,14],['True Dawnfire Asura',800,8,33,14],
    ['True Frost Flower Asura',800,8,30,14],['Undertaker',978,8,38,18],['Nighthunter',958,8,27,18],['Sulphider',1000,8,36,18],['Hulking Prehemoth',992,8,46,18],
    ['Sabretooth',912,8,41,11],['Emerald Tortoise',1029,8,37,18],['Noxious Ripptor',1038,8,32,18],['Mantosaurus',962,8,36,18],['Mercurial Menace',941,8,24,14],
    ['Bony Sea Devil',1067,8,40,14],['Capricious Phantom',1195,8,30,18],['Turbulent Elemental',1153,8,20,14],['Brachiodemon',1089,8,40,18],['Infernal Demon',1236,8,49,18],
    ['Infernal Phantom',1110,8,30,18],['Branchy Crawler',1132,8,25,18],['Mould Phantom',1153,8,30,18],['Rotten Golem',1153,8,46,18],['Darklight Construct',1240,8,42,18],
    ['Darklight Emitter',1142,8,42,18],['Wandering Pillar',1335,8,41,18],['Converter',1186,8,32,18],['Many Faces',1195,8,33,18],['Distorted Phantom',1110,8,30,18],
    ['Cloak of Terror',1153,8,32,18],['Vibrant Phantom',1132,8,30,18],['Courage Leech',1132,8,49,18],['Bloated Man-Maggot',1230,8,39,18],['Oozing Corpus',1168,8,25,18],
    ['Mycobiontic Beetle',1199,8,23,14],['Sopping Corpus',1264,8,25,18],['Darklight Source',1226,8,42,18],['Darklight Striker',1188,8,42,18],['Darklight Matter',1198,8,18,14],
    ['Walking Pillar',1354,8,41,18],['Rotten Man-Maggot',1218,8,39,18],['Sopping Carcass',1250,8,24,18],['Oozing Carcass',1160,8,24,18],['Meandering Mushroom',1176,8,16,11]
  ],HD_MON1=65;
  var HD_HUNTS=[[0,1],[2,3,4],[5,6,7],[8,9,10],[7,11,12,13],[14,15,16],[17,18,19],[20],[21],[22,23,24],[25,26,27,28],[29,30,31],[21,32],[33],[34,35,36,37],[38,39,40,41],[42,43,44],[45,46,47,48],[49,50,51,52],[53,54],[55,56],[57,58,59],[60,53,54],[61,62,63,64],
    [65,66,67],[68,69],[70,71,72],[73,74,75],[76,77,78],[79,80,81],[82,83,84],[85,86,87],[88,89,90],[91,92,93],[94,95,96],[97,98,99],[100,101,102],[103,104,105],[106,107,108],[109,110,111,112],[113,114],[115,116,117],[118,119,120,121],[122,123,124,125],[126,127,128,129]];
  // o que cada monstro arremessa (uma letra por monstro, na ordem de HD_MON): 1 em cada HD_ATIRA monstros ataca de longe, e todos os chefes
  var HD_ARR='TTTTTlmmlemvmEmvmmlmTFMMMMMMeTTTFefeSeMFGFTTTTTTTFFFmMMMMMMMMGGFF'+'efTefTvTEEEGGGFFFMfmmFSMFGTEFlTTTeEGGEFFFTTTSSSFMMEEMTTTTFEFSTMTT';
  var HD_ARR_MI={T:'terra',l:'lanca',m:'machado',e:'espada',v:'virote',f:'flecha',E:'energia',F:'fogo',G:'gelo',S:'santo',M:'morte'};
  var HD_ARR_EF={terra:'terra',energia:'energia',fogo:'fogo',gelo:'gelo',santo:'santo',morte:'morte'};// batida de cada um
  var HD_ATIRA=6,HD_ARR_VEL=5.2,HD_CHEFE=2.4;// velocidade do arremesso (sqm por segundo; você anda 3,4) e tamanho do chefe
  // mapa.webp: para cada desenho [primeira célula, largura e altura do padrão] (o Tibia escolhe a variação pela posição do sqm)
  var HD_MP={grama:[[0,2,2],[4,4,4]],gramaX:[[20,1,1],[21,1,1],[22,1,1],[23,1,1],[24,1,1],[25,1,1],[26,1,1],[27,1,1],[28,1,1],[29,1,1],[30,1,1],[31,1,1],[32,1,1],[33,1,1],[34,1,1]],pedra:[[35,1,1],[36,1,1],[37,1,1],[38,1,1],[39,1,1],[40,1,1],[41,1,1],[42,1,1],[43,1,1],[44,1,1]],areia:[[45,4,4],[61,4,4],[77,4,4]],agua:[[93,1,1],[94,1,1],[95,1,1],[96,1,1],[97,1,1],[98,1,1],[99,1,1],[100,1,1]],bGrama:[[101,2,1],[103,1,2],[105,2,1],[107,1,2],[109,2,1],[111,2,1],[113,2,1],[115,2,1],[117,1,1],[118,1,1],[119,1,1],[120,1,1]],bAreia:[[121,2,1],[123,2,1],[125,1,1],[126,1,1],[127,1,1],[128,1,1],[129,1,1],[130,1,1],[131,1,1],[132,1,1],[133,1,1],[134,1,1]],bAgua:[[135,3,1],[138,1,3],[141,3,1],[144,1,3],[147,1,1],[148,1,1],[149,1,1],[150,1,1],[151,1,1],[152,1,1],[153,1,1],[154,1,1]],bAreiaAgua:[[155,1,1],[156,1,1],[157,1,1],[158,1,1],[159,1,1],[160,1,1],[161,1,1],[162,1,1],[163,1,1],[164,1,1],[165,1,1],[166,1,1]],rocha:[[167,1,1],[168,1,1]],monte:[[169,1,1],[170,1,1],[171,1,1],[172,1,1],[173,1,1],[174,1,1]],rocha4:[[175,1,1],[176,1,1],[177,1,1],[178,1,1],[179,1,1],[180,1,1],[181,1,1],[182,1,1]],cacto:[[183,1,1],[184,1,1],[185,1,1]],seixo:[[186,1,1],[187,1,1],[188,1,1]],flor:[[189,1,1],[190,1,1],[191,1,1],[192,1,1],[193,1,1],[194,1,1],[195,1,1],[196,1,1],[197,1,1],[198,2,2],[202,2,2],[206,2,2],[210,2,2],[214,1,1],[215,1,1],[216,1,1]],pedrinha:[[217,1,1],[218,1,1],[219,1,1],[220,1,1],[221,1,1]],gema:[[222,5,1],[227,5,1],[232,5,1],[237,5,1],[242,5,1]]};
  var HD_CH=16,HD_RIO=1.4,HD_SEMENTE_MENU=20261221,HD_COLETA=2.5;// pedaço do mapa = 16x16 sqm; largura dos rios (sqm); área de coleta = 2,5 sqm
  var HD_HUNT_SEG=30;// uma hunt nova a cada 30 s (as 45 do Leveling, até o level 1000 = 22 minutos e meio), depois os monstros só ficam mais fortes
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
  function hdC(a,b){return function(n){return Math.max(a*.4,a+b*(n-1))}}// recarga: cai a cada nível, até 40% da inicial
  function hdQ(n){return n<3?1:n<5?2:n<8?3:4}
  // magias e melhorias de cada vocação (nível 1 a 10; dano e área sobem a cada nível).
  // tipos: tiro (míssil no mais perto), area (em volta de você), onda (na frente), alvoArea (míssil + área no monstro; eco = 2ª área 1 s depois),
  // corrente (pula de monstro em monstro), granada (marca no chão que explode depois);
  // automáticas: buff (Utamo Tempo / Utito Tempo San de vez em quando), paralisa (Paralyze em área), expoe (monstros tomam mais dano);
  // giro = o ataque automático da vocação rodando em volta de você o tempo todo; passivas: vida, vel, atk, forca (+dano), escudo (-dano recebido), coleta (área de coleta)
  function hdComuns(v,pre,vida,atkTxt,forca){
    var o={};
    o[pre+'-giro']={voc:v,nome:forca.giro,tipo:'giro',el:HD_VOC[v].auto.el,dano:hdN(8,3),raio:hdN(1.6,.16),armas:function(n){return n},ico:['g',HD_VOC[v].auto.mi],txt:'Sempre ligado: '+forca.giroTxt+' em volta de você e batem em quem encosta'};
    o[pre+'-forca']={voc:v,nome:forca.nome,tipo:'forca',val:.1,ico:forca.ico,txt:'+10% de dano'};
    o[pre+'-arm']={voc:v,nome:'Pontos de Armadura',tipo:'escudo',val:.05,txt:'-5% de dano recebido'};
    o[pre+'-vida']={voc:v,nome:'Pontos de HP',tipo:'vida',val:vida,txt:'+'+vida+' de vida máxima'};
    o[pre+'-vel']={voc:v,nome:'Velocidade',tipo:'vel',val:.05,txt:'+5% de velocidade'};
    o[pre+'-atk']={voc:v,nome:'Velocidade de ataque',tipo:'atk',val:.06,txt:atkTxt+' 6% mais rápido'};
    o[pre+'-col']={voc:v,nome:'Área de coleta',tipo:'coleta',val:.3,txt:'Pega a experiência e as moedas de mais longe (+30%)'};
    return o;
  }
  var HD_SP=Object.assign({
    'kn-hur':{voc:'knight',nome:'Exori Hur',tipo:'tiro',el:'fisico',mi:'machado',ef:'sangue',cd:hdC(2.4,-.12),dano:hdN(26,8),qtd:hdQ,fura:hdN(2,0),txt:'Whirlwind Throw: arremessa a arma com força'},
    'kn-gran':{voc:'knight',nome:'Exori Gran',tipo:'area',el:'fisico',ef:'golpe',cd:hdC(5,-.3),dano:hdN(30,10),raio:hdN(1.7,.15),txt:'Fierce Berserk: golpe forte em todos em volta'},
    'kn-mas':{voc:'knight',nome:'Exori Mas',tipo:'area',el:'fisico',ef:'explo',cd:hdC(8,-.5),dano:hdN(26,9),raio:hdN(3.4,.2),txt:'Groundshaker: treme o chão numa área grande'},
    'kn-amp':{voc:'knight',nome:'Exori Amp Kor',tipo:'corrente',el:'fisico',mi:'espada',ef:'sangue',cd:hdC(10,-.7),dano:hdN(34,11),pulos:function(n){return 1+n},execu:function(n){return 2+.2*(n-1)},txt:'Executioner\'s Throw: a arma ricocheteia e dá dano extra em quem tem menos de 30% de vida'},
    'kn-utamo':{voc:'knight',nome:'Utamo Tempo',tipo:'buff',buff:'utamo',ef:'azul',cd:hdC(24,-1.3),dur:hdN(3,.4),ico:['e','azul'],txt:'Automático: de vez em quando fica muito tank (85% menos dano) por alguns segundos'},

    'pa-gcon':{voc:'paladin',nome:'Exori Gran Con',tipo:'tiro',el:'fisico',mi:'eterea',ef:'bloq',cd:hdC(3.6,-.2),dano:hdN(48,15),qtd:function(n){return n<6?1:2},fura:hdN(1,0),grande:1,txt:'Strong Ethereal Spear: lança fortíssima no monstro mais perto'},
    'pa-caldera':{voc:'paladin',nome:'Exevo Mas San',tipo:'area',el:'santo',ef:'santo',cd:hdC(6,-.35),dano:hdN(30,9),raio:hdN(2.6,.18),txt:'Divine Caldera: luz sagrada em volta de você'},
    'pa-moe':{voc:'paladin',nome:'Exori Dir Moe',tipo:'alvoArea',el:'fisico',mi:'eterea',ef:'bloq',cd:hdC(4,-.2),dano:hdN(22,7),raio:hdN(1.5,.1),qtd:function(n){return n<4?1:n<8?2:3},txt:'Ethereal Barrage: rajada no monstro e em volta dele'},
    'pa-grenade':{voc:'paladin',nome:'Exevo Tempo Mas San',tipo:'granada',el:'santo',ef:'santo',cd:hdC(14,-1),dano:hdN(80,25),raio:hdN(2.2,.18),txt:'Divine Grenade: marca o chão e explode depois de 3 segundos'},
    'pa-utito':{voc:'paladin',nome:'Utito Tempo San',tipo:'buff',buff:'utito',ef:'vermelho',cd:hdC(24,-1.3),dur:hdN(3,.4),ico:['e','vermelho'],txt:'Automático: de vez em quando dobra todo o seu dano por alguns segundos'},

    'so-maxflam':{voc:'sorcerer',nome:'Exori Max Flam',tipo:'tiro',el:'fogo',mi:'fogo',ef:'fogoArea',cd:hdC(5,-.3),dano:hdN(60,18),qtd:function(n){return n<6?1:2},fura:hdN(1,0),grande:1,txt:'Ultimate Flame Strike: fogo fortíssimo no monstro mais perto'},
    'so-gfw':{voc:'sorcerer',nome:'Exevo Gran Flam Hur',tipo:'onda',el:'fogo',ef:'fogo',cd:hdC(5,-.3),dano:hdN(30,10),alc:hdN(4,.35),txt:'Great Fire Wave: onda de fogo na frente'},
    'so-echo':{voc:'sorcerer',nome:'Death Echo',tipo:'alvoArea',el:'morte',mi:'morte',ef:'morte',cd:hdC(6,-.35),dano:hdN(24,8),raio:hdN(1.3,.1),eco:2.4,qtd:function(n){return n<6?1:2},txt:'Death Echo: morte numa área e, 1 segundo depois, numa área maior com 50% a mais'},
    'so-hell':{voc:'sorcerer',nome:'Exevo Gran Mas Flam',tipo:'area',el:'fogo',ef:'fogoArea',cd:hdC(14,-.9),dano:hdN(45,14),raio:hdN(5,.1),txt:'Hell\'s Core: explosão de fogo que cobre 5 sqm para todos os lados'},
    'so-expoe':{voc:'sorcerer',nome:'Expose Weakness',tipo:'expoe',ef:'energia',cd:hdC(9,-.4),raio:hdN(3,.25),dur:hdN(4,.3),val:hdN(.15,.03),ico:['e','energia'],txt:'Automático: os monstros em volta tomam mais dano por alguns segundos'},

    'dr-maxfrigo':{voc:'druid',nome:'Exori Max Frigo',tipo:'tiro',el:'gelo',mi:'gelo',ef:'gelo',cd:hdC(5,-.3),dano:hdN(58,17),qtd:function(n){return n<6?1:2},fura:hdN(1,0),grande:1,txt:'Ultimate Ice Strike: gelo fortíssimo no monstro mais perto'},
    'dr-terra':{voc:'druid',nome:'Exevo Tera Hur',tipo:'onda',el:'terra',ef:'terra',cd:hdC(5,-.3),dano:hdN(28,9),alc:hdN(4,.35),txt:'Terra Wave: onda de terra na frente'},
    'dr-fork':{voc:'druid',nome:'Exevo Fur Frigo',tipo:'corrente',el:'gelo',mi:'geloP',ef:'gelo',cd:hdC(6,-.35),dano:hdN(22,7),pulos:function(n){return 1+n},txt:'Forked Glacier: o gelo pula do monstro para os que estão perto'},
    'dr-winter':{voc:'druid',nome:'Exevo Gran Mas Frigo',tipo:'area',el:'gelo',ef:'geloArea',cd:hdC(14,-.9),dano:hdN(43,13),raio:hdN(4,.22),txt:'Eternal Winter: tempestade de gelo enorme em volta'},
    'dr-para':{voc:'druid',nome:'Paralyze',tipo:'paralisa',ef:'paralisa',cd:hdC(14,-.8),raio:hdN(2.6,.3),dur:hdN(1.6,.2),ico:['e','paralisa'],txt:'Automático: runa Paralyze em área, os monstros em volta ficam parados'}
  },
    hdComuns('knight','kn',30,'Machado',{nome:'Melee Fighting',ico:['m','espada'],giro:'Machados Giratórios',giroTxt:'machados rodam'}),
    hdComuns('paladin','pa',24,'Flechas',{nome:'Distance Fighting',ico:['m','flecha'],giro:'Flechas Giratórias',giroTxt:'flechas rodam'}),
    hdComuns('sorcerer','so',16,'Bolas de fogo',{nome:'Pontos de magia',ico:['e','vermelho'],giro:'Bolas de Fogo Giratórias',giroTxt:'bolas de fogo rodam'}),
    hdComuns('druid','dr',18,'Bolas de gelo',{nome:'Pontos de magia',ico:['e','azul'],giro:'Bolas de Gelo Giratórias',giroTxt:'bolas de gelo rodam'}));
  var HD_ICO={vida:['p'],forca:['e','vermelho'],escudo:['i',1],vel:['i',0],atk:null,coleta:['x']};
  var HD_MAX=10,HD_VAGAS={mag:4,pas:3};
  // pares que não podem ficar juntos: pegou um, o outro fica travado até o fim da partida
  var HD_RIVAL={'kn-gran':'kn-mas','pa-caldera':'pa-grenade','so-echo':'so-hell','dr-terra':'dr-winter'};
  ['kn','pa','so','dr'].forEach(function(v){HD_RIVAL[v+'-forca']=v+'-arm'});
  Object.keys(HD_RIVAL).forEach(function(k){HD_RIVAL[HD_RIVAL[k]]=k});
  // evolução: magia no nível máximo + pelo menos 1 nível da passiva que combina com ela
  var HD_PAR={'kn-hur':'atk','kn-gran':'forca','kn-mas':'vida','kn-amp':'vel','kn-utamo':'arm','kn-giro':'col',
    'pa-gcon':'forca','pa-caldera':'vida','pa-moe':'atk','pa-grenade':'vel','pa-utito':'arm','pa-giro':'col',
    'so-maxflam':'forca','so-gfw':'vel','so-echo':'atk','so-hell':'vida','so-expoe':'arm','so-giro':'col',
    'dr-maxfrigo':'forca','dr-terra':'vel','dr-fork':'atk','dr-winter':'vida','dr-para':'arm','dr-giro':'col'};
  Object.keys(HD_PAR).forEach(function(k){HD_PAR[k]=k.slice(0,3)+HD_PAR[k]});
  var HD_EVO={dano:[1.6,0],raio:[1.25,0],alc:[1.25,0],cd:[.75,0],dur:[1.4,0],val:[1.3,0],qtd:[1,1],pulos:[1,3],fura:[1,1]};
  function hdPas(id){return /^(vida|vel|atk|forca|escudo|coleta)$/.test(HD_SP[id].tipo)}
  function hdUsadas(pas){return Object.keys(hd.j.sp).filter(function(id){return hdPas(id)===pas})}
  // valor da magia no nível n (com a evolução, se tiver)
  function hdV(id,campo,n){var v=HD_SP[id][campo](n),e=HD_EVO[campo];return hd.j&&hd.j.evo[id]&&e?v*e[0]+e[1]:v}
  function hdTravada(id){var r=HD_RIVAL[id];return !!(r&&hd.j.sp[r])}
  function hdPode(id){
    var n=hd.j.sp[id]||0,p=hdPas(id);if(n)return n<HD_MAX;
    return !hdTravada(id)&&hdUsadas(p).length<HD_VAGAS[p?'pas':'mag'];
  }
  function hdPodeEvo(id){var j=hd.j;return !!HD_PAR[id]&&j.sp[id]>=HD_MAX&&!j.evo[id]&&!!j.sp[HD_PAR[id]]}
  var HD_IMGS={mapa:'mapa.webp',monstros:'monstros.webp',efeitos:'efeitos.webp',pocao:'pocao.png',itens:'itens.png',monstros2:'monstros2.webp'},HD_NIMG=6;
  // moedas que caem no chão: Cash (100 cada, ~1.000 por minuto) e Points (1 a cada 10 minutos); desenho das moedas do site
  var HD_CASH=new Image(),HD_PT=new Image();HD_CASH.src='@embutir/img/moeda-gold.png';HD_PT.src='@embutir/img/moeda-points.png';
  var HD_CASH_SEG=6,HD_PT_SEG=600;
  var hd={estado:'menu',img:{},pronto:0,raf:0,teclas:{},toque:null,top:null};
  Object.keys(HD_IMGS).forEach(function(n){var i=new Image();i.onload=function(){hd.pronto++;if(hd.estado==='menu')setTimeout(function(){if(hd.estado==='menu')hdMenu()},30);if(hd.pronto===HD_NIMG&&hd.estado==='espera')hdVocacoes()};hd.img[n]=i});
  var hdCarregou=false;
  function hdCarregar(){if(hdCarregou)return;hdCarregou=true;Object.keys(HD_IMGS).forEach(function(n){hd.img[n].src='hordas/'+HD_IMGS[n]+'?v=3'})}
  var hdCv=$('hd-canvas'),hdCtx=hdCv.getContext('2d');
  function hdXpPara(l){return 7+Math.floor(3.4*Math.pow(l,1.7))}
  function hdRec(){try{return JSON.parse(localStorage.getItem('bnh-hordas-rec2'))||{}}catch(e){return{}}}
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
  function hdTela(html,nivel){var t=$('hd-tela');t.hidden=!html;t.classList.toggle('hd-tela-nivel',!!nivel);t.scrollTop=0;$('hd-tela-in').innerHTML=html||''}
  function hdIco(ico){
    // ícone (canvas 64x64) com um quadro de efeito ou míssil do Tibia
    var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');x.imageSmoothingEnabled=false;
    var ef=hd.img.efeitos;
    if(!ico){}
    else if(ico[0]==='p'){x.drawImage(hd.img.pocao,0,0,32,32,8,8,48,48)}
    else if(ico[0]==='i'){x.drawImage(hd.img.itens,ico[1]*32,0,32,32,4,4,56,56)}
    else if(ico[0]==='g'){for(var g=0;g<3;g++){x.save();x.translate(32,32);x.rotate(g*Math.PI*2/3-.9);x.translate(0,-19);x.drawImage(ef,5*64+32,HD_MI[ico[1]]*64+32,32,32,-15,-15,30,30);x.restore()}}
    else if(ico[0]==='x'){[[20,22,0],[44,30,1],[26,46,4]].forEach(function(p){var l=hdLosango(p[2]);x.drawImage(l,p[0]-17,p[1]-17,34,34)})}
    else if(ico[0]==='m'){x.drawImage(ef,5*64+32,HD_MI[ico[1]]*64+32,32,32,2,2,60,60)}
    else{var e=HD_EF[ico[1]];x.drawImage(ef,Math.floor(e[1]/2)*64+20,e[0]*64+20,44,44,0,0,64,64)}
    return c.toDataURL();
  }
  function hdIcoSp(id){
    var s=HD_SP[id];if(s.ico)return s.ico;
    if(s.tipo==='atk')return['m',HD_VOC[s.voc].auto.mi];
    if(HD_ICO.hasOwnProperty(s.tipo))return HD_ICO[s.tipo];
    return s.mi&&s.tipo!=='area'?['m',s.mi]:['e',s.ef];
  }
  function hdMenu(){
    hd.estado='menu';hdCheio(false);$('hd-hud').hidden=true;$('hd-barra').hidden=true;$('hd-magias').innerHTML='';hdRecs();
    var logado=!!usuario;$('hd-tela').classList.add('hd-tela-menu');
    hdTela('<h3 class="hd-t">Tibia Survivors <span class="hd-beta">Beta</span></h3><p class="hd-sub">Sobreviva o máximo que conseguir</p>'+
      '<button type="button" class="btn btn-roxo hd-jogar" data-hd="jogar">Jogar</button>'+
      (logado?'<p class="hd-dica">Cada monstro morto vale 1 ponto. Quando você morre, os pontos da partida vão para o ranking.</p>':'<p class="hd-dica">Entre com a Twitch para jogar com o seu outfit e para os seus pontos irem para o ranking. Sem entrar, você joga de Citizen e só por diversão.</p>'));
    hdDesenharFundo();
  }
  // tela cheia: o jogo cobre o site todo enquanto você joga
  function hdCheio(on){
    if(!!hd.cheio===on)return;hd.cheio=on;$('hd-jogo').classList.toggle('hd-cheio',on);document.documentElement.classList.toggle('hd-travar',on);
    setTimeout(hdDesenhar,0);
  }
  function hdVocacoes(){
    hdCheio(true);$('hd-tela').classList.remove('hd-tela-menu');$('hd-hud').hidden=true;$('hd-barra').hidden=true;
    if(hd.pronto<HD_NIMG){hd.estado='espera';hdTela('<p class="hd-sub">Carregando os monstros...</p>');return}
    hd.estado='voc';
    var h='<h3 class="hd-t hd-t-p">Escolha sua vocação</h3><div class="hd-cartas hd-cartas-4">';
    Object.keys(HD_VOC).forEach(function(k){var v=HD_VOC[k];
      h+='<button type="button" class="hd-carta" data-voc="'+k+'"><canvas width="64" height="64" data-hd-of="'+k+'" aria-hidden="true"></canvas><b>'+v.nome+'</b><span>'+v.desc+'</span><small>'+v.vida+' de vida · ataque: '+v.auto.nome.toLowerCase()+'</small></button>'});
    hdTela(h+'</div>');
    // o outfit de cada vocação (o mesmo dos Guias), com as cores e o sexo do outfit da conta
    [].forEach.call($('hd-tela-in').querySelectorAll('[data-hd-of]'),function(cv){ofDesenhar(cv,{outfit:GW_OUTFIT[cv.dataset.hdOf],sexo:ofMeu.sexo,cores:usuario?ofMeu.cores:GW_SEM_LOGIN,addons:3,centrar:true})});
  }
  function hdNivel(msg){
    hd.estado='nivel';var j=hd.j,voc=Object.keys(HD_SP).filter(function(id){return HD_SP[id].voc===j.voc}),pool=voc.filter(hdPode),op=[];
    function tira(l){var id=l[Math.floor(Math.random()*l.length)];pool.splice(pool.indexOf(id),1);op.push(id)}
    var evo=voc.filter(hdPodeEvo).slice(0,3),duelo=false;
    function semPar(id){return !(HD_RIVAL[id]&&!j.sp[id]&&hdPode(HD_RIVAL[id]))}// false = ainda tem que escolher entre ela e a rival
    if(msg&&hd.op){op=hd.op.op;duelo=hd.op.duelo}// só um aviso (não deu pra roletar): mantém as mesmas opções
    else{
      op=evo.slice();// evolução liberada aparece sempre
      // a primeira escolha sempre tem pelo menos uma magia
      if(!op.length&&pool.length)tira(hdUsadas(false).length?pool:pool.filter(function(id){return !hdPas(id)}));
      // caiu uma que trava outra: a tela vira a escolha entre as duas, sozinhas
      if(op.length===1&&!evo.length&&!semPar(op[0])){op.push(HD_RIVAL[op[0]]);duelo=true}
      else{pool=pool.filter(semPar);while(op.length<3&&pool.length)tira(pool)}
      hd.op={op:op,duelo:duelo};
    }
    var h='<div class="hd-up'+(hd.upLv!==j.lv?' anima':'')+'"><i class="hd-up-raios"></i><span class="hd-up-s">Level up!</span><b class="hd-up-n">Level '+j.lv+'</b><i class="hd-up-linha"></i>'+[0,1,2,3,4,5,6,7].map(function(k){return '<i class="hd-up-l" style="--k:'+k+'"></i>'}).join('')+'</div><div class="hd-esc">'+
      (duelo?'<h3 class="hd-t hd-t-p hd-t-duelo">Escolha um dos dois</h3><p class="hd-duelo-txt">Só <b>uma</b> destas entra na sua build. A outra fica <b>travada</b> até o fim da partida.</p>':'<p class="hd-sub">Escolha uma melhoria</p>')+hdVagasTxt()+'<div class="hd-cartas'+(duelo?' hd-duelo':'')+'">';
    hd.upLv=j.lv;
    op.forEach(function(id,k){var s=HD_SP[id],n=(j.sp[id]||0)+1,ev=evo.indexOf(id)>=0,pas=hdPas(id),riv=HD_RIVAL[id],par=HD_PAR[id];
      if(duelo&&k)h+='<strong class="hd-ou">ou</strong>';
      h+='<button type="button" class="hd-carta'+(ev?' hd-carta-evo':'')+'" data-sp="'+id+'"><img src="'+hdIco(hdIcoSp(id))+'" alt=""><b>'+s.nome+'</b><em>'+(ev?'Evolução!':n===1?(pas?'Nova passiva':'Nova magia'):'Nível '+n)+'</em><span>'+(ev?hdDescEvo(id):hdDesc(id,n))+'</span>'+
        (n===1&&riv&&!j.sp[riv]?'<i class="hd-c-trava">Você fica sem '+HD_SP[riv].nome+'</i>':'')+
        (!ev&&par&&!j.evo[id]&&!hdTravada(par)?'<i class="hd-c-evo">Evolui com '+HD_SP[par].nome+'</i>':'')+'</button>'});
    if(!op.length)h+='<button type="button" class="hd-carta" data-sp="pocao"><img src="'+hdIco(['p'])+'" alt=""><b>Poção</b><span>Recupera 40% da vida</span></button>';
    // roletar: troca as 3 opções por outras, 1 Point cada vez (só logado)
    var rol=usuario?'<button type="button" class="hd-roletar" data-hd="roletar"'+(hd.roletando?' disabled':'')+'><img src="@embutir/img/moeda-points.png" alt=""> Roletar opções <b>1 Point</b></button><small class="hd-rol-saldo">Você tem '+hdMil(saldoPoints)+' Points</small>'
      :'<small class="hd-rol-saldo">Entre com a Twitch para roletar as opções (1 Point cada).</small>';
    hdTela(h+'</div><div class="hd-rol">'+rol+(msg?'<small class="hd-rol-msg">'+hdEsc(msg)+'</small>':'')+'</div></div>',true);
  }
  function hdVagasTxt(){return '<p class="hd-vagas"><span>Magias <b>'+hdUsadas(false).length+'/'+HD_VAGAS.mag+'</b></span><span>Passivas <b>'+hdUsadas(true).length+'/'+HD_VAGAS.pas+'</b></span></p>'}
  function hdDescEvo(id){
    var s=HD_SP[id],d=[];if(s.dano)d.push('+60% de dano');if(s.raio||s.alc)d.push('área maior');if(s.qtd)d.push('+1 alvo');if(s.pulos)d.push('pula em mais 3');
    if(s.dur)d.push('dura mais');if(s.cd)d.push('25% mais rápida');return 'Forma final: '+d.join(', ');
  }
  function hdDesc(id,n){
    var s=HD_SP[id];
    if(s.tipo==='giro')return n===1?s.txt:'dano '+Math.round(s.dano(n-1))+' → '+Math.round(s.dano(n))+(s.armas(n)>s.armas(n-1)?', '+s.armas(n)+' girando':'')+', área maior';
    if(!s.cd)return s.txt;var t=s.txt;
    if(!s.dano)return n===1?t:hdDescAtual(id,n);
    if(n>1){var d2=[];var a=Math.round(s.dano(n)),b=Math.round(s.dano(n-1));if(a!==b)d2.push('dano '+b+' → '+a);
      if(s.qtd&&s.qtd(n)!==s.qtd(n-1))d2.push(s.qtd(n)+' alvos');if(s.pulos&&s.pulos(n)!==s.pulos(n-1))d2.push('pula em '+s.pulos(n)+' monstros');
      if((s.raio||s.alc)&&n>1)d2.push('área maior');if(s.cd(n)<s.cd(n-1))d2.push('mais rápido');t=d2.join(', ')}
    else t+=' ('+Math.round(s.dano(1))+' de dano)';
    return t;
  }
  // o que cada melhoria faz no nível que você tem (aparece na pausa)
  function hdDescAtual(id,n){
    var s=HD_SP[id],pc=function(v){return Math.round(v*n*100)+'%'};
    if(s.tipo==='vida')return '+'+(s.val*n)+' de vida máxima';
    if(s.tipo==='vel')return '+'+pc(s.val)+' de velocidade';
    if(s.tipo==='atk')return 'ataque automático '+pc(s.val)+' mais rápido';
    if(s.tipo==='forca')return '+'+pc(s.val)+' de dano';
    if(s.tipo==='escudo')return '-'+pc(s.val)+' de dano recebido';
    if(s.tipo==='coleta')return 'pega a experiência e as moedas '+pc(s.val)+' mais longe';
    if(s.tipo==='expoe')return '+'+Math.round(hdV(id,'val',n)*100)+'% de dano nos monstros · dura '+(+hdV(id,'dur',n).toFixed(1)).toLocaleString('pt-BR')+' s · a cada '+(+hdV(id,'cd',n).toFixed(1)).toLocaleString('pt-BR')+' s';
    if(s.tipo==='giro')return 'dano '+Math.round(hdV(id,'dano',n))+' · '+hdV(id,'armas',n)+' girando';
    var d=[];if(s.dano)d.push('dano '+Math.round(hdV(id,'dano',n)));if(s.dur)d.push('dura '+(+hdV(id,'dur',n).toFixed(1)).toLocaleString('pt-BR')+' s');
    if(s.qtd&&hdV(id,'qtd',n)>1)d.push(hdV(id,'qtd',n)+' alvos');if(s.pulos)d.push('pula em '+hdV(id,'pulos',n)+' monstros');
    d.push('a cada '+(+hdV(id,'cd',n).toFixed(1)).toLocaleString('pt-BR')+' s');
    return d.join(' · ');
  }
  function hdPausa(){
    if(hd.estado!=='jogando')return;hd.estado='pausa';hd.teclas={};hd.toque=null;var j=hd.j,v=HD_VOC[j.voc];
    var h='<h3 class="hd-t">Pausado</h3><p class="hd-sub">Sua build de '+v.nome+' · Level '+j.lv+'</p>'+hdVagasTxt()+'<div class="hd-build">'+
      '<div class="hd-bi"><img src="'+hdIco(['m',v.auto.mi])+'" alt=""><div><b>'+v.auto.nome+'</b><em>Ataque automático</em><span>dano '+v.auto.dano+' · '+(+(v.auto.cd*Math.max(.35,1-hdSoma('atk'))).toFixed(2)).toLocaleString('pt-BR')+' s</span></div></div>';
    hdUsadas(false).concat(hdUsadas(true)).forEach(function(id){var s=HD_SP[id],par=HD_PAR[id],ev=j.evo[id];
      h+='<div class="hd-bi'+(ev?' hd-bi-evo':'')+'"><img src="'+hdIco(hdIcoSp(id))+'" alt=""><div><b>'+hdEsc(s.nome)+'</b><em>'+(ev?'Evoluída':'Nível '+j.sp[id]+' de '+HD_MAX)+'</em><span>'+hdDescAtual(id,j.sp[id])+'</span>'+
        (par&&!ev&&!hdTravada(par)?'<span class="hd-c-evo">Evolui no nível '+HD_MAX+' com '+HD_SP[par].nome+(j.sp[par]?' (você tem)':'')+'</span>':'')+'</div></div>'});
    var tr=Object.keys(HD_SP).filter(function(id){return HD_SP[id].voc===j.voc&&!j.sp[id]&&hdTravada(id)}).map(function(id){return HD_SP[id].nome});
    if(tr.length)h+='</div><p class="hd-dica">Travadas nesta partida: '+tr.join(', ')+'</p><div>';
    hdTela(h+'</div><div class="hd-bts"><button type="button" class="btn btn-roxo" data-hd="voltar">Continuar</button><button type="button" class="btn btn-linha hd-sair" data-hd="sair">Desistir</button></div>');
  }
  function hdMorreu(){
    var j=hd.j;hd.estado='morto';$('hd-barra').hidden=true;var r=hdRec(),novo=false;
    if(!r[j.voc]||j.mortos>r[j.voc].p){r[j.voc]={p:j.mortos,t:Math.floor(j.t),lv:j.lv};novo=true;try{localStorage.setItem('bnh-hordas-rec2',JSON.stringify(r))}catch(e){}}
    hdRecs();
    hdTela('<h3 class="hd-t hd-t-morte">Você morreu</h3>'+(novo?'<p class="hd-novo">Seu melhor de '+HD_VOC[j.voc].nome+'!</p>':'')+
      '<div class="hd-res"><span><small>Pontos</small><b>'+hdMil(j.mortos)+'</b></span><span><small>Level</small><b>'+j.lv+'</b></span><span class="hd-res-cash"><small>Cash</small><b>'+hdMil(j.cash)+'</b></span>'+(j.pts?'<span class="hd-res-pt"><small>Points</small><b>'+j.pts+'</b></span>':'')+'</div>'+
      (!usuario&&(j.cash||j.pts)?'<p class="hd-dica">Entre com a Twitch para o Cash e os Points pegos no chão irem para a sua conta.</p>':'')+
      '<p class="hd-dica" id="hd-envio">'+(usuario?(hd.partida?'Mandando seus pontos para o ranking...':'Seus pontos não foram para o ranking: a partida não foi registrada no começo.'):'Entre com a Twitch para seus pontos irem para o ranking.')+'</p>'+
      '<div class="hd-bts"><button type="button" class="btn btn-roxo" data-hd="jogar">Jogar de novo</button><button type="button" class="btn btn-linha" data-hd="fechar">Ver o ranking</button></div>');
    hdTerminar();
  }
  function hdRecs(){var r=hdRec(),h='';Object.keys(HD_VOC).forEach(function(k){var x=r[k];h+='<div><b>'+HD_VOC[k].nome+'</b><span>'+(x?hdMil(x.p)+' pontos · Level '+(x.lv||1):'-')+'</span></div>'});$('hd-recs').innerHTML=h}
  $('hd-tela').addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    if(b.dataset.hd==='jogar'){hdCarregar();hdMontarBoneco();hdVocacoes()}
    else if(b.dataset.hd==='voltar'){hdVolta()}
    else if(b.dataset.hd==='sair'){hdMorreu()}
    else if(b.dataset.hd==='roletar'){hdRoletar()}
    else if(b.dataset.hd==='fechar'){hd.j=null;hdMenu();var rk=document.querySelector('.hd-ranking');if(rk)rk.scrollIntoView({behavior:'smooth',block:'start'})}
    else if(b.dataset.voc){hdComecar(b.dataset.voc)}
    else if(b.dataset.sp){hdEscolher(b.dataset.sp)}
  });
  function hdVolta(){if(hd.estado!=='pausa')return;hdCheio(true);hdTela('');hd.estado='jogando';hd.ult=performance.now();hdLoop()}
  $('hd-pausa-btn').addEventListener('click',hdPausa);

  // ===== banco: começo e fim da partida, ranking (supabase/hordas.sql) =====
  function hdIniciar(voc){
    hd.partida=null;if(!usuario)return;var j=hd.j;
    sb.rpc('hd_iniciar',{p_vocacao:voc}).then(function(r){if(hd.j===j&&r.data&&r.data.ok)hd.partida=r.data.id},function(){});
  }
  function hdTerminar(){
    var j=hd.j,id=hd.partida,el;hd.partida=null;if(!id||!usuario)return;
    sb.rpc('hd_terminar',{p_id:id,p_pontos:j.mortos,p_segundos:Math.floor(j.t),p_level:j.lv,p_cash:j.cash,p_points:j.pts}).then(function(r){
      el=$('hd-envio');var d=r.data;
      if(r.error||!d||!d.ok){if(el)el.textContent=(d&&d.erro)||'Não deu pra mandar os pontos agora.';return}
      if(el)el.innerHTML='Pontos no ranking! Seu recorde: <b>'+hdMil(d.recorde)+'</b>'+(d.posicao?' · '+d.posicao+'º lugar':'')+
        (d.cash||d.points?'<br>Foi para a sua conta: '+(d.cash?'<b>'+hdMil(d.cash)+' Cash</b>':'')+(d.cash&&d.points?' e ':'')+(d.points?'<b>'+d.points+' Point'+(d.points>1?'s':'')+'</b>':''):'');
      if(d.gold_coins!=null||d.saldo_points!=null){try{atualizarSaldos(d.saldo_points,null,d.gold_coins)}catch(e){}}
      hdCarregarPlacar(true);
    },function(){el=$('hd-envio');if(el)el.textContent='Não deu pra mandar os pontos agora.'});
  }
  function hdRoletar(){
    if(hd.estado!=='nivel'||hd.roletando)return;
    if(!usuario||!hd.partida){hdNivel(usuario?'A partida não foi registrada no começo, então não dá para roletar.':'');return}
    if(saldoPoints<1){hdNivel('Você não tem Points para roletar.');return}
    hd.roletando=true;var b=document.querySelector('.hd-roletar');if(b)b.disabled=true;
    sb.rpc('hd_roletar',{p_id:hd.partida}).then(function(r){hd.roletando=false;var d=r.data;
      if(d&&d.points!=null){try{atualizarSaldos(d.points,null,null)}catch(e){}}
      if(hd.estado!=='nivel')return;
      if(r.error||!d||!d.ok){hdNivel((d&&d.erro)||'Não deu pra roletar agora.');return}
      hdNivel();
    },function(){hd.roletando=false;if(hd.estado==='nivel')hdNivel('Não deu pra roletar agora.')});
  }
  function hdCarregarPlacar(forcar){
    if(!forcar&&location.hash!=='#tibia-survivors'){hd.placarVelho=true;return}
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
        +'<span class="fh-rk-num" data-rot="Vocação">'+(v?v.nome:'-')+'</span><span class="fh-rk-num" data-rot="Level">'+(x.level||'-')+'</span><b class="fh-rk-num" data-rot="Pontos">'+hdMil(x.pontos)+'</b></li>'}).join('');
  }
  // chamado no login/logout (19-rankings-e-inicio)
  function hdContaMudou(){if(hd.estado==='menu')hdMenu();hdCarregarPlacar()}

  // ===== partida =====
  function hdComecar(voc){
    var v=HD_VOC[voc];
    hd.upLv=0;hd.op=null;hd.angV=0;hdAng(0);hdNovoMapa(Math.floor(Math.random()*1e9));// um mapa novo a cada partida
    hd.j={voc:voc,t:0,lv:1,xp:0,mortos:0,sp:{},cds:{auto:0},vida:v.vida,vidaMax:v.vida,x:HD_T/2,y:HD_T/2,dir:2,anda:0,
      mon:[],tiros:[],efs:[],txts:[],itens:[],marcas:[],ecos:[],evo:{},pronta:{},arr:[],arrFila:0,nasc:0,giro:0,spawn:0,horda:60,chefe:300,niveis:0,banner:null,utamo:0,utito:0,cash:0,pts:0,cashB:0,ptB:0};
    hdCheio(true);hdTela('');$('hd-hud').hidden=false;$('hd-barra').hidden=false;hd.estado='jogando';hdTamanho();hdMagias();hdIniciar(voc);hd.ult=performance.now();hdLoop();
  }
  function hdEscolher(id){
    var j=hd.j;if(id==='pocao')j.vida=Math.min(j.vidaMax,j.vida+j.vidaMax*.4);else if(hdPodeEvo(id)){j.evo[id]=true;j.banner={txt:HD_SP[id].nome+' evoluiu!',t:0,cor:'#ffd23f'}}else{j.sp[id]=(j.sp[id]||0)+1;var s=HD_SP[id];if(s.tipo==='vida'){j.vidaMax+=s.val;j.vida+=s.val}}
    hdMagias();j.niveis--;if(j.niveis>0){hdSobe();hdNivel();return}
    hdTela('');hd.estado='jogando';hd.ult=performance.now();hdLoop();
  }
  function hdSobe(){var j=hd.j,p=HD_VOC[j.voc].porLv;j.lv++;j.vidaMax+=p;j.vida+=p}
  function hdSoma(tipo){var j=hd.j,t=0;for(var id in j.sp){var s=HD_SP[id];if(s.tipo===tipo)t+=s.val*j.sp[id]}return t}
  function hdMagias(){
    // embaixo, no meio da tela: ataque automático + cada melhoria com o nível dela
    var j=hd.j,v=HD_VOC[j.voc],h='<span class="hd-mg hd-mg-auto" title="Ataque automático: '+v.auto.nome+'"><img src="'+hdIco(['m',v.auto.mi])+'" alt=""></span>';
    // as vagas vazias aparecem tracejadas: primeiro as magias, depois as passivas
    [false,true].forEach(function(p){var l=hdUsadas(p);h+='<i class="hd-mg-sep"></i>';
      l.forEach(function(id){var ev=j.evo[id];h+='<span class="hd-mg'+(ev?' hd-mg-evo':'')+'" title="'+hdEsc(HD_SP[id].nome)+(ev?' (evoluída)':' (nível '+j.sp[id]+')')+'"'+(HD_SP[id].cd?' data-cd="'+id+'"':'')+'><img src="'+hdIco(hdIcoSp(id))+'" alt="">'+(HD_SP[id].cd?'<i class="hd-mg-cd"></i><u></u>':'')+'<b>'+(ev?'★':j.sp[id])+'</b></span>'});
      for(var k=l.length;k<HD_VAGAS[p?'pas':'mag'];k++)h+='<span class="hd-mg hd-mg-vaga" title="Vaga de '+(p?'passiva':'magia')+'"></span>'});
    $('hd-magias').innerHTML=h;
    hd.cdEls=[].map.call($('hd-magias').querySelectorAll('[data-cd]'),function(el){return{id:el.dataset.cd,el:el,cd:el.querySelector('.hd-mg-cd'),seg:el.querySelector('u'),g:-1,txt:''}});hdRecarga();
  }
  // recarga em cima de cada magia: a sombra gira e vai abrindo, com os segundos que faltam no meio.
  // Pronta (esperando um monstro chegar perto): só a imagem, sem nada em cima; volta a carregar quando a magia sai
  function hdRecarga(){
    var j=hd.j;(hd.cdEls||[]).forEach(function(o){
      var f=j.pronta[o.id]?0:Math.max(0,j.cds[o.id]||0),g=f>0?Math.floor(Math.max(0,1-f/hdV(o.id,'cd',j.sp[o.id]))*120)*3:360,t=f>0?String(Math.ceil(f)):'';
      if(g!==o.g){o.g=g;o.cd.style.setProperty('--g',g+'deg');o.cd.hidden=g>=360}
      if(t!==o.txt){o.txt=t;o.seg.textContent=t}
    });
  }

  // ===== controles =====
  var HD_TEC={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',KeyQ:'ge',KeyE:'gd'};// Q e E giram a tela
  document.addEventListener('keydown',function(e){
    if(location.hash!=='#tibia-survivors')return;
    if(e.code==='Escape'||e.code==='KeyP'){if(hd.estado==='jogando'){hdPausa();e.preventDefault()}else if(hd.estado==='pausa'){hdVolta();e.preventDefault()}return}
    if(e.code==='Space'&&hd.estado==='jogando'){e.preventDefault();return}
    var k=HD_TEC[e.code];if(!k||hd.estado!=='jogando')return;hd.teclas[k]=true;e.preventDefault();
  });
  document.addEventListener('keyup',function(e){var k=HD_TEC[e.code];if(k)hd.teclas[k]=false});
  window.addEventListener('blur',function(){hd.teclas={};hdPausa()});
  document.addEventListener('visibilitychange',function(){if(document.hidden)hdPausa()});
  window.addEventListener('hashchange',function(){
    if(location.hash!=='#tibia-survivors'){hdPausa();if(hd.estado==='voc'||hd.estado==='espera'||hd.estado==='morto')hdMenu();else hdCheio(false);return}
    if(hd.estado==='pausa'||hd.estado==='nivel')hdCheio(true);{if(hd.estado==='menu'){hdCarregar();setTimeout(function(){if(hd.estado==='menu')hdMenu()},60)}if(hd.top===null||hd.placarVelho)hdCarregarPlacar()}});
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
    var j=hd.j;if(m.hp<=0)return;if(m.expo>0)d*=1+m.expoVal;d=Math.max(1,Math.round(d));m.hp-=d;m.pisca=.12;
    j.txts.push({x:m.x,y:m.y,h:m.alto,t:0,dur:.8,txt:d,cor:HD_COR[el]||'#fff'});
    if(m.hp<=0){
      j.mortos++;j.efs.push({x:m.x,y:m.y,ef:'puff',t:0});
      hdSoltaXp(m.x,m.y,m.xp);// a experiência fica no chão: tem que passar perto para pegar
      if(m.chefe||Math.random()<.012){var px=hdBloqP(m.x+12,m.y+6)?m.x:m.x+12;j.itens.push({x:px,y:m.y+(px===m.x?0:6)})}
      // Cash (1 moeda de 100 a cada ~6 s de jogo) e Points (1 a cada 10 minutos) caem de monstros mortos
      if(j.cashB>=1){j.cashB--;j.itens.push({x:m.x,y:m.y,moeda:'cash',z:26,vz:0,f:0})}
      if(j.ptB>=1){j.ptB--;j.itens.push({x:m.x,y:m.y,moeda:'pt',z:30,vz:0,f:0})}
    }
  }
  function hdEf(x,y,ef,esc){hd.j.efs.push({x:x,y:y,ef:ef,t:0,esc:esc||1})}
  function hdTile(v){return Math.floor(v/HD_T)*HD_T+HD_T/2}
  // efeito em cada sqm dentro do raio (igual às magias de área do Tibia); salto = só alguns sqm (pra não pesar)
  function hdAreaEf(cx,cy,r,ef,salto){var tx=hdTile(cx),ty=hdTile(cy),R=Math.ceil(r);for(var a=-R;a<=R;a++)for(var b=-R;b<=R;b++)if(a*a+b*b<=(r>=4?(r+.4)*(r+.4):r*r+.3)&&(!salto||Math.random()<salto))hdEf(tx+a*HD_T,ty+b*HD_T,ef)}
  function hdArea(cx,cy,r,dano,el){var j=hd.j,R=r*HD_T,l=j.mon.slice();for(var i=0;i<l.length;i++){var m=l[i],dx=m.x-cx,dy=m.y-cy;if(dx*dx+dy*dy<=(R+m.r*.6)*(R+m.r*.6))hdBate(m,hdDano(dano),el)}}
  function hdTiro(o){var j=hd.j,dx=o.ax-j.x,dy=o.ay-j.y,l=Math.hypot(dx,dy)||1;o.x=j.x;o.y=j.y-6;o.vx=dx/l*440;o.vy=dy/l*440;if(o.vida==null)o.vida=1.5;o.ja=[];j.tiros.push(o)}
  function hdVira(dx,dy){hd.j.fx=dx;hd.j.fy=dy}
  // ===== giro da tela (Q e E): o mundo inteiro roda em volta do personagem =====
  // hd.ang = quanto a tela está girada; hdRot leva uma direção do mapa para a tela e hdDesrot faz o contrário.
  // O chão gira de verdade; monstros, pedras e efeitos mudam de lugar junto, mas o desenho fica sempre em pé e
  // vira para o lado certo dos 4 do Tibia (hdLado)
  var HD_GIRA=2.4;// velocidade do giro (radianos por segundo: uma volta em ~2,6 s)
  function hdAng(a){hd.ang=hdMod(a,Math.PI*2);hd.co=Math.cos(hd.ang);hd.se=Math.sin(hd.ang)}
  function hdRot(x,y){return{x:x*hd.co-y*hd.se,y:x*hd.se+y*hd.co}}
  function hdDesrot(x,y){return{x:x*hd.co+y*hd.se,y:y*hd.co-x*hd.se}}
  function hdP(x,y){var j=hd.j,p=hdRot(x-j.x,y-j.y);p.x+=j.x;p.y+=j.y;return p}// lugar do mapa -> lugar na tela girada
  function hdNaTela(dx,dy,folga){var p=hdRot(dx,dy);return Math.abs(p.x)<hd.vw/2+folga&&Math.abs(p.y)<hd.vh/2+folga}
  function hdLado(o,k){// troca de lado só quando a outra direção ganha com folga, sem ficar piscando
    if(o.fx==null)return o.dir;var p=hdRot(o.fx,o.fy),ux=Math.abs(p.x),uy=Math.abs(p.y);
    if(ux>uy*k)o.dir=p.x>0?1:3;else if(uy>ux*k||o===hd.j)o.dir=p.y>0?2:0;return o.dir}
  function hdGirar(dt){
    var alvo=(hd.teclas.gd?1:0)-(hd.teclas.ge?1:0);hd.angV+=(alvo*HD_GIRA-hd.angV)*Math.min(1,dt*14);
    if(!alvo&&Math.abs(hd.angV)<.25){hd.angV=0;var q=Math.round(hd.ang/(Math.PI/2))*Math.PI/2,f=q-hd.ang;// parou quase reta: encaixa
      if(f&&Math.abs(f)<.07)hdAng(Math.abs(f)<.002?q:hd.ang+f*Math.min(1,dt*10));return}
    if(hd.angV)hdAng(hd.ang+hd.angV*dt)}
  function hdLanca(id,n){
    var j=hd.j,s=HD_SP[id],dano=s.dano?hdV(id,'dano',n):0,alc=9*HD_T;
    if(s.tipo==='tiro'){
      var alvos=[];for(var k=0;k<hdV(id,'qtd',n);k++){var a=hdPerto(j.x,j.y,alc,alvos);if(!a)break;alvos.push(a);hdTiro({ax:a.x,ay:a.y,dano:dano,el:s.el,mi:s.mi,ef:s.ef,fura:hdV(id,'fura',n),esc:s.grande?1.6:1})}
      return alvos.length>0;
    }
    if(s.tipo==='area'){if(!hdPerto(j.x,j.y,(hdV(id,'raio',n)+.8)*HD_T))return false;hdAreaEf(j.x,j.y,hdV(id,'raio',n),s.ef);hdArea(j.x,j.y,hdV(id,'raio',n),dano,s.el);return true}
    if(s.tipo==='alvoArea'||s.tipo==='granada'){
      var usados=[];for(var r=0;r<(s.qtd?hdV(id,'qtd',n):1);r++){var t=hdPerto(j.x,j.y,alc,usados);if(!t)break;usados.push(t);
        var tx=hdTile(t.x),ty=hdTile(t.y);
        if(s.tipo==='granada'){j.marcas.push({x:tx,y:ty,t:3,r:hdV(id,'raio',n),dano:dano,el:s.el,ef:s.ef});continue}
        hdTiro({ax:tx,ay:ty,dano:0,el:s.el,mi:s.mi,vida:Math.hypot(tx-j.x,ty-j.y)/440,area:{x:tx,y:ty,r:hdV(id,'raio',n),dano:dano,ef:s.ef,eco:s.eco}})}
      return usados.length>0;
    }
    if(s.tipo==='corrente'){
      var p=hdPerto(j.x,j.y,alc);if(!p)return false;var cad=[p],ult=p;
      for(var c=1;c<hdV(id,'pulos',n)+1;c++){var prox=hdPerto(ult.x,ult.y,3.5*HD_T,cad);if(!prox)break;cad.push(prox);ult=prox}
      var ox=j.x,oy=j.y;cad.forEach(function(m,i){j.ecos.push({t:i*.12,de:{x:ox,y:oy},m:m,dano:dano,el:s.el,mi:s.mi,ef:s.ef,execu:s.execu?s.execu(n):0});ox=m.x;oy=m.y});
      return true;
    }
    // automáticas
    if(s.tipo==='buff'){if(!hdPerto(j.x,j.y,5*HD_T))return false;j[s.buff]=hdV(id,'dur',n);hdEf(j.x,j.y,s.ef);return true}
    if(s.tipo==='paralisa'||s.tipo==='expoe'){
      var R=hdV(id,'raio',n)*HD_T,ac=0;j.mon.forEach(function(m){if(Math.hypot(m.x-j.x,m.y-j.y)<=R+m.r){ac++;
        if(s.tipo==='paralisa'){m.para=Math.max(m.para,hdV(id,'dur',n));hdEf(m.x,m.y,'paralisa')}else{m.expo=hdV(id,'dur',n);m.expoVal=hdV(id,'val',n)}}});
      if(!ac)return false;hdAreaEf(j.x,j.y,hdV(id,'raio',n),s.ef,.35);return true;
    }
    if(s.tipo==='onda'){
      var alvo=hdPerto(j.x,j.y,(hdV(id,'alc',n)+1)*HD_T);if(!alvo)return false;var fx=alvo.x-j.x,fy=alvo.y-j.y,fl=Math.hypot(fx,fy)||1;fx/=fl;fy/=fl;hdVira(fx,fy);
      var A=hdV(id,'alc',n);for(var q=1;q<=Math.floor(A);q++){var w=Math.floor(q*.5);for(var z=-w;z<=w;z++)hdEf(j.x+fx*q*HD_T-fy*z*HD_T,j.y+fy*q*HD_T+fx*z*HD_T,s.ef)}
      var l=j.mon.slice();for(var i=0;i<l.length;i++){var m2=l[i],rx=m2.x-j.x,ry=m2.y-j.y,al=rx*fx+ry*fy,lat=Math.abs(rx*fy-ry*fx);if(al>-8&&al<=A*HD_T+m2.r&&lat<=16+al*.5+m2.r*.5)hdBate(m2,hdDano(dano),s.el)}
      return true;
    }
    return false;
  }
  // ===== mapa: chão do Tibia gerado na hora (grama, deserto, pedra cinza, rios/lagos) com as bordas do jogo =====
  // chão: 0 pedra cinza, 1 grama, 2 areia, 3 água (nessa ordem: o de número maior desenha a borda por cima do menor, igual ao Tibia)
  function hdH(x,y,s){var h=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296}
  function hdRuido(x,y,s){var xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
    var a=hdH(xi,yi,s),b=hdH(xi+1,yi,s),c=hdH(xi,yi+1,s),d=hdH(xi+1,yi+1,s);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy}
  function hdFbm(x,y,s){return hdRuido(x,y,s)*.65+hdRuido(x*2.03+17.3,y*2.03+5.1,s+7)*.35}
  // rio = onde o ruído passa por 0,5; a largura é dividida pela inclinação para o rio ter sempre a mesma largura (HD_RIO sqm)
  function hdRioN(x,y,s){return hdRuido(x/80,y/80,s+3)*.8+hdRuido(x/27+9.7,y/27+3.3,s+6)*.2}
  function hdRio(x,y){var s=hd.mapa.seed,n=hdRioN(x,y,s)-.5;if(Math.abs(n)>.06)return false;
    var gx=hdRioN(x+1,y,s)-hdRioN(x-1,y,s),gy=hdRioN(x,y+1,s)-hdRioN(x,y-1,s);return Math.abs(n)<HD_RIO*Math.hypot(gx,gy)/2}
  // lagos com a beirada torta (coordenadas "entortadas" por outro ruído, para não ficarem quadrados)
  function hdLago(x,y,s){var wx=x+10*(hdRuido(x/11,y/11,s+21)-.5),wy=y+10*(hdRuido(x/11+5.5,y/11+2.2,s+22)-.5);return hdRuido(wx/18,wy/18,s+5)*.72+hdRuido(wx/6+3.1,wy/6+7.7,s+8)*.28>.8}
  function hdChaoBase(x,y){
    var s=hd.mapa.seed,r2=x*x+y*y;if(r2<16)return 1;// começa sempre na grama
    var lim=r2<100?0:1,k=Math.max(0,1-Math.sqrt(r2)/12)*.45;// perto do começo sem rio/lago e quase sem deserto/pedra (sem cortes retos)
    // rios com passagens de terra de vez em quando (nunca fica preso num pedaço cercado de água) e alguns lagos
    if(lim&&((hdRio(x,y)&&hdFbm(x/7,y/7,s+4)<.64)||hdLago(x,y,s)))return 3;
    if(hdFbm(x/44,y/44,s+1)>.64+k)return 2;
    if(hdFbm(x/15,y/15,s+2)>.71+k)return 0;
    return 1;
  }
  // tira as tirinhas de 1 sqm de terra entre água (ficam feias com as bordas)
  function hdChaoCalc(x,y){var g=hdChaoBase(x,y);if(g===3)return 3;
    if((hdChaoBase(x-1,y)===3&&hdChaoBase(x+1,y)===3)||(hdChaoBase(x,y-1)===3&&hdChaoBase(x,y+1)===3))return 3;return g}
  function hdMod(a,n){return ((a%n)+n)%n}
  function hdCel(k,i,x,y){var e=HD_MP[k][i];return e[0]+hdMod(y,e[2])*e[1]+hdMod(x,e[1])}
  // objetos: [célula no mapa.webp, bloqueia?]
  function hdObjCalc(x,y,g,G){
    if(x*x+y*y<49)return null;var s=hd.mapa.seed,h=hdH(x,y,s+9);
    if(g===1){
      var ax=x-hdMod(x,2),ay=y-hdMod(y,2),h4=hdH(ax,ay,s+11);
      if(h4<.012&&G(ax,ay)===1&&G(ax+1,ay)===1&&G(ax,ay+1)===1&&G(ax+1,ay+1)===1&&ax*ax+ay*ay>=64)return[HD_MP.rocha4[(h4<.006?0:4)+(y-ay)*2+(x-ax)][0],1];
      if(h<.007)return[HD_MP.rocha[h<.0045?0:1][0],1];
      if(h<.018)return[hdCel('monte',Math.floor(h*1e4)%6,x,y),1];
      if(h<.06)return[hdCel('flor',Math.floor(h*1e4)%HD_MP.flor.length,x,y),0];
    }else if(g===2){
      if(h<.013)return[hdCel('cacto',Math.floor(h*1e4)%3,x,y),1];
      if(h<.022)return[hdCel('seixo',Math.floor(h*1e4)%3,x,y),1];
      if(h<.07)return[hdCel('pedrinha',Math.floor(h*1e4)%5,x,y),0];
    }else if(g===0){
      if(h<.03)return[hdCel('monte',Math.floor(h*1e4)%6,x,y),1];
      if(h<.09)return[hdCel('pedrinha',Math.floor(h*1e4)%5,x,y),0];
    }
    return null;
  }
  // bordas: [n, l, s, o, canto no, canto ne, canto so, canto se, diagonal no, ne, so, se] -> posição na lista de HD_MP
  var HD_BORDA={bGrama:[0,1,2,3,4,5,6,7,8,9,10,11],bAreia:[0,3,1,2,4,5,6,7,8,9,10,11],bAgua:[0,1,2,3,8,9,10,11,4,5,6,7],bAreiaAgua:[0,3,2,1,11,10,9,8,7,6,5,4]};
  function hdBordas(G,x,y,g,lista){
    for(var k=g+1;k<=3;k++){
      var n=G(x,y-1)===k,e=G(x+1,y)===k,s=G(x,y+1)===k,w=G(x-1,y)===k,ne=G(x+1,y-1)===k,nw=G(x-1,y-1)===k,se=G(x+1,y+1)===k,sw=G(x-1,y+1)===k;
      if(!(n||e||s||w||ne||nw||se||sw))continue;
      var b=k===1?'bGrama':k===2?'bAreia':g===2?'bAreiaAgua':'bAgua',B=HD_BORDA[b],L=[];
      if(n&&w)L.push(8);if(n&&e)L.push(9);if(s&&w)L.push(10);if(s&&e)L.push(11);
      if(n&&!w&&!e)L.push(0);if(e&&!n&&!s)L.push(1);if(s&&!w&&!e)L.push(2);if(w&&!n&&!s)L.push(3);
      if(nw&&!n&&!w)L.push(4);if(ne&&!n&&!e)L.push(5);if(sw&&!s&&!w)L.push(6);if(se&&!s&&!e)L.push(7);
      for(var i=0;i<L.length;i++)lista.push(hdCel(b,B[L[i]],x,y));
    }
  }
  function hdChunk(cx,cy){
    var m=hd.mapa,key=cx+','+cy,c=m.ch[key];if(c)return c;
    var C=HD_CH,N=C+4,x0=cx*C-2,y0=cy*C-2,g=new Uint8Array(N*N),x,y;
    for(y=0;y<N;y++)for(x=0;x<N;x++)g[y*N+x]=hdChaoCalc(x0+x,y0+y);
    function G(ax,ay){var ix=ax-x0,iy=ay-y0;return(ix>=0&&iy>=0&&ix<N&&iy<N)?g[iy*N+ix]:hdChaoCalc(ax,ay)}
    var bl=new Uint8Array(C*C),ob=new Int16Array(C*C).fill(-1);
    for(y=0;y<C;y++)for(x=0;x<C;x++){var X=cx*C+x,Y=cy*C+y,gg=G(X,Y);if(gg===3){bl[y*C+x]=1;continue}var o=hdObjCalc(X,Y,gg,G);if(o){ob[y*C+x]=o[0];bl[y*C+x]=o[1]}}
    c={g:g,G:G,bl:bl,ob:ob,cv:null,cx:cx,cy:cy};m.ch[key]=c;m.n++;
    if(m.n>500){var px=Math.floor((hd.j?hd.j.x:0)/HD_T/C),py=Math.floor((hd.j?hd.j.y:0)/HD_T/C);for(var k in m.ch){var q=m.ch[k];if(Math.abs(q.cx-px)>6||Math.abs(q.cy-py)>6){delete m.ch[k];m.n--}}}
    return c;
  }
  // desenho do pedaço do mapa (16x16 sqm) num canvas guardado; 32 px de sobra em cima/esquerda para as pedras grandes
  function hdChunkCv(c){
    if(c.cv)return c.cv;var C=HD_CH,cv=document.createElement('canvas');cv.width=cv.height=C*HD_T+HD_T;var x=cv.getContext('2d'),I=hd.img.mapa,X,Y,i,yy,xx;
    function cel(n,tx,ty){x.drawImage(I,(n%16)*64,Math.floor(n/16)*64,64,64,tx*HD_T,ty*HD_T,64,64)}// célula de 64 com o desenho no canto de baixo à direita
    var s=hd.mapa.seed;
    for(yy=0;yy<C;yy++)for(xx=0;xx<C;xx++){
      X=c.cx*C+xx;Y=c.cy*C+yy;var g=c.G(X,Y),h=hdH(X,Y,s+13),n;
      if(g===1)n=h<.04?hdCel('gramaX',Math.floor(h*1e4)%15,X,Y):hdCel('grama',h<.5?0:1,X,Y);
      else if(g===2)n=hdCel('areia',h<.7?0:h<.9?1:2,X,Y);
      else if(g===0)n=hdCel('pedra',Math.floor(h*1e4)%10,X,Y);
      else n=hdCel('agua',Math.floor(h*1e4)%8,X,Y);
      cel(n,xx,yy);
      var bs=[];hdBordas(c.G,X,Y,g,bs);for(i=0;i<bs.length;i++)cel(bs[i],xx,yy);
    }
    c.cv=cv;hd.mapa.cvs.push(c);
    if(hd.mapa.cvs.length>48){var v=hd.mapa.cvs.shift();v.cv=null}
    return cv;
  }
  function hdBloqT(tx,ty){var C=HD_CH,cx=Math.floor(tx/C),cy=Math.floor(ty/C),c=hdChunk(cx,cy);return c.bl[(ty-cy*C)*C+(tx-cx*C)]===1}
  function hdBloqP(x,y){return hdBloqT(Math.floor(x/HD_T),Math.floor(y/HD_T))}
  function hdBloqCaixa(x,y){return hdBloqP(x-9,y-7)||hdBloqP(x+9,y-7)||hdBloqP(x-9,y+9)||hdBloqP(x+9,y+9)}
  function hdNovoMapa(seed){hd.mapa={seed:seed,ch:{},n:0,cvs:[]};hd.campo=null}
  // caminho até você (por onde os monstros contornam rios e pedras): distância em sqm a partir do seu sqm
  function hdCampo(){
    var j=hd.j,R=Math.min(44,Math.ceil(Math.max(hd.vw,hd.vh)/HD_T/2)+10),N=2*R+1,px=Math.floor(j.x/HD_T),py=Math.floor(j.y/HD_T),f=hd.campo;
    if(!f||f.N!==N){f=hd.campo={N:N,d:new Int16Array(N*N),fila:new Int32Array(N*N),bl:new Uint8Array(N*N)}}
    if(f.px===px&&f.py===py&&f.ok)return f;
    f.px=px;f.py=py;f.ok=true;f.x0=px-R;f.y0=py-R;var d=f.d,q=f.fila,bl=f.bl,a,b,i;d.fill(-1);
    for(b=0;b<N;b++)for(a=0;a<N;a++)bl[b*N+a]=hdBloqT(f.x0+a,f.y0+b)?1:0;
    var ini=R*N+R,ha=0,ta=0;d[ini]=0;q[ta++]=ini;
    while(ha<ta){i=q[ha++];var x=i%N,y=(i-x)/N,dv=d[i]+1;
      for(b=-1;b<=1;b++)for(a=-1;a<=1;a++){if(!a&&!b)continue;var nx=x+a,ny=y+b;if(nx<0||ny<0||nx>=N||ny>=N)continue;var k=ny*N+nx;if(d[k]>=0||bl[k])continue;
        if(a&&b&&(bl[y*N+nx]||bl[ny*N+x]))continue;d[k]=dv;q[ta++]=k}}
    f.total=ta;return f;
  }
  function hdCampoD(f,x,y){var a=Math.floor(x/HD_T)-f.x0,b=Math.floor(y/HD_T)-f.y0;if(a<0||b<0||a>=f.N||b>=f.N)return -2;return f.d[b*f.N+a]}
  // lugar para um monstro nascer: fora da tela, num chão onde dá para chegar até você
  function hdLugar(ang,dist){
    var j=hd.j,f=hdCampo();
    for(var t=0;t<10;t++){var a=t?Math.random()*Math.PI*2:ang,dd=dist+Math.random()*50,x=j.x+Math.cos(a)*dd,y=j.y+Math.sin(a)*dd,v=hdCampoD(f,x,y);
      if(v>0||(v===-2&&!hdBloqP(x,y)))return{x:Math.floor(x/HD_T)*HD_T+HD_T/2,y:Math.floor(y/HD_T)*HD_T+HD_T/2}}
    // sem lugar no anel (cercado de água): um dos sqm mais longes que dá para chegar
    if(f.total>1){var i=f.fila[Math.max(1,f.total-1-Math.floor(Math.random()*Math.min(f.total-1,40)))],x2=i%f.N,y2=(i-x2)/f.N;return{x:(f.x0+x2)*HD_T+HD_T/2,y:(f.y0+y2)*HD_T+HD_T/2}}
    return null;
  }
  function hdNasce(t,p,chefe){
    if(!p)return;var j=hd.j,M=HD_MON[t],tier=Math.min(HD_HUNTS.length-1,Math.floor(j.t/HD_HUNT_SEG)),fim=Math.max(0,j.t-HD_HUNTS.length*HD_HUNT_SEG);
    var atira=!chefe&&++j.nasc%HD_ATIRA===0;// 1 em cada 6 ataca de longe
    var hp=M[1]*(1+fim/200)*(chefe?15:1),dano=(1.3+.47*Math.pow(M[1],.6))*(1+fim/400)*(chefe?2:1);
    j.mon.push({t:t,x:p.x,y:p.y,hp:hp,hpMax:hp,vel:Math.min(2.5,1.5+.025*tier+Math.random()*.2)*HD_T*(chefe?.85:1),
      dano:dano,xp:Math.round((1+Math.pow(M[1],.75)/2)*(chefe?20:1)),r:M[4]*(chefe?1.9:1),esc:chefe?HD_CHEFE:1,chefe:!!chefe,alto:M[3]*(chefe?HD_CHEFE:1)+4,atira:atira,cdT:chefe?2:1+Math.random()*2.5,mira:0,fase:0,gir:0,
      cd:.5,dir:2,f:Math.random()*8,para:0,pisca:0});
  }
  // arremesso de monstro: sai do monstro em linha reta para onde você estava e não muda de direção
  function hdArremessa(m,ang,vel){
    var j=hd.j;if(j.arr.length>160)return;var v=(vel||HD_ARR_VEL)*HD_T,ca=hdDesrot(0,m.chefe?-24:-10);// sai da altura do corpo
    j.arr.push({x:m.x+ca.x,y:m.y+ca.y,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,vida:m.chefe?3:2.4,mi:HD_ARR_MI[HD_ARR.charAt(m.t)],dano:m.dano*(m.chefe?.7:1),r:m.chefe?25:19,esc:m.chefe?1.5:1});
  }
  // chefe: alterna leque na sua direção, roda de arremessos para todos os lados e rajada de 3
  function hdChefeAtaca(m,ang){
    var j=hd.j,i,q;
    if(m.fase===0){q=j.t>=600?5:3;for(i=0;i<q;i++)hdArremessa(m,ang+(i-(q-1)/2)*.28)}
    else if(m.fase===1){q=j.t>=600?16:12;for(i=0;i<q;i++)hdArremessa(m,ang+Math.PI/q+i/q*Math.PI*2,4.2)}
    else for(i=0;i<3;i++)hdArremessa(m,ang+(Math.random()-.5)*.12,4.6+i*1.3);
    m.fase=(m.fase+1)%3;m.cdT=2.2;
  }
  // monstro da hunt atual (peso 3), da anterior (1,5) ou da de antes (0,5)
  function hdTipo(){
    var j=hd.j,h=Math.min(HD_HUNTS.length-1,Math.floor(j.t/HD_HUNT_SEG)),r=Math.random()*5,k=r<3?h:r<4.5?h-1:h-2;if(k<0)k=0;
    var l=HD_HUNTS[k];return l[Math.floor(Math.random()*l.length)];
  }
  // experiência no chão: losangos nas cores dos prêmios dos baús (azul, roxo, rosa, vermelho, dourado), do menor para o maior valor
  function hdGemaTipo(xp){return xp<4?0:xp<12?1:xp<30?2:xp<75?3:4}
  var HD_XP_COR=[['#4b69ff','#a9b8ff','#2438b0'],['#8847ff','#cdb0ff','#4d1fae'],['#e83cf5','#ffb3ff','#8d1496'],['#f04444','#ffb0a8','#931b1b'],['#ffd700','#fff6b0','#b07a00']],hdLosangos=[];
  function hdLosango(g){// desenho 48x48 guardado: brilho + 4 faces + contorno
    if(hdLosangos[g])return hdLosangos[g];var cv=document.createElement('canvas');cv.width=cv.height=96;var c=cv.getContext('2d'),C=HD_XP_COR[g],w=17,h=25;c.translate(48,48);
    function face(x,y,cor){c.fillStyle=cor;c.beginPath();c.moveTo(0,0);c.lineTo(x,0);c.lineTo(0,y);c.closePath();c.fill()}
    function volta(){c.beginPath();c.moveTo(0,-h);c.lineTo(w,0);c.lineTo(0,h);c.lineTo(-w,0);c.closePath()}
    c.shadowColor=C[0];c.shadowBlur=20;c.fillStyle=C[0];volta();c.fill();c.fill();c.shadowBlur=0;
    face(-w,-h,C[1]);face(w,-h,C[0]);face(-w,h,C[0]);face(w,h,C[2]);
    c.strokeStyle='#12081a';c.lineWidth=3;c.lineJoin='round';volta();c.stroke();
    c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.moveTo(-5,-13);c.lineTo(-2,-7);c.lineTo(-7,-4);c.closePath();c.fill();
    return hdLosangos[g]=cv;
  }
  function hdSoltaXp(x,y,xp){
    var j=hd.j,l=j.itens;
    if(l.length>350){var mi=null,md=4*HD_T*4*HD_T;for(var i=0;i<l.length;i++){var o=l[i];if(!o.xp||o.puxa)continue;var dx=o.x-x,dy=o.y-y,q=dx*dx+dy*dy;if(q<md){md=q;mi=o}}
      if(mi){mi.xp+=xp;mi.g=hdGemaTipo(mi.xp);return}
      if(l.length>600){for(var k=0;k<l.length;k++)if(l[k].xp&&!l[k].puxa){l[k].xp+=xp;l[k].g=hdGemaTipo(l[k].xp);return}}}
    l.push({x:x,y:y,xp:xp,g:hdGemaTipo(xp),f:Math.random()*6});
  }
  function hdAnda(o,dx,dy){// anda sem atravessar água nem pedra (escorrega pela parede)
    var nx=o.x+dx,ny=o.y+dy,mv=0;
    if(!hdBloqP(nx,o.y)){o.x=nx;mv+=Math.abs(dx)}
    if(!hdBloqP(o.x,ny)){o.y=ny;mv+=Math.abs(dy)}
    return mv;
  }
  // onde está cada míssil giratório: até 4 num anel só; com mais, metade fica num anel de dentro (rodando para o outro lado)
  var HD_GIRO={knight:'kn-giro',paladin:'pa-giro',sorcerer:'so-giro',druid:'dr-giro'},HD_RASTRO={fisico:['205,205,225','255,255,255'],fogo:['255,70,10','255,190,60'],gelo:['50,150,255','200,240,255']};// cor de fora e de dentro do rastro
  function hdArmas(id){
    var j=hd.j,n=j.sp[id],q=hdV(id,'armas',n),R=hdV(id,'raio',n)*HD_T,den=q>4?Math.floor(q/2):0,fora=q-den,l=[],i,a;
    for(i=0;i<fora;i++){a=j.giro+i/fora*Math.PI*2;l.push({x:j.x+Math.cos(a)*R,y:j.y-6+Math.sin(a)*R,a:a,R:R,s:1,vao:Math.PI*2/fora})}
    for(i=0;i<den;i++){a=-j.giro*1.2+i/den*Math.PI*2;l.push({x:j.x+Math.cos(a)*R*.5,y:j.y-6+Math.sin(a)*R*.5,a:a,R:R*.5,s:-1,vao:Math.PI*2/den})}
    return l;
  }
  function hdPasso(dt){
    var j=hd.j;j.t+=dt;hdGirar(dt);
    // andar (água e pedras não deixam passar)
    var mx=0,my=0,T=hd.teclas;if(T.u)my--;if(T.d)my++;if(T.l)mx--;if(T.r)mx++;
    if(hd.toque){var tq=hd.toque,l0=Math.hypot(tq.dx,tq.dy);if(l0>8){mx=tq.dx/l0;my=tq.dy/l0}}
    var ml=Math.hypot(mx,my);
    if(ml>0){var dm=hdDesrot(mx/ml,my/ml);mx=dm.x;my=dm.y;/* para cima é sempre o alto da tela */var v=3.4*HD_T*(1+hdSoma('vel')),ox=j.x,oy=j.y,ax=mx*v*dt,ay=my*v*dt;
      if(!hdBloqCaixa(j.x+ax,j.y))j.x+=ax;if(!hdBloqCaixa(j.x,j.y+ay))j.y+=ay;
      var andou=Math.hypot(j.x-ox,j.y-oy);j.anda+=andou;hdVira(mx,my);j.andando=andou>0}else j.andando=false;
    // efeitos das magias automáticas
    if(j.utamo>0){j.utamo-=dt;if(Math.floor(j.utamo*2)!==Math.floor((j.utamo+dt)*2))hdEf(j.x,j.y,'azul')}
    if(j.utito>0){j.utito-=dt;if(Math.floor(j.utito*2)!==Math.floor((j.utito+dt)*2))hdEf(j.x,j.y,'vermelho')}
    // ataque automático (de longe, no monstro mais perto)
    j.cashB+=dt/HD_CASH_SEG;j.ptB+=dt/HD_PT_SEG;// Cash e Points que vão cair dos próximos monstros mortos
    var V=HD_VOC[j.voc];j.cds.auto-=dt;
    if(j.cds.auto<=0){var al=hdPerto(j.x,j.y,9*HD_T);if(al){hdTiro({ax:al.x,ay:al.y,dano:V.auto.dano,el:V.auto.el,mi:V.auto.mi,ef:V.auto.ef,fura:1});if(!j.andando)hdVira(al.x-j.x,al.y-j.y);j.cds.auto=V.auto.cd*Math.max(.35,1-hdSoma('atk'))}else j.cds.auto=.1}
    // magias (cada uma no seu tempo)
    for(var id in j.sp){var s=HD_SP[id];if(!s.cd)continue;j.cds[id]=(j.cds[id]||0)-dt;if(j.cds[id]<=0){if(hdLanca(id,j.sp[id])){j.cds[id]=hdV(id,'cd',j.sp[id]);j.pronta[id]=false}else{j.cds[id]=.15;j.pronta[id]=true}}}
    // nascer monstros (cada vez mais e mais fortes)
    var f=hdCampo(),diag=Math.hypot(hd.vw,hd.vh),maxVivos=Math.min(320,40+j.t*.3),porSeg=Math.min(12,.75+j.t*.009),dist=diag/2+40;
    j.spawn+=dt*porSeg;while(j.spawn>=1){j.spawn--;if(j.mon.length<maxVivos)hdNasce(hdTipo(),hdLugar(Math.random()*Math.PI*2,dist))}
    if(j.t>=j.horda){j.horda+=60;var hh=Math.min(HD_HUNTS.length-1,Math.floor(j.t/HD_HUNT_SEG)),lh=HD_HUNTS[hh],qt=Math.min(70,22+Math.floor(j.t/12));for(var h=0;h<qt;h++)hdNasce(lh[h%lh.length],hdLugar(h/qt*Math.PI*2,dist));j.banner={txt:'Uma horda está chegando!',t:0}}
    if(j.t>=j.chefe){j.chefe+=300;var lc=HD_HUNTS[Math.min(HD_HUNTS.length-1,Math.floor(j.t/HD_HUNT_SEG))],forte=lc.reduce(function(a,b){return HD_MON[b][1]>HD_MON[a][1]?b:a},lc[0]);hdNasce(forte,hdLugar(Math.random()*Math.PI*2,dist),true);j.banner={txt:'Um chefe apareceu: '+HD_MON[forte][0]+'!',t:0,cor:'#ff5050'}}
    if(j.banner){j.banner.t+=dt;if(j.banner.t>3.5)j.banner=null}
    // monstros andam até você pelo caminho (contornando rios e pedras) e se afastam um pouco uns dos outros
    var esc=(1-Math.min(.6,hdSoma('escudo')))*(j.utamo>0?.15:1),grade={},G=40,i,m,N=f.N;
    for(i=0;i<j.mon.length;i++){m=j.mon[i];var key=Math.floor(m.x/G)+','+Math.floor(m.y/G);(grade[key]||(grade[key]=[])).push(m)}
    for(i=0;i<j.mon.length;i++){
      m=j.mon[i];var dx=j.x-m.x,dy=j.y-m.y,d=Math.hypot(dx,dy)||1,cd=hdCampoD(f,m.x,m.y);
      // longe demais ou preso onde não dá para chegar: volta para perto
      if((d>diag*.9&&!m.chefe)||(cd===-1&&!hdNaTela(dx,dy,40))){var p=hdLugar(Math.atan2(-dy,-dx)+(Math.random()-.5),dist);if(p){m.x=p.x;m.y=p.y}continue}
      m.pisca-=dt;if(m.expo>0)m.expo-=dt;
      if(m.gir>0)m.gir-=dt;
      if(m.para>0){m.para-=dt;continue}
      // ataque de longe: para, brilha (aviso de meio segundo) e arremessa reto
      if(m.atira||m.chefe){
        if(m.mira>0){m.mira-=dt;m.fx=dx;m.fy=dy;
          if(m.mira<=0){var ca=hdDesrot(0,m.chefe?-18:-4),ag=Math.atan2(dy-ca.y,dx-ca.x);if(m.chefe)hdChefeAtaca(m,ag);else{hdArremessa(m,ag);m.cdT=3+Math.random()*1.5}}
          if(!m.chefe)continue}
        else{m.cdT-=dt;if(m.cdT<=0&&d<9*HD_T&&d>1.8*HD_T&&hdNaTela(dx,dy,0)&&(m.chefe||j.arrFila>=1)){if(!m.chefe)j.arrFila--;m.mira=.5}}
      }
      var sx=0,sy=0,gx=Math.floor(m.x/G),gy=Math.floor(m.y/G);
      for(var a=-1;a<=1;a++)for(var b=-1;b<=1;b++){var cel=grade[(gx+a)+','+(gy+b)];if(!cel)continue;for(var c=0;c<cel.length;c++){var o=cel[c];if(o===m)continue;var ox=m.x-o.x,oy=m.y-o.y,od=ox*ox+oy*oy,mr=m.r+o.r;if(od<mr*mr&&od>.01){od=Math.sqrt(od);sx+=ox/od*(mr-od);sy+=oy/od*(mr-od)}}}
      // para onde ir: o sqm vizinho mais perto de você no caminho
      var tx=dx,ty=dy;
      // (entre os vizinhos que chegam mais perto, o que fica mais na direção de você, para não andarem todos em fila)
      if(cd>1){var ix=Math.floor(m.x/HD_T)-f.x0,iy=Math.floor(m.y/HD_T)-f.y0,mel=-9,bx=0,by=0,ach=0;
        for(var b2=-1;b2<=1;b2++)for(var a2=-1;a2<=1;a2++){if(!a2&&!b2)continue;var qx=ix+a2,qy=iy+b2;if(qx<0||qy<0||qx>=N||qy>=N)continue;var dv=f.d[qy*N+qx];if(dv<0||dv>=cd)continue;
          if(a2&&b2&&(f.bl[iy*N+qx]||f.bl[qy*N+ix]))continue;var al2=(a2*dx+b2*dy)/(Math.hypot(a2,b2)*d);if(al2>mel){mel=al2;bx=a2;by=b2;ach=1}}
        if(ach&&mel<.92){tx=(f.x0+ix+bx)*HD_T+HD_T/2-m.x;ty=(f.y0+iy+by)*HD_T+HD_T/2-m.y}}
      var tl=Math.hypot(tx,ty)||1,enc=m.r+12,mov=0;
      if(d>enc){var st=m.vel*dt;mov=hdAnda(m,tx/tl*st,ty/tl*st);
        m.fx=tx;m.fy=ty}// vira para onde anda
      else{m.fx=dx;m.fy=dy}
      m.f+=mov*HD_MON[m.t][2]/HD_T;
      if(sx||sy)hdAnda(m,sx*.25,sy*.25);
      m.cd-=dt;if(d<=enc+4&&m.cd<=0){m.cd=1;var dn=Math.max(1,Math.round(m.dano*esc*(.8+Math.random()*.4)));j.vida-=dn;j.txts.push({x:j.x,y:j.y,h:30,t:0,dur:.8,txt:dn,cor:'#ff3b3b'});hdEf(j.x,j.y,'sangue')}
    }
    // arremessos dos monstros
    j.arrFila=Math.min(4,j.arrFila+dt*Math.min(7,1+j.t/110));// quantos podem sair por segundo na tela toda (cresce com o tempo)
    for(i=j.arr.length-1;i>=0;i--){var ar=j.arr[i];ar.x+=ar.vx*dt;ar.y+=ar.vy*dt;ar.vida-=dt;var ax2=ar.x-j.x,ay2=ar.y-(j.y-2);// encostou no corpo do personagem: dá o dano, mostra a batida e some ali mesmo
      if(ax2*ax2+ay2*ay2<ar.r*ar.r){var da=Math.max(1,Math.round(ar.dano*esc*(.8+Math.random()*.4)));j.vida-=da;j.txts.push({x:j.x,y:j.y,h:30,t:0,dur:.8,txt:da,cor:'#ff3b3b'});hdEf(j.x,j.y,'sangue');hdEf(j.x,j.y-2,HD_ARR_EF[ar.mi]||'puff');ar.vida=0}
      if(ar.vida<=0)j.arr.splice(i,1)}
    // mísseis giratórios
    var gid=HD_GIRO[j.voc];
    if(j.sp[gid]){j.giro+=dt*2.6;var gs=hdArmas(gid),gd=hdV(gid,'dano',j.sp[gid]);
      for(i=0;i<j.mon.length;i++){m=j.mon[i];if(m.gir>0||m.hp<=0)continue;for(var g2=0;g2<gs.length;g2++){var gx2=m.x-gs[g2].x,gy2=m.y-6-gs[g2].y,gr=m.r+15;if(gx2*gx2+gy2*gy2<gr*gr){m.gir=.55;hdBate(m,hdDano(gd),HD_SP[gid].el);break}}}}
    // tiros
    for(i=j.tiros.length-1;i>=0;i--){
      var t=j.tiros[i];t.x+=t.vx*dt;t.y+=t.vy*dt;t.vida-=dt;
      if(t.area){if(t.vida<=0){var A=t.area;hdAreaEf(A.x,A.y,A.r,A.ef);hdArea(A.x,A.y,A.r,A.dano,t.el);if(A.eco)j.marcas.push({x:A.x,y:A.y,t:1,r:A.eco,dano:A.dano*1.5,el:t.el,ef:A.ef,eco:true});j.tiros.splice(i,1)}continue}
      for(var k=0;k<j.mon.length&&t.fura>0;k++){var mm=j.mon[k];if(mm.hp<=0||t.ja.indexOf(mm)>=0)continue;var qx2=mm.x-t.x,qy2=mm.y-t.y+6;if(qx2*qx2+qy2*qy2<(mm.r+8)*(mm.r+8)){t.ja.push(mm);t.fura--;hdBate(mm,hdDano(t.dano),t.el);hdEf(mm.x,mm.y,t.ef,t.esc)}}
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
    // experiência e poções no chão: passe perto para pegar (a experiência dentro da área de coleta voa até você)
    var raio=HD_COLETA*HD_T*(1+hdSoma('coleta'));
    for(i=j.itens.length-1;i>=0;i--){var it=j.itens[i],ix2=j.x-it.x,iy2=j.y-it.y,id2=Math.hypot(ix2,iy2);
      if(it.moeda){it.f+=dt;if(it.z>0||it.vz){it.vz-=520*dt;it.z+=it.vz*dt;if(it.z<=0){it.z=0;it.vz=it.vz<-60?-it.vz*.35:0}}}// moeda caindo e quicando
      if(it.xp||(it.moeda&&!it.z)){it.f+=dt;if(!it.puxa&&id2<raio)it.puxa=1;if(it.puxa){it.puxa+=dt*1400;var vv=Math.min(id2,(120+it.puxa)*dt);it.x+=ix2/(id2||1)*vv;it.y+=iy2/(id2||1)*vv;id2-=vv}}
      if(id2<14){j.itens.splice(i,1);
        if(it.xp){j.xp+=it.xp;while(j.xp>=hdXpPara(j.lv+j.niveis)){j.xp-=hdXpPara(j.lv+j.niveis);j.niveis++}continue}
        if(it.moeda==='cash'){j.cash+=100;j.txts.push({x:j.x,y:j.y,h:34,t:0,dur:1,txt:'+100 Cash',cor:'#ffd75a'});continue}
        if(it.moeda==='pt'){j.pts+=1;j.txts.push({x:j.x,y:j.y,h:34,t:0,dur:1.6,txt:'+1 Point',cor:'#d38bff'});j.banner={txt:'Você pegou 1 Point!',t:0,cor:'#d38bff'};continue}
        var cu=Math.round(j.vidaMax*.3);j.vida=Math.min(j.vidaMax,j.vida+cu);hdEf(j.x,j.y,'azul');j.txts.push({x:j.x,y:j.y,h:30,t:0,dur:1,txt:cu,cor:'#5cff5c'})}}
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
    $('hd-mortos').textContent=hdMil(j.mortos);$('hd-cash').textContent=hdMil(j.cash);$('hd-pts').textContent=hdMil(j.pts);hdRecarga();
  }

  // ===== desenho =====
  function hdTamanho(){
    var dpr=Math.min(2,window.devicePixelRatio||1),w=hdCv.clientWidth||672,W=Math.round(w*dpr),H,S;
    if(hd.cheio){H=Math.round((hdCv.clientHeight||window.innerHeight)*dpr);S=Math.min(Math.max(W,H)/(25.2*HD_T),Math.min(W,H)/(10.8*HD_T))}
    else{H=Math.round(W*HD_VH/HD_VW);S=W/(HD_VW*HD_T)}
    S=Math.max(13,Math.floor(S*HD_T))/HD_T;// sqm com um número inteiro de pixels (sem risquinhos entre os pedaços do chão)
    if(hdCv.width!==W||hdCv.height!==H){hdCv.width=W;hdCv.height=H}
    hd.vw=W/S;hd.vh=H/S;return S;
  }
  // chão em volta de (cx, cy), numa área de vw x vh
  function hdChao(c,S,cx,cy,ox,oy,vw,vh){
    var C=HD_CH*HD_T,x0=Math.floor((cx-vw/2)/C),x1=Math.floor((cx+vw/2+HD_T)/C),y0=Math.floor((cy-vh/2)/C),y1=Math.floor((cy+vh/2+HD_T)/C),z=Math.round((C+HD_T)*S);
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){var cv=hdChunkCv(hdChunk(x,y));c.drawImage(cv,ox+Math.round((x*C-HD_T)*S),oy+Math.round((y*C-HD_T)*S),z,z)}
  }
  // chão girado: desenhado reto num quadro à parte (sem riscos entre os pedaços) e só então girado inteiro
  var hdGiroCv=document.createElement('canvas');
  function hdChaoGirado(c,S,cx,cy){
    var W=hdCv.width,H=hdCv.height,D=Math.ceil(Math.hypot(W,H))+8,a=Math.abs(hd.co),b=Math.abs(hd.se),g=hdGiroCv.getContext('2d');
    if(hdGiroCv.width!==D){hdGiroCv.width=hdGiroCv.height=D}g.imageSmoothingEnabled=false;
    hdChao(g,S,cx,cy,Math.round(D/2-cx*S),Math.round(D/2-cy*S),hd.vw*a+hd.vh*b+8,hd.vw*b+hd.vh*a+8);
    c.save();c.imageSmoothingEnabled=b>.0001&&a>.0001;c.setTransform(hd.co,hd.se,-hd.se,hd.co,W/2,H/2);c.drawImage(hdGiroCv,-D/2,-D/2);c.restore();
  }
  // pedras, cactos, flores: sempre em pé (as pedras de 2x2 sqm andam juntas, pelo meio delas)
  function hdObjs(c,cx,cy,P){
    var C=HD_CH*HD_T,R=Math.hypot(hd.vw,hd.vh)/2+64,vw=hd.vw/2+64,vh=hd.vh/2+64,l=[],r4=HD_MP.rocha4.map(function(e){return e[0]}),i;
    for(var y=Math.floor((cy-R)/C);y<=Math.floor((cy+R)/C);y++)for(var x=Math.floor((cx-R)/C);x<=Math.floor((cx+R)/C);x++){
      var k=hdChunk(x,y);if(!k.obs){k.obs=[];for(i=0;i<k.ob.length;i++){var o=k.ob[i];if(o<0)continue;var q=r4.indexOf(o),dx=q<0?0:q%2?16:-16,dy=q<0?0:q%4>1?16:-16;
        k.obs.push({o:o,x:x*C+(i%HD_CH+.5)*HD_T-dx,y:y*C+(Math.floor(i/HD_CH)+.5)*HD_T-dy,dx:dx,dy:dy})}}
      for(i=0;i<k.obs.length;i++){var b=k.obs[i],p=P(b.x,b.y);if(Math.abs(p.x-cx)<vw&&Math.abs(p.y-cy)<vh)l.push({o:b.o,x:p.x+b.dx,y:p.y+b.dy})}}
    l.sort(function(a,b){return a.y-b.y||a.x-b.x});
    for(i=0;i<l.length;i++){var e=l[i];c.drawImage(hd.img.mapa,(e.o%16)*64,Math.floor(e.o/16)*64,64,64,e.x-48,e.y-48,64,64)}
  }
  function hdDesenharFundo(){
    var S=hdTamanho(),c=hdCtx;c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;c.fillStyle='#2e5a1c';c.fillRect(0,0,hdCv.width,hdCv.height);
    if(!hd.img.mapa.complete||!hd.img.mapa.naturalWidth)return;
    if(!hd.mapa||hd.mapa.seed!==HD_SEMENTE_MENU)hdNovoMapa(HD_SEMENTE_MENU);
    var ox=Math.round(hdCv.width/2-16*S),oy=Math.round(hdCv.height/2-16*S);hdChao(c,S,16,16,ox,oy,hd.vw,hd.vh);
    c.setTransform(S,0,0,S,ox,oy);hdObjs(c,16,16,function(x,y){return{x:x,y:y}});
  }
  function hdD9(ax,ay){return (ay<-.38?0:ay>.38?2:1)*3+(ax<-.38?0:ax>.38?2:1)}
  // contorno do chefe: a silhueta do desenho em vermelho, um pouco maior e com brilho (guardado por direção e passo)
  var HD_CT=3,HD_CTP=12,hdCts={};// ampliação e sobra em volta (em pixels do desenho)
  function hdContorno(t,dir,q){
    var g=hdCts[t];if(!g){hdCts={};g=hdCts[t]={}}var k=dir*8+q;if(g[k])return g[k];
    var a=document.createElement('canvas');a.width=a.height=64*HD_CT;var x=a.getContext('2d');x.imageSmoothingEnabled=false;
    x.drawImage(t<HD_MON1?hd.img.monstros:hd.img.monstros2,k*64,(t<HD_MON1?t:t-HD_MON1)*64,64,64,0,0,a.width,a.width);
    x.globalCompositeOperation='source-in';x.fillStyle='#ff1a1a';x.fillRect(0,0,a.width,a.width);
    var b=document.createElement('canvas');b.width=b.height=(64+HD_CTP*2)*HD_CT;var y=b.getContext('2d'),p=HD_CTP*HD_CT,i;
    y.shadowColor='#ff0000';y.shadowBlur=20;
    for(i=0;i<8;i++)y.drawImage(a,p+Math.round(Math.cos(i*Math.PI/4)*4),p+Math.round(Math.sin(i*Math.PI/4)*4));
    return g[k]=b;
  }
  function hdDesenhar(){
    var j=hd.j;if(!j||hd.estado==='menu'){hdDesenharFundo();return}
    var S=hdTamanho(),c=hdCtx,W=hdCv.width,H=hdCv.height;c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
    c.fillStyle='#2e5a1c';c.fillRect(0,0,W,H);
    var cx=Math.round(j.x*S)/S,cy=Math.round(j.y*S)/S,vw=hd.vw/2+40,vh=hd.vh/2+60,ox=Math.round(W/2-cx*S),oy=Math.round(H/2-cy*S);
    if(hd.ang)hdChaoGirado(c,S,cx,cy);else hdChao(c,S,cx,cy,ox,oy,hd.vw,hd.vh);
    c.setTransform(S,0,0,S,ox,oy);hdObjs(c,cx,cy,hdP);
    var I=hd.img,i,z0;// z0 = onde a coisa aparece na tela girada
    function fora(p){return Math.abs(p.x-j.x)>vw||Math.abs(p.y-j.y)>vh}
    // experiência (losangos) e poções
    for(i=0;i<j.itens.length;i++){var it=j.itens[i];z0=hdP(it.x,it.y);if(fora(z0))continue;
      if(it.xp){var rr=20+it.g*3.5,fl=Math.sin(it.f*4+it.x)*1.5;c.imageSmoothingEnabled=true;c.drawImage(hdLosango(it.g),z0.x-rr/2,z0.y-rr/2+fl,rr,rr);c.imageSmoothingEnabled=false}
      else if(it.moeda){// Cash e Points: moeda caindo e quicando, com brilho
        var mz=it.z||0,pt=it.moeda==='pt',mr=pt?13:10,gl=c.createRadialGradient(z0.x,z0.y-mz,0,z0.x,z0.y-mz,mr*2.2);
        gl.addColorStop(0,pt?'rgba(200,120,255,.55)':'rgba(255,215,90,.45)');gl.addColorStop(1,'rgba(0,0,0,0)');
        c.save();c.imageSmoothingEnabled=true;c.globalAlpha=.35;c.fillStyle='#000';c.beginPath();c.ellipse(z0.x,z0.y+mr*.7,mr*.8,mr*.3,0,0,7);c.fill();c.globalAlpha=1;
        c.fillStyle=gl;c.beginPath();c.arc(z0.x,z0.y-mz,mr*2.2,0,7);c.fill();
        var lw=mr*2*Math.max(.25,Math.abs(Math.cos(it.f*3)));c.drawImage(pt?HD_PT:HD_CASH,z0.x-lw/2,z0.y-mz-mr,lw,mr*2);c.restore()}
      else c.drawImage(I.pocao,Math.round(z0.x)-16,Math.round(z0.y)-16)}
    // marcas da Divine Grenade piscando no chão
    for(i=0;i<j.marcas.length;i++){var mk=j.marcas[i];if(mk.eco)continue;z0=hdP(mk.x,mk.y);c.globalAlpha=.35+.25*Math.sin(j.t*12);c.strokeStyle='#ffe14d';c.lineWidth=2;c.beginPath();c.arc(z0.x,z0.y,mk.r*HD_T,0,7);c.stroke();c.globalAlpha=1;var E0=HD_EF.santo;c.drawImage(I.efeitos,(Math.floor(j.t*10)%E0[1])*64,E0[0]*64,64,64,z0.x-48,z0.y-48,64,64)}
    // criaturas por ordem de altura (quem está mais embaixo fica na frente), cada uma virada para onde anda, com o desenho do Tibia
    var lista=[];for(i=0;i<j.mon.length;i++){var mo=j.mon[i];z0=hdP(mo.x,mo.y);if(!fora(z0)){mo.sx=z0.x;mo.sy=z0.y;hdLado(mo,1.15);lista.push(mo)}}
    lista.push({eu:true,sy:j.y});lista.sort(function(a,b){return a.sy-b.sy});
    for(i=0;i<lista.length;i++){
      var m=lista[i];
      if(m.eu){
        hdLado(j,1.02);var fr=j.andando?1+Math.floor(j.anda/8)%8:0,bn=hd.boneco&&hd.boneco[j.dir][fr];
        if(bn)c.drawImage(bn,Math.round(j.x)-48,Math.round(j.y)-50);else{c.fillStyle='#c13cff';c.beginPath();c.arc(j.x,j.y,10,0,7);c.fill()}
        continue;
      }
      var M=HD_MON[m.t],q=Math.floor(m.f)%M[2];if(m.para>0)q=0;
      var IM=m.t<HD_MON1?I.monstros:I.monstros2,ln=m.t<HD_MON1?m.t:m.t-HD_MON1;
      if(m.chefe){// chefe: contorno vermelho brilhando em volta do corpo inteiro
        var cb=hdContorno(m.t,m.dir,q),zz=cb.width/HD_CT*HD_CHEFE;
        c.save();c.imageSmoothingEnabled=true;c.globalAlpha=.8+.2*Math.sin(j.t*5);c.drawImage(cb,m.sx+18-(48+HD_CTP)*HD_CHEFE,m.sy+10-(50+HD_CTP)*HD_CHEFE,zz,zz);c.restore()}
      if(m.mira>0){// vai arremessar: anel de aviso no chão
        c.save();c.globalAlpha=.9;c.strokeStyle='#ff7a1f';c.lineWidth=2.5;c.beginPath();c.ellipse(m.sx,m.sy+4,(m.r+4)*(.6+m.mira),(m.r+4)*(.6+m.mira)*.55,0,0,7);c.stroke();c.restore()}
      if(m.expo>0){c.save();c.globalAlpha=.35;c.fillStyle='#b48cff';c.beginPath();c.ellipse(m.sx,m.sy+4,m.r+4,(m.r+4)*.45,0,0,7);c.fill();c.restore()}
      if(m.pisca>0)c.globalAlpha=.75;
      if(m.esc!==1){c.save();c.translate(Math.round(m.sx)+18,Math.round(m.sy)+10);c.scale(m.esc,m.esc);c.drawImage(IM,(m.dir*8+q)*64,ln*64,64,64,-48,-50,64,64);c.restore()}
      else c.drawImage(IM,(m.dir*8+q)*64,ln*64,64,64,Math.round(m.sx)-48,Math.round(m.sy)-50,64,64);
      c.globalAlpha=1;
    }
    // mísseis giratórios: o desenho do ataque automático virado para onde roda, deixando um rastro no círculo
    var gi=HD_GIRO[j.voc];if(j.sp[gi]){var gv=HD_VOC[j.voc].auto,gz=30+j.sp[gi]*1.2+(j.evo[gi]?6:0),gc=HD_RASTRO[gv.el],ge=!!j.evo[gi];c.save();
      hdArmas(gi).forEach(function(w){
        var wa=w.a+hd.ang,wp=hdP(w.x,w.y+6),comp=Math.min(1.7,80/w.R,w.vao*.85)*(ge?1.15:1),N=26,k,f,ar;
        for(var ps=0;ps<2;ps++)for(k=N;k>0;k--){f=1-k/N;ar=wa-w.s*comp*k/N;c.fillStyle='rgba('+gc[ps]+','+((ps?.3:.2)*f).toFixed(3)+')';c.beginPath();c.arc(j.x+Math.cos(ar)*w.R,j.y-6+Math.sin(ar)*w.R,gz*(ps?.15:.3)*f+1,0,7);c.fill()}
        c.save();c.translate(wp.x,wp.y-6);c.rotate(wa+w.s*Math.PI/2);c.drawImage(I.efeitos,5*64+32,HD_MI[gv.mi]*64+32,32,32,-gz/2,-gz/2,gz,gz);c.restore()});
      c.restore()}
    // arremessos dos monstros: com um brilho vermelho atrás, para você ver e desviar
    for(i=0;i<j.arr.length;i++){var w=j.arr[i],wv=hdRot(w.vx,w.vy),wq=hdP(w.x,w.y),wl=Math.hypot(w.vx,w.vy),wr=15*w.esc,wg=c.createRadialGradient(wq.x,wq.y,0,wq.x,wq.y,wr);wg.addColorStop(0,'rgba(255,60,30,.85)');wg.addColorStop(.5,'rgba(255,30,20,.4)');wg.addColorStop(1,'rgba(255,0,0,0)');
      c.fillStyle=wg;c.beginPath();c.arc(wq.x,wq.y,wr,0,7);c.fill();c.drawImage(I.efeitos,hdD9(wv.x/wl,wv.y/wl)*64,HD_MI[w.mi]*64,64,64,wq.x-48*w.esc,wq.y-48*w.esc,64*w.esc,64*w.esc)}
    // tiros e efeitos (por cima de tudo, como no Tibia)
    for(i=0;i<j.tiros.length;i++){var t=j.tiros[i],l=Math.hypot(t.vx,t.vy),tv=hdRot(t.vx,t.vy);z0=hdP(t.x,t.y);c.drawImage(I.efeitos,hdD9(tv.x/l,tv.y/l)*64,HD_MI[t.mi]*64,64,64,Math.round(z0.x)-48,Math.round(z0.y)-48,64,64)}
    if(j.voos)for(i=0;i<j.voos.length;i++){var vo=j.voos[i],p=Math.min(1,vo.t/.15),v0=hdP(vo.x0,vo.y0),v1=hdP(vo.x1,vo.y1),vx=v1.x-v0.x,vy=v1.y-v0.y,vl=Math.hypot(vx,vy)||1;c.drawImage(I.efeitos,hdD9(vx/vl,vy/vl)*64,HD_MI[vo.mi]*64,64,64,Math.round(v0.x+vx*p)-48,Math.round(v0.y+vy*p)-48,64,64)}
    for(i=0;i<j.efs.length;i++){var e=j.efs[i];z0=hdP(e.x,e.y);if(fora(z0))continue;var E=HD_EF[e.ef],ph=Math.min(E[1]-1,Math.floor(e.t/(E[1]>18?.05:.1)));
      if(e.esc&&e.esc!==1){var z=64*e.esc;c.drawImage(I.efeitos,ph*64,E[0]*64,64,64,Math.round(z0.x-48*e.esc),Math.round(z0.y-48*e.esc),z,z)}else c.drawImage(I.efeitos,ph*64,E[0]*64,64,64,Math.round(z0.x)-48,Math.round(z0.y)-48,64,64)}
    // números de dano
    c.font='bold 11px Verdana,Tahoma,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';
    for(i=0;i<j.txts.length;i++){var x=j.txts[i],xp=hdP(x.x,x.y),yy=xp.y-x.h-x.t*28;c.globalAlpha=Math.min(1,(x.dur-x.t)*3);c.strokeText(x.txt,xp.x,yy);c.fillStyle=x.cor;c.fillText(x.txt,xp.x,yy)}
    c.globalAlpha=1;
    // mensagens no meio da tela
    var VW=hd.vw,VH=hd.vh;c.setTransform(S,0,0,S,0,0);
    if(j.utamo>0||j.utito>0){c.fillStyle=j.utamo>0?'rgba(60,140,255,.08)':'rgba(255,60,60,.08)';c.fillRect(0,0,VW,VH)}
    if(j.banner){c.globalAlpha=Math.min(1,(3.5-j.banner.t)*2);c.font='bold 15px Verdana,Tahoma,sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#000';c.strokeText(j.banner.txt,VW/2,74);c.fillStyle=j.banner.cor||'#ff9a1f';c.fillText(j.banner.txt,VW/2,74);c.globalAlpha=1}
    if(hd.toque&&Math.hypot(hd.toque.dx,hd.toque.dy)>8){var r=hdCv.getBoundingClientRect(),k=VW/r.width,px=(hd.toque.x-r.left)*k,py=(hd.toque.y-r.top)*k;c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;c.beginPath();c.arc(px,py,26,0,7);c.stroke();var dl=Math.min(26,Math.hypot(hd.toque.dx,hd.toque.dy)*k),an=Math.atan2(hd.toque.dy,hd.toque.dx);c.fillStyle='rgba(193,60,255,.6)';c.beginPath();c.arc(px+Math.cos(an)*dl,py+Math.sin(an)*dl,11,0,7);c.fill()}
  }
  window.addEventListener('resize',function(){if(location.hash==='#tibia-survivors')hdDesenhar()});
  if(window.ResizeObserver)new ResizeObserver(function(){if(location.hash==='#tibia-survivors'&&hd.estado!=='jogando')hdDesenhar()}).observe(hdCv);
  if(location.hash==='#tibia-survivors'){hdCarregar();hdCarregarPlacar(true)}
  // ?teste=1: ganchos só para testar a prévia (avançar o tempo, trocar o outfit)
  if(/[?&]teste=1/.test(location.search))window.bnhHordas={hd:hd,passo:function(n,dt){for(var i=0;i<n&&hd.estado==='jogando';i++)hdPasso(dt||1/30);hdDesenhar()},
    outfit:function(o){ofMeu=Object.assign({},ofMeu,o);ofGanhos[o.outfit]={tem:true,addons:3};hdMontarBoneco()},escolher:hdEscolher,nasce:hdNasce,lugar:hdLugar,desenha:hdDesenhar,top:hdTop,bloq:hdBloqP,campo:hdCampo,pausa:hdPausa,chao:hdChaoCalc};
  hdMenu();
