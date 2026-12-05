  // ===== Extensão do Assista e ganhe =====
  var EXT_LOJA='https://chromewebstore.google.com/detail/bnh-assista-e-ganhe/ahbdddjnkaogkmkgmlkiebjbkcgaflfj';// endereço da extensão na loja do Chrome (colocar quando for aprovada)
  if(EXT_LOJA){$('ext-loja').href=EXT_LOJA;$('ext-loja').hidden=false;$('ext-loja-breve').hidden=true}
  var ext={instalada:false,conectada:false,nome:''},extConectando=false;
  window.addEventListener('message',function(e){if(e.source!==window||!e.data||e.data.tipo!=='bnh-extensao')return;ext.instalada=true;ext.conectada=!!e.data.conectado;ext.nome=e.data.nome||'';extConectando=false;desenharExt()});
  window.postMessage({tipo:'bnh-pergunta'},location.origin);
  function desenharExt(msg){desenharStatus();desenharExtPagina(msg)}
  function desenharExtPagina(msg){
    var box=$('ext-status');if(!box)return;box.className='ext-caixa';
    var celular=window.matchMedia('(pointer:coarse)').matches&&!window.matchMedia('(pointer:fine)').matches;
    $('ext-loja').hidden=ext.instalada||celular;
    if(!ext.instalada&&celular){box.innerHTML='<p>A extensão só funciona no computador. Abra esta página no Chrome do computador pra instalar.</p>';return}
    if(!usuario){box.innerHTML='<p>'+(ext.instalada?'A extensão já está instalada. Agora faça o passo 1.':'Instale a extensão e faça o passo 1.')+'</p><p style="color:#ff4d5e;font-weight:700;margin-top:6px">Depois volte aqui para conectar a extensão à conta do site.</p>';return}
    if(!ext.instalada){box.innerHTML='<p>'+(extRespondeu?'Depois de instalar, recarregue esta página.':'Conferindo se a extensão já está instalada…')+'</p>';return}
    if(ext.conectada&&!mesmoDono()){box.innerHTML='<p>A extensão está conectada na conta de '+ext.nome.replace(/[<>&"]/g,'')+'. Quer usar esta conta?</p><button class="btn btn-roxo" type="button" id="ext-conectar">Usar esta conta</button>';$('ext-conectar').disabled=extConectando;$('ext-conectar').onclick=conectarExt;return}
    if(ext.conectada){box.className='ext-caixa ok';box.textContent='Extensão conectada'+(ext.nome?' na conta de '+ext.nome:'')+'. Agora é só assistir!';return}
    box.innerHTML='<p>'+(msg||'A extensão está instalada. Falta ligar ela à sua conta.')+'</p><button class="btn btn-roxo" type="button" id="ext-conectar">Conectar extensão</button>';
    $('ext-conectar').disabled=extConectando;$('ext-conectar').onclick=conectarExt;
  }
  function conectarExt(){
    extConectando=true;desenharExt();
    sb.auth.getSession().then(function(r){
      var s=r.data&&r.data.session;if(!s){extConectando=false;return login()}
      return fetch('/api/extensao/conectar',{method:'POST',headers:{Authorization:'Bearer '+s.access_token}}).then(function(x){return x.json().then(function(j){
        if(!x.ok||!j.token)throw new Error(j.erro||'erro');
        window.postMessage({tipo:'bnh-conectar',token:j.token,nome:j.nome},location.origin);
      })});
    }).catch(function(){extConectando=false;desenharExt('Não deu pra conectar agora. Tente de novo em alguns minutos.')});
  }



