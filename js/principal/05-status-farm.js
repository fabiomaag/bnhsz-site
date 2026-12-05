  // ===== Status do farm (Minha conta): mostra se está tudo certo pra ganhar Points =====
  var ultimaContagem=null,extRespondeu=false;
  setTimeout(function(){extRespondeu=true;desenharStatus()},1500);// dá um tempinho pra extensão responder antes de dizer que não está instalada
  function carregarUltimaContagem(){
    if(!usuario)return;
    sb.from('assistido').select('ultimo_aviso').not('ultimo_aviso','is',null).order('ultimo_aviso',{ascending:false}).limit(1).then(function(r){
      ultimaContagem=(r.data&&r.data[0]&&r.data[0].ultimo_aviso)?new Date(r.data[0].ultimo_aviso):false;desenharStatus();
    });
  }
  setInterval(function(){if(usuario)carregarUltimaContagem()},120000);
  window.bnhStatusAbrir=function(){carregarUltimaContagem();window.postMessage({tipo:'bnh-pergunta'},location.origin);desenharStatus()};
  function haQuanto(d){var m=Math.max(0,Math.round((Date.now()-d.getTime())/60000));if(m<1)return 'agora há pouco';if(m<60)return 'há '+m+(m===1?' minuto':' minutos');var h=Math.round(m/60);if(h<24)return 'há '+h+(h===1?' hora':' horas');var dd=Math.round(h/24);return 'há '+dd+(dd===1?' dia':' dias')}
  function mesmoDono(){if(!ext.nome)return true;var n=ext.nome.toLowerCase(),a=($('mc-nome').textContent||'').toLowerCase(),b=($('mc-login').textContent||'').replace('twitch.tv/','').toLowerCase();return n===a||n===b}
  function desenharStatus(){
    var ul=$('ms-lista');if(!ul)return;
    var celular=window.matchMedia('(pointer:coarse)').matches&&!window.matchMedia('(pointer:fine)').matches;
    var live=window.bnhLiveOn,itens=[],falta=0;
    // 1) conta
    if(usuario)itens.push({c:'ok',t:'Conta logada com a Twitch',s:'Entrou como '+($('mc-nome').textContent||'viewer')});
    else{falta++;itens.push({c:'erro',t:'Conta não logada',s:'Entre no site com a sua conta da Twitch.',b:{txt:'Entrar',fn:login}})}
    // 2) extensão instalada
    if(ext.instalada)itens.push({c:'ok',t:'Extensão instalada',s:'Está funcionando neste navegador'});
    else if(!extRespondeu)itens.push({c:'',t:'Extensão instalada',s:'Conferindo…'});
    else if(celular){falta++;itens.push({c:'erro',t:'Extensão instalada',s:'A extensão só funciona no Chrome do computador. Abra esta página lá.'})}
    else{falta++;itens.push({c:'erro',t:'Extensão não encontrada',s:'Instale no Chrome e depois recarregue esta página.',b:{txt:'Instalar',href:EXT_LOJA||'#extensao'}})}
    // 3) extensão conectada
    if(!ext.instalada){falta++;itens.push({c:extRespondeu?'erro':'',t:'Extensão conectada à sua conta',s:extRespondeu?'Primeiro instale a extensão.':'Conferindo…'})}
    else if(!usuario){falta++;itens.push({c:'erro',t:'Extensão conectada à sua conta',s:'Primeiro entre com a Twitch.'})}
    else if(!ext.conectada){falta++;itens.push({c:'erro',t:'Extensão não conectada',s:'Falta ligar a extensão à sua conta do site.',b:{txt:extConectando?'Conectando…':'Conectar',fn:conectarExt,off:extConectando}})}
    else if(!mesmoDono()){falta++;itens.push({c:'aviso',t:'Extensão em outra conta',s:'Ela está conectada na conta de '+ext.nome+'.',b:{txt:'Usar esta conta',fn:conectarExt,off:extConectando}})}
    else itens.push({c:'ok',t:'Extensão conectada à sua conta',s:'Os Points caem nesta conta'});
    // 4) live
    if(live===true)itens.push({c:'ok vivo',t:'Live do BNH ao vivo agora',s:'Deixe a live aberta e tocando na Twitch',b:{txt:'Assistir',href:'https://www.twitch.tv/bnhsz',verde:true}});
    else if(live===false)itens.push({c:'',t:'Live do BNH offline',s:'Os Points voltam a contar quando o BNH entrar ao vivo'+(ext.conectada?'. A extensão abre a live sozinha.':'.')});
    else itens.push({c:'',t:'Live do BNH',s:'Conferindo…'});
    // farmando = os 4 de cima verdes (conta, extensão instalada, extensão conectada, live ao vivo)
    var recente=falta===0&&live===true;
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
    else{g.className='ms-geral ok';g.textContent='Tudo certo'}
    desenharPassos();desenharExtPagina();
    bt.classList.remove('ok','falta','aviso');bt.classList.add(falta?'falta':'ok');
    desenharNoFarm(itens,falta,live,recente,celular);
  }
  window.bnhStatus=desenharStatus;
