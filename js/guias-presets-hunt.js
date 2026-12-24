// Guia "Como correr hunt?" (Guias > Como correr hunt?). As 5 vocações desde 24/12;
// hunt sem preset pronto (sem PRESETS[id]) mostra só "Em breve".
// Monta os 8 botões da página #pvp-presets e as 8 páginas de guia (#pvp-h-<hunt>).
// Cada página: seletor de vocação, 3 presets (Full Set, Custo Benefício, Mendigo) + Imbuements para focar,
// "Eles batem:", "Eles apanham para:" e "Monstros" (com a vida de cada um).
//
// COMO MONTAR UM PRESET: preencha PRESETS['<hunt>']['<vocacao>']['<preset>'] assim:
//   PRESETS['darklight-core']={knight:{full:{capacete:{nome:'Nome do item',img:'mapa/itens/x.gif',imbuements:['Imbuement 1','Imbuement 2']}, ...}}}
// Vocações: knight, paladin, druid, sorcerer, monk. Presets: full, custo, mendigo.
// Espaços: capacete, colar, mochila, arma, armadura, escudo, anel, calca, extra, bota.
// Ao passar o mouse no item aparece o nome e os imbuements dele.
(function(){
  var VOC=[['knight','Knight'],['paladin','Paladin'],['druid','Druid'],['sorcerer','Sorcerer'],['monk','Monk']];
  var TIPOS=[['full','Full Set'],['custo','Custo Benefício'],['mendigo','Mendigo']];
  var SLOTS=['colar','capacete','mochila','arma','armadura','escudo','anel','calca','extra','bota'];
  // Itens (imagem em mapa/itens/<id>.png).
  // imbuements: 'energy'/'ice' (ícone mapa/elementos/imbue-*.png) ou texto. prot: [[elemento,%]] com o ícone do elemento. desc: texto.
  var IMBU={energy:'Proteção contra Energy',ice:'Proteção contra Ice',death:'Proteção contra Death',fire:'Proteção contra Fire',holy:'Proteção contra Holy',earth:'Proteção contra Earth',swift:'Powerful Swiftness (+30 Speed)',epifania:'Intricate Epiphany (Magic Level)',epifaniaP:'Powerful Epiphany (Magic Level)',strike:'Powerful Strike (critical)',void:'Powerful Void (mana leech)',vamp:'Powerful Vampirism (life leech)',precisao:'Powerful Precision (Distance)',punho:'Powerful Punch (Fist Fighting)'};
  var IMBU_TXT={swift:1,vamp:1,precisao:1,punho:1}; // ainda sem ícone: aparece só o texto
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
  // paladin, sorcerer e monk (24/12): mesmo colar, anel, mochila, bota e extra dos outros.
  // Regra do jogo: item que já tem proteção de um elemento não aceita imbuement do mesmo elemento.
  // paladin corre hunt de Royal Star + shield (nunca arco e quiver); shield sempre com imbuement de energy na Darklight (pedido do BNH)
  var ROYAL=function(){return I('Royal Star',0,{st:'Atk: 64 + 2 Fire, Range: 5',desc:'Só level 120 ou mais.'})};
  var FRACOS='Os monstros dessa hunt são fracos contra fire e earth.';
  var BASE=function(o){o.colar=PNECK();o.anel=PRING();o.mochila=I('Moon Backpack');o.arma=SANGUINE();o.bota=VOID_BOOTS();o.extra=CONCH();return o};
  // Gloom Pillars
  var GILL=function(){return I('Gill Necklace',0,{prot:[['physical',15],['poison',10,'Earth']]})};
  var GBASE=function(o){o.colar=GILL();o.anel=PRING();o.mochila=I('Moon Backpack');o.bota=o.bota||VOID_BOOTS();o.extra=I('Sun Catcher',0,{prot:[['fire',5]]});return o};
  var CUDGEL=function(){return I('Sanguine Cudgel',['strike','void'],{desc:'Pode usar qualquer arma de uma mão dos elementos physical, death ou energy. Não use fire nem holy.'})};
  var CIRCLET=function(alt){return I('Falcon Circlet',['epifaniaP','void'],{st:'Arm: 8, Magic Level +2',prot:[['fire',9]],alt:alt})};
  var SOULFUL=function(){return I('Soulful Legs',0,{st:'Arm: 8, Magic Level +1',prot:[['holy',8]]})};
  var LIONF=function(alt){return I('Lion Spellbook',['holy'],{st:'Def: 32, Magic Level +4',prot:[['physical',3],['ice',7]],alt:alt})};
  var FORK=function(alt){return I('Deepling Fork',['strike','epifaniaP'],{st:'Magic Level +2',prot:[['holy',8]],alt:alt})};
  var BREECHES=function(alt){return I('Eldritch Breeches',0,{st:'Arm: 9, Distance Fighting +2',prot:[['physical',2],['holy',7]],alt:alt})};
  var DUAS='Arma de duas mãos, não dá pra usar escudo.';
  var SO_MAGO=function(l){return l.filter(function(it){return it.nome!=='Tropical Marinated Tiger'&&it.nome!=='Crest of the Deep Seas'})};
  // úteis da Gloom = os da Darklight, com Gill Necklace e resiliences de fire e holy
  var TROCA_G={'Prismatic Necklace':GILL,'Energy Resilience':function(){return I('Fire Resilience',0,{ext:'gif',prot:[['fire',8]]})},'Ice Resilience':function(){return I('Holy Resilience',0,{ext:'gif',prot:[['holy',8]]})}};
  var UTEIS_G;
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
      },
      paladin:{
        full:DBASE({capacete:I('Alicorn Headguard',['precisao','void'],{st:'Arm: 11, Distance Fighting +3',prot:[['physical',5],['energy',5],['ice',5],['death',5],['fire',5],['poison',5],['holy',5]],alt:[I('Moonsilver Trail Hood',['precisao','void'],{st:'Arm: 12, Distance Fighting +4, Holy Magic Level +2',prot:[['physical',6],['poison',10]],desc:'Só level 800 ou mais.'})]}),
          armadura:I('Soulshell',['energy','ice'],{st:'Arm: 18, Distance Fighting +4',prot:[['physical',3],['fire',15]],alt:[I('Stag Plate',['energy','vamp'],{st:'Arm: 17, Distance Fighting +3, Shielding +3',prot:[['physical',3],['ice',8]],aug:['Divine Grenade → +1% critical hit chance']})]}),
          calca:I('Sanguine Greaves',0,{st:'Arm: 11, Distance Fighting +4, Holy Magic Level +1',prot:[['physical',7],['energy',9]],aug:['Avatar of Light → -900s cooldown','Divine Caldera → +8% critical extra damage']}),
          escudo:I('Falcon Escutcheon',['energy'],{st:'Def: 52',prot:[['physical',7],['fire',15]]}),
          bota:VOID_BOOTS([I('Pair of Soulstalkers',0,{st:'Arm: 3, Speed +20, Distance Fighting +1',prot:[['physical',5]]})]),
          arma:ROYAL()}),
        custo:DBASE({capacete:I('Stoic Iks Casque',['precisao','void'],{st:'Arm: 8, Distance Fighting +2',prot:[['physical',3],['energy',6]],aug:['Divine Missile → +13% base damage'],alt:[I('Falcon Coif',['precisao','void'],{st:'Arm: 10, Distance Fighting +2, Shielding +2',prot:[['physical',3],['fire',10]]})]}),
          armadura:I('Ghost Chestplate',['energy','ice'],{st:'Arm: 17, Distance Fighting +2',prot:[['physical',3]],alt:[I('Unerring Dragon Scale Armor',['ice','vamp'],{st:'Arm: 17, Distance Fighting +3, Holy Magic Level +1',prot:[['energy',10]],aug:['Strong Ethereal Spear → +4% life leech'],desc:'Atenção: tem -5% de Earth.'})]}),
          calca:I('Falcon Greaves',0,{st:'Arm: 10, Distance Fighting +3',prot:[['physical',7],['ice',7]]}),
          escudo:I('Falcon Shield',['energy'],{st:'Def: 51',prot:[['physical',6],['fire',10]],alt:[I('Death Gaze',['energy'],{st:'Def: 50'})]}),
          bota:VOID_BOOTS([I('Stag Shinguards',0,{st:'Arm: 2, Speed +10, Distance Fighting +1',prot:[['physical',2],['energy',5]],aug:['Divine Grenade → +8% critical extra damage']})]),
          arma:ROYAL()}),
        mendigo:DBASE({capacete:I('Zaoan Helmet',['void'],{st:'Arm: 9',prot:[['physical',5]]}),
          armadura:I('Elite Draken Mail',['energy','ice'],{st:'Arm: 15, Speed +10',alt:[I('Prismatic Armor',['energy'],{st:'Arm: 15, Speed +15',prot:[['physical',5]]})]}),
          calca:I('Prismatic Legs',0,{st:'Arm: 8, Distance Fighting +2',prot:[['physical',3]],alt:[I('Bast Legs',0,{st:'Arm: 8, Distance Fighting +2',prot:[['energy',4]]})]}),
          escudo:I('Mastermind Shield',['energy'],{st:'Def: 49'}),
          arma:ROYAL()}),
        utilitarios:UTEIS
      },
      sorcerer:{
        full:DBASE({capacete:I('Stag Helmet',['epifaniaP','void'],{st:'Arm: 8, Magic Level +2, Fire Magic Level +2',prot:[['physical',2],['energy',8]],aug:['Great Fire Wave → +6.5% critical extra damage'],alt:[I('Moonsilver Nimbus Hat',['epifaniaP','void'],{st:'Arm: 10, Magic Level +4',prot:[['physical',3],['ice',8]],aug:['Death Echo → +8% critical extra damage'],desc:'Só level 800 ou mais.'})]}),
          armadura:I('Soulmantle',['energy','ice'],{st:'Arm: 17, Magic Level +4',prot:[['physical',4]]}),
          calca:I('Dawnfire Pantaloons',0,{st:'Arm: 8, Magic Level +2',prot:[['physical',3]],alt:[I('Soulshanks',0,{st:'Arm: 10, Magic Level +3',prot:[['death',10]]})]}),
          escudo:LION([I('Arcanomancer Folio',['energy'],{st:'Def: 36, Magic Level +5, Fire Magic Level +1, Energy Magic Level +1',prot:[['physical',3],['fire',8]]})]),
          bota:VOID_BOOTS([I('Sanguine Boots',0,{st:'Arm: 3, Magic Level +2, Speed +10, Death Magic Level +1',prot:[['physical',2],['ice',8]],aug:['Avatar of Storm → -900s cooldown',"Hell's Core → +8% critical extra damage",'Energy Wave → +8% critical extra damage']})]),
          arma:I('Energized Limb',['strike','epifaniaP'],{st:'Range: 5, Magic Level +1',prot:[['energy',10]],desc:FRACOS,alt:[I('Sanguine Coil',['strike','void'],{st:'Magic Level +4, Fire Magic Level +1, Energy Magic Level +1',prot:[['poison',7]]})]})}),
        custo:DBASE({capacete:I('Gnome Helmet',['epifaniaP','void'],{st:'Arm: 8, Magic Level +2',prot:[['physical',3],['energy',8]],desc:'Atenção: tem -2% de Ice.',alt:[TIARA()]}),
          armadura:I('Dwarven Armor',['energy','ice'],{st:'Arm: 10',prot:[['physical',5]],alt:[I('Elven Mail',['energy','ice','death'],{st:'Arm: 9'})]}),
          calca:I('Gnome Legs',0,{st:'Arm: 9, Magic Level +2',prot:[['energy',7]],desc:'Atenção: tem -2% de Ice.'}),
          escudo:LION(),
          arma:I('Energized Limb',['strike','epifaniaP'],{st:'Range: 5, Magic Level +1',prot:[['energy',10]],desc:FRACOS,alt:[I('Amber Wand',['strike','void'],{st:'Magic Level +2, Energy Magic Level +2',prot:[['ice',6]]})]})}),
        mendigo:DBASE({capacete:TIARA(),
          armadura:I('Blue Robe',['energy','ice'],{st:'Arm: 11'}),
          calca:I('Dwarven Legs',0,{st:'Arm: 7',prot:[['physical',3]]}),
          escudo:I('Wooden Spellbook',['energy'],{st:'Def: 26, Magic Level +2',prot:[['poison',5,'Earth']]}),
          arma:I('Energized Limb',['strike','epifaniaP'],{st:'Range: 5, Magic Level +1',prot:[['energy',10]],desc:FRACOS})}),
        utilitarios:UTEIS.filter(function(it){return it.nome!=='Tropical Marinated Tiger'&&it.nome!=='Crest of the Deep Seas'})
      },
      monk:{ // arma de monk é de duas mãos: o espaço do escudo fica vazio
        full:DBASE({capacete:I('Ethereal Coned Hat',['punho','void'],{st:'Arm: 7, Fist Fighting +3, Magic Level +2',prot:[['physical',4],['fire',8]],alt:[I('Moonsilver Strike Helm',['punho','void'],{st:'Arm: 8, Fist Fighting +4, Magic Level +3',prot:[['physical',5],['poison',8]],aug:['Thousand Fist Blows → +12% critical extra damage','Restore Balance → +10% mean healing'],desc:'Só level 800 ou mais.'})]}),
          armadura:I('Stag Robe',['energy','ice'],{st:'Arm: 10, Fist Fighting +4',prot:[['physical',4]],aug:['Spiritual Outburst → +1% critical hit chance'],alt:[I('Soulgarb',['energy','vamp'],{st:'Arm: 11, Fist Fighting +4, Magic Level +2',prot:[['physical',4],['ice',8]]})]}),
          calca:I('Sanguine Trousers',0,{st:'Arm: 6, Fist Fighting +4, Magic Level +2',prot:[['physical',4],['energy',8]],aug:['Avatar of Balance → -900s cooldown','Chained Penance → +8% critical extra damage']}),
          bota:VOID_BOOTS([I('Soulsoles',0,{st:'Arm: 2, Speed +20, Fist Fighting +3',prot:[['physical',3],['ice',6]]})]),
          arma:I('Sanguine Claws',['strike','void','vamp'],{st:'Atk: 45, Def: 21, Fist Fighting +4, Magic Level +2',desc:['Arma de Earth, os monstros dessa hunt são fracos contra ela.','Arma de duas mãos, não dá pra usar escudo.']})}),
        custo:DBASE({capacete:I('Demon Mengu',['punho','void'],{st:'Arm: 6, Fist Fighting +2, Magic Level +1',prot:[['physical',2],['death',6]],aug:['Flurry of Blows → +3% mana leech']}),
          armadura:I('Naga Tanko',['energy','ice'],{st:'Arm: 10, Fist Fighting +3, Magic Level +2',prot:[['physical',2],['fire',6]],alt:[I('Stoic Iks Robe',['ice','vamp'],{st:'Arm: 9, Fist Fighting +4',prot:[['physical',2],['energy',5]],aug:['Spirit Mend → +8% base healing']})]}),
          calca:I('Mutant Hide Trousers',0,{st:'Arm: 6, Fist Fighting +2, Magic Level +1',prot:[['physical',2],['poison',5]]}),
          bota:VOID_BOOTS([I('Eldritch Monk Boots',0,{st:'Arm: 2, Fist Fighting +2, Magic Level +1',prot:[['energy',5]]})]),
          arma:I('Naga Katar',['strike','void'],{st:'Atk: 43, Def: 21, Fist Fighting +3, Magic Level +1',desc:['Arma de Earth, os monstros dessa hunt são fracos contra ela.','Arma de duas mãos, não dá pra usar escudo.'],alt:[I('Falcon Sai',['strike','void'],{st:'Atk: 43, Def: 20, Fist Fighting +4'})]})}),
        mendigo:DBASE({capacete:I('Dark Vision Bandana',['punho','void'],{st:'Arm: 5, Fist Fighting +2',prot:[['energy',4]]}),
          armadura:I('Dwarven Armor',['energy','ice'],{st:'Arm: 10',prot:[['physical',5]],alt:[I('Blue Robe',['energy','ice'],{st:'Arm: 11'})]}),
          calca:I('Dwarven Legs',0,{st:'Arm: 7',prot:[['physical',3]],alt:[I('Legs of Wisdom',0,{st:'Arm: 4, Fist Fighting +1',prot:[['energy',3]]})]}),
          arma:I('Bambus Jo',['strike','void'],{st:'Atk: 40, Def: 19, Fist Fighting +2',desc:['Arma de Earth, os monstros dessa hunt são fracos contra ela.','Arma de duas mãos, não dá pra usar escudo.']})}),
        utilitarios:UTEIS
      }
    }
  };
  // Gloom Pillars (24/12): monstros batem Fire e Holy. Gill Necklace + Prismatic Ring + Sun Catcher em todos (GBASE).
  // Um espaço só de imbuement: o elemento que o item ainda não protege (holy primeiro, 30% do dano). Bota com imbuement de speed no lugar da Void Boots, que só protege energy.
  UTEIS_G=UTEIS.map(function(it){return TROCA_G[it.nome]?TROCA_G[it.nome]():it});
  PRESETS['gloom-pillars']={
    knight:{
      full:GBASE({capacete:I('Falcon Coif',['epifania','void'],{st:'Arm: 10, Shielding +2',prot:[['physical',3],['fire',10]],alt:[I('Moonsilver Battle Visor',['epifania','void'],{st:'Arm: 14, Sword Fighting +4, Axe Fighting +4, Club Fighting +4, Magic Level +1',prot:[['physical',8],['fire',10]],aug:['Groundshaker → +12% critical extra damage'],desc:'Só level 800 ou mais.'})]}),
        armadura:I('Spiritthorn Armor',['fire','holy'],{st:'Arm: 20, Skill +4, Damage Reflection +19',prot:[['physical',13]]}),
        calca:I('Stag Legs',0,{st:'Arm: 10, Skill +3, Shielding +2',prot:[['physical',7],['fire',7]],aug:['Berserk → +10% critical extra damage'],alt:[I('Sanguine Legs',0,{st:'Arm: 12, Skill +4',prot:[['physical',9],['death',6]],aug:['Avatar of Steel → -900s cooldown','Fierce Berserk → +8% critical extra damage']})]}),
        escudo:I('Falcon Escutcheon',['holy'],{st:'Def: 52',prot:[['physical',7],['fire',15]],alt:[I('Soulbastion',['holy'],{st:'Def: 55',prot:[['physical',10],['death',10]]})]}),
        bota:I('Pair of Soulwalkers',['swift'],{st:'Arm: 4, Speed +15, Skill +1',prot:[['physical',7],['fire',5]],alt:[VOID_BOOTS()]}),
        arma:CUDGEL()}),
      custo:GBASE({capacete:I('Cobra Hood',['epifania','void'],{st:'Arm: 9, Skill +1',prot:[['physical',5]],alt:[I('Falcon Coif',['epifania','void'],{st:'Arm: 10, Shielding +2',prot:[['physical',3],['fire',10]]})]}),
        armadura:I('Falcon Plate',['fire','holy'],{st:'Arm: 18, Shielding +4',prot:[['physical',12]],alt:[I('Dauntless Dragon Scale Armor',['fire','holy'],{st:'Arm: 18, Sword Fighting +3, Club Fighting +3, Axe Fighting +3',prot:[['physical',8]],aug:['Front Sweep → +4% Life Leech']})]}),
        calca:I('Falcon Greaves',0,{st:'Arm: 10, Skill +3',prot:[['physical',7],['ice',7]]}),
        escudo:I('Falcon Shield',['holy'],{st:'Def: 51',prot:[['physical',6],['fire',10]],alt:[I('Stag Shield',['holy'],{st:'Def: 52',prot:[['physical',5],['ice',10]]})]}),
        arma:CUDGEL()}),
      mendigo:GBASE({capacete:I('Crest of the Deep Seas',0,{desc:VEL}),
        armadura:I('Elite Draken Mail',['fire','holy'],{st:'Arm: 15, Speed +10',alt:[I('Stoic Iks Chestplate',['fire','holy'],{st:'Arm: 16, Shielding +3',prot:[['physical',8]],aug:['Intense Wound Cleansing → -24s cooldown']})]}),
        calca:I('Ornate Legs',0,{st:'Arm: 8',prot:[['physical',5]],alt:[I('Stoic Iks Culet',0,{st:'Arm: 9, Skill +2',prot:[['physical',4],['energy',2]],aug:['Intense Wound Cleansing → +50% base healing'],desc:'Aumenta 50% a cura do Exura Gran Ico, as vezes salva.'})]}),
        escudo:I('Ornate Shield',['holy'],{st:'Def: 47',prot:[['physical',5]]}),
        arma:CUDGEL()}),
      utilitarios:UTEIS_G
    },
    paladin:{
      full:GBASE({capacete:I('Alicorn Headguard',['precisao','void'],{st:'Arm: 11, Distance Fighting +3',prot:[['fire',5],['holy',5],['physical',5],['poison',5,'Earth'],['energy',5],['ice',5],['death',5]],alt:[I('Moonsilver Trail Hood',['precisao','void'],{st:'Arm: 12, Distance Fighting +4, Holy Magic Level +2',prot:[['physical',6],['poison',10,'Earth']],desc:'Só level 800 ou mais.'})]}),
        armadura:I('Soulshell',['holy','vamp'],{st:'Arm: 18, Distance Fighting +4',prot:[['physical',3],['fire',15]],alt:[I('Stag Plate',['fire','holy'],{st:'Arm: 17, Distance Fighting +3, Shielding +3',prot:[['physical',3],['ice',8]],aug:['Divine Grenade → +1% critical hit chance']})]}),
        calca:I('Sanguine Greaves',0,{st:'Arm: 11, Distance Fighting +4, Holy Magic Level +1',prot:[['physical',7],['energy',9]],aug:['Avatar of Light → -900s cooldown','Divine Caldera → +8% critical extra damage'],alt:[BREECHES()]}),
        escudo:I('Falcon Escutcheon',['holy'],{st:'Def: 52',prot:[['physical',7],['fire',15]]}),
        bota:I('Pair of Soulstalkers',['swift'],{st:'Arm: 3, Speed +20, Distance Fighting +1',prot:[['physical',5]],alt:[I('Stoic Iks Boots',['swift'],{st:'Arm: 2, Speed +15, Distance Fighting +1',prot:[['fire',5]]})]}),
        arma:ROYAL()}),
      custo:GBASE({capacete:I('Falcon Coif',['precisao','void'],{st:'Arm: 10, Distance Fighting +2, Shielding +2',prot:[['physical',3],['fire',10]]}),
        armadura:I('Ghost Chestplate',['fire','holy'],{st:'Arm: 17, Distance Fighting +2',prot:[['physical',3]]}),
        calca:BREECHES([I('Falcon Greaves',0,{st:'Arm: 10, Distance Fighting +3',prot:[['physical',7],['ice',7]]})]),
        escudo:I('Falcon Shield',['holy'],{st:'Def: 51',prot:[['physical',6],['fire',10]],alt:[I('Death Gaze',['holy'],{st:'Def: 50'})]}),
        bota:I('Stoic Iks Boots',['swift'],{st:'Arm: 2, Speed +15, Distance Fighting +1',prot:[['fire',5]],aug:['Divine Missile → +5% critical extra damage'],alt:[VOID_BOOTS()]}),
        arma:ROYAL()}),
      mendigo:GBASE({capacete:I('Zaoan Helmet',['void'],{st:'Arm: 9',prot:[['physical',5]]}),
        armadura:I('Elite Draken Mail',['fire','holy'],{st:'Arm: 15, Speed +10',alt:[I('Prismatic Armor',['holy'],{st:'Arm: 15, Speed +15',prot:[['physical',5]]})]}),
        calca:I('Prismatic Legs',0,{st:'Arm: 8, Distance Fighting +2',prot:[['physical',3]],alt:[I('Fabulous Legs',0,{st:'Arm: 9, Distance Fighting +2',prot:[['physical',4],['fire',2]]})]}),
        escudo:I('Mastermind Shield',['holy'],{st:'Def: 49'}),
        arma:ROYAL()}),
      utilitarios:UTEIS_G
    },
    druid:{
      full:GBASE({capacete:CIRCLET([I('Moonsilver Spirit Mask',['epifaniaP','void'],{st:'Arm: 10, Magic Level +4',prot:[['physical',3],['energy',8]],desc:'Só level 800 ou mais.'})]),
        armadura:I('Dwarven Armor',['fire','holy'],{st:'Arm: 10',prot:[['physical',5]],alt:[I('Soulshroud',['fire','holy'],{st:'Arm: 17, Magic Level +4',prot:[['death',10]]}),I('Mystical Dragon Robe',['holy'],{st:'Arm: 15, Magic Level +3, Earth Magic Level +1',prot:[['fire',12]],desc:'Atenção: tem -6% de Ice.'})]}),
        calca:I('Soulstrider',0,{st:'Arm: 10, Magic Level +3',prot:[['fire',10]],alt:[SOULFUL()]}),
        escudo:I('Eldritch Tome',['holy'],{st:'Def: 34, Magic Level +4, Earth Magic Level +1',prot:[['fire',6]],alt:[LIONF()]}),
        bota:I('Sanguine Galoshes',['swift'],{st:'Arm: 3, Magic Level +2, Speed +10, Healing Magic Level +1',prot:[['physical',2],['fire',8]],aug:['Avatar of Nature → -900s cooldown','Terra Wave → +8% critical extra damage','Eternal Winter → +8% critical extra damage'],alt:[VOID_BOOTS()]}),
        arma:FORK([I('Amber Rod',['strike','void'],{st:'Magic Level +2, Ice Magic Level +2',prot:[['fire',6]]}),I('Crypt Jaw',['strike','void'],{st:'Range: 6, Magic Level +4',prot:[['energy',6]],desc:'Bate physical, os monstros são fracos.'})])}),
      custo:GBASE({capacete:CIRCLET([TIARA()]),
        armadura:I('Elven Mail',['fire','holy','earth'],{st:'Arm: 9'}),
        calca:SOULFUL(),escudo:LIONF(),arma:FORK()}),
      mendigo:GBASE({capacete:TIARA(),
        armadura:I('Blue Robe',['fire','holy'],{st:'Arm: 11'}),
        calca:I('Dwarven Legs',0,{st:'Arm: 7',prot:[['physical',3]]}),
        escudo:I('Wooden Spellbook',['holy'],{st:'Def: 26, Magic Level +2',prot:[['poison',5,'Earth']]}),
        arma:FORK()}),
      utilitarios:SO_MAGO(UTEIS_G)
    },
    sorcerer:{
      full:GBASE({capacete:CIRCLET([I('Moonsilver Nimbus Hat',['epifaniaP','void'],{st:'Arm: 10, Magic Level +4',prot:[['physical',3],['ice',8]],aug:['Death Echo → +8% critical extra damage'],desc:'Só level 800 ou mais.'})]),
        armadura:I('Soulmantle',['fire','holy'],{st:'Arm: 17, Magic Level +4',prot:[['physical',4]],alt:[I('Dawnfire Sherwani',['holy'],{st:'Arm: 16, Magic Level +4',prot:[['fire',10]],desc:'Atenção: tem -2% de Earth.'})]}),
        calca:I('Stoic Iks Faulds',0,{st:'Arm: 8, Magic Level +2',prot:[['fire',6]],aug:['Great Energy Beam → +7% base damage','Great Death Beam → +7% base damage'],alt:[SOULFUL()]}),
        escudo:LIONF([I('Arcanomancer Folio',['holy'],{st:'Def: 36, Magic Level +5, Fire Magic Level +1, Energy Magic Level +1',prot:[['physical',3],['fire',8]]})]),
        bota:I('Makeshift Boots',['swift'],{st:'Arm: 2, Magic Level +1',prot:[['fire',6]],alt:[I('Sanguine Boots',['swift'],{st:'Arm: 3, Magic Level +2, Speed +10, Death Magic Level +1',prot:[['physical',2],['ice',8]],aug:['Avatar of Storm → -900s cooldown',"Hell's Core → +8% critical extra damage",'Energy Wave → +8% critical extra damage']}),VOID_BOOTS()]}),
        arma:FORK([I('Falcon Wand',['strike','epifaniaP'],{st:'Magic Level +3',prot:[['fire',8]]}),I('Crypt Bile',['strike','void'],{st:'Magic Level +4',prot:[['fire',6]],desc:'Bate physical, os monstros são fracos.'})])}),
      custo:GBASE({capacete:CIRCLET([TIARA()]),
        armadura:I('Dwarven Armor',['fire','holy'],{st:'Arm: 10',prot:[['physical',5]],alt:[I('Elven Mail',['fire','holy','earth'],{st:'Arm: 9'})]}),
        calca:SOULFUL(),escudo:LIONF(),
        bota:I('Makeshift Boots',['swift'],{st:'Arm: 2, Magic Level +1',prot:[['fire',6]],alt:[VOID_BOOTS()]}),
        arma:FORK()}),
      mendigo:GBASE({capacete:TIARA(),
        armadura:I('Blue Robe',['fire','holy'],{st:'Arm: 11'}),
        calca:I('Dwarven Legs',0,{st:'Arm: 7',prot:[['physical',3]]}),
        escudo:I('Wooden Spellbook',['holy'],{st:'Def: 26, Magic Level +2',prot:[['poison',5,'Earth']]}),
        arma:FORK()}),
      utilitarios:SO_MAGO(UTEIS_G)
    },
    monk:{
      full:GBASE({capacete:I('Ethereal Coned Hat',['punho','void'],{st:'Arm: 7, Fist Fighting +3, Magic Level +2',prot:[['physical',4],['fire',8]],alt:[I('Moonsilver Strike Helm',['punho','void'],{st:'Arm: 8, Fist Fighting +4, Magic Level +3',prot:[['physical',5],['poison',8,'Earth']],aug:['Thousand Fist Blows → +12% critical extra damage','Restore Balance → +10% mean healing'],desc:'Só level 800 ou mais.'})]}),
        armadura:I('Soulgarb',['fire','holy'],{st:'Arm: 11, Fist Fighting +4, Magic Level +2',prot:[['physical',4],['ice',8]],alt:[I('Stag Robe',['fire','holy'],{st:'Arm: 10, Fist Fighting +4',prot:[['physical',4]],aug:['Spiritual Outburst → +1% critical hit chance']})]}),
        calca:I('Sanguine Trousers',0,{st:'Arm: 6, Fist Fighting +4, Magic Level +2',prot:[['physical',4],['energy',8]],aug:['Avatar of Balance → -900s cooldown','Chained Penance → +8% critical extra damage']}),
        bota:I('Soulsoles',['swift'],{st:'Arm: 2, Speed +20, Fist Fighting +3',prot:[['physical',3],['ice',6]],alt:[I('Iks Footwraps',['swift'],{st:'Arm: 2, Fist Fighting +2',prot:[['fire',4]]})]}),
        arma:I('Crypt Strike',['strike','void','vamp'],{st:'Atk: 45, Def: 20, Fist Fighting +4, Magic Level +1',desc:['Arma de Physical, os monstros dessa hunt são fracos contra ela.',DUAS],alt:[I('Moonsilver Katar',['strike','void','vamp'],{st:'Atk: 46, Def: 22, Fist Fighting +6, Magic Level +2',desc:'Arma de Energy. Só level 1000 ou mais.'})]})}),
      custo:GBASE({capacete:I('Demon Mengu',['punho','void'],{st:'Arm: 6, Fist Fighting +2, Magic Level +1',prot:[['physical',2],['death',6]],aug:['Flurry of Blows → +3% mana leech']}),
        armadura:I('Stoic Iks Robe',['fire','holy'],{st:'Arm: 9, Fist Fighting +4',prot:[['physical',2],['energy',5]],aug:['Spirit Mend → +8% base healing'],alt:[I('Naga Tanko',['holy','vamp'],{st:'Arm: 10, Fist Fighting +3, Magic Level +2',prot:[['physical',2],['fire',6]]})]}),
        calca:I('Mutant Hide Trousers',0,{st:'Arm: 6, Fist Fighting +2, Magic Level +1',prot:[['physical',2],['poison',5,'Earth']],alt:[I('Jungle Survivor Legs',0,{st:'Arm: 5, Fist Fighting +1',prot:[['fire',4]]})]}),
        bota:I('Iks Footwraps',['swift'],{st:'Arm: 2, Fist Fighting +2',prot:[['fire',4]],alt:[VOID_BOOTS()]}),
        arma:I('Falcon Sai',['strike','void'],{st:'Atk: 43, Def: 20, Fist Fighting +4',desc:['Arma de Physical, os monstros dessa hunt são fracos contra ela.',DUAS],alt:[I('Amber Kusarigama',['strike','void'],{st:'Atk: 44, Def: 20, Fist Fighting +4, Magic Level +1'})]})}),
      mendigo:GBASE({capacete:I('Dark Vision Bandana',['punho','void'],{st:'Arm: 5, Fist Fighting +2',prot:[['energy',4]]}),
        armadura:I('Dwarven Armor',['fire','holy'],{st:'Arm: 10',prot:[['physical',5]],alt:[I('Blue Robe',['fire','holy'],{st:'Arm: 11'})]}),
        calca:I('Jungle Survivor Legs',0,{st:'Arm: 5, Fist Fighting +1',prot:[['fire',4]],alt:[I('Dwarven Legs',0,{st:'Arm: 7',prot:[['physical',3]]})]}),
        arma:I('Nunchaku of Destruction',['strike','void','vamp'],{st:'Atk: 40, Def: 17',desc:['Arma de Physical, os monstros dessa hunt são fracos contra ela.',DUAS]})}),
      utilitarios:UTEIS_G
    }
  };

  // ===== Jaded Roots, Putrefactory e Gnomprona 1, 2 e 3 (24/12) =====
  // CAT = atributos e proteções de cada item (tirados do Grimório de Tibia). X(nome, imbuements, opções secundárias, texto) monta o item.
  var CAT={
    "Alicorn Headguard":{st:"Arm: 11, Distance Fighting +3",prot:[["physical",5],["fire",5],["poison",5],["energy",5],["ice",5],["holy",5],["death",5]]},
    "Amber Axe":{st:"Atk: 46 Ice, Def: 32, Axe Fighting +3"},
    "Amber Kusarigama":{st:"Atk: 44, Def: 20, Fist Fighting +4, Magic Level +1"},
    "Amber Rod":{st:"Magic Level +2, Ice Magic Level +2",prot:[["fire",6]]},
    "Amber Sabre":{st:"Atk: 46 Energy, Def: 32, Sword Fighting +3"},
    "Amber Wand":{st:"Magic Level +2, Energy Magic Level +2",prot:[["ice",6]]},
    "Antler-Horn Helmet":{st:"Arm: 9, Skill +1",prot:[["physical",3],["ice",7]]},
    "Arboreal Crown":{st:"Arm: 9, Magic Level +3",prot:[["physical",2],["ice",9]]},
    "Arboreal Tome":{st:"Def: 36, Magic Level +5, Ice Magic Level +1, Healing Magic Level +1",prot:[["physical",4],["energy",6]]},
    "Arcanomancer Folio":{st:"Def: 36, Magic Level +5, Fire Magic Level +1, Energy Magic Level +1",prot:[["physical",3],["fire",8]]},
    "Arcanomancer Regalia":{st:"Arm: 9, Magic Level +3",prot:[["physical",3],["poison",7]]},
    "Bambus Jo":{st:"Atk: 40, Def: 19, Fist Fighting +2"},
    "Bast Legs":{st:"Arm: 8, Distance Fighting +2",prot:[["energy",4]]},
    "Bear Skin":{st:"Arm: 16, Magic Level +4",prot:[["poison",11]],desc:"Atenção: tem -2% de Fire."},
    "Blue Robe":{st:"Arm: 11"},
    "Bonfire Amulet":{prot:[["physical",60],["fire",40]]},
    "Cobra Axe":{st:"Atk: 8 + 44 Ice, Def: 29, Axe Fighting +2"},
    "Cobra Bo":{st:"Atk: 42, Def: 20, Fist Fighting +4"},
    "Crest of the Deep Seas":{desc:"+10 de Speed, equipe caso tiver muitos druids te paralisando."},
    "Crypt Jaw":{st:"Magic Level +4",prot:[["energy",6]]},
    "Crypt Strike":{st:"Atk: 45, Def: 20, Fist Fighting +4, Magic Level +1"},
    "Conch Shell Horn":{st:"Arm: 0",prot:[["ice",2]]},
    "Dark Vision Bandana":{st:"Arm: 5, Fist Fighting +2",prot:[["energy",4]]},
    "Dauntless Dragon Scale Armor":{st:"Arm: 18, Skill +3",prot:[["physical",8]],aug:["Front Sweep → +4% life leech"]},
    "Dawnfire Pantaloons":{st:"Arm: 8, Magic Level +2",prot:[["physical",3]]},
    "Dawnfire Sherwani":{st:"Arm: 16, Magic Level +4",prot:[["fire",10]],desc:"Atenção: tem -2% de Earth."},
    "Death Gaze":{st:"Def: 50"},
    "Deepling Ceremonial Dagger":{st:"Magic Level +1",prot:[["poison",5]]},
    "Demon Mengu":{st:"Arm: 6, Fist Fighting +2, Magic Level +1",prot:[["physical",2],["death",6]],aug:["Flurry of Blows → +3% mana leech"]},
    "Demonfang Mask":{st:"Arm: 8, Magic Level +2, Healing Magic Level +1",prot:[["physical",2],["death",5]],aug:["Terra Wave → +2% mana leech"]},
    "Dreadfire Headpiece":{st:"Arm: 8, Magic Level +2",prot:[["physical",2],["death",6]],aug:["Energy Wave → +4% mana leech"]},
    "Dwarven Armor":{st:"Arm: 10",prot:[["physical",5]]},
    "Dwarven Legs":{st:"Arm: 7",prot:[["physical",3]]},
    "Eldritch Cowl":{st:"Arm: 7, Magic Level +2",prot:[["ice",7]]},
    "Eldritch Crescent Moon Spade":{st:"Atk: 42, Def: 20, Fist Fighting +2, Magic Level +2"},
    "Eldritch Hood":{st:"Arm: 7, Magic Level +2",prot:[["poison",7]]},
    "Eldritch Monk Boots":{st:"Arm: 2, Fist Fighting +2, Magic Level +1",prot:[["energy",5]]},
    "Eldritch Tome":{st:"Def: 34, Magic Level +4, Earth Magic Level +1",prot:[["fire",6]]},
    "Elite Draken Mail":{st:"Arm: 15, Speed +10"},
    "Elven Mail":{st:"Arm: 9"},
    "Energized Limb":{st:"Magic Level +1",prot:[["energy",10]]},
    "Ethereal Coned Hat":{st:"Arm: 7, Fist Fighting +3, Magic Level +2",prot:[["physical",4],["fire",8]]},
    "Fabulous Legs":{st:"Arm: 9, Skill +2, Distance Fighting +2",prot:[["physical",4],["fire",2]]},
    "Falcon Circlet":{st:"Arm: 8, Magic Level +2",prot:[["fire",9]]},
    "Falcon Coif":{st:"Arm: 10, Distance Fighting +2, Shielding +2",prot:[["physical",3],["fire",10]]},
    "Falcon Escutcheon":{st:"Def: 52",prot:[["physical",7],["fire",15]]},
    "Falcon Greaves":{st:"Arm: 10, Skill +3, Distance Fighting +3",prot:[["physical",7],["ice",7]]},
    "Falcon Plate":{st:"Arm: 18, Shielding +4",prot:[["physical",12]]},
    "Falcon Rod":{st:"Magic Level +3",prot:[["energy",8]]},
    "Falcon Sai":{st:"Atk: 43, Def: 20, Fist Fighting +4"},
    "Falcon Shield":{st:"Def: 51",prot:[["physical",6],["fire",10]]},
    "Falcon Wand":{st:"Magic Level +3",prot:[["fire",8]]},
    "Feverbloom Boots":{st:"Arm: 2, Speed +15, Distance Fighting +1",prot:[["ice",7]]},
    "Frostflower Boots":{st:"Arm: 3",prot:[["physical",5],["ice",5]]},
    "Ghost Chestplate":{st:"Arm: 17, Distance Fighting +2",prot:[["physical",3]]},
    "Gill Necklace":{prot:[["physical",15],["poison",10]]},
    "Gnome Armor":{st:"Arm: 17, Distance Fighting +3",prot:[["physical",4],["energy",8]],desc:"Atenção: tem -2% de Ice."},
    "Gnome Helmet":{st:"Arm: 8, Magic Level +2",prot:[["physical",3],["energy",8]],desc:"Atenção: tem -2% de Ice."},
    "Gnome Legs":{st:"Arm: 9, Magic Level +2",prot:[["energy",7]],desc:"Atenção: tem -2% de Ice."},
    "Gnome Shield":{st:"Def: 50, Shielding +2",prot:[["physical",6],["energy",8]],desc:"Atenção: tem -2% de Ice."},
    "Gnomish Footwraps":{st:"Arm: 1, Fist Fighting +2",prot:[["physical",2],["poison",3]]},
    "Hellstalker Visor":{st:"Arm: 10, Distance Fighting +2",prot:[["physical",3],["death",6]],aug:["Strong Ethereal Spear → +3% mana leech"]},
    "Iks Footwraps":{st:"Arm: 2, Fist Fighting +2",prot:[["fire",4]]},
    "Inferniarch Blade":{st:"Atk: 8 + 44 Fire, Def: 31, Sword Fighting +3"},
    "Inferniarch Battleaxe":{st:"Atk: 8 + 44 Fire, Def: 31, Axe Fighting +3"},
    "Inferniarch Claws":{st:"Atk: 43, Def: 21, Fist Fighting +4"},
    "Inferniarch Flail":{st:"Atk: 8 + 44 Death, Def: 31, Club Fighting +3"},
    "Inferniarch Rod":{st:"Magic Level +3, Earth Magic Level +1",prot:[["death",5]]},
    "Inferniarch Wand":{st:"Magic Level +3, Fire Magic Level +1",prot:[["poison",5]]},
    "Jade Legs":{st:"Arm: 5, Fist Fighting +1, Magic Level +1",prot:[["ice",4]]},
    "Jungle Survivor Legs":{st:"Arm: 5, Fist Fighting +1",prot:[["fire",4]]},
    "Legs of Wisdom":{st:"Arm: 4, Fist Fighting +1",prot:[["energy",3]]},
    "Leviathan's Amulet":{prot:[["physical",60],["ice",40]]},
    "Lion Axe":{st:"Atk: 8 + 44 Earth, Def: 31, Axe Fighting +3"},
    "Lion Claws":{st:"Atk: 43, Def: 19, Fist Fighting +4"},
    "Lion Hammer":{st:"Atk: 8 + 44 Earth, Def: 31, Club Fighting +3"},
    "Lion Longsword":{st:"Atk: 8 + 44 Earth, Def: 31, Sword Fighting +3"},
    "Lion Shield":{st:"Def: 51",prot:[["physical",7],["poison",10]]},
    "Lion Spangenhelm":{st:"Arm: 7, Distance Fighting +2",prot:[["physical",3],["poison",5]]},
    "Lion Spellbook":{st:"Def: 32, Magic Level +4",prot:[["physical",3],["ice",7]]},
    "Make-Do Boots":{st:"Arm: 2, Magic Level +1",prot:[["ice",6]]},
    "Makeshift Boots":{st:"Arm: 2, Magic Level +1",prot:[["fire",6]]},
    "Maliceforged Helmet":{st:"Arm: 10, Skill +2",prot:[["physical",3],["death",6]],aug:["Front Sweep → +3% mana leech"]},
    "Mastermind Shield":{st:"Def: 49"},
    "Merudri Battle Mail":{st:"Arm: 10, Fist Fighting +4, Magic Level +1",prot:[["poison",10]],aug:["Flurry of Blows → +3% life leech"],desc:"Atenção: tem -5% de Energy."},
    "Midnight Sarong":{st:"Arm: 8, Magic Level +2",prot:[["ice",7]]},
    "Moon Mirror":{prot:[["death",5]]},
    "Moonsilver Axe":{st:"Atk: 6 + 50 Earth, Def: 33, Axe Fighting +6",desc:"Só level 1000 ou mais."},
    "Moonsilver Battle Visor":{st:"Arm: 14, Skill +4, Magic Level +1",prot:[["physical",8],["fire",10]],aug:["Groundshaker → +12% critical extra damage"],desc:"Só level 800 ou mais."},
    "Moonsilver Channeler":{st:"Magic Level +6, Death Magic Level +1",prot:[["energy",7]],desc:"Só level 1000 ou mais."},
    "Moonsilver Katar":{st:"Atk: 46, Def: 22, Fist Fighting +6, Magic Level +2",desc:"Só level 1000 ou mais."},
    "Moonsilver Nimbus Hat":{st:"Arm: 10, Magic Level +4",prot:[["physical",3],["ice",8]],aug:["Death Echo → +8% critical extra damage"],desc:"Só level 800 ou mais."},
    "Moonsilver Sceptre":{st:"Magic Level +6, Ice Magic Level +1, Healing Magic Level +2",prot:[["poison",7]],desc:"Só level 1000 ou mais."},
    "Moonsilver Spirit Mask":{st:"Arm: 10, Magic Level +4",prot:[["physical",3],["energy",8]],aug:["Forked Glacier → +8% critical extra damage"],desc:"Só level 800 ou mais."},
    "Moonsilver Strike Helm":{st:"Arm: 8, Fist Fighting +4, Magic Level +3",prot:[["physical",5],["poison",8]],aug:["Thousand Fist Blows → +12% critical extra damage","Restore Balance → +10% mean healing"],desc:"Só level 800 ou mais."},
    "Moonsilver Trail Hood":{st:"Arm: 12, Distance Fighting +4, Holy Magic Level +2",prot:[["physical",6],["poison",10]],aug:["Divine Barrage → +8% critical extra damage"],desc:"Só level 800 ou mais."},
    "Mutant Bone Boots":{st:"Arm: 2, Magic Level +1",prot:[["death",3]]},
    "Mutant Bone Kilt":{st:"Arm: 8, Magic Level +2",prot:[["physical",3]]},
    "Mutant Hide Trousers":{st:"Arm: 6, Fist Fighting +2, Magic Level +1",prot:[["physical",2],["poison",5]]},
    "Mutated Skin Armor":{st:"Arm: 17, Distance Fighting +3",prot:[["physical",3],["poison",8]]},
    "Mutated Skin Legs":{st:"Arm: 9, Distance Fighting +2",prot:[["physical",4],["poison",4]]},
    "Mystical Dragon Robe":{st:"Arm: 15, Magic Level +3, Earth Magic Level +1",prot:[["fire",12]],aug:["Terra Wave → +3% life leech"],desc:"Atenção: tem -6% de Ice."},
    "Naga Axe":{st:"Atk: 8 + 44 Energy, Def: 31, Axe Fighting +2"},
    "Naga Katar":{st:"Atk: 43, Def: 21, Fist Fighting +3, Magic Level +1"},
    "Naga Rod":{st:"Magic Level +2, Ice Magic Level +1",prot:[["fire",4]]},
    "Naga Sword":{st:"Atk: 8 + 44 Ice, Def: 31, Sword Fighting +2"},
    "Naga Tanko":{st:"Arm: 10, Fist Fighting +3, Magic Level +2",prot:[["physical",2],["fire",6]]},
    "Naga Wand":{st:"Magic Level +2, Energy Magic Level +1",prot:[["ice",4]]},
    "Norcferatu Bloodstrider":{st:"Arm: 8, Magic Level +2",prot:[["death",4]],aug:["Ultimate Terra Strike → +33% base damage"]},
    "Norcferatu Bonecloak":{st:"Arm: 16, Earth Magic Level +6, Healing Magic Level +3",prot:[["ice",8]],aug:["Ultimate Terra Strike → +14% critical extra damage","Ultimate Terra Strike → +5% critical hit chance"]},
    "Norcferatu Fleshguards":{st:"Arm: 5, Fist Fighting +2",prot:[["death",4]],aug:["Greater Tiger Clash → +2.5% critical hit chance","Greater Tiger Clash → +10% critical extra damage"]},
    "Norcferatu Goretrampers":{st:"Arm: 3, Speed +15",prot:[["physical",5],["poison",5]],aug:["Brutal Strike → +33% base damage"]},
    "Norcferatu Thornwraps":{st:"Arm: 9, Distance Fighting +2",prot:[["physical",4],["death",4]],aug:["Ethereal Spear → +40% base damage","Ethereal Spear → +8% critical extra damage"]},
    "Nunchaku of Destruction":{st:"Atk: 40, Def: 17"},
    "Ornate Legs":{st:"Arm: 8",prot:[["physical",5]]},
    "Ornate Shield":{st:"Def: 47",prot:[["physical",5]]},
    "Pair of Dreamwalkers":{st:"Arm: 2, Magic Level +1",prot:[["poison",8]]},
    "Pair of Soulstalkers":{st:"Arm: 3, Speed +20, Distance Fighting +1",prot:[["physical",5]]},
    "Pair of Soulwalkers":{st:"Arm: 4, Speed +15, Skill +1",prot:[["physical",7],["fire",5]]},
    "Prismatic Armor":{st:"Arm: 15, Speed +15",prot:[["physical",5]]},
    "Prismatic Boots":{st:"Arm: 3, Speed +15",prot:[["death",3]]},
    "Prismatic Legs":{st:"Arm: 8, Distance Fighting +2",prot:[["physical",3]]},
    "Prismatic Necklace":{prot:[["physical",10],["energy",15]]},
    "Refined Stag Shield":{st:"Def: 54, Skill +2",prot:[["physical",5],["ice",12]],aug:["Berserk → +1% critical hit chance"]},
    "Sacred Tree Amulet":{prot:[["physical",60],["poison",40]]},
    "Sanguine Boots":{st:"Arm: 3, Speed +10, Magic Level +2, Death Magic Level +1",prot:[["physical",2],["ice",8]],aug:["Avatar of Storm → -900s cooldown","Hell's Core → +8% critical extra damage","Energy Wave → +8% critical extra damage"]},
    "Sanguine Claws":{st:"Atk: 45, Def: 21, Fist Fighting +4, Magic Level +2"},
    "Sanguine Coil":{st:"Magic Level +4, Fire Magic Level +1, Energy Magic Level +1",prot:[["poison",7]]},
    "Sanguine Cudgel":{st:"Atk: 8 + 46 Death, Def: 32, Club Fighting +4"},
    "Sanguine Galoshes":{st:"Arm: 3, Speed +10, Magic Level +2, Healing Magic Level +1",prot:[["physical",2],["fire",8]],aug:["Avatar of Nature → -900s cooldown","Eternal Winter → +8% critical extra damage","Terra Wave → +8% critical extra damage"]},
    "Sanguine Greaves":{st:"Arm: 11, Distance Fighting +4, Holy Magic Level +1",prot:[["physical",7],["energy",9]],aug:["Avatar of Light → -900s cooldown","Divine Caldera → +8% critical extra damage"]},
    "Sanguine Legs":{st:"Arm: 12, Skill +4",prot:[["physical",9],["death",6]],aug:["Avatar of Steel → -900s cooldown","Fierce Berserk → +8% critical extra damage"]},
    "Sanguine Rod":{st:"Magic Level +4, Ice Magic Level +1, Earth Magic Level +1",prot:[["death",7]]},
    "Sanguine Trousers":{st:"Arm: 6, Fist Fighting +4, Magic Level +2",prot:[["physical",4],["energy",8]],aug:["Avatar of Balance → -900s cooldown","Chained Penance → +8% critical extra damage"]},
    "Scarab Ocarina":{prot:[["poison",2]]},
    "Shockwave Amulet":{prot:[["physical",60],["energy",40]]},
    "Soulbastion":{st:"Def: 55",prot:[["physical",10],["death",10]]},
    "Soulcrusher":{st:"Atk: 6 + 46 Ice, Def: 33, Club Fighting +4"},
    "Soulgarb":{st:"Arm: 11, Fist Fighting +4, Magic Level +2",prot:[["physical",4],["ice",8]]},
    "Soulhexer":{st:"Magic Level +4",prot:[["ice",12]]},
    "Soulkamas":{st:"Atk: 44, Def: 21, Fist Fighting +4, Magic Level +1"},
    "Soulmantle":{st:"Arm: 17, Magic Level +4",prot:[["physical",4]]},
    "Soulshanks":{st:"Arm: 10, Magic Level +3",prot:[["death",10]]},
    "Soulshell":{st:"Arm: 18, Distance Fighting +4",prot:[["physical",3],["fire",15]]},
    "Soulshroud":{st:"Arm: 17, Magic Level +4",prot:[["death",10]]},
    "Soulsoles":{st:"Arm: 2, Speed +20, Fist Fighting +3",prot:[["physical",3],["ice",6]]},
    "Soulstrider":{st:"Arm: 10, Magic Level +3",prot:[["fire",10]]},
    "Soultainter":{st:"Magic Level +4",prot:[["death",12]]},
    "Spiritthorn Armor":{st:"Arm: 20, Skill +4, Damage Reflection +19",prot:[["physical",13]]},
    "Spiritthorn Helmet":{st:"Arm: 12, Skill +4, Damage Reflection +13",prot:[["physical",6],["energy",10]]},
    "Stag Boots":{st:"Arm: 2, Magic Level +1, Earth Magic Level +1",prot:[["energy",8]],aug:["Terra Wave → +6.5% critical extra damage"]},
    "Stag Footwraps":{st:"Arm: 2, Fist Fighting +2",prot:[["physical",2],["death",3]],aug:["Spiritual Outburst → +8% critical extra damage"]},
    "Stag Helmet":{st:"Arm: 8, Magic Level +2, Fire Magic Level +2",prot:[["physical",2],["energy",8]],aug:["Great Fire Wave → +6.5% critical extra damage"]},
    "Stag Legs":{st:"Arm: 10, Skill +3, Shielding +2",prot:[["physical",7],["fire",7]],aug:["Berserk → +10% critical extra damage"]},
    "Stag Plate":{st:"Arm: 17, Distance Fighting +3, Shielding +3",prot:[["physical",3],["ice",8]],aug:["Divine Grenade → +1% critical hit chance"]},
    "Stag Robe":{st:"Arm: 10, Fist Fighting +4",prot:[["physical",4]],aug:["Spiritual Outburst → +1% critical hit chance"]},
    "Stag Scrolls":{st:"Def: 34, Magic Level +5",prot:[["physical",2],["death",5]],aug:["Terra Wave → +1% critical hit chance"]},
    "Stag Shield":{st:"Def: 52",prot:[["physical",5],["ice",10]],aug:["Berserk → +1% critical hit chance"]},
    "Stag Shinguards":{st:"Arm: 2, Speed +10, Distance Fighting +1",prot:[["physical",2],["energy",5]],aug:["Divine Grenade → +8% critical extra damage"]},
    "Stitched Mutant Hide Legs":{st:"Arm: 9, Skill +2",prot:[["physical",5],["poison",5]]},
    "Stoic Iks Boots":{st:"Arm: 2, Speed +15, Distance Fighting +1",prot:[["fire",5]],aug:["Divine Missile → +5% critical extra damage"]},
    "Stoic Iks Casque":{st:"Arm: 8, Distance Fighting +2",prot:[["physical",3],["energy",6]],aug:["Divine Missile → +13% base damage"]},
    "Stoic Iks Chestplate":{st:"Arm: 16, Shielding +3",prot:[["physical",8]],aug:["Intense Wound Cleansing → -24s cooldown"]},
    "Stoic Iks Culet":{st:"Arm: 9, Skill +2",prot:[["physical",4],["energy",2]],aug:["Intense Wound Cleansing → +50% base healing"]},
    "Stoic Iks Faulds":{st:"Arm: 8, Magic Level +2",prot:[["fire",6]],aug:["Great Energy Beam → +7% base damage","Great Death Beam → +7% base damage"]},
    "Stoic Iks Robe":{st:"Arm: 9, Fist Fighting +4",prot:[["physical",2],["energy",5]],aug:["Spirit Mend → +8% base healing"]},
    "Stoic Iks Sandals":{st:"Arm: 2, Magic Level +1",prot:[["ice",6]],aug:["Great Energy Beam → +5% critical extra damage","Great Death Beam → +5% critical extra damage"]},
    "Sun Catcher":{prot:[["fire",5]]},
    "Terra Helmet":{st:"Arm: 9, Skill +2",prot:[["physical",5],["poison",5]]},
    "Tiara of Power":{st:"Arm: 7, Speed +20, faster Regeneration",prot:[["energy",8]]},
    "Unerring Dragon Scale Armor":{st:"Arm: 17, Distance Fighting +3, Holy Magic Level +1",prot:[["energy",10]],aug:["Strong Ethereal Spear → +4% life leech"],desc:"Atenção: tem -5% de Earth."},
    "Winged Boots":{st:"Arm: 2, Speed +15, Distance Fighting +1",prot:[["poison",7]]},
    "Wooden Spellbook":{st:"Def: 26, Magic Level +2",prot:[["poison",5]]},
    "Zaoan Helmet":{st:"Arm: 9",prot:[["physical",5]]}
  };
  function X(n,imb,alt,desc){var c=CAT[n]||{};return I(n,imb?imb.split(' '):0,{st:c.st,prot:c.prot,aug:c.aug,alt:alt,desc:desc||c.desc})}
  function CONJ(colar,extra){return function(o){o.colar=X(colar);o.anel=PRING();o.mochila=I('Moon Backpack');o.extra=X(extra);o.bota=o.bota||VOID_BOOTS();return o}}
  // itens úteis: os da Darklight, com os amuletos e resiliences dos elementos da hunt
  function UTIL(l,mago){var r=l.map(function(n){return /Resilience/.test(n)?I(n,0,{ext:'gif',prot:[[{Physical:'physical',Fire:'fire',Earth:'poison',Energy:'energy',Ice:'ice',Death:'death'}[n.split(' ')[0]],8]]}):X(n)});
    r=UTEIS.filter(function(i){return i.nome==='Stone Skin Amulet'}).concat(r.slice(0,-l.res),UTEIS.filter(function(i){return i.nome==='Prismatic Ring'||i.nome==='Might Ring'}),r.slice(-l.res),UTEIS.slice(-3));return mago?SO_MAGO(r):r}
  function PARA_TODOS(l){return {k:UTIL(l),m:UTIL(l,1)}}
  var AMU=function(res,l){l=l.concat(res.map(function(e){return e+' Resilience'}));l.res=res.length;return PARA_TODOS(l)};
  var MDUAS=function(e,forte){return ['Arma de '+e+(forte?', os monstros dessa hunt são fracos contra ela.':', a que entra melhor nessa hunt.'),DUAS]};
  var CULET='Aumenta 50% a cura do Exura Gran Ico, as vezes salva.';
  var B5,U5;

  // Jaded Roots: Physical 50, Earth 30, Fire 20 (monstros fracos contra Ice, Energy e Holy)
  B5=CONJ('Gill Necklace','Sun Catcher');U5=AMU(['Physical','Earth','Fire'],['Sacred Tree Amulet','Bonfire Amulet','Gill Necklace']);
  var KGELO='Pode usar qualquer arma de uma mão dos elementos ice ou energy.';
  PRESETS['jaded-roots']={
    knight:{
      full:B5({capacete:X('Falcon Coif','epifania void',[X('Moonsilver Battle Visor','void')]),armadura:X('Spiritthorn Armor','earth fire'),calca:X('Stag Legs',0,[X('Sanguine Legs')]),
        escudo:X('Falcon Escutcheon','earth',[X('Soulbastion','earth')]),bota:X('Pair of Soulwalkers','swift',[X('Norcferatu Goretrampers','swift')]),arma:X('Soulcrusher','strike void',[X('Amber Axe','strike void'),X('Amber Sabre','strike void')],KGELO)}),
      custo:B5({capacete:X('Falcon Coif','epifania void'),armadura:X('Falcon Plate','earth fire',[X('Dauntless Dragon Scale Armor','earth fire')]),calca:X('Stitched Mutant Hide Legs',0,[X('Falcon Greaves')]),
        escudo:X('Lion Shield','fire',[X('Falcon Shield','earth')]),bota:X('Norcferatu Goretrampers','swift',[VOID_BOOTS()]),arma:X('Amber Axe','strike void',[X('Amber Sabre','strike void')],KGELO)}),
      mendigo:B5({capacete:X('Crest of the Deep Seas'),armadura:X('Elite Draken Mail','earth fire',[X('Stoic Iks Chestplate','earth fire')]),calca:X('Stoic Iks Culet',0,[X('Ornate Legs')],CULET),
        escudo:X('Ornate Shield','earth'),arma:X('Naga Sword','strike void',[X('Naga Axe','strike void')],KGELO)}),utilitarios:U5.k},
    paladin:{
      full:B5({capacete:X('Alicorn Headguard','precisao void',[X('Moonsilver Trail Hood','precisao void')]),armadura:X('Soulshell','earth vamp',[X('Stag Plate','earth fire')]),calca:X('Sanguine Greaves',0,[X('Falcon Greaves')]),
        escudo:X('Falcon Escutcheon','earth'),bota:X('Pair of Soulstalkers','swift',[X('Winged Boots','swift')]),arma:ROYAL()}),
      custo:B5({capacete:X('Falcon Coif','precisao void'),armadura:X('Ghost Chestplate','earth fire',[X('Mutated Skin Armor','vamp')]),calca:X('Falcon Greaves',0,[X('Mutated Skin Legs')]),
        escudo:X('Falcon Shield','earth',[X('Death Gaze','earth')]),bota:X('Winged Boots','swift',[X('Stoic Iks Boots','swift')]),arma:ROYAL()}),
      mendigo:B5({capacete:X('Zaoan Helmet','void'),armadura:X('Elite Draken Mail','earth fire',[X('Prismatic Armor','earth')]),calca:X('Prismatic Legs',0,[X('Fabulous Legs')]),escudo:X('Mastermind Shield','earth'),arma:ROYAL()}),utilitarios:U5.k},
    druid:{
      full:B5({capacete:X('Falcon Circlet','epifaniaP void',[X('Moonsilver Spirit Mask','epifaniaP void')]),armadura:X('Dwarven Armor','earth fire',[X('Soulshroud','earth fire')]),calca:X('Soulstrider',0,[X('Mutant Bone Kilt')]),
        escudo:X('Eldritch Tome','earth',[X('Lion Spellbook','earth')]),bota:X('Sanguine Galoshes','swift',[X('Pair of Dreamwalkers','swift')]),arma:X('Amber Rod','strike epifaniaP',[X('Moonsilver Sceptre','strike epifaniaP')])}),
      custo:B5({capacete:X('Falcon Circlet','epifaniaP void',[X('Eldritch Hood','void')]),armadura:X('Elven Mail','earth fire vamp',[X('Dwarven Armor','earth fire')]),calca:X('Mutant Bone Kilt'),
        escudo:X('Lion Spellbook','earth',[X('Eldritch Tome','earth')]),bota:X('Pair of Dreamwalkers','swift',[VOID_BOOTS()]),arma:X('Amber Rod','strike epifaniaP',[X('Naga Rod','strike epifaniaP')])}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','earth fire'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','fire'),arma:X('Deepling Ceremonial Dagger','strike epifaniaP')}),utilitarios:U5.m},
    sorcerer:{
      full:B5({capacete:X('Arcanomancer Regalia','epifaniaP void',[X('Falcon Circlet','epifaniaP void')]),armadura:X('Soulmantle','earth fire'),calca:X('Stoic Iks Faulds',0,[X('Soulshanks')]),
        escudo:X('Lion Spellbook','earth',[X('Arcanomancer Folio','earth')]),bota:X('Makeshift Boots','swift',[X('Pair of Dreamwalkers','swift')]),arma:X('Sanguine Coil','strike epifaniaP',[X('Falcon Wand','strike epifaniaP')])}),
      custo:B5({capacete:X('Falcon Circlet','epifaniaP void',[X('Tiara of Power')]),armadura:X('Dwarven Armor','earth fire',[X('Elven Mail','earth fire vamp')]),calca:X('Stoic Iks Faulds'),
        escudo:X('Lion Spellbook','earth'),bota:X('Pair of Dreamwalkers','swift',[X('Makeshift Boots','swift')]),arma:X('Falcon Wand','strike epifaniaP')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','earth fire'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','fire'),arma:X('Deepling Ceremonial Dagger','strike epifaniaP')}),utilitarios:U5.m},
    monk:{
      full:B5({capacete:X('Ethereal Coned Hat','punho void',[X('Moonsilver Strike Helm','punho void')]),armadura:X('Stag Robe','earth fire',[X('Soulgarb','earth fire')]),calca:X('Sanguine Trousers'),
        bota:X('Soulsoles','swift',[X('Iks Footwraps','swift')]),arma:X('Soulkamas','strike void vamp',[X('Moonsilver Katar','strike void vamp')],MDUAS('Energy',1))}),
      custo:B5({capacete:X('Demon Mengu','punho void'),armadura:X('Naga Tanko','earth vamp',[X('Merudri Battle Mail','fire vamp')]),calca:X('Mutant Hide Trousers',0,[X('Jungle Survivor Legs')]),
        bota:X('Iks Footwraps','swift',[X('Gnomish Footwraps','swift')]),arma:X('Lion Claws','strike void',[X('Inferniarch Claws','strike void')],MDUAS('Energy',1))}),
      mendigo:B5({capacete:X('Dark Vision Bandana','punho void'),armadura:X('Dwarven Armor','earth fire',[X('Blue Robe','earth fire')]),calca:X('Jungle Survivor Legs',0,[X('Dwarven Legs')]),
        arma:X('Eldritch Crescent Moon Spade','strike void',0,MDUAS('Energy',1))}),utilitarios:U5.k}
  };

  // Putrefactory: Physical 50, Death 25, Ice 25 + defesa de Earth por causa do totem (monstros fracos contra Holy, Earth e Fire).
  // O escudo (um espaço) leva Earth, a armadura leva Death e Ice.
  B5=CONJ('Gill Necklace','Moon Mirror');U5=AMU(['Physical','Death','Ice','Earth'],["Leviathan's Amulet",'Sacred Tree Amulet','Gill Necklace']);
  PRESETS['putrefactory']={
    knight:{
      full:B5({capacete:X('Spiritthorn Helmet','epifania void',[X('Antler-Horn Helmet','epifania void')]),armadura:X('Spiritthorn Armor','death ice'),calca:X('Sanguine Legs',0,[X('Falcon Greaves')]),
        escudo:X('Soulbastion','earth',[X('Refined Stag Shield','earth')]),bota:X('Pair of Soulwalkers','swift',[X('Frostflower Boots','swift')]),arma:SANGUINE()}),
      custo:B5({capacete:X('Antler-Horn Helmet','epifania void'),armadura:X('Falcon Plate','death ice',[X('Dauntless Dragon Scale Armor','death ice')]),calca:X('Falcon Greaves'),
        escudo:X('Stag Shield','earth',[X('Lion Shield','ice')]),bota:X('Frostflower Boots','swift',[VOID_BOOTS()]),arma:SANGUINE()}),
      mendigo:B5({capacete:X('Crest of the Deep Seas'),armadura:X('Elite Draken Mail','death ice',[X('Stoic Iks Chestplate','death ice')]),calca:X('Stoic Iks Culet',0,[X('Ornate Legs')],CULET),
        escudo:X('Ornate Shield','earth'),arma:SANGUINE()}),utilitarios:U5.k},
    paladin:{
      full:B5({capacete:X('Alicorn Headguard','precisao void',[X('Moonsilver Trail Hood','precisao void')]),armadura:X('Stag Plate','death earth',[X('Soulshell','death ice')]),calca:X('Sanguine Greaves',0,[X('Falcon Greaves')]),
        escudo:X('Falcon Escutcheon','earth'),bota:X('Pair of Soulstalkers','swift',[X('Feverbloom Boots','swift')]),arma:ROYAL()}),
      custo:B5({capacete:X('Hellstalker Visor','void',[X('Stoic Iks Casque','precisao void')]),armadura:X('Mutated Skin Armor','death ice',[X('Ghost Chestplate','death ice')]),calca:X('Falcon Greaves',0,[X('Norcferatu Thornwraps')]),
        escudo:X('Falcon Shield','earth',[X('Death Gaze','earth')]),bota:X('Feverbloom Boots','swift',[X('Winged Boots','swift')]),arma:ROYAL()}),
      mendigo:B5({capacete:X('Zaoan Helmet','void'),armadura:X('Elite Draken Mail','death ice',[X('Prismatic Armor','death')]),calca:X('Prismatic Legs'),escudo:X('Mastermind Shield','earth'),arma:ROYAL()}),utilitarios:U5.k},
    druid:{
      full:B5({capacete:X('Arboreal Crown','epifaniaP void',[X('Moonsilver Spirit Mask','epifaniaP void')]),armadura:X('Soulshroud','ice earth',[X('Dwarven Armor','death ice')]),calca:X('Midnight Sarong',0,[X('Mutant Bone Kilt')]),
        escudo:X('Lion Spellbook','earth',[X('Stag Scrolls','earth')]),bota:X('Pair of Dreamwalkers','swift',[X('Make-Do Boots','swift')]),arma:X('Sanguine Rod','strike epifaniaP',[X('Soulhexer','strike epifaniaP')])}),
      custo:B5({capacete:X('Demonfang Mask','epifaniaP void',[X('Tiara of Power')]),armadura:X('Elven Mail','death ice earth',[X('Norcferatu Bonecloak','death')]),calca:X('Midnight Sarong',0,[X('Norcferatu Bloodstrider')]),
        escudo:X('Lion Spellbook','earth'),bota:X('Make-Do Boots','swift',[X('Pair of Dreamwalkers','swift')]),arma:X('Inferniarch Rod','strike void')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','death ice'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','death'),arma:X('Deepling Ceremonial Dagger','strike epifaniaP')}),utilitarios:U5.m},
    sorcerer:{
      full:B5({capacete:X('Dreadfire Headpiece','epifaniaP void',[X('Moonsilver Nimbus Hat','epifaniaP void')]),armadura:X('Soulmantle','death ice'),calca:X('Soulshanks',0,[X('Dawnfire Pantaloons')]),
        escudo:X('Lion Spellbook','earth',[X('Arcanomancer Folio','earth')]),bota:X('Sanguine Boots','swift',[X('Pair of Dreamwalkers','swift')]),arma:X('Soultainter','strike epifaniaP',[X('Amber Wand','strike epifaniaP')])}),
      custo:B5({capacete:X('Eldritch Cowl','void',[X('Tiara of Power')]),armadura:X('Elven Mail','death ice earth',[X('Dwarven Armor','death ice')]),calca:X('Dawnfire Pantaloons'),
        escudo:X('Lion Spellbook','earth'),bota:X('Stoic Iks Sandals','swift',[X('Pair of Dreamwalkers','swift')]),arma:X('Amber Wand','strike epifaniaP')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','death ice'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','death'),arma:X('Naga Wand','strike epifaniaP')}),utilitarios:U5.m},
    monk:{
      full:B5({capacete:X('Demon Mengu','punho void',[X('Moonsilver Strike Helm','punho void')]),armadura:X('Soulgarb','death earth',[X('Stag Robe','death ice')]),calca:X('Sanguine Trousers'),
        bota:X('Soulsoles','swift',[X('Stag Footwraps','swift')]),arma:X('Sanguine Claws','strike void vamp',0,MDUAS('Earth',1))}),
      custo:B5({capacete:X('Demon Mengu','punho void'),armadura:X('Merudri Battle Mail','death ice',[X('Stoic Iks Robe','death ice')]),calca:X('Mutant Hide Trousers',0,[X('Jade Legs')]),
        bota:X('Stag Footwraps','swift',[X('Gnomish Footwraps','swift')]),arma:X('Naga Katar','strike void',[X('Cobra Bo','strike void')],MDUAS('Earth',1))}),
      mendigo:B5({capacete:X('Dark Vision Bandana','punho void'),armadura:X('Dwarven Armor','death ice',[X('Blue Robe','death ice')]),calca:X('Dwarven Legs',0,[X('Norcferatu Fleshguards')]),
        arma:X('Bambus Jo','strike void',0,MDUAS('Earth',1))}),utilitarios:U5.k}
  };

  // Gnomprona Vagão 1: Physical 50, Death 25, Earth 25 (monstros fracos contra Holy, Physical, Ice e Energy)
  B5=CONJ('Gill Necklace','Moon Mirror');U5=AMU(['Physical','Death','Earth'],['Sacred Tree Amulet','Gill Necklace']);
  PRESETS['monster-graveyard']={
    knight:{
      full:B5({capacete:X('Spiritthorn Helmet','epifania void',[X('Moonsilver Battle Visor','void')]),armadura:X('Spiritthorn Armor','death earth'),calca:X('Sanguine Legs'),
        escudo:X('Soulbastion','earth',[X('Lion Shield','death')]),bota:X('Pair of Soulwalkers','swift',[X('Norcferatu Goretrampers','swift')]),arma:X('Soulcrusher','strike void',[X('Amber Axe','strike void'),X('Amber Sabre','strike void')],KGELO)}),
      custo:B5({capacete:X('Maliceforged Helmet','void',[X('Terra Helmet','void')]),armadura:X('Falcon Plate','death earth',[X('Dauntless Dragon Scale Armor','death earth')]),calca:X('Stitched Mutant Hide Legs',0,[X('Falcon Greaves')]),
        escudo:X('Lion Shield','death',[X('Falcon Shield','earth')]),bota:X('Norcferatu Goretrampers','swift',[VOID_BOOTS()]),arma:X('Amber Axe','strike void',[X('Amber Sabre','strike void')],KGELO)}),
      mendigo:B5({capacete:X('Crest of the Deep Seas'),armadura:X('Elite Draken Mail','death earth',[X('Stoic Iks Chestplate','death earth')]),calca:X('Stoic Iks Culet',0,[X('Ornate Legs')],CULET),
        escudo:X('Ornate Shield','earth'),arma:X('Naga Sword','strike void',[X('Naga Axe','strike void')],KGELO)}),utilitarios:U5.k},
    paladin:{
      full:B5({capacete:X('Alicorn Headguard','precisao void',[X('Moonsilver Trail Hood','precisao void')]),armadura:X('Soulshell','death earth',[X('Stag Plate','death earth')]),calca:X('Sanguine Greaves',0,[X('Falcon Greaves')]),
        escudo:X('Falcon Escutcheon','earth'),bota:X('Pair of Soulstalkers','swift',[X('Winged Boots','swift')]),arma:ROYAL()}),
      custo:B5({capacete:X('Hellstalker Visor','void',[X('Lion Spangenhelm','precisao void')]),armadura:X('Mutated Skin Armor','death vamp',[X('Ghost Chestplate','death earth')]),calca:X('Falcon Greaves',0,[X('Mutated Skin Legs')]),
        escudo:X('Falcon Shield','earth',[X('Death Gaze','earth')]),bota:X('Winged Boots','swift',[X('Prismatic Boots','swift')]),arma:ROYAL()}),
      mendigo:B5({capacete:X('Zaoan Helmet','void'),armadura:X('Elite Draken Mail','death earth',[X('Prismatic Armor','death')]),calca:X('Prismatic Legs'),escudo:X('Mastermind Shield','earth'),arma:ROYAL()}),utilitarios:U5.k},
    druid:{
      full:B5({capacete:X('Demonfang Mask','epifaniaP void',[X('Moonsilver Spirit Mask','epifaniaP void')]),armadura:X('Soulshroud','earth vamp',[X('Dwarven Armor','death earth')]),calca:X('Mutant Bone Kilt',0,[X('Norcferatu Bloodstrider')]),
        escudo:X('Stag Scrolls','earth',[X('Lion Spellbook','earth')]),bota:X('Pair of Dreamwalkers','swift',[X('Sanguine Galoshes','swift')]),arma:X('Sanguine Rod','strike epifaniaP',[X('Moonsilver Sceptre','strike epifaniaP')])}),
      custo:B5({capacete:X('Eldritch Hood','void',[X('Tiara of Power')]),armadura:X('Elven Mail','death earth vamp',[X('Bear Skin','death')]),calca:X('Mutant Bone Kilt'),
        escudo:X('Lion Spellbook','earth'),bota:X('Pair of Dreamwalkers','swift',[X('Mutant Bone Boots','swift')]),arma:X('Inferniarch Rod','strike void')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','death earth'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','death'),arma:X('Deepling Ceremonial Dagger','strike epifaniaP')}),utilitarios:U5.m},
    sorcerer:{
      full:B5({capacete:X('Arcanomancer Regalia','epifaniaP void',[X('Moonsilver Nimbus Hat','epifaniaP void')]),armadura:X('Soulmantle','death earth'),calca:X('Soulshanks',0,[X('Dawnfire Pantaloons')]),
        escudo:X('Lion Spellbook','earth',[X('Arcanomancer Folio','earth')]),bota:X('Pair of Dreamwalkers','swift',[X('Sanguine Boots','swift')]),arma:X('Soultainter','strike epifaniaP',[X('Sanguine Coil','strike epifaniaP')])}),
      custo:B5({capacete:X('Dreadfire Headpiece','epifaniaP void',[X('Tiara of Power')]),armadura:X('Dwarven Armor','death earth',[X('Elven Mail','death earth vamp')]),calca:X('Dawnfire Pantaloons'),
        escudo:X('Lion Spellbook','earth'),bota:X('Pair of Dreamwalkers','swift'),arma:X('Inferniarch Wand','strike void')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','death earth'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','death'),arma:X('Deepling Ceremonial Dagger','strike epifaniaP')}),utilitarios:U5.m},
    monk:{
      full:B5({capacete:X('Ethereal Coned Hat','punho void',[X('Moonsilver Strike Helm','punho void')]),armadura:X('Stag Robe','death earth',[X('Soulgarb','death earth')]),calca:X('Sanguine Trousers'),
        bota:X('Soulsoles','swift',[X('Stag Footwraps','swift')]),arma:X('Crypt Strike','strike void vamp',[X('Soulkamas','strike void vamp')],MDUAS('Physical',1))}),
      custo:B5({capacete:X('Demon Mengu','punho void'),armadura:X('Merudri Battle Mail','death vamp',[X('Stoic Iks Robe','death earth')]),calca:X('Mutant Hide Trousers',0,[X('Norcferatu Fleshguards')]),
        bota:X('Stag Footwraps','swift',[X('Gnomish Footwraps','swift')]),arma:X('Falcon Sai','strike void',[X('Amber Kusarigama','strike void')],MDUAS('Physical',1))}),
      mendigo:B5({capacete:X('Dark Vision Bandana','punho void'),armadura:X('Dwarven Armor','death earth',[X('Blue Robe','death earth')]),calca:X('Dwarven Legs',0,[X('Norcferatu Fleshguards')]),
        arma:X('Nunchaku of Destruction','strike void vamp',0,MDUAS('Physical',1))}),utilitarios:U5.k}
  };

  // Gnomprona Vagão 2: Physical 50, Energy 30, Earth 20 (monstros fracos contra Ice e Death)
  B5=CONJ('Prismatic Necklace','Scarab Ocarina');U5=AMU(['Physical','Energy','Earth'],['Shockwave Amulet','Sacred Tree Amulet','Prismatic Necklace']);
  var KGELOMORTE='Pode usar qualquer arma de uma mão dos elementos ice ou death.';
  PRESETS['crystal-enigma']={
    knight:{
      full:B5({capacete:X('Spiritthorn Helmet','epifania void'),armadura:X('Spiritthorn Armor','energy earth'),calca:X('Sanguine Legs'),
        escudo:X('Soulbastion','energy',[X('Lion Shield','energy')]),bota:VOID_BOOTS([X('Pair of Soulwalkers','swift')]),arma:X('Soulcrusher','strike void',[X('Sanguine Cudgel','strike void'),X('Amber Axe','strike void')],KGELOMORTE)}),
      custo:B5({capacete:X('Terra Helmet','void',[X('Falcon Coif','epifania void')]),armadura:X('Falcon Plate','energy earth',[X('Dauntless Dragon Scale Armor','energy earth')]),calca:X('Falcon Greaves',0,[X('Stitched Mutant Hide Legs')]),
        escudo:X('Lion Shield','energy'),arma:X('Amber Axe','strike void',[X('Inferniarch Flail','strike void')],KGELOMORTE)}),
      mendigo:B5({capacete:X('Crest of the Deep Seas'),armadura:X('Elite Draken Mail','energy earth',[X('Stoic Iks Chestplate','energy earth')]),calca:X('Stoic Iks Culet',0,[X('Ornate Legs')],CULET),
        escudo:X('Gnome Shield','earth',[X('Ornate Shield','energy')]),arma:X('Naga Sword','strike void',[X('Cobra Axe','strike void')],KGELOMORTE)}),utilitarios:U5.k},
    paladin:{
      full:B5({capacete:X('Alicorn Headguard','precisao void',[X('Moonsilver Trail Hood','precisao void')]),armadura:X('Soulshell','energy earth',[X('Stag Plate','energy earth')]),calca:X('Sanguine Greaves'),
        escudo:X('Falcon Escutcheon','energy'),bota:VOID_BOOTS([X('Pair of Soulstalkers','swift')]),arma:ROYAL()}),
      custo:B5({capacete:X('Stoic Iks Casque','precisao void',[X('Lion Spangenhelm','precisao void')]),armadura:X('Mutated Skin Armor','energy vamp',[X('Gnome Armor','earth vamp')]),calca:X('Falcon Greaves',0,[X('Mutated Skin Legs')]),
        escudo:X('Falcon Shield','energy',[X('Death Gaze','energy')]),bota:VOID_BOOTS([X('Stag Shinguards','swift')]),arma:ROYAL()}),
      mendigo:B5({capacete:X('Zaoan Helmet','void'),armadura:X('Elite Draken Mail','energy earth',[X('Prismatic Armor','energy')]),calca:X('Prismatic Legs',0,[X('Bast Legs')]),escudo:X('Mastermind Shield','energy',[X('Gnome Shield','earth')]),arma:ROYAL()}),utilitarios:U5.k},
    druid:{
      full:B5({capacete:X('Tiara of Power',0,[X('Moonsilver Spirit Mask','epifaniaP void')]),armadura:X('Dwarven Armor','energy earth',[X('Soulshroud','energy earth')]),calca:X('Mutant Bone Kilt',0,[X('Gnome Legs')]),
        escudo:X('Lion Spellbook','energy',[X('Arboreal Tome','earth')]),bota:VOID_BOOTS([X('Stag Boots','swift')]),arma:X('Energized Limb','strike epifaniaP',[X('Falcon Rod','strike epifaniaP')])}),
      custo:B5({capacete:X('Tiara of Power',0,[X('Gnome Helmet','epifaniaP void')]),armadura:X('Elven Mail','energy earth vamp',[X('Bear Skin','energy')]),calca:X('Gnome Legs',0,[X('Mutant Bone Kilt')]),
        escudo:X('Lion Spellbook','energy'),arma:X('Energized Limb','strike epifaniaP')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','energy earth'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','energy'),arma:X('Energized Limb','strike epifaniaP')}),utilitarios:U5.m},
    sorcerer:{
      full:B5({capacete:X('Stag Helmet','epifaniaP void',[X('Arcanomancer Regalia','epifaniaP void')]),armadura:X('Soulmantle','energy earth'),calca:X('Dawnfire Pantaloons',0,[X('Gnome Legs')]),
        escudo:X('Lion Spellbook','energy',[X('Arcanomancer Folio','energy')]),bota:VOID_BOOTS([X('Sanguine Boots','swift')]),arma:X('Energized Limb','strike epifaniaP',[X('Moonsilver Channeler','strike epifaniaP')])}),
      custo:B5({capacete:X('Gnome Helmet','epifaniaP void',[X('Tiara of Power')]),armadura:X('Dwarven Armor','energy earth',[X('Elven Mail','energy earth vamp')]),calca:X('Gnome Legs'),
        escudo:X('Lion Spellbook','energy'),arma:X('Energized Limb','strike epifaniaP')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','energy earth'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','energy'),arma:X('Energized Limb','strike epifaniaP')}),utilitarios:U5.m},
    monk:{
      full:B5({capacete:X('Ethereal Coned Hat','punho void',[X('Moonsilver Strike Helm','punho void')]),armadura:X('Stag Robe','energy earth',[X('Soulgarb','energy earth')]),calca:X('Sanguine Trousers'),
        bota:VOID_BOOTS([X('Soulsoles','swift')]),arma:X('Sanguine Claws','strike void vamp',0,MDUAS('Earth'))}),
      custo:B5({capacete:X('Demon Mengu','punho void'),armadura:X('Stoic Iks Robe','earth vamp',[X('Naga Tanko','energy earth')]),calca:X('Mutant Hide Trousers'),
        bota:VOID_BOOTS([X('Eldritch Monk Boots','swift')]),arma:X('Naga Katar','strike void',[X('Cobra Bo','strike void')],MDUAS('Earth'))}),
      mendigo:B5({capacete:X('Dark Vision Bandana','punho void'),armadura:X('Dwarven Armor','energy earth',[X('Blue Robe','energy earth')]),calca:X('Dwarven Legs',0,[X('Legs of Wisdom')]),
        arma:X('Bambus Jo','strike void',0,MDUAS('Earth'))}),utilitarios:U5.k}
  };

  // Gnomprona Vagão 3: Physical 50, Energy 30, Fire 20 (monstros fracos contra Earth, Ice, Holy e Death)
  B5=CONJ('Prismatic Necklace','Sun Catcher');U5=AMU(['Physical','Energy','Fire'],['Shockwave Amulet','Bonfire Amulet','Prismatic Necklace']);
  var KTERRA='Pode usar qualquer arma de uma mão dos elementos earth ou death.';
  PRESETS['sparkling-pools']={
    knight:{
      full:B5({capacete:X('Spiritthorn Helmet','epifania void',[X('Moonsilver Battle Visor','void')]),armadura:X('Spiritthorn Armor','energy fire'),calca:X('Stag Legs',0,[X('Sanguine Legs')]),
        escudo:X('Falcon Escutcheon','energy',[X('Soulbastion','energy')]),bota:VOID_BOOTS([X('Pair of Soulwalkers','swift')]),arma:X('Sanguine Cudgel','strike void',[X('Moonsilver Axe','strike void'),X('Lion Longsword','strike void')],KTERRA)}),
      custo:B5({capacete:X('Falcon Coif','epifania void'),armadura:X('Falcon Plate','energy fire',[X('Dauntless Dragon Scale Armor','energy fire')]),calca:X('Falcon Greaves',0,[X('Fabulous Legs')]),
        escudo:X('Falcon Shield','energy'),arma:X('Lion Longsword','strike void',[X('Lion Axe','strike void'),X('Lion Hammer','strike void')],KTERRA)}),
      mendigo:B5({capacete:X('Crest of the Deep Seas'),armadura:X('Elite Draken Mail','energy fire',[X('Stoic Iks Chestplate','energy fire')]),calca:X('Stoic Iks Culet',0,[X('Ornate Legs')],CULET),
        escudo:X('Gnome Shield','fire',[X('Ornate Shield','energy')]),arma:X('Lion Longsword','strike void',[X('Lion Axe','strike void'),X('Lion Hammer','strike void')],KTERRA)}),utilitarios:U5.k},
    paladin:{
      full:B5({capacete:X('Alicorn Headguard','precisao void',[X('Falcon Coif','precisao void')]),armadura:X('Soulshell','energy vamp',[X('Stag Plate','energy fire')]),calca:X('Sanguine Greaves'),
        escudo:X('Falcon Escutcheon','energy'),bota:VOID_BOOTS([X('Pair of Soulstalkers','swift')]),arma:ROYAL()}),
      custo:B5({capacete:X('Falcon Coif','precisao void',[X('Stoic Iks Casque','precisao void')]),armadura:X('Ghost Chestplate','energy fire',[X('Unerring Dragon Scale Armor','fire vamp')]),calca:X('Falcon Greaves',0,[X('Fabulous Legs')]),
        escudo:X('Falcon Shield','energy',[X('Death Gaze','energy')]),bota:VOID_BOOTS([X('Stag Shinguards','swift')]),arma:ROYAL()}),
      mendigo:B5({capacete:X('Zaoan Helmet','void'),armadura:X('Elite Draken Mail','energy fire',[X('Prismatic Armor','energy')]),calca:X('Prismatic Legs',0,[X('Bast Legs')]),escudo:X('Mastermind Shield','energy',[X('Gnome Shield','fire')]),arma:ROYAL()}),utilitarios:U5.k},
    druid:{
      full:B5({capacete:X('Falcon Circlet','epifaniaP void',[X('Moonsilver Spirit Mask','epifaniaP void')]),armadura:X('Dwarven Armor','energy fire',[X('Soulshroud','energy fire')]),calca:X('Soulstrider',0,[X('Gnome Legs')]),
        escudo:X('Eldritch Tome','energy',[X('Arboreal Tome','fire')]),bota:VOID_BOOTS([X('Sanguine Galoshes','swift')]),arma:X('Energized Limb','strike epifaniaP',[X('Crypt Jaw','strike epifaniaP')])}),
      custo:B5({capacete:X('Tiara of Power',0,[X('Falcon Circlet','epifaniaP void')]),armadura:X('Elven Mail','energy fire vamp',[X('Mystical Dragon Robe','energy')]),calca:X('Gnome Legs',0,[X('Mutant Bone Kilt')]),
        escudo:X('Lion Spellbook','energy',[X('Eldritch Tome','energy')]),arma:X('Energized Limb','strike epifaniaP')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','energy fire'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','energy'),arma:X('Energized Limb','strike epifaniaP')}),utilitarios:U5.m},
    sorcerer:{
      full:B5({capacete:X('Stag Helmet','epifaniaP void',[X('Falcon Circlet','epifaniaP void')]),armadura:X('Soulmantle','energy fire',[X('Dawnfire Sherwani','energy')]),calca:X('Stoic Iks Faulds',0,[X('Gnome Legs')]),
        escudo:X('Lion Spellbook','energy',[X('Arcanomancer Folio','energy')]),bota:VOID_BOOTS([X('Makeshift Boots','swift')]),arma:X('Energized Limb','strike epifaniaP',[X('Falcon Wand','strike epifaniaP')])}),
      custo:B5({capacete:X('Gnome Helmet','epifaniaP void',[X('Tiara of Power')]),armadura:X('Dwarven Armor','energy fire',[X('Elven Mail','energy fire vamp')]),calca:X('Gnome Legs',0,[X('Stoic Iks Faulds')]),
        escudo:X('Lion Spellbook','energy'),arma:X('Energized Limb','strike epifaniaP')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','energy fire'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','energy'),arma:X('Energized Limb','strike epifaniaP')}),utilitarios:U5.m},
    monk:{
      full:B5({capacete:X('Ethereal Coned Hat','punho void',[X('Moonsilver Strike Helm','punho void')]),armadura:X('Stag Robe','energy fire',[X('Soulgarb','energy fire')]),calca:X('Sanguine Trousers'),
        bota:VOID_BOOTS([X('Soulsoles','swift')]),arma:X('Sanguine Claws','strike void vamp',0,MDUAS('Earth',1))}),
      custo:B5({capacete:X('Demon Mengu','punho void'),armadura:X('Naga Tanko','energy vamp',[X('Stoic Iks Robe','fire vamp')]),calca:X('Mutant Hide Trousers',0,[X('Jungle Survivor Legs')]),
        bota:VOID_BOOTS([X('Eldritch Monk Boots','swift')]),arma:X('Naga Katar','strike void',[X('Cobra Bo','strike void')],MDUAS('Earth',1))}),
      mendigo:B5({capacete:X('Dark Vision Bandana','punho void'),armadura:X('Dwarven Armor','energy fire',[X('Blue Robe','energy fire')]),calca:X('Dwarven Legs',0,[X('Jungle Survivor Legs')]),
        arma:X('Bambus Jo','strike void',0,MDUAS('Earth',1))}),utilitarios:U5.k}
  };

  // Ebb and Flow (Soul War): Physical 50, Ice 30, Earth 20 (monstros fracos contra Fire e Energy; não bater de Ice nem Earth).
  // Item de um espaço leva Ice primeiro; se já protege Ice, leva Earth.
  B5=CONJ('Gill Necklace','Conch Shell Horn');U5=AMU(['Physical','Ice','Earth'],["Leviathan's Amulet",'Sacred Tree Amulet','Gill Necklace']);
  var KFOGO='Pode usar qualquer arma de uma mão dos elementos fire ou energy. Não use ice nem earth.';
  var KSANG=function(alt){var a=SANGUINE();a.desc=KFOGO;a.alt=alt;return a};
  PRESETS['ebb-and-flow']={
    knight:{
      full:B5({capacete:X('Spiritthorn Helmet','epifania void',[X('Antler-Horn Helmet','epifania void')]),armadura:X('Spiritthorn Armor','ice earth'),calca:X('Sanguine Legs',0,[X('Falcon Greaves')]),
        escudo:X('Soulbastion','ice',[X('Refined Stag Shield','earth')]),bota:X('Pair of Soulwalkers','swift',[X('Frostflower Boots','swift')]),arma:KSANG()}),
      custo:B5({capacete:X('Antler-Horn Helmet','epifania void'),armadura:X('Falcon Plate','ice earth',[X('Dauntless Dragon Scale Armor','ice earth')]),calca:X('Falcon Greaves'),
        escudo:X('Stag Shield','earth',[X('Lion Shield','ice')]),bota:X('Frostflower Boots','swift',[VOID_BOOTS()]),arma:X('Inferniarch Blade','strike void',[X('Inferniarch Battleaxe','strike void'),X('Amber Sabre','strike void')],KFOGO)}),
      mendigo:B5({capacete:X('Crest of the Deep Seas'),armadura:X('Elite Draken Mail','ice earth',[X('Stoic Iks Chestplate','ice earth')]),calca:X('Stoic Iks Culet',0,[X('Ornate Legs')],CULET),
        escudo:X('Ornate Shield','ice'),arma:X('Naga Axe','strike void',0,KFOGO)}),utilitarios:U5.k},
    paladin:{
      full:B5({capacete:X('Alicorn Headguard','precisao void',[X('Moonsilver Trail Hood','precisao void')]),armadura:X('Stag Plate','earth vamp',[X('Soulshell','ice earth')]),calca:X('Sanguine Greaves',0,[X('Falcon Greaves')]),
        escudo:X('Falcon Escutcheon','ice'),bota:X('Pair of Soulstalkers','swift',[X('Feverbloom Boots','swift')]),arma:ROYAL()}),
      custo:B5({capacete:X('Lion Spangenhelm','precisao void',[X('Falcon Coif','precisao void')]),armadura:X('Mutated Skin Armor','ice vamp',[X('Ghost Chestplate','ice earth')]),calca:X('Falcon Greaves',0,[X('Mutated Skin Legs')]),
        escudo:X('Falcon Shield','ice',[X('Death Gaze','ice')]),bota:X('Feverbloom Boots','swift',[X('Winged Boots','swift')]),arma:ROYAL()}),
      mendigo:B5({capacete:X('Zaoan Helmet','void'),armadura:X('Elite Draken Mail','ice earth',[X('Prismatic Armor','ice')]),calca:X('Prismatic Legs'),escudo:X('Mastermind Shield','ice'),arma:ROYAL()}),utilitarios:U5.k},
    druid:{
      full:B5({capacete:X('Arboreal Crown','epifaniaP void',[X('Moonsilver Spirit Mask','epifaniaP void')]),armadura:X('Dwarven Armor','ice earth',[X('Soulshroud','ice earth')]),calca:X('Midnight Sarong',0,[X('Mutant Bone Kilt')]),
        escudo:X('Lion Spellbook','earth',[X('Arboreal Tome','ice')]),bota:X('Make-Do Boots','swift',[X('Pair of Dreamwalkers','swift')]),arma:X('Soulhexer','strike epifaniaP',[X('Moonsilver Sceptre','strike epifaniaP')])}),
      custo:B5({capacete:X('Eldritch Hood','void',[X('Tiara of Power')]),armadura:X('Elven Mail','ice earth vamp',[X('Norcferatu Bonecloak','earth')]),calca:X('Midnight Sarong'),
        escudo:X('Lion Spellbook','earth'),bota:X('Make-Do Boots','swift',[X('Pair of Dreamwalkers','swift')]),arma:X('Deepling Ceremonial Dagger','strike epifaniaP')}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','ice earth'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','ice'),arma:X('Deepling Ceremonial Dagger','strike epifaniaP')}),utilitarios:U5.m},
    sorcerer:{
      full:B5({capacete:X('Stag Helmet','epifaniaP void',[X('Moonsilver Nimbus Hat','epifaniaP void')]),armadura:X('Soulmantle','ice earth'),calca:X('Dawnfire Pantaloons',0,[X('Soulshanks')]),
        escudo:X('Lion Spellbook','earth',[X('Arcanomancer Folio','ice')]),bota:X('Sanguine Boots','swift',[X('Pair of Dreamwalkers','swift')]),arma:X('Sanguine Coil','strike epifaniaP',[X('Amber Wand','strike epifaniaP')])}),
      custo:B5({capacete:X('Eldritch Cowl','void',[X('Tiara of Power')]),armadura:X('Dwarven Armor','ice earth',[X('Elven Mail','ice earth vamp')]),calca:X('Dawnfire Pantaloons'),
        escudo:X('Lion Spellbook','earth'),bota:X('Stoic Iks Sandals','swift',[X('Pair of Dreamwalkers','swift')]),arma:X('Amber Wand','strike epifaniaP',[X('Inferniarch Wand','strike void')])}),
      mendigo:B5({capacete:X('Tiara of Power'),armadura:X('Blue Robe','ice earth'),calca:X('Dwarven Legs'),escudo:X('Wooden Spellbook','ice'),arma:X('Naga Wand','strike epifaniaP')}),utilitarios:U5.m},
    monk:{
      full:B5({capacete:X('Ethereal Coned Hat','punho void',[X('Moonsilver Strike Helm','punho void')]),armadura:X('Soulgarb','earth vamp',[X('Stag Robe','ice earth')]),calca:X('Sanguine Trousers'),
        bota:X('Soulsoles','swift',[X('Gnomish Footwraps','swift')]),arma:X('Soulkamas','strike void vamp',[X('Moonsilver Katar','strike void vamp')],MDUAS('Energy'))}),
      custo:B5({capacete:X('Demon Mengu','punho void'),armadura:X('Merudri Battle Mail','ice vamp',[X('Stoic Iks Robe','ice earth')]),calca:X('Mutant Hide Trousers',0,[X('Jade Legs')]),
        bota:X('Gnomish Footwraps','swift',[VOID_BOOTS()]),arma:X('Lion Claws','strike void',[X('Inferniarch Claws','strike void')],MDUAS('Energy'))}),
      mendigo:B5({capacete:X('Dark Vision Bandana','punho void'),armadura:X('Dwarven Armor','ice earth',[X('Blue Robe','ice earth')]),calca:X('Dwarven Legs',0,[X('Jade Legs')]),
        arma:X('Eldritch Crescent Moon Spade','strike void',0,MDUAS('Energy'))}),utilitarios:U5.k}
  };

  // Imbuements de proteção que combinam com o dano de cada hunt
  var IMB={energia:['Cloud Fabric','Proteção contra energia'],fogo:['Dragon Hide','Proteção contra fogo'],terra:['Snake Skin','Proteção contra terra'],morte:['Lich Shroud','Proteção contra morte']};

  // textos repetidos das hunts: level mínimo e notas de cada vocação (as da hunt entram depois da montaria)
  // só as hunts da Rotten Blood têm o aviso de level mínimo (pedido do BNH em 24/12)
  function LV(n){return ['Só entre nessa hunt se seu personagem for no mínimo level '+n+', caso você for abaixo você irá tomar muito mais dano.']}
  function NOTAS(hunt,mago){ // mago: notas só de druid e sorcerer
    var mana='Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.';
    var v={knight:['Corra sempre utilizando a magia Utamo Tempo.','Quando ficar trapado, utilize o Exori Scu sempre que possível.'],paladin:['Use o Utamo Tempo San pra fugir de trap: dá 80% de speed por 10 segundos e você continua atacando, só que com 30% menos dano.'],druid:(mago||[]).concat(mana),sorcerer:(mago||[]).concat(mana),monk:['Deixe a Virtue of Sustain (Utura Tio) ligada, ela aumenta suas curas.']};
    Object.keys(v).forEach(function(k){v[k]=['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.'].concat(hunt,v[k])});return v;
  }

  var H=[
  {id:'darklight-core',nome:'Darklight Core',gif:'darklight-source',monstro:'Darklight Source',grupo:'Rotten Blood',
   protecoes:[['physical','Physical',50],['energy','Energy',30],['ice','Ice',20]],
   atencao:['Só entre nessa hunt se seu personagem for no mínimo level 800, caso você for abaixo você irá tomar muito mais dano.'],
   batem:[['Físico','50%'],['Energia','50%'],['Agony','Darkfield']],
   batemObs:'O Darkfield (campo escuro) dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Só sai com Destroy Field.',
   imb:['energia'],
   fraco:[['Fogo',115],['Terra',113],['Físico',105]],forte:[['Energia',53],['Gelo',66],['Morte',98],['Sagrado',98]],
   notas:{
     knight:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Corra sempre utilizando a magia Utamo Tempo.','Quando ficar trapado, utilize o Exori Scu sempre que possível.'],
     druid:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.'],
     paladin:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Use o Utamo Tempo San pra fugir de trap: dá 80% de speed por 10 segundos e você continua atacando, só que com 30% menos dano.'],
     sorcerer:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.'],
     monk:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Deixe a Virtue of Sustain (Utura Tio) ligada, ela aumenta suas curas.']},
   // [nome, life, gif, Prey de DEF (1), charm (imagem mapa/charms/<charm>.gif)]
   monstros:[['Darklight Source',31550,'darklight-source',0,'Wound'],['Darklight Matter',30150,'darklight-matter',1,'Enflame'],['Darklight Striker',29700,'darklight-striker',1,'Poison'],['Walking Pillar',38000,'walking-pillar',1,'Dodge']]},

  {id:'gloom-pillars',nome:'Gloom Pillars',gif:'wandering-pillar',monstro:'Wandering Pillar',grupo:'Rotten Blood',
   protecoes:[['physical','Physical',50],['holy','Holy',30],['fire','Fire',20]],
   atencao:['Só entre nessa hunt se seu personagem for no mínimo level 800, caso você for abaixo você irá tomar muito mais dano.'],
   notas:{
     knight:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Corra sempre utilizando a magia Utamo Tempo.','Quando ficar trapado, utilize o Exori Scu sempre que possível.'],
     paladin:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Use o Utamo Tempo San pra fugir de trap: dá 80% de speed por 10 segundos e você continua atacando, só que com 30% menos dano.'],
     druid:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.'],
     sorcerer:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.'],
     monk:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Deixe a Virtue of Sustain (Utura Tio) ligada, ela aumenta suas curas.']},
   monstros:[['Wandering Pillar',37000,'wandering-pillar',1,'Dodge'],['Darklight Construct',32200,'darklight-construct',1,'Curse'],['Converter',29600,'converter',1,'Wound'],['Darklight Emitter',27500,'darklight-emitter',0,'Zap']]},

  {id:'jaded-roots',nome:'Jaded Roots',gif:'bloated-man-maggot',monstro:'Bloated Man-Maggot',grupo:'Rotten Blood',
   protecoes:[['physical','Physical',50],['poison','Earth',30],['fire','Fire',20]],
   atencao:LV(800),
   notas:NOTAS(['Quando um monstro morre pode nascer um Decaying Totem no lugar. Não dá pra matar: ele solta 4 anéis de dano, cada um maior que o outro, e some. Saia de perto assim que ele aparecer.']),
   monstros:[['Bloated Man-Maggot',31700,'bloated-man-maggot',1,'Dodge'],['Sopping Corpus',33400,'sopping-corpus',0,'Zap'],['Mycobiontic Beetle',30200,'mycobiontic-beetle',1,'Freeze'],['Oozing Corpus',28700,'oozing-corpus',1,'Divine Wrath']]},

  {id:'putrefactory',nome:'Putrefactory',gif:'rotten-man-maggot',monstro:'Rotten Man-Maggot',grupo:'Rotten Blood',
   protecoes:[['physical','Physical',50],['death','Death',25],['ice','Ice',25]],
   atencao:LV(800),
   notas:NOTAS(['Use sempre proteção de Earth também: os Radicular Totems soltam ondas de Earth que podem passar de 6 mil de dano.','O totem solta uma onda curta, depois uma longa pro mesmo lado, e gira em sentido horário. Magic Wall bloqueia a onda.','Evite matar os monstros perto do totem, o dano dele aumenta a cada morte.']),
   monstros:[['Rotten Man-Maggot',31100,'rotten-man-maggot',1,'Dodge'],['Sopping Carcass',32700,'sopping-carcass',1,'Poison'],['Meandering Mushroom',29100,'meandering-mushroom',0,'Enflame'],['Oozing Carcass',27500,'oozing-carcass',1,'Divine Wrath']]},

  {id:'monster-graveyard',nome:'Gnomprona Vagão 1',sub:'Monster Graveyard',gif:'undertaker',monstro:'Undertaker',grupo:'Gnomprona',
   protecoes:[['physical','Physical',50],['death','Death',25],['poison','Earth',25]],
   notas:NOTAS(['Um dos monstros dessa hunt pode te prender no lugar (rooted). Não fique longe do time.']),
   monstros:[['Undertaker',20100,'undertaker',1,'Dodge'],['Sulphider',21000,'sulphider',1,'Freeze'],['Nighthunter',19200,'nighthunter',1,'Wound'],['Sulphur Spouter',19000,'sulphur-spouter',0,'Divine Wrath'],['Stalking Stalk',17100,'stalking-stalk',0,'Zap']]},

  {id:'crystal-enigma',nome:'Gnomprona Vagão 2',sub:'Crystal Enigma',gif:'noxious-ripptor',monstro:'Noxious Ripptor',grupo:'Gnomprona',
   protecoes:[['physical','Physical',50],['energy','Energy',30],['poison','Earth',20]],
   notas:NOTAS(['O Shrieking Cry-Stal dá medo (fear): você perde o controle do personagem e sai correndo. Cuidado pra não puxar mais monstros.']),
   monstros:[['Noxious Ripptor',22700,'noxious-ripptor',1,'Dodge'],['Shrieking Cry-Stal',20650,'shrieking-cry-stal',0,'Poison'],['Mantosaurus',19400,'mantosaurus',1,'Freeze'],['Mercurial Menace',18500,'mercurial-menace',1,'Zap'],['Headpecker',16300,'headpecker',0,'Curse']]},

  {id:'sparkling-pools',nome:'Gnomprona Vagão 3',sub:'Sparkling Pools',gif:'hulking-prehemoth',monstro:'Hulking Prehemoth',grupo:'Gnomprona',
   protecoes:[['physical','Physical',50],['energy','Energy',30],['fire','Fire',20]],
   notas:NOTAS(['O Gore Horn às vezes te prende no lugar (rooted). Não fique longe do time.','O Hulking Prehemoth joga pedra, ele te acerta de longe.']),
   monstros:[['Hulking Prehemoth',20700,'hulking-prehemoth',1,'Dodge'],['Emerald Tortoise',22300,'emerald-tortoise',1,'Poison'],['Gore Horn',20620,'gore-horn',0,'Enflame'],['Sabretooth',17300,'sabretooth',1,'Wound'],['Gorerilla',16850,'gorerilla',0,'Freeze']]},

  {id:'ebb-and-flow',nome:'Ebb and Flow',gif:'bony-sea-devil',monstro:'Bony Sea Devil',grupo:'Soul War',
   protecoes:[['physical','Physical',50],['ice','Ice',30],['poison','Earth',20]],
   notas:NOTAS(['Os monstros dessa hunt dão medo (fear): seu personagem sai correndo sozinho e você não consegue usar magia até passar. Não tem como curar, então deixe a vida e a mana sempre cheias.','A maré sobe e desce a cada 2 minutos. Fique de olho no tempo pra não ficar preso longe do time.'],
     ['Tomou Fear? Use na hora uma Magic Shield Potion pra ativar o Magic Shield. Com Fear não dá pra soltar o Utamo Vita, mas a potion funciona normalmente e pode salvar sua vida.']),
   monstros:[['Bony Sea Devil',24000,'bony-sea-devil',1,'Dodge'],['Capricious Phantom',30000,'capricious-phantom',1,'Wound'],['Turbulent Elemental',28000,'turbulent-elemental',1,'Enflame']]}
  ];

  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function fmt(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}

  var ELN={physical:'Physical',fire:'Fire',poison:'Earth',energy:'Energy',ice:'Ice',holy:'Holy',death:'Death'};
  function dica(it){
    var im=(it.imbuements||[]).map(function(k){return IMBU[k]&&!IMBU_TXT[k]?'<i><img src="'+(IMBU_IMG[k]||'mapa/elementos/imbue-'+k+'.png')+'?v=2" alt="">'+esc(IMBU[k])+'</i>':'<i class="txt">'+esc(IMBU[k]||k)+'</i>'}).join('');
    var pr=(it.prot||[]).map(function(e){return '<i><img class="el" src="mapa/elementos/'+e[0]+'.png?v=2" alt="">'+esc(e[2]||ELN[e[0]])+' <b>+'+e[1]+'%</b></i>'}).join('');
    var ag=(it.aug||[]).map(function(t){return '<i class="txt">'+esc(t)+'</i>'}).join('');
    var ds=[].concat(it.desc||[]).map(function(t){return '<small>'+esc(t)+'</small>'}).join('');
    // opções secundárias: imagem do item + nome + ícones dos imbuements
    if(it.alt&&it.alt.length)ds+='<em class="gh-alt"><span class="gh-im-tit">Opção secundária:</span>'+it.alt.map(function(a,i){return (i?'<span class="gh-alt-ou">ou</span>':'')+'<span class="gh-alt-it"><img class="gh-alt-img" src="'+esc(a.img)+'" alt=""><span class="gh-alt-txt"><b>'+esc(a.nome)+'</b>'+(a.st?'<span class="gh-alt-st">'+esc(a.st)+'</span>':'')+(a.prot||[]).map(function(e){return '<span class="gh-alt-imb"><img class="el" src="mapa/elementos/'+e[0]+'.png?v=2" alt="">'+esc(e[2]||ELN[e[0]])+' <b>+'+e[1]+'%</b></span>'}).join('')+(a.aug&&a.aug.length?'<span class="gh-alt-st">Augments: '+a.aug.map(esc).join('; ')+'</span>':'')+(a.desc?'<span class="gh-alt-st">'+esc(a.desc)+'</span>':'')+(a.imbuements||[]).map(function(k){return '<span class="gh-alt-imb'+(IMBU_TXT[k]?' txt">':'"><img src="'+(IMBU_IMG[k]||'mapa/elementos/imbue-'+k+'.png')+'?v=2" alt="">')+esc(IMBU[k]||k)+'</span>'}).join('')+'</span></span>'}).join('')+'</em>';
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
    var tabs=VOC.map(function(v,i){return '<button type="button" role="tab" class="gh-voc" data-voc="'+v[0]+'" aria-selected="'+(i?'false':'true')+'"><canvas width="104" height="104" data-gw-of="'+v[0]+'" aria-hidden="true"></canvas>'+v[1]+'</button>'}).join('');
    var presets=VOC.map(function(v){
      var pv=(PRESETS[h.id]||{})[v[0]]||{};
      return '<div class="gh-presets" data-vbloco data-voc="'+v[0]+'"'+(v[0]==='knight'?'':' hidden')+'>'+TIPOS.map(function(t){
        return '<div class="gh-preset" data-preset="'+h.id+'-'+v[0]+'-'+t[0]+'"><h4 class="gh-preset-tit">'+t[1]+'</h4>'+janela(pv[t[0]])+'</div>';
      }).join('')+(pv.utilitarios?'<div class="gh-util"><h4 class="gh-preset-tit">Itens úteis</h4><div class="gh-opc-slots">'+pv.utilitarios.map(function(it){return item(it)}).join('')+'</div></div>':'')+'</div>';
    }).join('');
    var batem=(h.batem||[]).map(function(e){return '<span class="gh-chip bate">'+esc(e[0])+(e[1]?' <b>'+esc(e[1])+'</b>':'')+'</span>'}).join('');
    function chips(a,c){return a.map(function(e){return '<span class="gh-chip '+c+'">'+esc(e[0])+' <b>'+e[1]+'%</b></span>'}).join('')}
    var mon=h.monstros.map(function(m,i){var g=m[2]||(i?'':h.gif),def=m[3],ch=m[4];return '<li class="'+(i?'':'gh-principal ')+(g?'com-gif':'')+'">'+(g?'<img src="mapa/'+g+'.gif" alt="" loading="lazy">':'')+'<b>'+esc(m[0])+(def?'<span class="gh-prey" title="Coloque a Prey de defesa neste monstro">Prey de DEF</span>':'')+'</b>'+(ch?'<span class="gh-charm" title="Charm: '+esc(ch)+'"><img src="mapa/charms/'+ch.toLowerCase().replace(/ /g,'-')+'.gif" alt=""><span><small>Charm</small>'+esc(ch)+'</span></span>':'')+'<span class="gh-life">'+fmt(m[1])+' <small>de Life</small></span></li>'}).join('');
    var notas=h.notas?VOC.map(function(v){var n=h.notas[v[0]];return n?'<ul class="gh-avisos" data-vbloco data-voc="'+v[0]+'"'+(v[0]==='knight'?'':' hidden')+'>'+n.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul>':''}).join(''):'';
    return '<section class="bloco pagina gh-pagina" id="pvp-h-'+h.id+'" aria-labelledby="gh-tit-'+h.id+'"><div class="wrap">'+
      topo(h)+
      '<div class="gh-seletor"><span class="gh-rot">Escolha a sua vocação</span><div class="gh-vocs" role="tablist">'+tabs+'</div></div>'+
      (h.atencao?'<div class="gh-atencao"><h3 class="gh-h3">Atenção</h3><ul class="gh-avisos">'+h.atencao.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul></div>':'')+
      '<div class="gh-sec"><div class="gh-h3-linha"><h3 class="gh-h3">Presets</h3><span class="gh-h3-dica">Passe o mouse em cima do item para ver informações úteis.</span></div>'+presets+'</div>'+
      '<div class="gh-sec"><h3 class="gh-h3">Proteções:</h3><div class="gh-card">'+(h.protecoes?'<div class="gh-prots">'+h.protecoes.map(function(e){return '<div class="gh-prot"><img src="mapa/elementos/'+e[0]+'.png?v=2" alt="">'+(e[2]?'<b>'+e[2]+'%</b><span>'+esc(e[1])+'</span>':'<b>'+esc(e[1])+'</b>')+'</div>'}).join('')+'</div>':'<div class="gh-chips">'+batem+'</div><p class="gh-obs">'+esc(h.batemObs)+'</p>')+'</div></div>'+
      '<div class="gh-sec"><h3 class="gh-h3">Monstros</h3><ul class="gh-mons">'+mon+'</ul></div>'+
      (notas?'<div class="gh-sec"><h3 class="gh-h3">Notas</h3>'+notas+'</div>':'')+
      '</div></section>';
  }

  var grade=document.getElementById('gh-grade'),base=document.getElementById('pvp-presets');
  if(!grade||!base)return;
  grade.innerHTML=H.map(botao).join('');
  base.insertAdjacentHTML('afterend',H.map(pagina).join(''));

  // a dica nunca sai da caixa do meio nem do topo da tela (itens da ponta e celular)
  function ajustar(ev){
    var sl=ev.target.closest&&ev.target.closest('.gh-slot.tem');if(!sl)return;
    var d=sl.querySelector('.gh-dica'),cx=sl.closest('.gh-pagina');if(!d||!cx||(ev.type==='mouseover'&&ev.relatedTarget&&sl.contains(ev.relatedTarget)))return;
    d.style.marginLeft=d.style.marginBottom='';
    var r=d.getBoundingClientRect(),c=cx.getBoundingClientRect(),e=Math.max(c.left,0)+8,dr=Math.min(c.right,document.documentElement.clientWidth)-8;
    if(!r.width)return;
    d.style.marginLeft=(r.left<e?e-r.left:r.right>dr?dr-r.right:0)+'px';
    if(r.top<8)d.style.marginBottom=(r.top-8)+'px';
  }
  document.addEventListener('mouseover',ajustar);document.addEventListener('focusin',ajustar);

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
