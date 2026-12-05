
/* Parceiros: no computador (cartões lado a lado) o menu mostra a seção inteira */
document.querySelectorAll('a[href="#parceiro-rubinot"],a[href="#parceiro-dracoins"]').forEach(function(a){
  a.addEventListener('click',function(e){
    if(window.innerWidth<=900)return;
    var s=document.getElementById('parceiros');if(!s)return;
    e.preventDefault();s.scrollIntoView({behavior:'smooth',block:'start'});
    try{history.replaceState(null,'','#parceiros')}catch(_){}
  });
});
