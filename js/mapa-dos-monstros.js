
/* ===== Guias > PvE: Mapa dos Monstros ===== */
(function(){
  var X0=31744,Y0=30976,W=2560,H=2048;
  var $=function(id){return document.getElementById(id)};
  var mapaEl=$('mm-mapa'),cv=$('mm-canvas'),ctx=cv.getContext('2d');
  var lista=$('mm-lista'),busca=$('mm-busca'),ficha=$('mm-ficha'),andaresEl=$('mm-andares'),info=$('mm-info');
  var pop=$('mm-pop'),popLista=$('mm-pop-lista'),popTit=$('mm-pop-tit'),carregando=$('mm-carregando');
  var dados=null,nomes=[],iniciado=false;
  var andar=7,escala=0.25*Math.pow(1.5,3),cx=32369,cy=32241; // começa em Thais
  // zoom em níveis: 0 (mais longe) até 10 (mais perto); os monstros aparecem a partir do 5
  var ZMAX=10,ZMONSTROS=5;
  function nivelEscala(n){return 0.25*Math.pow(1.5,n)}
  function nivelAtual(){return Math.round(Math.log(escala/0.25)/Math.log(1.5))}
  function mostraMonstros(){return escala>=nivelEscala(ZMONSTROS)*0.98}
  var sel=null,areaSel=-1,imgs={},mira=null;
  var dpr=1,larg=0,alt=0;

  function nomeAndar(z){return z===7?'Térreo':(z<7?'+'+(7-z):'−'+(z-7))}
  function descAndar(z){return z===7?'térreo':(z<7?(7-z)+' acima do térreo':(z-7)+' abaixo do térreo')}
  function fmt(n){return n.toLocaleString('pt-BR')}
  function gifUrl(n){var f=dados&&dados.i[n];return f?'mapa/sprites/'+encodeURIComponent(f):''}
  function gifHtml(n){var u=gifUrl(n);return '<span class="mm-gif">'+(u?'<img src="'+u+'" alt="" loading="lazy" onerror="this.outerHTML=\'<i></i>\'">':'<i></i>')+'</span>'}
  function esc(s){return s.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function total(n){return dados.m[n].reduce(function(s,a){return s+a[3]},0)}

  // ---------- imagens dos andares ----------
  function imgAndar(z){
    if(imgs[z])return imgs[z];
    var im=new Image();im.decoding='async';
    im.onload=function(){if(z===andar){carregando.style.display='none';desenhar()}};
    im.onerror=function(){if(z===andar)carregando.textContent='Não deu pra carregar o mapa deste andar.'};
    im.src='mapa/andar-'+(z<10?'0':'')+z+'.png';
    imgs[z]=im;return im;
  }

  // ---------- desenho ----------
  function medir(){
    var r=mapaEl.getBoundingClientRect();dpr=window.devicePixelRatio||1;
    larg=r.width;alt=r.height;cv.width=Math.round(larg*dpr);cv.height=Math.round(alt*dpr);
  }
  function limitar(){
    escala=Math.max(0.25,Math.min(nivelEscala(ZMAX),escala));
    cx=Math.max(X0,Math.min(X0+W,cx));cy=Math.max(Y0,Math.min(Y0+H,cy));
  }
  function telaParaMapa(px,py){return [cx+(px-larg/2)/escala,cy+(py-alt/2)/escala]}
  function mapaParaTela(x,y){return [(x-cx)*escala+larg/2,(y-cy)*escala+alt/2]}
  var pedido=false;
  function desenhar(){if(pedido)return;pedido=true;requestAnimationFrame(function(){pedido=false;pintar()})}
  function pintar(){
    if(!larg)medir();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle=andar===7?'#336699':'#000';ctx.fillRect(0,0,larg,alt); // fora do mapa: azul do mar só no térreo
    var im=imgAndar(andar);
    if(im.complete&&im.naturalWidth){
      carregando.style.display='none';
      ctx.imageSmoothingEnabled=escala<1;
      var o=mapaParaTela(X0,Y0);
      ctx.drawImage(im,o[0],o[1],W*escala,H*escala);
    }else{carregando.style.display='grid'}
    if(dados){
      ctx.save();
      var vx0=telaParaMapa(-60,-60),vx1=telaParaMapa(larg+60,alt+60);
      var visivel=function(a){return !(a[6]<vx0[0]||a[4]>vx1[0]||a[7]<vx0[1]||a[5]>vx1[1])};
      var T=tamSprite(),vistos=[],ocupado={},mostrar=mostraMonstros(),nz=nivelAtual();
      // zoom 5 ou menos: cada grupo de monstros vira um só; 6 e 7: vão se separando; 8 ou mais: todos
      var grade=nz>=8?0:(nz===7?5:(nz===6?12:-1));
      var porNa=function(n,x,y,destaque){
        var t=mapaParaTela(x,y);
        if(t[0]<-T||t[1]<-T||t[0]>larg+T||t[1]>alt+T)return;
        vistos.push([n,t[0],t[1],destaque]);
      };
      var cadaUm=function(n,a,destaque){
        if(grade<0){porNa(n,a[0]+.5,a[1]+.5,destaque);return}
        var f=a[8],g={};
        for(var k=0;k<f.length;k+=2){
          var x=a[4]+f[k],y=a[5]+f[k+1];
          if(!grade){porNa(n,x+.5,y+.5,destaque);continue}
          var ch=n+'|'+a[2]+'|'+Math.floor(x/grade)+'|'+Math.floor(y/grade);
          if(ocupado[ch])continue;ocupado[ch]=1;porNa(n,x+.5,y+.5,destaque);
        }
      };
      if(sel&&dados.m[sel]){
        dados.m[sel].forEach(function(a,i){
          if(a[2]!==andar||!visivel(a))return;
          var destaque=i===areaSel;
          var p1=mapaParaTela(a[4]-2,a[5]-2),p2=mapaParaTela(a[6]+3,a[7]+3);
          ctx.fillStyle=destaque?'rgba(193,60,255,.22)':'rgba(193,60,255,.12)';ctx.fillRect(p1[0],p1[1],p2[0]-p1[0],p2[1]-p1[1]);
          ctx.strokeStyle=destaque?'#e7a6ff':'rgba(193,60,255,.75)';ctx.lineWidth=destaque?2:1;ctx.setLineDash([5,4]);
          ctx.strokeRect(p1[0],p1[1],p2[0]-p1[0],p2[1]-p1[1]);ctx.setLineDash([]);
          cadaUm(sel,a,true); // o monstro pesquisado aparece em qualquer zoom
        });
      }else if(mostrar){
        (porAndar[andar]||[]).forEach(function(r){var a=r[1];if(visivel(a))cadaUm(r[0],a,false)});
      }
      vistos.sort(function(a,b){return a[2]-b[2]}).forEach(function(v){sprite(v[0],v[1],v[2],T,0,v[3])});
      ctx.restore();
    }
    if(mira&&mira[2]===andar){
      var m=mapaParaTela(mira[0]+.5,mira[1]+.5),rm=Math.max(8,RAIO*escala);
      ctx.beginPath();ctx.arc(m[0],m[1],rm,0,6.283);ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
    }
    atualizarInfo();
  }
  function atualizarInfo(){
    var h='<span>Andar: <b>'+nomeAndar(andar)+'</b> ('+descAndar(andar)+')</span>';
    if(sel){
      var n=0;dados.m[sel].forEach(function(a){if(a[2]===andar)n+=a[3]});
      h+='<span><b>'+esc(sel)+'</b>: '+(n?fmt(n)+' neste andar':'nenhum neste andar')+'</span>';
    }
    var nz=nivelAtual();h+='<span>Zoom: <b>'+nz+'</b> de '+ZMAX+'</span>';
    if(dados&&!sel&&nz<ZMONSTROS)h+='<span>Dê zoom até o '+ZMONSTROS+' pra ver os monstros</span>';
    info.innerHTML=h;
  }

  // ---------- sprites dos monstros no mapa ----------
  var sprs={},porAndar={};
  function spr(n){
    if(sprs[n])return sprs[n];
    var im=new Image();im.decoding='async';
    var u=gifUrl(n);im.onload=function(){desenhar()};im.onerror=function(){im.falhou=true;desenhar()};
    if(u)im.src=u;else im.falhou=true;
    sprs[n]=im;return im;
  }
  // todos os monstros com o mesmo tamanho (no máximo 36px), um pouco menores com o mapa bem afastado
  function tamSprite(){return escala>=1?36:(escala>=0.5?30:24)}
  // recorta a parte vazia em volta da sprite, pra todas ocuparem o mesmo espaço
  function recorte(im){
    if(im.rec)return im.rec;
    var w=im.naturalWidth,h=im.naturalHeight,r=[0,0,w,h];
    try{var c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');g.drawImage(im,0,0);
      var d=g.getImageData(0,0,w,h).data,x0=w,y0=h,x1=-1,y1=-1;
      for(var y=0;y<h;y++)for(var x=0;x<w;x++)if(d[(y*w+x)*4+3]>20){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
      if(x1>=x0)r=[x0,y0,x1-x0+1,y1-y0+1];
    }catch(e){}
    return im.rec=r;
  }
  function bolinha(x,y,r,cor){ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fillStyle=cor;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.stroke()}
  function sprite(n,x,y,tam,qtd,destaque){
    var im=spr(n),ok=im.complete&&im.naturalWidth&&!im.falhou;
    if(ok){
      var rc=recorte(im),e=tam/Math.max(rc[2],rc[3]),w=rc[2]*e,h=rc[3]*e;
      if(destaque){ctx.save();ctx.shadowColor='rgba(193,60,255,.95)';ctx.shadowBlur=10}
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(im,rc[0],rc[1],rc[2],rc[3],x-w/2,y-h/2,w,h);
      if(destaque)ctx.restore();
    }else bolinha(x,y,Math.max(5,tam/5),destaque?'#c13cff':'#8700ff');
    if(qtd>1&&escala>=1){
      var t=String(qtd);ctx.font='800 10.5px Montserrat,system-ui,sans-serif';
      var bw=Math.max(16,ctx.measureText(t).width+8),bx=x+tam*.32,by=y+tam*.28;
      ctx.fillStyle=destaque?'#c13cff':'#8700ff';ctx.fillRect(bx-bw/2,by-8,bw,16);
      ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.strokeRect(bx-bw/2+.5,by-7.5,bw-1,15);
      ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,bx,by+.5);
    }
  }
  function cadaMonstro(n,a,tam,destaque){
    var f=a[8];
    for(var k=0;k<f.length;k+=2){var t=mapaParaTela(a[4]+f[k]+.5,a[5]+f[k+1]+.5);sprite(n,t[0],t[1],tam,0,destaque)}
  }

  // ---------- andares ----------
  function montarAndares(){
    var cont={};
    if(sel)dados.m[sel].forEach(function(a){cont[a[2]]=(cont[a[2]]||0)+a[3]});
    var h='';
    for(var z=0;z<=15;z++)h+='<button type="button" data-z="'+z+'" class="'+(z===andar?'on':'')+'" title="Andar '+descAndar(z)+'">'+nomeAndar(z)+(cont[z]?'<b>'+fmt(cont[z])+'</b>':'')+'</button>';
    andaresEl.innerHTML=h;
  }
  andaresEl.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;mudarAndar(+b.dataset.z)});
  function mudarAndar(z){if(z===andar)return;andar=z;fecharPop();montarAndares();imgAndar(z);desenhar()}

  // ---------- lista de monstros ----------
  function semAcento(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
  function montarLista(){
    var q=semAcento(busca.value.trim());
    var achados=nomes.filter(function(n){return !q||semAcento(n).indexOf(q)>=0});
    if(q)achados.sort(function(a,b){var ia=semAcento(a).indexOf(q),ib=semAcento(b).indexOf(q);return (ia!==0)-(ib!==0)||a.localeCompare(b)});
    if(!achados.length){lista.innerHTML='<p class="mm-vazio">Nenhum monstro com esse nome. Confira se escreveu em inglês, igual no jogo (ex.: Dragon Lord).</p>';return}
    var mostrar=achados.slice(0,250);
    lista.innerHTML=mostrar.map(function(n){return '<button type="button" role="listitem" data-nome="'+esc(n)+'">'+gifHtml(n)+'<span>'+esc(n)+'</span><small>'+fmt(total(n))+'</small></button>'}).join('')+
      (achados.length>mostrar.length?'<p class="mm-vazio">E mais '+(achados.length-mostrar.length)+'. Digite o nome pra achar.</p>':'');
  }
  // ao digitar outra busca, fecha a caixa do monstro escolhido antes
  busca.addEventListener('input',function(){if(sel){sel=null;areaSel=-1;ficha.classList.remove('on');ficha.innerHTML='';montarAndares();desenhar()}montarLista()});
  busca.addEventListener('keydown',function(e){if(e.key==='Enter'){var b=lista.querySelector('button');if(b)escolher(b.dataset.nome)}});
  lista.addEventListener('click',function(e){var b=e.target.closest('button[data-nome]');if(b)escolher(b.dataset.nome)});
  popLista.addEventListener('click',function(e){var b=e.target.closest('button[data-nome]');if(b){fecharPop();escolher(b.dataset.nome,true)}});

  function escolher(n,ficarAqui){
    if(!dados.m[n])return;
    sel=n;areaSel=-1;
    var areas=dados.m[n];
    var h='<div class="mm-ficha-topo">'+gifHtml(n)+'<div><h3>'+esc(n)+'</h3><p>'+fmt(total(n))+' no mapa, em '+areas.length+(areas.length===1?' lugar':' lugares')+'</p></div><button type="button" class="mm-fechar" id="mm-limpar" aria-label="Limpar escolha">&times;</button></div>';
    h+='<div class="mm-locais">'+areas.map(function(a,i){return '<button type="button" data-area="'+i+'"><span>Lugar '+(i+1)+' · andar '+nomeAndar(a[2])+'</span><small>'+fmt(a[3])+'</small></button>'}).join('')+'</div>';
    h+='<a class="mm-wiki" href="https://www.tibiawiki.com.br/wiki/'+encodeURIComponent(n.replace(/ /g,'_'))+'" target="_blank" rel="noopener">Ver na TibiaWiki</a>';
    ficha.innerHTML=h;ficha.classList.add('on');
    if(ficarAqui){
      var aqui=areas.findIndex(function(a){return a[2]===andar});
      if(aqui>=0){marcarArea(aqui,false)}
    }else{
      // mostra o andar e o lugar com mais monstros
      irPara(0);
    }
    montarAndares();desenhar();
    if(window.innerWidth<=860&&!ficarAqui)mapaEl.scrollIntoView({behavior:'smooth',block:'center'});
  }
  function marcarArea(i,mover){
    areaSel=i;
    [].forEach.call(ficha.querySelectorAll('[data-area]'),function(b){b.classList.toggle('on',+b.dataset.area===i)});
    if(mover){
      var a=dados.m[sel][i];
      andar=a[2];imgAndar(andar);
      cx=(a[4]+a[6]+1)/2;cy=(a[5]+a[7]+1)/2;
      var bw=a[6]-a[4]+12,bh=a[7]-a[5]+12;
      escala=nivelEscala(ZMONSTROS);
      limitar();montarAndares();
    }
    desenhar();
  }
  function irPara(i){marcarArea(i,true)}
  ficha.addEventListener('click',function(e){
    var b=e.target.closest('[data-area]');if(b){irPara(+b.dataset.area);if(window.innerWidth<=860)mapaEl.scrollIntoView({behavior:'smooth',block:'center'});return}
    if(e.target.closest('#mm-limpar')){sel=null;areaSel=-1;ficha.classList.remove('on');ficha.innerHTML='';montarAndares();desenhar();busca.focus()}
  });

  // ---------- clicar no mapa: monstros por perto ----------
  var RAIO=12;
  function monstrosPerto(x,y,z){
    var res=[];
    nomes.forEach(function(n){
      var c=0;
      dados.m[n].forEach(function(a){
        if(a[2]!==z||x<a[4]-RAIO||x>a[6]+RAIO||y<a[5]-RAIO||y>a[7]+RAIO)return;
        var f=a[8];
        for(var k=0;k<f.length;k+=2){var dx=a[4]+f[k]-x,dy=a[5]+f[k+1]-y;if(dx*dx+dy*dy<=RAIO*RAIO)c++}
      });
      if(c)res.push([n,c]);
    });
    return res.sort(function(a,b){return b[1]-a[1]});
  }
  function abrirPop(px,py){
    var p=telaParaMapa(px,py),x=Math.floor(p[0]),y=Math.floor(p[1]);
    mira=[x,y,andar];
    var res=monstrosPerto(x,y,andar);
    popTit.textContent=res.length?'Monstros por perto':'Nada por perto';
    popLista.innerHTML=res.length?res.map(function(r){return '<button type="button" data-nome="'+esc(r[0])+'">'+gifHtml(r[0])+'<span>'+esc(r[0])+'</span><small>'+r[1]+'</small></button>'}).join(''):'<p class="mm-vazio">Nenhum monstro nesse pedaço do mapa (neste andar).</p>';
    var pw=240,left=Math.min(Math.max(8,px+12),larg-pw-8),top=Math.min(Math.max(8,py+12),alt-60);
    pop.style.left=left+'px';pop.style.top=top+'px';pop.style.maxHeight=(alt-top-8)+'px';pop.style.overflow='hidden';
    pop.classList.add('on');desenhar();
  }
  function fecharPop(){pop.classList.remove('on');mira=null;desenhar()}
  $('mm-pop-x').addEventListener('click',fecharPop);

  // ---------- arrastar, zoom e toque ----------
  var toques={},arrasto=null,pinca=null,moveu=false;
  function zoomEm(fator,px,py){
    var antes=telaParaMapa(px,py);
    var n=nivelAtual()+(fator>1?1:-1);escala=nivelEscala(Math.max(0,Math.min(ZMAX,n)));limitar();
    var depois=telaParaMapa(px,py);cx+=antes[0]-depois[0];cy+=antes[1]-depois[1];limitar();desenhar();
  }
  cv.addEventListener('wheel',function(e){e.preventDefault();var r=cv.getBoundingClientRect();zoomEm(e.deltaY<0?1.5:1/1.5,e.clientX-r.left,e.clientY-r.top)},{passive:false});
  cv.addEventListener('pointerdown',function(e){
    cv.setPointerCapture(e.pointerId);var r=cv.getBoundingClientRect();
    toques[e.pointerId]=[e.clientX-r.left,e.clientY-r.top];
    var ids=Object.keys(toques);
    if(ids.length===1){arrasto={x:toques[ids[0]][0],y:toques[ids[0]][1],cx:cx,cy:cy};moveu=false;cv.classList.add('arrastando')}
    else if(ids.length===2){var a=toques[ids[0]],b=toques[ids[1]];pinca={d:Math.hypot(a[0]-b[0],a[1]-b[1]),e:escala};arrasto=null;moveu=true}
  });
  cv.addEventListener('pointermove',function(e){
    if(!toques[e.pointerId])return;var r=cv.getBoundingClientRect();
    toques[e.pointerId]=[e.clientX-r.left,e.clientY-r.top];
    var ids=Object.keys(toques);
    if(pinca&&ids.length===2){
      var a=toques[ids[0]],b=toques[ids[1]],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
      var mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,antes=telaParaMapa(mx,my);
      escala=pinca.e*d/pinca.d;limitar();var dep=telaParaMapa(mx,my);cx+=antes[0]-dep[0];cy+=antes[1]-dep[1];limitar();desenhar();
    }else if(arrasto){
      var p=toques[e.pointerId],dx=p[0]-arrasto.x,dy=p[1]-arrasto.y;
      if(Math.abs(dx)+Math.abs(dy)>5)moveu=true;
      if(moveu){cx=arrasto.cx-dx/escala;cy=arrasto.cy-dy/escala;limitar();desenhar()}
    }
  });
  function soltar(e){
    if(!toques[e.pointerId])return;
    var p=toques[e.pointerId];delete toques[e.pointerId];
    var resto=Object.keys(toques).length;
    if(resto===0){cv.classList.remove('arrastando');if(arrasto&&!moveu&&e.type==='pointerup')abrirPop(p[0],p[1]);arrasto=null;pinca=null}
    else if(resto===1){pinca=null;var id=Object.keys(toques)[0];arrasto={x:toques[id][0],y:toques[id][1],cx:cx,cy:cy}}
  }
  cv.addEventListener('pointerup',soltar);cv.addEventListener('pointercancel',soltar);
  cv.addEventListener('dblclick',function(e){var r=cv.getBoundingClientRect();zoomEm(2,e.clientX-r.left,e.clientY-r.top)});
  [].forEach.call(mapaEl.querySelectorAll('[data-zoom]'),function(b){b.addEventListener('click',function(){zoomEm(+b.dataset.zoom>0?1.5:1/1.5,larg/2,alt/2)})});
  window.addEventListener('resize',function(){if(iniciado){medir();desenhar()}});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&pop.classList.contains('on'))fecharPop()});

  // ---------- iniciar quando a página abre ----------
  function iniciar(){
    if(location.hash!=='#pve-mapa')return;
    requestAnimationFrame(function(){medir();desenhar()});
    if(iniciado)return;iniciado=true;
    montarAndares();imgAndar(andar);
    fetch('mapa/monstros.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
      dados=d;nomes=Object.keys(d.m).filter(function(n){return /^[A-Z]/.test(n)}).sort(function(a,b){return a.localeCompare(b)});nomes.forEach(function(n){d.m[n].forEach(function(ar){(porAndar[ar[2]]=porAndar[ar[2]]||[]).push([n,ar])})});
      montarLista();desenhar();
    }).catch(function(){lista.innerHTML='<p class="mm-vazio">Não deu pra carregar a lista de monstros. Atualize a página.</p>'});
  }
  window.addEventListener('hashchange',iniciar);iniciar();
})();
