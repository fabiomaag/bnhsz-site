// Guias "Presets para correr hunt" (Guias > PvP > Presets para correr hunt).
// Monta os 7 botões da página #pvp-presets e as 7 páginas de guia (#pvp-h-...),
// cada uma com seletor de vocação e espaço vazio para o preset de cada vocação.
// Para colocar o set de uma vocação depois: preencha PRESETS['<hunt>']['<vocacao>'] com o endereço da imagem.
(function(){
  var VOC=[['knight','Knight'],['paladin','Paladin'],['druid','Druid'],['sorcerer','Sorcerer'],['monk','Monk']];
  // imagens dos sets (vazio por enquanto: o espaço aparece sem nada dentro)
  var PRESETS={};

  // ---- partes que se repetem ----
  var RB={ // Rotten Blood (4 áreas)
    regiao:'Uma das 4 áreas do Rotten Blood Quest (entrada em Issavi). Nível recomendado: 1000+. Dificuldade: extrema.',
    charges:'Cada 20 segundos dentro da área dá 1 Rotten Charge (aparece perto do seu nome). Com 100 você entra na sala do mini boss.',
    taints:'Cuidado com os Taints (1 por mini boss morto): com 1 taint um bicho de perto pode trocar de lugar com você; com 2 nasce Bloodjaw onde um bicho morre; com 3 os bichos podem te prender (rooted); com 4 você toma 14% a mais de dano. No PvP, taint alto = risco de ficar preso ou ser puxado pro meio dos bichos.'
  };
  var GN={ // Gnomprona (vagões)
    regiao:'Área da Primal Ordeal Quest, na Gnomprona. Você chega pelos vagões. Nível recomendado: 600+.',
    hazard:'Quanto maior o Hazard escolhido, mais fortes ficam os bichos. Em dia de guerra, baixe o Hazard: menos dano dos bichos = mais vida sobrando pra fugir.'
  };

  var H=[
  {id:'darklight-core',nome:'Darklight Core',gif:'darklight-source',monstro:'Darklight Source',wiki:'Darklight_Core',grupo:'Rotten Blood',
   resumo:'A área mais perigosa do Rotten Blood: os bichos soltam campos escuros que tiram vida sem defesa.',
   caract:[RB.regiao,'Mini boss da área: Vemiath (dano de energia).',RB.charges+' Aqui você ganha charges usando Yellow Darklight Matter (do Darklight Source, +3) e Unstable Darklight Matter (do Darklight Matter e do Darklight Striker, +1) no Darklight Pore. Os Darklight Obelisks dão +15.',RB.taints],
   monstros:[['Darklight Source','O bicho do botão. Toma mais dano de físico, terra e fogo (110%) e resiste a energia (45%) e gelo (60%).'],['Darklight Matter','Solta Unstable Darklight Matter (charge).'],['Darklight Striker','Também solta Unstable Darklight Matter.'],['Walking Pillar','Aparece no meio do respawn.']],
   ataques:'Os bichos batem com dano físico e de energia. O pior é o Darkfield: campo escuro que cai embaixo de você (1 quadrado ou uma cruz 3x3) e dá Agony: 2% da sua vida máxima por segundo, por 11 segundos, sem nenhuma redução.',
   fraco:[['Fogo',115],['Terra',113],['Físico',105]],forte:[['Energia',53],['Gelo',66],['Morte',98],['Sagrado',98]],
   perigos:['Darkfield não sai com Magic Wall nem Wild Growth: só com Destroy Field (ou some sozinho depois de 70 segundos).','Agony ignora defesa, Stone Skin e Might Ring: a única saída é sair de cima do campo ou destruir ele.','Jogadores de nível alto morrem bastante aqui. Lure grande é arriscado.'],
   respawn:['Deixe a runa Destroy Field numa tecla de atalho: você vai usar toda hora.','Mate os bichos fora dos campos escuros e ande sempre por chão limpo.','Puxe poucos bichos de cada vez: cada um a mais é mais campo escuro no chão.'],
   pvp:{posicao:['Lute em chão limpo e deixe o inimigo vir até você por cima dos campos escuros.','Quem está parado em cima de Darkfield perde vida sem defesa: mire em quem ficou preso nos campos.','Não lute no meio do respawn: os bichos jogam campo embaixo de você enquanto o inimigo bate.'],
     fuga:['Antes de correr, olhe o chão: fugir por cima de campo escuro é o jeito mais rápido de morrer aqui.','Use Destroy Field na sua frente para abrir caminho, não atrás.','Se o inimigo chegou com muita gente, saia da área: lutar aqui dá vantagem pra quem tem mais vida.'],
     corredor:['Corredor cheio de campo escuro vira armadilha: se fecharem a saída com Magic Wall, você fica em cima do campo.','Passe pelos trechos estreitos só com o caminho limpo na frente.'],
     encurralado:['Não deixe os bichos entre você e a saída.','Fique sempre com uma rota de fuga sem campo escuro.']}},

  {id:'gloom-pillars',nome:'Gloom Pillars',gif:'wandering-pillar',monstro:'Wandering Pillar',wiki:'Gloom_Pillars',grupo:'Rotten Blood',
   resumo:'Pilares e construções de Darklight com muita vida e uma explosão de energia que pula de jogador em jogador.',
   caract:[RB.regiao,'Mini boss da área: Chagorz (dano de energia).',RB.charges+' Aqui você ganha charges usando o Darklight Obsidian Axe (do Darklight Construct) no Basalt Pillar (+3). Os Darklight Obelisks dão +15.',RB.taints],
   monstros:[['Wandering Pillar','O bicho do botão. 37.000 de vida, 23.200 de experiência. Bate de perto. Toma mais dano de físico e morte (115%) e energia (110%); resiste a sagrado (50%) e fogo (40%).'],['Darklight Construct','32.200 de vida, 22.050 de experiência. Toma mais dano de morte (120%) e físico (115%); resiste a fogo (45%) e sagrado (60%).'],['Darklight Emitter','Faz parte do respawn.'],['Converter','Faz parte do respawn.']],
   ataques:'Quando o seu contador de charges chega em 100, sai uma explosão de energia de uns 3 mil de dano. Se tiver gente perto, ela pula para até 4 jogadores, e cada pulo bate mais forte.',
   fraco:[['Físico',116],['Energia',109],['Morte',115]],forte:[['Fogo',55],['Sagrado',50]],
   perigos:['A explosão das 100 charges pula de jogador em jogador: fique longe dos outros quando o contador estiver perto de 100.','Os bichos têm muita vida: luta demorada no meio do respawn gasta muita poção.'],
   respawn:['Separe o time quando o contador de alguém estiver chegando em 100.','Use os elementos certos: físico, morte e energia. Fogo e sagrado quase não entram.'],
   pvp:{posicao:['Fique espalhado do seu time: a explosão de energia pune grupo colado.','Se o inimigo vier colado em você com o contador em 100, a explosão também pode pegar nele.','Bata em quem está no meio dos pilares: eles têm muita vida e seguram o inimigo no lugar.'],
     fuga:['Fuja pelo caminho que você já limpou: pilar vivo no caminho trava a passagem.','Não corra em fila com o seu time: um encostado no outro é a explosão pulando em todos.'],
     corredor:['Os bichos são grandes e lentos de matar: um corredor com dois pilares vira parede.','Antes de entrar num trecho estreito, veja se dá para voltar por outro lado.'],
     encurralado:['Nunca fique entre pilares vivos e o inimigo.','Olhe o seu contador de charges antes de entrar numa briga.']}},

  {id:'jaded-roots',nome:'Jaded Roots',gif:'bloated-man-maggot',monstro:'Bloated Man-Maggot',wiki:'Jaded_Roots',grupo:'Rotten Blood',
   resumo:'Área de corpos e larvas com espaços grandes, onde totens nascem dos bichos mortos e soltam anéis de dano.',
   caract:[RB.regiao,'Mini boss da área: Murcion (dano de morte).',RB.charges+' Aqui você ganha charges usando Organic Acid (do Oozing Corpus) no Small Spore Reservoir (+1). Os Large Spore Reservoirs dão +15.',RB.taints],
   monstros:[['Bloated Man-Maggot','O bicho do botão. 31.700 de vida, 21.570 de experiência.'],['Sopping Corpus','33.400 de vida, 22.465 de experiência.'],['Mycobiontic Beetle','30.200 de vida, 21.175 de experiência.'],['Oozing Corpus','28.700 de vida, 20.600 de experiência. Solta o Organic Acid (charge).']],
   ataques:'Os bichos batem com dano de terra, físico e fogo. Quando um bicho morre, pode nascer um Decaying Totem no lugar: ele não morre, solta 4 anéis seguidos que vão abrindo e depois some.',
   fraco:[['Gelo',115],['Energia',115],['Sagrado',106]],forte:[['Terra',53],['Físico',65],['Fogo',74]],
   perigos:['O Decaying Totem nasce onde o bicho morreu: saia de perto do corpo logo depois do último golpe.','Os anéis do totem vão abrindo: quanto mais longe do totem, mais tempo você tem.'],
   respawn:['Áreas grandes deixam puxar muitos bichos, mas cada morte pode virar totem.','Mate os bichos num canto e saia andando para longe dos corpos.'],
   pvp:{posicao:['Use os totens a seu favor: puxe o inimigo para perto dos bichos que estão quase morrendo.','Na área aberta, quem tem mais alcance leva vantagem: knight e monk precisam encurtar a distância rápido.','Não fique parado em cima dos corpos: o totem nasce ali.'],
     fuga:['Na área grande dá para correr em círculo: use isso para segurar o inimigo longe.','Fuja para longe dos totens, nunca no meio dos anéis.'],
     corredor:['Os espaços abertos são bons para fugir, mas ruins para se esconder: o inimigo te vê de longe.','Quando o caminho estreitar, passe rápido e não pare para lutar.'],
     encurralado:['Cuidado ao fugir para um canto vazio: em área aberta o inimigo te cerca por todos os lados.','Tenha sempre dois caminhos de saída.']}},

  {id:'putrefactory',nome:'Putrefactory',gif:'rotten-man-maggot',monstro:'Rotten Man-Maggot',wiki:'Putrefactory',grupo:'Rotten Blood',
   resumo:'Área de carcaças e cogumelos, com totens de raiz que giram soltando ondas de terra fortíssimas.',
   caract:[RB.regiao,'Mini boss da área: Ichgahal (dano de terra).',RB.charges+' Aqui você ganha charges usando o Lichen Gobbler (do Meandering Mushroom) no Rotten Floor (+1). Os Large Spore Reservoirs dão +15.',RB.taints],
   monstros:[['Rotten Man-Maggot','O bicho do botão. 31.100 de vida, 22.625 de experiência. Toma mais dano de terra e sagrado (115%) e fogo (110%); resiste a energia (45%), gelo (60%) e morte (70%).'],['Sopping Carcass','32.700 de vida, 23.425 de experiência.'],['Meandering Mushroom','Solta o Lichen Gobbler (charge).'],['Oozing Carcass','Faz parte do respawn.']],
   ataques:'Nos espaços grandes ficam os Radicular Totems: cada um solta uma onda curta e depois uma longa na mesma direção, e vira 90° (sentido horário) a cada vez, dando a volta completa em 8 ondas. A onda de terra pode passar de 6 mil de dano.',
   fraco:[['Sagrado',119],['Terra',118],['Fogo',109]],forte:[['Morte',55],['Gelo',59],['Energia',65]],
   perigos:['A onda do totem segue um padrão: olhe para onde ele está virado e saia da frente.','Magic Wall bloqueia a onda do totem.','A comunidade indica Stone Skin Amulet para segurar picos de dano aqui.'],
   respawn:['Lute de lado para o totem, nunca na frente dele.','Conte as ondas: depois da longa, ele vira para o próximo lado.'],
   pvp:{posicao:['Puxe a briga para perto de um totem e fique de lado para ele: o inimigo que não conhece o giro entra na frente da onda.','Magic Wall bloqueia a onda: use para se proteger e deixar o inimigo do lado errado.','Não lute com as costas para o totem: você não vê para onde ele está virado.'],
     fuga:['Fuja pelo lado que o totem acabou de atacar: ele vai virar para o próximo.','Se não sabe para onde o totem está virado, dê a volta por longe.'],
     corredor:['Um corredor que dá de frente para um totem é perigoso: a onda longa atravessa o caminho.','Magic Wall no corredor segura tanto inimigo quanto onda.'],
     encurralado:['Não deixe te prender entre a onda do totem e o inimigo.','Fique perto de uma saída que não passe na frente do totem.']}},

  {id:'monster-graveyard',nome:'Gnomprona Vagão 1',sub:'Monster Graveyard',gif:'undertaker',monstro:'Undertaker',wiki:'Monster_Graveyard',grupo:'Gnomprona',
   resumo:'Cemitério de monstros com aranhas, caçadores e bichos de enxofre. Um deles pode te prender no lugar.',
   caract:[GN.regiao,'É o primeiro vagão (Monster Graveyard). Dificuldade: média.',GN.hazard],
   monstros:[['Undertaker','O bicho do botão. 20.100 de vida, 14.560 de experiência. Usa teia como arma. Toma mais dano de físico (115%) e energia (110%); resiste a morte (60%) e terra (90%).'],['Nighthunter','19.200 de vida, 13.600 de experiência. Toma mais dano de sagrado (115%) e físico (110%); resiste a morte (80%) e terra (85%).'],['Sulphider','Faz parte do respawn.'],['Sulphur Spouter','Faz parte do respawn.'],['Stalking Stalk','Faz parte do respawn.']],
   ataques:'Os bichos batem com terra, morte e um dano físico forte de perto. Um dos monstros da área pode deixar você preso (rooted).',
   fraco:[['Sagrado',110],['Físico',107],['Gelo',107],['Energia',106]],forte:[['Morte',82],['Fogo',86],['Terra',90]],
   perigos:['Ficar preso (rooted) no meio dos bichos ou perto de inimigo é o maior risco daqui.','O dano físico de perto é alto: não deixe muitos bichos colados.'],
   respawn:['A comunidade sugere começar por aqui e ir de caixa em caixa, sem puxar bicho demais.','Use sagrado, físico, gelo ou energia. Morte e fogo entram pouco.'],
   pvp:{posicao:['Lute longe dos bichos: preso no meio deles você não foge do inimigo.','Se o inimigo ficar preso (rooted), é a hora de atacar.','Fique perto do vagão ou da saída quando a guerra estiver ativa.'],
     fuga:['Antes de fugir, limpe os bichos que podem te prender.','Se ficar preso, não gaste o tempo parado: cure, use poção e se prepare para correr assim que soltar.'],
     corredor:['Passe rápido pelos trechos estreitos: ficar preso num corredor é morte certa.'],
     encurralado:['Não puxe bicho demais: preso, cercado e com inimigo chegando não tem saída.','Saiba sempre o caminho de volta para o vagão.']}},

  {id:'crystal-enigma',nome:'Gnomprona Vagão 2',sub:'Crystal Enigma',gif:'noxious-ripptor',monstro:'Noxious Ripptor',wiki:'Crystal_Enigma',grupo:'Gnomprona',
   resumo:'Caverna de cristais com dinossauros e um cristal que grita e dá medo (fear), te fazendo correr sem controle.',
   caract:[GN.regiao,'É o segundo vagão (Crystal Enigma), com um lado Norte e um lado Sul. Dificuldade: média.',GN.hazard],
   monstros:[['Noxious Ripptor','O bicho do botão. 22.700 de vida, 14.180 de experiência. Vomita resíduo tóxico de longe. Toma mais dano de morte, sagrado e gelo (110%); resiste a físico (80%), terra e energia (90%).'],['Mantosaurus','19.400 de vida, 12.440 de experiência. Toma mais dano de sagrado e gelo (115%) e físico (110%).'],['Shrieking Cry-Stal','Causa medo (fear).'],['Headpecker','Faz parte do respawn.'],['Mercurial Menace','Faz parte do respawn.']],
   ataques:'A maior parte do dano é físico (uns 83%) e o resto é energia. O Shrieking Cry-Stal dá medo (fear): você perde o controle e sai correndo.',
   fraco:[['Gelo',104],['Morte',104]],forte:[['Sagrado',45],['Físico',95],['Energia',96]],
   perigos:['Fear no meio de uma guerra é muito perigoso: você pode correr para cima do inimigo ou dos bichos.','Sagrado quase não entra aqui (45%).'],
   respawn:['Mate o Shrieking Cry-Stal primeiro.','Use gelo ou morte. Evite sagrado.'],
   pvp:{posicao:['Mate os Shrieking Cry-Stal perto de você antes de lutar com jogador.','Se o inimigo levar fear, aproveite: ele fica sem controle por um tempo.','Lute com espaço em volta: com fear você anda sozinho e pode cair no meio dos bichos.'],
     fuga:['Fuja longe dos Shrieking Cry-Stal: levar fear durante a fuga te faz parar ou voltar.','Use os dois lados (Norte e Sul) para despistar quem está te seguindo.'],
     corredor:['Em corredor, o fear pode te jogar de volta para o inimigo.','Passe pelos trechos estreitos com o caminho limpo de bichos.'],
     encurralado:['Não lute colado em parede: com fear você trava nela.','Tenha um caminho livre de bichos atrás de você.']}},

  {id:'sparkling-pools',nome:'Gnomprona Vagão 3',sub:'Sparkling Pools',gif:'hulking-prehemoth',monstro:'Hulking Prehemoth',wiki:'Sparkling_Pools',grupo:'Gnomprona',
   resumo:'Poças brilhantes com bichos enormes que batem muito no físico, jogam pedra de longe e às vezes te prendem.',
   caract:[GN.regiao,'É o terceiro vagão (Sparkling Pools), com um lado Esquerdo e um lado Direito. Dificuldade: média.',GN.hazard],
   monstros:[['Hulking Prehemoth','O bicho do botão. 20.700 de vida. Bate até 455 de perto e joga pedra (400 de dano físico); pode dar crítico. Toma mais dano de terra (120%), sagrado e gelo (115%); resiste a fogo (60%) e energia (70%).'],['Gore Horn','Às vezes prende (rooted).'],['Gorerilla','Faz parte do respawn.'],['Sabretooth','Faz parte do respawn.'],['Emerald Tortoise','Faz parte do respawn.']],
   ataques:'O dano físico entra até de longe, e bate forte de perto. Os bichos que atacam de longe batem mais com energia. Tem um pouco de fogo também.',
   fraco:[['Terra',107],['Morte',102],['Sagrado',102]],forte:[['Energia',82],['Fogo',88],['Físico',89]],
   perigos:['O Gore Horn às vezes prende (rooted).','A pedra do Hulking Prehemoth acerta de longe: ficar longe não te deixa a salvo.'],
   respawn:['Use terra, morte ou sagrado. Energia e fogo entram pouco.','Proteção contra físico é a mais importante aqui.'],
   pvp:{posicao:['Os bichos acertam de longe: não fique na linha dos Prehemoths enquanto luta com jogador.','Se o inimigo ficar preso pelo Gore Horn, ataque.','Use os dois lados (Esquerdo e Direito) para trocar de área quando a guerra chegar.'],
     fuga:['Mate ou fuja do Gore Horn antes de correr: preso na fuga é morte.','Corra para fora da visão dos Prehemoths, porque a pedra pega até de longe.'],
     corredor:['Bichos grandes travam corredores: não fuja por um caminho com bicho vivo.'],
     encurralado:['Não lute com Gore Horn perto.','Saiba onde está o vagão de volta.']}}
  ];

  // dicas por vocação: a mesma base em todas as hunts + o elemento certo de cada hunt
  var ELEM={ // elementos de cada vocação que entram bem em cada hunt (pela tabela de fraquezas)
    'darklight-core':{knight:'Use arma de fogo ou terra; evite energia e gelo.',paladin:'Use munição física ou de fogo; evite energia e gelo.',druid:'Use terra (113%); o gelo entra pouco aqui (66%).',sorcerer:'Use fogo (115%); a energia quase não entra (53%).',monk:'Seu dano físico entra normal (105%).'},
    'gloom-pillars':{knight:'Dano físico entra muito bem (116%); evite arma de fogo.',paladin:'Use munição física; evite sagrado (55%).',druid:'Gelo entra bem no Darklight Construct (105%).',sorcerer:'Use morte e energia; o fogo quase não entra (55%).',monk:'Seu dano físico entra muito bem (116%).'},
    'jaded-roots':{knight:'Use arma de gelo ou energia; o físico entra pouco (65%).',paladin:'Use sagrado (106%) ou munição de gelo/energia; o físico entra pouco.',druid:'Gelo entra muito bem (115%); terra quase não entra (53%).',sorcerer:'Use energia (115%); fogo entra pouco (74%).',monk:'O físico entra pouco aqui (65%): o seu dano vai ser menor.'},
    'putrefactory':{knight:'Use arma de terra ou fogo.',paladin:'Use sagrado (119%).',druid:'Use terra (118%); gelo entra pouco (59%).',sorcerer:'Use fogo (109%); energia e morte entram pouco.',monk:'Seu dano físico entra normal.'},
    'monster-graveyard':{knight:'Físico entra bem (107%); arma de gelo ou energia também.',paladin:'Use sagrado (110%).',druid:'Use gelo (107%); terra entra pouco (90%).',sorcerer:'Use energia (106%); morte e fogo entram pouco.',monk:'Seu dano físico entra bem (107%).'},
    'crystal-enigma':{knight:'Arma de gelo ou morte entra um pouco mais (104%).',paladin:'Evite sagrado (45%); use munição física ou de gelo.',druid:'Use gelo (104%).',sorcerer:'Use morte (104%).',monk:'O físico entra um pouco menos (95%).'},
    'sparkling-pools':{knight:'Use arma de terra (107%).',paladin:'Use sagrado (102%).',druid:'Use terra (107%).',sorcerer:'Use morte (102%); energia e fogo entram pouco.',monk:'O físico entra um pouco menos (89%).'}
  };
  var BASE={
    knight:['Você é o que mais aguenta, mas não tem ataque de longe: na fuga, não pare para bater.','Guarde a magia de velocidade (Charge) para quando o inimigo chegar perto.','Deixe Might Ring e Stone Skin Amulet prontos para trocar quando a guerra começar.','Não corra na frente do time: fique por último para segurar os bichos e o inimigo.'],
    paladin:['Você ataca de longe e corre bem: mantenha distância e não deixe ninguém colar.','Use Magic Wall para fechar o caminho de quem te persegue.','Sharpshooter deixa você mais lento: não ligue perto de inimigo.','Fique atrás do knight e mire em quem está preso ou com pouca vida.'],
    druid:['Você é o curandeiro: fique no meio do time, nunca na frente.','Wild Growth e Magic Wall fecham corredores: use para cortar o caminho do inimigo.','Paralyze no inimigo que vem atrás de você ajuda muito na fuga.','Use Strong Haste antes de correr, não depois.'],
    sorcerer:['Você bate muito mas aguenta pouco: nunca lute sozinho.','Use Magic Wall para fechar o caminho e Strong Haste para fugir.','Mantenha o Energy Ring pronto para os momentos de mais dano.','Fique longe da linha de frente e ataque quem está preso ou cercado.'],
    monk:['Você luta de perto, como o knight: cuidado para não entrar fundo demais nos bichos.','Na fuga, não pare para bater: correr vale mais que um golpe a mais.','Fique perto do time: sozinho no meio da hunt você vira alvo fácil.','Deixe Might Ring e Stone Skin Amulet prontos para trocar quando a guerra começar.']
  };
  var GERAL={
    posicao:'Como se posicionar na guerra',fuga:'Como correr e escapar',corredor:'Corredores, passagens e obstáculos',encurralado:'Para não ficar encurralado'
  };
  var DICAS_GERAIS=['Ande sempre com a runa Magic Wall e a Destroy Field nas teclas de atalho.','Quando a guerra chegar, pare de puxar bicho: lute ou fuja com a área limpa.','Olhe o mapa antes de correr: saiba onde fica a saída.','Fique de olho na vida e na mana: fugir com pouca poção não dá certo.'];

  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function lista(a){return '<ul class="gh-lista">'+a.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'}
  function slots(){ // janela de equipamento vazia (10 espaços), igual ao jogo
    var s='';['colar','capacete','mochila','arma','armadura','escudo','anel','calca','extra','bota'].forEach(function(n){s+='<span class="gh-slot gh-s-'+n+'"></span>'});
    return '<div class="gh-equip" aria-hidden="true">'+s+'</div>';
  }

  function botao(h){
    return '<a class="pvp-ico pvp-dl gh-botao" href="#pvp-h-'+h.id+'"><span class="pvp-cena"><img class="pvp-monstro" src="mapa/'+h.gif+'.gif" alt="'+esc(h.monstro)+'" loading="lazy"><img class="pvp-preset" src="mapa/preset-correr-hunt.png" alt="" loading="lazy"></span><span class="pvp-nome">'+esc(h.nome.toUpperCase())+'</span>'+(h.sub?'<span class="gh-sub">'+esc(h.sub)+'</span>':'')+'</a>';
  }

  function pagina(h){
    var tabs=VOC.map(function(v,i){return '<button type="button" role="tab" class="gh-voc" data-voc="'+v[0]+'" aria-selected="'+(i?'false':'true')+'">'+v[1]+'</button>'}).join('');
    var presets=VOC.map(function(v){var img=(PRESETS[h.id]||{})[v[0]];return '<div class="gh-preset" data-voc="'+v[0]+'" data-preset="'+h.id+'-'+v[0]+'"'+(v[0]==='knight'?'':' hidden')+'>'+(img?'<img src="'+esc(img)+'" alt="Preset de '+v[1]+'">':slots())+'<p class="gh-preset-nome">Preset de <b>'+v[1]+'</b></p></div>'}).join('');
    var vocs=VOC.map(function(v){return '<div class="gh-voc-dicas" data-voc="'+v[0]+'"'+(v[0]==='knight'?'':' hidden')+'><p class="gh-elem"><b>Elemento:</b> '+esc(ELEM[h.id][v[0]])+'</p>'+lista(BASE[v[0]])+'</div>'}).join('');
    var mon=h.monstros.map(function(m,i){return '<li'+(i?'':' class="gh-principal"')+'>'+(i?'':'<img src="mapa/'+h.gif+'.gif" alt="" loading="lazy">')+'<div><b>'+esc(m[0])+'</b><span>'+esc(m[1])+'</span></div></li>'}).join('');
    function chips(a,c){return a.map(function(e){return '<span class="gh-chip '+c+'">'+esc(e[0])+' <b>'+e[1]+'%</b></span>'}).join('')}
    var pv=h.pvp,blocos=Object.keys(GERAL).map(function(k){return '<div class="gh-card"><h4>'+GERAL[k]+'</h4>'+lista(pv[k])+'</div>'}).join('');
    return '<section class="bloco pagina gh-pagina" id="pvp-h-'+h.id+'" aria-labelledby="gh-tit-'+h.id+'"><div class="wrap">'+
      '<nav class="gh-nav"><a class="voltar" href="#pvp-presets">Voltar para Presets</a></nav>'+
      '<div class="gh-topo"><img class="gh-topo-gif" src="mapa/'+h.gif+'.gif" alt="'+esc(h.monstro)+'" loading="lazy"><div class="cabeca"><span class="script">Guia PvP</span><h2 class="titulo" id="gh-tit-'+h.id+'">'+esc(h.nome)+'</h2><p class="gh-subtit">'+esc(h.sub?h.sub+' · '+h.grupo:h.grupo)+'</p><p>'+esc(h.resumo)+'</p></div></div>'+
      '<div class="gh-seletor"><span class="gh-rot">Escolha a sua vocação</span><div class="gh-vocs" role="tablist">'+tabs+'</div></div>'+
      '<div class="gh-sec gh-sec-preset"><h3 class="gh-h3">Preset recomendado</h3><div class="gh-presets">'+presets+'</div><p class="gh-obs">O set desta vocação vai aparecer aqui em breve.</p></div>'+
      '<div class="gh-sec"><h3 class="gh-h3">Dicas para a sua vocação</h3>'+vocs+'</div>'+
      '<div class="gh-sec"><h3 class="gh-h3">A hunt</h3>'+lista(h.caract)+'</div>'+
      '<div class="gh-sec"><h3 class="gh-h3">Monstros</h3><ul class="gh-mons">'+mon+'</ul><div class="gh-card gh-ataques"><h4>Ataques e habilidades</h4><p>'+esc(h.ataques)+'</p></div></div>'+
      '<div class="gh-sec"><h3 class="gh-h3">Elementos</h3><div class="gh-elems"><div><h4>Toma mais dano de</h4><div class="gh-chips">'+chips(h.fraco,'fraco')+'</div></div><div><h4>Resiste a</h4><div class="gh-chips">'+chips(h.forte,'forte')+'</div></div></div><p class="gh-obs">100% = dano normal. Acima de 100% o bicho toma mais dano; abaixo, toma menos.</p></div>'+
      '<div class="gh-sec gh-duas"><div class="gh-card gh-perigo"><h4>Perigos e mecânicas</h4>'+lista(h.perigos)+'</div><div class="gh-card"><h4>Respawn e posicionamento</h4>'+lista(h.respawn)+'</div></div>'+
      '<div class="gh-sec"><h3 class="gh-h3">Estratégias de PvP</h3><div class="gh-pvp">'+blocos+'</div><div class="gh-card gh-geral"><h4>Para todas as vocações</h4>'+lista(DICAS_GERAIS)+'</div></div>'+
      '<div class="gh-rodape"><a class="voltar" href="#pvp-presets">Ver os outros guias</a><a class="gh-fonte" href="https://www.tibiawiki.com.br/wiki/'+h.wiki+'" target="_blank" rel="noopener">Fonte: TibiaWiki</a></div>'+
      '</div></section>';
  }

  var grade=document.getElementById('gh-grade'),base=document.getElementById('pvp-presets');
  if(!grade||!base)return;
  grade.innerHTML=H.map(botao).join('');
  base.insertAdjacentHTML('afterend',H.map(pagina).join(''));

  // seletor de vocação (lembra a escolha em todos os guias)
  var guardada='';try{guardada=localStorage.getItem('bnh-guia-voc')||''}catch(e){}
  function escolher(sec,voc){
    sec.querySelectorAll('.gh-voc').forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-voc')===voc?'true':'false')});
    sec.querySelectorAll('.gh-preset,.gh-voc-dicas').forEach(function(d){d.hidden=d.getAttribute('data-voc')!==voc});
  }
  document.querySelectorAll('.gh-pagina').forEach(function(sec){
    if(guardada)escolher(sec,guardada);
    sec.querySelector('.gh-vocs').addEventListener('click',function(ev){
      var b=ev.target.closest('.gh-voc');if(!b)return;var v=b.getAttribute('data-voc');
      document.querySelectorAll('.gh-pagina').forEach(function(s){escolher(s,v)});
      try{localStorage.setItem('bnh-guia-voc',v)}catch(e){}
    });
  });
})();
