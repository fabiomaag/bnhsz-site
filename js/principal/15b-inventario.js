
  /* ===== Inventário (Minha conta): baús, chaves e outfits que a pessoa tem; abre baú e usa outfit por aqui =====
     Baús e chaves vêm da tabela inventario (meuInventario, página Baús); outfits vêm do perfil_outfits (ofGanhos, Set outfit).
     Vender/trocar outfit: ainda não existe (botões "Em breve"); quando existir, entra em ivAcoesOutfit. */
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
      if(tipo==='baus'&&id==='diario'){var qd=meuInventario['chave-diario']||0;if(qd)l.push({item:'bau-diario',id:id,q:qd});return}
      var it=(tipo==='baus'?'bau-':'chave-')+id,q=meuInventario[it]||0;if(q>0)l.push({item:it,id:id,q:q});
    });return l;
  }
  function ivOutfits(){return Object.keys(ofGanhos).filter(function(k){var g=ofGanhos[k];return g&&(g.tem||g.addons)}).map(function(k){return {item:k,outfit:k,g:ofGanhos[k]}})}
  // dá pra abrir o baú agora? devolve {ok, falta}
  function ivPodeAbrir(id){
    if(id==='lendario'||id==='mitico'||id==='haha')return {ok:false,breve:true,falta:'Esse baú ainda não abre. Em breve!'};
    var qc=meuInventario['chave-'+id]||0;
    if(id==='diario')return qc?{ok:true,n:qc}:{ok:false,falta:'Sem chave: a Chave do Baú Diário vem 1 por dia nas recompensas diárias.'};
    var qb=meuInventario['bau-'+id]||0;
    if(qb&&qc)return {ok:true,n:Math.min(qb,qc)};
    return {ok:false,loja:!!ivBauLoja(id),falta:qb?'Falta a '+ivNome('chave-'+id)+' pra abrir.':'Falta o '+ivNomeBau(id)+' pra usar a chave.'};
  }
  function ivAddonsLista(a){
    var t=[];if(a&1)t.push('Addon 1');if(a&2)t.push('Addon 2');if(a&4)t.push('Addon 1 (só male)');if(a&8)t.push('Addon 2 (só male)');if(a&16)t.push('Addon 1 (só female)');if(a&32)t.push('Addon 2 (só female)');return t;
  }
  function ivDeOnde(o){var g=ofAchar(o).g;return g==='diario'?'Saiu no Baú Diário':g==='twitch'?'Saiu no Baú da Twitch':g==='sub'?'Outfit de sub: com ele aqui, fica liberado mesmo sem sub':g==='livre'?'Outfit liberado pra todo mundo':'Conquistado no site'}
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
      box.innerHTML='<p class="iv-vazio">'+(ivAba==='baus'?'Você ainda não tem baús. Eles vêm nas recompensas diárias e na Loja.':ivAba==='chaves'?'Você ainda não tem chaves. Elas vêm nas recompensas diárias e na Loja.':'Você ainda não ganhou outfits. Eles saem nos baús (Baú Diário, Baú da Twitch e baús da Loja).')+'</p>';
      ivDetalhe(null);return;
    }
    if(!lista.some(function(x){return x.item===ivSel[ivAba]}))ivSel[ivAba]=lista[0].item;
    var h='<div class="of-itens iv-itens">';
    lista.forEach(function(x){
      h+='<button type="button" class="of-item iv-item'+(x.item===ivSel[ivAba]?' ativo':'')+'" data-iv="'+x.item+'" title="'+(ivAba==='outfits'?ofAchar(x.outfit).nome:ivNome(x.item))+'">'+
        (ivAba==='outfits'?'<canvas width="128" height="128"></canvas><span>'+ofAchar(x.outfit).nome+'</span>'+(ofMeu.outfit===x.outfit?'<em class="iv-uso">Em uso</em>':''):'<span class="iv-ico">'+itemIcoHtml(x.item)+'</span><span>'+ivNome(x.item)+'</span><em class="iv-qtd">x'+fmt(x.q)+'</em>')+'</button>';
    });
    box.innerHTML=h+'</div>';
    if(ivAba==='outfits')[].forEach.call(box.querySelectorAll('.iv-item'),function(b){var o=b.dataset.iv,s=ivSexo(o);ofDesenhar(b.querySelector('canvas'),{outfit:o,sexo:s,cores:ofMeu.cores,addons:ofAddonsDe(o,s),centrar:true})});
    ivDetalhe(lista.filter(function(x){return x.item===ivSel[ivAba]})[0]);
  }
  function ivDetalhe(x){
    var palco=$('iv-palco'),acoes=$('iv-acoes');acoes.textContent='';$('iv-dica').textContent='';
    if(!x){palco.innerHTML='<span class="iv-palco-vazio" aria-hidden="true">?</span>';$('iv-nome').textContent=ivAba==='baus'?'Sem baús':ivAba==='chaves'?'Sem chaves':'Sem outfits';$('iv-info').textContent='';
      if(ivAba!=='outfits')acoes.appendChild(ivBotao('Ver baús','btn-roxo',function(){ivFechar();location.hash='#baus'}));return}
    if(ivAba==='outfits'){
      var o=x.outfit,s=ivSexo(o),a=ofAddonsDe(o,s),uso=ofMeu.outfit===o,ad=ivAddonsLista(x.g.addons||0);
      palco.innerHTML='<canvas id="iv-tela" width="128" height="128" aria-label="Como fica o outfit"></canvas>';
      ofDesenhar($('iv-tela'),{outfit:o,sexo:s,cores:ofMeu.cores,addons:a,centrar:true});
      $('iv-nome').textContent=ofAchar(o).nome;
      $('iv-info').innerHTML=(x.g.tem?'Outfit male e female':'Outfit')+(ad.length?'<br>'+ad.join(' · '):'')+'<br><small>'+ivDeOnde(o)+'</small>';
      if(uso){acoes.appendChild(ivBotao('Em uso','btn-verde iv-em-uso',null,true));acoes.appendChild(ivBotao('Mudar cores e addons','btn-roxo',function(){ivFechar();abrirOutfit()}))}
      else acoes.appendChild(ivBotao('Usar','btn-roxo',function(){ivUsar(o,this)}));
      var fut=document.createElement('div');fut.className='iv-futuro';
      fut.appendChild(ivBotao('Vender <span class="iv-breve">Em breve</span>','btn-linha',null,true));fut.appendChild(ivBotao('Trocar <span class="iv-breve">Em breve</span>','btn-linha',null,true));acoes.appendChild(fut);
      $('iv-dica').textContent='Vender e trocar outfits com outras pessoas: em breve.';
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
  function ivUsar(o,bt){
    if(ivOcupado)return;ivOcupado=true;bt.disabled=true;$('iv-erro').textContent='';
    var s=ivSexo(o),a=ofAddonsDe(o,s),cores=ofMeu.cores.slice();
    sb.rpc('salvar_outfit',{p_outfit:o,p_sexo:s,p_cores:cores,p_addons:a}).then(function(r){
      if(r.error)throw r.error;if(!r.data||!r.data.ok){$('iv-erro').textContent=(r.data&&r.data.erro)||'Não deu pra usar agora. Tente de novo.';return}
      ofMeu={outfit:o,sexo:s,cores:cores,addons:a};ofMostrarMeu();ivDesenhar();
    }).catch(function(){$('iv-erro').textContent='Não deu pra usar agora. Tente de novo.'}).finally(function(){ivOcupado=false;bt.disabled=false});
  }
  function abrirInventario(aba){
    if(!usuario)return login();
    if(aba)ivAba=aba;$('iv-erro').textContent='';
    if(!ivJanela.open){if(ivJanela.showModal)ivJanela.showModal();else ivJanela.setAttribute('open','')}
    ivDesenhar();carregarInventario();carregarMeusOutfits();
  }
  function ivFechar(){if(ivJanela.close)ivJanela.close();else ivJanela.removeAttribute('open')}
  $('inv-abrir').addEventListener('click',function(){abrirInventario()});
  $('iv-fechar').addEventListener('click',ivFechar);
  ivJanela.addEventListener('click',function(e){
    if(e.target===ivJanela)return ivFechar();
    var t=e.target.closest('[data-iv-aba]');if(t){ivAba=t.dataset.ivAba;$('iv-erro').textContent='';ivDesenhar();return}
    var it=e.target.closest('[data-iv]');if(it){ivSel[ivAba]=it.dataset.iv;$('iv-erro').textContent='';ivDesenhar()}
  });
  // depois de abrir um baú, "Ver no inventário" mostra os outfits
  $('ab-outfit').addEventListener('click',function(){ivAba='outfits';var ja=ivJanela.open;setTimeout(function(){if(ja)ivDesenhar();else abrirInventario('outfits')},ja?0:150)});
