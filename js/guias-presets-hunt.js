// Guia "Como correr hunt?" (Guias > Como correr hunt?). As 5 vocações desde 24/12;
// hunt sem preset pronto (sem PRESETS[id]) mostra só "Em breve".
// Monta os 7 botões da página #pvp-presets e as 7 páginas de guia (#pvp-h-<hunt>).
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
     druid:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.'],
     paladin:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Use o Utamo Tempo San pra fugir de trap: dá 80% de speed por 10 segundos e você continua atacando, só que com 30% menos dano.'],
     sorcerer:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.'],
     monk:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','O Darkfield dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, e não tem defesa. Tome cuidado pra não pisar nos fields.','As Darklight Matters são monstros Ranged, use e abuse disso pra sair de traps e se movimentar na hunt.','Deixe a Virtue of Sustain (Utura Tio) ligada, ela aumenta suas curas.','A TibiaWiki não recomenda a Darklight Core pra Monk. Se for, vá com cuidado redobrado e sempre em team.']},
   // [nome, life, gif, Prey de DEF (1), charm (imagem mapa/charms/<charm>.gif)]
   monstros:[['Darklight Source',31550,'darklight-source',0,'Wound'],['Darklight Matter',30150,'darklight-matter',1,'Enflame'],['Darklight Striker',29700,'darklight-striker',1,'Poison'],['Walking Pillar',38000,'walking-pillar',1,'Dodge']]},

  {id:'gloom-pillars',nome:'Gloom Pillars',gif:'wandering-pillar',monstro:'Wandering Pillar',grupo:'Rotten Blood',
   protecoes:[['physical','Physical',50],['holy','Holy',30],['fire','Fire',20]],
   atencao:['Só entre nessa hunt se seu personagem for no mínimo level 800, caso você for abaixo você irá tomar muito mais dano.'],
   protObs:'A hunt dá em média essa porcentagem de dano elemental, e vem um pouco de Earth junto. Os monstros são fracos contra Physical, Death e Energy.',
   notas:{
     knight:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Corra sempre utilizando a magia Utamo Tempo.','Quando ficar trapado, utilize o Exori Scu sempre que possível.'],
     paladin:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Use o Utamo Tempo San pra fugir de trap: dá 80% de speed por 10 segundos e você continua atacando, só que com 30% menos dano.'],
     druid:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.'],
     sorcerer:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Controle sua mana, deixe ela sempre full pra você tankar um HS na mecânica. Caso tiver com a mana baixa, jogue safe até recuperar a mana.'],
     monk:['Sempre use montaria, vai te dar +10 de speed e dependendo do set que você tiver usando vai fazer muita diferença.','Você vai acumulando Dark Energy na hunt. Com 100 cargas sai uma explosão de Agony que pula pros jogadores perto e fica mais forte a cada pulo. Fique de olho nas cargas e não ande colado no time.','Os Converters são monstros Ranged, use isso pra sair de traps e se movimentar na hunt.','Deixe a Virtue of Sustain (Utura Tio) ligada, ela aumenta suas curas.','A TibiaWiki não recomenda a Gloom Pillars pra Monk. Se for, vá com cuidado redobrado e sempre em team.']},
   monstros:[['Wandering Pillar',37000,'wandering-pillar',1,'Dodge'],['Darklight Construct',32200,'darklight-construct',1,'Curse'],['Converter',29600,'converter',1,'Wound'],['Darklight Emitter',27500,'darklight-emitter',0,'Zap']]},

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
    var tabs=VOC.map(function(v,i){return '<button type="button" role="tab" class="gh-voc" data-voc="'+v[0]+'" aria-selected="'+(i?'false':'true')+'">'+v[1]+'</button>'}).join('');
    var presets=VOC.map(function(v){
      var pv=(PRESETS[h.id]||{})[v[0]]||{};
      return '<div class="gh-presets" data-vbloco data-voc="'+v[0]+'"'+(v[0]==='knight'?'':' hidden')+'>'+TIPOS.map(function(t){
        return '<div class="gh-preset" data-preset="'+h.id+'-'+v[0]+'-'+t[0]+'"><h4 class="gh-preset-tit">'+t[1]+'</h4>'+janela(pv[t[0]])+'</div>';
      }).join('')+(pv.utilitarios?'<div class="gh-util"><h4 class="gh-preset-tit">Itens úteis</h4><div class="gh-opc-slots">'+pv.utilitarios.map(function(it){return item(it)}).join('')+'</div></div>':'')+'</div>';
    }).join('');
    var batem=(h.batem||[]).map(function(e){return '<span class="gh-chip bate">'+esc(e[0])+(e[1]?' <b>'+esc(e[1])+'</b>':'')+'</span>'}).join('');
    function chips(a,c){return a.map(function(e){return '<span class="gh-chip '+c+'">'+esc(e[0])+' <b>'+e[1]+'%</b></span>'}).join('')}
    var mon=h.monstros.map(function(m,i){var g=m[2]||(i?'':h.gif),def=m[3],ch=m[4];return '<li class="'+(i?'':'gh-principal ')+(g?'com-gif':'')+'">'+(g?'<img src="mapa/'+g+'.gif" alt="" loading="lazy">':'')+'<b>'+esc(m[0])+(def?'<span class="gh-prey" title="Coloque a Prey de defesa neste monstro">Prey de DEF</span>':'')+'</b>'+(ch?'<span class="gh-charm" title="Charm: '+esc(ch)+'"><img src="mapa/charms/'+ch.toLowerCase()+'.gif" alt=""><span><small>Charm</small>'+esc(ch)+'</span></span>':'')+'<span class="gh-life">'+fmt(m[1])+' <small>de Life</small></span></li>'}).join('');
    var notas=h.notas?VOC.map(function(v){var n=h.notas[v[0]];return n?'<ul class="gh-avisos" data-vbloco data-voc="'+v[0]+'"'+(v[0]==='knight'?'':' hidden')+'>'+n.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul>':''}).join(''):'';
    return '<section class="bloco pagina gh-pagina" id="pvp-h-'+h.id+'" aria-labelledby="gh-tit-'+h.id+'"><div class="wrap">'+
      topo(h)+
      '<div class="gh-seletor"><span class="gh-rot">Escolha a sua vocação</span><div class="gh-vocs" role="tablist">'+tabs+'</div></div>'+
      (h.atencao?'<div class="gh-atencao"><h3 class="gh-h3">Atenção</h3><ul class="gh-avisos">'+h.atencao.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul></div>':'')+
      '<div class="gh-sec"><div class="gh-h3-linha"><h3 class="gh-h3">Presets</h3><span class="gh-h3-dica">Passe o mouse em cima do item para ver informações úteis.</span></div>'+presets+'</div>'+
      '<div class="gh-sec"><h3 class="gh-h3">Proteções:</h3><div class="gh-card">'+(h.protecoes?'<div class="gh-prots">'+h.protecoes.map(function(e){return '<div class="gh-prot"><img src="mapa/elementos/'+e[0]+'.png?v=2" alt="">'+(e[2]?'<b>'+e[2]+'%</b><span>'+esc(e[1])+'</span>':'<b>'+esc(e[1])+'</b>')+'</div>'}).join('')+'</div><p class="gh-obs gh-prot-obs">'+esc(h.protObs||'')+'</p>':'<div class="gh-chips">'+batem+'</div><p class="gh-obs">'+esc(h.batemObs)+'</p>')+'</div></div>'+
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
