  // ===== Rankings =====
  // dois filtros na página: Categoria (aba) e Plataforma (plat). dados['todas'] = os rankings de sempre;
  // dados['twitch'] e dados['kick'] vêm da rankings_plataforma (supabase/rankings-plataforma.sql), só quando a pessoa escolhe
  var RK_TOP=100,RK_POR_PAG=20; // vai até o top 100 (o banco também para no 100), 20 pessoas por página
  var rk={dados:{},aba:'nivel',plat:'todas',pag:1,carregando:{},logado:false};
  function rkFmt(n){return Number(n||0).toLocaleString('pt-BR')}
  function rkHoras(min){min=Number(min||0);var h=Math.floor(min/60),m=min%60;return h?(h+'h'+(m?' '+(m<10?'0':'')+m+'min':'')):m+'min'}
  function rkEsc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function rkFoto(x){var url=x.foto&&/^https:\/\//.test(x.foto)?x.foto:'';return url?'<img class="rk-foto" src="'+rkEsc(url)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'<span class="rk-foto" aria-hidden="true">'+rkEsc((x.nome||'?').charAt(0).toUpperCase())+'</span>'}
  // outfit escolhido no Set outfit (vem do banco); sem outfit = foto da Twitch, como antes
  function rkOutfit(x){var o=x.outfit;if(!o||!o.outfit||!o.cores||o.cores.length!==4)return null;return{outfit:o.outfit,sexo:o.sexo==='female'?'female':'male',cores:o.cores.map(Number),addons:Number(o.addons)&3}}
  // troféu do pódio: 1º = o mesmo troféu dourado do menu (Rankings); 2º prata e 3º bronze (mesmo desenho recolorido)
  var RK_TROFEU={2:'@embutir/img/trofeu-prata.png',3:'@embutir/img/trofeu-bronze.png'};
  function rkTrofeu(p){if(p===1){var t=document.querySelector('.lat-trofeu');return t?t.src:''}return RK_TROFEU[p]}
  // aura escolhida pela pessoa (vem junto do outfit, outfit_do_ranking em supabase/auras.sql)
  function rkAura(x){var a=x.outfit&&x.outfit.aura;return auraDe(a)?a:null}
  // clicar na pessoa abre o perfil público (15c-perfil-publico.js); o login vem do banco (supabase/perfil-publico.sql)
  function rkPerfil(x){return x.login?' data-perfil="'+rkEsc(x.login)+'" tabindex="0" role="button" title="Ver o perfil de '+rkEsc(x.nome)+'"':''}
  function rkRecarregar(){rk.dados={};bxrk.dados=null;rkCarregar();bxrkCarregar()}
  // 24/12: 3 rankings que só vêm do banco quando a pessoa escolhe a categoria (ranking_extra, supabase/rankings-baus-mensagens-outfits.sql)
  var RK_CONTA={baus:['baú aberto','baús abertos'],mensagens:['mensagem na live','mensagens na live'],outfits:['outfit completa','outfits completas']};
  function rkValor(x,aba){
    if(aba==='nivel')return{v:'Level '+rkFmt(x.level),s:rkFmt(x.valor)+' EXP'};
    if(aba==='horas')return{v:rkHoras(x.valor),s:'assistidas'};
    if(aba==='emblemas'){var e=Number(x.valor||0);return{v:rkFmt(e)+(e===1?' emblema':' emblemas'),s:'na conta'}}
    if(RK_CONTA[aba]){var q=Number(x.valor||0);return{v:rkFmt(q),s:RK_CONTA[aba][q===1?0:1]}}
    return{v:'<span class="rc pc" aria-hidden="true"></span>'+rkFmt(x.valor),s:'Points dropados'};
  }
  // aba Emblemas: os até 5 emblemas equipados no perfil (embImg vem do 15c-perfil-publico.js)
  function rkEmblemas(x,cls){var l=(x.emblemas||[]).slice(0,5);if(!l.length)return'';return '<span class="rk-embs '+cls+'">'+l.map(function(e){return '<span class="rk-emb" title="'+rkEsc(e.nome||'')+'">'+embImg(e.id)+'</span>'}).join('')+'</span>'}
  // 24/12: nas outras categorias aparece UM emblema, o de nível mais alto daquela categoria (Points não tem emblema).
  // Os limites são os mesmos dos SQL supabase/emblemas-*.sql: mudou lá, mude aqui
  var RK_EMB={
    nivel:{id:'level',nome:'Level',alvos:[20,50,100,200,300,500,750,1000,1500,2000]},
    horas:{id:'horas',nome:'Horas de live',alvos:[10,30,50,100,200,500,1000,2000,5000,10000]},
    baus:{id:'baus',nome:'Aff, fui scammado',alvos:[10,25,50,100,250,500,1000,2500,5000,10000]},
    mensagens:{id:'chat',nome:'Tagarela',alvos:[10,50,100,250,500,1000,2500,5000,10000,20000]},
    outfits:{id:'outfits',nome:'Colecionador de outfits',alvos:[1,3,5,7,10,15,20,30,50,100]}
  },RK_ROMANOS=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
  // os emblemas de horas e de mensagens contam só a Twitch: fora do filtro Twitch, o número do ranking (que tem a Kick)
  // não serve, e o nível vem do banco (emblemas_do_ranking, supabase/emblemas-nos-rankings.sql)
  function rkEmbDoBanco(aba,plat){return plat!=='twitch'&&(aba==='horas'||aba==='mensagens')}
  function rkEmbNivel(x,aba,d,plat){
    var c=RK_EMB[aba];if(!c)return 0;
    if(rkEmbDoBanco(aba,plat)){
      var b=(d.niveisEmb||{})[aba];if(!b)return 0; // ainda carregando
      if(b!=='erro')return Number(b[x.login])||0;
      if(plat==='kick')return 0;
    }
    var v=aba==='nivel'?Number(x.level||0):aba==='horas'?Number(x.valor||0)/60:Number(x.valor||0);
    return c.alvos.filter(function(a){return v>=a}).length;
  }
  function rkEmblemaDe(x,aba,d,plat,cls){
    if(aba==='emblemas')return rkEmblemas(x,cls);
    var n=rkEmbNivel(x,aba,d,plat),c=RK_EMB[aba];
    return n?rkEmblemas({emblemas:[{id:c.id+'-'+n,nome:c.nome+' '+RK_ROMANOS[n-1]}]},cls):'';
  }
  function rkCarregarEmblemas(d,plat,aba,l){
    var b=d.niveisEmb=d.niveisEmb||{},logins=l.map(function(x){return x.login}).filter(Boolean);
    if(aba in b||!logins.length)return;b[aba]=null;
    function fim(v){b[aba]=v;if(rk.dados[rk.plat]===d&&rk.aba===aba)rkDesenhar()}
    sb.rpc('emblemas_do_ranking',{p_categoria:aba,p_logins:logins}).then(function(r){fim(r.error||!r.data?'erro':r.data)},function(){fim('erro')});
  }
  function rkDesenhar(){
    var d=rk.dados[rk.plat],aba=rk.aba,podio=$('rk-podio'),lista=$('rk-lista'),msg=$('rk-msg');
    podio.innerHTML='';lista.innerHTML='';$('rk-nota').textContent='';rkPaginas(0);
    if(!d){return}
    if(RK_CONTA[aba]&&d[aba]===undefined){rkCarregarExtra(d,rk.plat,aba);return}
    var r=d[aba]||{lista:[]},l=(r.lista||[]).slice(0,RK_TOP);
    if(rkEmbDoBanco(aba,rk.plat))rkCarregarEmblemas(d,rk.plat,aba,l);
    lista.classList.toggle('rk-com-emb',!!RK_EMB[aba]);
    var vazio={emblemas:'Ninguém ganhou emblemas ainda. Assista a próxima live pra ser o primeiro!'};
    msg.textContent=l.length?'':(!d[aba]&&(RK_EXTRA[aba]||RK_CONTA[aba])?'Esse ranking ainda está sendo preparado. Volte daqui a pouco!':((rk.plat==='todas'&&vazio[aba])||'Ninguém entrou nesse ranking ainda. Assista a próxima live pra ser o primeiro!'));
    var top='',resto='',desenhar=[];
    var pags=Math.ceil(l.length/RK_POR_PAG);rk.pag=Math.max(1,Math.min(rk.pag,pags));
    // o pódio (top 3) fica no topo em qualquer página; embaixo dele vão as pessoas da página
    var daPag=l.slice((rk.pag-1)*RK_POR_PAG,rk.pag*RK_POR_PAG);if(rk.pag>1)daPag=l.slice(0,3).concat(daPag);
    daPag.forEach(function(x){
      var v=rkValor(x,aba),voce=x.eu?'<span class="rk-tag">Você</span>':'';
      var of=rkOutfit(x);
      if(x.posicao<=3){
        var fim='<span class="rk-nome">'+rkEsc(x.nome)+'</span><span class="rk-valor">'+v.v+'</span><span class="rk-sub">'+v.s+'</span>'+(x.eu?'<span class="rk-tag">Você</span>':'')+rkEmblemaDe(x,aba,d,rk.plat,'rk-embs-top');
        var av=of?'<canvas width="192" height="192" data-rk-of="'+(desenhar.push([0,of])-1)+'" role="img" aria-label="Outfit de '+rkEsc(x.nome)+'"></canvas>':rkFoto(x);
        top+='<div class="rk-top p'+x.posicao+(x.eu?' rk-voce':'')+'"'+rkPerfil(x)+'><div class="rk-av'+auraCls(rkAura(x))+'"><div class="rk-av-in">'+av+'</div></div>'+fim+'<div class="rk-bloco"><img class="rk-trofeu" src="'+rkTrofeu(x.posicao)+'" alt=""><span class="rk-num">'+x.posicao+'</span></div></div>';
      }
      else{var lc=(x.eu?'rk-voce':'')+(aba==='emblemas'?' rk-li-emb':'');resto+='<li'+(lc?' class="'+lc.trim()+'"':'')+rkPerfil(x)+'><span class="rk-n">'+x.posicao+'</span>'+auraEnvolve(of?'<canvas class="rk-boneco-mini" width="40" height="40" data-rk-of="'+(desenhar.push([0,of])-1)+'" role="img" aria-label="Outfit de '+rkEsc(x.nome)+'"></canvas>':rkFoto(x),rkAura(x),of?'aura-p':'aura-p aura-redonda')+'<span class="rk-nome">'+rkEsc(x.nome)+'</span>'+voce+rkEmblemaDe(x,aba,d,rk.plat,'rk-embs-lista')+'<span class="rk-valor">'+v.v+'<span class="rk-sub">'+v.s+'</span></span></li>'}
    });
    podio.innerHTML=top;lista.innerHTML=resto;rkPaginas(pags);
    [].forEach.call(document.querySelectorAll('[data-rk-of]'),function(cv){var it=desenhar[+cv.dataset.rkOf],o=it[1];ofDesenhar(cv,Object.assign({centrar:true},o))});
    $('rk-nota').textContent=l.length?'Aparecem os '+RK_TOP+' primeiros de cada ranking. O BNH não participa dos rankings.'+rkNotaPlat():'';
  }
  // botões das páginas (1 = do 1º ao 20º ... 5 = do 81º ao 100º); com uma página só, não aparecem
  function rkPaginas(n){
    var h='';
    if(n>1){
      h='<button type="button" class="rk-pag rk-pag-seta" data-rk-pag="'+(rk.pag-1)+'" aria-label="Página anterior"'+(rk.pag===1?' disabled':'')+'><i aria-hidden="true"></i></button>';
      for(var i=1;i<=n;i++)h+='<button type="button" class="rk-pag'+(i===rk.pag?' on':'')+'" data-rk-pag="'+i+'" aria-label="Página '+i+'"'+(i===rk.pag?' aria-current="page"':'')+'>'+i+'</button>';
      h+='<button type="button" class="rk-pag rk-pag-seta prox" data-rk-pag="'+(rk.pag+1)+'" aria-label="Próxima página"'+(rk.pag===n?' disabled':'')+'><i aria-hidden="true"></i></button>';
    }
    $('rk-pags').innerHTML=h;$('rk-pags').hidden=!h;
  }
  $('rk-pags').addEventListener('click',function(e){
    var b=e.target.closest('[data-rk-pag]');if(!b||b.disabled||+b.dataset.rkPag===rk.pag)return;
    rk.pag=+b.dataset.rkPag;rkDesenhar();
    var on=$('rk-pags').querySelector('.on');if(on)on.focus({preventScroll:true});
    // volta pro começo da lista, senão a pessoa fica no fim da página nova
    document.querySelector('#rankings .rk-filtros').scrollIntoView({block:'start'});
  });
  // o que o filtro Plataforma mostra: horas e Points são os ganhos naquela live; nível e emblemas são da conta inteira
  function rkNotaPlat(){
    if(rk.aba==='outfits'&&rk.plat==='todas')return ' Outfit completa = Addon 1 + Addon 2 na conta. Os Retro, que não têm addon, contam só de ter.';
    if(rk.aba==='mensagens'&&rk.plat==='todas')return ' Soma as mensagens dos chats da Twitch e da Kick durante a live, no máximo 1 a cada 3 segundos. As da Kick contam desde 24/12.';
    if(rk.plat==='todas')return '';
    var n=rk.plat==='kick'?'Kick':'Twitch';
    if(rk.aba==='horas')return ' Aqui contam só as horas assistidas na '+n+'.';
    if(rk.aba==='mensagens')return ' Aqui contam só as mensagens mandadas no chat da '+n+(n==='Kick'?', desde 24/12, por quem ligou a conta da Kick no site.':'.');
    if(rk.aba==='points')return ' Aqui contam só os Points ganhos assistindo a live na '+n+'.';
    return ' Aqui aparece só quem já assistiu a live na '+n+'.';
  }
  // abas que só existem na página Rankings (o Top 5 da direita não mostra): cada uma vem de uma função própria do banco
  var RK_EXTRA={emblemas:['ranking_emblemas',{p_limite:RK_TOP}]};
  function rkBuscar(plat){
    if(plat!=='todas')return sb.rpc('rankings_plataforma',{p_plataforma:plat,p_limite:RK_TOP}).then(function(r){return r.error||!r.data?null:r.data});
    var extras=Object.keys(RK_EXTRA).map(function(k){return sb.rpc(RK_EXTRA[k][0],RK_EXTRA[k][1]).then(function(r){return r.error||!r.data?null:r.data},function(){return null})});
    return Promise.all([sb.rpc('rankings',{p_limite:RK_TOP})].concat(extras)).then(function(rs){
      if(rs[0].error||!rs[0].data)return null;
      var d=rs[0].data;Object.keys(RK_EXTRA).forEach(function(k,i){if(rs[i+1])d[k]=rs[i+1]});return d;
    });
  }
  function rkCarregarExtra(d,plat,aba){
    var msg=$('rk-msg');msg.textContent='Carregando o ranking...';
    var ch=plat+'-'+aba;if(rk.carregando[ch]===d)return;rk.carregando[ch]=d;
    // só mexe na tela se a pessoa ainda está nesse mesmo ranking
    function naTela(){return rk.dados[rk.plat]===d&&rk.aba===aba}
    sb.rpc('ranking_extra',{p_categoria:aba,p_plataforma:plat,p_limite:RK_TOP}).then(function(r){
      rk.carregando[ch]=null;d[aba]=r.error||!r.data?null:r.data;if(naTela())rkDesenhar();
    },function(){rk.carregando[ch]=null;if(naTela())msg.textContent='Não deu pra carregar o ranking agora. Tente de novo em instantes.'});
  }
  function rkCarregar(){
    var plat=rk.plat,dados=rk.dados;
    if(location.hash!=='#rankings'||rk.carregando[plat]===dados)return;
    rk.carregando[plat]=dados;if(!dados[plat])$('rk-msg').textContent='Carregando os rankings...';
    // só mexe na tela se a pessoa ainda está nessa plataforma e a conta não mudou no meio do caminho
    function fim(d,erro){
      if(rk.dados!==dados)return;
      rk.carregando[plat]=null;if(d)dados[plat]=d;
      if(rk.plat!==plat)return;
      if(d)rkDesenhar();else if(!dados[plat])$('rk-msg').textContent=erro;
    }
    rkBuscar(plat).then(function(d){fim(d,plat==='todas'?'Os rankings ainda estão sendo preparados. Volte daqui a pouco!':'O filtro por plataforma ainda está sendo preparado. Volte daqui a pouco!')},
      function(){fim(null,'Não deu pra carregar os rankings agora. Tente de novo em instantes.')});
  }
  // caixa de escolher (dropdown no visual do BNH): mouse, toque e teclado (setas, Home/End, Enter, Esc). Devolve a função que escolhe um valor
  function selMontar(id,aoMudar){
    var cx=$(id),bt=cx.querySelector('.sel-bt'),lista=$(id+'-lista'),ops=[].slice.call(lista.children),foco=0;
    function atual(){for(var i=0;i<ops.length;i++)if(ops[i].getAttribute('aria-selected')==='true')return i;return 0}
    function focar(i){foco=Math.max(0,Math.min(ops.length-1,i));ops.forEach(function(o,n){o.classList.toggle('foco',n===foco)});bt.setAttribute('aria-activedescendant',ops[foco].id)}
    function abrir(v){lista.hidden=!v;cx.classList.toggle('aberto',v);bt.setAttribute('aria-expanded',v?'true':'false');if(v)focar(atual());else bt.removeAttribute('aria-activedescendant')}
    function escolher(v){
      var o=ops.filter(function(x){return x.dataset.v===v})[0];abrir(false);if(!o||o===ops[atual()])return;
      ops.forEach(function(x){x.setAttribute('aria-selected',x===o?'true':'false')});$(id+'-txt').textContent=o.textContent;aoMudar(v);
    }
    bt.addEventListener('click',function(){abrir(lista.hidden)});
    lista.addEventListener('click',function(e){var o=e.target.closest('[data-v]');if(o){escolher(o.dataset.v);bt.focus()}});
    lista.addEventListener('mousemove',function(e){var o=e.target.closest('[data-v]');if(o)focar(ops.indexOf(o))});
    bt.addEventListener('keydown',function(e){
      var k=e.key,on=!lista.hidden;
      if(k==='Tab'||k==='Escape'){if(on)abrir(false);return}
      if(['ArrowDown','ArrowUp','Home','End','Enter',' '].indexOf(k)<0)return;
      e.preventDefault();
      if(!on)abrir(true);
      else if(k==='ArrowDown')focar(foco+1);else if(k==='ArrowUp')focar(foco-1);else if(k==='Home')focar(0);else if(k==='End')focar(ops.length-1);
      else escolher(ops[foco].dataset.v);
    });
    document.addEventListener('click',function(e){if(!cx.contains(e.target))abrir(false)});
    return escolher;
  }
  var rkEscolherCat=selMontar('rk-cat',function(v){rk.aba=v;rk.pag=1;if(rk.dados[rk.plat])rkDesenhar()});
  selMontar('rk-plat',function(v){rk.plat=v;rk.pag=1;rkDesenhar();if(!rk.dados[v])rkCarregar()});
  window.addEventListener('hashchange',rkCarregar);
  // painel "Top 5" da coluna da direita: os 5 primeiros do ranking escolhido (só Nível e Horas; Points saiu a pedido em 24/12)
  var bxrk={dados:null,aba:'nivel',carregando:false};
  function bxrkDesenhar(){
    var lista=$('bx-rank-lista'),msg=$('bx-rank-msg');if(!lista)return;
    if(!bxrk.dados){lista.innerHTML='';return}
    var l=((bxrk.dados[bxrk.aba]||{}).lista||[]).slice(0,5),h='',desenhar=[];
    l.forEach(function(x){
      var of=rkOutfit(x),val=bxrk.aba==='horas'?rkHoras(x.valor):'Lv '+rkFmt(x.level);
      var url=x.foto&&/^https:\/\//.test(x.foto)?x.foto:'';
      var av=of?'<canvas class="bx-rank-av" width="40" height="40" data-bxrk-of="'+(desenhar.push(of)-1)+'" role="img" aria-label="Outfit de '+rkEsc(x.nome)+'"></canvas>':(url?'<img class="bx-rank-av" src="'+rkEsc(url)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'<span class="bx-rank-av" aria-hidden="true">'+rkEsc((x.nome||'?').charAt(0).toUpperCase())+'</span>');
      h+='<li class="p'+x.posicao+(x.eu?' eu':'')+'"'+rkPerfil(x)+'><span class="bx-rank-n">'+x.posicao+'</span>'+auraEnvolve(av,rkAura(x),'aura-p aura-redonda')+'<span class="bx-rank-nome">'+rkEsc(x.nome)+'</span><span class="bx-rank-val">'+val+'</span></li>';
    });
    lista.innerHTML=h;
    msg.textContent=l.length?'':'Ninguém entrou nesse ranking ainda. Assista a próxima live pra ser o primeiro!';
    [].forEach.call(lista.querySelectorAll('[data-bxrk-of]'),function(cv){ofDesenhar(cv,Object.assign({centrar:true},desenhar[+cv.dataset.bxrkOf]))});
  }
  function bxrkCarregar(){
    if(bxrk.carregando||!$('bx-rank-lista'))return;
    bxrk.carregando=true;
    // 15/12: o Top 5 aparece em toda página; guarda por 3 min no navegador (F5 e troca de página não perguntam de novo)
    guardado('top5-'+(usuario?usuario.id:'fora'),3,function(){return sb.rpc('rankings',{p_limite:5})}).then(function(r){
      bxrk.carregando=false;
      if(r.error||!r.data){if(!bxrk.dados)$('bx-rank-msg').textContent='O ranking ainda está sendo preparado.';return}
      bxrk.dados=r.data;bxrkDesenhar();
    },function(){bxrk.carregando=false;if(!bxrk.dados)$('bx-rank-msg').textContent='Não deu pra carregar o ranking agora.'});
  }
  [].forEach.call(document.querySelectorAll('[data-bxrk]'),function(b){b.addEventListener('click',function(){
    bxrk.aba=b.dataset.bxrk;[].forEach.call(document.querySelectorAll('[data-bxrk]'),function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});bxrkDesenhar();
  })});
  window.bnhRankingsConta=function(logado){if(rk.logado!==logado){rk.logado=logado;rk.dados={};bxrkCarregar()}rkCarregar()};
  rkCarregar();bxrkCarregar();

  // 15/12: o Supabase avisa de novo a cada renovação do login (de hora em hora) e toda vez que a pessoa volta pra aba.
  // Antes isso recarregava a conta inteira (~20 pedidos ao banco) a cada aviso; agora só quando a conta muda.
  // 15/12 (2): ao abrir a página o Supabase avisa duas vezes seguidas (INITIAL_SESSION e SIGNED_IN); a 2ª chegava antes
  // do perfil voltar do banco e carregava tudo de novo. Agora a mesma conta só recarrega se o perfil não veio em 30 s.
  var contaCarregada=null,contaCarregadaEm=0;
  sb.auth.onAuthStateChange(function(evento,sessao){
    setTimeout(function(){
      if(sessao){
        if(sessao.user&&sessao.user.id===contaCarregada&&(perfilCarregado||Date.now()-contaCarregadaEm<30000)){usuario=sessao.user;return}
        contaCarregada=sessao.user?sessao.user.id:null;contaCarregadaEm=Date.now();
        mostrarLogado(sessao);limparEndereco();window.bnhRankingsConta(true);dvConta(true);mkConta(true);fhContaMudou(true);hdContaMudou(true);
        var voltar=false;try{voltar=sessionStorage.getItem('bnh-pos-login')==='1';sessionStorage.removeItem('bnh-pos-login')}catch(e){}
        if(voltar&&location.hash!=='#minha-conta')location.hash='#minha-conta';
      }else if(evento!=='INITIAL_SESSION'||!new URLSearchParams(location.search).get('code')){
        contaCarregada=null;mostrarDeslogado();window.bnhRankingsConta(false);dvConta(false);mkConta(false);fhContaMudou(false);hdContaMudou(false);
      }
    },0);
  });
})();
