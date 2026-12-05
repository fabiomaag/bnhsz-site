
// janelinha de contato (Parceiros)
(function(){
  var ctL=document.getElementById('parc-contato'),ctJ=document.getElementById('contato-janela');
  if(!ctL||!ctJ)return;
  ctL.addEventListener('click',function(e){e.preventDefault();document.getElementById('ct-ok').textContent='';if(ctJ.showModal)ctJ.showModal();else ctJ.setAttribute('open','')});
  ctJ.addEventListener('click',function(e){if(e.target===ctJ)ctJ.close()});
  document.getElementById('ct-copiar').addEventListener('click',function(){var m='contato.bnhstudios@gmail.com',ok=document.getElementById('ct-ok');function feito(){ok.textContent='E-mail copiado!'}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(m).then(feito,function(){ok.textContent=m});else ok.textContent=m});
})();
