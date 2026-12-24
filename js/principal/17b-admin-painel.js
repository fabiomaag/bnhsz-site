  /* ===== Painel ADMIN (15/12): abas Resgates (17-admin-resgates.js) | Enviar | Extrato =====
     Enviar: qualquer moeda, item do Inventário (baús, chaves, outfits, addons, Full, auras, boosts) ou emblema pra qualquer pessoa.
     Tudo passa por admin_enviar no banco (confere que é admin, valida o item e escreve no extrato). SQL supabase/admin-painel.sql.
     Extrato: admin_buscar_perfis devolve o id; o extrato e os baús abertos são lidos direto (políticas do admin). */
  // 24/12: "Chat da live" abre numa janela própria, sem abas nem favoritos, no tamanho e lugar da última vez (guardado por chat/chat.js).
  // Se o navegador bloquear, o link abre normal, numa aba.
  $('ad-chat').addEventListener('click',function(ev){
    if(ev.ctrlKey||ev.metaKey||ev.shiftKey)return;
    var j;try{j=JSON.parse(localStorage.getItem('bnh-chat')||'{}').jan.principal}catch(e){}
    j=j||{w:1000,h:700};
    var w=window.open('/chat/','bnh-chat','popup,width='+j.w+',height='+j.h+(j.x!=null?',left='+j.x+',top='+j.y:''));
    if(w){ev.preventDefault();w.focus()}
  });
  var ad={aba:'resgates',cat:'moedas',sel:null,quem:{enviar:null,extrato:null},emblemas:null,embDele:null,confirma:false,ocupado:false,
    of:{outfit:'citizen',tipo:'full',sexo:'ambos'},ext:{aba:'tudo',pag:0,total:0}};
  var AD_MOEDAS=[['points','Points','rc pc'],['rubini_coins','Rubini Coins','rc'],['gold_coins','Cash','rc gc']];
  function adEsc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function adNum(v){return parseInt(String(v||'').replace(/\D/g,''),10)||0}

  // ---- abas do painel ----
  function adAba(a){
    ad.aba=a;
    [].forEach.call(document.querySelectorAll('[data-ad-aba]'),function(b){var on=b.dataset.adAba===a;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});
    ['resgates','enviar','extrato'].forEach(function(x){$('ad-p-'+x).hidden=x!==a});
    if(a==='enviar'){adDesenharEscolha();adResumo();adCarregarEmblemas(adUltimos)}
  }
  [].forEach.call(document.querySelectorAll('[data-ad-aba]'),function(b){b.addEventListener('click',function(){adAba(b.dataset.adAba)})});

  // ---- procurar pessoa (mesma caixa nas abas Enviar e Extrato) ----
  function adQuemHtml(p){
    var foto=p.foto?'<img src="'+adEsc(p.foto)+'" alt="">':'<span class="ad-foto-vazia" aria-hidden="true">'+adEsc(String(p.nome||p.login||'?').charAt(0).toUpperCase())+'</span>';
    return '<span class="ad-foto">'+foto+'</span><span class="ad-quem-txt"><b>'+adEsc(p.nome||p.login)+'</b><small>twitch.tv/'+adEsc(p.login||'?')+'</small></span>'+
      '<span class="ad-saldos">'+AD_MOEDAS.map(function(m){return '<span><span class="'+m[2]+'" aria-hidden="true"></span>'+fmt(Number(p[m[0]])||0)+'<span class="sr"> '+m[1]+'</span></span>'}).join('')+'</span>';
  }
  function adQuemDesenhar(box){
    var modo=box.dataset.adBusca,p=ad.quem[modo];
    if(p){
      box.innerHTML='<div class="ad-quem-sel">'+adQuemHtml(p)+'<button type="button" class="mc-link ad-trocar">Trocar</button></div>';
      box.querySelector('.ad-trocar').onclick=function(){ad.quem[modo]=null;adQuemDesenhar(box);if(modo==='enviar'){ad.embDele=null;adDesenharEscolha();adResumo()}else $('ad-ext-cx').hidden=true;var i=box.querySelector('input');if(i)i.focus()};
      return;
    }
    box.innerHTML='<input type="search" class="ad-busca" placeholder="Digite o nome ou a Twitch da pessoa" autocomplete="off" aria-label="Procurar pessoa"><ul class="ad-res"></ul>';
    var inp=box.querySelector('input'),ul=box.querySelector('ul'),n=0,tm=null;
    inp.addEventListener('input',function(){
      var t=inp.value.trim(),k=++n;clearTimeout(tm);
      if(t.length<2){ul.innerHTML='';return}
      tm=setTimeout(function(){
        sb.rpc('admin_buscar_perfis',{p_texto:t}).then(function(r){
          if(k!==n)return;
          if(r.error){ul.innerHTML='<li class="vazio">'+(/admin_buscar_perfis|function|schema/i.test(r.error.message||'')?'Falta rodar o SQL do painel admin no Supabase.':'Não deu pra procurar agora.')+'</li>';return}
          var l=r.data||[];
          if(!l.length){ul.innerHTML='<li class="vazio">Ninguém com esse nome.</li>';return}
          ul.innerHTML='';
          l.forEach(function(p){var li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className='ad-res-bt';b.innerHTML=adQuemHtml(p);
            b.onclick=function(){ad.quem[modo]=p;adQuemDesenhar(box);if(modo==='enviar'){ad.embDele=null;adCarregarEmbDele();adResumo()}else adExtAbrir()};
            li.appendChild(b);ul.appendChild(li)});
        },function(){if(k===n)ul.innerHTML='<li class="vazio">Não deu pra procurar agora.</li>'});
      },250);
    });
  }
  // atualiza o saldo mostrado depois de um envio
  function adRecarregarQuem(modo){
    var p=ad.quem[modo];if(!p||!p.login)return;
    sb.rpc('admin_buscar_perfis',{p_texto:p.login}).then(function(r){var x=(r.data||[]).filter(function(o){return o.id===p.id})[0];if(x&&ad.quem[modo]&&ad.quem[modo].id===x.id){ad.quem[modo]=x;[].forEach.call(document.querySelectorAll('[data-ad-busca="'+modo+'"]'),adQuemDesenhar)}});
  }

  // ---- ENVIAR: o que mandar ----
  function adBausLista(){
    var ids=IV_ESPECIAIS.filter(function(id){return id!=='twitch'&&id!=='haha'}).concat(ivLoja().map(function(b){return b.id})),l=[];
    ids.forEach(function(id){if(id!=='diario')l.push('bau-'+id)});ids.forEach(function(id){l.push('chave-'+id)});
    return l;
  }
  function adItemNome(item){try{return mkNome(item)}catch(e){return item}}
  function adQuadro(valor,nome,ico,extra){
    return '<button type="button" class="iv-q ad-q'+(ad.sel&&ad.sel.valor===valor?' ativo':'')+(extra||'')+'" data-ad-sel="'+adEsc(valor)+'" title="'+adEsc(nome)+'" aria-label="'+adEsc(nome)+'">'+ico+'<em class="ad-q-nome">'+adEsc(nome)+'</em></button>';
  }
  function adEscolher(tipo,valor,nome){ad.sel={tipo:tipo,valor:valor,nome:nome};ad.confirma=false;adResumo()}
  function adDesenharEscolha(){
    var box=$('ad-escolha'),c=ad.cat,h='';
    [].forEach.call(document.querySelectorAll('[data-ad-cat]'),function(b){var on=b.dataset.adCat===c;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});
    if(c==='moedas'){
      h='<div class="ad-moedas">'+AD_MOEDAS.map(function(m){return '<button type="button" class="ad-moeda'+(ad.sel&&ad.sel.valor===m[0]?' ativo':'')+'" data-ad-sel="'+m[0]+'"><span class="'+m[2]+' rc-36" aria-hidden="true"></span>'+m[1]+'</button>'}).join('')+'</div>';
      box.innerHTML=h;
      [].forEach.call(box.querySelectorAll('[data-ad-sel]'),function(b){b.onclick=function(){var m=AD_MOEDAS.filter(function(x){return x[0]===b.dataset.adSel})[0];adEscolher('moeda',m[0],m[1]);adDesenharEscolha()}});
      return;
    }
    if(c==='outfits'){adDesenharOutfits(box);return}
    if(c==='emblemas'){adDesenharEmblemas(box);return}
    var itens=c==='baus'?adBausLista():c==='auras'?AURAS.map(function(a){return 'aura-'+a.id}):Object.keys(BOOST_ITENS);
    h='<div class="iv-quadros ad-quadros">'+itens.map(function(it){return adQuadro(it,adItemNome(it),'<span class="iv-ico">'+itemIcoHtml(it)+'</span>')}).join('')+'</div>';
    box.innerHTML=h;
    [].forEach.call(box.querySelectorAll('[data-ad-sel]'),function(b){b.onclick=function(){adEscolher('item',b.dataset.adSel,adItemNome(b.dataset.adSel));adDesenharEscolha()}});
  }
  // outfits: escolhe o outfit e o que vai (Outfit, Addon 1, Addon 2 ou Full); addon pode ser só de um sexo
  function adOfItem(){var o=ad.of;if(o.tipo==='ferumbras')return 'pacote-ferumbras-hat';if(o.tipo==='full')return 'full-'+o.outfit;if(o.tipo==='outfit')return 'outfit-'+o.outfit;return 'addon-'+(o.tipo==='addon1'?1:2)+'-'+o.outfit+(o.sexo==='ambos'?'':'-'+o.sexo)}
  function adDesenharOutfits(box){
    var o=ad.of,opts=OUTFITS.map(function(x){return '<option value="'+x.id+'"'+(x.id===o.outfit?' selected':'')+'>'+adEsc(x.nome)+'</option>'}).join('');
    var tipos=[['full','Full (outfit + 2 addons)'],['outfit','Só o outfit'],['addon1','Addon 1'],['addon2','Addon 2'],['ferumbras','Ferumbras Hat']];
    box.innerHTML='<div class="ad-of"><canvas width="128" height="128" id="ad-of-cv" aria-hidden="true"></canvas><div class="ad-of-campos">'+
      '<label class="ad-campo"><span>Outfit</span><select id="ad-of-outfit"'+(o.tipo==='ferumbras'?' disabled':'')+'>'+opts+'</select></label>'+
      '<div class="ad-campo"><span>O que vai</span><div class="ad-chips">'+tipos.map(function(t){return '<button type="button" data-ad-of="'+t[0]+'" class="'+(o.tipo===t[0]?'on':'')+'">'+t[1]+'</button>'}).join('')+'</div></div>'+
      (/^addon/.test(o.tipo)?'<div class="ad-campo"><span>Sexo do addon</span><div class="ad-chips">'+[['ambos','Male e female'],['male','Só male'],['female','Só female']].map(function(t){return '<button type="button" data-ad-sx="'+t[0]+'" class="'+(o.sexo===t[0]?'on':'')+'">'+t[1]+'</button>'}).join('')+'</div></div>':'')+
      '</div></div>';
    var it=adOfItem(),x=ivParse(it);
    if(x)ofDesenhar($('ad-of-cv'),ivDesenhoOutfit(x));
    adEscolher('item',it,adItemNome(it));
    $('ad-of-outfit').onchange=function(){o.outfit=this.value;adDesenharOutfits(box)};
    [].forEach.call(box.querySelectorAll('[data-ad-of]'),function(b){b.onclick=function(){o.tipo=b.dataset.adOf;adDesenharOutfits(box)}});
    [].forEach.call(box.querySelectorAll('[data-ad-sx]'),function(b){b.onclick=function(){o.sexo=b.dataset.adSx;adDesenharOutfits(box)}});
  }
  // emblemas: todos os que existem (tabela emblemas); os que a pessoa já tem ficam marcados
  function adCarregarEmbDele(){
    var p=ad.quem.enviar;if(!p||!p.login)return;
    sb.rpc('emblemas_do_perfil',{p_login:p.login}).then(function(r){if(ad.quem.enviar!==p)return;ad.embDele={};(r.data||[]).forEach(function(e){ad.embDele[e.id]=1});if(ad.cat==='emblemas')adDesenharEscolha()},function(){});
  }
  function adCarregarEmblemas(fn){
    if(ad.emblemas){fn&&fn();return}
    sb.from('emblemas').select('id,nome,numero,descricao,ordem').order('ordem').order('id').then(function(r){
      if(!r.error&&!ad.emblemas)ad.emblemas=r.data||[];fn&&fn(!r.error);
    },function(){fn&&fn(false)});
  }
  function adDesenharEmblemas(box){
    if(!ad.emblemas){
      box.innerHTML='<p class="ad-end">Carregando os emblemas…</p>';
      adCarregarEmblemas(function(ok){if(ad.cat!=='emblemas')return;if(ad.emblemas)adDesenharEmblemas(box);else box.innerHTML='<p class="ad-end">Não deu pra carregar os emblemas.</p>'});
      return;
    }
    var dele=ad.embDele||{};
    box.innerHTML='<div class="iv-quadros ad-quadros ad-emb">'+ad.emblemas.map(function(e){var n=e.nome+' '+e.numero;return adQuadro(e.id,n,embImg(e.id),dele[e.id]?' ad-ja':'').replace('</button>',(dele[e.id]?'<em class="iv-uso iv-tem">Já tem</em>':'')+'</button>')}).join('')+'</div>';
    [].forEach.call(box.querySelectorAll('[data-ad-sel]'),function(b){if(dele[b.dataset.adSel]){b.disabled=true;b.title+=' (já tem)';return}b.onclick=function(){var e=ad.emblemas.filter(function(x){return x.id===b.dataset.adSel})[0];adEscolher('emblema',e.id,e.nome+' '+e.numero);adDesenharEscolha()}});
  }
  [].forEach.call(document.querySelectorAll('[data-ad-cat]'),function(b){b.addEventListener('click',function(){
    if(ad.cat===b.dataset.adCat)return;ad.cat=b.dataset.adCat;ad.sel=null;ad.confirma=false;adDesenharEscolha();adResumo();
  })});

  // ---- resumo + Enviar (2 cliques: Enviar, depois Confirmar) ----
  function adQtd(){return ad.sel&&ad.sel.tipo==='emblema'?1:adNum($('ad-qtd').value)}
  function adMax(){return ad.sel&&ad.sel.tipo==='moeda'?1000000000:1000}
  function adResumo(){
    var p=ad.quem.enviar,s=ad.sel,q=adQtd(),r=$('ad-resumo-envio'),bt=$('ad-enviar');
    $('ad-qtd-cx').hidden=!!(s&&s.tipo==='emblema')||ad.cat==='emblemas';
    var falta=!p?'Escolha a pessoa.':!s?'Escolha o que enviar.':q<1?'Coloque a quantidade.':q>adMax()?'Quantidade máxima: '+fmt(adMax())+'.':'';
    if(falta){r.textContent=falta;r.classList.remove('pronto');bt.disabled=true;ad.confirma=false;$('ad-cancelar').hidden=true;bt.textContent='Enviar';return}
    var oque=s.tipo==='emblema'?'o emblema <b>'+adEsc(s.nome)+'</b>':s.tipo==='moeda'?'<b>'+fmt(q)+' '+adEsc(s.nome)+'</b>':'<b>'+fmt(q)+'x '+adEsc(s.nome)+'</b>';
    r.innerHTML=(ad.confirma?'Tem certeza? Vai enviar ':'Vai enviar ')+oque+' para <b>'+adEsc(p.nome||p.login)+'</b>.';
    r.classList.add('pronto');bt.disabled=ad.ocupado;bt.textContent=ad.confirma?'Confirmar envio':'Enviar';$('ad-cancelar').hidden=!ad.confirma;
  }
  $('ad-qtd').addEventListener('input',function(){var v=adNum(this.value);this.value=v?fmt(v):'';ad.confirma=false;adResumo()});
  $('ad-cancelar').addEventListener('click',function(){ad.confirma=false;adResumo()});
  function adMsg(t,ok){var m=$('ad-msg');m.textContent=t;m.className='ad-msg '+(ok?'ok':'erro');m.hidden=false;clearTimeout(adMsg.t);adMsg.t=setTimeout(function(){m.hidden=true},6000)}
  $('ad-enviar').addEventListener('click',function(){
    if(!ad.confirma){ad.confirma=true;adResumo();return}
    var p=ad.quem.enviar,s=ad.sel,q=adQtd(),bt=this;if(!p||!s||ad.ocupado)return;
    ad.ocupado=true;bt.disabled=true;bt.textContent='Enviando…';
    sb.rpc('admin_enviar',{p_perfil:p.id,p_tipo:s.tipo,p_valor:s.valor,p_qtd:q,p_nota:$('ad-nota').value.trim()||null}).then(function(r){
      ad.ocupado=false;ad.confirma=false;
      if(r.error){var m=r.error.message||'';adMsg(/admin_enviar|function|schema/i.test(m)?'Falta rodar o SQL do painel admin no Supabase.':/já tem/.test(m)?'Essa pessoa já tem esse emblema.':/inválid|Só o admin|não encontrada/i.test(m)?m+'.':'Não deu pra enviar. Tente de novo.',false);adResumo();return}
      adMsg('Enviado! '+(s.tipo==='emblema'?'O emblema '+s.nome:s.tipo==='moeda'?fmt(q)+' '+s.nome:fmt(q)+'x '+s.nome)+' já está na conta de '+(p.nome||p.login)+'.',true);
      $('ad-nota').value='';if(s.tipo==='emblema'){ad.embDele=ad.embDele||{};ad.embDele[s.valor]=1;ad.sel=null;adDesenharEscolha()}
      adResumo();adUltimos();adRecarregarQuem('enviar');
      if(ad.quem.extrato&&ad.quem.extrato.id===p.id)adExtCarregar(0);
    },function(){ad.ocupado=false;ad.confirma=false;adMsg('Não deu pra enviar. Tente de novo.',false);adResumo()});
  });
  function adEnvioTxt(e){
    var q=Number(e.quantidade)||0;
    if(e.tipo==='moeda'){var m=AD_MOEDAS.filter(function(x){return x[0]===e.valor})[0];return '<span class="'+(m?m[2]:'rc')+'" aria-hidden="true"></span> '+fmt(q)+' '+adEsc(m?m[1]:e.valor)}
    if(e.tipo==='emblema')return embImg(e.valor,'ad-env-emb')+' Emblema '+adEsc(e.valor);
    return fmt(q)+'x '+adEsc(adItemNome(e.valor));
  }
  function adUltimos(){
    sb.rpc('admin_ultimos_envios',{p_limite:15}).then(function(r){
      var ul=$('ad-envios');
      if(r.error){ul.innerHTML='<li class="vazio">'+(/function|schema/i.test(r.error.message||'')?'Falta rodar o SQL do painel admin no Supabase.':'Não deu pra carregar.')+'</li>';return}
      var l=r.data||[];
      if(ad.emblemas)l.forEach(function(e){if(e.tipo==='emblema'){var x=ad.emblemas.filter(function(m){return m.id===e.valor})[0];if(x)e.embNome=x.nome+' '+x.numero}});
      ul.innerHTML=l.length?l.map(function(e){return '<li><div><span class="ad-pers">'+(e.tipo==='emblema'&&e.embNome?embImg(e.valor,'ad-env-emb')+' Emblema '+adEsc(e.embNome):adEnvioTxt(e))+'</span><span class="ad-info">para '+adEsc(e.nome||e.login)+' · '+dataHora(e.criado_em)+(e.nota?' · “'+adEsc(e.nota)+'”':'')+'</span></div></li>'}).join(''):'<li class="vazio">Nada enviado ainda.</li>';
    },function(){});
  }

  // ---- EXTRATO de qualquer pessoa ----
  var AD_EXT_POR=15;
  function adExtAbrir(){$('ad-ext-cx').hidden=false;adExtCarregar(0)}
  function adExtCarregar(pag){
    var p=ad.quem.extrato;if(!p)return;pag=Math.max(0,pag||0);
    var de=pag*AD_EXT_POR,ate=de+AD_EXT_POR-1,aba=ad.ext.aba,ul=$('ad-extrato');
    if(!ul.children.length||pag!==ad.ext.pag)ul.innerHTML='<li class="vazio">Carregando…</li>';
    function chegou(r,desenhar){
      if(ad.quem.extrato!==p||aba!==ad.ext.aba)return;
      if(r.error){ul.innerHTML='<li class="vazio">Não deu pra carregar o extrato.</li>';$('ad-ext-pags').hidden=true;return}
      ad.ext.pag=pag;ad.ext.total=r.count||0;
      if(!r.data.length){ul.innerHTML='<li class="vazio">Nada por aqui.</li>';$('ad-ext-pags').hidden=true;return}
      desenhar(r.data,ul);
      var tot=Math.max(1,Math.ceil(ad.ext.total/AD_EXT_POR));
      $('ad-ext-pags').hidden=tot<2;$('ad-ext-pag').textContent='Página '+(pag+1)+' de '+fmt(tot);
      $('ad-ext-ant').disabled=pag<=0;$('ad-ext-prox').disabled=pag>=tot-1;
    }
    if(aba==='baus'){
      sb.from('bau_aberturas').select('id,bau_id,tipo,quantidade,outfit,addon,repetido,aberto_em',{count:'exact'}).eq('perfil_id',p.id).order('aberto_em',{ascending:false}).order('id',{ascending:false}).range(de,ate).then(function(r){chegou(r,extratoBaus)});
      return;
    }
    if(aba==='games'){extJogos(p.id,pag,AD_EXT_POR,function(r){chegou(r,extrato)});return}
    var q=sb.from('extrato').select('id,moeda,quantidade,cash,exp,motivo,criado_em',{count:'exact'}).eq('perfil_id',p.id);
    q=extFiltro(q,aba);
    q.order('criado_em',{ascending:false}).order('id',{ascending:false}).range(de,ate).then(function(r){chegou(r,extrato)});
  }
  [].forEach.call(document.querySelectorAll('[data-ad-ext]'),function(b){b.addEventListener('click',function(){
    if(ad.ext.aba===b.dataset.adExt)return;ad.ext.aba=b.dataset.adExt;
    [].forEach.call(document.querySelectorAll('[data-ad-ext]'),function(o){var on=o===b;o.classList.toggle('on',on);o.setAttribute('aria-pressed',on?'true':'false')});
    $('ad-extrato').innerHTML='';adExtCarregar(0);
  })});
  $('ad-ext-ant').addEventListener('click',function(){adExtCarregar(ad.ext.pag-1)});
  $('ad-ext-prox').addEventListener('click',function(){adExtCarregar(ad.ext.pag+1)});

  [].forEach.call(document.querySelectorAll('[data-ad-busca]'),adQuemDesenhar);
