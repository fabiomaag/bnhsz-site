  // ===== trocar a foto de perfil =====
  var arquivo=$('mc-arquivo'),fotoMsg=$('mc-foto-msg');
  var fotoTimer;function msgFoto(t,tipo){clearTimeout(fotoTimer);fotoMsg.textContent=t||'';fotoMsg.className='mc-msg'+(tipo?' '+tipo:'');if(tipo==='ok')fotoTimer=setTimeout(function(){fotoMsg.textContent=''},4000)}
  $('mc-trocar-foto').addEventListener('click',function(){arquivo.click()});
  function quadrado(file){
    return new Promise(function(ok,falha){
      var img=new Image(),url=URL.createObjectURL(file);
      img.onload=function(){
        var lado=Math.min(img.naturalWidth,img.naturalHeight),t=320,c=document.createElement('canvas');
        c.width=t;c.height=t;var x=c.getContext('2d');
        x.drawImage(img,(img.naturalWidth-lado)/2,(img.naturalHeight-lado)/2,lado,lado,0,0,t,t);
        URL.revokeObjectURL(url);
        c.toBlob(function(b){b?ok(b):falha()},'image/jpeg',.88);
      };
      img.onerror=function(){URL.revokeObjectURL(url);falha()};
      img.src=url;
    });
  }
  function botoesFoto(on){$('mc-trocar-foto').disabled=!on;$('mc-foto-twitch').disabled=!on}
  arquivo.addEventListener('change',function(){
    var f=arquivo.files&&arquivo.files[0];arquivo.value='';
    if(!f||!usuario)return;
    if(!/^image\/(jpeg|png|webp)$/.test(f.type)){msgFoto('Use uma imagem JPG, PNG ou WEBP.','erro');return}
    if(f.size>10*1024*1024){msgFoto('Essa imagem é grande demais (máximo 10 MB).','erro');return}
    botoesFoto(false);msgFoto('Enviando a foto…');
    var caminho=usuario.id+'/foto.jpg';
    quadrado(f).then(function(blob){
      return sb.storage.from('avatares').upload(caminho,blob,{upsert:true,contentType:'image/jpeg',cacheControl:'3600'});
    }).then(function(r){
      if(r.error)throw r.error;
      var url=sb.storage.from('avatares').getPublicUrl(caminho).data.publicUrl+'?v='+Date.now();
      return sb.rpc('trocar_foto',{p_url:url});
    }).then(function(r){
      if(r.error)throw r.error;
      mostrarFoto(r.data);msgFoto('Foto trocada!','ok');
    }).catch(function(){msgFoto('Não deu pra trocar a foto agora. Tente de novo.','erro')})
    .finally(function(){botoesFoto(true)});
  });
  $('mc-foto-twitch').addEventListener('click',function(){
    botoesFoto(false);msgFoto('');
    sb.rpc('trocar_foto',{p_url:null}).then(function(r){
      if(r.error)throw r.error;mostrarFoto(r.data||'');msgFoto('Voltou a foto da Twitch.','ok');
    }).catch(function(){msgFoto('Não deu agora. Tente de novo.','erro')}).finally(function(){botoesFoto(true)});
  });

