  // ===== Status do farm (barra de cima): mostra se está tudo certo pra ganhar Points =====
  window.bnhStatusAbrir=function(){carregarFarm();desenharStatus()};
  function desenharStatus(){
    var ul=$('ms-lista');if(!ul)return;
    var live=window.bnhLiveOn,itens=[],falta=0,conta=loginTwitch();
    // 1) conta
    if(usuario)itens.push({c:'ok',t:'Conta logada com a Twitch',s:'Entrou como '+($('mc-nome').textContent||'viewer')});
    else{falta++;itens.push({c:'erro',t:'Conta não logada',s:'Entre no site com a sua conta da Twitch.',b:{txt:'Entrar',fn:login}})}
    // 2) live
    if(live===true)itens.push({c:'ok vivo',t:'Live do BNH ao vivo agora',s:'Os ganhos contam enquanto a live estiver no ar'});
    else if(live===false)itens.push({c:'',t:'Live do BNH offline',s:'Os ganhos voltam a contar quando o BNH entrar ao vivo.'});
    else itens.push({c:'',t:'Live do BNH',s:'Conferindo…'});
    // 3) a pessoa está na live da Twitch (aparece no chat)
    var assistir={txt:'Assistir',href:'https://www.twitch.tv/bnhsz',verde:true};
    if(!usuario)itens.push({c:'',t:'Você na live da Twitch',s:'Primeiro entre com a Twitch.'});
    else if(live!==true)itens.push({c:'',t:'Você na live da Twitch',s:'Quando o BNH entrar ao vivo, abra a live na Twitch'+(conta?' com a conta '+conta:'')+'.'});
    else if(farmando())itens.push({c:'ok',t:'Você está na live: contando!',s:'A Twitch mostra você no chat da live. Os ganhos caem a cada 10 minutos.'});
    else if(farm.estado===null)itens.push({c:'',t:'Você na live da Twitch',s:'Conferindo…'});
    else if(farm.estado==='erro')itens.push({c:'aviso',t:'Não deu pra conferir agora',s:'Abra este painel de novo em alguns minutos.'});
    else{falta++;itens.push({c:'erro',t:'Ainda não vimos você na live',s:'Abra a live na Twitch'+(conta?' logado como '+conta:'')+', com o chat aparecendo (não precisa falar). Pode levar até 5 minutos pra aparecer aqui.',b:assistir})}
    var recente=falta===0&&farmando();
    ul.textContent='';
    itens.forEach(function(i){
      var li=document.createElement('li');li.className=i.c;
      var bola=document.createElement('span');bola.className='ms-bola';bola.setAttribute('aria-hidden','true');
      var tx=document.createElement('div');tx.className='ms-txt';tx.textContent=i.t;var sm=document.createElement('small');sm.textContent=i.s;tx.appendChild(sm);
      li.appendChild(bola);li.appendChild(tx);
      if(i.b){var b;if(i.b.href){b=document.createElement('a');b.href=i.b.href;if(/^https?:/.test(i.b.href)){b.target='_blank';b.rel='noopener'}}else{b=document.createElement('button');b.type='button';b.onclick=i.b.fn;b.disabled=!!i.b.off}b.className='btn '+(i.b.verde?'btn-verde':'btn-roxo');b.textContent=i.b.txt;li.appendChild(b)}
      ul.appendChild(li);
    });
    var g=$('ms-geral'),bt=$('br-farm');
    if(falta){g.className='ms-geral falta';g.textContent=falta===1?'Falta 1 passo':'Faltam '+falta+' passos'}
    else if(recente){g.className='ms-geral ok';g.textContent='Tudo certo: farmando!'}
    else{g.className='ms-geral ok';g.textContent=live===true?'Conferindo…':'Tudo certo'}
    desenharPassos();
    bt.classList.remove('ok','falta','aviso');bt.classList.add(falta?'falta':'ok');
    desenharNoFarm(falta);
  }
  window.bnhStatus=desenharStatus;
