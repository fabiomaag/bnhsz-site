  // ===== Loja > Leveling: boosts de EXP e Cash (10 horas de live assistida) =====
  // Preço e porcentagem de verdade ficam no banco (tabela loja_boosts). Esta lista só aparece se o banco não responder.
  var BOOSTS_PADRAO=[{id:'exp-50',nome:'Boost Experiência 50%',tipo:'exp',pct:50,moeda:'gold_coins',preco:1000000,horas:10},{id:'exp-100',nome:'Boost Experiência 100%',tipo:'exp',pct:100,moeda:'gold_coins',preco:2000000,horas:10},{id:'cash-50',nome:'Boost Cash 50%',tipo:'cash',pct:50,moeda:'rubini_coins',preco:5,horas:10},{id:'cash-100',nome:'Boost Cash 100%',tipo:'cash',pct:100,moeda:'rubini_coins',preco:10,horas:10}];
  var boosts=null,meusBoosts={},boostEscolhido=null,bjJanela=$('boost-janela');
  function corBoost(b){return b.pct>=100?'dourada':'azul'}
  function icoBoost(b){return 'var(--boost-'+b.tipo+'-'+corBoost(b)+')'}
  function horasMin(m){var h=Math.floor(m/60),r=m%60;return h?h+'h'+(r?String(r).padStart(2,'0'):''):r+' min'}
  function saldoDe(moeda){return moeda==='gold_coins'?saldoGold:saldoRubini}
  function nomeMoeda(moeda){return moeda==='gold_coins'?'Cash':'Rubini Coins'}
  function carregarBoosts(){
    sb.from('loja_boosts').select('id,nome,tipo,pct,moeda,preco,horas,ordem').eq('ativo',true).order('ordem').then(function(r){
      boosts=(r.data&&r.data.length)?r.data:BOOSTS_PADRAO;desenharBoosts();
    },function(){boosts=BOOSTS_PADRAO;desenharBoosts()});
  }
  function carregarMeusBoosts(){
    if(!usuario){meusBoosts={};desenharBoosts();return}
    sb.rpc('minhas_boosts').then(function(r){
      meusBoosts={};(r.data||[]).forEach(function(x){meusBoosts[x.boost_id]=x.minutos_restantes});desenharBoosts();ivDesenhar();
    });
  }
  function desenharBoostsLeveling(){
    var box=$('lv-boosts-lista');if(!box||!boosts)return;var lista=boosts.filter(function(b){return meusBoosts[b.id]>0});
    if(!lista.length){box.innerHTML='<p>Nenhuma boost ligada. <a class="mc-link" href="#loja" data-loja-aba="leveling">Ver boosts na Loja</a></p>';return}
    box.textContent='';var te=0,tc=0;
    lista.forEach(function(b){if(b.tipo==='exp')te+=b.pct;else tc+=b.pct;var d=document.createElement('span');d.className='lv-bst';d.innerHTML='<i style="background-image:'+icoBoost(b)+'"></i><span><b>+'+b.pct+'% '+(b.tipo==='exp'?'EXP':'Cash')+(/^drop-/.test(b.id)?' (drop do chat)':'')+'</b> · faltam '+horasMin(meusBoosts[b.id])+' de live assistida</span>';box.appendChild(d)});
    var t=document.createElement('p');t.className='lv-bst-total';t.style.cssText='flex-basis:100%;font-size:13px;color:var(--texto-suave)';t.textContent='Somando tudo: '+(te?'+'+te+'% de EXP':'')+(te&&tc?' e ':'')+(tc?'+'+tc+'% de Cash':'')+' em cada 10 minutos de live.';box.appendChild(t);
  }
  function desenharBoosts(){
    desenharBoostsLeveling();
    var grade=$('lj-boosts');if(!grade||!boosts)return;grade.textContent='';
    boosts.forEach(function(b){
      if(/^drop-/.test(b.id))return; // boost que vem dos drops do chat: não é vendida
      var cor=corBoost(b),ativa=meusBoosts[b.id]>0,c=document.createElement('article');
      c.className='lj-card lj-boost '+cor+(ativa?' ligada':'');
      c.innerHTML='<span class="bst-ico bst-'+b.tipo+' '+cor+'" aria-hidden="true"></span><div class="lj-qtd"><b>+'+b.pct+'%</b><span>'+(b.tipo==='exp'?'Experiência':'Cash')+'</span></div><p class="bst-dura">'+b.horas+' horas de live assistida</p><div class="lj-preco"><span class="'+(b.moeda==='gold_coins'?'rc gc':'rc')+'" aria-hidden="true"></span>'+fmt(b.preco)+' <small>'+nomeMoeda(b.moeda)+'</small></div><span class="bst-ativa">'+(ativa?'Ativa · faltam '+horasMin(meusBoosts[b.id]):'')+'</span>';
      c.setAttribute('aria-label',b.nome);
      var bt=document.createElement('button');bt.type='button';bt.className='btn btn-roxo';var saldo=saldoDe(b.moeda);
      if(!usuario){bt.textContent='Entrar pra comprar';bt.onclick=login;c.appendChild(bt)}
      else if(saldo>=b.preco){bt.textContent=ativa?'Somar mais 10h':'Comprar';bt.onclick=function(){abrirBoost(b)};c.appendChild(bt)}
      else{
        var f=document.createElement('div');f.className='lj-falta';
        f.innerHTML='<div class="lj-barra"><i style="width:'+Math.max(2,Math.floor(saldo/b.preco*100))+'%"></i></div><p>Faltam <b>'+fmt(b.preco-saldo)+'</b> '+nomeMoeda(b.moeda)+'</p>';
        bt.textContent='Saldo insuficiente';bt.disabled=true;bt.setAttribute('aria-disabled','true');f.appendChild(bt);c.appendChild(f);
      }
      grade.appendChild(c);
    });
  }
  function abrirBoost(b){
    boostEscolhido=b;$('bj-passo1').hidden=false;$('bj-feito').hidden=true;$('bj-erro').textContent='';
    $('bj-ico').style.backgroundImage=icoBoost(b);$('bj-nome').textContent=b.nome;$('bj-preco').textContent=fmt(b.preco)+' '+nomeMoeda(b.moeda);
    $('bj-moeda').className=b.moeda==='gold_coins'?'rc gc':'rc';$('bj-sobra').textContent=fmt(saldoDe(b.moeda)-b.preco)+' '+nomeMoeda(b.moeda);
    $('bj-ok').disabled=false;$('bj-ok').textContent='Confirmar compra';
    if(bjJanela.showModal)bjJanela.showModal();else bjJanela.setAttribute('open','');
  }
  function fecharBoost(){if(bjJanela.close)bjJanela.close();else bjJanela.removeAttribute('open')}
  $('bj-cancelar').addEventListener('click',fecharBoost);$('bj-fechar').addEventListener('click',fecharBoost);$('bj-leveling').addEventListener('click',fecharBoost);
  bjJanela.addEventListener('click',function(e){if(e.target===bjJanela)fecharBoost()});
  $('bj-ok').addEventListener('click',function(){
    var b=boostEscolhido,bt=$('bj-ok');if(!b)return;
    bt.disabled=true;bt.textContent='Comprando…';$('bj-erro').textContent='';
    sb.rpc('comprar_boost',{p_boost:b.id}).then(function(r){
      if(r.error){
        var m=r.error.message||'';
        $('bj-erro').textContent=/insuficiente/.test(m)?'Você não tem '+nomeMoeda(b.moeda)+' suficiente pra essa boost.':/não está à venda/.test(m)?'Essa boost saiu da loja. Atualize a página.':/Entre com/.test(m)?'Sua sessão acabou. Entre com a Twitch de novo.':'Não deu pra comprar agora. Tente de novo em alguns minutos.';
        bt.disabled=false;bt.textContent='Confirmar compra';return;
      }
      var d=r.data||{};mostrarGold(d.gold_coins);saldoRubini=Number(d.rubini_coins)||0;$('mc-rubini').textContent=fmt(saldoRubini);$('br-rubini').textContent=fmt(saldoRubini);
      meusBoosts[b.id]=Number(d.minutos_restantes)||0;
      $('bj-feito-txt').textContent=b.nome+' ligada! Faltam '+horasMin(meusBoosts[b.id])+' de live assistida nela. O tempo só corre enquanto você assiste.';
      $('bj-passo1').hidden=true;$('bj-feito').hidden=false;desenharLoja();carregarExtrato(0);
    });
  });
  // links "Ver boosts na Loja" abrem a Loja já na aba Leveling
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-loja-aba]');if(!a)return;var b=document.querySelector('.lj-abas [data-aba="'+a.getAttribute('data-loja-aba')+'"]');if(b)setTimeout(function(){b.click()},0)});
  carregarBoosts();setInterval(function(){if(usuario)carregarMeusBoosts()},5*60000);
