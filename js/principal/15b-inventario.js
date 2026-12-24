
  /* ===== Inventário (Minha conta): baús, chaves e outfits que a pessoa tem; abre baú e usa outfit por aqui =====
     Tudo vem da tabela inventario (meuInventario, página Baús). Outfits e addons são ITENS (07/12, supabase/inventario-outfits.sql):
     outfit-<id>, addon-<1|2>-<id>[-male|-female]. "Aplicar na conta" (aplicar_item) gasta 1 e libera no Set outfit (perfil_outfits).
     Repetido (já aplicado) fica guardado. Vender/Trocar (12/12): abrem o Mercado (15d-mercado.js). */
  // 12/12: todos os itens juntos numa grade 5x5 (25 quadrados por página, vazios também aparecem), busca pelo nome
  // e botão Filtro com as partes (Todos, Baús, Chaves, Outfits, Boosts, Auras); setas "< 1 de 05 >" só com mais de 1 página.
  var ivJanela=$('inv-janela'),ivAba='todos',ivSel=null,ivBusca='',ivPag=0,ivOcupado=false,IV_POR_PAG=25,IV_CATS=['baus','chaves','outfits','boosts','auras'];
  var IV_ESPECIAIS=['diario','divulgador','comum','incomum','raro','epico','lendario','mitico','haha','twitch'];
  var IV_NOMES={'bau-divulgador':'Baú do Divulgador','chave-divulgador':'Chave do Divulgador','bau-diario':'Baú Diário','bau-twitch':'Baú da Twitch','bau-comum':'Baú Comum','bau-incomum':'Baú Incomum','bau-raro':'Baú Raro','bau-epico':'Baú Épico','chave-comum':'Chave do Baú Comum','chave-incomum':'Chave do Baú Incomum','chave-raro':'Chave do Baú Raro','chave-epico':'Chave do Baú Épico','bau-lendario':'Baú Lendário','bau-mitico':'Baú Mítico','bau-haha':'Baú Haha','chave-diario':'Chave do Baú Diário','chave-twitch':'Chave da Twitch','chave-lendario':'Chave do Baú Lendário','chave-mitico':'Chave do Baú Mítico','chave-haha':'Chave do Baú Haha'};
  function ivLoja(){return bausLoja||BAUS_PADRAO}
  function ivBauLoja(id){return ivLoja().filter(function(b){return b.id===id})[0]}
  function ivNome(item){if(IV_NOMES[item])return IV_NOMES[item];var m=/^(bau|chave)-(.+)$/.exec(item),b=m&&ivBauLoja(m[2]);if(b)return m[1]==='bau'?b.nome:nomeChave(b);return m?(m[1]==='bau'?'Baú ':'Chave ')+m[2]:item}
  function ivNomeBau(id){return ivNome('bau-'+id)}
  // ordem: baús especiais, depois os da loja, depois qualquer outro que apareça no banco
  function ivIds(){var ids=IV_ESPECIAIS.concat(ivLoja().map(function(b){return b.id}));Object.keys(meuInventario).forEach(function(k){var m=/^(bau|chave)-(.+)$/.exec(k);if(m&&ids.indexOf(m[2])<0)ids.push(m[2])});return ids}
  // Boost de EXP (vem dos drops do chat da Twitch, 07/12, supabase/drops-twitch.sql): ativar = +100% de EXP por 1 hora de live assistida
  // 08/12: também as boosts que saem nos Baús Diário/Semanal/Mensal (BOOST_ITENS, 12-baus-da-loja.js)
  var IV_BOOSTS=BOOST_ITENS;
  function ivBoostIco(item){return boostIcoHtml(item)}
  function ivItens(tipo){
    if(tipo==='auras')return AURAS.filter(function(a){return meuInventario['aura-'+a.id]>0}).map(function(a){return {item:'aura-'+a.id,aura:a.id,q:meuInventario['aura-'+a.id]}});
    if(tipo==='boosts')return Object.keys(IV_BOOSTS).filter(function(k){return meuInventario[k]>0}).map(function(k){return {item:k,q:meuInventario[k]}});
    var l=[];ivIds().forEach(function(id){
      if(id==='diario')return; // 07/12: o Baú Diário abre por horas de live, sem chave (página Baús); chave antiga não aparece mais
      var it=(tipo==='baus'?'bau-':'chave-')+id,q=meuInventario[it]||0;if(q>0)l.push({item:it,id:id,q:q});
    });return l;
  }
  function ivParse(item){var pc=pacoteDe(item);if(pc)return {tipo:'pacote',outfit:pc.outfit,sexo:pc.sexo,pc:pc};var m=/^outfit-(.+)$/.exec(item||'');if(m)return {tipo:'outfit',outfit:m[1]};m=/^addon-([12])-(.+?)(?:-(male|female))?$/.exec(item||'');return m?{tipo:'addon',addon:+m[1],outfit:m[2],sexo:m[3]||null}:null}
  function ivOutfits(){return Object.keys(meuInventario).filter(function(k){return meuInventario[k]>0&&ivParse(k)}).sort().map(function(k){return Object.assign({item:k,q:meuInventario[k]},ivParse(k))})}
  // já está aplicado na conta? (aí o item fica só guardado)
  function ivJaTem(x){if(x.tipo==='pacote')return x.pc.lista.every(function(o){var g=ofGanhos[o[0]];return !!(g&&g.tem)&&ofAddonsDe(o[0],o[1])===3});var g=ofGanhos[x.outfit];if(!g)return false;if(x.tipo==='outfit')return !!g.tem;return x.sexo?!!(ofAddonsDe(x.outfit,x.sexo)&x.addon):!!(ofAddonsDe(x.outfit,'male')&ofAddonsDe(x.outfit,'female')&x.addon)}
  function ivNomeOutfit(x){if(x.tipo==='pacote')return x.pc.nome;return x.tipo==='outfit'?ofAchar(x.outfit).nome:addonTxt(x)}
  function ivDesenhoOutfit(x){if(x.tipo==='pacote')return {outfit:x.outfit,sexo:x.sexo||ofMeu.sexo,cores:ofMeu.cores,addons:3,centrar:true};var s=x.sexo||ofMeu.sexo;return {outfit:x.outfit,sexo:s,cores:ofMeu.cores,addons:x.tipo==='addon'?x.addon:0,centrar:true}}
  // dá pra abrir o baú agora? devolve {ok, falta}
  function ivPodeAbrir(id){
    if(/^(haha|twitch)$/.test(id))return {ok:false,breve:true,falta:'Esse baú ainda não abre. Em breve!'};
    var qc=meuInventario['chave-'+id]||0;
    if(id==='diario')return qc?{ok:true,n:qc}:{ok:false,falta:'Sem chave: a Chave do Baú Diário vem 1 por dia nas recompensas diárias.'};
    var qb=meuInventario['bau-'+id]||0;
    if(qb&&qc)return {ok:true,n:Math.min(qb,qc)};
    return {ok:false,loja:!!ivBauLoja(id),falta:qb?'Falta a '+ivNome('chave-'+id)+' pra abrir.':'Falta o '+ivNomeBau(id)+' pra usar a chave.'};
  }
  // sexo pra usar: o atual, a não ser que os addons ganhos sejam só do outro sexo
  function ivSexo(o){var s=ofMeu.sexo,outro=s==='male'?'female':'male';return (!ofAddonsDe(o,s)&&ofAddonsDe(o,outro))?outro:s}
  function ivBotao(txt,cls,fn,desat){var b=document.createElement('button');b.type='button';b.className='btn '+cls;b.innerHTML=txt;if(desat){b.disabled=true;b.setAttribute('aria-disabled','true')}else if(fn)b.onclick=fn;return b}
  function ivSemAcento(t){return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()}
  function ivNomeDe(x){return x.cat==='auras'?auraDe(x.aura).nome:x.cat==='outfits'?ivNomeOutfit(x):x.cat==='boosts'?IV_BOOSTS[x.item].nome:ivNome(x.item)}
  function ivTodos(){var l=[];IV_CATS.forEach(function(c){(c==='outfits'?ivOutfits():ivItens(c)).forEach(function(x){x.cat=c;l.push(x)})});return l}
  function ivVazioTxt(c){return c==='baus'?'Você ainda não tem baús. Eles vêm nas recompensas diárias, na Loja e nos drops do chat da Twitch.':c==='chaves'?'Você ainda não tem chaves. Elas vêm nas recompensas diárias, na Loja e nos drops do chat da Twitch.':c==='auras'?'Nenhuma aura guardada. As auras saem nos baús e nos drops do chat da Twitch. As que você já aplicou ficam no Set outfit, aba Auras.':c==='boosts'?'Nenhuma boost guardada. Elas saem nos Baús Diário, Semanal e Mensal, nos Baús de Raridade e nos drops do chat da Twitch.':c==='outfits'?'Nenhum outfit ou addon guardado. Eles saem nos baús e nos drops do chat da Twitch, e vêm pra cá.':'Seu inventário está vazio. Baús, chaves, outfits, boosts e auras que você ganhar aparecem aqui.'}
  function ivDesenhar(){
    if(!ivJanela||!ivJanela.open)return;
    var todos=ivTodos(),cont={todos:todos.length};IV_CATS.forEach(function(c){cont[c]=0});todos.forEach(function(x){cont[x.cat]++});
    Object.keys(cont).forEach(function(c){$('iv-n-'+c).textContent=cont[c]});
    [].forEach.call(ivJanela.querySelectorAll('[data-iv-aba]'),function(x){var on=x.dataset.ivAba===ivAba;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
    var fb=$('iv-filtro-bt');fb.classList.toggle('on',ivAba!=='todos');fb.textContent=ivAba==='todos'?'Filtro':'Filtro: '+ivJanela.querySelector('[data-iv-aba="'+ivAba+'"]').firstChild.textContent.trim();
    var q=ivSemAcento(ivBusca.trim());
    var lista=todos.filter(function(x){return (ivAba==='todos'||x.cat===ivAba)&&(!q||ivSemAcento(ivNomeDe(x)).indexOf(q)>=0)});
    var npag=Math.max(1,Math.ceil(lista.length/IV_POR_PAG));if(ivPag>=npag)ivPag=npag-1;if(ivPag<0)ivPag=0;
    var sel=lista.filter(function(x){return x.item===ivSel})[0];
    if(!sel&&lista.length){sel=lista[ivPag*IV_POR_PAG]||lista[0];ivSel=sel.item}
    var pagina=lista.slice(ivPag*IV_POR_PAG,ivPag*IV_POR_PAG+IV_POR_PAG),h='<div class="iv-quadros">';
    pagina.forEach(function(x){
      var nome=ivNomeDe(x),ja=x.cat==='auras'?!!ofAuras[x.aura]:x.cat==='outfits'?ivJaTem(x):false;
      h+='<button type="button" class="iv-q'+(x.item===ivSel?' ativo':'')+'" data-iv="'+x.item+'" title="'+nome+'" aria-label="'+nome+', '+fmt(x.q)+'">'+
        (x.cat==='outfits'?'<canvas width="128" height="128"></canvas>':'<span class="iv-ico">'+(x.cat==='boosts'?ivBoostIco(x.item):itemIcoHtml(x.item))+'</span>')+
        '<em class="iv-qtd">x'+fmt(x.q)+'</em>'+(ja?'<em class="iv-uso iv-tem">Já tem</em>':'')+'</button>';
    });
    for(var i=pagina.length;i<IV_POR_PAG;i++)h+='<span class="iv-q iv-q-vazio" aria-hidden="true"></span>';
    var box=$('iv-lista');box.innerHTML=h+'</div>';
    [].forEach.call(box.querySelectorAll('.iv-q canvas'),function(c){ofDesenhar(c,ivDesenhoOutfit(ivParse(c.parentNode.dataset.iv)))});
    $('iv-pags').hidden=npag<2;$('iv-pag-txt').textContent=(ivPag+1)+' de '+(npag<10?'0':'')+npag;
    $('iv-pag-ant').disabled=ivPag===0;$('iv-pag-prox').disabled=ivPag>=npag-1;
    if(!lista.length&&q){ivDetalhe(null,'Nada encontrado com "'+ivBusca.trim()+'".');return}
    ivDetalhe(sel||null);
  }
  function ivDetalhe(x,msg){
    var palco=$('iv-palco'),acoes=$('iv-acoes');acoes.textContent='';$('iv-dica').textContent='';
    if(!x){palco.innerHTML='<span class="iv-palco-vazio" aria-hidden="true">?</span>';$('iv-nome').textContent=msg?'Nada encontrado':ivAba==='baus'?'Sem baús':ivAba==='chaves'?'Sem chaves':ivAba==='boosts'?'Sem boosts':ivAba==='auras'?'Sem auras':ivAba==='outfits'?'Sem outfits':'Inventário vazio';$('iv-info').textContent=msg||ivVazioTxt(ivAba);
      if(!msg&&ivAba!=='outfits'&&ivAba!=='boosts'&&ivAba!=='auras')acoes.appendChild(ivBotao('Ver baús','btn-roxo',function(){ivFechar();location.hash='#baus'}));return}
    if(x.cat==='auras'){
      var aj=!!ofAuras[x.aura],an=auraDe(x.aura).nome;
      palco.innerHTML='<span class="of-palco au-palco'+auraCls(x.aura)+'"><canvas id="iv-tela" width="128" height="128" aria-label="Como fica"></canvas></span>';
      ofDesenhar($('iv-tela'),{outfit:ofMeu.outfit,sexo:ofMeu.sexo,cores:ofMeu.cores,addons:ofMeu.addons&ofAddonsDe(ofMeu.outfit,ofMeu.sexo),centrar:true});
      $('iv-nome').textContent=an;
      $('iv-info').innerHTML='Moldura animada em volta da sua foto e do seu outfit (Minha conta, Rankings e Top 5)<br>Você tem <b>'+fmt(x.q)+'</b><br><small>'+(aj?'Você já tem essa aura na conta: fica guardada aqui':'Ainda não está na sua conta')+'</small>';
      if(aj){acoes.appendChild(ivBotao('Já está na sua conta','btn-verde iv-em-uso',null,true));if(ofMeu.aura!==x.aura)acoes.appendChild(ivBotao('Usar agora','btn-roxo',function(){ivUsarAura(x.aura,this)}))}
      else acoes.appendChild(ivBotao('Aplicar na conta','btn-roxo',function(){ivAplicarAura(x,this)}));
      ivNegocio(acoes,x.item);
      $('iv-dica').textContent=aj?'Pra trocar ou tirar a aura, use o Set outfit, aba Auras.':'Ao aplicar, o item sai do Inventário e a aura fica liberada pra sempre no Set outfit (aba Auras).';
      return;
    }
    if(x.cat==='outfits'){
      var ja=ivJaTem(x);
      palco.innerHTML='<canvas id="iv-tela" width="128" height="128" aria-label="Como fica"></canvas>';
      ofDesenhar($('iv-tela'),ivDesenhoOutfit(x));
      $('iv-nome').textContent=ivNomeOutfit(x);
      $('iv-info').innerHTML=(x.tipo==='pacote'?x.pc.desc:x.tipo==='outfit'?'Outfit (male e female)':'Addon'+(x.sexo?' (só '+(x.sexo==='female'?'Female':'Male')+')':'')+(ofAchar(x.outfit).g==='livre'?'':': libera o outfit junto'))+'<br>Você tem <b>'+fmt(x.q)+'</b>'+'<br><small>'+(ja?'Você já tem isso na conta: fica guardado aqui':'Ainda não está na sua conta')+'</small>';
      if(ja)acoes.appendChild(ivBotao('Já está na sua conta','btn-verde iv-em-uso',null,true));
      else acoes.appendChild(ivBotao('Aplicar na conta','btn-roxo',function(){ivAplicar(x,this)}));
      ivNegocio(acoes,x.item);
      $('iv-dica').textContent=ja?'Repetido? Venda ou troque com a galera no Mercado.':'Ao aplicar, o item sai do Inventário e fica liberado pra sempre no Set outfit.';
      return;
    }
    if(x.cat==='boosts'){
      var bi=IV_BOOSTS[x.item],resta=bstTem(bi.boost),ht=bi.horas+(bi.horas>1?' horas':' hora');
      palco.innerHTML='<span class="iv-ico iv-ico-g">'+ivBoostIco(x.item)+'</span>';
      $('iv-nome').textContent=bi.nome;
      $('iv-info').innerHTML='<b>+'+bi.pct+'% de '+(bi.tipo==='exp'?'EXP':'Cash')+'</b> por <b>'+ht+'</b> de live assistida<br>Você tem <b>'+fmt(x.q)+'</b>'+(resta>0?'<br><small>Ligado agora: faltam '+horasMin(resta)+' de live assistida</small>':'');
      acoes.appendChild(ivBotao(resta>0?'Ativar mais '+ht:'Ativar','btn-roxo',function(){ivAtivarBoost(x,this)}));
      ivNegocio(acoes,x.item);
      $('iv-dica').textContent='O tempo só conta enquanto você assiste a live. Se já tiver uma igual ligada, o tempo soma.';
      return;
    }
    palco.innerHTML='<span class="iv-ico iv-ico-g">'+itemIcoHtml(x.item)+'</span>';
    $('iv-nome').textContent=ivNome(x.item);
    var p=ivPodeAbrir(x.id),chave=x.cat==='chaves';
    $('iv-info').innerHTML=x.id==='diario'&&!chave?'Abre com a Chave do Baú Diário. Você tem <b>'+fmt(x.q)+'</b> '+(x.q===1?'chave':'chaves')+'.':'Você tem <b>'+fmt(x.q)+'</b>'+(chave?' '+(x.q===1?'chave':'chaves')+'<br><small>Abre o '+ivNomeBau(x.id)+'</small>':' '+(x.q===1?'baú':'baús'));
    if(p.ok)acoes.appendChild(ivBotao(p.n>1?'Abrir baú ('+fmt(p.n)+')':'Abrir baú','btn-roxo bt-bau',function(){ivAbrir(x.id)}));
    else{acoes.appendChild(ivBotao(p.breve?'Abrir baú <span class="iv-breve">Em breve</span>':'Abrir baú','btn-roxo bt-bau',null,true));$('iv-dica').textContent=p.falta;
      if(p.loja)acoes.appendChild(ivBotao('Comprar na Loja','btn-linha',function(){ivFechar();location.hash='#loja';var t=document.querySelector('.lj-abas [data-aba="baus"]');if(t)t.click()}))}
    acoes.appendChild(ivBotao('Ver prêmios','btn-linha',function(){verPremios(x.id)},p.breve));
    ivNegocio(acoes,x.item);
  }
  // 12/12: Vender e Trocar levam pro Mercado (15d-mercado.js) com o item já escolhido
  function ivNegocio(acoes,item){
    var f=document.createElement('div');f.className='iv-futuro';
    f.appendChild(ivBotao('Vender','btn-linha',function(){ivFechar();setTimeout(function(){mkVender(item)},120)}));
    f.appendChild(ivBotao('Trocar','btn-linha',function(){ivFechar();setTimeout(function(){mkPropor(null,item)},120)}));
    acoes.appendChild(f);
  }
  function ivAbrir(id){
    if(id==='diario')return abrirBau(BAU_DIARIO);if(bauRaridade(id))return abrirBau(bauRaridade(id));
    var b=ivBauLoja(id);if(b)abrirBau(b);
  }
  function ivAplicar(x,bt){
    if(ivOcupado)return;ivOcupado=true;bt.disabled=true;$('iv-erro').textContent='';$('iv-ok').hidden=true;
    sb.rpc('aplicar_item',{p_item:x.item}).then(function(r){
      if(r.error){var m=r.error.message||'';$('iv-erro').textContent=/aplicar_item|function|schema/i.test(m)?'Aplicar outfits ainda está sendo preparado. Tente mais tarde.':'Não deu pra aplicar agora. Tente de novo.';return}
      var d=r.data||{};if(!d.ok){$('iv-erro').textContent=d.erro||'Não deu pra aplicar agora. Tente de novo.';return}
      meuInventario[x.item]=Number(d.item_tem)||0;
      if(x.tipo==='pacote')x.pc.lista.forEach(function(o){var gg=ofGanhos[o[0]]=ofGanhos[o[0]]||{outfit:o[0],tem:false,addons:0};gg.tem=true;gg.addons|=x.pc.sexo?(o[1]==='male'?12:48):3});
      var g=ofGanhos[x.outfit]=ofGanhos[x.outfit]||{outfit:x.outfit,tem:false,addons:0};g.tem=true;if(x.tipo==='addon')g.addons|=x.sexo==='male'?x.addon<<2:x.sexo==='female'?x.addon<<4:x.addon;
      ofMostrarMeu();ivDesenhar();carregarMeusOutfits();
      $('iv-ok-txt').textContent='Pronto! '+ivNomeOutfit(x)+' já está liberado no Set outfit.';$('iv-ok').hidden=false;$('iv-usar').hidden=!ofAchar(x.outfit).m||ofAchar(x.outfit).id!==x.outfit;
      $('iv-usar').onclick=function(){$('iv-ok').hidden=true;ivUsar(x.outfit,this)};
    }).catch(function(){$('iv-erro').textContent='Não deu pra aplicar agora. Tente de novo.'}).finally(function(){ivOcupado=false;bt.disabled=false});
  }
  function ivAplicarAura(x,bt){
    if(ivOcupado)return;ivOcupado=true;bt.disabled=true;$('iv-erro').textContent='';$('iv-ok').hidden=true;
    sb.rpc('aplicar_item',{p_item:x.item}).then(function(r){
      if(r.error){$('iv-erro').textContent='Não deu pra aplicar agora. Tente de novo.';return}
      var d=r.data||{};if(!d.ok){$('iv-erro').textContent=/não pode ser aplicado|não existe/.test(d.erro||'')?'As auras ainda estão sendo preparadas. Tente mais tarde.':(d.erro||'Não deu pra aplicar agora. Tente de novo.');return}
      meuInventario[x.item]=Number(d.item_tem)||0;ofAuras[x.aura]=true;ivDesenhar();carregarMinhasAuras();
      $('iv-ok-txt').textContent='Pronto! A '+auraDe(x.aura).nome+' já está liberada no Set outfit (aba Auras).';$('iv-ok').hidden=false;$('iv-usar').hidden=false;
      $('iv-usar').onclick=function(){$('iv-ok').hidden=true;ivUsarAura(x.aura,this)};
    }).catch(function(){$('iv-erro').textContent='Não deu pra aplicar agora. Tente de novo.'}).finally(function(){ivOcupado=false;bt.disabled=false});
  }
  function ivUsarAura(a,bt){
    if(ivOcupado)return;ivOcupado=true;bt.disabled=true;$('iv-erro').textContent='';
    sb.rpc('salvar_aura',{p_aura:a}).then(function(r){
      if(r.error)throw r.error;if(!r.data||!r.data.ok){$('iv-erro').textContent=(r.data&&r.data.erro)||'Não deu pra usar agora. Tente de novo.';return}
      ofMeu.aura=a;ofMostrarMeu();ivDesenhar();rkRecarregar();$('iv-ok-txt').textContent='Agora você está usando a '+auraDe(a).nome+'.';$('iv-ok').hidden=false;$('iv-usar').hidden=true;
    }).catch(function(){$('iv-erro').textContent='Não deu pra usar agora. Tente de novo.'}).finally(function(){ivOcupado=false;bt.disabled=false});
  }
  function ivAtivarBoost(x,bt){
    if(ivOcupado)return;ivOcupado=true;bt.disabled=true;$('iv-erro').textContent='';$('iv-ok').hidden=true;
    sb.rpc('ativar_boost_item',{p_item:x.item}).then(function(r){
      if(r.error){var m=r.error.message||'';$('iv-erro').textContent=/ativar_boost_item|function|schema/i.test(m)?'Ativar boosts ainda está sendo preparado. Tente mais tarde.':'Não deu pra ativar agora. Tente de novo.';return}
      var d=r.data||{};if(!d.ok){$('iv-erro').textContent=d.erro||'Não deu pra ativar agora. Tente de novo.';return}
      meuInventario[x.item]=Number(d.item_tem)||0;meusBoosts[bstSlot(IV_BOOSTS[x.item].boost)]=Number(d.minutos_restantes)||60;
      desenharBoosts();ivDesenhar();carregarMeusBoosts();
      var bx=IV_BOOSTS[x.item];$('iv-ok-txt').textContent='Pronto! Boost de +'+bx.pct+'% de '+(bx.tipo==='exp'?'EXP':'Cash')+' ligado: faltam '+horasMin(Number(d.minutos_restantes)||60)+' de live assistida.';$('iv-ok').hidden=false;$('iv-usar').hidden=true;
    }).catch(function(){$('iv-erro').textContent='Não deu pra ativar agora. Tente de novo.'}).finally(function(){ivOcupado=false;bt.disabled=false});
  }
  function ivUsar(o,bt){
    if(ivOcupado)return;ivOcupado=true;bt.disabled=true;$('iv-erro').textContent='';
    var s=ivSexo(o),a=ofAddonsDe(o,s),cores=ofMeu.cores.slice();
    sb.rpc('salvar_outfit',{p_outfit:o,p_sexo:s,p_cores:cores,p_addons:a}).then(function(r){
      if(r.error)throw r.error;if(!r.data||!r.data.ok){$('iv-erro').textContent=(r.data&&r.data.erro)||'Não deu pra usar agora. Tente de novo.';return}
      ofMeu={outfit:o,sexo:s,cores:cores,addons:a,aura:ofMeu.aura};ofMostrarMeu();ivDesenhar();$('iv-ok-txt').textContent='Agora você está usando o '+ofAchar(o).nome+'.';$('iv-ok').hidden=false;$('iv-usar').hidden=true;
    }).catch(function(){$('iv-erro').textContent='Não deu pra usar agora. Tente de novo.'}).finally(function(){ivOcupado=false;bt.disabled=false});
  }
  function abrirInventario(aba){
    if(!usuario)return login();
    ivAba=aba||'todos';ivPag=0;ivSel=null;ivBusca='';$('iv-busca').value='';ivFiltros(false);$('iv-erro').textContent='';$('iv-ok').hidden=true;
    if(!ivJanela.open){if(ivJanela.showModal)ivJanela.showModal();else ivJanela.setAttribute('open','')}
    ivDesenhar();carregarInventario();carregarMeusOutfits();carregarMeusBoosts();
  }
  function ivFechar(){if(ivJanela.close)ivJanela.close();else ivJanela.removeAttribute('open')}
  $('inv-abrir').addEventListener('click',function(){abrirInventario()});
  $('iv-fechar').addEventListener('click',ivFechar);
  ivJanela.addEventListener('click',function(e){
    if(e.target===ivJanela)return ivFechar();
    if(!$('iv-filtros').hidden&&!e.target.closest('.iv-filtro-cx'))ivFiltros(false);
    var t=e.target.closest('[data-iv-aba]');if(t){ivFiltros(false);ivAba=t.dataset.ivAba;ivPag=0;ivSel=null;$('iv-erro').textContent='';$('iv-ok').hidden=true;ivDesenhar();return}
    var it=e.target.closest('[data-iv]');if(it){ivSel=it.dataset.iv;$('iv-erro').textContent='';$('iv-ok').hidden=true;ivDesenhar()}
  });
  function ivFiltros(abrir){var f=$('iv-filtros');f.hidden=!abrir;$('iv-filtro-bt').setAttribute('aria-expanded',abrir?'true':'false');if(abrir&&f.scrollIntoView)f.scrollIntoView({block:'nearest'})}
  $('iv-filtro-bt').addEventListener('click',function(){ivFiltros($('iv-filtros').hidden)});
  // 12/12: o Filtro abre uma janelinha embaixo do botão (igual à das Recompensas diárias); Esc fecha só ela
  ivJanela.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('iv-filtros').hidden){e.preventDefault();ivFiltros(false);$('iv-filtro-bt').focus()}});
  ivJanela.addEventListener('cancel',function(e){if(!$('iv-filtros').hidden){e.preventDefault();ivFiltros(false)}});
  $('iv-busca').addEventListener('input',function(){ivBusca=this.value;ivPag=0;ivSel=null;ivDesenhar()});
  // Enter na busca não pode fechar a janela (o form é method=dialog)
  $('iv-busca').addEventListener('keydown',function(e){if(e.key==='Enter')e.preventDefault()});
  $('iv-pag-ant').addEventListener('click',function(){if(ivPag>0){ivPag--;ivSel=null;ivDesenhar()}});
  $('iv-pag-prox').addEventListener('click',function(){ivPag++;ivSel=null;ivDesenhar()});
  // depois de abrir um baú, "Ver no inventário" mostra os outfits
  $('ab-outfit').addEventListener('click',function(){ivAba=abInvAba||'outfits';var ja=ivJanela.open,aba=ivAba;setTimeout(function(){if(ja){ivPag=0;ivSel=null;ivFiltros(false);ivDesenhar()}else abrirInventario(aba)},ja?0:150)});
  // links "Inventário" em outros lugares (ex.: aviso do presente diário) abrem a janela na aba certa
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-abrir-inv]');if(!a)return;var aba=a.getAttribute('data-abrir-inv');setTimeout(function(){abrirInventario(aba)},150)});
