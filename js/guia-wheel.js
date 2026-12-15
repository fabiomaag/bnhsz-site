// Guias > Wheel of Destiny (página #guia-wheel): montador da Roda do Destino, igual à roda do jogo
// (atualização de inverno 2026: 8 Gem Vessel + 4 Revelation Mastery). As 5 vocações.
//
// Fontes: textos oficiais do planejador do tibia.com (valores das magias e revelações), Grimório de Tibia
// (magias por vocação, mitigação 0,075%/ponto desde jun/2026), base aberta opentibiabr/canary (ordem das
// fatias e vizinhas) e a auditoria da atualização de inverno (troca de convicções entre fatias).
//
// Roda: 4 domínios (verde em cima à esquerda, vermelho em cima à direita, roxo embaixo à direita,
// azul embaixo à esquerda), 9 fatias cada (50, 75x2, 100x3, 150x2, 200). Pontos = level - 50 (+ extras).
// Uma fatia só recebe pontos se for a do meio (50) ou se uma vizinha estiver cheia.
// Bônus de convicção (magias, skill, leech, Gem Vessel, Revelation Mastery) só valem com a fatia cheia.
// Revelação de cada domínio: 250 / 500 / 1000 pontos no domínio (Revelation Mastery cheia soma 125).
//
// CÓDIGO DO JOGO: letra da vocação (K P S D M) + "1" + dados comprimidos (deflate) em base64url:
// 36 bytes com os pontos de cada fatia (na ordem de FATIAS) + 24 bytes das gemas (255 = vazio).
// É o mesmo código do planejador do tibia.com, então dá para importar e exportar de lá.
//
// Página (15/12): barra de cima com as 5 vocações e o level; barra com Copiar link / Zerar;
// embaixo, à esquerda a caixa de pontos da fatia + resumo dos bônus, à direita a roda e as gemas.
(function(){
  var raiz=document.getElementById('gw-app');
  if(!raiz)return;

  function T(tpl,vals){return [0,1,2].map(function(i){return tpl.replace(/\{(\d)\}/g,function(_,n){return vals[+n][i]})})}
  var AVATAR=T('Magia nova: vira um avatar por 15 s, com {0} de redução de dano, e todos os seus ataques viram crítico com +{0} de dano crítico. Recarga {1} min.',[['5%','10%','15%'],['120','90','60']]);
  // Revelações: texto de cada estágio (I, II, III)
  var REVEL={
    'Gift of Life':T('Se um ataque (menos agony) for te matar e o dano que passa for menor que {0} da vida máxima, você se cura em {0} da vida, recupera {0} da mana e todas as recargas caem 60 s. Volta em {1} (o tempo só corre com o sinal de batalha).',[['20%','25%','30%'],['30 h','20 h','10 h']]),
    "Executioner's Throw":T('Magia nova: arremessa a arma no alvo e pula em mais {0} inimigos perto. +{1} de dano em quem tem menos de 30% de vida. Recarga {2} s.',[['2','3','4'],['100%','125%','150%'],['18','14','10']]),
    'Combat Mastery':T('Quanto menos vida você tem, menos dano recebe (1% a menos a cada {0} de vida que falta; dobra usando escudo). Quanto menos vida o alvo tem, mais dano você causa (1% a mais a cada {0} que falta; dobra com arma de duas mãos).',[['14%','12%','10%']]),
    'Avatar of Steel':AVATAR,'Avatar of Light':AVATAR,'Avatar of Storm':AVATAR,'Avatar of Nature':AVATAR,'Avatar of Balance':AVATAR,
    'Divine Grenade':T('Magia nova: planta uma marca no pé do alvo que explode depois de 3 s com dano holy. +16% de dano base a cada estágio. Recarga {0} s.',[['26','20','14']]),
    'Divine Empowerment':T('Magia nova: cria um campo de energia holy no seu pé por 5 s. Enquanto estiver nele, seu dano aumenta {0}. Recarga {1} s.',[['8%','10%','12%'],['32','28','24']]),
    'Beam Mastery':T('Os beams também acertam os sqm do lado do raio, com {0} do dano. Cada alvo acertado por beam tira 1 s da recarga das outras magias (até 3 s) e aumenta o dano dos beams em {1} (até {2}).',[['25%','40%','70%'],['10%','12%','14%'],['30%','36%','42%']]),
    'Lord of Destruction':T('+{0} de dano de fogo no Master of Flames, +{0} de chance de crítico no Master of Thunder e +{1} de dano crítico no Master of Decay.',[['2%','3%','4%'],['15%','25,5%','30%']]),
    'Twin Bursts':T('Magias novas Ice Burst e Terra Burst (área pequena em volta de você, mesma recarga). +{0} de dano em alvos com mais de 60% de vida. Recarga {1} s.',[['20%','40%','60%'],['22','18','14']]),
    'Blessing of the Grove':T('Suas magias de cura podem dar crítico. A cura aumenta {0} em alvos com menos de 60% de vida, e o dobro abaixo de 30%.',[['5%','7,5%','10%']]),
    'Spiritual Outburst':T('Magia nova que gasta a sua Harmony: ataque forte que pula em mais 7 inimigos. Com a Harmony cheia, repete depois de 1 s com {0} do dano. Recarga {1} s.',[['37,5%','50%','62,5%'],['24','20','16']]),
    'Ascetic':T('Aumenta o bônus base da Harmony em {0} e seus ataques normais causam dano extra igual a {1} do seu mantra.',[['1%','2%','3%'],['100%','200%','300%']])
  };
  // Magias melhoradas: [Aug I (1 fatia cheia), Aug II (as 2 fatias cheias)]
  var AUG={
    'Front Sweep':['+40% de dano base','Área maior'],
    'Shield Slam':['+15% de life leech na magia','-25% de dano do próximo ataque normal inimigo'],
    'Groundshaker':['-2 s de recarga','+12,5% de dano base'],
    'Intense Wound Cleansing':['+125% de cura base','-60 s de recarga'],
    'Fierce Berserk':['-30 de mana para usar','+10% de dano base'],
    'Ethereal Barrage':['+10% de life leech na magia','+10% de chance de crítico na magia'],
    'Strong Ethereal Spear':['-2 s de recarga','+380% de dano base'],
    'Divine Dazzle':['Pula em mais 2 alvos','Dura mais e -8 s de recarga'],
    'Divine Barrage':['+8% de dano base','+12% de dano base'],
    'Divine Caldera':['-20 de mana para usar','+10% de dano base'],
    'Focus Spells':["+5% de dano base no Hell's Core e no Rage of the Skies","-4 s de recarga neles e no grupo de foco"],
    'Special Spells':['-4 s de recarga no Lightning, Strong Energy Strike e Strong Flame Strike','+50% de dano base nessas magias'],
    'Death Echo':['-2 s de recarga','+12% de dano base'],
    'Energy Wave':['Área maior','+10% de dano base'],
    'Great Fire Wave':['+15% de dano crítico extra na magia','+5% de dano base'],
    'Forked Spells':['-2 s de recarga no Forked Thorns e no Forked Glacier','Pulam em mais 1 alvo'],
    'Mass Healing':['+4% de cura base','Área maior'],
    'Heal Friend':['+4% de cura base','+6% de cura base'],
    'Terra Wave':['+6,5% de dano base','+10% de life leech na magia'],
    'Strong Ice Wave':['+6% de dano base','Área maior'],
    'Chained Penance':['Pula em mais 1 alvo','+18% de dano base'],
    'Mass Spirit Mend':['+8% de cura base','-4 s de recarga'],
    'Mystic Repulse':['-4 s de recarga','+60% de dano base'],
    'Flurry of Blows':['Alcance +1','+15% de dano base'],
    'Thousand Fist Blows':['+40% de dano crítico extra na magia','-4 s de recarga']
  };
  // Bônus especiais das fatias de 200 (verde e roxa)
  var ESPECIAIS={
    'Battle Instinct':'Com 5 criaturas ao seu lado, ganha +6 de shielding e +1 de skill de ataque. Cada criatura a mais (até 8) dá mais +6 e +1.',
    'Battle Healing':'Magias de cura curam 10% a mais. O bônus dobra usando escudo.',
    'Positional Tactics':'+3 de distance quando nenhum monstro está a 1 sqm de você. Senão, +3 de magic level holy e +3 de magic level de cura.',
    'Ballistic Mastery':'+10% de dano crítico extra com besta. Com arco, ataques e magias ganham +4% de perfuração physical e holy.',
    'Runic Mastery':'Ao usar uma runa, 25% de chance de aumentar o magic level em 10% (20% se a runa for feita pela sua vocação).',
    'Focus Mastery':'Depois de uma magia de foco, a próxima magia de dano em até 12 s causa +35% de dano. Também tira 2 s da recarga principal.',
    'Healing Link':"Ao curar alguém com Nature's Embrace ou Heal Friend, você também se cura em 25% dessa cura.",
    'Guiding Presence':'Ganha uma aura que divide o seu mantra com o grupo e aumenta em 33% os bônus passivos de grupo.',
    'Sanctuary':'+10% de dano e cura em alvos colados em você. Gastar Harmony cria um campo por 5 s com +2% de dano e cura por Harmony gasta.'
  };
  var CURTO={'Front Sweep':'Sweep','Shield Slam':'S. Slam','Groundshaker':'Ground.','Intense Wound Cleansing':'Wound C.','Fierce Berserk':'Berserk',
    'Ethereal Barrage':'E. Barr.','Strong Ethereal Spear':'E. Spear','Divine Dazzle':'Dazzle','Divine Barrage':'D. Barr.','Divine Caldera':'Caldera',
    'Focus Spells':'Focus','Special Spells':'Special','Death Echo':'D. Echo','Energy Wave':'E. Wave','Great Fire Wave':'GFW',
    'Forked Spells':'Forked','Mass Healing':'Mass H.','Heal Friend':'H. Friend','Terra Wave':'T. Wave','Strong Ice Wave':'Ice Wave',
    'Chained Penance':'Chained','Mass Spirit Mend':'Sp. Mend','Mystic Repulse':'Repulse','Flurry of Blows':'Flurry','Thousand Fist Blows':'1000 Fist',
    'Battle Instinct':'Instinct','Battle Healing':'B. Heal','Positional Tactics':'Position.','Ballistic Mastery':'Ballistic','Runic Mastery':'Runic',
    'Focus Mastery':'Focus M.','Healing Link':'H. Link','Guiding Presence':'Guiding','Sanctuary':'Sanctuary'};

  var VOC={
    knight:{nome:'Knight',l:'K',img:'@embutir/img/wheel-knight.png',hp:3,mp:1,cap:5,skill:'Skill de ataque (espada, machado e clava)',sk:'Skill',
      sp:{A:'Front Sweep',B:'Shield Slam',C:'Groundshaker',D:'Intense Wound Cleansing',E:'Fierce Berserk'},inst:{G:'Battle Instinct',P:'Battle Healing'},
      rev:{g:'Gift of Life',r:"Executioner's Throw",p:'Avatar of Steel',b:'Combat Mastery'}},
    paladin:{nome:'Paladin',l:'P',img:'@embutir/img/wheel-paladin.png',hp:2,mp:3,cap:4,skill:'Distance',sk:'Dist.',
      sp:{A:'Ethereal Barrage',B:'Strong Ethereal Spear',C:'Divine Dazzle',D:'Divine Barrage',E:'Divine Caldera'},inst:{G:'Positional Tactics',P:'Ballistic Mastery'},
      rev:{g:'Gift of Life',r:'Divine Grenade',p:'Avatar of Light',b:'Divine Empowerment'}},
    sorcerer:{nome:'Sorcerer',l:'S',img:'@embutir/img/wheel-sorcerer.png',hp:1,mp:6,cap:2,skill:'Magic Level',sk:'ML',
      sp:{A:'Focus Spells',B:'Special Spells',C:'Death Echo',D:'Energy Wave',E:'Great Fire Wave'},inst:{G:'Runic Mastery',P:'Focus Mastery'},
      rev:{g:'Gift of Life',r:'Beam Mastery',p:'Avatar of Storm',b:'Lord of Destruction'}},
    druid:{nome:'Druid',l:'D',img:'@embutir/img/wheel-druid.png',hp:1,mp:6,cap:2,skill:'Magic Level',sk:'ML',
      sp:{A:'Forked Spells',B:'Mass Healing',C:'Heal Friend',D:'Terra Wave',E:'Strong Ice Wave'},inst:{G:'Healing Link',P:'Runic Mastery'},
      rev:{g:'Gift of Life',r:'Blessing of the Grove',p:'Avatar of Nature',b:'Twin Bursts'}},
    monk:{nome:'Monk',l:'M',img:'@embutir/img/wheel-monk.png',hp:2,mp:2,cap:5,skill:'Fist Fighting',sk:'Fist',
      sp:{A:'Chained Penance',B:'Mass Spirit Mend',C:'Mystic Repulse',D:'Flurry of Blows',E:'Thousand Fist Blows'},inst:{G:'Guiding Presence',P:'Sanctuary'},
      rev:{g:'Gift of Life',r:'Spiritual Outburst',p:'Avatar of Balance',b:'Ascetic'}}
  };
  var LETRAS={K:'knight',P:'paladin',S:'sorcerer',D:'druid',M:'monk'};
  var DOM={
    g:{nome:'Verde',cor:'#39d98a',ini:270,fim:360,dir:-1},
    r:{nome:'Vermelho',cor:'#ff5470',ini:0,fim:90,dir:1},
    p:{nome:'Roxo',cor:'#c13cff',ini:90,fim:180,dir:1},
    b:{nome:'Azul',cor:'#4aa8ff',ini:180,fim:270,dir:-1}
  };
  var ANEL=[50,75,100,150,200], POR_ANEL=[1,2,3,2,1];
  var RAIO=[[0,52],[52,104],[104,156],[156,208],[208,258]];
  var MITIG=0.075, LIFE=0.75, MANA=0.25;
  var DANO_REVEL=[0,4,9,20];
  var GEMAS=['Lesser','Regular','Greater','Lesser','Greater','Regular','Greater','Greater'];

  // Fatias na ordem do código do jogo: id, domínio, anel (0..4), posição no anel, dedicação, convicção.
  // ded: hp | mp | cap | mit | hpmp. conv: gv (Gem Vessel), rm (Revelation Mastery), sk (skill +1),
  // ll (life leech), ml (mana leech), A..E (magia do grupo, cada uma aparece em 2 fatias), G / P (bônus especial).
  var FATIAS=[
    ['G200','g',4,0,'hpmp','G'],['G150a','g',3,0,'mit','ml'],['G100a','g',2,0,'hp','ll'],
    ['R100a','r',2,0,'mp','sk'],['R150a','r',3,0,'hp','gv'],['R200','r',4,0,'hpmp','A'],
    ['G150b','g',3,1,'mit','gv'],['G100b','g',2,1,'hp','B'],['G75a','g',1,0,'mp','rm'],
    ['R75a','r',1,0,'cap','gv'],['R100b','r',2,1,'mp','C'],['R150b','r',3,1,'hp','ml'],
    ['G100c','g',2,2,'hp','D'],['G75b','g',1,1,'mp','sk'],['G50','g',0,0,'cap','gv'],
    ['R50','r',0,0,'mit','E'],['R75b','r',1,1,'cap','rm'],['R100c','r',2,2,'mp','ll'],
    ['B100a','b',2,0,'mit','ml'],['B75a','b',1,0,'hp','rm'],['B50','b',0,0,'mp','A'],
    ['P50','p',0,0,'hp','gv'],['P75a','p',1,0,'mit','sk'],['P100a','p',2,0,'cap','D'],
    ['B150a','b',3,0,'cap','ll'],['B100b','b',2,1,'mit','C'],['B75b','b',1,1,'hp','gv'],
    ['P75b','p',1,1,'mit','rm'],['P100b','p',2,1,'cap','B'],['P150a','p',3,0,'mp','gv'],
    ['B200','b',4,0,'hpmp','E'],['B150b','b',3,1,'cap','gv'],['B100c','b',2,2,'mit','sk'],
    ['P100c','p',2,2,'cap','ml'],['P150b','p',3,1,'mp','ll'],['P200','p',4,0,'hpmp','P']
  ];
  // Convicções conferidas fatia por fatia com prints do jogo das 5 vocações (15/12).
  // Vizinhas (do jeito do jogo)
  var VIZ={
    G200:['G150a','G150b'],G150a:['G100a','G100b','G150b'],G150b:['G100b','G100c','G150a'],
    G100a:['R100a','G75a','G100b'],G100b:['G100a','G75a','G75b','G100c'],G100c:['G100b','G75b','B100a','G150b'],
    G75a:['G50','R75a','G75b','G100b','G100a'],G75b:['G50','B75a','G100b','G100c','G75a'],
    R200:['R150a','R150b'],R150a:['R100a','R100b','R150b'],R150b:['R100b','R100c','R150a'],
    R100a:['R75a','G100a','R100b','R150a'],R100b:['R75a','R75b','R100c','R100a'],R100c:['R75b','P100a','R100b','R150b'],
    R75a:['R50','G75a','R100a','R100b','R75b'],R75b:['R50','P75a','R100c','R100b','R75a'],
    P200:['P150a','P150b'],P150a:['P100b','P100a','P150b'],P150b:['P100b','P100c','P150a'],
    P100a:['P75a','R100c','P100b','P150a'],P100b:['P75a','P75b','P100c','P100a'],P100c:['P75b','B100c','P100b','P150b'],
    P75a:['P50','R75b','P75b','P100b','P100a'],P75b:['P50','B75b','P75a','P100b','P100c'],
    B200:['B150a','B150b'],B150a:['B100b','B100a','B150b'],B150b:['B100b','B100c','B150a'],
    B100a:['B75a','G100c','B100b','B150a'],B100b:['B75a','B75b','B100c','B100a'],B100c:['B75b','P100c','B100b','B150b'],
    B75a:['B50','G75b','B75b','B100b','B100a'],B75b:['B50','P75b','B75a','B100b','B100c']
  };
  var F={};FATIAS.forEach(function(a){F[a[0]]={id:a[0],dom:a[1],anel:a[2],pos:a[3],ded:a[4],conv:a[5],max:ANEL[a[2]]}});
  Object.keys(VIZ).forEach(function(k){VIZ[k].forEach(function(v){VIZ[v]=VIZ[v]||[];if(VIZ[v].indexOf(k)<0)VIZ[v].push(k)})});

  var st={voc:'knight',level:550,extra:0,pts:{},gemas:null,sel:null,msg:''};
  function zerar(){FATIAS.forEach(function(a){st.pts[a[0]]=0});st.gemas=null}
  zerar();
  try{var salvo=JSON.parse(localStorage.getItem('bnh-wheel')||'null');if(salvo&&VOC[salvo.voc]){st.voc=salvo.voc;st.level=salvo.level|0||550;st.extra=salvo.extra||0;st.gemas=salvo.gemas||null;Object.keys(salvo.pts||{}).forEach(function(k){if(k in F)st.pts[k]=Math.min(F[k].max,salvo.pts[k]|0)});if(!valida(st.pts))zerar()}}catch(e){}

  function total(){var s=0;for(var k in st.pts)s+=st.pts[k];return s}
  function disponivel(){return Math.max(0,st.level-50)+(st.extra|0)}
  function cheia(id,p){p=p||st.pts;return p[id]===F[id].max}
  function conectadas(p){
    var ok={},fila=[];
    FATIAS.forEach(function(a){if(a[2]===0&&cheia(a[0],p)){ok[a[0]]=1;fila.push(a[0])}});
    while(fila.length){var x=fila.shift();(VIZ[x]||[]).forEach(function(v){if(!ok[v]&&cheia(v,p)){ok[v]=1;fila.push(v)}})}
    return ok;
  }
  function valida(p){
    var ok=conectadas(p);
    return FATIAS.every(function(a){var id=a[0];if(!p[id]||a[2]===0)return true;return (VIZ[id]||[]).some(function(v){return ok[v]})});
  }
  function podeAdicionar(id){
    if(st.pts[id]>=F[id].max)return false;
    if(F[id].anel===0)return true;
    var ok=conectadas(st.pts);return (VIZ[id]||[]).some(function(v){return ok[v]});
  }
  function mudar(id,valor){
    var f=F[id],atual=st.pts[id];valor=Math.max(0,Math.min(f.max,valor));
    if(valor>atual){
      if(!podeAdicionar(id)){aviso('Encha primeiro uma fatia vizinha (as fatias começam pelo meio da roda).');return}
      var sobra=disponivel()-total();
      if(sobra<=0){aviso('Acabaram os pontos. Aumente o level ou tire pontos de outra fatia.');return}
      valor=Math.min(valor,atual+sobra);
    }
    var novo=Object.assign({},st.pts);novo[id]=valor;
    if(valor<atual&&!valida(novo)){aviso('Essa fatia segura outras fatias mais pra fora. Tire os pontos delas primeiro.');return}
    st.pts=novo;st.msg='';salvar();desenhar();
  }
  function aviso(t){st.msg=t;desenharDetalhe()}
  function salvar(){try{localStorage.setItem('bnh-wheel',JSON.stringify({voc:st.voc,level:st.level,extra:st.extra,pts:st.pts,gemas:st.gemas}))}catch(e){}}

  // ---------- código do jogo (mesmo do planejador do tibia.com) ----------
  var TEM_ZIP=typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
  function b64url(bytes){var s='';for(var i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  function deB64url(t){t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';var s=atob(t),b=new Uint8Array(s.length);for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b}
  function passar(bytes,stream){return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function(b){return new Uint8Array(b)})}
  function gerarCodigo(){
    var b=new Uint8Array(60);b.fill(255);
    FATIAS.forEach(function(a,i){b[i]=st.pts[a[0]]});
    if(st.gemas&&st.gemas.length===24)for(var i=0;i<24;i++)b[36+i]=st.gemas[i];
    return passar(b,new CompressionStream('deflate-raw')).then(function(z){return VOC[st.voc].l+'1'+b64url(z)});
  }
  function lerCodigo(txt){
    var m=/(?:code=|roda=)?([KPSDM])([01])([A-Za-z0-9_-]{6,})/.exec(String(txt||'').trim());
    if(!m||!TEM_ZIP)return Promise.resolve(false);
    var z;try{z=deB64url(m[3])}catch(e){return Promise.resolve(false)}
    return passar(z,new DecompressionStream('deflate-raw')).then(function(b){
      if(b.length<36)return false;
      var pts={};FATIAS.forEach(function(a,i){pts[a[0]]=Math.min(F[a[0]].max,b[i])});
      if(m[2]==='0'){
        // código antigo (antes do inverno): mesmas fatias, gemas em outro formato (não aproveitadas)
        b=b.slice(0,36);
      }
      if(!valida(pts))return false;
      st.voc=LETRAS[m[1]];st.pts=pts;st.gemas=b.length>=60?Array.prototype.slice.call(b,36,60):null;
      if(st.gemas&&st.gemas.every(function(x){return x===255}))st.gemas=null;
      var t=total();if(t>disponivel())st.level=Math.min(3000,t+50-(st.extra|0));
      st.sel=null;st.msg='';
      return true;
    }).catch(function(){return false});
  }
  function lerLink(){
    var q=/[?&]roda=([^&#]+)/.exec(location.search);if(!q)return;
    var lv=/[?&]lv=(\d+)/.exec(location.search);
    lerCodigo(decodeURIComponent(q[1])).then(function(ok){
      if(!ok)return;
      if(lv)st.level=Math.max(st.level,Math.min(3000,Math.max(51,+lv[1])));
      salvar();desenhar();if(location.hash!=='#guia-wheel')location.hash='#guia-wheel';
    });
  }
  // ---------- contas ----------
  function convDe(f){return f.conv}
  function calcular(){
    var v=VOC[st.voc],r={hp:0,mp:0,cap:0,mit:0,ll:0,ml:0,sk:0,gv:0,mag:{},esp:[],dom:{g:0,r:0,p:0,b:0},rm:{}};
    FATIAS.forEach(function(a){
      var id=a[0],f=F[id],p=st.pts[id];if(!p)return;
      r.dom[f.dom]+=p;
      if(f.ded==='hp')r.hp+=v.hp*p;else if(f.ded==='mp')r.mp+=v.mp*p;else if(f.ded==='cap')r.cap+=v.cap*p;else if(f.ded==='mit')r.mit+=MITIG*p;
      else if(f.ded==='hpmp'){r.hp+=v.hp*p;r.mp+=v.mp*p}
      if(p<f.max)return;
      var c=convDe(f);
      if(c==='gv')r.gv++;else if(c==='rm')r.rm[f.dom]=1;else if(c==='sk')r.sk++;else if(c==='ll')r.ll+=LIFE;else if(c==='ml')r.ml+=MANA;
      else if(v.sp[c])r.mag[c]=(r.mag[c]||0)+1;else if(v.inst[c])r.esp.push(c);
    });
    r.est={};r.prog={};var dano=0;
    Object.keys(DOM).forEach(function(d){var t=r.dom[d]+(r.rm[d]?125:0);r.prog[d]=t;var e=t>=1000?3:t>=500?2:t>=250?1:0;r.est[d]=e;dano+=DANO_REVEL[e]});
    r.danoRev=dano;r.dano=dano+r.gv;
    return r;
  }
  function convNome(f){
    var c=convDe(f),v=VOC[st.voc];
    if(c==='gv')return {curto:'Gem V.',longo:'Gem Vessel: +1 de dano e cura e abre 1 espaço de gema.'};
    if(c==='rm')return {curto:'Rev. M.',longo:'Revelation Mastery: +125 pontos para a revelação '+v.rev[f.dom]+' (domínio '+DOM[f.dom].nome+'). Não são pontos livres.'};
    if(c==='sk')return {curto:'+1 '+v.sk,longo:'+1 de '+v.skill+'.'};
    if(c==='ll')return {curto:'Life L.',longo:'+0,75% de life leech.'};
    if(c==='ml')return {curto:'Mana L.',longo:'+0,25% de mana leech.'};
    if(v.sp[c]){var n=v.sp[c],a=AUG[n];return {curto:CURTO[n]||n,longo:'Augmented '+n+' (essa magia está em 2 fatias). 1ª fatia cheia (Aug I): '+a[0]+'. 2ª fatia cheia (Aug II): '+a[1]+'.'}}
    var e=v.inst[c];return {curto:CURTO[e]||e,longo:e+': '+ESPECIAIS[e]};
  }
  var ICO={hp:'#ff5470',mp:'#4aa8ff',cap:'#e7b35a',mit:'#b9a8c4',hpmp:'#e7a6ff'};
  var LETRA={hp:'HP',mp:'MP',cap:'CAP',mit:'MIT',hpmp:'+'};

  // ---------- desenho ----------
  function pt(r,a){a=a*Math.PI/180;return [(r*Math.sin(a)).toFixed(2),(-r*Math.cos(a)).toFixed(2)]}
  function setor(r0,r1,a0,a1){
    var g=(a1-a0)>180?1:0,p1=pt(r1,a0),p2=pt(r1,a1),p3=pt(r0,a1),p4=pt(r0,a0);
    if(!r0)return 'M'+p1+'A'+r1+','+r1+' 0 '+g+',1 '+p2+'L0,0Z';
    return 'M'+p1+'A'+r1+','+r1+' 0 '+g+',1 '+p2+'L'+p3+'A'+r0+','+r0+' 0 '+g+',0 '+p4+'Z';
  }
  // como no jogo: os anéis de 150 e 200 não chegam na divisa dos domínios (ali ficam as barras)
  function angulos(f){
    var d=DOM[f.dom],ini=d.ini,fim=d.fim;if(f.anel>=3){ini+=15;fim-=15}
    var w=(fim-ini)/POR_ANEL[f.anel];
    var a0=d.dir>0?ini+f.pos*w:fim-(f.pos+1)*w;return [a0,a0+w];
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  // Desenho igual à roda do jogo: usa as imagens oficiais do planejador do tibia.com (pasta mapa/wheel/):
  // fundo de pedra, frente com linhas e blocos dourados de cada vocação, enfeites dos cantos (0 a 3 = estágio
  // da revelação), ícones das fatias (folha icones-medios, 30 px), ícone da dedicação (icones-pequenos, 16 px)
  // e das revelações (icones-revelacoes, 34 px). Mesma montagem do planejador oficial (roda de 522 px).
  var W='mapa/wheel/';
  var MED={'Mana Leech':5,'Life Leech':6,'Battle Instinct':8,'Battle Healing':9,'Fierce Berserk':10,'Intense Wound Cleansing':11,'Front Sweep':12,'Groundshaker':13,'Shield Slam':14,
    'Ballistic Mastery':16,'Positional Tactics':17,'Divine Caldera':18,'Divine Barrage':19,'Divine Dazzle':20,'Strong Ethereal Spear':21,'Ethereal Barrage':22,
    'Focus Mastery':23,'Great Fire Wave':24,'Energy Wave':25,'Special Spells':26,'Focus Spells':27,'Healing Link':28,'Forked Spells':29,'Terra Wave':30,'Strong Ice Wave':31,
    'Mass Healing':32,'Heal Friend':33,'Runic Mastery':35,'Death Echo':36,'Sanctuary':38,'Guiding Presence':39,'Thousand Fist Blows':41,'Mass Spirit Mend':42,'Mystic Repulse':43,
    'Chained Penance':44,'Flurry of Blows':45};
  var SKILL_ICO={knight:7,paladin:15,sorcerer:34,druid:34,monk:40};
  var GRANDE={'Gift of Life':0,"Executioner's Throw":1,'Combat Mastery':2,'Avatar of Steel':3,'Divine Grenade':4,'Divine Empowerment':5,'Avatar of Light':6,'Beam Mastery':7,
    'Lord of Destruction':8,'Avatar of Storm':9,'Twin Bursts':10,'Blessing of the Grove':11,'Avatar of Nature':12,'Spiritual Outburst':13,'Ascetic':14,'Avatar of Balance':15};
  var PEQ={hp:0,mp:1,hpmp:2,cap:3,mit:4};
  var CX=261;
  function icoMedio(f,v){
    var c=f.conv;
    if(c==='gv')return 37;if(c==='rm')return 46+GRANDE[v.rev[f.dom]];if(c==='sk')return SKILL_ICO[st.voc];
    if(c==='ll')return 6;if(c==='ml')return 5;
    return MED[v.sp[c]||v.inst[c]];
  }
  function sprite(arq,larg,alt,ix,x,y,tam){
    return '<svg x="'+x+'" y="'+y+'" width="'+tam+'" height="'+tam+'" viewBox="'+(ix*tam)+' 0 '+tam+' '+tam+'" class="gw-ico"><image href="'+W+arq+'" width="'+larg+'" height="'+alt+'"/></svg>';
  }
  function ptc(r,a){var p=pt(r,a);return [(+p[0]+CX),(+p[1]+CX)]}
  function desenharRoda(r){
    var ok=conectadas(st.pts),v=VOC[st.voc],h='';
    h+='<rect width="522" height="522" fill="#1c1a17"/>';
    h+='<image href="'+W+'fundo.png" width="522" height="522"/>';
    h+='<g transform="translate('+CX+','+CX+')">';
    FATIAS.forEach(function(a){
      var f=F[a[0]],p=st.pts[f.id];if(!p)return;
      var an=angulos(f),R=RAIO[f.anel],r1=R[0]+(R[1]-R[0])*(p/f.max);
      h+='<path class="gw-enche'+(p===f.max?' cheia':'')+'" d="'+setor(R[0],r1,an[0],an[1])+'" fill="'+DOM[f.dom].cor+'"/>';
    });
    h+='</g>';
    h+='<image href="'+W+'frente-'+st.voc+'.png" width="522" height="522" pointer-events="none"/>';
    // cantos (revelações): cor do domínio atrás do ícone, ícone e o enfeite do estágio
    var CANTO={g:'',r:'translate(522,0) scale(-1,1)',p:'translate(522,522) scale(-1,-1)',b:'translate(0,522) scale(1,-1)'};
    var POS={g:[40,40],r:[482,40],p:[482,482],b:[40,482]};
    Object.keys(CANTO).forEach(function(d){
      var e=r.est[d],nome=v.rev[d],sel=st.sel==='rev-'+d,c=POS[d],fr=Math.min(1,r.prog[d]/1000);
      h+='<g class="gw-rev'+(e?' on':'')+(sel?' sel':'')+'" data-rev="'+d+'" tabindex="0" role="button" aria-label="Revelação '+esc(nome)+(e?', estágio '+e:', bloqueada')+'">';
      h+='<title>'+esc(nome)+(e?' (estágio '+['','I','II','III'][e]+')':' (bloqueada)')+' · '+r.prog[d]+'/1000</title>';
      h+='<image href="'+W+'canto-'+e+'.png" width="178" height="178" transform="'+CANTO[d]+'" pointer-events="none"/>';
      h+='<circle cx="'+c[0]+'" cy="'+c[1]+'" r="19" fill="#111" stroke="'+DOM[d].cor+'" stroke-width="4" stroke-opacity="'+(e?1:.6)+'"/>';
      h+='<circle class="gw-rev-prog" cx="'+c[0]+'" cy="'+c[1]+'" r="19" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="'+(119.4*fr).toFixed(1)+' 999" transform="rotate(-90 '+c[0]+' '+c[1]+')"/>';
      h+=sprite('icones-revelacoes.png',544,34,GRANDE[nome],c[0]-17,c[1]-17,34).replace('class="gw-ico"','class="gw-ico'+(e?'':' gw-apagado')+'"');
      h+='</g>';
    });
    // fatias: área clicável + ícone da convicção + ícone da dedicação
    h+='<g transform="translate('+CX+','+CX+')">';
    FATIAS.forEach(function(a){
      var f=F[a[0]],an=angulos(f),R=RAIO[f.anel],p=st.pts[f.id];
      var livre=p<f.max&&(f.anel===0||(VIZ[f.id]||[]).some(function(x){return ok[x]}));
      var cls='gw-f'+(st.sel===f.id?' sel':'')+(p===f.max?' cheia':'')+(livre?' livre':'');
      h+='<g class="'+cls+'" data-id="'+f.id+'" tabindex="0" role="button" aria-label="Fatia de '+f.max+' pontos, domínio '+DOM[f.dom].nome+', '+p+' de '+f.max+'">';
      h+='<title>'+esc(convNome(f).longo)+' ('+p+'/'+f.max+')</title>';
      h+='<path class="gw-base" d="'+setor(R[0],R[1],an[0],an[1])+'"/>';
      var meio=(an[0]+an[1])/2,c=pt(f.anel?R[0]+(R[1]-R[0])*.62:34,meio),x=Math.round(+c[0]),y=Math.round(+c[1]);
      h+=sprite('icones-medios.png',1860,30,icoMedio(f,v),x-15,y-15,30);
      h+=sprite('icones-pequenos.png',80,16,PEQ[f.ded],x-18,y+2,16);
      h+='</g>';
    });
    h+='</g>';
    var vs='<div class="gw-vessels" aria-label="Espaços de gema">';
    GEMAS.forEach(function(g,i){var n=g==='Lesser'?0:g==='Regular'?1:2,on=i<r.gv,t=g+(on?' (aberto)':' (fechado)');
      vs+='<span class="gw-vessel'+(on?' on':'')+'" title="'+t+'" aria-label="'+t+'"><i style="background-position:-'+((on?3:15)+n)*34+'px 0,0 0"></i><b>'+new Array(n+2).join('<u></u>')+'</b></span>'});
    vs+='</div>';
    return vs+'<svg class="gw-svg" viewBox="0 0 522 522" role="group" aria-label="Roda do Destino">'+h+'</svg>';
  }

  function linha(n,val){return '<li><span>'+n+'</span><b>'+val+'</b></li>'}
  function fmt(n,c){return (n>0?'+':'')+n.toLocaleString('pt-BR',{minimumFractionDigits:c||0,maximumFractionDigits:c||0})}
  function desenharResumo(r){
    var v=VOC[st.voc];
    var h='<h3>Resumo dos bônus</h3><h4>Dedicação</h4><ul>'+linha('Vida',fmt(r.hp))+linha('Mana',fmt(r.mp))+linha('Capacidade',fmt(r.cap))+linha('Mitigação',fmt(r.mit,2)+'%')+'</ul>';
    h+='<h4>Convicção</h4><ul>';
    if(r.sk)h+=linha(v.skill,'+'+r.sk);
    if(r.ll)h+=linha('Life Leech',fmt(r.ll,2)+'%');if(r.ml)h+=linha('Mana Leech',fmt(r.ml,2)+'%');
    'ABCDE'.split('').forEach(function(k){if(r.mag[k])h+=linha('Aug. '+v.sp[k],r.mag[k]>=2?'II':'I')});
    r.esp.forEach(function(k){h+=linha(v.inst[k],'Ativo')});
    Object.keys(r.rm).forEach(function(d){h+=linha('Revelation Mastery ('+v.rev[d]+')','+125')});
    h+=linha('Gem Vessel',r.gv+'/8');
    if(!r.sk&&!r.ll&&!r.ml&&!r.esp.length&&!Object.keys(r.mag).length&&!Object.keys(r.rm).length&&!r.gv)h+='<li><span><i>Encha uma fatia para ganhar a convicção dela.</i></span></li>';
    h+='</ul><h4>Revelação</h4><ul>'+linha('Dano e cura',fmt(r.dano));
    if(r.dano)h+='<li class="gw-sub"><span>'+r.danoRev+' das revelações + '+r.gv+' dos Gem Vessel</span></li>';
    ['g','r','p','b'].forEach(function(d){h+=linha(v.rev[d],r.est[d]?'Estágio '+['','I','II','III'][r.est[d]]:'<i>Bloqueada</i>')});
    h+='</ul>';
    return h;
  }
  function desenharGemas(r){
    var h='<div class="gw-gem-cab"><h3>Espaços de gema</h3><span>'+r.gv+'/8 abertos</span></div><div class="gw-gemas">';
    GEMAS.forEach(function(g,i){var on=i<r.gv,tem=st.gemas&&st.gemas[i*3]!==255;h+='<div class="gw-gema'+(on?' on':'')+'"><i class="gw-gem-ico gw-gem-'+g.toLowerCase()+'"></i><b>'+g+'</b><small>'+(on?(tem?'Com gema':'Aberto'):'Fechado')+'</small></div>'});
    h+='</div><p class="gw-nota">Cada fatia <b>Gem Vessel</b> cheia abre um espaço (na ordem acima) e dá +1 de dano e cura. <b>Lesser</b> = 1 bônus básico, <b>Regular</b> = 2 básicos, <b>Greater</b> = 2 básicos + 1 supremo. As gemas dão no máximo 30% de resistência em cada elemento.</p>';
    if(st.gemas)h+='<p class="gw-nota">Este código veio com gemas do planejador do tibia.com. Elas continuam no link e no código, mas aqui só mostramos os espaços.</p>';
    return h;
  }
  function desenharDetalhe(){
    var box=document.getElementById('gw-det');if(!box)return;var h='',v=VOC[st.voc];
    if(st.sel&&st.sel.indexOf('rev-')===0){
      var d=st.sel.slice(4),nome=v.rev[d],r=calcular(),e=r.est[d];
      h='<span class="gw-tag" style="--c:'+DOM[d].cor+'">Revelação · domínio '+DOM[d].nome+'</span><h3>'+esc(nome)+'</h3>';
      h+='<p class="gw-prog">'+r.prog[d]+' pontos no domínio'+(r.rm[d]?' (com +125 do Revelation Mastery)':'')+'. Os estágios abrem com 250, 500 e 1000.</p><ol class="gw-est">';
      REVEL[nome].forEach(function(t,i){h+='<li class="'+(e>i?'on':'')+'"><b>Estágio '+['I','II','III'][i]+' · +'+DANO_REVEL[i+1]+' de dano e cura</b>'+esc(t)+'</li>'});
      h+='</ol>';
    }else if(st.sel){
      h=detalheFatia(F[st.sel],v);
    }else{
      h='<h3>Como usar</h3><ul class="gw-como"><li><b>Botão esquerdo</b> numa fatia: seleciona e mostra aqui tudo o que ela dá.</li><li><b>Botão direito</b> numa fatia: enche a fatia. Se ela já estiver cheia, tira todos os pontos dela.</li><li>No celular, toque na fatia e use os botões que aparecem aqui.</li></ul><p>Comece pelas fatias do meio: uma fatia só abre quando uma vizinha está cheia. Os <b>círculos dos cantos</b> são as revelações de cada domínio.</p>';
    }
    if(st.msg)h+='<p class="gw-aviso">'+esc(st.msg)+'</p>';
    box.innerHTML=h;
  }

  // ---------- detalhes da fatia (caixa da esquerda) ----------
  var NOME_DED={hp:'Vida',mp:'Mana',hpmp:'Vida e mana',cap:'Capacidade',mit:'Mitigação'};
  function icoDed(f){ // bolinha inteira vazia, só a bolinha pequena da dedicação desenhada
    return '<svg class="gw-dico" viewBox="-5 -1 37 37" aria-hidden="true"><circle cx="15" cy="15" r="13.6" fill="#16120e" stroke="#9c7b35" stroke-width="2.6"/>'+sprite('icones-pequenos.png',80,16,PEQ[f.ded],-3,17,16)+'</svg>';
  }
  function icoConv(f,v){ // desenho da convicção, bolinha pequena da dedicação apagada
    return '<svg class="gw-dico" viewBox="-5 -1 37 37" aria-hidden="true">'+sprite('icones-medios.png',1860,30,icoMedio(f,v),0,0,30)+'<circle cx="5" cy="25" r="7.2" fill="#16120e" stroke="#5c4c2a" stroke-width="1.4"/></svg>';
  }
  function n(x){return x.toLocaleString('pt-BR')}
  function textoDed(f,v,p){
    var cheio=f.max,ag='';
    if(f.ded==='hp')return ['Cada ponto colocado aqui dá <b>+'+v.hp+' de vida máxima</b> ('+v.nome+').','Agora: <b>+'+n(v.hp*p)+' de vida</b>. Com a fatia cheia ('+cheio+' pontos): +'+n(v.hp*cheio)+'.'];
    if(f.ded==='mp')return ['Cada ponto colocado aqui dá <b>+'+v.mp+' de mana máxima</b> ('+v.nome+').','Agora: <b>+'+n(v.mp*p)+' de mana</b>. Com a fatia cheia ('+cheio+' pontos): +'+n(v.mp*cheio)+'.'];
    if(f.ded==='hpmp')return ['Cada ponto colocado aqui dá <b>+'+v.hp+' de vida e +'+v.mp+' de mana</b> ('+v.nome+'). Só as fatias de 200 dão as duas coisas.','Agora: <b>+'+n(v.hp*p)+' de vida e +'+n(v.mp*p)+' de mana</b>. Cheia: +'+n(v.hp*cheio)+' de vida e +'+n(v.mp*cheio)+' de mana.'];
    if(f.ded==='cap')return ['Cada ponto colocado aqui dá <b>+'+v.cap+' de capacidade</b> (o peso, em oz, que o personagem consegue carregar: mais loot e suprimentos na hunt).','Agora: <b>+'+n(v.cap*p)+' oz</b>. Cheia: +'+n(v.cap*cheio)+' oz.'];
    return ['Cada ponto colocado aqui dá <b>+0,075% de mitigação</b>. Mitigação é uma porcentagem que sai de todo dano que você recebe, então quanto mais, menos dano toma.','Agora: <b>'+(MITIG*p).toFixed(2).replace('.',',')+'%</b>. Cheia: '+(MITIG*cheio).toFixed(2).replace('.',',')+'%.'];
  }
  function textoConv(f,v){
    var c=f.conv,r=calcular();
    if(c==='gv')return {nome:'Gem Vessel',txt:['Abre <b>1 espaço de gema</b> (são 8 no total, que abrem na ordem mostrada em "Espaços de gema") e dá <b>+1 de dano e cura</b>.','Nos espaços de gema você encaixa gemas que dão bônus extras (resistências, dano em magias e mais). Agora você tem '+r.gv+' de 8 abertos.']};
    if(c==='rm'){var rv=v.rev[f.dom];return {nome:'Revelation Mastery ('+rv+')',txt:['Soma <b>+125 pontos</b> na contagem da revelação <b>'+rv+'</b>, do domínio '+DOM[f.dom].nome.toLowerCase()+' (círculo do canto). Não são pontos livres: eles só ajudam a abrir a revelação mais cedo.','A revelação abre com 250 pontos no domínio (estágio I), melhora com 500 (II) e com 1000 (III). Agora: '+r.prog[f.dom]+' pontos.']}}
    if(c==='sk')return {nome:'+1 de '+v.skill,txt:['Aumenta em <b>1 nível</b> a sua '+v.skill+', como se você tivesse treinado mais.','Cada fatia com esse ícone dá +1. Agora: +'+r.sk+'.']};
    if(c==='ll')return {nome:'Life Leech',txt:['Dá <b>+0,75% de life leech</b>: uma parte do dano que você causa volta como <b>vida</b> para você.','Ajuda a se manter de pé na hunt gastando menos poção. Agora: '+String(r.ll).replace('.',',')+'%.']};
    if(c==='ml')return {nome:'Mana Leech',txt:['Dá <b>+0,25% de mana leech</b>: uma parte do dano que você causa volta como <b>mana</b> para você.','Ajuda a gastar menos poção de mana. Agora: '+String(r.ml).replace('.',',')+'%.']};
    if(v.sp[c]){
      var nm=v.sp[c],a=AUG[nm],outra=FATIAS.filter(function(x){return x[5]===c&&x[0]!==f.id})[0],of=outra&&F[outra[0]],nv=r.mag[c]||0;
      return {nome:'Augmented '+nm,txt:['Melhora a magia <b>'+nm+'</b>. Essa melhoria aparece em <b>2 fatias</b> da roda'+(of?' (a outra é a fatia de '+of.max+' do domínio '+DOM[of.dom].nome.toLowerCase()+')':'')+'.',
        '<b>1 fatia cheia (Aug I):</b> '+a[0]+'.','<b>As 2 fatias cheias (Aug II):</b> '+a[0]+' e '+a[1].charAt(0).toLowerCase()+a[1].slice(1)+'.','Agora: '+(nv>=2?'Aug II ativa':nv?'Aug I ativa':'nenhuma ativa')+'.']};
    }
    var e=v.inst[c];return {nome:e,txt:['Bônus especial da fatia de 200 (a ponta da roda).',ESPECIAIS[e]]};
  }
  function detalheFatia(f,v){
    var p=st.pts[f.id],ok=conectadas(st.pts),aberta=f.anel===0||p>0||(VIZ[f.id]||[]).some(function(x){return ok[x]});
    var h='<span class="gw-tag" style="--c:'+DOM[f.dom].cor+'">Fatia de '+f.max+' · domínio '+DOM[f.dom].nome+'</span>';
    h+='<div class="gw-pts"><b>'+p+'</b> / '+f.max+' pontos'+(p===f.max?' <em class="gw-ok">cheia</em>':'')+'</div>';
    h+='<div class="gw-btns"><button data-d="-'+f.max+'">Zerar</button><button data-d="-10">-10</button><button data-d="-1">-1</button><button data-d="1">+1</button><button data-d="10">+10</button><button class="gw-b-max" data-d="'+f.max+'">Encher</button></div>';
    h+='<p class="gw-dica">Dica: <b>botão direito</b> na fatia enche ou esvazia de uma vez.</p>';
    if(!aberta){var viz=(VIZ[f.id]||[]).filter(function(x){return F[x].anel<=f.anel}).map(function(x){return 'fatia de '+F[x].max+' ('+DOM[F[x].dom].nome.toLowerCase()+')'});h+='<p class="gw-trava">Fatia bloqueada: para colocar pontos aqui, encha antes uma fatia vizinha: '+viz.join(', ')+'.</p>'}
    var d=textoDed(f,v,p);
    h+='<div class="gw-perk"><div class="gw-perk-cab">'+icoDed(f)+'<div><small>Dedicação · vale a cada ponto</small><b>'+NOME_DED[f.ded]+'</b></div></div><p>'+d.join('</p><p>')+'</p></div>';
    var c=textoConv(f,v),ativa=p===f.max;
    h+='<div class="gw-perk'+(ativa?' on':'')+'"><div class="gw-perk-cab">'+icoConv(f,v)+'<div><small>Convicção · '+(ativa?'<span class="gw-ok">ativa</span>':'precisa da fatia cheia')+'</small><b>'+esc(c.nome)+'</b></div></div><p>'+c.txt.join('</p><p>')+'</p></div>';
    return h;
  }

  function marcar(){raiz.querySelectorAll('.gw-f.sel,.gw-rev.sel').forEach(function(x){x.classList.remove('sel')});var q=st.sel&&st.sel.indexOf('rev-')===0?'.gw-rev[data-rev="'+st.sel.slice(4)+'"]':'.gw-f[data-id="'+st.sel+'"]';var el=st.sel&&raiz.querySelector(q);if(el)el.classList.add('sel')}
  function desenhar(){
    var r=calcular(),usados=total(),disp=disponivel();
    document.getElementById('gw-vocs').querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.voc===st.voc))});
    document.getElementById('gw-level').value=st.level;document.getElementById('gw-level-n').value=st.level;document.getElementById('gw-extra').value=st.extra;
    document.getElementById('gw-pontos').innerHTML='<div><b>'+st.level+'</b><small>Level</small></div><div><b>'+usados+'</b><small>de '+disp+' pontos</small></div>';
    var barra=document.getElementById('gw-barra');barra.style.setProperty('--p',Math.min(100,disp?usados/disp*100:0)+'%');barra.classList.toggle('passou',usados>disp);
    document.getElementById('gw-barra-t').textContent=usados>disp?'Passou '+(usados-disp)+' pontos do que o level permite':usados+' / '+disp+' pontos usados';
    document.getElementById('gw-titulo').textContent=VOC[st.voc].nome+' · Level '+st.level;
    document.getElementById('gw-roda').innerHTML=desenharRoda(r);
    document.getElementById('gw-resumo').innerHTML=desenharResumo(r);
    document.getElementById('gw-gemas').innerHTML=desenharGemas(r);
    desenharDetalhe();
  }

  // ---------- montar a página ----------
  raiz.innerHTML=
    '<div class="gw-topo">'+
      '<div class="gw-vocs" id="gw-vocs" role="group" aria-label="Vocação">'+
        Object.keys(VOC).map(function(k){return '<button type="button" data-voc="'+k+'"><img src="'+VOC[k].img+'" alt="">'+VOC[k].nome+'</button>'}).join('')+
      '</div>'+
      '<div class="gw-lvl">'+
        '<div class="gw-level-cab"><h3>Level</h3><input id="gw-level-n" type="number" min="51" max="3000" inputmode="numeric" aria-label="Level"></div>'+
        '<input id="gw-level" class="gw-range" type="range" min="100" max="2000" step="1" aria-label="Level"><div class="gw-range-t"><span>100</span><span>2000</span></div>'+
        '<div class="gw-lvl-pe"><div class="gw-pontos" id="gw-pontos"></div>'+
        '<label class="gw-extra">Pontos extras <small>(pergaminhos e Fragment Workshop)</small><input id="gw-extra" type="number" min="0" max="500" inputmode="numeric"></label></div>'+
      '</div>'+
    '</div>'+
    '<div class="gw-acoes">'+
      '<button type="button" class="btn btn-roxo" id="gw-link">Copiar link da roda</button>'+
      '<button type="button" class="gw-zerar" id="gw-zerar">Zerar roda</button>'+
      '<p class="gw-copiado" id="gw-copiado" hidden></p>'+
    '</div>'+
    '<div class="gw-corpo">'+
      '<div class="gw-lado">'+
        '<div class="gw-bloco gw-det" id="gw-det" aria-live="polite"></div>'+
        '<div class="gw-bloco gw-resumo" id="gw-resumo"></div>'+
        '<a class="gw-bloco gw-combina" href="#pvp-presets"><small>Combina com a sua roda</small><b>Como correr hunt?</b><span>Sets, imbuements e proteções de cada hunt.</span></a>'+
        '<p class="gw-fonte">Roda e valores da atualização de inverno 2026, conferidos com o planejador do tibia.com, a TibiaWiki e o Grimório de Tibia. Se algo estiver diferente no RubinOT, avise o BNH.</p>'+
      '</div>'+
      '<div class="gw-centro">'+
        '<div class="gw-cab"><b id="gw-titulo"></b><span class="gw-barra" id="gw-barra"><i></i></span><small id="gw-barra-t"></small></div>'+
        '<div class="gw-roda" id="gw-roda"></div>'+
        '<div class="gw-bloco" id="gw-gemas"></div>'+
      '</div>'+
    '</div>';

  function copiar(texto,msg){
    var ok=document.getElementById('gw-copiado');
    var fim=function(){ok.textContent=msg;ok.hidden=false;clearTimeout(copiar.t);copiar.t=setTimeout(function(){ok.hidden=true},3500)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(texto).then(fim,function(){prompt('Copie:',texto)});else prompt('Copie:',texto);
  }
  function semZip(){var ok=document.getElementById('gw-copiado');ok.textContent='Seu navegador é antigo demais para gerar o código. Tente no Chrome, Edge ou Firefox atualizados.';ok.hidden=false}
  raiz.addEventListener('click',function(e){
    var b=e.target.closest('#gw-vocs [data-voc]');if(b){if(b.dataset.voc!==st.voc){st.voc=b.dataset.voc;st.sel=null;st.msg='';salvar();desenhar()}return}
    var g=e.target.closest('.gw-f,.gw-rev');if(g){st.sel=g.dataset.id||('rev-'+g.dataset.rev);st.msg='';marcar();desenharDetalhe();return}
    var d=e.target.closest('#gw-det [data-d]');if(d&&st.sel){mudar(st.sel,st.pts[st.sel]+parseInt(d.dataset.d,10));return}
    if(e.target.closest('#gw-zerar')){zerar();st.msg='';salvar();desenhar();return}
    if(e.target.closest('#gw-link')){
      if(!TEM_ZIP)return semZip();
      gerarCodigo().then(function(c){copiar(location.origin+location.pathname+'?roda='+c+'&lv='+st.level+'#guia-wheel','Link copiado! É só colar para quem você quiser.')});return;
    }
  });
  // botão direito: enche a fatia; se já estiver cheia, tira todos os pontos (o esquerdo só seleciona)
  raiz.addEventListener('contextmenu',function(e){var g=e.target.closest('.gw-f');if(!g)return;e.preventDefault();var id=g.dataset.id;st.sel=id;mudar(id,st.pts[id]>=F[id].max?0:F[id].max);marcar();desenharDetalhe()});
  raiz.addEventListener('keydown',function(e){
    var g=e.target.closest&&e.target.closest('.gw-f,.gw-rev');if(!g)return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();g.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  });
  function mudaLevel(v){st.level=Math.max(51,Math.min(3000,parseInt(v,10)||51));salvar();desenhar()}
  document.getElementById('gw-level').addEventListener('input',function(){mudaLevel(this.value)});
  document.getElementById('gw-level-n').addEventListener('change',function(){mudaLevel(this.value)});
  document.getElementById('gw-extra').addEventListener('change',function(){st.extra=Math.max(0,Math.min(500,parseInt(this.value,10)||0));salvar();desenhar()});
  desenhar();
  lerLink();
})();
