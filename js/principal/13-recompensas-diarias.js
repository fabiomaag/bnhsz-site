  // ===== Recompensas diárias: season mensal (calendário da barra) =====
  // Os prêmios e as regras de verdade ficam no banco (seasons, season_premios, minha_season, abrir_presente).
  var SEASON_PADRAO=(function(){var m=[['points',75],['gold_coins',50000],['points',100],['gold_coins',60000],['boost-exp-50',1],['points',100],['bau-prata',1],['gold_coins',70000],['points',125],['gold_coins',80000],['bau-lendario',1],['points',125],['gold_coins',90000],['chave-prata',1],['chave-lendario',1],['gold_coins',90000],['boost-exp-100',1],['points',150],['gold_coins',100000],['points',150],['rubini_coins',3],['gold_coins',100000],['points',150],['gold_coins',110000],['points',175],['gold_coins',120000],['points',225],['bau-mitico',1],['gold_coins',130000],['rubini_coins',7],['chave-mitico',1]];return m.map(function(x,i){return{dia:i+1,horas:i<7?0:i<14?7:i<21?14:21,moeda:x[0],quantidade:x[1]}})})();
  var CLASSE_MOEDA={points:'rc pc',rubini_coins:'rc',gold_coins:'rc gc'};
  var season={nome:'Season de Dezembro',inicio:'2026-12-01',fim:'2026-12-31',estado:'antes',premios:SEASON_PADRAO,abertos:0,abriu_hoje:false,vira:0,ok:false,carregou:false},presAbrindo=false,presGanhou=null,presErro='';
  function curto(n){n=Number(n)||0;if(n>=1e6)return (Math.round(n/1e5)/10).toLocaleString('pt-BR')+'kk';if(n>=1e3)return (Math.round(n/100)/10).toLocaleString('pt-BR')+'k';return String(n)}
  function tempoTxt(seg){var h=Math.floor(seg/3600),m=Math.max(1,Math.ceil((seg%3600)/60));if(m===60){h++;m=0}return h?h+'h'+(m?' '+m+'min':''):m+'min'}
  function dataBR(d){var x=String(d||'').split('-');return x.length===3?x[2]+'/'+x[1]:''}
  // prêmios que não são moeda (baú, chave, boost): vão pro inventário / boosts da pessoa
  var ITENS_SEASON={
    'bau-twitch':{nome:'Baú da Twitch',curto:'Baú',cls:'rc br-it',img:'--bau-twitch',tipo:'twitch'},
    'chave-twitch':{nome:'Chave do Baú da Twitch',curto:'Chave',cls:'rc br-ch',img:'--chave-twitch',tipo:'twitch'},
    'bau-lendario':{nome:'Baú Lendário',curto:'Baú',cls:'rc br-it',img:'--bau-lendario',tipo:'lendario'},
    'chave-lendario':{nome:'Chave do Baú Lendário',curto:'Chave',cls:'rc br-ch',img:'--chave-lendario',tipo:'lendario'},
    'bau-mitico':{nome:'Baú Mítico',curto:'Baú',cls:'rc br-it',img:'--bau-mitico',tipo:'mitico'},
    'chave-mitico':{nome:'Chave do Baú Mítico',curto:'Chave',cls:'rc br-ch',img:'--chave-mitico',tipo:'mitico'},
    'bau-prata':{nome:'Baú de Prata',curto:'Baú',cls:'rc bau bau-prata br-it',tipo:'prata'},
    'chave-prata':{nome:'Chave do Baú de Prata',curto:'Chave',cls:'rc bau-prata br-ch',img:'--chave',tipo:'prata'},
    'boost-exp-50':{nome:'Boost de 50% de EXP',curto:'+50%',cls:'rc br-it br-bst',img:'--boost-exp-azul',tipo:'boost'},
    'boost-exp-100':{nome:'Boost de 100% de EXP',curto:'+100%',cls:'rc br-it br-bst',img:'--boost-exp-dourada',tipo:'boost'}
  };
  function moedaHtml(moeda){var it=ITENS_SEASON[moeda];if(it)return '<span class="'+it.cls+'"'+(it.img?' style="background-image:var('+it.img+')"':'')+' aria-hidden="true"></span>';return '<span class="'+(CLASSE_MOEDA[moeda]||'rc')+'" aria-hidden="true"></span>'}
  function presenteTxt(moeda,q){var it=ITENS_SEASON[moeda];if(it)return (q>1?q+'x ':'')+it.nome;return fmt(q)+' '+(NOMES[moeda]||moeda)}
  function premioCurto(moeda,q){var it=ITENS_SEASON[moeda];return it?it.curto:curto(q)}
  function desenharSeason(){
    var ol=$('br-dias'),ac=$('br-acao'),pr=season.premios,logado=!!usuario&&season.ok,prox=season.abertos+1;
    $('br-season').textContent=season.nome+' · '+dataBR(season.inicio)+' a '+dataBR(season.fim);
    var tot={points:0,rubini_coins:0,gold_coins:0},itens='';pr.forEach(function(x){if(ITENS_SEASON[x.moeda])itens+=moedaHtml(x.moeda);else tot[x.moeda]=(tot[x.moeda]||0)+x.quantidade});
    $('br-total').innerHTML='<span>No mês</span><span>'+moedaHtml('points')+fmt(tot.points)+'</span><span>'+moedaHtml('rubini_coins')+fmt(tot.rubini_coins)+'</span><span>'+moedaHtml('gold_coins')+fmt(tot.gold_coins)+'</span>'+(itens?'<span class="br-tot-it">'+itens+'</span>':'');
    ol.textContent='';
    var hojeDia=logado&&season.estado==='rolando'?(season.abriu_hoje?season.abertos:prox):0;
    pr.forEach(function(x){
      var li=document.createElement('li'),feito=logado&&x.dia<=season.abertos,hoje=x.dia===hojeDia;
      li.className=(x.moeda==='rubini_coins'?'rubi':ITENS_SEASON[x.moeda]?'it-'+ITENS_SEASON[x.moeda].tipo:'')+(x.dia===pr.length?' ultimo':'')+(feito?' feito':'')+(hoje?' hoje':'');
      li.innerHTML='Dia '+x.dia+moedaHtml(x.moeda)+'<b>'+premioCurto(x.moeda,x.quantidade)+'</b>';
      li.title='Dia '+x.dia+': '+presenteTxt(x.moeda,x.quantidade)+(feito?' (já aberto)':x.horas?' (precisa de '+x.horas+'h de live na season)':'');
      li.setAttribute('aria-label',li.title);
      if(hoje&&presGanhou){li.classList.add('abriu');var f=document.createElement('span');f.className='br-mais';f.textContent='+'+(ITENS_SEASON[presGanhou.moeda]?presGanhou.quantidade:curto(presGanhou.quantidade));li.appendChild(f)}
      ol.appendChild(li);
    });
    var tem=!usuario||(season.ok&&season.estado==='rolando'&&!season.abriu_hoje&&prox<=pr.length);brCal.classList.toggle('tem',tem);
    if(!usuario){ac.innerHTML='<button class="btn btn-roxo" type="button" id="br-d-entrar">Entrar pra abrir os presentes</button>';$('br-d-entrar').onclick=function(){login()};return}
    if(!season.ok){ac.innerHTML=season.carregou?'<span class="br-eb">Em breve</span>':'';return}
    function info(txt,peq,moeda,ok){ac.innerHTML='<div class="br-info'+(ok?' ok':'')+'">'+moedaHtml(moeda)+'<div></div></div>';var d=ac.querySelector('.br-info div');d.innerHTML=txt+(peq?'<small></small>':'');if(peq)d.querySelector('small').textContent=peq}
    if(season.estado==='antes'){info('<b>Começa em '+dataBR(season.inicio)+'.</b>','O primeiro presente libera em '+tempoTxt(season.vira)+'. Volte amanhã!','points');return}
    if(season.estado==='acabou'){info('<b>Essa season acabou.</b>','A próxima chega em breve.','points');return}
    if(season.abriu_hoje){
      var g=presGanhou,amanha=pr[season.abertos];
      info(g?'Você ganhou <b>'+presenteTxt(g.moeda,g.quantidade)+'</b>!'+(ITENS_SEASON[g.moeda]?(ITENS_SEASON[g.moeda].tipo==='boost'?' Já está ligada nas suas lives (<a href="#loja">ver na Loja</a>).':' Já está no seu <a href="#minha-conta" data-abrir-inv="'+(/^chave/.test(g.moeda)?'chaves':'baus')+'">Inventário</a>.'):''):'Presente de hoje já aberto.',amanha?'Amanhã: Dia '+amanha.dia+' ('+(ITENS_SEASON[amanha.moeda]?'':'+')+presenteTxt(amanha.moeda,amanha.quantidade)+'). Libera em '+tempoTxt(season.vira)+'.':'Você abriu todos os presentes da season!',g?g.moeda:'points',true);return;
    }
    if(prox>pr.length){info('<b>Você abriu todos os presentes!</b>','Aguarde a próxima season.','points',true);return}
    var px=pr[prox-1];
    if(px.horas&&season.minutos<px.horas*60){var falta=px.horas*60-season.minutos;info('<b>Dia '+px.dia+' trancado.</b> Precisa de '+px.horas+'h de live assistida nesta season.','Você tem '+horasTxt(season.minutos)+'. Faltam '+horasTxt(falta)+' (conta com a extensão ligada).',px.moeda);return}
    ac.innerHTML='<button class="btn btn-roxo" type="button" id="br-d-abrir" aria-label="Abrir presente do Dia '+px.dia+', ganha '+presenteTxt(px.moeda,px.quantidade)+'">Abrir presente<span class="br-val">'+moedaHtml(px.moeda)+(ITENS_SEASON[px.moeda]?ITENS_SEASON[px.moeda].curto:'+'+curto(px.quantidade))+'</span></button>'+(presErro?'<p class="br-erro"></p>':'');
    if(presErro)ac.querySelector('.br-erro').textContent=presErro;
    var bt=$('br-d-abrir');bt.disabled=presAbrindo;if(presAbrindo)bt.firstChild.textContent='Abrindo… ';bt.onclick=abrirPresente;
  }
  function carregarSeason(){
    sb.rpc('minha_season').then(function(r){
      season.carregou=true;var x=r.data;
      if(r.error||!x||!x.season){season.ok=false;desenharSeason();return}
      season.ok=true;season.nome=x.nome;season.inicio=x.inicio;season.fim=x.fim;season.estado=x.estado;
      if(x.premios&&x.premios.length)season.premios=x.premios;
      season.abertos=x.abertos||0;season.abriu_hoje=!!x.abriu_hoje;season.vira=x.segundos_para_virar||0;season.minutos=Number(x.minutos_season)||0;
      desenharSeason();
    },function(){season.carregou=true;season.ok=false;desenharSeason()});
  }
  function horasTxt(m){m=Math.max(0,Math.round(m));var h=Math.floor(m/60),r=m%60;return h?h+'h'+(r?String(r).padStart(2,'0'):''):r+' min'}
  function abrirPresente(){
    if(presAbrindo)return;presAbrindo=true;presErro='';desenharSeason();
    sb.rpc('abrir_presente').then(function(r){
      presAbrindo=false;
      if(r.error){
        var m=r.error.message||'';
        if(/já aberto|todos os presentes|Nenhuma season|Faltam horas/.test(m)){presGanhou=null;carregarSeason();return}
        presErro=/Entre com/.test(m)?'Sua sessão acabou. Entre com a Twitch de novo.':'Não deu pra abrir agora. Tente de novo em alguns minutos.';
        desenharSeason();return;
      }
      var x=r.data||{};presGanhou={moeda:x.moeda,quantidade:Number(x.quantidade)||0};if(window.bnhInventario)window.bnhInventario();if(/^boost-/.test(x.moeda||''))carregarMeusBoosts();season.abertos=x.dia||season.abertos+1;season.abriu_hoje=true;
      atualizarSaldos(x.points,x.rubini_coins,x.gold_coins);
      desenharSeason();
      carregarExtrato(0);
    },function(){presAbrindo=false;presErro='Não deu pra abrir agora. Tente de novo em alguns minutos.';desenharSeason()});
  }
  window.bnhDiaria=function(){presGanhou=null;presErro='';desenharSeason();carregarSeason()};
  // 15/12: não pede a season aqui: o login (mostrarLogado/mostrarDeslogado) já pede logo em seguida
  desenharSeason();

