  /* ===== 12/12 Divulgação (#divulgacao, supabase/divulgacao.sql) =====
     Link: bnhsz.com.br/?ref=<login da Twitch>. Quem chega pelo link fica guardado no navegador (bnh-ref, 7 dias);
     depois do login o site chama registrar_indicacao (o banco confere se a conta é nova, se não é a mesma pessoa etc.).
     Baú do Divulgador = alguém vinculou a Twitch pelo link; Chave do Divulgador = essa pessoa assistiu 5 horas.
     Metas 25/50/100 (contam só quem assistiu 5 horas) e ranking só aparecem aqui. */
  var DV_REF='bnh-ref',DV_SITE='https://bnhsz.com.br/?ref=',dv={dados:null,rk:{},carregando:false,rkCarregando:{},em:0,rkEm:{},aba:'vinculou'};
  // 14/12: 2 rankings em abas (supabase/divulgacao-2-rankings.sql): 'vinculou' = vincularam a Twitch pelo link; '5h' = vincularam e assistiram 5 horas
  var DV_RK={vinculou:{nota:'Quem trouxe mais gente que vinculou a Twitch no site pelo link. O BNH não participa.',sub:'vincularam a Twitch',eu:'vincularam a Twitch pelo seu link',fora:'Assim que alguém vincular a Twitch pelo seu link, você aparece aqui.'},
    '5h':{nota:'Quem trouxe mais gente que vinculou a Twitch e assistiu 5 horas de live. O BNH não participa.',sub:'assistiram 5h',eu:'assistiram 5 horas pelo seu link',fora:'Assim que alguém do seu link assistir 5 horas, você aparece aqui.'}};
  var DV_METAS=[
    {n:1,p:25,cls:'m1',emb:'divulgador-bronze',nome:'Bronze',bau:'raro',bauNome:'Baú Raro',of:'recruiter',ofNome:'Recruiter',exp:'1%'},
    {n:2,p:50,cls:'m2',emb:'divulgador-prata',nome:'Prata',bau:'epico',bauNome:'Baú Épico',of:'entrepreneur',ofNome:'Entrepreneur',exp:'1,5%'},
    {n:3,p:100,cls:'m3',emb:'divulgador-ouro',nome:'Ouro',bau:'lendario',bauNome:'Baú Lendário',of:'royal-costume',ofNome:'Royal Costume',exp:'2,5%'}];
  // guarda quem divulgou (o login some do endereço depois)
  (function(){try{var u=new URL(location.href),q=u.searchParams.get('ref');if(!q)return;
    if(/^[A-Za-z0-9_]{2,30}$/.test(q))localStorage.setItem(DV_REF,JSON.stringify({ref:q,t:Date.now()}));
    u.searchParams.delete('ref');history.replaceState(null,'',u.pathname+(u.search||'')+u.hash)}catch(e){}})();
  function dvEnviarRef(){
    var x=null;try{x=JSON.parse(localStorage.getItem(DV_REF)||'null')}catch(e){}
    if(!x||!x.ref)return;
    if(Date.now()-(x.t||0)>7*864e5){try{localStorage.removeItem(DV_REF)}catch(e){}return}
    sb.rpc('registrar_indicacao',{p_ref:x.ref}).then(function(r){
      // função ainda não existe no banco ou sessão caiu: tenta de novo no próximo login
      if(r.error&&/registrar_indicacao|function|schema|Entre com/i.test(r.error.message||''))return;
      try{localStorage.removeItem(DV_REF)}catch(e){}
    },function(){});
  }
  function dvHoras(min){min=Math.max(0,Number(min)||0);var h=Math.floor(min/60),m=min%60;return h?h+'h'+(m?(m<10?'0':'')+m:''):m+'min'}
  function dvPessoas(n){return fmt(n)+(n===1?' pessoa':' pessoas')}
  function dvDesenhar(){
    var d=dv.dados,logado=!!(usuario&&d&&d.ok),validos=logado?Number(d.validos)||0:0,entregues=logado?(d.entregues||[]).map(Number):[];
    $('dv-link-logado').hidden=!logado;$('dv-link-fora').hidden=!!usuario;
    if(logado){$('dv-url').value=d.login?DV_SITE+encodeURIComponent(d.login):'Seu link aparece aqui depois da próxima entrada com a Twitch.'}
    $('dv-numeros').hidden=!logado;
    if(logado){$('dv-vinc').textContent=fmt(Number(d.vinculados)||0);$('dv-val').textContent=fmt(validos);$('dv-baus').textContent=fmt(meuInventario['bau-divulgador']||0)}
    // as 3 metas
    $('dv-metas').innerHTML=DV_METAS.map(function(m){
      var ok=entregues.indexOf(m.n)>=0||validos>=m.p,pct=Math.min(100,Math.floor(validos/m.p*100)),falta=Math.max(0,m.p-validos);
      return '<article class="dv-meta '+m.cls+(ok?' ok':'')+'"><span class="dv-emb" style="background-image:var(--emblema-'+m.emb+')" role="img" aria-label="Emblema Divulgador '+m.nome+'"></span>'+
        '<h4>'+m.p+' pessoas</h4><p class="dv-sub">Divulgador '+m.nome+'</p><ul class="dv-premios">'+
        '<li><span class="dv-mini" style="background-image:var(--emblema-'+m.emb+')" aria-hidden="true"></span><div><b>Emblema Divulgador '+m.nome+'</b><small>Aparece no seu perfil</small></div></li>'+
        '<li><span class="bs-ico" style="background-image:var(--bau-'+m.bau+')" aria-hidden="true"></span><div><b>'+m.bauNome+' + chave</b><small>Vai pro seu Inventário</small></div></li>'+
        '<li class="dv-of"><canvas width="96" height="96" data-dv-of="'+m.of+'" aria-hidden="true"></canvas><div><b>'+m.ofNome+' com Addon 1 e 2</b><small>+'+m.exp+' de EXP · direto na sua conta</small></div></li></ul>'+
        '<div class="dv-prog"><div class="dv-barra" role="progressbar" aria-label="Progresso da meta de '+m.p+' pessoas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+(ok?100:pct)+'"><i style="width:'+(ok?100:pct)+'%"></i></div>'+
        '<p>'+(ok?'Recebido ✓':logado?'<b>'+fmt(validos)+'</b> / '+m.p+' · faltam '+dvPessoas(falta):'Entre com a Twitch pra ver o seu progresso')+'</p></div></article>';
    }).join('');
    [].forEach.call($('dv-metas').querySelectorAll('[data-dv-of]'),function(cv){ofDesenhar(cv,{outfit:cv.dataset.dvOf,sexo:ofMeu.sexo,cores:ofMeu.cores,addons:3,centrar:true})});
    // quem entrou pelo link
    var l=logado?(d.indicados||[]):[];$('dv-meus').hidden=!l.length;
    $('dv-lista').innerHTML=l.map(function(x){var min=Number(x.minutos)||0,ok=!!x.chave;
      return '<li'+(ok?' class="ok"':'')+'><span class="bs-ico" style="background-image:var(--chave-divulgador)" aria-hidden="true"></span><span class="dv-nome">'+rkEsc(x.nome)+'</span><span class="dv-mini-barra" aria-hidden="true"><i style="width:'+(ok?100:Math.min(100,Math.floor(min/3)))+'%"></i></span><span class="dv-h">'+(ok?'Chave ✓':dvHoras(min)+' / 5h')+'</span></li>'}).join('');
  }
  function dvRkDesenhar(){
    var t=DV_RK[dv.aba],d=dv.rk[dv.aba],podio=$('dv-rk-podio'),lista=$('dv-rk-lista'),msg=$('dv-rk-msg'),eu=$('dv-rk-eu');
    podio.innerHTML='';lista.innerHTML='';$('dv-rk-nota').textContent=t.nota;eu.hidden=true;if(!d)return;
    var l=d.lista||[],top='',resto='',desenhar=[];
    msg.textContent=l.length?'':'Ninguém entrou nesse ranking ainda. Mande o seu link e seja o primeiro!';
    l.forEach(function(x){
      var of=rkOutfit(x),v=dvPessoas(Number(x.valor)||0),s=t.sub;
      if(x.posicao<=3){
        var av=of?'<canvas width="192" height="192" data-dvrk-of="'+(desenhar.push(of)-1)+'" role="img" aria-label="Outfit de '+rkEsc(x.nome)+'"></canvas>':rkFoto(x);
        top+='<div class="rk-top p'+x.posicao+(x.eu?' rk-voce':'')+'"'+rkPerfil(x)+'><div class="rk-av'+auraCls(rkAura(x))+'"><div class="rk-av-in">'+av+'</div></div><span class="rk-nome">'+rkEsc(x.nome)+'</span><span class="rk-valor">'+v+'</span><span class="rk-sub">'+s+'</span>'+(x.eu?'<span class="rk-tag">Você</span>':'')+'<div class="rk-bloco"><img class="rk-trofeu" src="'+rkTrofeu(x.posicao)+'" alt=""><span class="rk-num">'+x.posicao+'</span></div></div>';
      }else{
        resto+='<li'+(x.eu?' class="rk-voce"':'')+rkPerfil(x)+'><span class="rk-n">'+x.posicao+'</span>'+auraEnvolve(of?'<canvas class="rk-boneco-mini" width="40" height="40" data-dvrk-of="'+(desenhar.push(of)-1)+'" role="img" aria-label="Outfit de '+rkEsc(x.nome)+'"></canvas>':rkFoto(x),rkAura(x),of?'aura-p':'aura-p aura-redonda')+'<span class="rk-nome">'+rkEsc(x.nome)+'</span>'+(x.eu?'<span class="rk-tag">Você</span>':'')+'<span class="rk-valor">'+v+'<span class="rk-sub">'+s+'</span></span></li>';
      }
    });
    podio.innerHTML=top;lista.innerHTML=resto;
    [].forEach.call(document.querySelectorAll('[data-dvrk-of]'),function(cv){ofDesenhar(cv,Object.assign({centrar:true},desenhar[+cv.dataset.dvrkOf]))});
    if(usuario){var m=d.eu;eu.hidden=false;
      eu.innerHTML=m?'<span class="rk-pos">#'+m.posicao+'</span><div><small>Sua posição entre os divulgadores</small><b>'+dvPessoas(Number(m.valor)||0)+'</b> <span class="rk-sub">'+t.eu+'</span></div>':'<div><small>Sua posição entre os divulgadores</small><b>Você ainda não entrou nesse ranking.</b> '+t.fora+'</div>';
    }else eu.hidden=true;
  }
  function dvCarregar(forcar){
    if(location.hash!=='#divulgacao')return;
    dvDesenhar();
    if(usuario&&!dv.carregando&&(forcar||!dv.dados||Date.now()-dv.em>60000)){
      dv.carregando=true;
      sb.rpc('minha_divulgacao').then(function(r){dv.carregando=false;if(r.error||!r.data)return;dv.dados=r.data;dv.em=Date.now();dvDesenhar()},function(){dv.carregando=false});
    }
    dvRkCarregar(dv.aba,forcar);
  }
  function dvRkCarregar(aba,forcar){
    if(dv.rkCarregando[aba]||!(forcar||!dv.rk[aba]||Date.now()-(dv.rkEm[aba]||0)>60000))return;
    dv.rkCarregando[aba]=true;if(!dv.rk[aba])$('dv-rk-msg').textContent='Carregando o ranking...';
    sb.rpc('ranking_divulgadores',{p_limite:50,p_tipo:aba}).then(function(r){dv.rkCarregando[aba]=false;
      if(r.error||!r.data){if(!dv.rk[aba]&&dv.aba===aba)$('dv-rk-msg').textContent='O ranking de divulgadores ainda está sendo preparado. Volte daqui a pouco!';return}
      dv.rk[aba]=r.data;dv.rkEm[aba]=Date.now();if(dv.aba===aba)dvRkDesenhar()},function(){dv.rkCarregando[aba]=false});
  }
  // chamado no login e na saída (19-rankings-e-inicio.js)
  function dvConta(logado){dv.dados=null;dv.rk={};dv.rkEm={};if(logado)dvEnviarRef();dvCarregar(true)}
  $('dv-copiar').addEventListener('click',function(){
    var inp=$('dv-url'),txt=inp.value,ok=function(){$('dv-copiado').textContent='Link copiado! Agora é só mandar pra galera.'};
    if(!/^https:/.test(txt))return;
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,function(){inp.select();try{document.execCommand('copy');ok()}catch(e){}});
    else{inp.select();try{document.execCommand('copy');ok()}catch(e){}}
  });
  [].forEach.call(document.querySelectorAll('[data-dvrk]'),function(b){b.addEventListener('click',function(){
    dv.aba=b.dataset.dvrk;[].forEach.call(document.querySelectorAll('[data-dvrk]'),function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
    dvRkDesenhar();if(!dv.rk[dv.aba])$('dv-rk-msg').textContent='Carregando o ranking...';dvRkCarregar(dv.aba,false);
  })});
  $('dv-url').addEventListener('focus',function(){this.select()});
  window.addEventListener('hashchange',function(){dvCarregar(false)});
  dvCarregar(false);
