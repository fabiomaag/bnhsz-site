  /* ===== Level da conta e Hunts ===== */
  var HUNTS_PADRAO=[[1,'Level 0 a 8','Rat e Cave Rat','rat,cave-rat',0,280,1000],[2,'Level 0 a 8','Snake, Bug e Spider','snake,bug,spider',3,330,1150],[3,'Level 0 a 8','Troll, Orc e Minotaur','troll,orc,minotaur',6,370,1350],[4,'Level 8 a 20','Orc Spearman, Orc Warrior e Orc Berserker','orc-spearman,orc-warrior,orc-berserker',8,3400,1550],[5,'Level 8 a 20','Minotaur, Minotaur Archer, Guard e Mage','minotaur,minotaur-archer,minotaur-guard,minotaur-mage',12,3900,1750],[6,'Level 8 a 20','Dwarf, Dwarf Soldier e Dwarf Guard','dwarf,dwarf-soldier,dwarf-guard',16,4500,2000],[7,'Level 20 a 50','Cyclops, Cyclops Drone e Cyclops Smith','cyclops,cyclops-drone,cyclops-smith',20,10000,2250],[8,'Level 20 a 50','Stonerefiner','stonerefiner',30,11500,2550],[9,'Level 20 a 50','Dragon','dragon',40,13500,2900],[10,'Level 50 a 100','Adept, Acolyte e Enlightened of the Cult','adept-of-the-cult,acolyte-of-the-cult,enlightened-of-the-cult',50,27500,3250],[11,'Level 50 a 100','Ghoul, Mummy, Vampire e Stalker','ghoul,mummy,vampire,stalker',65,31500,3700],[12,'Level 50 a 100','Larva, Scarab e Ancient Scarab','larva,scarab,ancient-scarab',80,36000,4150],[13,'Level 100 a 200','Dragon e Dragon Lord','dragon,dragon-lord',100,158000,4700],[14,'Level 100 a 200','Lizard Chosen','lizard-chosen',130,182000,5300],[15,'Level 100 a 200','Hero, Renegade Knight, Cult Believer e Vicious Squire','hero,renegade-knight,cult-believer,vicious-squire',165,209000,6000],[16,'Level 200 a 250','Midnight, Dawnfire e Frost Flower Asura e Hellspawn','midnight-asura,dawnfire-asura,frost-flower-asura,hellspawn',200,240000,6800,'exp'],[17,'Level 200 a 250','Lumbering, Spiky e Menacing Carnivor','lumbering-carnivor,spiky-carnivor,menacing-carnivor',200,212000,9800,'cash'],[18,'Level 200 a 250','Medusa, Serpent Spawn, Hydra e Eternal Guardian','medusa,serpent-spawn,hydra,eternal-guardian',200,225000,8200,'equilibrada'],[19,'Level 250 a 300','Lava Golem, Weeper, Magma Crawler e Lost Berserker','lava-golem,weeper,magma-crawler,lost-berserker',250,275000,7700,'exp'],[20,'Level 250 a 300','Frazzlemaw e Silencer','frazzlemaw,silencer',250,245000,11100,'cash'],[21,'Level 250 a 300','Choking Fear e Retching Horror','choking-fear,retching-horror',250,260000,9300,'equilibrada'],[22,'Level 300+','Flimsy Lost Soul, Mean Lost Soul e Grim Reaper','flimsy-lost-soul,mean-lost-soul,grim-reaper',300,510000,8700,'exp'],[23,'Level 300+','Guzzlemaw, Frazzlemaw e Silencer','guzzlemaw,frazzlemaw,silencer',300,445000,12600,'cash'],[24,'Level 300+','Crazed Winter e Summer Vanguard e Rearguard','crazed-winter-vanguard,crazed-winter-rearguard,crazed-summer-vanguard,crazed-summer-rearguard',300,480000,10500,'equilibrada'],[25,'Level 400+','Naga Warrior, Naga Archer e Makara','naga-warrior,naga-archer,makara',400,840000,9800,'exp'],[26,'Level 400+','Falcon Knight e Falcon Paladin','falcon-knight,falcon-paladin',400,735000,14200,'cash'],[27,'Level 400+','Cobra Assassin, Cobra Scout e Cobra Vizier','cobra-assassin,cobra-scout,cobra-vizier',400,785000,11900,'equilibrada'],[28,'Level 500+','Livraria de Energy','energetic-book,brain-squid,energuardian-of-tales',500,1195000,11100,'exp'],[29,'Level 500+','Livraria de Ice','icecold-book,squid-warden,animated-feather',500,1045000,16000,'cash'],[30,'Level 500+','Livraria de Fire','burning-book,rage-squid,guardian-of-tales',500,1120000,13400,'equilibrada'],[31,'Level 600+','Spellreaper, Hellhunter e Brinebrute Inferniarch','spellreaper-inferniarch,hellhunter-inferniarch,brinebrute-inferniarch',600,1590000,12500,'exp'],[32,'Level 600+','Bulltaur Brute, Alchemist e Forgepriest','bulltaur-brute,bulltaur-alchemist,bulltaur-forgepriest',600,1390000,18100,'cash'],[33,'Level 600+','True Midnight, True Dawnfire e True Frost Flower Asura','true-midnight-asura,true-dawnfire-asura,true-frost-flower-asura',600,1490000,15100,'equilibrada'],[34,'Level 700+','Gnomprona 1','undertaker,nighthunter,sulphider',700,2015000,14100,'exp'],[35,'Level 700+','Gnomprona 3','hulking-prehemoth,sabretooth,emerald-tortoise',700,1765000,20500,'cash'],[36,'Level 700+','Gnomprona 2','noxious-ripptor,mantosaurus,mercurial-menace',700,1890000,17100,'equilibrada'],[37,'Level 800+','Soul War: Ebb and Flow','bony-sea-devil,capricious-phantom,turbulent-elemental',800,2470000,15900,'exp'],[38,'Level 800+','Soul War: Claustrophobic Inferno','brachiodemon,infernal-demon,infernal-phantom',800,2160000,23200,'cash'],[39,'Level 800+','Soul War: Rotten Wasteland','branchy-crawler,mould-phantom,rotten-golem',800,2315000,19300,'equilibrada'],[40,'Level 900+','Rotten Blood: Gloom Pillars','darklight-construct,darklight-emitter,wandering-pillar,converter',900,2940000,18000,'exp'],[41,'Level 900+','Soul War: Mirrored Nightmare','many-faces,distorted-phantom',900,2570000,26200,'cash'],[42,'Level 900+','Soul War: Furious Crater','cloak-of-terror,vibrant-phantom,courage-leech',900,2755000,21800,'equilibrada'],[43,'Level 1000+','Rotten Blood: Jaded Roots','bloated-man-maggot,oozing-corpus,mycobiontic-beetle,sopping-corpus',1000,3420000,20300,'exp'],[44,'Level 1000+','Rotten Blood: Darklight Core','darklight-source,darklight-striker,darklight-matter,walking-pillar',1000,2990000,29600,'cash'],[45,'Level 1000+','Rotten Blood: Putrefactory','rotten-man-maggot,sopping-carcass,oozing-carcass,meandering-mushroom',1000,3205000,24600,'equilibrada']].map(function(h){return{id:h[0],faixa:h[1],nome:h[2],sprites:h[3],level_min:h[4],exp_bloco:h[5],cash_bloco:h[6],tipo:h[7]||null}});
  var hunts=HUNTS_PADRAO,huntsProntas=false,minhaExp=0,minhaHunt=1,escolhendo=false;
  function expDoLevel(l){var k=l-1;return l<=1?0:Math.round((50*k*k*k-150*k*k+400*k)/3)}
  function levelDaExp(e){e=Number(e)||0;if(e<=0)return 0;var l=1;while(expDoLevel(l+1)<=e)l++;return l}
  function huntAtual(){var lv=levelDaExp(minhaExp),h=null;hunts.forEach(function(x){if(x.id===minhaHunt&&x.level_min<=lv)h=x});if(!h)hunts.forEach(function(x){if(x.level_min<=lv&&(!h||x.level_min>=h.level_min))h=x});return h||hunts[0]}
  function desenharLevel(){
    var lv=levelDaExp(minhaExp);$('mc-lv').textContent=lv;
    var de=lv<1?0:expDoLevel(lv),ate=expDoLevel(Math.max(lv,1)+1),pct=lv<1?0:Math.max(0,Math.min(100,(minhaExp-de)/(ate-de)*100));
    $('mc-lv-barra').style.width=pct+'%';$('lv-lv').textContent=lv;$('lv-lv-barra').style.width=pct+'%';$('br-lv-num').textContent=lv;$('br-lv-barra').style.width=pct+'%';$('br-lv').title='Level '+lv+(lv<1?'':' · '+Math.floor(pct)+'% pro level '+(lv+1))+' (abrir Leveling)';
    $('mc-lv-txt').textContent=$('lv-lv-txt').textContent=lv<1?'Assista 10 minutos de live pra começar a upar':fmt(minhaExp)+' EXP · faltam '+fmt(ate-minhaExp)+' pro level '+(lv+1);
  }
  var TIPO_HUNT={exp:'Mais EXP',cash:'Mais Cash',equilibrada:'Equilibrada'};
  function sprite(n){return 'mapa/sprites/'+n+'.gif'}
  function desenharHunts(){
    var lv=levelDaExp(minhaExp),at=huntAtual();
    $('mc-hunt-img').src=sprite(at.sprites.split(',')[0]);$('mc-hunt-nome').textContent=at.nome;$('lv-hb-atual').textContent=at.nome;$('lv-hb-img').src=sprite(at.sprites.split(',')[0]);
    var box=$('mc-hunts-lista');box.textContent='';var faixas={},ordem=[];
    hunts.forEach(function(h){if(!faixas[h.faixa]){faixas[h.faixa]=[];ordem.push(h.faixa)}faixas[h.faixa].push(h)});
    ordem.forEach(function(f){
      var sec=document.createElement('div');sec.className='hf';var t=document.createElement('h4');t.textContent=f;sec.appendChild(t);
      var l=document.createElement('div');l.className='hf-lista';
      faixas[f].forEach(function(h){
        var ok=lv>=h.level_min,b=document.createElement('button');b.type='button';b.className='hc'+(ok?'':' trancada')+(h.id===at.id?' atual':'');
        b.disabled=!ok||h.id===at.id||escolhendo;
        var sp='';h.sprites.split(',').forEach(function(n){sp+='<img src="'+sprite(n)+'" alt="" width="64" height="64" loading="lazy">'});
        b.innerHTML='<span class="hc-sprites">'+sp+'</span><b></b>'+(TIPO_HUNT[h.tipo]?'<span class="hc-tipo hc-tipo-'+h.tipo+'">'+TIPO_HUNT[h.tipo]+'</span>':'')+'<span class="hc-lv">'+(ok?'Level '+h.level_min+'+':'Libera no level '+h.level_min)+'</span><span class="hc-ganho"><span><em>+'+fmt(h.exp_bloco)+'</em> EXP</span><span><span class="rc gc" aria-hidden="true"></span><em>+'+fmt(h.cash_bloco)+'</em> Cash</span><span>a cada 10 min</span></span>'+(h.id===at.id?'<span class="hc-tag">Caçando</span>':'');
        b.querySelector('b').textContent=h.nome;
        b.setAttribute('aria-label',h.nome+', '+(ok?(h.id===at.id?'caçando agora':'escolher esta hunt'):'libera no level '+h.level_min));
        b.addEventListener('click',function(){escolherHunt(h)});
        l.appendChild(b);
      });
      sec.appendChild(l);box.appendChild(sec);
    });
  }
  function escolherHunt(h){
    if(!usuario||escolhendo)return;var msg=$('mc-hunts-msg');
    if(!huntsProntas){msg.textContent='As hunts ainda estão sendo ligadas. Volte daqui a pouco.';return}
    escolhendo=true;msg.textContent='';var antes=minhaHunt;minhaHunt=h.id;desenharHunts();
    sb.rpc('escolher_hunt',{p_hunt:h.id}).then(function(r){
      escolhendo=false;if(!r.error)lvHunts(false);if(r.error){minhaHunt=antes;msg.textContent=/Level baixo/.test(r.error.message||'')?'Você ainda não tem level pra essa hunt.':'Não deu pra trocar agora. Tente de novo.'}
      desenharHunts();
    },function(){escolhendo=false;minhaHunt=antes;msg.textContent='Não deu pra trocar agora. Tente de novo.';desenharHunts()});
  }
  function mostrarLevel(p){if(!p)return;if(p.exp!=null)minhaExp=Number(p.exp)||0;if(p.hunt_id!=null)minhaHunt=Number(p.hunt_id)||1;desenharLevel();desenharHunts()}
  function carregarHunts(){
    if(huntsProntas)return desenharHunts();
    guardado('hunts',60,function(){return sb.from('hunts').select('*').order('id')}).then(function(r){if(r.data&&r.data.length){hunts=r.data;huntsProntas=true}desenharHunts()});
  }
  // botão "Hunts" do Leveling: abre o painel com as hunts (igual ao calendário das recompensas diárias)
  var lvHbBtn=$('lv-hb-btn'),lvHbPop=$('lv-hb-pop');
  function lvHunts(abrir){lvHbPop.hidden=!abrir;lvHbBtn.setAttribute('aria-expanded',abrir?'true':'false')}
  lvHbBtn.addEventListener('click',function(e){e.stopPropagation();lvHunts(lvHbPop.hidden)});
  lvHbPop.addEventListener('click',function(e){e.stopPropagation()});
  document.addEventListener('click',function(e){if(!lvHbPop.hidden&&!lvHbPop.contains(e.target))lvHunts(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!lvHbPop.hidden){lvHunts(false);lvHbBtn.focus()}});
  desenharLevel();desenharHunts();
  var perfilCarregado=false;// 15/12: se o banco não respondeu, o próximo aviso do login tenta de novo
  function mostrarLogado(sessao){
    var u=sessao.user,md=u.user_metadata||{};usuario=u;$('mc-foto-msg').textContent='';perfilCarregado=false;kickBotao(false);
    preencher(md.nickname||md.slug||md.name||'viewer',md.name||'',md.avatar_url||md.picture||'',0,0);
    fora.hidden=true;dentro.hidden=false;barra.querySelector('.br-fora').hidden=true;barra.querySelector('.br-dentro').hidden=false;mcFora.hidden=true;mcDentro.hidden=false;$('lv-fora').hidden=true;$('lv-dentro').hidden=false;$('br-lv').hidden=false;
    sb.from('perfis').select('*').eq('id',u.id).maybeSingle().then(function(r){
      if(r.data){perfilCarregado=true;var p=r.data;preencher(p.nome||$('mc-nome').textContent,p.twitch_login||md.name||'',p.foto_url||md.avatar_url||'',p.points,p.rubini_coins);mostrarGold(p.gold_coins);mostrarLevel(p);outfitDoPerfil(p);ppMinhaConta(p);kickDoPerfil(p)}
    });
    sb.rpc('sou_admin').then(function(r){
      admin=r.data===true;$('lat-admin').hidden=!admin;
      // entrou pelo botão da página do chat (/chat/) e a Twitch devolveu pra cá: volta pra lá
      try{var vc=+sessionStorage.getItem('bnh-voltar-chat')||0;sessionStorage.removeItem('bnh-voltar-chat');if(admin&&Date.now()-vc<600000){location.href='/chat/';return}}catch(e){}
      if(location.hash==='#admin-resgates')abrirAdmin();
    });
    carregarExtrato(0);
    sb.rpc('meu_tempo_assistido').then(function(r){var t=r.data,el=$('mc-tempo');if(!t||!t.minutos_total){el.hidden=true;return}var h=Math.floor(t.minutos_total/60),m=t.minutos_total%60;el.innerHTML='Tempo assistido: <b>'+(h?h+'h ':'')+m+'min</b> em '+t.lives+(t.lives===1?' live':' lives');el.hidden=false});
    carregarFarm();carregarHunts();carregarMeusOutfits();carregarMeusBoosts();carregarInventario();if(window.bnhDiaria)window.bnhDiaria();
  }

