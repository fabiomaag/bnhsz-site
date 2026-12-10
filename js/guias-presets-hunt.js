// Guia "Como correr hunt?" (Guias > Como correr hunt?). Só Knight e Druid por enquanto;
// hunt sem preset pronto (sem PRESETS[id]) mostra só "Em breve".
// Monta os 7 botões da página #pvp-presets e as 7 páginas de guia (#pvp-h-<hunt>).
// Cada página: seletor de vocação, 3 presets (Full Set, Custo Benefício, Mendigo) + Imbuements para focar,
// "Eles batem:", "Eles apanham para:" e "Monstros" (com a vida de cada um).
//
// COMO MONTAR UM PRESET: preencha PRESETS['<hunt>']['<vocacao>']['<preset>'] assim:
//   PRESETS['darklight-core']={knight:{full:{capacete:{nome:'Nome do item',img:'mapa/itens/x.gif',imbuements:['Imbuement 1','Imbuement 2']}, ...}}}
// Vocações: knight, druid (as outras saíram em 09/12). Presets: full, custo, mendigo.
// Espaços: capacete, colar, mochila, arma, armadura, escudo, anel, calca, extra, bota.
// Ao passar o mouse no item aparece o nome e os imbuements dele.
(function(){
  var VOC=[['knight','Knight'],['druid','Druid']];
  var TIPOS=[['full','Full Set'],['custo','Custo Benefício'],['mendigo','Mendigo']];
  var SLOTS=['colar','capacete','mochila','arma','armadura','escudo','anel','calca','extra','bota'];
  // Itens (imagem em mapa/itens/<id>.png).
  // imbuements: 'energy'/'ice' (ícone mapa/elementos/imbue-*.png) ou texto. prot: [[elemento,%]] com o ícone do elemento. desc: texto.
  var IMBU={energy:'Proteção contra Energy',ice:'Proteção contra Ice',death:'Proteção contra Death',epifania:'Intricate Epiphany (Magic Level)',epifaniaP:'Powerful Epiphany (Magic Level)',strike:'Powerful Strike (critical)',void:'Powerful Void (mana leech)'};
  var IMBU_IMG={epifaniaP:'mapa/elementos/imbue-epifania.png'}; // os outros: mapa/elementos/imbue-<chave>.png
  function I(nome,imb,o){o=o||{};return {alt:o.alt,nome:nome,img:o.img===null?'':'mapa/itens/'+nome.toLowerCase().replace(/ /g,'-').replace(/'/g,'')+'.'+(o.ext||'png'),imbuements:imb||[],prot:o.prot,desc:o.desc,st:o.st,aug:o.aug}}
  // st: atributos (Arm, Skill...), prot: proteções com ícone, aug: augments, desc: texto embaixo (pode ser lista)
  var VEL='+10 de Speed, equipe caso tiver muitos druids te paralisando.';
  var SANGUINE=function(){return I('Sanguine Blade',['strike','void'],{desc:'Pode usar qualquer arma de uma mão dos elementos fire ou poison.'})};
  var PNECK=function(){return I('Prismatic Necklace',0,{prot:[['physical',10],['energy',15]]})};
  var PRING=function(){return I('Prismatic Ring',0,{prot:[['physical',10],['energy',8]]})};
  var VOID_BOOTS=function(alt){return I('Void Boots',0,{st:'Arm: 2, Speed +30, faster Regeneration',prot:[['energy',10]],alt:alt})};
  var CONCH=function(){return I('Conch Shell Horn',0,{st:'Arm: 0',prot:[['ice',2]]})};
  // druid: Tiara of Power, Mutant Bone Kilt e Lion Spellbook se repetem nos sets
  var TIARA=function(d,alt){return I('Tiara of Power',0,{st:'Arm: 7, Speed +20, faster Regeneration',prot:[['energy',8]],desc:d,alt:alt})};
  var KILT=function(alt){return I('Mutant Bone Kilt',0,{st:'Arm: 8, Magic Level +2',prot:[['physical',3]],alt:alt})};
  var SARONG=function(){return I('Midnight Sarong',0,{st:'Arm: 8, Magic Level +2',prot:[['ice',7]]})};
  var LION=function(alt){return I('Lion Spellbook',['energy'],{st:'Def: 32, Magic Level +4',prot:[['physical',3],['ice',7]],alt:alt})};
  var DBASE=function(o){o.colar=PNECK();o.anel=PRING();o.mochila=I('Moon Backpack');o.bota=o.bota||VOID_BOOTS();o.extra=CONCH();return o};
  var UTEIS;
  var BASE=function(o){o.colar=PNECK();o.anel=PRING();o.mochila=I('Moon Backpack');o.arma=SANGUINE();o.bota=VOID_BOOTS();o.extra=CONCH();return o};
  var PRESETS={
    'darklight-core':{
      knight:{
        full:BASE({capacete:I('Spiritthorn Helmet',['epifania','void'],{st:'Arm: 12, Skill +4, Damage Reflection +13',prot:[['physical',6],['energy',10]]}),
          armadura:I('Spiritthorn Armor',['energy','ice'],{st:'Arm: 20, Skill +4, Damage Reflection +19',prot:[['physical',13]]}),
          calca:I('Sanguine Legs',0,{st:'Arm: 12, Sword Fighting +4, Axe Fighting +4, Club Fighting +4',prot:[['physical',9],['death',6]],aug:['Avatar of Steel → -900s cooldown','Fierce Berserk → +8% critical extra damage']}),
          escudo:I('Soulbastion',['energy'],{st:'Def: 55',prot:[['physical',10],['death',10]]})}),
        custo:BASE({capacete:I('Antler-Horn Helmet',['epifania','void'],{st:'Arm: 9, Sword Fighting +1, Axe Fighting +1, Club Fighting +1',prot:[['physical',3],['ice',7]]}),
          armadura:I('Falcon Plate',['energy','ice'],{st:'Arm: 18, Shielding +4',prot:[['physical',12]],alt:[I('Dauntless Dragon Scale Armor',['ice','energy'],{st:'Arm: 18, Sword Fighting +3, Club Fighting +3, Axe Fighting +3',prot:[['physical',8]],aug:['Front Sweep → +4% Life Leech'],desc:'Só Knights level 300 ou mais.'})]}),
          calca:I('Falcon Greaves',0,{st:'Arm: 10, Skill +3',prot:[['physical',7],['ice',7]]}),
          escudo:I('Stag Shield',['energy'],{st:'Def: 52',prot:[['physical',5],['ice',10]],desc:'Se tiver um Refined Stag Shield é melhor.'})}),
        mendigo:BASE({capacete:I('Crest of the Deep Seas',0,{desc:VEL}),
          armadura:I('Elite Draken Mail',['energy','ice'],{st:'Arm: 15, Speed +10',alt:[I('Stoic Iks Chestplate',['energy','ice'],{st:'Arm: 16, Shielding +3',prot:[['physical',8]],aug:['Intense Wound Cleansing → -24s cooldown'],desc:'Só Knights level 250 ou mais.'})]}),
          calca:I('Stoic Iks Culet',0,{st:'Arm: 9, Skill +2',prot:[['physical',4],['energy',2]],aug:['Intense Wound Cleansing → +50% base healing'],desc:'Aumenta 50% a cura do Exura Gran Ico, as vezes salva.'}),
          escudo:I('Gnome Shield',['ice'],{desc:['Não é o ideal, só serve pra quebrar galho, um Ornate Shield também cai bem no Set Mendigo.']})}),
        utilitarios:UTEIS=[
          I('Stone Skin Amulet',0,{prot:[['death',80],['physical',80]]}),
          I('Shockwave Amulet',0,{prot:[['physical',60],['energy',40]]}),
          I('Sacred Tree Amulet',0,{prot:[['physical',60],['poison',40,'Earth']]}),
          I('Prismatic Necklace',0,{prot:[['physical',10],['energy',15]]}),
          I('Prismatic Ring',0,{prot:[['physical',10],['energy',8]]}),
          I('Might Ring',0,{prot:[['physical',20],['fire',20],['poison',20,'Earth'],['energy',20],['ice',20],['holy',20],['death',20]]}),
          I('Physical Resilience',0,{ext:'gif',prot:[['physical',8]]}),
          I('Energy Resilience',0,{ext:'gif',prot:[['energy',8]]}),
          I('Ice Resilience',0,{ext:'gif',prot:[['ice',8]]}),
          I('Crest of the Deep Seas',0,{desc:VEL}),
          I('Grasshopper Legs',0,{desc:VEL}),
          I('Tropical Marinated Tiger',0,{ext:'gif',desc:'+3 de Magic Level. Aumente seu Healing. Cuidado pois exausta outras foods.'})]
      },
      druid:{
        full:DBASE({capacete:TIARA(0,[I('Moonsilver Spirit Mask',['epifania','void'])]),
          armadura:I('Dwarven Armor',['energy','ice'],{st:'Arm: 10',prot:[['physical',5]],alt:[I('Soulshroud',['energy','ice']),I('Elven Mail',['energy','ice','death'])]}),
          calca:KILT([SARONG()]),
          escudo:LION([I('Arboreal Tome',['ice'],{st:'Def: 36, Magic Level +5, Ice Magic Level +1, Healing Magic Level +1',prot:[['physical',4],['energy',6]]})]),
          bota:VOID_BOOTS([I('Sanguine Galoshes',0,{st:'Arm: 3, Magic Level +2, Speed +10, Healing Magic Level +1',prot:[['physical',2],['fire',8]],aug:['Avatar of Nature → -900s cooldown','Terra Wave → +8% critical extra damage','Eternal Winter → +8% critical extra damage']})]),
          arma:I('Energized Limb',['strike','epifaniaP'],{st:'Range: 5, Magic Level +1',prot:[['energy',10]],alt:[I('Crypt Jaw',['strike','void'],{st:'Range: 6, Magic Level +4',prot:[['energy',6]]})]})}),
        custo:DBASE({capacete:TIARA(0,[I('Arboreal Crown',['epifaniaP','void'])]),
          armadura:I('Elven Mail',['energy','ice','death'],{st:'Arm: 9'}),
          calca:KILT([SARONG()]),escudo:LION(),
          arma:I('Energized Limb',['strike','epifaniaP'],{st:'Range: 5, Magic Level +1',prot:[['energy',10]]})}),
        mendigo:DBASE({capacete:TIARA(),
          armadura:I('Blue Robe',['energy','ice'],{st:'Arm: 11'}),
          calca:I('Dwarven Legs',0,{st:'Arm: 7',prot:[['physical',3]]}),
          escudo:I('Wooden Spellbook',['energy'],{st:'Def: 26, Magic Level +2',prot:[['poison',5,'Earth']]}),
          arma:I('Energized Limb',['strike','epifaniaP'],{st:'Range: 5, Magic Level +1',prot:[['energy',10]]})}),
        utilitarios:UTEIS.filter(function(it){return it.nome!=='Tropical Marinated Tiger'&&it.nome!=='Crest of the Deep Seas'})
      }
    }
  };

  // Imbuements de proteção que combinam com o dano de cada hunt
  var IMB={energia:['Cloud Fabric','Proteção contra energia'],fogo:['Dragon Hide','Proteção contra fogo'],terra:['Snake Skin','Proteção contra terra'],morte:['Lich Shroud','Proteção contra morte']};

  var H=[
  {id:'darklight-core',nome:'Darklight Core',gif:'darklight-source',monstro:'Darklight Source',grupo:'Rotten Blood',
   protecoes:[['physical','Physical',50],['energy','Energy',30],['ice','Ice',20]],
   atencao:['Só entre nessa hunt se seu personagem for no mínimo level 800, caso você for abaixo você irá tomar muito mais dano.'],
   protObs:'A hunt dá em média essa porcentagem de dano elemental, porém você vai apanhar também para agony e death dos mages, leve isso em consideração.',
   batem:[['Físico','50%'],['Energia','50%'],['Agony','Darkfield']],
   batemObs:'O Darkfield (campo escuro) dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Só sai com Destroy Field.',
   imb:['energia'],
   fraco:[['Fogo',115],['Terra',113],['Físico',105]],forte:[['Energia',53],['Gelo',66],['Morte',98],['Sagrado',98]],
   notas:{
     knight:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Corra sempre utilizando a magia Utamo Tempo.','Quando ficar trapado, utilize o Exori Scu sempre que possível.'],
     druid:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.']},
   // [nome, life, gif, Prey de DEF (1), charm (imagem mapa/charms/<charm>.gif)]
   monstros:[['Darklight Source',31550,'darklight-source',0,'Wound'],['Darklight Matter',30150,'darklight-matter',1,'Enflame'],['Darklight Striker',29700,'darklight-striker',1,'Poison'],['Walking Pillar',38000,'walking-pillar',1,'Dodge']]},

  {id:'gloom-pillars',nome:'Gloom Pillars',gif:'wandering-pillar',monstro:'Wandering Pillar',grupo:'Rotten Blood',
   batem:[['Físico',''],['Energia','']],
   batemObs:'Com 100 Rotten Charges sai uma explosão de energia de uns 3 mil de dano, que pula para até 4 jogadores perto.',
   imb:['energia'],
   fraco:[['Físico',116],['Energia',109],['Morte',115]],forte:[['Fogo',55],['Sagrado',50]],
   monstros:[['Wandering Pillar',37000],['Darklight Construct',32200],['Converter',29600],['Darklight Emitter',27500]]},

  {id:'jaded-roots',nome:'Jaded Roots',gif:'bloated-man-maggot',monstro:'Bloated Man-Maggot',grupo:'Rotten Blood',
   batem:[['Físico',''],['Terra',''],['Fogo','']],
   batemObs:'Quando um bicho morre pode nascer um Decaying Totem: solta 4 anéis de dano seguidos e some.',
   imb:['terra','fogo'],
   fraco:[['Gelo',115],['Energia',115],['Sagrado',106]],forte:[['Terra',53],['Físico',65],['Fogo',74]],
   monstros:[['Bloated Man-Maggot',31700],['Sopping Corpus',33400],['Mycobiontic Beetle',30200],['Oozing Corpus',28700]]},

  {id:'putrefactory',nome:'Putrefactory',gif:'rotten-man-maggot',monstro:'Rotten Man-Maggot',grupo:'Rotten Blood',
   batem:[['Físico',''],['Terra','']],
   batemObs:'Os Radicular Totems soltam ondas de terra que podem passar de 6 mil de dano. Magic Wall bloqueia a onda.',
   imb:['terra'],
   fraco:[['Sagrado',119],['Terra',118],['Fogo',109]],forte:[['Morte',55],['Gelo',59],['Energia',65]],
   monstros:[['Rotten Man-Maggot',31100],['Sopping Carcass',32700],['Meandering Mushroom',29100],['Oozing Carcass',27500]]},

  {id:'monster-graveyard',nome:'Gnomprona Vagão 1',sub:'Monster Graveyard',gif:'undertaker',monstro:'Undertaker',grupo:'Gnomprona',
   batem:[['Físico','50%'],['Fogo','20%'],['Terra','20%'],['Morte','10%']],
   batemObs:'Um dos monstros da área pode te prender no lugar (rooted).',
   imb:['fogo','terra','morte'],
   fraco:[['Sagrado',110],['Físico',107],['Gelo',107],['Energia',106]],forte:[['Morte',82],['Fogo',86],['Terra',90]],
   monstros:[['Undertaker',20100],['Sulphider',21000],['Nighthunter',19200],['Sulphur Spouter',19000],['Stalking Stalk',17100]]},

  {id:'crystal-enigma',nome:'Gnomprona Vagão 2',sub:'Crystal Enigma',gif:'noxious-ripptor',monstro:'Noxious Ripptor',grupo:'Gnomprona',
   batem:[['Físico','83%'],['Energia','17%']],
   batemObs:'O Shrieking Cry-Stal dá medo (fear): você perde o controle e sai correndo.',
   imb:['energia'],
   fraco:[['Gelo',104],['Morte',104]],forte:[['Sagrado',45],['Físico',95],['Energia',96]],
   monstros:[['Noxious Ripptor',22700],['Shrieking Cry-Stal',20650],['Mantosaurus',19400],['Mercurial Menace',18500],['Headpecker',16300]]},

  {id:'sparkling-pools',nome:'Gnomprona Vagão 3',sub:'Sparkling Pools',gif:'hulking-prehemoth',monstro:'Hulking Prehemoth',grupo:'Gnomprona',
   batem:[['Físico','80%'],['Energia','20%'],['Fogo','pouco']],
   batemObs:'O Gore Horn às vezes te prende no lugar (rooted). A pedra do Hulking Prehemoth acerta de longe.',
   imb:['energia','fogo'],
   fraco:[['Terra',107],['Morte',102],['Sagrado',102]],forte:[['Energia',82],['Fogo',88],['Físico',89]],
   monstros:[['Hulking Prehemoth',20700],['Emerald Tortoise',22300],['Gore Horn',20620],['Sabretooth',17300],['Gorerilla',16850]]}
  ];

  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function fmt(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}

  var ELN={physical:'Physical',fire:'Fire',poison:'Earth',energy:'Energy',ice:'Ice',holy:'Holy',death:'Death'};
  function dica(it){
    var im=(it.imbuements||[]).map(function(k){return IMBU[k]?'<i><img src="'+(IMBU_IMG[k]||'mapa/elementos/imbue-'+k+'.png')+'?v=2" alt="">'+esc(IMBU[k])+'</i>':'<i class="txt">'+esc(k)+'</i>'}).join('');
    var pr=(it.prot||[]).map(function(e){return '<i><img class="el" src="mapa/elementos/'+e[0]+'.png?v=2" alt="">'+esc(e[2]||ELN[e[0]])+' <b>+'+e[1]+'%</b></i>'}).join('');
    var ag=(it.aug||[]).map(function(t){return '<i class="txt">'+esc(t)+'</i>'}).join('');
    var ds=[].concat(it.desc||[]).map(function(t){return '<small>'+esc(t)+'</small>'}).join('');
    // opções secundárias: imagem do item + nome + ícones dos imbuements
    if(it.alt&&it.alt.length)ds+='<em class="gh-alt"><span class="gh-im-tit">Opção secundária:</span>'+it.alt.map(function(a,i){return (i?'<span class="gh-alt-ou">ou</span>':'')+'<span class="gh-alt-it"><img class="gh-alt-img" src="'+esc(a.img)+'" alt=""><span class="gh-alt-txt"><b>'+esc(a.nome)+'</b>'+(a.st?'<span class="gh-alt-st">'+esc(a.st)+'</span>':'')+(a.prot||[]).map(function(e){return '<span class="gh-alt-imb"><img class="el" src="mapa/elementos/'+e[0]+'.png?v=2" alt="">'+esc(e[2]||ELN[e[0]])+' <b>+'+e[1]+'%</b></span>'}).join('')+(a.aug&&a.aug.length?'<span class="gh-alt-st">Augments: '+a.aug.map(esc).join('; ')+'</span>':'')+(a.desc?'<span class="gh-alt-st">'+esc(a.desc)+'</span>':'')+(a.imbuements||[]).map(function(k){return '<span class="gh-alt-imb"><img src="'+(IMBU_IMG[k]||'mapa/elementos/imbue-'+k+'.png')+'?v=2" alt="">'+esc(IMBU[k]||k)+'</span>'}).join('')+'</span></span>'}).join('')+'</em>';
    return '<span class="gh-dica" role="tooltip"><b>'+esc(it.nome)+'</b>'+(it.st?'<span class="gh-st">'+esc(it.st)+'</span>':'')+(pr?'<em class="prot">'+pr+'</em>':'')+(ag?'<em class="aug"><span>Augments:</span>'+ag+'</em>':'')+(im?'<em><span class="gh-im-tit">Imbuements:</span>'+im+'</em>':'')+ds+'</span>';
  }
  function item(it,cls){
    if(!it)return '<span class="gh-slot '+(cls||'')+'"></span>';
    return '<span class="gh-slot '+(cls||'')+' tem" tabindex="0">'+(it.img?'<img src="'+esc(it.img)+'" alt="'+esc(it.nome)+'" loading="lazy">':'<span class="gh-sem-img">'+esc(it.nome.split(' ').map(function(w){return w[0]}).join(''))+'</span>')+dica(it)+'</span>';
  }
  function janela(p){ // janela de equipamento; espaço sem item fica vazio
    p=p||{};
    var h='<div class="gh-equip">'+SLOTS.map(function(n){return item(p[n],'gh-s-'+n)}).join('')+'</div>';
    if(p.opcoes&&p.opcoes.length)h+='<div class="gh-opcoes"><span class="gh-opc-tit">Ou use</span><div class="gh-opc-slots gh-oito">'+[0,1,2,3,4,5,6,7].map(function(i){return item(p.opcoes[i])}).join('')+'</div></div>';
    return h;
  }

  function botao(h){
    return '<a class="pvp-ico pvp-dl gh-botao" href="#pvp-h-'+h.id+'"><span class="pvp-cena"><img class="pvp-monstro" src="mapa/'+h.gif+'.gif" alt="'+esc(h.monstro)+'" loading="lazy"><img class="pvp-preset" src="mapa/'+(PRESETS[h.id]?'preset-'+h.id+'.png':'preset-silhueta.png')+'" alt="" loading="lazy"></span><span class="pvp-nome">'+esc(h.nome.toUpperCase())+'</span>'+(h.sub?'<span class="gh-sub">'+esc(h.sub)+'</span>':'')+'</a>';
  }

  function topo(h){
    return '<nav class="gh-nav"><a class="voltar" href="#pvp-presets">Voltar para Como correr hunt?</a></nav>'+
      '<div class="gh-topo"><img class="gh-topo-gif" src="mapa/'+h.gif+'.gif" alt="'+esc(h.monstro)+'" loading="lazy"><div class="cabeca"><span class="script">Como correr hunt?</span><h2 class="titulo" id="gh-tit-'+h.id+'">'+esc(h.nome)+'</h2><p class="gh-subtit">'+esc(h.sub?h.sub+' · '+h.grupo:h.grupo)+'</p></div></div>';
  }
  function pagina(h){
    if(!PRESETS[h.id])return '<section class="bloco pagina gh-pagina gh-embreve" id="pvp-h-'+h.id+'" aria-labelledby="gh-tit-'+h.id+'"><div class="wrap">'+topo(h)+
      '<div class="pvp-breve gh-breve"><span class="tag">Em breve</span><p>Esse guia ainda está sendo montado.</p></div></div></section>';
    var tabs=VOC.map(function(v,i){return '<button type="button" role="tab" class="gh-voc" data-voc="'+v[0]+'" aria-selected="'+(i?'false':'true')+'">'+v[1]+'</button>'}).join('');
    var presets=VOC.map(function(v){
      var pv=(PRESETS[h.id]||{})[v[0]]||{};
      return '<div class="gh-presets" data-vbloco data-voc="'+v[0]+'"'+(v[0]==='knight'?'':' hidden')+'>'+TIPOS.map(function(t){
        return '<div class="gh-preset" data-preset="'+h.id+'-'+v[0]+'-'+t[0]+'"><h4 class="gh-preset-tit">'+t[1]+'</h4>'+janela(pv[t[0]])+'</div>';
      }).join('')+(pv.utilitarios?'<div class="gh-util"><h4 class="gh-preset-tit">Itens úteis</h4><div class="gh-opc-slots">'+pv.utilitarios.map(function(it){return item(it)}).join('')+'</div></div>':'')+'</div>';
    }).join('');
    var batem=h.batem.map(function(e){return '<span class="gh-chip bate">'+esc(e[0])+(e[1]?' <b>'+esc(e[1])+'</b>':'')+'</span>'}).join('');
    function chips(a,c){return a.map(function(e){return '<span class="gh-chip '+c+'">'+esc(e[0])+' <b>'+e[1]+'%</b></span>'}).join('')}
    var mon=h.monstros.map(function(m,i){var g=m[2]||(i?'':h.gif),def=m[3],ch=m[4];return '<li class="'+(i?'':'gh-principal ')+(g?'com-gif':'')+'">'+(g?'<img src="mapa/'+g+'.gif" alt="" loading="lazy">':'')+'<b>'+esc(m[0])+(def?'<span class="gh-prey" title="Coloque a Prey de defesa neste monstro">Prey de DEF</span>':'')+'</b>'+(ch?'<span class="gh-charm" title="Charm: '+esc(ch)+'"><img src="mapa/charms/'+ch.toLowerCase()+'.gif" alt=""><span><small>Charm</small>'+esc(ch)+'</span></span>':'')+'<span class="gh-life">'+fmt(m[1])+' <small>de Life</small></span></li>'}).join('');
    var notas=h.notas?VOC.map(function(v){var n=h.notas[v[0]];return n?'<ul class="gh-avisos" data-vbloco data-voc="'+v[0]+'"'+(v[0]==='knight'?'':' hidden')+'>'+n.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul>':''}).join(''):'';
    return '<section class="bloco pagina gh-pagina" id="pvp-h-'+h.id+'" aria-labelledby="gh-tit-'+h.id+'"><div class="wrap">'+
      topo(h)+
      '<div class="gh-seletor"><span class="gh-rot">Escolha a sua vocação</span><div class="gh-vocs" role="tablist">'+tabs+'</div></div>'+
      (h.atencao?'<div class="gh-atencao"><h3 class="gh-h3">Atenção</h3><ul class="gh-avisos">'+h.atencao.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul></div>':'')+
      '<div class="gh-sec"><div class="gh-h3-linha"><h3 class="gh-h3">Presets</h3><span class="gh-h3-dica">Passe o mouse em cima do item para ver informações úteis.</span></div>'+presets+'</div>'+
      '<div class="gh-sec"><h3 class="gh-h3">Proteções:</h3><div class="gh-card">'+(h.protecoes?'<div class="gh-prots">'+h.protecoes.map(function(e){return '<div class="gh-prot"><img src="mapa/elementos/'+e[0]+'.png?v=2" alt=""><b>'+e[2]+'%</b><span>'+esc(e[1])+'</span></div>'}).join('')+'</div><p class="gh-obs gh-prot-obs">'+esc(h.protObs||'')+'</p>':'<div class="gh-chips">'+batem+'</div><p class="gh-obs">'+esc(h.batemObs)+'</p>')+'</div></div>'+
      '<div class="gh-sec"><h3 class="gh-h3">Monstros</h3><ul class="gh-mons">'+mon+'</ul></div>'+
      (notas?'<div class="gh-sec"><h3 class="gh-h3">Notas</h3>'+notas+'</div>':'')+
      '</div></section>';
  }

  var grade=document.getElementById('gh-grade'),base=document.getElementById('pvp-presets');
  if(!grade||!base)return;
  grade.innerHTML=H.map(botao).join('');
  base.insertAdjacentHTML('afterend',H.map(pagina).join(''));

  // seletor de vocação (lembra a escolha em todos os guias)
  var guardada='';try{guardada=localStorage.getItem('bnh-guia-voc')||''}catch(e){}
  if(!VOC.some(function(v){return v[0]===guardada}))guardada='';
  function escolher(sec,voc){
    sec.querySelectorAll('.gh-voc').forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-voc')===voc?'true':'false')});
    sec.querySelectorAll('[data-vbloco]').forEach(function(d){d.hidden=d.getAttribute('data-voc')!==voc});
  }
  document.querySelectorAll('.gh-pagina:not(.gh-embreve)').forEach(function(sec){
    if(guardada)escolher(sec,guardada);
    sec.querySelector('.gh-vocs').addEventListener('click',function(ev){
      var b=ev.target.closest('.gh-voc');if(!b)return;var v=b.getAttribute('data-voc');
      document.querySelectorAll('.gh-pagina:not(.gh-embreve)').forEach(function(s){escolher(s,v)});
      try{localStorage.setItem('bnh-guia-voc',v)}catch(e){}
    });
  });
})();
