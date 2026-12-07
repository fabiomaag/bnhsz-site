
  /* ===== Inventário (Minha conta): baús, chaves e outfits que a pessoa tem; abre baú e usa outfit por aqui =====
     Tudo vem da tabela inventario (meuInventario, página Baús). Outfits e addons são ITENS (07/12, supabase/inventario-outfits.sql):
     outfit-<id>, addon-<1|2>-<id>[-male|-female]. "Aplicar na conta" (aplicar_item) gasta 1 e libera no Set outfit (perfil_outfits).
     Repetido (já aplicado) fica guardado. Vender/trocar: ainda não existe (botões "Em breve"). */
  var ivJanela=$('inv-janela'),ivAba='baus',ivSel={baus:null,chaves:null,outfits:null},ivOcupado=false;
  var IV_ESPECIAIS=['diario','twitch','lendario','mitico','haha'];
  var IV_NOMES={'bau-diario':'Baú Diário','bau-twitch':'Baú da Twitch','bau-lendario':'Baú Lendário','bau-mitico':'Baú Mítico','bau-haha':'Baú Haha','chave-diario':'Chave do Baú Diário','chave-twitch':'Chave da Twitch','chave-lendario':'Chave do Baú Lendário','chave-mitico':'Chave do Baú Mítico','chave-haha':'Chave do Baú Haha'};
  function ivLoja(){return bausLoja||BAUS_PADRAO}
  function ivBauLoja(id){return ivLoja().filter(function(b){return b.id===id})[0]}
  function ivNome(item){if(IV_NOMES[item])return IV_NOMES[item];var m=/^(bau|chave)-(.+)$/.exec(item),b=m&&ivBauLoja(m[2]);if(b)return m[1]==='bau'?b.nome:nomeChave(b);return m?(m[1]==='bau'?'Baú ':'Chave ')+m[2]:item}
  function ivNomeBau(id){return ivNome('bau-'+id)}
  // ordem: baús especiais, depois os da loja, depois qualquer outro que apareça no banco
  function ivIds(){var ids=IV_ESPECIAIS.concat(ivLoja().map(function(b){return b.id}));Object.keys(meuInventario).forEach(function(k){var m=/^(bau|chave)-(.+)$/.exec(k);if(m&&ids.indexOf(m[2])<0)ids.push(m[2])});return ids}
  function ivItens(tipo){
    var l=[];ivIds().forEach(function(id){
      if(tipo==='baus'&&id==='diario')return; // o Baú Diário não é item: só a chave dele (aba Chaves) fica no Inventário
      var it=(tipo==='baus'?'bau-':'chave-')+id,q=meuInventario[it]||0;if(q>0)l.push({item:it,id:id,q:q});
    });return l;
  }
  function ivParse(item){var m=/^outfit-(.+)$/.exec(item||'');if(m)return {tipo:'outfit',outfit:m[1]};m=/^addon-([12])-(.+?)(?:-(male|female))?$/.exec(item||'');return m?{tipo:'addon',addon:+m[1],outfit:m[2],sexo:m[3]||null}:null}
  function ivOutfits(){return Object.keys(meuInventario).filter(function(k){return meuInventario[k]>0&&ivParse(k)}).sort().map(function(k){return Object.assign({item:k,q:meuInventario[k]},ivParse(k))})}
  // já está aplicado na conta? (aí o item fica só guardado)
  function ivJaTem(x){var g=ofGanhos[x.outfit];if(!g)return false;if(x.tipo==='outfit')return !!g.tem;return x.sexo?!!(ofAddonsDe(x.outfit,x.sexo)&x.addon):!!(ofAddonsDe(x.outfit,'male')&ofAddonsDe(x.outfit,'female')&x.addon)}
  function ivNomeOutfit(x){return x.tipo==='outfit'?ofAchar(x.outfit).nome:addonTxt(x)}
  function ivDesenhoOutfit(x){var s=x.sexo||ofMeu.sexo;return {outfit:x.outfit,sexo:s,cores:ofMeu.cores,addons:x.tipo==='addon'?x.addon:0,centrar:true}}
  // dá pra abrir o baú agora? devolve {ok, falta}
  function ivPodeAbrir(id){
    if(id==='lendario'||id==='mitico'||id==='haha')return {ok:false,breve:true,falta:'Esse baú ainda não abre. Em breve!'};
    var qc=meuInventario['chave-'+id]||0;
    if(id==='diario')return qc?{ok:true,n:qc}:{ok:false,falta:'Sem chave: a Chave do Baú Diário vem 1 por dia nas recompensas diárias.'};
    var qb=meuInventario['bau-'+id]||0;
    if(qb&&qc)return {ok:true,n:Math.min(qb,qc)};
    return {ok:false,loja:!!ivBauLoja(id),falta:qb?'Falta a '+ivNome('chave-'+id)+' pra abrir.':'Falta o '+ivNomeBau(id)+' pra usar a chave.'};
  }
  // sexo pra usar: o atual, a não ser que os addons ganhos sejam só do outro sexo
  function ivSexo(o){var s=ofMeu.sexo,outro=s==='male'?'female':'male';return (!ofAddonsDe(o,s)&&ofAddonsDe(o,outro))?outro:s}
  function ivBotao(txt,cls,fn,desat){var b=document.createElement('button');b.type='button';b.className='btn '+cls;b.innerHTML=txt;if(desat){b.disabled=true;b.setAttribute('aria-disabled','true')}else if(fn)b.onclick=fn;return b}
  function ivDesenhar(){
    if(!ivJanela||!ivJanela.open)return;
    var nb=ivItens('baus'),nc=ivItens('chaves'),no=ivOutfits();
    $('iv-n-baus').textContent=nb.length;$('iv-n-chaves').textContent=nc.length;$('iv-n-outfits').textContent=no.length;
    [].forEach.call(ivJanela.querySelectorAll('[data-iv-aba]'),function(x){var on=x.dataset.ivAba===ivAba;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
    var lista=ivAba==='baus'?nb:ivAba==='chaves'?nc:no,box=$('iv-lista');
    if(!lista.length){
      box.innerHTML='<p class="iv-vazio">'+(ivAba==='baus'?'Você ainda não tem baús. Eles vêm nas recompensas diárias e na Loja.':ivAba==='chaves'?'Você ainda não tem chaves. Elas vêm nas recompensas diárias e na Loja.':'Nenhum outfit ou addon guardado. Eles saem nos baús (Baú Diário, Baú da Twitch e baús da Loja) e vêm pra cá.')+'</p>';
      ivDetalhe(null);return;
    }
    if(!lista.some(function(x){return x.item===ivSel[ivAba]}))ivSel[ivAba]=lista[0].item;
    var h='<div class="of-itens iv-itens">';
    lista.forEach(function(x){
      h+='<button type="button" class="of-item iv-item'+(x.item===ivSel[ivAba]?' ativo':'')+'" data-iv="'+x.item+'" title="'+(ivAba==='outfits'?ivNomeOutfit(x):ivNome(x.item))+'">'+
        (ivAba==='outfits'?'<canvas width="128" height="128"></canvas><span>'+ivNomeOutfit(x)+'</span><em class="iv-qtd">x'+fmt(x.q)+'</em>'+(ivJaTem(x)?'<em class="iv-uso iv-tem">Já tem</em>':''):'<span class="iv-ico">'+itemIcoHtml(x.item)+'</span><span>'+ivNome(x.item)+'</span><em class="iv-qtd">x'+fmt(x.q)+'</em>')+'</button>';
    });
    box.innerHTML=h+'</div>';
    if(ivAba==='outfits')[].forEach.call(box.querySelectorAll('.iv-item'),function(b){ofDesenhar(b.querySelector('canvas'),ivDesenhoOutfit(ivParse(b.dataset.iv)))});
    ivDetalhe(lista.filter(function(x){return x.item===ivSel[ivAba]})[0]);
  }
  function ivDetalhe(x){
    var palco=$('iv-palco'),acoes=$('iv-acoes');acoes.textContent='';$('iv-dica').textContent='';
    if(!x){palco.innerHTML='<span class="iv-palco-vazio" aria-hidden="true">?</span>';$('iv-nome').textContent=ivAba==='baus'?'Sem baús':ivAba==='chaves'?'Sem chaves':'Sem outfits';$('iv-info').textContent='';
      if(ivAba!=='outfits')acoes.appendChild(ivBotao('Ver baús','btn-roxo',function(){ivFechar();location.hash='#baus'}));return}
    if(ivAba==='outfits'){
      var ja=ivJaTem(x);
      palco.innerHTML='<canvas id="iv-tela" width="128" height="128" aria-label="Como fica"></canvas>';
      ofDesenhar($('iv-tela'),ivDesenhoOutfit(x));
      $('iv-nome').textContent=ivNomeOutfit(x);
      $('iv-info').innerHTML=(x.tipo==='outfit'?'Outfit (male e female)':'Addon'+(x.sexo?' (só '+(x.sexo==='female'?'Female':'Male')+')':'')+(ofAchar(x.outfit).g==='livre'?'':': libera o outfit junto'))+'<br>Você tem <b>'+fmt(x.q)+'</b>'+'<br><small>'+(ja?'Você já tem isso na conta: fica guardado aqui':'Ainda não está na sua conta')+'</small>';
      if(ja)acoes.appendChild(ivBotao('Já está na sua conta','btn-verde iv-em-uso',null,true));
      else acoes.appendChild(ivBotao('Aplicar na conta','btn-roxo',function(){ivAplicar(x,this)}));
      var fut=document.createElement('div');fut.className='iv-futuro';
      fut.appendChild(ivBotao('Vender <span class="iv-breve">Em breve</span>','btn-linha',null,true));fut.appendChild(ivBotao('Trocar <span class="iv-breve">Em breve</span>','btn-linha',null,true));acoes.appendChild(fut);
      $('iv-dica').textContent=ja?'Vender e trocar com outras pessoas: em breve.':'Ao aplicar, o item sai do Inventário e fica liberado pra sempre no Set outfit.';
      return;
    }
    palco.innerHTML='<span class="iv-ico iv-ico-g">'+itemIcoHtml(x.item)+'</span>';
    $('iv-nome').textContent=ivNome(x.item);
    var p=ivPodeAbrir(x.id),chave=ivAba==='chaves';
    $('iv-info').innerHTML=x.id==='diario'&&!chave?'Abre com a Chave do Baú Diário. Você tem <b>'+fmt(x.q)+'</b> '+(x.q===1?'chave':'chaves')+'.':'Você tem <b>'+fmt(x.q)+'</b>'+(chave?' '+(x.q===1?'chave':'chaves')+'<br><small>Abre o '+ivNomeBau(x.id)+'</small>':' '+(x.q===1?'baú':'baús'));
    if(p.ok)acoes.appendChild(ivBotao(p.n>1?'Abrir baú ('+fmt(p.n)+')':'Abrir baú','btn-roxo',function(){ivAbrir(x.id)}));
    else{acoes.appendChild(ivBotao(p.breve?'Abrir baú <span class="iv-breve">Em breve</span>':'Abrir baú','btn-roxo',null,true));$('iv-dica').textContent=p.falta;
      if(p.loja)acoes.appendChild(ivBotao('Comprar na Loja','btn-linha',function(){ivFechar();location.hash='#loja';var t=document.querySelector('.lj-abas [data-aba="baus"]');if(t)t.click()}))}
    acoes.appendChild(ivBotao('Ver prêmios','btn-linha',function(){verPremios(x.id)},p.breve));
  }
  function ivAbrir(id){
    if(id==='diario')return abrirBau(BAU_DIARIO);
    if(id==='twitch')return abrirBau(BAU_TWITCH);
    var b=ivBauLoja(id);if(b)abrirBau(b);
  }
  function ivAplicar(x,bt){
    if(ivOcupado)return;ivOcupado=true;bt.disabled=true;$('iv-erro').textContent='';$('iv-ok').hidden=true;
    sb.rpc('aplicar_item',{p_item:x.item}).then(function(r){
      if(r.error){var m=r.error.message||'';$('iv-erro').textContent=/aplicar_item|function|schema/i.test(m)?'Aplicar outfits ainda está sendo preparado. Tente mais tarde.':'Não deu pra aplicar agora. Tente de novo.';return}
      var d=r.data||{};if(!d.ok){$('iv-erro').textContent=d.erro||'Não deu pra aplicar agora. Tente de novo.';return}
      meuInventario[x.item]=Number(d.item_tem)||0;
      var g=ofGanhos[x.outfit]=ofGanhos[x.outfit]||{outfit:x.outfit,tem:false,addons:0};g.tem=true;if(x.tipo==='addon')g.addons|=x.sexo==='male'?x.addon<<2:x.sexo==='female'?x.addon<<4:x.addon;
      ofMostrarMeu();ivDesenhar();carregarMeusOutfits();
      $('iv-ok-txt').textContent='Pronto! '+ivNomeOutfit(x)+' já está liberado no Set outfit.';$('iv-ok').hidden=false;$('iv-usar').hidden=false;
      $('iv-usar').onclick=function(){$('iv-ok').hidden=true;ivUsar(x.outfit,this)};
    }).catch(function(){$('iv-erro').textContent='Não deu pra aplicar agora. Tente de novo.'}).finally(function(){ivOcupado=false;bt.disabled=false});
  }
  function ivUsar(o,bt){
    if(ivOcupado)return;ivOcupado=true;bt.disabled=true;$('iv-erro').textContent='';
    var s=ivSexo(o),a=ofAddonsDe(o,s),cores=ofMeu.cores.slice();
    sb.rpc('salvar_outfit',{p_outfit:o,p_sexo:s,p_cores:cores,p_addons:a}).then(function(r){
      if(r.error)throw r.error;if(!r.data||!r.data.ok){$('iv-erro').textContent=(r.data&&r.data.erro)||'Não deu pra usar agora. Tente de novo.';return}
      ofMeu={outfit:o,sexo:s,cores:cores,addons:a};ofMostrarMeu();ivDesenhar();$('iv-ok-txt').textContent='Agora você está usando o '+ofAchar(o).nome+'.';$('iv-ok').hidden=false;$('iv-usar').hidden=true;
    }).catch(function(){$('iv-erro').textContent='Não deu pra usar agora. Tente de novo.'}).finally(function(){ivOcupado=false;bt.disabled=false});
  }
  function abrirInventario(aba){
    if(!usuario)return login();
    if(aba)ivAba=aba;$('iv-erro').textContent='';$('iv-ok').hidden=true;
    if(!ivJanela.open){if(ivJanela.showModal)ivJanela.showModal();else ivJanela.setAttribute('open','')}
    ivDesenhar();carregarInventario();carregarMeusOutfits();
  }
  function ivFechar(){if(ivJanela.close)ivJanela.close();else ivJanela.removeAttribute('open')}
  $('inv-abrir').addEventListener('click',function(){abrirInventario()});
  $('iv-fechar').addEventListener('click',ivFechar);
  ivJanela.addEventListener('click',function(e){
    if(e.target===ivJanela)return ivFechar();
    var t=e.target.closest('[data-iv-aba]');if(t){ivAba=t.dataset.ivAba;$('iv-erro').textContent='';$('iv-ok').hidden=true;ivDesenhar();return}
    var it=e.target.closest('[data-iv]');if(it){ivSel[ivAba]=it.dataset.iv;$('iv-erro').textContent='';$('iv-ok').hidden=true;ivDesenhar()}
  });
  // depois de abrir um baú, "Ver no inventário" mostra os outfits
  $('ab-outfit').addEventListener('click',function(){ivAba='outfits';var ja=ivJanela.open;setTimeout(function(){if(ja)ivDesenhar();else abrirInventario('outfits')},ja?0:150)});
  // links "Inventário" em outros lugares (ex.: aviso do presente diário) abrem a janela na aba certa
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-abrir-inv]');if(!a)return;var aba=a.getAttribute('data-abrir-inv');setTimeout(function(){abrirInventario(aba)},150)});
