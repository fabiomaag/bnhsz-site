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
  function rkValor(x,aba){
    if(aba==='nivel')return{v:'Level '+rkFmt(x.level),s:rkFmt(x.valor)+' EXP'};
    if(aba==='horas')return{v:rkHoras(x.valor),s:'assistidas'};
    return{v:'<span class="rc pc" aria-hidden="true"></span>'+rkFmt(x.valor),s:'Points dropados'};
  }
  function rkDesenhar(){
    var d=rk.dados,aba=rk.aba,podio=$('rk-podio'),lista=$('rk-lista'),msg=$('rk-msg'),eu=$('rk-eu');
    podio.innerHTML='';lista.innerHTML='';
    if(!d){return}
    var r=d[aba]||{lista:[]},l=r.lista||[];
    msg.textContent=l.length?'':'Ninguém entrou nesse ranking ainda. Assista a próxima live pra ser o primeiro!';
    var top='',resto='',desenhar=[];
    l.forEach(function(x){
      var v=rkValor(x,aba),voce=x.eu?'<span class="rk-tag">Você</span>':'';
      var of=rkOutfit(x);
      if(x.posicao<=3){
        var fim='<span class="rk-nome">'+rkEsc(x.nome)+'</span><span class="rk-valor">'+v.v+'</span><span class="rk-sub">'+v.s+'</span>'+(x.eu?'<span class="rk-tag">Você</span>':'');
        var av=of?'<canvas width="192" height="192" data-rk-of="'+(desenhar.push([0,of])-1)+'" role="img" aria-label="Outfit de '+rkEsc(x.nome)+'"></canvas>':rkFoto(x);
        top+='<div class="rk-top p'+x.posicao+(x.eu?' rk-voce':'')+'"><div class="rk-av"><div class="rk-av-in">'+av+'</div></div>'+fim+'<div class="rk-bloco"><img class="rk-trofeu" src="'+rkTrofeu(x.posicao)+'" alt=""><span class="rk-num">'+x.posicao+'</span></div></div>';
      }
      else{resto+='<li'+(x.eu?' class="rk-voce"':'')+'><span class="rk-n">'+x.posicao+'</span>'+(of?'<canvas class="rk-boneco-mini" width="40" height="40" data-rk-of="'+(desenhar.push([0,of])-1)+'" role="img" aria-label="Outfit de '+rkEsc(x.nome)+'"></canvas>':rkFoto(x))+'<span class="rk-nome">'+rkEsc(x.nome)+'</span>'+voce+'<span class="rk-valor">'+v.v+'<span class="rk-sub">'+v.s+'</span></span></li>'}
    });
    podio.innerHTML=top;lista.innerHTML=resto;
    [].forEach.call(document.querySelectorAll('[data-rk-of]'),function(cv){var it=desenhar[+cv.dataset.rkOf],o=it[1];ofDesenhar(cv,Object.assign({centrar:true},o))});
    if(rk.logado){
      var m=r.eu,nomes={nivel:'no nível da conta',horas:'em horas assistidas',points:'em Points dropados'};
      eu.hidden=false;
      if(m){var mv=rkValor(m,aba);eu.innerHTML='<span class="rk-pos">#'+m.posicao+'</span><div><small>Sua posição '+nomes[aba]+'</small><b>'+mv.v+'</b> '+(aba==='nivel'?'<span class="rk-sub">('+mv.s+')</span>':'')+'</div>'}
      else{eu.innerHTML='<div><small>Sua posição '+nomes[aba]+'</small><b>Você ainda não entrou nesse ranking.</b> Assista a live na Twitch com a sua conta pra aparecer aqui.</div>'}
    }else{eu.hidden=true}
    $('rk-fora').hidden=rk.logado;
    $('rk-nota').textContent=l.length?'Aparecem os 50 primeiros de cada ranking. O BNH não participa dos rankings.':'';
  }
  function rkCarregar(){
    if(location.hash!=='#rankings'||rk.carregando)return;
    rk.carregando=true;if(!rk.dados)$('rk-msg').textContent='Carregando os rankings...';
    sb.rpc('rankings',{p_limite:50}).then(function(r){
      rk.carregando=false;
      if(r.error||!r.data){if(!rk.dados)$('rk-msg').textContent='Os rankings ainda estão sendo preparados. Volte daqui a pouco!';return}
      rk.dados=r.data;rkDesenhar();
    },function(){rk.carregando=false;if(!rk.dados)$('rk-msg').textContent='Não deu pra carregar os rankings agora. Tente de novo em instantes.'});
  }
  [].forEach.call(document.querySelectorAll('[data-rk]'),function(b){b.addEventListener('click',function(){
    rk.aba=b.dataset.rk;[].forEach.call(document.querySelectorAll('[data-rk]'),function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});rkDesenhar();
  })});
  window.addEventListener('hashchange',rkCarregar);
  window.bnhRankingsConta=function(logado){if(rk.logado!==logado){rk.logado=logado;rk.dados=null}rkCarregar()};
  rkCarregar();

  sb.auth.onAuthStateChange(function(evento,sessao){
    setTimeout(function(){
      if(sessao){
        mostrarLogado(sessao);limparEndereco();window.bnhRankingsConta(true);
        var voltar=false;try{voltar=sessionStorage.getItem('bnh-pos-login')==='1';sessionStorage.removeItem('bnh-pos-login')}catch(e){}
        if(voltar&&location.hash!=='#minha-conta')location.hash='#minha-conta';
      }else if(evento!=='INITIAL_SESSION'||!new URLSearchParams(location.search).get('code')){
        mostrarDeslogado();window.bnhRankingsConta(false);
      }
    },0);
  });
})();
