  /* ===== Baús da Loja: comprar baú/chave e abrir (preços e prêmios de verdade ficam no banco: loja_baus e bau_premios) ===== */
  var BAUS_PADRAO=[['madeira','Baú de Madeira',15000,5000,'gold_coins'],['pedra','Baú de Pedra',30000,10000,'gold_coins'],['bronze','Baú de Bronze',60000,20000,'gold_coins'],['ferro','Baú de Ferro',120000,40000,'gold_coins'],['prata','Baú de Prata',240000,80000,'gold_coins'],['ouro','Baú de Ouro',480000,160000,'gold_coins'],['platina','Baú de Platina',700000,320000,'gold_coins'],['diamante','Baú de Diamante',1200000,640000,'gold_coins'],['obsidiana','Baú de Obsidiana',2000000,1280000,'gold_coins']].map(function(x,i){return {id:x[0],nome:x[1],preco_bau:x[2],preco_chave:x[3],moeda_chave:x[4],ordem:i+1}});
  var abInvAba='outfits',bausLoja=null,bauPremios={},bcEscolha=null,bcJanela=$('bc-janela'),abJanela=$('ab-janela'),abBau=null,abOcupado=false;
  var OUTFIT_NOMES={citizen:'Citizen',nobleman:'Nobleman',knight:'Knight',norseman:'Norseman',hunter:'Hunter',oriental:'Oriental',barbarian:'Barbarian',druid:'Druid',summoner:'Summoner',mage:'Mage',warrior:'Warrior',wizard:'Wizard',beggar:'Beggar',pirate:'Pirate',assassin:'Assassin',shaman:'Shaman',jester:'Jester','retro-knight':'Retro Knight','retro-citizen':'Retro Citizen','retro-warrior':'Retro Warrior','retro-summoner':'Retro Summoner','retro-hunter':'Retro Hunter','retro-mage':'Retro Mage','retro-nobleman':'Retro Nobleman',golden:'Golden Outfit',nightmare:'Nightmare',brotherhood:'Brotherhood',recruiter:'Recruiter',entrepreneur:'Entrepreneur','royal-costume':'Royal Costume'};
  // 08/12 (supabase/baus-premios-novos.sql): prêmios que viram item do Inventário: boosts (Ativar) e outfits Full / pacote Ferumbras Hat (Aplicar na conta)
  var BOOST_ITENS={'boost-exp':{nome:'Boost de EXP',tipo:'exp',pct:100,horas:1,boost:'drop-exp-100'}};
  ['exp','cash'].forEach(function(t){[[50,1],[100,1],[50,3],[100,3],[150,3]].forEach(function(x){BOOST_ITENS['boost-'+t+'-'+x[0]+'-'+x[1]+'h']={nome:'Boost +'+x[0]+'% '+(t==='exp'?'EXP':'Cash')+' ('+x[1]+(x[1]>1?' horas':' hora')+')',tipo:t,pct:x[0],horas:x[1],boost:t+'-'+x[0]+'-'+x[1]+'h'}})});
  function boostIcoHtml(item){var b=BOOST_ITENS[item];return '<span class="bs-ico" style="background-image:var(--boost-'+b.tipo+'-'+(b.pct>=100?'dourada':'azul')+')" aria-hidden="true"></span>'}
  // X Full = outfit + Addon 1 + Addon 2 (male e female); Ferumbras Hat = Addon 1+2 do Mage Male e do Summoner Female
  function pacoteDe(item){
    if(item==='pacote-ferumbras-hat')return {nome:'Ferumbras Hat',outfit:'mage',sexo:'male',addons:3,desc:'Addon 1 + 2 do Mage (Male) e do Summoner (Female)',lista:[['mage','male'],['summoner','female']]};
    var m=/^full-(.+)$/.exec(item||'');if(!m)return null;var n=outfitNome(m[1]);
    return {nome:n+' Full',outfit:m[1],sexo:null,addons:3,desc:'Outfit + Addon 1 + Addon 2 (male e female)',lista:[[m[1],'male'],[m[1],'female']]};
  }
  // 08/12 (supabase/auras.sql): auras = moldura animada (css/18-auras.css). Item aura-<id> no Inventário; aplicada fica em perfil_auras; a escolhida em perfis.aura
  var AURAS=[{id:'fogo',nome:'Aura de Fogo',cash:0.5},{id:'energia',nome:'Aura de Energia',cash:0.5},{id:'gelo',nome:'Aura de Gelo',cash:0.5},{id:'veneno',nome:'Aura de Veneno',cash:0.5},
    // 15/12 (supabase/bonus-auras-outfits.sql): bônus nas auras que não tinham
    // 08/12 (supabase/baus-raridade-premios.sql): uma aura por Baú de Raridade, cada vez mais caprichada
    {id:'comum',nome:'Aura de Prata',cash:0.5},{id:'incomum',nome:'Aura Esmeralda',cash:0.5},{id:'raro',nome:'Aura Safira',cash:1},{id:'epico',nome:'Aura Arcana',cash:1,exp:1},{id:'lendario',nome:'Aura Celestial',cash:2,exp:2},{id:'mitico',nome:'Aura Mítica',cash:3,exp:3},
    // 10/12 (supabase/auras-baus-loja.sql): uma por Baú da Loja (0,5% em cada); bônus de Cash/EXP enquanto estiver aplicada na conta
    {id:'madeira',nome:'Aura do Bosque',cash:0.5},{id:'pedra',nome:'Aura da Rocha',cash:1},{id:'bronze',nome:'Aura Forjada',cash:1},{id:'ferro',nome:'Aura de Aço',cash:1},
    {id:'prata',nome:'Aura Lunar',exp:0.5},{id:'ouro',nome:'Aura Solar',exp:1},{id:'platina',nome:'Aura Boreal',exp:1,cash:1},{id:'diamante',nome:'Aura Prismática',exp:2,cash:2},
    // 24/12 (supabase/bau-obsidiana.sql)
    {id:'obsidiana',nome:'Aura de Obsidiana',exp:2.5,cash:2.5}];
  // onde cada aura sai (cadeado do Set outfit)
  function auraOnde(id){return ['fogo','energia','gelo','veneno'].indexOf(id)>=0?'Sai no Baú Semanal (Lendário)':BAUS_RAR&&({comum:1,incomum:1,raro:1,epico:1,lendario:1,mitico:1})[id]?'Sai no Baú '+{comum:'Comum',incomum:'Incomum',raro:'Raro',epico:'Épico',lendario:'Lendário',mitico:'Mítico'}[id]+' (Raro)':'Sai no Baú de '+id.charAt(0).toUpperCase()+id.slice(1)+' da Loja (Mítico)'}
  function auraBonusTxt(id){var a=auraDe(id),t=[];if(!a)return '';if(a.cash)t.push('+'+String(a.cash).replace('.',',')+'% Cash');if(a.exp)t.push('+'+String(a.exp).replace('.',',')+'% EXP');return t.join(' · ')}
  function auraDe(id){for(var i=0;i<AURAS.length;i++)if(AURAS[i].id===id)return AURAS[i];return null}
  function auraItem(item){var m=/^aura-(.+)$/.exec(item||'');return m&&auraDe(m[1])?m[1]:null}
  function auraCls(a,extra){return auraDe(a)?' aura aura-'+a+(extra?' '+extra:''):''}
  // põe a aura num elemento que já existe (tira a anterior)
  function auraPor(el,a,extra){if(!el)return;el.className=el.className.replace(/\s*\baura(-[a-z]+)?\b/g,'');if(auraDe(a))el.className+=auraCls(a,extra)}
  // envolve um canvas/foto (que não aceita moldura própria) numa caixinha com a aura
  function auraEnvolve(html,a,extra){return auraDe(a)?'<span class="aura-cx'+auraCls(a,extra)+'">'+html+'</span>':html}
  function auraIcoHtml(item,extra){return '<span class="bs-ico au-ico'+auraCls(auraItem(item),extra)+'" aria-hidden="true"></span>'}
  function itemNomePremio(item){return BOOST_ITENS[item]?BOOST_ITENS[item].nome:pacoteDe(item)?pacoteDe(item).nome:auraItem(item)?auraDe(auraItem(item)).nome:null}
  // prêmio que aparece com desenho do outfit (coluna da direita, roleta)
  function premioVisual(p){return p.tipo==='addon'||p.tipo==='outfit'||(p.tipo==='item'&&(!!pacoteDe(p.item)||!!auraItem(p.item)))}
  function premioDesenho(p,extra){var pc=p.tipo==='item'&&pacoteDe(p.item);
    // aura: o outfit que a pessoa está usando, no meio da moldura (como se estivesse equipada)
    if(p.tipo==='item'&&auraItem(p.item))return {outfit:ofMeu.outfit,sexo:ofMeu.sexo,cores:ofMeu.cores,addons:ofMeu.addons&ofAddonsDe(ofMeu.outfit,ofMeu.sexo),centrar:true};
    return Object.assign({outfit:pc?pc.outfit:p.outfit,sexo:(pc?pc.sexo:prSexo(p))||ofMeu.sexo,cores:ofMeu.cores,addons:pc?3:p.tipo==='addon'?(Number(p.addon)===2?2:1):0},extra||{})}
  function moedaIco(m){return m==='gold_coins'?'rc gc':m==='points'?'rc pc':'rc'}
  function moedaNome(m){return m==='gold_coins'?'Cash':m==='points'?'Points':'Rubini Coins'}
  function moedaSaldo(m){return m==='gold_coins'?saldoGold:m==='points'?saldoPoints:saldoRubini}
  function nomeChave(b){return b.nome.replace('Baú','Chave')}
  function itemInfo(b,item){return item==='bau'?{nome:b.nome,preco:Number(b.preco_bau),moeda:'gold_coins',ico:'rc bau bau-'+b.id}:{nome:nomeChave(b),preco:Number(b.preco_chave),moeda:b.moeda_chave,ico:'chv bau-'+b.id}}
  function outfitNome(o){return OUTFIT_NOMES[o]||(o||'').charAt(0).toUpperCase()+(o||'').slice(1)}
  function addonTxt(p){return 'Addon '+p.addon+' '+outfitNome(p.outfit)+(p.sexo?' ('+p.sexo+')':p.outfit==='summoner'?' (male)':p.outfit==='mage'?' (female)':'')}
  function addonHtml(p){return addonTxt(p)+(p.addon===2&&((p.outfit==='mage'&&p.sexo==='male')||(p.outfit==='summoner'&&p.sexo==='female'))?'<span class="fhat" title="Ferumbras\' Hat" aria-hidden="true"></span>':'')}
  function premioTxt(p){return p.tipo==='addon'?addonTxt(p):p.tipo==='outfit'?(/Outfit$/.test(outfitNome(p.outfit))?'':'Outfit ')+outfitNome(p.outfit)+' (male e female)':p.tipo==='item'?(p.item_nome||p.item):fmt(Number(p.quantidade))+' '+moedaNome(p.tipo)}
  // ícone ao lado do prêmio na lista de prêmios (moedas, baús e chaves; outfit e addon ficam sem)
  function premioIco(p){if(p.tipo==='addon'&&/fhat/.test(addonHtml(p)))return '<span class="fhat pr-ico" title="Ferumbras\' Hat" aria-hidden="true"></span>';if(p.tipo==='item'&&BOOST_ITENS[p.item])return boostIcoHtml(p.item).replace('class="bs-ico"','class="bs-ico pr-ico"');if(p.tipo==='item'&&auraItem(p.item))return auraIcoHtml(p.item,'pr-ico');var c=p.tipo==='item'?(ITENS_ESPECIAIS.test(p.item||'')?'bs-ico':itemIco(p.item)):(p.tipo==='gold_coins'||p.tipo==='points'||p.tipo==='rubini_coins')?moedaIco(p.tipo):'';if(!c)return '';return '<span class="'+c+' pr-ico"'+(c==='bs-ico'?' style="background-image:var(--'+p.item+')"':'')+' aria-hidden="true"></span>'}
  var BAU_DIARIO={id:'diario',nome:'Baú Diário',diario:true,porHoras:true},diarioPremios=null,diarioDevolve=150000,periodoPremios=null;
  // 08/12 Baús de Raridade (supabase/baus-raridade-premios.sql): abrem com 1 baú + 1 chave da mesma cor (abrir_bau_raridade)
  var BAUS_RAR={comum:'Baú Comum',incomum:'Baú Incomum',raro:'Baú Raro',epico:'Baú Épico',lendario:'Baú Lendário',mitico:'Baú Mítico',divulgador:'Baú do Divulgador'},raridadePremios=null;
  // 12/12 (supabase/divulgacao.sql): o Baú do Divulgador abre igual aos de raridade (baú + chave), mas com função e prêmios próprios (abrir_bau_divulgador, bau_divulgador_premios)
  var RAR_DICA={comum:'Sai no Baú Diário.',incomum:'Sai no Baú Diário.',raro:'Sai no Baú Semanal.',epico:'Sai no Baú Semanal.',lendario:'Sai no Baú Mensal e nas recompensas diárias.',mitico:'Sai no Baú Mensal e nas recompensas diárias.',divulgador:'O baú vem quando alguém entra pelo seu link de divulgação e vincula a Twitch; a chave, quando essa pessoa assiste 5 horas de live.'};
  function bauRaridade(id){return BAUS_RAR[id]?{id:id,nome:BAUS_RAR[id],raridade:true}:null}
  function carregarRaridadePremios(cb){
    if(raridadePremios){if(cb)cb();return}
    var feitos=0,rp={};function pronto(){if(++feitos<2)return;raridadePremios=rp;if(cb)cb()}
    lerPremios('bau_raridade_premios','bau,ordem,tipo,quantidade,outfit,addon,sexo,item,item_nome',function(l){l.forEach(function(p){(rp[p.bau]=rp[p.bau]||[]).push(p)});pronto()});
    lerPremios('bau_divulgador_premios','ordem,tipo,quantidade,item,item_nome',function(l){rp.divulgador=l.map(function(p){p.bau='divulgador';return p});pronto()});
  }
  // página Baús: botão Abrir nos Baús de Raridade (quando tem baú e chave)
  function desenharBausRaridade(){
    if(!BAUS_RAR)return;
    Object.keys(BAUS_RAR).forEach(function(id){
      var card=document.querySelector((id==='divulgador'?'#divulgacao':'#baus')+' .bs-card[data-premios="'+id+'"]');if(!card)return;
      var box=card.querySelector('.bs-acoes');if(!box){box=document.createElement('div');box.className='bs-acoes';card.insertBefore(box,card.querySelector('.bs-como'))}
      var qb=meuInventario['bau-'+id]||0,qc=meuInventario['chave-'+id]||0;box.textContent='';
      if(usuario&&qb&&qc){var bt=document.createElement('button');bt.type='button';bt.className='btn btn-roxo';bt.textContent=Math.min(qb,qc)>1?'Abrir baú ('+fmt(Math.min(qb,qc))+')':'Abrir baú';bt.onclick=function(){abrirBau(bauRaridade(id))};box.appendChild(bt)}
    });
  }
  function bauIco(b,treme){return b.porHoras||b.raridade?'<span class="bs-ico ab-diario'+(treme?' treme':'')+'" style="background-image:var(--bau-'+b.id+')" aria-hidden="true"></span>':'<span class="rc bau bau-'+b.id+(treme?' treme':'')+'" aria-hidden="true"></span>'}
  var ITENS_ESPECIAIS=/^(bau|chave)-(twitch|comum|incomum|raro|epico|lendario|mitico|haha|diario|divulgador)$/;
  function itemIcoHtml(item){if(BOOST_ITENS[item])return boostIcoHtml(item);if(auraItem(item))return auraIcoHtml(item);return ITENS_ESPECIAIS.test(item||'')?'<span class="bs-ico" style="background-image:var(--'+item+')" aria-hidden="true"></span>':'<span class="'+itemIco(item)+'" aria-hidden="true"></span>'}
  function itemIco(item){var m=/^(bau|chave)-(.+)$/.exec(item||'');return m?(m[1]==='bau'?'rc bau bau-'+m[2]:'chv bau-'+m[2]):'rc bau'}
  function carregarDiarioPremios(cb){
    if(diarioPremios){if(cb)cb();return}
    lerPremios('bau_diario_premios','ordem,tipo,quantidade,outfit,item,item_nome',function(l){diarioPremios=l;if(cb)cb()});
    sb.from('bau_diario_config').select('devolve_repetido').then(function(r){if(r.data&&r.data[0])diarioDevolve=Number(r.data[0].devolve_repetido)||diarioDevolve});
  }
  // prêmios do Baú Semanal e do Mensal (tabela bau_periodo_premios)
  function carregarPeriodoPremios(cb){
    if(periodoPremios){if(cb)cb();return}
    lerPremios('bau_periodo_premios','bau,ordem,tipo,quantidade,outfit,addon,sexo,item,item_nome',function(l){periodoPremios={};l.forEach(function(p){(periodoPremios[p.bau]=periodoPremios[p.bau]||[]).push(p)});if(cb)cb()});
  }
  // 14/12: a chance de cada prêmio não aparece mais no site. 18/12: a raridade (Comum..Mítico) também saiu da tela a pedido;
  // ela só continua sendo usada por dentro (ordem da janela de prêmios e quanto cada prêmio aparece na faixa da roleta).
  // O banco manda pronta na coluna "raridade" (supabase/raridade-premios.sql) e não deixa o navegador ler a chance; o sorteio continua igual no banco.
  var RARIDADES=[{id:'comum',nome:'Comum'},{id:'incomum',nome:'Incomum'},{id:'raro',nome:'Raro'},{id:'epico',nome:'Épico'},{id:'lendario',nome:'Lendário'},{id:'mitico',nome:'Mítico'}];
  function rarIdx(r){for(var i=0;i<RARIDADES.length;i++)if(RARIDADES[i].id===r)return i;return 0}
  // mesmas faixas do SQL (chance em décimos de %); só é usada enquanto o SQL novo não foi rodado, e a chance é jogada fora em seguida
  function rarDaChance(c){c=Number(c)||0;return c>=150?'comum':c>=70?'incomum':c>=30?'raro':c>=15?'epico':c>=8?'lendario':'mitico'}
  function lerPremios(tabela,cols,cb){
    function velho(){sb.from(tabela).select(cols+',chance').order('ordem').then(function(r){cb((r.data||[]).map(function(p){p.raridade=rarDaChance(p.chance);delete p.chance;return p}))},function(){cb([])})}
    guardado(tabela,60,function(){return sb.from(tabela).select(cols+',raridade').order('ordem')}).then(function(r){if(r.error)velho();else cb(r.data||[])},velho);
  }
  // janela de prêmios em 2 colunas: esquerda = prêmios pequenos (moedas, baús, chaves, boost); direita = outfit/addon com o desenho
  function prSexo(p){return p.sexo||(p.tipo==='addon'&&p.outfit==='summoner'?'male':p.tipo==='addon'&&p.outfit==='mage'?'female':'')}
  // 15/12: bônus escrito embaixo de cada outfit/addon/aura da janela de prêmios (outfit: tabela outfit_bonus, lida em 15-set-outfit.js; aura: AURAS)
  function prBonusTxt(p){
    if(p.tipo==='item'&&auraItem(p.item)){var ta=auraBonusTxt(auraItem(p.item));return ta?['Bônus: '+ta,'Vale enquanto a aura estiver aplicada na conta, a cada 10 min de live']:null}
    var pc=p.tipo==='item'&&pacoteDe(p.item),o=pc?pc.outfit:p.outfit,sx=pc?pc.sexo:prSexo(p),b=(sx&&ofBonusTab[o+'|'+sx])||ofBonusTab[o+'|'];
    if(!b&&!sx)Object.keys(ofBonusTab).some(function(k){if(k.split('|')[0]===o){b=ofBonusTab[k];return true}});
    if(!b||!ofTxtBonus(b))return null;
    if(pc||b.so)return ['Bônus: '+ofTxtBonus(b),'Vale com o outfit '+(b.so?'':'completo ')+'na conta, a cada 10 min de live'];
    return [outfitNome(o)+' completo'+(b.sexo?' ('+(b.sexo==='male'?'Male':'Female')+')':'')+': '+ofTxtBonus(b),'Bônus com o Addon 1 + Addon 2 do '+outfitNome(o)+' na conta, a cada 10 min de live'];
  }
  function prBonusHtml(p){var t=prBonusTxt(p);return t?'<small class="pr-bonus" title="'+t[1]+'">'+t[0]+'</small>':''}
  function prMostrar(l){
    if(!ofBonusLido)carregarBonusTab(function(){if(prJanela.open)prMostrar(l)});
    // Points, depois Cash, depois Rubini Coins, depois itens; cada grupo do mais comum pro mais raro
    var GR={points:0,gold_coins:1,rubini_coins:2,item:3};
    l=(l||[]).slice().sort(function(a,b){var ga=GR[a.tipo]!=null?GR[a.tipo]:4,gb=GR[b.tipo]!=null?GR[b.tipo]:4;return ga-gb||rarIdx(a.raridade)-rarIdx(b.raridade)||a.ordem-b.ordem});
    // 15/12: no Baú do Divulgador o Mage Full (Ferumbras Hat) sai da lista e ganha um quadro de destaque em cima das colunas
    var dq=$('pr-destaque'),top=null;
    l=l.filter(function(p){if(!top&&p.bau==='divulgador'&&p.tipo==='item'&&p.item==='pacote-ferumbras-hat'){top=p;return false}return true});
    if(dq){dq.hidden=!top;dq.innerHTML=top?'<span class="prd-selo">Prêmio máximo</span><canvas class="prd-of" width="96" height="96" aria-hidden="true"></canvas><div class="prd-txt"><b>Mage Full</b><i>Ferumbras Hat</i><small>'+pacoteDe(top.item).desc+'</small>'+prBonusHtml(top)+'</div>':'';
      var cvd=top&&dq.querySelector('canvas');if(cvd&&typeof ofDesenhar==='function')ofDesenhar(cvd,premioDesenho(top,{pe:2}))}
    var pq=[],of=[];l.forEach(function(p){(premioVisual(p)?of:pq).push(p)});
    if(!l||!l.length){$('pr-lista').innerHTML='<li><span>Os prêmios ainda estão sendo preparados.</span></li>';$('pr-outfits').innerHTML='';prJanela.classList.remove('pr-duas');return}
    $('pr-lista').innerHTML=pq.map(function(p){return '<li class="'+(p.tipo==='item'?'raro':p.tipo==='rubini_coins'?'rubi':'')+'"><b>'+premioIco(p)+premioTxt(p)+'</b></li>'}).join('')||'<li><span>Só outfits e addons.</span></li>';
    prJanela.classList.toggle('pr-duas',of.length>0);
    var tAu=of.some(function(p){return p.tipo==='item'&&auraItem(p.item)}),tOf=of.some(function(p){return !(p.tipo==='item'&&auraItem(p.item))});$('pr-col-of-tit').textContent=tAu&&!tOf?'Auras':tAu?'Outfits, addons e auras':'Outfits e addons';
    $('pr-outfits').innerHTML=of.map(function(p,i){var sx=prSexo(p),ad=p.tipo==='addon',pc=p.tipo==='item'&&pacoteDe(p.item);
      if(p.tipo==='item'&&auraItem(p.item))return '<li><span class="pr-au'+auraCls(auraItem(p.item))+'"><canvas data-pr-of="'+i+'" width="96" height="96" aria-hidden="true"></canvas></span><div class="pr-of-txt"><b>'+(p.item_nome||auraDe(auraItem(p.item)).nome)+'</b><small>Moldura animada em volta do seu outfit e da sua foto</small>'+prBonusHtml(p)+'</div></li>';
      if(pc)return '<li><canvas class="pr-of" data-pr-of="'+i+'" width="96" height="96" aria-hidden="true"></canvas><div class="pr-of-txt"><b>'+(p.item_nome||pc.nome)+(p.item==='pacote-ferumbras-hat'?'<span class="fhat" title="Ferumbras\' Hat" aria-hidden="true"></span>':'')+'</b><small>'+pc.desc+'</small>'+prBonusHtml(p)+'</div></li>';
      return '<li><canvas class="pr-of" data-pr-of="'+i+'" width="96" height="96" aria-hidden="true"></canvas><div class="pr-of-txt"><b>'+(ad?'Addon '+p.addon+' '+outfitNome(p.outfit):(/Outfit$/.test(outfitNome(p.outfit))?'':'Outfit ')+outfitNome(p.outfit))+(ad&&/fhat/.test(addonHtml(p))?'<span class="fhat" title="Ferumbras\' Hat" aria-hidden="true"></span>':'')+'</b><small>'+(sx?'Só no '+(sx==='female'?'Female':'Male'):'Vale male e female')+'</small>'+prBonusHtml(p)+'</div></li>'}).join('');
    of.forEach(function(p,i){var cv=$('pr-outfits').querySelector('[data-pr-of="'+i+'"]');if(cv&&typeof ofDesenhar==='function')ofDesenhar(cv,premioDesenho(p,{pe:2}))});
  }
  function carregarBausLoja(){
    guardado('loja_baus',60,function(){return sb.from('loja_baus').select('id,nome,ordem,preco_bau,preco_chave,moeda_chave').eq('ativo',true).order('ordem')}).then(function(r){bausLoja=(r.data&&r.data.length)?r.data:BAUS_PADRAO;desenharBausLoja()},function(){bausLoja=BAUS_PADRAO;desenharBausLoja()});
    lerPremios('bau_premios','bau_id,ordem,tipo,quantidade,outfit,addon,item,item_nome',function(l){bauPremios={};l.forEach(function(p){(bauPremios[p.bau_id]=bauPremios[p.bau_id]||[]).push(p)});desenharBausLoja()});
  }
  function cartaoLojaBau(b,item){
    var it=itemInfo(b,item),q=meuInventario[item+'-'+b.id]||0,saldo=moedaSaldo(it.moeda),c=document.createElement('article');
    c.className='lj-card lj-bau'+(item==='chave'?' lj-chave':'');c.setAttribute('aria-label',it.nome);
    if(item==='bau'){c.setAttribute('data-premios',b.id);c.classList.add('bs-clica');c.tabIndex=0;c.title='Clique pra ver os prêmios do '+b.nome}
    c.innerHTML='<span class="'+it.ico+'" aria-hidden="true"></span><div class="lj-nome">'+it.nome+'</div>'+(item==='chave'?'<p class="chv-abre">Abre o '+b.nome+'</p>':'')+
      '<div class="lj-preco"><span class="'+moedaIco(it.moeda)+'" aria-hidden="true"></span>'+fmt(it.preco)+' <small>'+moedaNome(it.moeda)+'</small></div><p class="lj-tem">'+(usuario?(q?'Você tem <b>'+fmt(q)+'</b>':'Você não tem'):'')+'</p>';
    var bt=document.createElement('button');bt.type='button';bt.className='btn btn-roxo';
    if(!usuario){bt.textContent='Entrar pra comprar';bt.onclick=login;c.appendChild(bt)}
    else if(saldo>=it.preco){bt.textContent='Comprar';bt.onclick=function(){abrirCompraBau(b,item)};c.appendChild(bt)}
    else{var fa=document.createElement('div');fa.className='lj-falta';fa.innerHTML='<div class="lj-barra"><i style="width:'+Math.max(2,Math.floor(saldo/it.preco*100))+'%"></i></div><p>Faltam <b>'+fmt(it.preco-saldo)+'</b> '+moedaNome(it.moeda)+'</p>';bt.textContent='Saldo insuficiente';bt.disabled=true;bt.setAttribute('aria-disabled','true');fa.appendChild(bt);c.appendChild(fa)}
    return c;
  }
  function desenharBausLoja(){
    if(!bausLoja)return;
    var gb=$('lj-baus'),gc=$('lj-chaves');
    if(gb&&gc){gb.textContent='';gc.textContent='';bausLoja.forEach(function(b){gb.appendChild(cartaoLojaBau(b,'bau'));gc.appendChild(cartaoLojaBau(b,'chave'))})}
    // página Baús: botão de abrir e lista de prêmios em cada baú da loja
    bausLoja.forEach(function(b){
      var el=document.querySelector('#baus [data-inv="bau-'+b.id+'"]');if(!el)return;var card=el.closest('.bs-card');if(!card)return;card.hidden=false; // baú novo começa escondido no pagina.html e só aparece quando existe no banco
      var box=card.querySelector('.bs-acoes');if(!box){box=document.createElement('div');box.className='bs-acoes';card.insertBefore(box,card.querySelector('.bs-como'))}
      var qb=meuInventario['bau-'+b.id]||0,qc=meuInventario['chave-'+b.id]||0;box.textContent='';
      if(usuario&&qb&&qc){var bt=document.createElement('button');bt.type='button';bt.className='btn btn-roxo';bt.textContent='Abrir baú';bt.onclick=function(){abrirBau(b)};box.appendChild(bt)}
      if(!card.dataset.premios){card.dataset.premios=b.id;card.classList.add('bs-clica');card.setAttribute('tabindex','0');card.title='Clique pra ver os prêmios do '+b.nome}
    });
  }
  // comprar
  function bcN(){var n=parseInt($('bc-n').value,10);return isNaN(n)?1:Math.min(100,Math.max(1,n))}
  function bcMax(){var it=itemInfo(bcEscolha.b,bcEscolha.item);return Math.max(1,Math.min(100,Math.floor(moedaSaldo(it.moeda)/it.preco)))}
  function bcAtualizar(){
    var it=itemInfo(bcEscolha.b,bcEscolha.item),n=bcN(),total=n*it.preco,sobra=moedaSaldo(it.moeda)-total;
    $('bc-total').textContent=fmt(total)+' '+moedaNome(it.moeda);$('bc-sobra').textContent=fmt(Math.max(0,sobra))+' '+moedaNome(it.moeda);
    var ok=sobra>=0;$('bc-ok').disabled=!ok;$('bc-erro').textContent=ok?'':'Você não tem '+moedaNome(it.moeda)+' suficiente pra essa quantidade.';
  }
  function abrirCompraBau(b,item){
    bcEscolha={b:b,item:item};var it=itemInfo(b,item);
    $('bc-passo1').hidden=false;$('bc-feito').hidden=true;$('bc-erro').textContent='';
    $('bc-tit').textContent=item==='bau'?'Comprar baú':'Comprar chave';$('bc-ico').className='bc-ico '+it.ico;$('bc-nome').textContent=it.nome;
    $('bc-preco').textContent=fmt(it.preco)+' '+moedaNome(it.moeda);$('bc-moeda').className=moedaIco(it.moeda);$('bc-moeda2').className=moedaIco(it.moeda);
    $('bc-n').value=1;$('bc-ok').textContent='Confirmar compra';bcAtualizar();
    if(bcJanela.showModal)bcJanela.showModal();else bcJanela.setAttribute('open','');
  }
  function fecharCompraBau(){if(bcJanela.close)bcJanela.close();else bcJanela.removeAttribute('open')}
  $('bc-menos').addEventListener('click',function(){$('bc-n').value=Math.max(1,bcN()-1);bcAtualizar()});
  $('bc-mais').addEventListener('click',function(){$('bc-n').value=Math.min(100,bcN()+1);bcAtualizar()});
  $('bc-n').addEventListener('input',bcAtualizar);
  $('bc-atalhos').addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;$('bc-n').value=t.getAttribute('data-n')==='max'?bcMax():t.getAttribute('data-n');bcAtualizar()});
  $('bc-cancelar').addEventListener('click',fecharCompraBau);$('bc-fechar').addEventListener('click',fecharCompraBau);$('bc-baus').addEventListener('click',fecharCompraBau);
  bcJanela.addEventListener('click',function(e){if(e.target===bcJanela)fecharCompraBau()});
  $('bc-ok').addEventListener('click',function(){
    var e=bcEscolha,bt=$('bc-ok');if(!e)return;var it=itemInfo(e.b,e.item),n=bcN();
    bt.disabled=true;bt.textContent='Comprando…';$('bc-erro').textContent='';
    sb.rpc('comprar_bau',{p_bau:e.b.id,p_item:e.item,p_qtd:n}).then(function(r){
      if(r.error){var m=r.error.message||'';
        $('bc-erro').textContent=/insuficiente/.test(m)?'Você não tem '+moedaNome(it.moeda)+' suficiente.':/não está à venda/.test(m)?'Esse baú saiu da loja. Atualize a página.':/Entre com/.test(m)?'Sua sessão acabou. Entre com a Twitch de novo.':/comprar_bau|function|schema/i.test(m)?'A loja de baús ainda está sendo preparada. Tente mais tarde.':'Não deu pra comprar agora. Tente de novo em alguns minutos.';
        bt.disabled=false;bt.textContent='Confirmar compra';return}
      var d=r.data||{};atualizarSaldos(d.points,d.rubini_coins,d.gold_coins);meuInventario[d.item]=Number(d.tem)||0;desenharInventario();carregarExtrato(0);
      var qb=meuInventario['bau-'+e.b.id]||0,qc=meuInventario['chave-'+e.b.id]||0;
      $('bc-feito-txt').textContent='Você comprou '+n+'x '+it.nome+'. Agora você tem '+fmt(qb)+' '+(qb===1?'baú':'baús')+' e '+fmt(qc)+' '+(qc===1?'chave':'chaves')+' dessa cor.'+(qb&&qc?' Já dá pra abrir na página Baús!':qb?' Falta a chave pra abrir.':' Falta o baú pra usar a chave.');
      $('bc-passo1').hidden=true;$('bc-feito').hidden=false;
    });
  });
  /* ===== Roleta ao abrir baú (estilo abertura de caixa): faixa de prêmios que corre pro lado e desacelera até o sorteado.
     Cor da moldura = tipo do prêmio (18/12, cores no estilo das caixas de CS): azul = Cash (e baús/chaves), roxo = Points,
     rosa = Rubini Coins e boosts, vermelho = outfits, addons e auras, dourado (brilha) = Ferumbras Hat (Mage male/Summoner female),
     Golden Outfit Full e addons de Assassin, Warrior, Nightmare e Brotherhood. Quem sorteia é sempre o banco. ===== */
  function rlBase(b){return b.base||b.id}
  function rlLista(b){var id=rlBase(b);return b.raridade?(raridadePremios&&raridadePremios[id]):id==='diario'?diarioPremios:(id==='semanal'||id==='mensal')?(periodoPremios&&periodoPremios[id]):bauPremios[id]}
  function rlCarregar(b){if(b.raridade)carregarRaridadePremios();else if(rlBase(b)==='diario')carregarDiarioPremios();else if(b.porHoras)carregarPeriodoPremios()}
  var RL_CORES=['azul','roxo','rosa','vermelho','dourado'];
  function rlCorIdx(c){var i=RL_CORES.indexOf(c);return i<0?0:i}
  function rlCor(p){
    if(p.tipo==='gold_coins')return 'azul';if(p.tipo==='points')return 'roxo';if(p.tipo==='rubini_coins')return 'rosa';
    var DOURADO_OF={assassin:1,warrior:1,nightmare:1,brotherhood:1};
    if(p.tipo==='addon')return DOURADO_OF[p.outfit]||(Number(p.addon)===2&&((p.outfit==='mage'&&p.sexo==='male')||(p.outfit==='summoner'&&p.sexo==='female')))?'dourado':'vermelho';
    if(p.tipo==='outfit')return 'vermelho';
    if(p.tipo==='item'){
      if(BOOST_ITENS[p.item])return 'rosa';
      if(auraItem(p.item))return 'vermelho';
      if(pacoteDe(p.item))return /^(pacote-ferumbras-hat|full-(golden|mage|summoner|assassin|warrior))$/.test(p.item)?'dourado':'vermelho';
    }
    return 'azul';
  }
  function rlCores(l){
    l.forEach(function(p){p._cor=rlCor(p)});
  }
  function rlAchar(l,d){
    for(var i=0;i<l.length;i++){var p=l[i];if(p.tipo!==d.tipo)continue;
      if(p.tipo==='item'?p.item===d.item:p.tipo==='outfit'?p.outfit===d.outfit:p.tipo==='addon'?(p.outfit===d.outfit&&Number(p.addon)===Number(d.addon)&&(!p.sexo||!d.sexo||p.sexo===d.sexo)):Number(p.quantidade)===Number(d.quantidade))return p}
    return null;
  }
  function rlCurto(n){n=Number(n)||0;return n>=1e6?String(+(n/1e6).toFixed(2)).replace('.',',')+'M':n>=1e4?String(+(n/1e3).toFixed(1)).replace('.',',')+'k':fmt(n)}
  function rlNome(p){if(p.tipo==='item'&&itemNomePremio(p.item))return p.item_nome||itemNomePremio(p.item);return p.tipo==='addon'?'Addon '+p.addon+' '+outfitNome(p.outfit):p.tipo==='outfit'?outfitNome(p.outfit):p.tipo==='item'?(p.item_nome||p.item):rlCurto(p.quantidade)+' '+moedaNome(p.tipo)}
  function rlIco(p){
    if(p.tipo==='item'&&auraItem(p.item))return '<span class="rl-au'+auraCls(auraItem(p.item))+'"><canvas width="96" height="96" aria-hidden="true"></canvas></span>';
    if(premioVisual(p))return '<canvas class="rl-of" width="96" height="96" aria-hidden="true"></canvas>';
    if(p.tipo==='item')return itemIcoHtml(p.item);
    return '<span class="'+moedaIco(p.tipo)+'" aria-hidden="true"></span>';
  }
  function rlSorteiaVisual(l,rnd){
    // só visual: cada raridade aparece na faixa com um peso fixo (os raros aparecem bem mais do que saem de verdade); o resultado não muda
    var PESO=[16,10,7,4.5,3,2],pesos=l.map(function(p){return PESO[rarIdx(p.raridade)]}),tot=pesos.reduce(function(a,c){return a+c},0),x=rnd()*tot;
    for(var i=0;i<l.length;i++){x-=pesos[i];if(x<=0)return l[i]}return l[l.length-1];
  }
  function rlLeve(){return document.body.classList.contains('leve')||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}
  // som da roleta (feito aqui mesmo no navegador, sem arquivo): "tic" a cada prêmio que passa e um toque no fim pela cor do prêmio
  var rlAud=null,rlSom=true,rlUltTic=0;try{rlSom=localStorage.getItem('bnh-som-bau')!=='0'}catch(e){}
  function rlAudio(){if(!rlSom)return null;try{if(!rlAud){var A=window.AudioContext||window.webkitAudioContext;if(!A)return null;rlAud=new A()}if(rlAud.state==='suspended')rlAud.resume()}catch(e){return null}return rlAud}
  function rlNota(f,ini,dur,vol,forma){var a=rlAudio();if(!a)return;var t=a.currentTime+ini,o=a.createOscillator(),g=a.createGain();o.type=forma||'triangle';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.005);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+dur+0.02)}
  function rlTic(){var a=rlAudio();if(!a)return;var n=performance.now();if(n-rlUltTic<28)return;rlUltTic=n;rlNota(1900+Math.random()*120,0,0.035,0.12,'square');rlNota(950,0,0.03,0.08,'triangle')}
  function rlFimSom(cor){
    cor={dourado:'ouro',vermelho:'verm',rosa:'roxo'}[cor]||cor;
    var seq=cor==='ouro'?[[784,0],[988,.08],[1175,.16],[1568,.24],[1976,.34],[2349,.44]]:cor==='verm'?[[659,0],[880,.1],[1319,.2]]:cor==='roxo'?[[587,0],[880,.12]]:[[523,0],[659,.12]];
    seq.forEach(function(x){rlNota(x[0],x[1],cor==='ouro'?.9:.5,cor==='ouro'?.16:.12,'triangle')});
    if(cor==='ouro')for(var i=0;i<8;i++)rlNota(2600+Math.random()*1600,.5+i*.06,.18,.05,'sine');
  }
  function rlBotaoSom(){var bt=$('ab-som');if(!bt)return;bt.textContent=rlSom?'🔊':'🔇';bt.title=rlSom?'Som ligado (clique pra desligar)':'Som desligado (clique pra ligar)';bt.setAttribute('aria-label',bt.title);bt.setAttribute('aria-pressed',rlSom?'true':'false')}
  if($('ab-som')){rlBotaoSom();$('ab-som').addEventListener('click',function(){rlSom=!rlSom;try{localStorage.setItem('bnh-som-bau',rlSom?'1':'0')}catch(e){}rlBotaoSom();if(rlSom)rlTic()})}
  // 17/12: "semente" = número que decide a ordem da faixa. Com o mesmo número, o site e o overlay da live
  // mostram exatamente os mesmos prêmios passando, na mesma ordem, e param no mesmo ponto.
  function rlNovaSemente(){return 1+Math.floor(Math.random()*999999998)}
  function rlAleatorio(s){s=s>>>0;return function(){s=(s+0x6D2B79F5)>>>0;var t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
  // palco: onde a roleta aparece (padrão: janela de abrir baú; o overlay da live passa o dele)
  function rlGirar(b,d,fim,deNovo,palco,semente){
    var l=rlLista(b),pc=palco||$('ab-palco'),rnd=semente?rlAleatorio(semente):Math.random;
    if((b.porHoras||b.raridade)&&!l&&!deNovo){(b.raridade?carregarRaridadePremios:rlBase(b)==='diario'?carregarDiarioPremios:carregarPeriodoPremios)(function(){rlGirar(b,d,fim,true,palco,semente)});return}
    if(!l||!l.length){fim();return}
    rlCores(l);
    var ganhou=rlAchar(l,d)||{tipo:d.tipo,quantidade:d.quantidade,outfit:d.outfit,addon:d.addon,sexo:d.sexo,item:d.item,item_nome:d.item_nome};ganhou._cor=ganhou._cor||rlCor(ganhou);
    var N=48,W=40,tiles=[];for(var i=0;i<N;i++)tiles.push(i===W?ganhou:rlSorteiaVisual(l,rnd));
    // "quase": às vezes o prêmio mais raro do baú logo depois do sorteado, pra dar aquele frio na barriga
    var topo=Math.max.apply(null,l.map(function(p){return rlCorIdx(p._cor)})),ouros=topo>=3?l.filter(function(p){return rlCorIdx(p._cor)===topo}):[];if(ouros.length&&rlCorIdx(ganhou._cor)<topo&&rnd()<.35)tiles[W+1]=ouros[Math.floor(rnd()*ouros.length)];
    pc.innerHTML='<div class="rl" id="rl" title="Clique pra pular"><div class="rl-faixa" id="rl-faixa">'+tiles.map(function(p,i){return '<div class="rl-item rl-'+p._cor+'" data-i="'+i+'">'+rlIco(p)+'<span>'+rlNome(p)+'</span></div>'}).join('')+'</div><i class="rl-seta" aria-hidden="true"></i></div><div class="rl-res" id="rl-res" hidden></div>';
    var faixa=pc.querySelector('.rl-faixa'),rl=pc.querySelector('.rl'),itens=faixa.children;
    [].forEach.call(itens,function(el,i){var p=tiles[i],cv=el.querySelector('canvas');if(cv&&typeof ofDesenhar==='function')ofDesenhar(cv,premioDesenho(p,{pe:2}))});
    var passo=itens[1].offsetLeft-itens[0].offsetLeft,largura=itens[0].offsetWidth,vis=rl.clientWidth;
    var alvo=itens[W].offsetLeft+largura/2-vis/2+(rnd()-.5)*largura*.7,dur=rlLeve()?0:7750,t0=null,acabou=false,ultimo=-1;
    function pos(x){faixa.style.transform='translate3d('+(-x)+'px,0,0)';var c=Math.floor((x+vis/2)/passo);if(c!==ultimo){if(itens[ultimo])itens[ultimo].classList.remove('rl-meio');if(ultimo>=0&&!acabou)rlTic();ultimo=c;if(itens[c])itens[c].classList.add('rl-meio')}}
    function terminar(){if(acabou)return;acabou=true;pos(alvo);itens[W].classList.add('rl-ganhou');rlFimSom(ganhou._cor);rl.title='';setTimeout(fim,dur?450:0)}
    rl.addEventListener('click',terminar);
    if(!dur){terminar();return}
    // começa rápido e vai freando até parar (curva de desaceleração)
    function quadro(ts){if(acabou)return;if(t0==null)t0=ts;var t=Math.min(1,(ts-t0)/dur),e=1-Math.pow(1-t,4);pos(alvo*e);if(t<1)requestAnimationFrame(quadro);else terminar()}
    requestAnimationFrame(quadro);
  }
  // abrir
  function abrirBau(b){
    abBau=b;rlAudio();$('ab-erro').textContent='';$('ab-outro').hidden=true;$('ab-outfit').hidden=true;$('ab-tit').textContent=b.nome;
    if(!abJanela.open){if(abJanela.showModal)abJanela.showModal();else abJanela.setAttribute('open','')}
    abrirBauAgora();
  }
  function abrirBauAgora(){
    if(abOcupado||!abBau)return;abOcupado=true;var b=abBau,inicio=Date.now();
    $('ab-palco').innerHTML=bauIco(b,true)+'<p>Abrindo…</p>';$('ab-outro').hidden=true;$('ab-outfit').hidden=true;$('ab-erro').textContent='';$('ab-fechar').disabled=true;
    rlCarregar(b);
    var semente=rlNovaSemente();rlSementeEnviar=semente;
    (b.porHoras?sb.rpc('abrir_bau_horas',{p_bau:b.id}):b.raridade?(b.id==='divulgador'?sb.rpc('abrir_bau_divulgador'):sb.rpc('abrir_bau_raridade',{p_bau:b.id})):sb.rpc('abrir_bau',{p_bau:b.id})).then(function(r){
      rlSementeEnviar=0;
      setTimeout(function(){
        if(r.error){abOcupado=false;$('ab-fechar').disabled=false;var m=r.error.message||'';$('ab-palco').innerHTML=bauIco(b,false);
          $('ab-erro').textContent=/Faltam horas/.test(m)?'Ainda faltam horas de live pra abrir esse baú.':/já abriu esse baú/.test(m)?'Você já abriu esse baú. Ele libera de novo no próximo período.':/abrir_bau_horas|abrir_bau_raridade|abrir_bau_divulgador|ainda não foram cadastrados/.test(m)?'Esse baú ainda está sendo preparado. Tente mais tarde.':/não tem esse baú/.test(m)?'Você não tem mais esse baú.':/não tem a chave/.test(m)?'Você não tem mais a chave desse baú.':/Entre com/.test(m)?'Sua sessão acabou. Entre com a Twitch de novo.':/abrir_bau|function|schema/i.test(m)?'Os baús ainda estão sendo preparados. Tente mais tarde.':'Não deu pra abrir agora. Tente de novo em alguns minutos.';
          if(b.porHoras)carregarBausHoras();else carregarInventario();return}
        var d=r.data||{},raro=d.tipo==='addon'&&!d.repetido,html;abInvAba='outfits';
        // roleta: os prêmios passam pro lado e param no que o banco sorteou; só depois o resultado aparece
        rlGirar(b,d,function(){abOcupado=false;$('ab-fechar').disabled=false;
        if(b.porHoras)carregarBausHoras();else{meuInventario['bau-'+b.id]=Math.max(0,(meuInventario['bau-'+b.id]||0)-1);meuInventario['chave-'+b.id]=Math.max(0,(meuInventario['chave-'+b.id]||0)-1)}
        if(d.tipo==='item'&&d.item)meuInventario[d.item]=d.item_tem!=null?Number(d.item_tem):(meuInventario[d.item]||0)+Number(d.quantidade||1);
        atualizarSaldos(d.points,d.rubini_coins,d.gold_coins);desenharInventario();carregarExtrato(0);
        if(d.inventario&&d.item_inv){
          // regra de 07/12: outfit e addon viram item do Inventário (a pessoa aplica quando quiser; repetido fica guardado)
          meuInventario[d.item_inv]=d.item_inv_tem!=null?Number(d.item_inv_tem):(meuInventario[d.item_inv]||0)+1;
          var ehAddon=d.tipo==='addon',nomeP=ehAddon?addonTxt(d):outfitNome(d.outfit);
          html='<div class="ab-premio raro">'+(ehAddon?(/fhat/.test(addonHtml(d))?'<span class="fhat" aria-hidden="true"></span>':'<canvas class="ab-of" id="ab-of" width="128" height="128" aria-hidden="true"></canvas>'):'<canvas class="ab-of" id="ab-of" width="128" height="128" aria-hidden="true"></canvas>')+'<b>'+nomeP+'!</b><p>'+(d.repetido?'Você já tem esse na conta, então ele fica guardado no seu Inventário (vender e trocar: em breve).':'Foi pro seu Inventário, na Minha conta. Clique em Aplicar na conta quando quiser usar.')+'</p></div>';
          $('ab-outfit').hidden=false;
        }
        else if(d.tipo==='addon'&&!d.repetido){html='<div class="ab-premio raro">'+(/fhat/.test(addonHtml(d))?'<span class="fhat" aria-hidden="true"></span>':'<span class="ab-addon" aria-hidden="true">✦</span>')+'<b>'+addonTxt(d)+'!</b><p>'+(d.sexo?'Vale só no '+outfitNome(d.outfit)+' '+(d.sexo==='female'?'Female':'Male')+'. ':'')+(ofAchar(d.outfit).g==='livre'?'':'O outfit '+outfitNome(d.outfit)+' também foi liberado pra você, mesmo sem ser sub. ')+'Já está no seu Inventário, na Minha conta.</p></div>';$('ab-outfit').hidden=false;if(typeof carregarMeusOutfits==='function')carregarMeusOutfits()}
        else if(d.tipo==='addon'){html='<div class="ab-premio"><span class="rc gc" aria-hidden="true"></span><b>+'+fmt(Number(d.quantidade))+' Cash</b><p>Saiu o '+addonTxt(d)+', que você já tem. '+'O preço do baú e da chave voltou em Cash.'+'</p></div>'}
        else if(d.tipo==='outfit'&&!d.repetido){html='<div class="ab-premio raro"><canvas class="ab-of" id="ab-of" width="128" height="128" aria-hidden="true"></canvas><b>'+outfitNome(d.outfit)+'!</b><p>Outfit novo, male e female. Foi pro seu Inventário, na Minha conta: use quando quiser.</p></div>';$('ab-outfit').hidden=false;if(typeof carregarMeusOutfits==='function')carregarMeusOutfits()}
        else if(d.tipo==='outfit'){html='<div class="ab-premio"><span class="rc gc" aria-hidden="true"></span><b>+'+fmt(Number(d.quantidade))+' Cash</b><p>Saiu o '+outfitNome(d.outfit)+', que você já tem. Ganhou Cash no lugar.</p></div>'}
        else if(d.tipo==='item'&&pacoteDe(d.item)){var pc=pacoteDe(d.item);html='<div class="ab-premio raro"><canvas class="ab-of" id="ab-of-pc" width="128" height="128" aria-hidden="true"></canvas><b>'+(d.item_nome||pc.nome)+'!</b><p>'+pc.desc+'. Foi pro seu Inventário, na Minha conta: clique em Aplicar na conta quando quiser usar.</p></div>';$('ab-outfit').hidden=false}
        else if(d.tipo==='item'&&auraItem(d.item)){html='<div class="ab-premio raro"><span class="ab-au'+auraCls(auraItem(d.item))+'"><canvas id="ab-of-pc" width="128" height="128" aria-hidden="true"></canvas></span><b>'+(d.item_nome||auraDe(auraItem(d.item)).nome)+'!</b><p>'+(auraBonusTxt(auraItem(d.item))?'Bônus: '+auraBonusTxt(auraItem(d.item))+' a cada 10 min de live, depois de aplicar na conta. ':'')+'Foi pro seu Inventário (aba Auras), na Minha conta. Clique em Aplicar na conta e depois escolha ela no Set outfit.</p></div>';abInvAba='auras';$('ab-outfit').hidden=false}
        else if(d.tipo==='item'&&BOOST_ITENS[d.item]){html='<div class="ab-premio raro">'+boostIcoHtml(d.item)+'<b>+1 '+(d.item_nome||BOOST_ITENS[d.item].nome)+'!</b><p>Está no seu Inventário (aba Boosts). Clique em Ativar quando for assistir a live: o tempo só conta com a live rolando.</p></div>'}
        else if(d.tipo==='item'){html='<div class="ab-premio raro">'+itemIcoHtml(d.item)+'<b>+1 '+(d.item_nome||'item')+'!</b><p>Já está no seu Inventário.</p></div>'}
        else{html='<div class="ab-premio'+(d.tipo==='rubini_coins'?' raro':'')+'"><span class="'+moedaIco(d.tipo)+'" aria-hidden="true"></span><b>+'+fmt(Number(d.quantidade))+' '+moedaNome(d.tipo)+'</b><p>'+(d.tipo==='rubini_coins'?'As Rubini Coins já estão no seu saldo.':'Já está no seu saldo.')+'</p></div>'}
        var rlRes=$('rl-res');if(rlRes){rlRes.innerHTML=html;rlRes.hidden=false}else $('ab-palco').innerHTML=html;
        if($('ab-of-pc'))ofDesenhar($('ab-of-pc'),premioDesenho(d,{centrar:true}));
        if($('ab-of'))ofDesenhar($('ab-of'),{outfit:d.outfit,sexo:d.sexo||ofMeu.sexo,cores:ofMeu.cores,addons:d.tipo==='addon'?(d.addon||0):0,centrar:true});
        var qb=meuInventario['bau-'+b.id]||0,qc=meuInventario['chave-'+b.id]||0,da=b.porHoras?0:Math.min(qb,qc);
        if(da){$('ab-outro').hidden=false;$('ab-outro').textContent='Abrir outro ('+da+')'}
        },false,null,semente);
      },Math.max(0,700-(Date.now()-inicio)));
    });
  }
  function fecharAbrirBau(){if(abOcupado)return;if(abJanela.close)abJanela.close();else abJanela.removeAttribute('open')}
  $('ab-fechar').addEventListener('click',fecharAbrirBau);$('ab-outfit').addEventListener('click',fecharAbrirBau);
  $('ab-outro').addEventListener('click',abrirBauAgora);
  abJanela.addEventListener('click',function(e){if(e.target===abJanela)fecharAbrirBau()});
  abJanela.addEventListener('cancel',function(e){if(abOcupado)e.preventDefault()});
  var prJanela=$('pr-janela');
  // 21/12: Baús da Kick (kick-diario/kick-semanal/kick-mensal) têm os mesmos prêmios dos da Twitch
  function verPremios(id){
    var k=/^kick-(diario|semanal|mensal)$/.exec(id);if(!k)return verPremiosBau(id);
    verPremiosBau(k[1]);
    $('pr-tit').textContent+=' Kick';$('pr-ico').style.backgroundImage='var(--bau-'+id+')';
    $('pr-dica').textContent=$('pr-dica').textContent.replace('de live assistidas','de live assistidas na Kick')+' Mesmos prêmios do baú da Twitch.';
  }
  function verPremiosBau(id){
    if(id==='diario'){
      $('pr-tit').textContent='Baú Diário';$('pr-ico').className='bs-ico';$('pr-ico').style.backgroundImage='var(--bau-diario)';
      $('pr-dica').textContent='Abre 1 vez por dia, sem chave, com 3 horas de live assistidas no dia. Baús, chaves, boosts e outfits Retro vão pro seu Inventário. Boost você liga quando quiser; outfit libera male e female ao aplicar.';
      $('pr-lista').innerHTML='<li><span>Carregando…</span></li>';$('pr-outfits').innerHTML='';if($('pr-destaque'))$('pr-destaque').hidden=true;prJanela.classList.remove('pr-duas');
      if(prJanela.showModal)prJanela.showModal();else prJanela.setAttribute('open','');
      carregarDiarioPremios(function(){var l=diarioPremios;
        prMostrar(l)});
      return;
    }
    if(id==='semanal'||id==='mensal'){
      var sem=id==='semanal';
      $('pr-tit').textContent=sem?'Baú Semanal':'Baú Mensal';$('pr-ico').className='bs-ico';$('pr-ico').style.backgroundImage='var(--bau-'+id+')';
      $('pr-dica').textContent=(sem?'Abre 1 vez por semana (segunda a domingo), sem chave, com 30 horas de live assistidas na semana.':'Abre 1 vez por mês, sem chave, com 100 horas de live assistidas no mês.')+' Baús, chaves, boosts, outfits e auras vão pro seu Inventário. '+(sem?'As auras são uma moldura animada em volta do seu outfit e da sua foto: aplique pelo Inventário e escolha no Set outfit.':'Ferumbras Hat libera o Addon 1 e 2 do Mage (Male) e do Summoner (Female). Golden Outfit Full vem com os 2 addons, male e female.');
      $('pr-lista').innerHTML='<li><span>Carregando…</span></li>';$('pr-outfits').innerHTML='';if($('pr-destaque'))$('pr-destaque').hidden=true;prJanela.classList.remove('pr-duas');
      if(prJanela.showModal)prJanela.showModal();else prJanela.setAttribute('open','');
      carregarPeriodoPremios(function(){var l=periodoPremios[id];
        prMostrar(l)});
      return;
    }
    if(BAUS_RAR[id]){
      $('pr-tit').textContent=BAUS_RAR[id];$('pr-ico').className='bs-ico';$('pr-ico').style.backgroundImage='var(--bau-'+id+')';
      $('pr-dica').textContent=id==='divulgador'?'Abre com 1 Baú do Divulgador + 1 Chave do Divulgador. '+RAR_DICA[id]+' Boosts, auras e outfits vão pro seu Inventário.':'Abre com 1 '+BAUS_RAR[id]+' + 1 '+BAUS_RAR[id].replace('Baú','Chave do Baú')+'. '+RAR_DICA[id]+' Boosts, auras, baús, chaves e addons vão pro seu Inventário. A aura é uma moldura animada em volta do seu outfit e da sua foto.';
      $('pr-lista').innerHTML='<li><span>Carregando…</span></li>';$('pr-outfits').innerHTML='';if($('pr-destaque'))$('pr-destaque').hidden=true;prJanela.classList.remove('pr-duas');
      if(prJanela.showModal)prJanela.showModal();else prJanela.setAttribute('open','');
      carregarRaridadePremios(function(){prMostrar(raridadePremios[id])});
      return;
    }
    $('pr-ico').style.backgroundImage='';$('pr-dica').textContent='Addon vai pro seu Inventário e libera o outfit junto ao aplicar. Se sair um que você já tem, ele fica guardado lá.';
    var b=(bausLoja||[]).filter(function(x){return x.id===id})[0],lista=bauPremios[id];if(!b)return;
    $('pr-tit').textContent=b.nome;$('pr-ico').className='rc bau bau-'+id;
    prMostrar(lista);
    if(prJanela.showModal)prJanela.showModal();else prJanela.setAttribute('open','');
  }
  function fecharPremios(){if(prJanela.close)prJanela.close();else prJanela.removeAttribute('open')}
  $('pr-fechar').addEventListener('click',fecharPremios);prJanela.addEventListener('click',function(e){if(e.target===prJanela)fecharPremios()});
  document.addEventListener('click',function(e){if(!e.target.closest)return;if(e.target.closest('button,a,input,select,label,summary'))return;var t=e.target.closest('[data-premios]');if(t)verPremios(t.getAttribute('data-premios'))});
  document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.getAttribute&&e.target.getAttribute('data-premios')){e.preventDefault();verPremios(e.target.getAttribute('data-premios'))}});
  carregarBausLoja();
  desenharInventario();


  // abas da loja
  [].forEach.call(document.querySelectorAll('.lj-abas [data-aba]'),function(b){
    b.addEventListener('click',function(){
      [].forEach.call(document.querySelectorAll('.lj-abas [data-aba]'),function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false');$('lj-aba-'+x.dataset.aba).hidden=!on});
    });
  });
  carregarPremios();

