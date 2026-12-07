  /* ===== Página Baús: quantos baús e chaves a pessoa tem ===== */
  var meuInventario={};
  function desenharInventario(){
    document.querySelectorAll('[data-inv]').forEach(function(el){var q=meuInventario[el.getAttribute('data-inv')]||0,chave=/^chave/.test(el.getAttribute('data-inv'));
      el.classList.toggle('zero',!q);el.lastChild.innerHTML=usuario?(q?'Você tem <b>'+fmt(q)+'</b> '+(chave?(q===1?'chave':'chaves'):(q===1?'baú':'baús')):(chave?'Você não tem chave':'Você não tem baú')):'<b>?</b> '+(chave?'chaves':'baús')});
    var f=$('bs-fora');if(f)f.hidden=!!usuario;desenharDiario();desenharTwitch();desenharBausLoja();ivDesenhar()}
  // Baú Diário: abre só com a chave (1 por dia nas recompensas diárias)
  function desenharDiario(){var bt=$('bs-diario-abrir');if(!bt)return;var q=meuInventario['chave-diario']||0;
    if(!usuario){bt.disabled=false;bt.textContent='Entrar pra abrir'}else if(q){bt.disabled=false;bt.textContent=q>1?'Abrir baú ('+fmt(q)+')':'Abrir baú'}else{bt.disabled=true;bt.textContent='Sem chave: volte amanhã'}}
  function carregarInventario(){if(!usuario){meuInventario={};desenharInventario();return}
    sb.from('inventario').select('item,quantidade').eq('perfil_id',usuario.id).then(function(r){if(r.error){desenharInventario();return}meuInventario={};(r.data||[]).forEach(function(x){meuInventario[x.item]=Number(x.quantidade)||0});desenharInventario()})}
  window.bnhInventario=carregarInventario;

