  // ===== Loja > BOOSTS: boosts de EXP e de Cash (1 ou 3 horas de live assistida), pagas em Rubini Coins =====
  // Preço e porcentagem de verdade ficam no banco (tabela loja_boosts). Esta lista só aparece se o banco não responder.
  var BOOSTS_PADRAO=[['exp',50,1,10],['exp',50,3,25],['exp',100,1,20],['exp',100,3,50],['cash',50,1,6],['cash',50,3,15],['cash',100,1,12],['cash',100,3,30]].map(function(x,i){return{id:x[0]+'-'+x[1]+'-'+x[2]+'h',nome:'+'+x[1]+'% '+(x[0]==='exp'?'EXP':'Cash')+' ('+x[2]+(x[2]>1?' horas':' hora')+')',tipo:x[0],pct:x[1],moeda:'rubini_coins',preco:x[3],horas:x[2],ordem:i+1,ativo:true}});
  var boosts=null,meusBoosts={},boostEscolhido=null,bjJanela=$('boost-janela');
  function corBoost(b){return b.pct>=100?'dourada':'azul'}
  function icoBoost(b){return 'var(--boost-'+b.tipo+'-'+corBoost(b)+')'}
  function bstHoras(h){return h+(h>1?' horas':' hora')}
  // boosts do mesmo tipo e porcentagem dividem uma "vaga" só (08/12): comprar outra soma o tempo; máximo +50% e +100% de cada (150%)
  function bstSlot(id){var m=/(exp|cash)-(\d+)/.exec(id||'');return m?m[1]+'-'+m[2]:id}
  function bstTem(id){return meusBoosts[bstSlot(id)]||0}
  function horasMin(m){var h=Math.floor(m/60),r=m%60;return h?h+'h'+(r?String(r).padStart(2,'0'):''):r+' min'}
  function saldoDe(moeda){return moeda==='gold_coins'?saldoGold:saldoRubini}
  function nomeMoeda(moeda){return moeda==='gold_coins'?'Cash':'Rubini Coins'}
  function carregarBoosts(){
    guardado('loja_boosts',60,function(){return sb.from('loja_boosts').select('id,nome,tipo,pct,moeda,preco,horas,ordem,ativo').order('ordem')}).then(function(r){
      boosts=(r.data&&r.data.length)?r.data:BOOSTS_PADRAO;desenharBoosts();
    },function(){boosts=BOOSTS_PADRAO;desenharBoosts()});
  }
  function carregarMeusBoosts(){
    if(!usuario){meusBoosts={};desenharBoosts();return}
    sb.rpc('minhas_boosts').then(function(r){
      meusBoosts={};(r.data||[]).forEach(function(x){var k=bstSlot(x.boost_id);meusBoosts[k]=(meusBoosts[k]||0)+(Number(x.minutos_restantes)||0)});desenharBoosts();ivDesenhar();
    });
  }
  function desenharBoostsLeveling(){
    var box=$('lv-boosts-lista');if(!box||!boosts)return;var lista=['exp-50','exp-100','exp-150','cash-50','cash-100','cash-150'].filter(function(k){return meusBoosts[k]>0}).map(function(k){var x=k.split('-');return{id:k,tipo:x[0],pct:Number(x[1])}});
    if(!lista.length){box.innerHTML='<p>Nenhuma boost ligada. <a class="mc-link" href="#loja" data-loja-aba="leveling">Ver boosts na Loja</a></p>';return}
    box.textContent='';var te=0,tc=0;
    lista.forEach(function(b){if(b.tipo==='exp')te+=b.pct;else tc+=b.pct;var d=document.createElement('span');d.className='lv-bst';d.innerHTML='<i style="background-image:'+icoBoost(b)+'"></i><span><b>+'+b.pct+'% '+(b.tipo==='exp'?'EXP':'Cash')+'</b> · faltam '+horasMin(bstTem(b.id))+' de live assistida</span>';box.appendChild(d)});
    var t=document.createElement('p');t.className='lv-bst-total';t.style.cssText='flex-basis:100%;font-size:13px;color:var(--texto-suave)';t.textContent='Somando tudo: '+(te?'+'+te+'% de EXP':'')+(te&&tc?' e ':'')+(tc?'+'+tc+'% de Cash':'')+' em cada 10 minutos de live.';box.appendChild(t);
  }
  function desenharBoosts(){
    desenharBoostsLeveling();
    var grades={exp:$('lj-boosts-exp'),cash:$('lj-boosts-cash')};if(!grades.exp||!grades.cash||!boosts)return;grades.exp.textContent='';grades.cash.textContent='';
    boosts.forEach(function(b){
      if(/^drop-/.test(b.id)||b.ativo===false)return; // boost dos drops do chat e boosts antigas: não são vendidas
      var grade=grades[b.tipo];if(!grade)return;
      var cor=corBoost(b),ativa=bstTem(b.id)>0,c=document.createElement('article');
      c.className='lj-card lj-boost bst-cat-'+b.tipo+' '+cor+(ativa?' ligada':'');
      c.innerHTML='<span class="bst-selo">'+(b.tipo==='exp'?'EXP':'CASH')+'</span><span class="bst-ico bst-'+b.tipo+' '+cor+'" aria-hidden="true"></span><div class="lj-qtd"><b>+'+b.pct+'%</b><span>'+(b.tipo==='exp'?'Experiência':'Cash')+'</span></div><p class="bst-dura"><b>'+bstHoras(b.horas)+'</b> de live assistida</p><div class="lj-preco"><span class="'+(b.moeda==='gold_coins'?'rc gc':'rc')+'" aria-hidden="true"></span>'+fmt(b.preco)+' <small>'+nomeMoeda(b.moeda)+'</small></div><span class="bst-ativa">'+(ativa?'Ativa · faltam '+horasMin(bstTem(b.id)):'')+'</span>';
      c.setAttribute('aria-label',b.nome);
      var bt=document.createElement('button');bt.type='button';bt.className='btn btn-roxo';var saldo=saldoDe(b.moeda);
      if(!usuario){bt.textContent='Entrar pra comprar';bt.onclick=login;c.appendChild(bt)}
      else if(saldo>=b.preco){bt.textContent=ativa?'Somar mais '+b.horas+'h':'Comprar';bt.onclick=function(){abrirBoost(b)};c.appendChild(bt)}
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
      meusBoosts[bstSlot(b.id)]=Number(d.minutos_restantes)||0;
      $('bj-feito-txt').textContent=b.nome+' ligada! Faltam '+horasMin(bstTem(b.id))+' de live assistida de +'+b.pct+'% '+(b.tipo==='exp'?'EXP':'Cash')+'. O tempo só corre enquanto você assiste.';
      $('bj-passo1').hidden=true;$('bj-feito').hidden=false;desenharLoja();carregarExtrato(0);
    });
  });
  // links "Ver boosts na Loja" abrem a Loja já na aba BOOSTS
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-loja-aba]');if(!a)return;var b=document.querySelector('.lj-abas [data-aba="'+a.getAttribute('data-loja-aba')+'"]');if(b)setTimeout(function(){b.click()},0)});
  // 15/12: o tempo das boosts só corre com a live no ar: com a live off não precisa perguntar ao banco
  carregarBoosts();setInterval(function(){if(usuario&&!document.hidden&&window.bnhLiveOn!==false)carregarMeusBoosts()},10*60000);
