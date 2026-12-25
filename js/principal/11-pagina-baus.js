  /* ===== Página Baús: quantos baús e chaves a pessoa tem ===== */
  var meuInventario={};
  function desenharInventario(){
    document.querySelectorAll('[data-inv]').forEach(function(el){var q=meuInventario[el.getAttribute('data-inv')]||0,chave=/^chave/.test(el.getAttribute('data-inv'));
      el.classList.toggle('zero',!q);el.lastChild.innerHTML=usuario?(q?'Você tem <b>'+fmt(q)+'</b> '+(chave?(q===1?'chave':'chaves'):(q===1?'baú':'baús')):(chave?'Você não tem chave':'Você não tem baú')):'<b>?</b> '+(chave?'chaves':'baús')});
    var f=$('bs-fora');if(f)f.hidden=!!usuario;desenharBausHoras();desenharBausLoja();desenharBausRaridade();ivDesenhar()}
  function carregarInventario(){carregarBausHoras();if(!usuario){meuInventario={};desenharInventario();return}
    sb.from('inventario').select('item,quantidade').eq('perfil_id',usuario.id).then(function(r){if(r.error){desenharInventario();return}meuInventario={};(r.data||[]).forEach(function(x){meuInventario[x.item]=Number(x.quantidade)||0});desenharInventario()})}
  window.bnhInventario=carregarInventario;

  /* ===== Baú Diário, Semanal e Mensal (07/12, supabase/baus-por-horas.sql) =====
     Abrem sem chave com horas de live assistidas no dia / semana (seg a dom) / mês, em Brasília.
     As horas vêm do mesmo contador do Assista e ganhe; quem confere tudo e sorteia é o banco (abrir_bau_horas). */
  var BAUS_HORAS_PADRAO=[{id:'diario',nome:'Baú Diário',horas:3},{id:'semanal',nome:'Baú Semanal',horas:30},{id:'mensal',nome:'Baú Mensal',horas:100},
    {id:'kick-diario',nome:'Baú Diário Kick',horas:3},{id:'kick-semanal',nome:'Baú Semanal Kick',horas:30},{id:'kick-mensal',nome:'Baú Mensal Kick',horas:100}];
  var bausHoras=null,bausHorasEm=0,bausHorasPronto=true;
  function horasTxt(min){min=Math.max(0,Math.floor(min||0));var h=Math.floor(min/60),m=min%60;return h?h+'h'+(m?String(m).padStart(2,'0'):''):m?m+' min':'0h'}
  function viraTxt(seg){seg=Math.max(0,seg);var d=Math.floor(seg/86400),h=Math.floor(seg%86400/3600),m=Math.floor(seg%3600/60);return d?d+(d===1?' dia':' dias')+(h?' e '+h+'h':''):h?h+'h'+(m?String(m).padStart(2,'0'):''):Math.max(1,m)+' min'}
  function desenharBausHoras(){
    var lista=bausHoras||BAUS_HORAS_PADRAO,passou=Math.floor((Date.now()-bausHorasEm)/1000);
    lista.forEach(function(b){
      var card=document.querySelector('[data-bau-horas="'+b.id+'"]');if(!card)return;
      var q=function(n){return card.querySelector('[data-hr="'+n+'"]')},precisa=b.horas*60,tem=usuario&&bausHoras?Number(b.minutos)||0:0;
      var estado=!usuario||!bausHoras?'fora':b.estado||'bloqueado',pct=Math.min(100,Math.floor(tem/precisa*100)),vira=viraTxt((Number(b.segundos_para_virar)||0)-passou);
      card.classList.toggle('disponivel',estado==='disponivel');card.classList.toggle('aberto',estado==='aberto');
      q('req').textContent=b.horas+'h';q('precisa').textContent=b.horas+'h';q('tem').textContent=horasTxt(tem);
      q('barra').style.width=(estado==='aberto'?100:pct)+'%';q('barra').parentNode.setAttribute('aria-valuenow',estado==='aberto'?100:pct);
      q('estado').textContent=estado==='disponivel'?'Disponível':estado==='aberto'?'Já aberto':'Bloqueado';
      var bt=q('botao'),msg=q('msg');
      if(estado==='fora'){msg.textContent=usuario?'Carregando o seu progresso…':'Entre com a Twitch pra ver o seu progresso.';bt.textContent=usuario?'Resgatar':'Entrar pra resgatar';bt.disabled=!!usuario}
      else if(estado==='disponivel'){msg.textContent='Pronto! Você completou as '+b.horas+' horas.';bt.textContent='Resgatar e abrir';bt.disabled=false}
      else if(estado==='aberto'){msg.textContent='Você já abriu. Libera de novo em '+vira+'.';bt.textContent='Já aberto';bt.disabled=true}
      else{msg.textContent='Faltam '+horasTxt(precisa-tem)+' de live. Zera em '+vira+'.';bt.textContent='Resgatar';bt.disabled=true}
    });
  }
  function carregarBausHoras(){
    if(!usuario){bausHoras=null;desenharBausHoras();return}
    if(!bausHorasPronto)return;bausHorasPronto=false;
    sb.rpc('meus_baus_horas').then(function(r){bausHorasPronto=true;var d=r.data;if(r.error||!d||!d.ok){bausHoras=null;desenharBausHoras();return}bausHoras=d.baus||[];bausHorasEm=Date.now();desenharBausHoras()},function(){bausHorasPronto=true});
  }
  function bauHorasObj(id){var b=(bausHoras||BAUS_HORAS_PADRAO).filter(function(x){return x.id===id})[0]||(BAUS_HORAS_PADRAO.filter(function(x){return x.id===id})[0])||{id:id};var base=id.replace(/^kick-/,'');return {id:id,base:base,nome:b.nome||(base==='diario'?'Baú Diário':base==='semanal'?'Baú Semanal':'Baú Mensal'),porHoras:true,diario:base==='diario'}}
  document.querySelectorAll('[data-bau-horas] [data-hr="botao"]').forEach(function(bt){
    bt.addEventListener('click',function(){if(!usuario)return login();abrirBau(bauHorasObj(bt.closest('[data-bau-horas]').getAttribute('data-bau-horas')))});
  });
  // o progresso se atualiza sozinho: a live conta de 5 em 5 min, então pergunta de novo a cada 5 min (só com a aba aberta;
  // 15/12: era de minuto em minuto, pesava no banco grátis). O desenho continua de minuto em minuto.
  // 15/12: as horas dos baús só andam com a live no ar: com a live on, de 5 em 5 min na página Baús e de 10 em 10 fora
  // dela; com a live off, de 30 em 30 min (só pra virar o dia/semana)
  function bausHorasVelho(){var min=window.bnhLiveOn===false?30:/^#baus(-|$)/.test(location.hash)?5:10;return Date.now()-(bausHorasEm||0)>=min*60000-5000}
  setInterval(function(){if(usuario&&!document.hidden&&bausHorasVelho())carregarBausHoras();else desenharBausHoras()},60000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&usuario&&bausHorasVelho())carregarBausHoras()});
  window.addEventListener('hashchange',function(){if(/^#baus(-|$)/.test(location.hash)&&usuario&&bausHorasVelho())carregarBausHoras()});
