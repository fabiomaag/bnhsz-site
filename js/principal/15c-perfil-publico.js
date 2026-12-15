  /* ===== Perfil público (08/12): janela no estilo do Inventário que qualquer um abre =====
     Abre pela busca "Perfis" do menu lateral, clicando no nome no Rankings / Top 5, ou "Ver meu perfil público" na Minha conta.
     Dados: perfil_publico(login) e buscar_perfis(texto) em supabase/perfil-publico.sql (só o que é público; saldo some se a pessoa esconder). */
  var ppJanela=$('pp-janela'),ppDados=null,ppAba='resumo',ppPedido=0,ppMeuLogin=null,ppSaldoVer=false,ppExt={tipo:'moedas',pag:0,total:0,n:0},PP_EXT_POR=15,ppEmbPag=0,PP_EMB_POR=8;
  var PP_RK=[['nivel','Nível da conta'],['horas','Horas assistidas'],['points','Points dropados']];
  function ppEsc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function ppFotoUrl(f){return f&&/^https:\/\//.test(f)?f:''}
  function ppOutfit(o){if(!o||!o.outfit||!o.cores||o.cores.length!==4)return null;return{outfit:o.outfit,sexo:o.sexo==='female'?'female':'male',cores:o.cores.map(Number),addons:Number(o.addons)&3}}
  function ppAddonsTxt(a){return a===3?'Addon 1 e 2':a===1?'Addon 1':a===2?'Addon 2':'sem addon'}
  function ppDesde(d){var t=new Date(d);if(isNaN(t))return'';return t.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}
  // outfits ganhos: os addons valem pro sexo que a pessoa usa (ou pro outro, se só tiver lá)
  function ppOutfits(d,sexo){
    return (d.outfits||[]).filter(function(x){return OUTFITS.some(function(o){return o.id===x.outfit})}).map(function(x){
      var b=Number(x.addons)||0,am=(b&3)|((b>>2)&3),af=(b&3)|((b>>4)&3),s=sexo,a=s==='female'?af:am,outro=s==='female'?am:af;
      if(!a&&outro){s=s==='female'?'male':'female';a=outro}
      return {outfit:x.outfit,tem:!!x.tem||ofAchar(x.outfit).g==='livre',addons:a,sexo:s};
    });
  }
  // boosts ligadas (boosts_ativos: ids ativo-exp-50, ativo-cash-100...): ícone igual ao do Inventário, com o tempo que falta
  function ppBoostsHtml(l){
    var h='';(l||[]).forEach(function(b){var m=/(exp|cash)-(\d+)/.exec(b.boost||'');if(!m)return;var pct=+m[2],t=m[1]==='exp'?'EXP':'Cash',txt='+'+pct+'% de '+t+': faltam '+horasMin(Number(b.minutos)||0)+' de live';
      h+='<span class="pp-boost" title="'+txt+'" aria-label="'+txt+'"><span class="bs-ico" style="background-image:var(--boost-'+m[1]+'-'+(pct>=100?'dourada':'azul')+')" aria-hidden="true"></span><em>+'+pct+'%</em></span>'});
    return h?'<div class="pp-boosts" aria-label="Boosts ligadas">'+h+'</div>':'';
  }
  // ===== Emblemas (08/12): desenho em pixel art (img/emblema-<id>.png, no css 15c) + título, descrição e data =====
  function embImg(id,cls){id=String(id||'').replace(/[^a-z0-9-]/g,'');return '<span class="emb-img '+(cls||'')+'" style="background-image:var(--emblema-'+id+')" aria-hidden="true"></span>'}
  function embData(d){var t=new Date(d);return isNaN(t)?'':t.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'})}
  function embCartao(e){return '<div class="emb-cartao">'+embImg(e.id)+'<div class="emb-txt"><b>'+ppEsc(e.nome)+'</b><p>'+ppEsc(e.descricao)+'</p><small>Recebido em '+ppEsc(embData(e.recebido_em))+'</small></div></div>'}
  function ppAbrir(login){
    if(!login)return;
    ppAba='resumo';ppDados=null;ppSaldoVer=false;ppEmbPag=0;ppExt.tipo='moedas';ppExt.pag=0;var n=++ppPedido;
    if(!ppJanela.open){if(ppJanela.showModal)ppJanela.showModal();else ppJanela.setAttribute('open','')}
    $('pp-cab').innerHTML='<p class="pp-carregando">Carregando o perfil...</p>';$('pp-corpo').hidden=true;$('pp-emb-eq').hidden=true;$('pp-erro').textContent='';
    sb.rpc('perfil_publico',{p_login:login}).then(function(r){
      if(n!==ppPedido)return;
      if(r.error||!r.data){$('pp-cab').innerHTML='<p class="pp-carregando">'+(/perfil_publico|function|schema/i.test((r.error&&r.error.message)||'')?'Os perfis públicos ainda estão sendo preparados. Volte daqui a pouco!':'Não deu pra abrir o perfil agora. Tente de novo.')+'</p>';return}
      if(!r.data.ok){$('pp-cab').innerHTML='<p class="pp-carregando">'+ppEsc(r.data.erro||'Perfil não encontrado.')+'</p>';return}
      ppDados=r.data;ppDados.emblemas=null;ppDesenhar();
      // emblemas vêm à parte (emblemas_do_perfil em supabase/emblemas.sql)
      sb.rpc('emblemas_do_perfil',{p_login:login}).then(function(e){if(n!==ppPedido||!ppDados)return;ppDados.emblemas=e.error?false:(e.data||[]);ppDesenhar()},function(){if(n===ppPedido&&ppDados){ppDados.emblemas=false;ppDesenhar()}});
    },function(){if(n===ppPedido)$('pp-cab').innerHTML='<p class="pp-carregando">Não deu pra abrir o perfil agora. Tente de novo.</p>'});
  }
  function ppFechar(){ppPedido++;if(typeof embDicaEsconder==='function')embDicaEsconder();if(ppJanela.close)ppJanela.close();else ppJanela.removeAttribute('open')}
  function ppDesenhar(){
    var d=ppDados;if(!d)return;
    var of=ppOutfit(d.outfit)||Object.assign({},OF_PADRAO),aura=d.outfit&&auraDe(d.outfit.aura)?d.outfit.aura:null,url=ppFotoUrl(d.foto);
    var foto=url?'<img src="'+ppEsc(url)+'" alt="" referrerpolicy="no-referrer">':'<span aria-hidden="true">'+ppEsc((d.nome||'?').charAt(0).toUpperCase())+'</span>';
    $('pp-cab').innerHTML='<div class="pp-foto'+auraCls(aura)+'">'+foto+'</div><div class="pp-quem"><h3 id="pp-tit">'+ppEsc(d.nome)+'</h3><p>'+(d.login?'twitch.tv/'+ppEsc(d.login):'')+(d.desde?' · no site desde '+ppEsc(ppDesde(d.desde)):'')+'</p></div>'+
      (d.eu?'<span class="pp-voce">Você</span>':'')+ppBoostsHtml(d.boosts)+'<div class="pp-lv"><small>Level</small><b>'+fmt(d.level)+'</b></div>'+
      // 12/12: atalho pro Mercado (15d-mercado.js)
      (!d.eu&&usuario&&d.login&&!admin?'<button type="button" class="btn btn-roxo pp-troca" data-mk-troca="'+ppEsc(d.login)+'">Propor troca</button>':'');
    // lado esquerdo: outfit atual com a aura + horas de live
    $('pp-palco').innerHTML='<span class="of-palco au-palco'+auraCls(aura)+'"><canvas id="pp-tela" width="128" height="128" role="img" aria-label="Outfit de '+ppEsc(d.nome)+'"></canvas></span>';
    ofDesenhar($('pp-tela'),Object.assign({centrar:true},of));
    // comentário que a pessoa escreveu na Minha conta (texto puro, até 150 letras)
    $('pp-coment').innerHTML=d.comentario?'<p>'+ppEsc(d.comentario)+'</p>':'<p class="pp-coment-vazio">'+(d.eu?'Você ainda não escreveu um comentário. Escreva na Minha conta.':'Sem comentário ainda.')+'</p>';
    $('pp-horas').textContent=rkHoras(d.minutos);
    var outs=ppOutfits(d,of.sexo),auras=(d.auras||[]).filter(auraDe);
    $('pp-ab-extrato').hidden=!(d.admin_ve&&d.id);if(ppAba==='extrato'&&!(d.admin_ve&&d.id))ppAba='resumo';
    $('pp-n-outfits').textContent=outs.length;$('pp-n-emb').textContent=(d.emblemas||[]).length;$('pp-n-auras').textContent=auras.length;
    [].forEach.call(ppJanela.querySelectorAll('[data-pp-aba]'),function(x){var on=x.dataset.ppAba===ppAba;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
    var box=$('pp-lista'),h='';
    if(ppAba==='resumo'){
      var rk=d.rankings||{};
      h+='<h4 class="pp-h4">Rankings</h4>';
      if(rk.admin)h+='<p class="iv-vazio">O BNH não participa dos rankings.</p>';
      else{h+='<div class="pp-rks">';PP_RK.forEach(function(k){var x=rk[k[0]];
        h+='<button type="button" class="pp-rk'+(x&&x.posicao<=3?' pp-top p'+x.posicao:'')+'" data-pp-rk="'+k[0]+'"><small>'+k[1]+'</small>'+(x?'<b>#'+fmt(x.posicao)+'</b><em>'+(k[0]==='nivel'?fmt(x.valor)+' EXP':k[0]==='horas'?rkHoras(x.valor):fmt(x.valor)+' Points')+'</em>':'<b class="pp-fora">—</b><span>Ainda não entrou</span>')+'</button>'});
        h+='</div>'}
      h+='<h4 class="pp-h4">Saldo</h4>';
      // admin: saldo escondido pela pessoa abre oculto, com botão Mostrar/Ocultar (só o admin recebe o saldo nesse caso)
      var adm=d.saldo&&d.saldo_escondido;
      if(adm)h=h.replace(/<h4 class="pp-h4">Saldo<\/h4>$/,'<h4 class="pp-h4 pp-h4-bt">Saldo <button type="button" class="pp-ver-saldo" id="pp-ver-saldo">'+(ppSaldoVer?'Ocultar':'Mostrar')+'</button><span class="pp-so-adm">Só admin</span></h4>');
      if(adm&&!ppSaldoVer)h+='<p class="pp-escondido"><span class="pp-cadeado" aria-hidden="true"></span>Essa pessoa escondeu o saldo. Clique em Mostrar pra ver (só você, admin).</p>';
      else if(d.saldo){var s=d.saldo;h+='<div class="pp-saldos"><div class="pp-saldo"><span class="rc pc" aria-hidden="true"></span><small>Points</small><b>'+fmt(s.points)+'</b></div><div class="pp-saldo rubini"><span class="rc" aria-hidden="true"></span><small>Rubini Coins</small><b>'+fmt(s.rubini_coins)+'</b></div><div class="pp-saldo gold"><span class="rc gc" aria-hidden="true"></span><small>Cash</small><b>'+fmt(s.gold_coins)+'</b></div></div>'}
      else h+='<p class="pp-escondido"><span class="pp-cadeado" aria-hidden="true"></span>'+(d.eu?'Você escondeu o seu saldo. Pra mostrar, desmarque a caixinha na Minha conta.':'Essa pessoa escondeu o saldo.')+'</p>';
    }else if(ppAba==='outfits'){
      if(!outs.length)h='<p class="iv-vazio">'+(d.eu?'Você':'Essa pessoa')+' ainda não conquistou outfits nem addons. Eles saem nos baús e nos drops do chat da Twitch. Os outfits básicos, que todo mundo tem, não aparecem aqui.</p>';
      else{h='<div class="of-itens iv-itens">';outs.forEach(function(x,i){h+='<div class="of-item iv-item pp-of"><canvas width="128" height="128" data-pp-of="'+i+'"></canvas><span>'+ppEsc(ofAchar(x.outfit).nome)+'</span><small>'+(x.addons===3?'Completo':x.addons?ppAddonsTxt(x.addons):'Outfit')+'</small>'+(x.addons===3?'<em class="iv-uso pp-full">Full</em>':'')+'</div>'});h+='</div><p class="pp-nota">Os outfits básicos, que todo mundo tem, só aparecem aqui quando têm addon.</p>'}
    }else if(ppAba==='auras'){
      if(!auras.length)h='<p class="iv-vazio">'+(d.eu?'Você':'Essa pessoa')+' ainda não tem auras. Elas saem nos Baús Semanal e de Raridade.</p>';
      else{h='<div class="of-itens iv-itens">';auras.forEach(function(a){h+='<div class="of-item iv-item pp-au"><span class="iv-ico">'+auraIcoHtml('aura-'+a)+'</span><span>'+ppEsc(auraDe(a).nome)+'</span>'+(a===aura?'<em class="iv-uso">Usando</em>':'')+'</div>'});h+='</div>'}
    }else if(ppAba==='extrato'){
      h='<p class="pp-adm-nota">Só você (admin) vê esta aba: tudo o que entrou e saiu da conta dessa pessoa.</p><div class="pp-ext-tipos" role="group" aria-label="Escolher extrato"><button type="button" data-pp-ext="moedas" aria-pressed="'+(ppExt.tipo==='moedas')+'"'+(ppExt.tipo==='moedas'?' class="on"':'')+'>Moedas, EXP e itens</button><button type="button" data-pp-ext="baus" aria-pressed="'+(ppExt.tipo==='baus')+'"'+(ppExt.tipo==='baus'?' class="on"':'')+'>Baús abertos</button></div><ul class="mc-extrato pp-extrato" id="pp-extrato"><li class="vazio">Carregando o extrato...</li></ul><div class="mc-ext-pags" id="pp-ext-pags" hidden><button type="button" class="mc-ext-btn" data-pp-pag="-1">&lsaquo; Anterior</button><span id="pp-ext-pag"></span><button type="button" class="mc-ext-btn" data-pp-pag="1">Próxima &rsaquo;</button></div>';
    }else{
      if(d.emblemas===null)h='<p class="iv-vazio">Carregando os emblemas...</p>';
      else if(d.emblemas===false)h='<p class="iv-vazio">Os emblemas ainda estão sendo preparados. Volte daqui a pouco!</p>';
      else if(!d.emblemas.length)h='<p class="iv-vazio">'+(d.eu?'Você':'Essa pessoa')+' ainda não tem emblemas. Emblemas são conquistas especiais do site e aparecem aqui no perfil.</p>';
      else{ // 15/12: grade 4x2 só com os ícones (nome e descrição ao passar o mouse ou tocar) + setas de página
        var etot=Math.ceil(d.emblemas.length/PP_EMB_POR);if(ppEmbPag>etot-1)ppEmbPag=etot-1;
        var epg=d.emblemas.slice(ppEmbPag*PP_EMB_POR,ppEmbPag*PP_EMB_POR+PP_EMB_POR);
        h='<div class="iv-quadros pp-emb-grade">';epg.forEach(function(e){h+='<span class="iv-q pp-emb-g" tabindex="0" data-emb-dica="'+meDica(e)+'" aria-label="'+ppEsc(e.nome)+'">'+embImg(e.id)+'</span>'});
        for(var k=epg.length;k<PP_EMB_POR;k++)h+='<span class="iv-q iv-q-vazio" aria-hidden="true"></span>';
        h+='</div>';
        if(etot>1)h+='<div class="iv-pags"><button type="button" class="iv-pag-bt" data-pp-emb-pag="-1" aria-label="Página anterior"'+(ppEmbPag<=0?' disabled':'')+'>&lsaquo;</button><span>'+(ppEmbPag+1)+' de '+String(etot).padStart(2,'0')+'</span><button type="button" class="iv-pag-bt" data-pp-emb-pag="1" aria-label="Próxima página"'+(ppEmbPag>=etot-1?' disabled':'')+'>&rsaquo;</button></div>';
      }
    }
    box.innerHTML=h;
    // 14/12: emblemas equipados (até 5) na parte de baixo da janela
    var eqb=$('pp-emb-eq'),eqs=(d.emblemas||[]).filter(function(e){return e.equipado}).sort(function(a,b){return a.equipado-b.equipado});
    eqb.hidden=!eqs.length;
    eqb.innerHTML=eqs.map(function(e){return '<span class="pp-emb-q" tabindex="0" data-emb-dica="'+meDica(e)+'" aria-label="'+ppEsc(e.nome)+'">'+embImg(e.id)+'</span>'}).join('');
    [].forEach.call(box.querySelectorAll('[data-pp-of]'),function(cv){var x=outs[+cv.dataset.ppOf];ofDesenhar(cv,{outfit:x.outfit,sexo:x.sexo,cores:of.cores,addons:x.addons,centrar:true})});
    $('pp-corpo').hidden=false;
    if(ppAba==='extrato')ppCarregarExtrato();
  }
  // extrato da pessoa (só admin: a regra do banco já deixa o admin ler extrato e bau_aberturas de todo mundo)
  function ppCarregarExtrato(){
    var d=ppDados,ul=$('pp-extrato');if(!d||!d.id||!ul)return;var n=++ppExt.n,de=ppExt.pag*PP_EXT_POR,ate=de+PP_EXT_POR-1;
    var q=ppExt.tipo==='baus'?sb.from('bau_aberturas').select('id,bau_id,tipo,quantidade,outfit,addon,repetido,aberto_em',{count:'exact'}).eq('perfil_id',d.id).order('aberto_em',{ascending:false}).order('id',{ascending:false})
      :sb.from('extrato').select('id,moeda,quantidade,cash,exp,motivo,criado_em',{count:'exact'}).eq('perfil_id',d.id).order('criado_em',{ascending:false}).order('id',{ascending:false});
    q.range(de,ate).then(function(r){
      if(n!==ppExt.n||!$('pp-extrato'))return;ul=$('pp-extrato');
      if(r.error||!r.data){ul.innerHTML='<li class="vazio">Não deu pra carregar o extrato agora.</li>';return}
      ppExt.total=r.count||r.data.length;
      if(!r.data.length)ul.innerHTML='<li class="vazio">'+(ppExt.tipo==='baus'?'Essa pessoa ainda não abriu nenhum baú.':'Nada no extrato ainda.')+'</li>';
      else if(ppExt.tipo==='baus')extratoBaus(r.data,ul);else extrato(r.data,ul);
      var tot=Math.max(1,Math.ceil(ppExt.total/PP_EXT_POR)),nav=$('pp-ext-pags');nav.hidden=tot<2;$('pp-ext-pag').textContent='Página '+(ppExt.pag+1)+' de '+tot;
      nav.querySelector('[data-pp-pag="-1"]').disabled=ppExt.pag<=0;nav.querySelector('[data-pp-pag="1"]').disabled=ppExt.pag>=tot-1;
    });
  }
  ppJanela.addEventListener('click',function(e){
    if(e.target===ppJanela)return ppFechar();
    var t=e.target.closest('[data-pp-aba]');if(t){ppAba=t.dataset.ppAba;ppExt.pag=0;ppDesenhar();return}
    var x=e.target.closest('[data-pp-ext]');if(x){ppExt.tipo=x.dataset.ppExt;ppExt.pag=0;ppDesenhar();return}
    var ep=e.target.closest('[data-pp-emb-pag]');if(ep){ppEmbPag=Math.max(0,ppEmbPag+(+ep.dataset.ppEmbPag));ppDesenhar();return}
    var pg=e.target.closest('[data-pp-pag]');if(pg){ppExt.pag=Math.max(0,ppExt.pag+(+pg.dataset.ppPag));ppCarregarExtrato();return}
    if(e.target.closest('#pp-ver-saldo')){ppSaldoVer=!ppSaldoVer;ppDesenhar();return}
    var r=e.target.closest('[data-pp-rk]');if(r){ppFechar();location.hash='#rankings';var b=document.querySelector('[data-rk="'+r.dataset.ppRk+'"]');if(b)b.click()}
  });
  $('pp-fechar').addEventListener('click',ppFechar);
  // qualquer coisa com data-perfil (nome no Rankings, Top 5, busca) abre o perfil
  function ppDoAlvo(e){var a=e.target.closest&&e.target.closest('[data-perfil]');if(!a||!a.dataset.perfil)return null;return a}
  document.addEventListener('click',function(e){var a=ppDoAlvo(e);if(!a)return;e.preventDefault();ppAbrir(a.dataset.perfil)});
  document.addEventListener('keydown',function(e){if(e.key!=='Enter'&&e.key!==' ')return;var a=ppDoAlvo(e);if(!a||a.tagName==='BUTTON')return;e.preventDefault();ppAbrir(a.dataset.perfil)});

  // ===== busca "Perfis" no menu lateral =====
  var ppBusca=$('pp-busca'),ppRes=$('pp-res'),ppTimer=null,ppBuscaN=0;
  function ppMsg(t){ppRes.hidden=false;ppRes.innerHTML='<li class="pp-res-msg">'+t+'</li>'}
  function ppResultados(l){
    if(!l.length)return ppMsg('Ninguém com esse nome.');
    ppRes.hidden=false;var desenhar=[];
    ppRes.innerHTML=l.map(function(x){var of=ppOutfit(x.outfit),a=x.outfit&&auraDe(x.outfit.aura)?x.outfit.aura:null,url=ppFotoUrl(x.foto);
      var av=of?'<canvas width="32" height="32" data-pp-bo="'+(desenhar.push(of)-1)+'"></canvas>':(url?'<img src="'+ppEsc(url)+'" alt="" referrerpolicy="no-referrer">':'<i>'+ppEsc((x.nome||'?').charAt(0).toUpperCase())+'</i>');
      return '<li><button type="button" data-perfil="'+ppEsc(x.login)+'">'+auraEnvolve('<span class="pp-res-av">'+av+'</span>',a,'aura-p')+'<span>'+ppEsc(x.nome)+'</span><i class="pp-res-ir" aria-hidden="true">&rsaquo;</i></button></li>'}).join('');
    [].forEach.call(ppRes.querySelectorAll('[data-pp-bo]'),function(cv){ofDesenhar(cv,Object.assign({centrar:true},desenhar[+cv.dataset.ppBo]))});
  }
  ppBusca.addEventListener('input',function(){
    var t=ppBusca.value.trim(),n=++ppBuscaN;clearTimeout(ppTimer);
    if(!t){ppRes.hidden=true;ppRes.innerHTML='';return}
    if(t.length<2)return ppMsg('Digite pelo menos 2 letras.');
    ppMsg('Procurando...');
    ppTimer=setTimeout(function(){sb.rpc('buscar_perfis',{p_texto:t}).then(function(r){if(n!==ppBuscaN)return;if(r.error)return ppMsg('A busca ainda está sendo preparada. Volte daqui a pouco!');ppResultados(r.data||[])},function(){if(n===ppBuscaN)ppMsg('Não deu pra procurar agora.')})},250);
  });
  ppBusca.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var b=ppRes.querySelector('[data-perfil]');if(b)b.click()}else if(e.key==='Escape'){ppBusca.value='';ppRes.hidden=true;ppRes.innerHTML=''}});
  ppRes.addEventListener('click',function(e){if(e.target.closest('[data-perfil]')){var l=document.querySelector('.lateral.aberta,.lateral.aberto');if(l){var f=l.querySelector('.lat-fechar');if(f)f.click()}}});

  // ===== Minha conta (14/12): na caixa da foto ficam "Adicionar comentário" (abre janela), "Ver meu perfil público" e "Esconder saldo";
  //        embaixo do saldo, as caixas fechadas Emblemas (grade 5x5, equipa até 5) e Extrato =====
  var meLista=[],meEq=[],mePag=0,meSel=null,meSalvando=false,ME_POR=25,meCols=5;
  // a grade tem 5 linhas; se sobrar espaço à direita entram mais colunas (cada quadrado ~ do tamanho dos equipados)
  function meColunas(){var g=$('me-quadros'),w=g&&g.clientWidth;if(!w)return meCols;var lado=Math.max(64,Math.min(92,($('me-eq').clientWidth-24)/5||86));return Math.max(5,Math.floor((w+6)/(lado+6)))}
  addEventListener('resize',function(){if($('mc-emb-cx').open){var c=meColunas();if(c!==meCols){var primeiro=mePag*ME_POR;meCols=c;ME_POR=c*5;mePag=Math.floor(primeiro/ME_POR);meDesenhar()}}});
  $('mc-emb-cx').addEventListener('toggle',function(){if(this.open){meCols=meColunas();ME_POR=meCols*5;meDesenhar()}});
  function ppMinhaConta(p){ppMeuLogin=p&&p.twitch_login||null;$('mc-coment-txt').value=p&&p.comentario||'';ppContar();ppBotaoComent();$('mc-esconder').checked=!!(p&&p.esconder_saldo);$('mc-pp').hidden=!ppMeuLogin;$('mc-coment-abrir').hidden=$('mc-ver-perfil').hidden=!ppMeuLogin;mcEmblemas()}
  function ppBotaoComent(){}
  function mcEmblemas(){
    var cx=$('mc-emb-cx');if(!ppMeuLogin){cx.hidden=true;return}
    sb.rpc('emblemas_do_perfil',{p_login:ppMeuLogin}).then(function(r){
      if(r.error){cx.hidden=true;return}
      meLista=r.data||[];
      meEq=meLista.filter(function(e){return e.equipado}).sort(function(a,b){return a.equipado-b.equipado}).map(function(e){return e.id});
      if(meSel&&!meLista.some(function(e){return e.id===meSel}))meSel=null;
      cx.hidden=false;meDesenhar();
    },function(){cx.hidden=true});
  }
  function meAchar(id){for(var i=0;i<meLista.length;i++)if(meLista[i].id===id)return meLista[i];return null}
  function meDica(e){return ppEsc(e.nome+'\n'+e.descricao+'\nRecebido em '+embData(e.recebido_em))}
  function meDesenhar(){
    $('mc-emb-n').textContent=meLista.length;$('me-eq-n').textContent=meEq.length+'/5';
    var h='';for(var i=0;i<5;i++){var e=meAchar(meEq[i]);
      h+=e?'<button type="button" class="me-slot cheio'+(meSel===e.id?' ativo':'')+'" data-me="'+ppEsc(e.id)+'" data-emb-dica="'+meDica(e)+'" aria-label="'+ppEsc(e.nome)+' (equipado)">'+embImg(e.id)+'<i>'+(i+1)+'</i></button>':'<span class="me-slot"><i>'+(i+1)+'</i></span>'}
    $('me-eq').innerHTML=h;
    var tot=Math.max(1,Math.ceil(meLista.length/ME_POR));if(mePag>tot-1)mePag=tot-1;
    var pg=meLista.slice(mePag*ME_POR,mePag*ME_POR+ME_POR);h='';
    pg.forEach(function(e){var n=meEq.indexOf(e.id);h+='<button type="button" class="iv-q me-q'+(meSel===e.id?' ativo':'')+(n>=0?' eq':'')+'" data-me="'+ppEsc(e.id)+'" data-emb-dica="'+meDica(e)+'" aria-label="'+ppEsc(e.nome)+(n>=0?' (equipado)':'')+'">'+embImg(e.id)+(n>=0?'<em class="iv-qtd me-n">'+(n+1)+'</em>':'')+'</button>'});
    for(var k=pg.length;k<ME_POR;k++)h+='<span class="iv-q iv-q-vazio" aria-hidden="true"></span>';
    $('me-quadros').innerHTML=h;$('me-quadros').style.setProperty('--me-cols',meCols);
    $('me-pags').hidden=tot<2;$('me-pag').textContent=(mePag+1)+' de '+String(tot).padStart(2,'0');$('me-ant').disabled=mePag<=0;$('me-prox').disabled=mePag>=tot-1;
    var sel=meAchar(meSel),box=$('me-sel');box.hidden=!sel;
    if(!meLista.length){box.hidden=false;box.innerHTML='<p class="mc-emb-vazio">Você ainda não tem emblemas. Eles são conquistas especiais do site (horas de live, level, divulgação...) e aparecem aqui quando você ganhar.</p>'}
    else if(sel){var eq=meEq.indexOf(sel.id)>=0;
      box.innerHTML=embImg(sel.id,'me-sel-img')+'<div class="emb-txt"><b>'+ppEsc(sel.nome)+'</b><p>'+ppEsc(sel.descricao)+'</p><small>Recebido em '+ppEsc(embData(sel.recebido_em))+'</small></div><button type="button" class="btn '+(eq?'btn-linha':'btn-roxo')+'" id="me-acao"'+(meSalvando?' disabled':'')+'>'+(eq?'Desequipar':'Equipar')+'</button>'}
  }
  function meSalvar(nova,txt){
    var msg=$('me-msg'),antes=meEq.slice();meSalvando=true;meEq=nova;meDesenhar();msg.className='mc-msg';msg.textContent='';
    sb.rpc('equipar_emblemas',{p_lista:nova}).then(function(r){
      if(r.error||!r.data||!r.data.ok){meEq=antes;msg.className='mc-msg erro';msg.textContent=r.error&&/equipar_emblemas|function|schema/i.test(r.error.message||'')?'Equipar emblemas ainda está sendo preparado. Tente mais tarde.':((r.data&&r.data.erro)||'Não deu pra salvar agora. Tente de novo.');return}
      msg.textContent=txt;
    },function(){meEq=antes;msg.className='mc-msg erro';msg.textContent='Não deu pra salvar agora. Tente de novo.'}).then(function(){meSalvando=false;meDesenhar()});
  }
  function meAlternar(id){
    if(meSalvando)return;var e=meAchar(id);if(!e)return;var n=meEq.indexOf(id);
    if(n>=0)return meSalvar(meEq.filter(function(x){return x!==id}),'Pronto: "'+e.nome+'" saiu do seu perfil público.');
    if(meEq.length>=5){var m=$('me-msg');m.className='mc-msg erro';m.textContent='Você já equipou 5 emblemas. Clique num deles lá em cima pra desequipar antes.';return}
    meSalvar(meEq.concat(id),'Pronto: "'+e.nome+'" já aparece no seu perfil público.');
  }
  $('mc-emb-cx').addEventListener('click',function(e){
    if(e.target.closest('#me-acao'))return meAlternar(meSel);
    if(e.target.closest('#me-ant')){mePag=Math.max(0,mePag-1);return meDesenhar()}
    if(e.target.closest('#me-prox')){mePag++;return meDesenhar()}
    var q=e.target.closest('[data-me]');if(!q)return;var id=q.dataset.me;
    // computador: o clique já equipa/desequipa (a descrição aparece ao passar o mouse); celular: o toque mostra o emblema embaixo, com o botão Equipar/Desequipar
    meSel=id;$('me-msg').textContent='';if(!embToque)return meAlternar(id);meDesenhar();
  });

  // dica (nome + descrição) ao passar o mouse nos emblemas: Minha conta e perfil público
  var embDicaEl=null,embToque=false;
  function embDicaMostrar(alvo){
    if(!embDicaEl){embDicaEl=document.createElement('div');embDicaEl.className='emb-dica';embDicaEl.setAttribute('role','tooltip');document.body.appendChild(embDicaEl)}
    var p=alvo.dataset.embDica.split('\n').map(ppEsc);embDicaEl.innerHTML='<b>'+p[0]+'</b><span>'+(p[1]||'')+'</span>'+(p[2]?'<small>'+p[2]+'</small>':'');
    // dentro de uma janela aberta (perfil público) a dica precisa ficar dentro dela pra aparecer por cima
    var dlg=alvo.closest('dialog');(dlg||document.body).appendChild(embDicaEl);
    embDicaEl.hidden=false;var r=alvo.getBoundingClientRect(),w=embDicaEl.offsetWidth,hh=embDicaEl.offsetHeight;
    var x=Math.min(Math.max(8,r.left+r.width/2-w/2),innerWidth-w-8),y=r.top-hh-10;if(y<8)y=r.bottom+10;
    embDicaEl.style.left=x+'px';embDicaEl.style.top=y+'px';
  }
  function embDicaEsconder(){if(embDicaEl)embDicaEl.hidden=true}
  document.addEventListener('pointerover',function(e){if(e.pointerType==='touch')return;var a=e.target.closest&&e.target.closest('[data-emb-dica]');if(a)embDicaMostrar(a);else embDicaEsconder()});
  document.addEventListener('pointerdown',function(e){embToque=e.pointerType==='touch';if(embToque){var a=e.target.closest&&e.target.closest('[data-emb-dica]');if(!a)embDicaEsconder()}});
  document.addEventListener('click',function(e){if(!embToque)return;var a=e.target.closest&&e.target.closest('[data-emb-dica]');if(a&&a.isConnected)embDicaMostrar(a)});
  document.addEventListener('focusin',function(e){var a=e.target.closest&&e.target.closest('[data-emb-dica]');if(a)embDicaMostrar(a)});
  document.addEventListener('focusout',embDicaEsconder);
  addEventListener('scroll',embDicaEsconder,{passive:true});

  // janela do comentário
  var cmJanela=$('mc-coment-janela');
  function ppContar(){$('mc-coment-n').textContent=$('mc-coment-txt').value.length+'/150'}
  $('mc-coment-txt').addEventListener('input',ppContar);
  $('mc-coment-abrir').addEventListener('click',function(){$('mc-coment-msg').textContent='';$('mc-coment-msg').className='mc-msg';ppContar();if(cmJanela.showModal)cmJanela.showModal();else cmJanela.setAttribute('open','');$('mc-coment-txt').focus()});
  function cmFechar(){if(cmJanela.close)cmJanela.close();else cmJanela.removeAttribute('open')}
  $('mc-coment-fechar').addEventListener('click',cmFechar);
  cmJanela.addEventListener('click',function(e){if(e.target===cmJanela)cmFechar()});
  $('mc-coment-salvar').addEventListener('click',function(){
    var bt=this,msg=$('mc-coment-msg'),t=$('mc-coment-txt').value;bt.disabled=true;msg.className='mc-msg';msg.textContent='';
    sb.rpc('salvar_comentario',{p_texto:t}).then(function(r){
      if(r.error||!r.data||!r.data.ok){msg.className='mc-msg erro';msg.textContent=r.error&&/salvar_comentario|function|schema/i.test(r.error.message||'')?'O comentário ainda está sendo preparado. Tente mais tarde.':((r.data&&r.data.erro)||'Não deu pra salvar agora. Tente de novo.');return}
      $('mc-coment-txt').value=r.data.comentario||'';ppContar();ppBotaoComent();msg.className='mc-msg ok';msg.textContent=r.data.comentario?'Pronto: o comentário já aparece no seu perfil público.':'Pronto: o comentário foi apagado.';
    },function(){msg.className='mc-msg erro';msg.textContent='Não deu pra salvar agora. Tente de novo.'}).then(function(){bt.disabled=false});
  });
  $('mc-ver-perfil').addEventListener('click',function(){if(ppMeuLogin)ppAbrir(ppMeuLogin)});
  $('mc-esconder').addEventListener('change',function(){
    var cx=this,v=cx.checked,msg=$('mc-pp-msg');cx.disabled=true;msg.textContent='';msg.className='mc-msg';
    sb.rpc('salvar_esconder_saldo',{p_esconder:v}).then(function(r){
      if(r.error||!r.data||!r.data.ok){cx.checked=!v;msg.className='mc-msg erro';msg.textContent=r.error&&/salvar_esconder_saldo|function|schema/i.test(r.error.message||'')?'Essa opção ainda está sendo preparada. Tente mais tarde.':((r.data&&r.data.erro)||'Não deu pra salvar agora. Tente de novo.');return}
      msg.textContent=v?'Pronto: ninguém mais vê o seu saldo no perfil público.':'Pronto: o seu saldo voltou a aparecer no perfil público.';
    },function(){cx.checked=!v;msg.className='mc-msg erro';msg.textContent='Não deu pra salvar agora. Tente de novo.'}).then(function(){cx.disabled=false});
  });
