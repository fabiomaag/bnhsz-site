  // ===== Rankings =====
  var rk={dados:null,aba:'nivel',carregando:false,logado:false};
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
  function rkRecarregar(){rk.dados=null;bxrk.dados=null;rkCarregar();bxrkCarregar()}
  function rkValor(x,aba){
    if(aba==='nivel')return{v:'Level '+rkFmt(x.level),s:rkFmt(x.valor)+' EXP'};
    if(aba==='horas')return{v:rkHoras(x.valor),s:'assistidas'};
    if(aba==='divulgadores'){var n=Number(x.valor||0);return{v:rkFmt(n)+(n===1?' pessoa':' pessoas'),s:'vincularam a Twitch'}}
    if(aba==='emblemas'){var e=Number(x.valor||0);return{v:rkFmt(e)+(e===1?' emblema':' emblemas'),s:'na conta'}}
    return{v:'<span class="rc pc" aria-hidden="true"></span>'+rkFmt(x.valor),s:'Points dropados'};
  }
  // aba Emblemas: os até 5 emblemas equipados no perfil (embImg vem do 15c-perfil-publico.js)
  function rkEmblemas(x,cls){var l=(x.emblemas||[]).slice(0,5);if(!l.length)return'';return '<span class="rk-embs '+cls+'">'+l.map(function(e){return '<span class="rk-emb" title="'+rkEsc(e.nome||'')+'">'+embImg(e.id)+'</span>'}).join('')+'</span>'}
  function rkDesenhar(){
    var d=rk.dados,aba=rk.aba,podio=$('rk-podio'),lista=$('rk-lista'),msg=$('rk-msg'),eu=$('rk-eu');
    podio.innerHTML='';lista.innerHTML='';
    if(!d){return}
    var r=d[aba]||{lista:[]},l=r.lista||[];
    var vazio={divulgadores:'Ninguém trouxe amigos ainda. Mande o seu link do Divulgue e Ganhe pra ser o primeiro!',emblemas:'Ninguém ganhou emblemas ainda. Assista a próxima live pra ser o primeiro!'};
    msg.textContent=l.length?'':(!d[aba]&&RK_EXTRA[aba]?'Esse ranking ainda está sendo preparado. Volte daqui a pouco!':(vazio[aba]||'Ninguém entrou nesse ranking ainda. Assista a próxima live pra ser o primeiro!'));
    var top='',resto='',desenhar=[];
    l.forEach(function(x){
      var v=rkValor(x,aba),voce=x.eu?'<span class="rk-tag">Você</span>':'';
      var of=rkOutfit(x);
      if(x.posicao<=3){
        var fim='<span class="rk-nome">'+rkEsc(x.nome)+'</span><span class="rk-valor">'+v.v+'</span><span class="rk-sub">'+v.s+'</span>'+(x.eu?'<span class="rk-tag">Você</span>':'')+(aba==='emblemas'?rkEmblemas(x,'rk-embs-top'):'');
        var av=of?'<canvas width="192" height="192" data-rk-of="'+(desenhar.push([0,of])-1)+'" role="img" aria-label="Outfit de '+rkEsc(x.nome)+'"></canvas>':rkFoto(x);
        top+='<div class="rk-top p'+x.posicao+(x.eu?' rk-voce':'')+'"'+rkPerfil(x)+'><div class="rk-av'+auraCls(rkAura(x))+'"><div class="rk-av-in">'+av+'</div></div>'+fim+'<div class="rk-bloco"><img class="rk-trofeu" src="'+rkTrofeu(x.posicao)+'" alt=""><span class="rk-num">'+x.posicao+'</span></div></div>';
      }
      else{var lc=(x.eu?'rk-voce':'')+(aba==='emblemas'?' rk-li-emb':'');resto+='<li'+(lc?' class="'+lc.trim()+'"':'')+rkPerfil(x)+'><span class="rk-n">'+x.posicao+'</span>'+auraEnvolve(of?'<canvas class="rk-boneco-mini" width="40" height="40" data-rk-of="'+(desenhar.push([0,of])-1)+'" role="img" aria-label="Outfit de '+rkEsc(x.nome)+'"></canvas>':rkFoto(x),rkAura(x),of?'aura-p':'aura-p aura-redonda')+'<span class="rk-nome">'+rkEsc(x.nome)+'</span>'+voce+(aba==='emblemas'?rkEmblemas(x,'rk-embs-lista'):'')+'<span class="rk-valor">'+v.v+'<span class="rk-sub">'+v.s+'</span></span></li>'}
    });
    podio.innerHTML=top;lista.innerHTML=resto;
    [].forEach.call(document.querySelectorAll('[data-rk-of]'),function(cv){var it=desenhar[+cv.dataset.rkOf],o=it[1];ofDesenhar(cv,Object.assign({centrar:true},o))});
    if(rk.logado){
      var m=r.eu,nomes={nivel:'no nível da conta',horas:'em horas assistidas',points:'em Points dropados',divulgadores:'nos divulgadores',emblemas:'em emblemas'};
      eu.hidden=false;
      if(m){var mv=rkValor(m,aba);eu.innerHTML='<span class="rk-pos">#'+m.posicao+'</span><div><small>Sua posição '+nomes[aba]+'</small><b>'+mv.v+'</b> '+(aba==='nivel'?'<span class="rk-sub">('+mv.s+')</span>':'')+'</div>'}
      else{var como={divulgadores:'Mande o seu link do Divulgue e Ganhe pros amigos pra aparecer aqui.',emblemas:'Ganhe o seu primeiro emblema pra aparecer aqui.'};eu.innerHTML='<div><small>Sua posição '+nomes[aba]+'</small><b>Você ainda não entrou nesse ranking.</b> '+(como[aba]||'Assista a live na Twitch com a sua conta pra aparecer aqui.')+'</div>'}
    }else{eu.hidden=true}
    $('rk-fora').hidden=rk.logado;
    $('rk-nota').textContent=l.length?'Aparecem os 50 primeiros de cada ranking. O BNH não participa dos rankings.':'';
  }
  // abas que só existem na página Rankings (o Top 5 da direita não mostra): cada uma vem de uma função própria do banco
  var RK_EXTRA={divulgadores:['ranking_divulgadores',{p_limite:50,p_tipo:'vinculou'}],emblemas:['ranking_emblemas',{p_limite:50}]};
  function rkCarregar(){
    if(location.hash!=='#rankings'||rk.carregando)return;
    rk.carregando=true;if(!rk.dados)$('rk-msg').textContent='Carregando os rankings...';
    var extras=Object.keys(RK_EXTRA).map(function(k){return sb.rpc(RK_EXTRA[k][0],RK_EXTRA[k][1]).then(function(r){return r.error||!r.data?null:r.data},function(){return null})});
    Promise.all([sb.rpc('rankings',{p_limite:50})].concat(extras)).then(function(rs){
      rk.carregando=false;var r=rs[0];
      if(r.error||!r.data){if(!rk.dados)$('rk-msg').textContent='Os rankings ainda estão sendo preparados. Volte daqui a pouco!';return}
      var d=r.data;Object.keys(RK_EXTRA).forEach(function(k,i){if(rs[i+1])d[k]=rs[i+1]});
      rk.dados=d;rkDesenhar();
    },function(){rk.carregando=false;if(!rk.dados)$('rk-msg').textContent='Não deu pra carregar os rankings agora. Tente de novo em instantes.'});
  }
  [].forEach.call(document.querySelectorAll('[data-rk]'),function(b){b.addEventListener('click',function(){
    rk.aba=b.dataset.rk;[].forEach.call(document.querySelectorAll('[data-rk]'),function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});rkDesenhar();
  })});
  window.addEventListener('hashchange',rkCarregar);
  // painel "Top 5" da coluna da direita: os 5 primeiros do ranking escolhido (Nível, Horas ou Points)
  var bxrk={dados:null,aba:'nivel',carregando:false};
  function bxrkDesenhar(){
    var lista=$('bx-rank-lista'),msg=$('bx-rank-msg');if(!lista)return;
    if(!bxrk.dados){lista.innerHTML='';return}
    var l=((bxrk.dados[bxrk.aba]||{}).lista||[]).slice(0,5),h='',desenhar=[];
    l.forEach(function(x){
      var of=rkOutfit(x),val;
      if(bxrk.aba==='nivel')val='Lv '+rkFmt(x.level);
      else if(bxrk.aba==='horas')val=rkHoras(x.valor);
      else val='<span class="rc pc" aria-hidden="true"></span>'+rkFmt(x.valor);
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
  window.bnhRankingsConta=function(logado){if(rk.logado!==logado){rk.logado=logado;rk.dados=null;bxrkCarregar()}rkCarregar()};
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
