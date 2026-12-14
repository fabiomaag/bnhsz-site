// Guias > Wheel of Destiny (página #guia-wheel): montador da Roda do Destino.
// Só Knight e Druid (as vocações dos guias do site). Dados conferidos na TibiaWiki (Roda do Destino,
// update de inverno 2026) e na base aberta dos servidores (opentibiabr/canary): fatias, vizinhas, bônus.
//
// Roda: 4 domínios (verde em cima à esquerda, vermelho em cima à direita, roxo embaixo à direita,
// azul embaixo à esquerda), 9 fatias cada (50, 75x2, 100x3, 150x2, 200). Pontos = level - 50 (+ extras).
// Uma fatia só recebe pontos se for a do meio (50) ou se uma vizinha estiver cheia.
// Bônus de convicção (magias, skill, leech, Gem Vessel, Revelation Mastery) só valem com a fatia cheia.
// Revelação de cada domínio: 250 / 500 / 1000 pontos no domínio (Revelation Mastery cheia soma 125).
//
// RODA DO BNH: preencha BNH_RODAS.knight / BNH_RODAS.druid com {level:..., pts:{'B50':50,...}, nota:'...'}
// (as chaves das fatias estão em FATIAS). Enquanto estiver null, aparece "Em breve".
(function(){
  var raiz=document.getElementById('gw-app');
  if(!raiz)return;

  var BNH_RODAS={knight:null,druid:null};

  var VOC={
    knight:{nome:'Knight',img:'@embutir/img/wheel-knight.png',hp:3,mp:1,cap:5,skill:'Skill de ataque (espada/machado/clava)'},
    druid:{nome:'Druid',img:'@embutir/img/wheel-druid.png',hp:1,mp:6,cap:2,skill:'Magic Level'}
  };
  var DOM={
    g:{nome:'Verde',cor:'#39d98a',ini:270,fim:360,dir:-1},
    r:{nome:'Vermelho',cor:'#ff5470',ini:0,fim:90,dir:1},
    p:{nome:'Roxo',cor:'#c13cff',ini:90,fim:180,dir:1},
    b:{nome:'Azul',cor:'#4aa8ff',ini:180,fim:270,dir:-1}
  };
  var ANEL=[50,75,100,150,200], POR_ANEL=[1,2,3,2,1];
  var RAIO=[[40,82],[82,124],[124,168],[168,210],[210,252]];
  var MITIG=0.03, LIFE=0.75, MANA=0.25;

  // Magias melhoradas (Aug I com 1 fatia cheia, Aug II com as 2)
  var MAGIAS={
    knight:{
      fb:{n:'Fierce Berserk',ab:'Berserk',a:['-30 de mana para usar','+10% de dano base']},
      fs:{n:'Front Sweep',ab:'Sweep',a:['+40% de dano base','Área maior (5 sqm)']},
      gs:{n:'Groundshaker',ab:'Ground.',a:['-2 s de recarga','+12,5% de dano base']},
      iwc:{n:'Intense Wound Cleansing',ab:'Wound C.',a:['+125% de cura base','-300 s de recarga']},
      ss:{n:'Shield Slam',ab:'S. Slam',a:['+15% de life leech','+25% de redução de dano (75% no total)']}
    },
    druid:{
      fk:{n:'Forked Spells',ab:'Forked',a:['-2 s de recarga das magias','As magias pegam 1 alvo a mais']},
      hf:{n:'Heal Friend',ab:'H. Friend',a:['+4% de cura base','+6% de cura base']},
      ne:{n:"Nature's Embrace",ab:'Embrace',a:['+11% de cura base','-10 s de recarga']},
      siw:{n:'Strong Ice Wave',ab:'Ice Wave',a:['+6% de dano base','Área maior']},
      tw:{n:'Terra Wave',ab:'T. Wave',a:['+6,5% de dano base','+10% de life leech na magia']}
    }
  };
  // Bônus especiais das fatias de 200
  var ESPECIAIS={
    knight:{
      bi:{n:'Battle Instinct',ab:'Instinct',d:'Com 5 ou mais criaturas em volta, ganha +6 de shielding e +1 de skill de ataque. Cada criatura a mais (até 8) dá mais +6 e +1.'},
      bh:{n:'Battle Healing',ab:'B. Heal',d:'Cura um pouco de vida para cada criatura desafiada. A cura dobra abaixo de 60% de vida e triplica abaixo de 30%.'}
    },
    druid:{
      hl:{n:'Healing Link',ab:'H. Link',d:"Ao curar alguém com Nature's Embrace ou Heal Friend, você também se cura em 10% dessa cura."},
      rm:{n:'Runic Mastery',ab:'Runic',d:'Ao usar uma runa, 25% de chance de aumentar o magic level em 10% (20% em runas feitas pela sua vocação).'}
    }
  };
  // Revelações (uma por domínio). Valores por estágio I / II / III.
  var REVEL={
    knight:{
      g:{n:'Gift of Life',d:['Se um ataque for te matar (e o excesso de dano for menor que 20% da vida), você é curado em 20% da vida máxima e as recargas caem 60 s. Volta em 30 h (só conta em batalha).','Mesma coisa, curando 25% da vida. Volta em 20 h.','Mesma coisa, curando 30% da vida. Volta em 10 h.']},
      r:{n:"Executioner's Throw",d:['Magia nova: arremessa a arma no alvo e pula em mais 2 inimigos perto. +100% de dano em quem tem menos de 30% de vida. Recarga 18 s, 225 de mana.','Pula em 3 inimigos, +125% de dano. Recarga 14 s.','Pula em 4 inimigos, +150% de dano. Recarga 10 s.']},
      p:{n:'Avatar of Steel',d:['Magia nova: vira um avatar por 15 s, com 5% de redução de dano e todo ataque crítico com +5% de dano crítico. Recarga 120 min.','10% de redução e +10% de dano crítico. Recarga 90 min.','15% de redução e +15% de dano crítico. Recarga 60 min.']},
      b:{n:'Combat Mastery',d:['+10 de defesa do escudo. Com arma de duas mãos, +4% de dano crítico extra.','+20 de defesa do escudo e +8% de dano crítico extra.','+30 de defesa do escudo e +12% de dano crítico extra.']}
    },
    druid:{
      g:{n:'Gift of Life',d:['Se um ataque for te matar, você é curado em 20% da vida e 20% da mana máximas e as recargas caem 60 s. Volta em 30 h (só conta em batalha).','Mesma coisa, curando 25%. Volta em 20 h.','Mesma coisa, curando 30%. Volta em 10 h.']},
      r:{n:'Blessing of the Grove',d:['Sua cura aumenta 6% quando o alvo está entre 30% e 60% de vida, e 12% quando está abaixo de 30%.','+9% e +18%.','+12% e +24%.']},
      p:{n:'Avatar of Nature',d:['Magia nova: vira um avatar por 15 s, com 5% de redução de dano e todo ataque crítico com +5% de dano crítico. Recarga 120 min.','10% de redução e +10% de dano crítico. Recarga 90 min.','15% de redução e +15% de dano crítico. Recarga 60 min.']},
      b:{n:'Twin Bursts',d:['Magias novas Ice Burst e Terra Burst (área em volta de você, mesma recarga). +20% de dano em alvos com mais de 60% de vida. Recarga 22 s, 230 de mana.','+40% de dano. Recarga 18 s.','+60% de dano. Recarga 14 s.']}
    }
  };
  var DANO_REVEL=[0,4,9,20];
  var GEMAS=['Lesser','Regular','Greater','Lesser','Greater','Regular','Greater','Greater'];

  // Fatias: id, domínio, anel (0..4), posição no anel (0 = lado "de cima" do domínio), dedicação, convicção
  // ded: hp | mp | cap | mit | hpmp. conv: gv (Gem Vessel), rm (Revelation Mastery), sk (skill +1),
  // ll (life leech), ml (mana leech), {knight:'x',druid:'y'} (magia ou especial)
  var FATIAS=[
    ['G50','g',0,0,'cap','gv'],['G75a','g',1,0,'mp','ll'],['G75b','g',1,1,'mp','sk'],
    ['G100a','g',2,0,'hp','rm'],['G100b','g',2,1,'hp',{knight:'ss',druid:'hf'}],['G100c','g',2,2,'hp',{knight:'iwc',druid:'tw'}],
    ['G150a','g',3,0,'mit','ml'],['G150b','g',3,1,'mit','gv'],['G200','g',4,0,'hpmp',{knight:'bi',druid:'hl'}],
    ['R50','r',0,0,'mit',{knight:'fb',druid:'fk'}],['R75a','r',1,0,'cap','gv'],['R75b','r',1,1,'cap','ll'],
    ['R100a','r',2,0,'mp','sk'],['R100b','r',2,1,'mp',{knight:'gs',druid:'ne'}],['R100c','r',2,2,'mp','rm'],
    ['R150a','r',3,0,'hp','gv'],['R150b','r',3,1,'hp','ml'],['R200','r',4,0,'hpmp',{knight:'fs',druid:'siw'}],
    ['P50','p',0,0,'hp','gv'],['P75a','p',1,0,'mit','sk'],['P75b','p',1,1,'mit','ml'],
    ['P100a','p',2,0,'cap',{knight:'ss',druid:'hf'}],['P100b','p',2,1,'cap',{knight:'iwc',druid:'tw'}],['P100c','p',2,2,'cap','rm'],
    ['P150a','p',3,0,'mp','gv'],['P150b','p',3,1,'mp','ll'],['P200','p',4,0,'hpmp',{knight:'bh',druid:'rm'}],
    ['B50','b',0,0,'mp',{knight:'fs',druid:'siw'}],['B75a','b',1,0,'hp','ml'],['B75b','b',1,1,'hp','gv'],
    ['B100a','b',2,0,'mit','rm'],['B100b','b',2,1,'mit',{knight:'gs',druid:'ne'}],['B100c','b',2,2,'mit','sk'],
    ['B150a','b',3,0,'cap','ll'],['B150b','b',3,1,'cap','gv'],['B200','b',4,0,'hpmp',{knight:'fb',druid:'fk'}]
  ];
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
  // completa as vizinhas nos dois sentidos
  Object.keys(VIZ).forEach(function(k){VIZ[k].forEach(function(v){VIZ[v]=VIZ[v]||[];if(VIZ[v].indexOf(k)<0)VIZ[v].push(k)})});

  var st={voc:'knight',level:550,extra:0,pts:{},sel:null,msg:''};
  function zerar(){FATIAS.forEach(function(a){st.pts[a[0]]=0})}
  zerar();
  try{var salvo=JSON.parse(localStorage.getItem('bnh-wheel')||'null');if(salvo&&VOC[salvo.voc]){st.voc=salvo.voc;st.level=salvo.level;st.extra=salvo.extra||0;Object.keys(salvo.pts||{}).forEach(function(k){if(k in F)st.pts[k]=Math.min(F[k].max,salvo.pts[k]|0)})}}catch(e){}
  lerLink();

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
  function salvar(){try{localStorage.setItem('bnh-wheel',JSON.stringify({voc:st.voc,level:st.level,extra:st.extra,pts:st.pts}))}catch(e){}}

  // ---------- código do link ----------
  function codigo(){
    var s=(st.voc==='knight'?'k':'d')+'.'+st.level.toString(36)+'.'+(st.extra|0).toString(36)+'.';
    s+=FATIAS.map(function(a){var v=st.pts[a[0]];return (v<36?'0':'')+v.toString(36)}).join('');
    return s;
  }
  function lerCodigo(c){
    var m=/^([kd])\.([0-9a-z]+)\.([0-9a-z]+)\.([0-9a-z]{72})$/.exec(c||'');if(!m)return false;
    st.voc=m[1]==='k'?'knight':'druid';st.level=Math.max(51,Math.min(3000,parseInt(m[2],36)||550));st.extra=Math.min(500,parseInt(m[3],36)||0);
    FATIAS.forEach(function(a,i){st.pts[a[0]]=Math.min(F[a[0]].max,parseInt(m[4].substr(i*2,2),36)||0)});
    if(!valida(st.pts))zerar();
    return true;
  }
  function lerLink(){
    var q=/[?&]roda=([^&#]+)/.exec(location.search);
    if(q&&lerCodigo(decodeURIComponent(q[1]))){salvar();if(location.hash!=='#guia-wheel')location.hash='#guia-wheel'}
  }

  // ---------- contas ----------
  function calcular(){
    var v=VOC[st.voc],r={hp:0,mp:0,cap:0,mit:0,ll:0,ml:0,sk:0,gv:0,mag:{},esp:[],dom:{g:0,r:0,p:0,b:0},rm:{}};
    FATIAS.forEach(function(a){
      var id=a[0],f=F[id],p=st.pts[id];if(!p)return;
      r.dom[f.dom]+=p;
      if(f.ded==='hp')r.hp+=v.hp*p;else if(f.ded==='mp')r.mp+=v.mp*p;else if(f.ded==='cap')r.cap+=v.cap*p;else if(f.ded==='mit')r.mit+=MITIG*p;
      else if(f.ded==='hpmp'){r.hp+=v.hp*p;r.mp+=v.mp*p}
      if(p<f.max)return;
      var c=typeof f.conv==='object'?f.conv[st.voc]:f.conv;
      if(c==='gv')r.gv++;else if(c==='rm')r.rm[f.dom]=1;else if(c==='sk')r.sk++;else if(c==='ll')r.ll+=LIFE;else if(c==='ml')r.ml+=MANA;
      else if(MAGIAS[st.voc][c])r.mag[c]=(r.mag[c]||0)+1;else if(ESPECIAIS[st.voc][c])r.esp.push(c);
    });
    r.est={};r.prog={};var dano=0;
    Object.keys(DOM).forEach(function(d){var t=r.dom[d]+(r.rm[d]?125:0);r.prog[d]=t;var e=t>=1000?3:t>=500?2:t>=250?1:0;r.est[d]=e;dano+=DANO_REVEL[e]});
    r.dano=dano+r.gv;
    return r;
  }
  function convNome(f){
    var c=typeof f.conv==='object'?f.conv[st.voc]:f.conv;
    if(c==='gv')return {curto:'Gema',longo:'Gem Vessel: +1 de dano e cura e abre 1 espaço de gema.'};
    if(c==='rm')return {curto:'Rev. M.',longo:'Revelation Mastery: +125 pontos para a revelação do domínio '+DOM[f.dom].nome+' (não são pontos livres).'};
    if(c==='sk')return {curto:'+1 '+(st.voc==='knight'?'Skill':'ML'),longo:'+1 de '+VOC[st.voc].skill+'.'};
    if(c==='ll')return {curto:'Life L.',longo:'+0,75% de life leech.'};
    if(c==='ml')return {curto:'Mana L.',longo:'+0,25% de mana leech.'};
    if(MAGIAS[st.voc][c]){var m=MAGIAS[st.voc][c];return {curto:m.ab,longo:'Augmented '+m.n+'. 1ª fatia cheia (Aug I): '+m.a[0]+'. 2ª fatia cheia (Aug II): '+m.a[1]+'.',magia:c}}
    var e=ESPECIAIS[st.voc][c];return {curto:e.ab,longo:e.n+': '+e.d};
  }
  function dedNome(f){
    var v=VOC[st.voc];
    if(f.ded==='hp')return ['Vida',v.hp,'de vida'];if(f.ded==='mp')return ['Mana',v.mp,'de mana'];
    if(f.ded==='cap')return ['Capacidade',v.cap,'de capacidade'];if(f.ded==='mit')return ['Mitigação',MITIG,'% de mitigação'];
    return ['Vida e mana',null,''];
  }
  var ICO={hp:'#ff5470',mp:'#4aa8ff',cap:'#e7b35a',mit:'#b9a8c4',hpmp:'#e7a6ff'};
  var LETRA={hp:'HP',mp:'MP',cap:'CAP',mit:'MIT',hpmp:'HP+MP'};

  // ---------- desenho ----------
  function pt(r,a){a=a*Math.PI/180;return [(r*Math.sin(a)).toFixed(2),(-r*Math.cos(a)).toFixed(2)]}
  function setor(r0,r1,a0,a1){
    var g=(a1-a0)>180?1:0,p1=pt(r1,a0),p2=pt(r1,a1),p3=pt(r0,a1),p4=pt(r0,a0);
    if(a1-a0>=359.9)return 'M0,'+(-r1)+'A'+r1+','+r1+' 0 1,1 0,'+r1+'A'+r1+','+r1+' 0 1,1 0,'+(-r1)+'Z';
    return 'M'+p1+'A'+r1+','+r1+' 0 '+g+',1 '+p2+'L'+p3+'A'+r0+','+r0+' 0 '+g+',0 '+p4+'Z';
  }
  function angulos(f){
    var d=DOM[f.dom],w=90/POR_ANEL[f.anel];
    var a0=d.dir>0?d.ini+f.pos*w:d.fim-(f.pos+1)*w;return [a0,a0+w];
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  function desenharRoda(r){
    var ok=conectadas(st.pts),h='';
    h+='<defs><radialGradient id="gw-fundo"><stop offset="0" stop-color="#2e193b"/><stop offset="1" stop-color="#140c18"/></radialGradient></defs>';
    h+='<circle r="262" fill="url(#gw-fundo)" stroke="#490a5d" stroke-width="3"/>';
    FATIAS.forEach(function(a){
      var f=F[a[0]],an=angulos(f),R=RAIO[f.anel],p=st.pts[f.id],cor=DOM[f.dom].cor;
      var livre=p<f.max&&(f.anel===0||(VIZ[f.id]||[]).some(function(v){return ok[v]}));
      var cls='gw-f'+(st.sel===f.id?' sel':'')+(p===f.max?' cheia':'')+(livre?' livre':'')+(!p&&!livre?' presa':'');
      h+='<g class="'+cls+'" data-id="'+f.id+'" tabindex="0" role="button" aria-label="Fatia de '+f.max+' pontos, domínio '+DOM[f.dom].nome+', '+p+' de '+f.max+'">';
      h+='<path class="gw-base" d="'+setor(R[0]+1.5,R[1]-1.5,an[0]+.6,an[1]-.6)+'" style="--c:'+cor+'"/>';
      if(p){var r1=R[0]+1.5+(R[1]-R[0]-3)*(p/f.max);h+='<path class="gw-enche" d="'+setor(R[0]+1.5,r1,an[0]+.6,an[1]-.6)+'" fill="'+cor+'"/>'}
      var meio=(an[0]+an[1])/2,c=pt((R[0]+R[1])/2,meio),cv=convNome(f).curto,cur=cv;
      h+='<g class="gw-rot" transform="translate('+c[0]+','+c[1]+')"><circle r="7" cy="-6" fill="'+ICO[f.ded]+'"/><text class="gw-l1" y="-3.6">'+LETRA[f.ded].replace('HP+MP','+')+'</text><text class="gw-l2" y="9">'+esc(cur)+'</text></g>';
      h+='</g>';
    });
    // meio: total de pontos
    h+='<circle r="38" fill="#140c18" stroke="#8700ff" stroke-width="2"/><text class="gw-meio-n" y="4">'+total()+'</text><text class="gw-meio-t" y="18">de '+disponivel()+'</text>';
    // revelações nos cantos
    var CANTO={r:45,p:135,b:225,g:315};
    Object.keys(CANTO).forEach(function(d){
      var c=pt(304,CANTO[d]),e=r.est[d],rv=REVEL[st.voc][d],sel=st.sel==='rev-'+d;
      h+='<g class="gw-rev'+(e?' on':'')+(sel?' sel':'')+'" data-rev="'+d+'" tabindex="0" role="button" transform="translate('+c[0]+','+c[1]+')" aria-label="Revelação '+esc(rv.n)+'">';
      h+='<circle r="31" fill="#140c18" stroke="'+DOM[d].cor+'" stroke-width="'+(e?4:2)+'"/>';
      var fr=Math.min(1,r.prog[d]/1000);h+='<circle r="31" fill="none" stroke="'+DOM[d].cor+'" stroke-width="4" stroke-dasharray="'+(194.8*fr).toFixed(1)+' 999" transform="rotate(-90)" opacity=".55"/>';
      h+='<text class="gw-rev-e" y="2">'+(e?['','I','II','III'][e]:'🔒')+'</text><text class="gw-rev-n" y="17">'+esc(rv.n.split(' ').slice(-1)[0])+'</text></g>';
    });
    return '<svg class="gw-svg" viewBox="-340 -340 680 680" role="group" aria-label="Roda do Destino">'+h+'</svg>';
  }

  function linha(n,v){return '<li><span>'+n+'</span><b>'+v+'</b></li>'}
  function fmt(n,c){return (n>0?'+':'')+n.toLocaleString('pt-BR',{minimumFractionDigits:c||0,maximumFractionDigits:c||0})}
  function desenharResumo(r){
    var h='<h3>Resumo dos bônus</h3><h4>Dedicação</h4><ul>'+linha('Vida',fmt(r.hp))+linha('Mana',fmt(r.mp))+linha('Capacidade',fmt(r.cap))+linha('Mitigação',fmt(r.mit,2)+'%')+'</ul>';
    h+='<h4>Convicção</h4><ul>';
    if(r.sk)h+=linha(VOC[st.voc].skill,'+'+r.sk);
    if(r.ll)h+=linha('Life Leech',fmt(r.ll,2)+'%');if(r.ml)h+=linha('Mana Leech',fmt(r.ml,2)+'%');
    Object.keys(MAGIAS[st.voc]).forEach(function(k){if(r.mag[k])h+=linha('Aug. '+MAGIAS[st.voc][k].n,r.mag[k]>=2?'II':'I')});
    r.esp.forEach(function(k){h+=linha(ESPECIAIS[st.voc][k].n,'Ativo')});
    Object.keys(r.rm).forEach(function(d){h+=linha('Rev. Mastery ('+REVEL[st.voc][d].n+')','+125')});
    h+=linha('Gem Vessel',r.gv+'/8');
    h+='</ul><h4>Revelação</h4><ul>'+linha('Dano e cura',fmt(r.dano));
    ['g','r','p','b'].forEach(function(d){h+=linha(REVEL[st.voc][d].n,r.est[d]?'Estágio '+['','I','II','III'][r.est[d]]:'<i>Bloqueada</i>')});
    h+='</ul>';
    return h;
  }
  function desenharGemas(r){
    var h='<div class="gw-gem-cab"><h3>Espaços de gema</h3><span>'+r.gv+'/8 abertos</span></div><div class="gw-gemas">';
    GEMAS.forEach(function(g,i){var on=i<r.gv;h+='<div class="gw-gema'+(on?' on':'')+'"><i class="gw-gem-ico gw-gem-'+g.toLowerCase()+'"></i><b>'+g+'</b><small>'+(on?'Aberto':'Fechado')+'</small></div>'});
    return h+'</div><p class="gw-nota">Cada fatia <b>Gem Vessel</b> cheia abre um espaço de gema (na ordem acima) e dá +1 de dano e cura. As gemas dão até 30% de resistência em cada elemento.</p>';
  }
  function desenharDetalhe(){
    var box=document.getElementById('gw-det');if(!box)return;var h='';
    if(st.sel&&st.sel.indexOf('rev-')===0){
      var d=st.sel.slice(4),rv=REVEL[st.voc][d],r=calcular(),e=r.est[d];
      h='<span class="gw-tag" style="--c:'+DOM[d].cor+'">Revelação · domínio '+DOM[d].nome+'</span><h3>'+esc(rv.n)+'</h3>';
      h+='<p class="gw-prog">'+r.prog[d]+' pontos no domínio'+(r.rm[d]?' (com +125 do Revelation Mastery)':'')+'. Estágios em 250, 500 e 1000.</p><ol class="gw-est">';
      rv.d.forEach(function(t,i){h+='<li class="'+(e>i?'on':'')+'"><b>Estágio '+['I','II','III'][i]+' · +'+DANO_REVEL[i+1]+' de dano e cura</b>'+esc(t)+'</li>'});
      h+='</ol>';
    }else if(st.sel){
      var f=F[st.sel],p=st.pts[f.id],dn=dedNome(f),cv=convNome(f),v=VOC[st.voc];
      h='<span class="gw-tag" style="--c:'+DOM[f.dom].cor+'">Fatia de '+f.max+' · domínio '+DOM[f.dom].nome+'</span>';
      h+='<div class="gw-pts"><b>'+p+'</b> / '+f.max+' pontos</div>';
      h+='<div class="gw-btns"><button data-d="-'+f.max+'">Zerar</button><button data-d="-10">-10</button><button data-d="-1">-1</button><button data-d="1">+1</button><button data-d="10">+10</button><button class="gw-b-max" data-d="'+f.max+'">Encher</button></div>';
      var ded=f.ded==='hpmp'?'+'+v.hp+' de vida e +'+v.mp+' de mana por ponto (agora: +'+(v.hp*p)+' de vida, +'+(v.mp*p)+' de mana).':
        (f.ded==='mit'?'+0,03% de mitigação por ponto (agora: +'+(MITIG*p).toFixed(2).replace('.',',')+'%).':'+'+dn[1]+' '+dn[2]+' por ponto (agora: +'+(dn[1]*p)+').');
      h+='<h4>Dedicação</h4><p>'+ded+'</p><h4>Convicção <small>'+(p===f.max?'ativa':'precisa da fatia cheia')+'</small></h4><p>'+esc(cv.longo)+'</p>';
    }else{
      h='<h3>Como usar</h3><p>Clique numa <b>fatia</b> da roda para ver o bônus e colocar pontos. Comece pelas fatias do meio: uma fatia só abre quando a vizinha está cheia. Clique duas vezes para encher de uma vez.</p><p>Os <b>círculos dos cantos</b> são as revelações de cada domínio.</p>';
    }
    if(st.msg)h+='<p class="gw-aviso">'+esc(st.msg)+'</p>';
    box.innerHTML=h;
  }
  function desenharBnh(){
    var b=BNH_RODAS[st.voc],h='<div class="gw-bnh-cab"><img src="logo/bnh-3d-parada.webp" alt=""><div><b>Roda do BNH</b><small>'+VOC[st.voc].nome+' · Hunt / Solo</small></div></div>';
    if(b){h+='<p class="gw-bnh-nota">'+esc(b.nota||'')+'</p><button class="btn btn-roxo gw-bnh-usar" type="button">Ver a roda do BNH (level '+b.level+')</button>'}
    else h+='<p class="gw-bnh-nota">A roda que o BNH usa no '+VOC[st.voc].nome+' chega em breve. Enquanto isso, monte a sua!</p>';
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
    document.getElementById('gw-bnh').innerHTML=desenharBnh();
    desenharDetalhe();
  }

  // ---------- montar a página ----------
  raiz.innerHTML=
    '<div class="gw-lado">'+
      '<div class="gw-bloco gw-bnh" id="gw-bnh"></div>'+
      '<div class="gw-bloco"><h3>Vocação</h3><div class="gw-vocs" id="gw-vocs">'+
        Object.keys(VOC).map(function(k){return '<button type="button" data-voc="'+k+'"><img src="'+VOC[k].img+'" alt="">'+VOC[k].nome+'</button>'}).join('')+
        '<button type="button" disabled><span>Paladin</span><small>Em breve</small></button><button type="button" disabled><span>Sorcerer</span><small>Em breve</small></button><button type="button" disabled><span>Monk</span><small>Em breve</small></button></div></div>'+
      '<div class="gw-bloco"><div class="gw-level-cab"><h3>Level</h3><input id="gw-level-n" type="number" min="51" max="3000" inputmode="numeric" aria-label="Level"></div>'+
        '<input id="gw-level" class="gw-range" type="range" min="100" max="2000" step="1" aria-label="Level"><div class="gw-range-t"><span>100</span><span>2000</span></div>'+
        '<div class="gw-pontos" id="gw-pontos"></div>'+
        '<label class="gw-extra">Pontos extras <small>(pergaminhos e Fragment Workshop)</small><input id="gw-extra" type="number" min="0" max="500" inputmode="numeric"></label>'+
        '<div class="gw-acoes"><button type="button" class="btn btn-roxo" id="gw-link">Copiar link da roda</button><button type="button" class="gw-zerar" id="gw-zerar">Zerar roda</button></div><p class="gw-copiado" id="gw-copiado" hidden>Link copiado! É só colar para quem você quiser.</p>'+
      '</div>'+
    '</div>'+
    '<div class="gw-centro">'+
      '<div class="gw-cab"><b id="gw-titulo"></b><span class="gw-barra" id="gw-barra"><i></i></span><small id="gw-barra-t"></small></div>'+
      '<div class="gw-roda" id="gw-roda"></div>'+
      '<div class="gw-legenda"><span><i style="background:#ff5470"></i>Vida</span><span><i style="background:#4aa8ff"></i>Mana</span><span><i style="background:#e7b35a"></i>Capacidade</span><span><i style="background:#b9a8c4"></i>Mitigação</span><span><i style="background:#e7a6ff"></i>Vida + mana</span></div>'+
      '<div class="gw-bloco gw-det" id="gw-det" aria-live="polite"></div>'+
      '<div class="gw-bloco" id="gw-gemas"></div>'+
    '</div>'+
    '<div class="gw-lado gw-dir">'+
      '<div class="gw-bloco gw-resumo" id="gw-resumo"></div>'+
      '<a class="gw-bloco gw-combina" href="#pvp-presets"><small>Combina com a sua roda</small><b>Como correr hunt?</b><span>Sets, imbuements e proteções de cada hunt para Knight e Druid.</span></a>'+
      '<p class="gw-fonte">Valores conferidos na TibiaWiki (Roda do Destino). Se algo estiver diferente no RubinOT, avise o BNH.</p>'+
    '</div>';

  raiz.addEventListener('click',function(e){
    var b=e.target.closest('[data-voc]');if(b&&!b.disabled){if(b.dataset.voc!==st.voc){st.voc=b.dataset.voc;st.sel=null;st.msg='';salvar();desenhar()}return}
    var g=e.target.closest('.gw-f,.gw-rev');if(g){st.sel=g.dataset.id||('rev-'+g.dataset.rev);st.msg='';marcar();desenharDetalhe();return}
    var d=e.target.closest('#gw-det [data-d]');if(d&&st.sel){mudar(st.sel,st.pts[st.sel]+parseInt(d.dataset.d,10));return}
    if(e.target.closest('#gw-zerar')){zerar();st.msg='';salvar();desenhar();return}
    if(e.target.closest('.gw-bnh-usar')){var bn=BNH_RODAS[st.voc];zerar();st.level=bn.level;Object.keys(bn.pts).forEach(function(k){if(k in F)st.pts[k]=bn.pts[k]});salvar();desenhar();return}
    if(e.target.closest('#gw-link')){
      var url=location.origin+location.pathname+'?roda='+codigo()+'#guia-wheel',ok=document.getElementById('gw-copiado');
      var fim=function(){ok.hidden=false;setTimeout(function(){ok.hidden=true},3500)};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(url).then(fim,function(){prompt('Copie o link:',url)});else prompt('Copie o link:',url);
    }
  });
  raiz.addEventListener('dblclick',function(e){var g=e.target.closest('.gw-f');if(g){st.sel=g.dataset.id;mudar(g.dataset.id,F[g.dataset.id].max)}});
  raiz.addEventListener('keydown',function(e){
    var g=e.target.closest&&e.target.closest('.gw-f,.gw-rev');if(!g)return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();g.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  });
  function mudaLevel(v){st.level=Math.max(51,Math.min(3000,parseInt(v,10)||51));salvar();desenhar()}
  document.getElementById('gw-level').addEventListener('input',function(){mudaLevel(this.value)});
  document.getElementById('gw-level-n').addEventListener('change',function(){mudaLevel(this.value)});
  document.getElementById('gw-extra').addEventListener('change',function(){st.extra=Math.max(0,Math.min(500,parseInt(this.value,10)||0));salvar();desenhar()});
  desenhar();
})();
