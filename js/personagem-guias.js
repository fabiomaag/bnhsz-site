
/* Personagem do BNH andando em volta dos Guias.
   Trajeto: 1 → 2 → 3 → (canto) → 4 → (canto) → 5 → 6 → 7 → 8 e volta até o 1; no 1 dá uma volta no lugar. */
(function(){
  var sec=document.getElementById('guias'); if(!sec) return;
  var el=sec.querySelector('.anda-bnh'); if(!el) return;
  var ESC=2, Q=64*ESC;            // tamanho do desenho (64px do jogo × 2)
  var PE_X=44*ESC, PE_Y=60*ESC;   // onde ficam os pés dentro do desenho
  var VEL=330;                    // pixels por segundo
  var PASSO=64;                   // a cada 64px anda os 8 quadros do passo
  var LINHA={N:0,L:1,S:2,O:3};    // linhas da folha: norte, leste, sul, oeste
  var P={};                       // pontos do trajeto (calculados pelo tamanho da tela)

  function medir(){
    if(window.innerWidth<900) return false;           // celular/tela pequena: não mostra
    var r=sec.getBoundingClientRect();
    var cab=sec.querySelector('.cabeca'), scr=cab&&cab.querySelector('.script'), tit=cab&&cab.querySelector('h2');
    var cards=sec.querySelector('.cards'); if(!scr||!tit||!cards) return false;
    // mede sem contar o deslize de entrada dos blocos (.rev), pra altura não mudar enquanto anda
    function ret(e,bloco){var b=e.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(bloco).transform),dy=m.f||0;
      return{left:b.left,right:b.right,top:b.top-dy,bottom:b.bottom-dy,height:b.height};}
    var rs=ret(scr,cab), rt=ret(tit,cab), rc=ret(cards,cards);
    var L=rc.left-r.left, R=rc.right-r.left, W=r.width;
    var folga=W-R; if(folga<90) return false;          // sem espaço do lado direito: não mostra
    var yTopo=rt.top-r.top+rt.height*.6;
    var x1=rs.right-r.left+45;
    var x3=R-80; if(x3-x1<160) return false;
    var xD=R+Math.min(123,folga/2);
    var yBaixo=rc.bottom-r.top+118;
    var x5=R-130, x8=Math.max(L-165,36);
    P={1:[x1,yTopo],2:[(x1+x3)/2,yTopo],3:[x3,yTopo],c1:[xD,yTopo],
       4:[xD,(rc.top+rc.bottom)/2-r.top],c2:[xD,yBaixo],
       5:[x5,yBaixo],6:[x5+(x8-x5)/3,yBaixo],7:[x5+2*(x8-x5)/3,yBaixo],8:[x8,yBaixo]};
    return true;
  }

  // roteiro: andar até um ponto (olhando pra onde anda, ou fixo) ou virar e ficar parado um tempo
  function A(p,olhar){return{a:p,olhar:olhar};}
  function V(d,ms){return{v:d,ms:ms};}
  var ROTEIRO=[
    A(2),V('S',700),V('L',250),
    A(3),V('S',700),V('L',250),
    A('c1'),A(4),V('O',420),V('N',420),V('L',420),V('S',600),
    A('c2'),A(5),V('S',700),V('O',250),
    A(6),V('S',700),V('O',250),
    A(7),V('S',700),V('O',250),
    A(8),V('N',500),V('L',600),
    A(7),A(6),A(5),A('c2'),A(4),A('c1'),A(3),A(2),A(1),   // volta: vira conforme o caminho
    V('N',420),V('L',420),V('S',420),V('O',420),V('N',420),V('L',600)
  ];
  var passo=0, ini=0, de='1', pos=null, dir='L', andado=0, rodando=false, ultimo=0, medidoHa=0;

  function dirDe(a,b){var dx=b[0]-a[0],dy=b[1]-a[1];return Math.abs(dx)>Math.abs(dy)?(dx>0?'L':'O'):(dy>0?'S':'N');}
  function desenha(x,y,d,quadro){
    el.style.transform='translate('+Math.round(x-PE_X)+'px,'+Math.round(y-PE_Y)+'px)';
    el.style.backgroundPosition=(-quadro*Q)+'px '+(-LINHA[d]*Q)+'px';
  }
  function quadro(t){
    if(!rodando) return;
    var dt=Math.min(.05,(t-(ultimo||t))/1000); ultimo=t;
    medidoHa+=dt; if(medidoHa>1){medidoHa=0; if(!medir()){el.classList.remove('ativo');rodando=false;return;}}
    var e=ROTEIRO[passo];
    if(e.v){
      dir=e.v; var p=P[de]; desenha(p[0],p[1],dir,0);
      ini+=dt*1000; if(ini>=e.ms){ini=0;proximo();}
    }else{
      var a=P[de], b=P[e.a], tot=Math.hypot(b[0]-a[0],b[1]-a[1]);
      ini+=dt*VEL; andado+=dt*VEL;
      var f=tot?Math.min(1,ini/tot):1;
      dir=e.olhar||dirDe(a,b);
      desenha(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,dir,1+Math.floor(andado/(PASSO/8))%8);
      if(f>=1){de=e.a;ini=0;proximo();}
    }
    requestAnimationFrame(quadro);
  }
  function proximo(){passo++; if(passo>=ROTEIRO.length){passo=0;de='1';}}

  function ligar(){
    if(!medir()){el.classList.remove('ativo');rodando=false;return;}
    el.classList.add('ativo');
    if(!rodando&&visivel){rodando=true;ultimo=0;requestAnimationFrame(quadro);}
  }
  var visivel=false;
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){visivel=es[0].isIntersecting; if(visivel) ligar(); else rodando=false;}).observe(sec);
  }else{visivel=true;}
  window.addEventListener('hashchange',function(){setTimeout(ligar,100);});
  var tm; window.addEventListener('resize',function(){clearTimeout(tm);tm=setTimeout(ligar,150);});
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(ligar);
  ligar();
})();
