/* ===== Chat do BNH (24/12): bnhsz.com.br/chat/ =====
   Junta o chat da Twitch, o da Kick e os eventos. As mensagens chegam por /api/chat/aovivo
   (servidor/chat-unificado.mjs), uma conexão que fica aberta. Só o admin do site entra.
   ?ver=chat ou ?ver=eventos mostra só uma das partes (dois painéis separados no OBS).
   Botão Janelas: abre as partes em janelas separadas, normais (window.open) ou sempre por cima
   (Document Picture-in-Picture, igual ao Fast Hands); as duas abrem esta mesma página com &janela=1. */
(function(){
  var SUPABASE_URL='https://gsjecjeozodbcxontbsr.supabase.co';
  var SUPABASE_KEY='sb_publishable_owJ1aRu5gNC-ck2hW4EbCw_2Cro075_'; // chave pública, a mesma do site
  var MAX=400;
  var $=function(id){return document.getElementById(id)};
  var app=$('app'),chat=$('chat'),listaEv=$('eventos'),descer=$('descer');

  // ---------- preferências (ficam no navegador) ----------
  var pref={filtro:'todos',letra:15,twitch:true,kick:true,larg:360,semEv:[],jan:{}}; // semEv = eventos escondidos; jan = tamanho e lugar de cada janela
  function lido(){try{return JSON.parse(localStorage.getItem('bnh-chat')||'{}')||{}}catch(e){return {}}}
  Object.assign(pref,lido());
  // grava só o que mudou: com várias janelas abertas, uma não desfaz a escolha da outra
  function guardar(){var p=lido();[].forEach.call(arguments,function(k){p[k]=pref[k]});try{localStorage.setItem('bnh-chat',JSON.stringify(p))}catch(e){}}
  function marcar(seletor,dado,valor){document.querySelectorAll(seletor).forEach(function(b){b.setAttribute('aria-pressed',b.dataset[dado]===valor)})}
  function aplicar(){
    app.dataset.filtro=pref.filtro;marcar('[data-filtro].bt','filtro',pref.filtro);
    document.documentElement.style.setProperty('--letra',pref.letra+'px');
    document.querySelectorAll('[data-para]').forEach(function(b){b.setAttribute('aria-pressed',!!pref[b.dataset.para])});
    if(colado)irFim();
  }
  document.querySelectorAll('.bt[data-filtro]').forEach(function(b){b.addEventListener('click',function(){pref.filtro=b.dataset.filtro;guardar('filtro');aplicar();irFim()})});
  document.querySelectorAll('[data-para]').forEach(function(b){b.addEventListener('click',function(){pref[b.dataset.para]=!pref[b.dataset.para];guardar(b.dataset.para);aplicar()})});
  function letra(n){pref.letra=Math.max(12,Math.min(28,pref.letra+n));guardar('letra');aplicar()}
  $('menor').addEventListener('click',function(){letra(-1)});
  $('maior').addEventListener('click',function(){letra(1)});

  // ---------- abas (janela estreita) ----------
  var busca=new URLSearchParams(location.search),so=busca.get('ver'),naJanela=busca.get('janela')==='1';
  if(naJanela)app.dataset.janela='1';
  if(so==='chat'||so==='eventos')app.dataset.so=so;
  var evNovos=0;
  function aba(n){
    app.dataset.aba=n;marcar('[data-aba].bt','aba',n);
    if(n==='eventos'){evNovos=0;$('novos-ev').hidden=true}else if(colado)irFim();
  }
  document.querySelectorAll('.bt[data-aba]').forEach(function(b){b.addEventListener('click',function(){aba(b.dataset.aba)})});

  // ---------- divisa entre o chat e os eventos: arrastar (ou setas do teclado) muda a largura ----------
  var divisa=$('divisa');
  function largura(px){
    pref.larg=Math.round(Math.max(180,Math.min(innerWidth-260,px)));
    document.documentElement.style.setProperty('--larg-ev',pref.larg+'px');divisa.setAttribute('aria-valuenow',pref.larg);
  }
  document.documentElement.style.setProperty('--larg-ev',pref.larg+'px');
  divisa.addEventListener('pointerdown',function(e){e.preventDefault();divisa.setPointerCapture(e.pointerId);divisa.classList.add('puxando')});
  divisa.addEventListener('pointermove',function(e){if(divisa.classList.contains('puxando'))largura(innerWidth-e.clientX-3)});
  divisa.addEventListener('lostpointercapture',function(){divisa.classList.remove('puxando');guardar('larg')});
  divisa.addEventListener('keydown',function(e){var d={ArrowLeft:20,ArrowRight:-20}[e.key];if(d){e.preventDefault();largura(pref.larg+d);guardar('larg')}});

  // ---------- janelas separadas ----------
  var TAM={chat:[420,700],eventos:[360,600],tudo:[900,650]};
  function endereco(v){return '/chat/?janela=1'+(v==='tudo'?'':'&ver='+v)}
  function porCima(v){
    // só existe uma janela por cima no navegador: abrir outra troca a que estava
    return window.documentPictureInPicture.requestWindow({width:TAM[v][0],height:TAM[v][1]}).then(function(w){
      var d=w.document,f=d.createElement('iframe');
      d.title='Chat do BNH';d.body.style.cssText='margin:0;background:#140c18;overflow:hidden';
      f.src=endereco(v);f.title='Chat do BNH';f.style.cssText='display:block;border:0;width:100vw;height:100vh';d.body.appendChild(f);
    });
  }
  function normal(v){
    var j=lido().jan&&lido().jan[v]||{w:TAM[v][0],h:TAM[v][1]};
    var w=window.open(endereco(v),'bnh-chat-'+v,'popup,width='+j.w+',height='+j.h+(j.x!=null?',left='+j.x+',top='+j.y:''));
    if(!w)throw new Error('bloqueada');
    w.focus();
  }
  if(!('documentPictureInPicture' in window)){document.querySelectorAll('[data-cima]').forEach(function(b){b.hidden=true});$('nota-cima').hidden=true}
  document.querySelectorAll('[data-abrir]').forEach(function(b){b.addEventListener('click',function(){
    var v=b.dataset.abrir;$('jan-erro').hidden=true;
    new Promise(function(ok){ok('cima' in b.dataset?porCima(v):normal(v))}).then(function(){$('janelas').hidePopover()},function(){$('jan-erro').hidden=false});
  })});
  // a janela normal lembra o tamanho e o lugar para a próxima vez
  // (a janela 'bnh-chat' é a que o botão do painel Admin abre: 17b-admin-painel.js)
  var qual=naJanela?so||'tudo':window.name==='bnh-chat'?'principal':'';
  if(qual&&window.top===window)window.addEventListener('pagehide',function(){
    pref.jan=Object.assign({},lido().jan);pref.jan[qual]={w:innerWidth,h:innerHeight,x:screenX,y:screenY};guardar('jan');
  });

  // instalar como aplicativo: o navegador avisa quando dá (não avisa se já estiver instalado)
  var convite=null;
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();convite=e;$('instalar').hidden=naJanela});
  window.addEventListener('appinstalled',function(){$('instalar').hidden=true});
  $('instalar').addEventListener('click',function(){if(convite){convite.prompt();convite=null;$('instalar').hidden=true}});

  // ---------- quais eventos aparecem (vale para todas as janelas abertas) ----------
  function evFora(e){return pref.semEv.indexOf(e.tipo)>=0||pref.semEv.indexOf(e.plat)>=0}
  function filtrarEv(){
    document.querySelectorAll('[data-ev]').forEach(function(c){c.checked=pref.semEv.indexOf(c.dataset.ev)<0});
    [].forEach.call(listaEv.querySelectorAll('.ev'),function(li){li.classList.toggle('fora',evFora(li.dataset))});
  }
  document.querySelectorAll('[data-ev]').forEach(function(c){c.addEventListener('change',function(){
    pref.semEv=pref.semEv.filter(function(x){return x!==c.dataset.ev});if(!c.checked)pref.semEv.push(c.dataset.ev);
    guardar('semEv');filtrarEv();
  })});
  window.addEventListener('storage',function(e){if(e.key==='bnh-chat'){pref.semEv=lido().semEv||[];filtrarEv()}});

  // ---------- rolagem: segue o chat, mas para se você subir pra ler ----------
  var colado=true,naoLidas=0;
  function irFim(){colado=true;naoLidas=0;descer.hidden=true;chat.scrollTop=chat.scrollHeight}
  chat.addEventListener('scroll',function(){
    if(!chat.clientHeight)return; // escondido em outra aba
    colado=chat.scrollHeight-chat.scrollTop-chat.clientHeight<40;
    if(colado){naoLidas=0;descer.hidden=true}
  });
  descer.addEventListener('click',irFim);
  new ResizeObserver(function(){if(colado)irFim()}).observe(chat);
  chat.addEventListener('load',function(){if(colado)irFim()},true); // emote carregou e empurrou a linha

  // ---------- desenhar ----------
  function el(tag,classe,texto){var e=document.createElement(tag);if(classe)e.className=classe;if(texto!=null)e.textContent=texto;return e}
  function icone(plat){
    var s=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS('http://www.w3.org/2000/svg','use');
    u.setAttribute('href','#i-'+plat);s.setAttribute('role','img');s.setAttribute('aria-label',plat==='kick'?'Kick':'Twitch');s.appendChild(u);return s;
  }
  function hora(ms,comDia){
    var d=new Date(ms),h=d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
    return comDia&&d.toDateString()!==new Date().toDateString()?d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' '+h:h;
  }
  // cor do nome: clareia as cores escuras, que sumiriam no fundo
  function cor(c,nome){
    var m=/^#([0-9a-f]{6})$/i.exec(c||'');
    if(!m){var s=0;for(var i=0;i<nome.length;i++)s=(s*31+nome.charCodeAt(i))%360;return 'hsl('+s+' 80% 74%)'}
    var n=parseInt(m[1],16),r=[n>>16,n>>8&255,n&255],luz=function(){return .299*r[0]+.587*r[1]+.114*r[2]};
    for(var k=0;k<8&&luz()<135;k++)r=r.map(function(x){return Math.round(x+(255-x)*.2)});
    return 'rgb('+r.join(',')+')';
  }
  function comLinks(alvo,texto){
    texto.split(/(https?:\/\/[^\s]+)/).forEach(function(t,i){
      if(!t)return;
      if(i%2){var a=el('a','',t);a.href=t;a.target='_blank';a.rel='noopener noreferrer';alvo.appendChild(a)}
      else alvo.appendChild(document.createTextNode(t));
    });
  }
  var SELO={dono:'BNH',mod:'MOD',vip:'VIP',sub:'SUB',og:'OG'};
  var msgs=new Map(); // id -> {m, li}
  function tirarVazio(caixa){var v=caixa.querySelector('.vazio');if(v)v.remove()}
  function riscar(x){x.li.classList.add('apagada');x.li.title='Mensagem apagada'}
  function mensagem(m){
    if(msgs.has(m.id))return;
    tirarVazio(chat);
    var li=el('div','msg '+m.plat);
    li.appendChild(icone(m.plat));
    li.appendChild(el('time','',hora(m.em)));
    if(m.primeira)li.appendChild(el('span','selo nova','1ª mensagem'));
    (m.selos||[]).forEach(function(s){li.appendChild(el('span','selo '+s,SELO[s]||s))});
    var n=el('span','nome',m.nome);n.style.color=cor(m.cor,m.nome);li.appendChild(n);
    li.appendChild(document.createTextNode(': '));
    var c=el('span','corpo'),inteiro='';
    m.partes.forEach(function(p){
      if(p[0]==='e'){var i=el('img');i.alt=i.title=p[2];i.src=p[1];c.appendChild(i)}
      else{comLinks(c,p[1]);inteiro+=p[1]}
    });
    if(m.resposta)li.insertBefore(el('span','resp','respondendo a '+m.resposta),li.firstChild);
    li.appendChild(c);
    if(m.destaque)li.classList.add('destaque');
    if(/(^|[^\w])@?(bnh|bnhsz)(?!\w)/i.test(inteiro)&&(m.selos||[]).indexOf('dono')<0)li.classList.add('chamou');
    var x={m:m,li:li};
    if(m.apagada)riscar(x);
    msgs.set(m.id,x);chat.appendChild(li);
    if(msgs.size>MAX&&colado){var v=msgs.entries().next().value;v[1].li.remove();msgs.delete(v[0])}
    if(colado)irFim();
    else if(pref.filtro==='todos'||pref.filtro===m.plat){naoLidas++;descer.textContent=naoLidas===1?'1 mensagem nova':naoLidas+' mensagens novas';descer.hidden=false}
  }
  function apagar(a){msgs.forEach(function(x){if(x.m.plat===a.plat&&(a.tudo||a.id===x.m.id||(a.uid&&a.uid===x.m.uid)))riscar(x)})}

  function qtd(n,um,varios){return Number(n).toLocaleString('pt-BR')+' '+(Number(n)===1?um:varios)}
  function frase(e){
    var plano=e.plano?' ('+e.plano+')':'';
    switch(e.tipo){
      case 'seguiu':return ' seguiu o canal';
      case 'sub':return ' virou sub'+plano;
      case 'resub':return ' renovou o sub'+plano+(e.n>1?': '+e.n+' meses':'');
      case 'presente':return e.para?' deu um sub de presente para '+e.para+plano:' deu '+qtd(e.n,'sub','subs')+' de presente'+plano;
      case 'bits':return ' mandou '+qtd(e.n,'bit','bits');
      case 'kicks':return ' mandou '+qtd(e.n,'Kick','Kicks');
      case 'raid':return (e.plat==='kick'?' mandou o host com ':' chegou de raid com ')+qtd(e.n,'pessoa','pessoas');
      case 'resgate':return ' resgatou '+e.premio+(e.n?' ('+qtd(e.n,'ponto','pontos')+')':'');
    }
    return '';
  }
  var evs=new Set();
  function evento(e,novo){
    if(evs.has(e.id))return;
    evs.add(e.id);tirarVazio(listaEv);
    var li=el('div','ev '+e.plat+(/^(seguiu|resgate)$/.test(e.tipo)?'':' forte')+(novo?' novo':''));
    li.dataset.tipo=e.tipo;li.dataset.plat=e.plat;if(evFora(e))li.classList.add('fora');
    li.appendChild(icone(e.plat));
    var t=el('span');t.appendChild(el('b','',e.nome));t.appendChild(document.createTextNode(frase(e)));li.appendChild(t);
    li.appendChild(el('time','',hora(e.em,true)));
    if(e.texto)li.appendChild(el('q','',e.texto));
    listaEv.insertBefore(li,listaEv.firstChild); // o mais novo fica em cima
    while(listaEv.children.length>300)listaEv.lastChild.remove();
    if(novo&&app.dataset.aba!=='eventos'&&!evFora(e)){evNovos++;$('novos-ev').textContent=evNovos;$('novos-ev').hidden=false}
  }
  function estado(s){
    ['twitch','kick'].forEach(function(p){
      var c=$('pl-'+p),x=s[p];
      c.querySelector('b').textContent=x.aoVivo?x.espectadores.toLocaleString('pt-BR'):'offline';
      c.querySelector('small').textContent=x.chat?'':'chat desconectado';
      c.title=x.aoVivo?'Pessoas assistindo agora':'';
    });
    $('autorizar').hidden=!s.faltaAutorizarTwitch;
  }

  // ---------- login ----------
  function porta(texto,botao){app.hidden=true;$('porta').hidden=false;$('porta-txt').textContent=texto;$('porta-bt').hidden=!botao;if(botao)$('porta-bt').textContent=botao}
  if(!window.supabase){porta('Não deu para carregar a página. Recarregue daqui a pouco.');return}
  var sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  $('porta-bt').addEventListener('click',function(){
    // se a Twitch devolver para a página inicial do site, ela manda de volta pra cá (03-level-e-hunts.js)
    try{sessionStorage.setItem('bnh-voltar-chat',String(Date.now()))}catch(e){}
    sb.auth.signOut({scope:'local'}).catch(function(){}).then(function(){
      return sb.auth.signInWithOAuth({provider:'twitch',options:{redirectTo:location.origin+'/chat/'+location.search}});
    }).then(function(r){if(r&&r.error)porta('Não deu para abrir a Twitch. Tente de novo.','Entrar com a Twitch')});
  });
  function chave(){return sb.auth.getSession().then(function(r){return r.data&&r.data.session?r.data.session.access_token:null})}

  // ---------- conexão que fica aberta ----------
  var tentativas=0;
  function receber(tipo,d){
    if(tipo==='inicio'){d.mensagens.forEach(mensagem);d.eventos.forEach(function(e){evento(e,evs.size>0&&jaAbriu)});estado(d.estado);jaAbriu=true}
    else if(tipo==='mensagem')mensagem(d);
    else if(tipo==='evento')evento(d,true);
    else if(tipo==='apagar')apagar(d);
    else if(tipo==='estado')estado(d);
  }
  var jaAbriu=false;
  function ligar(){
    var corte=new AbortController(),cao;
    function vivo(){clearTimeout(cao);cao=setTimeout(function(){corte.abort()},30000)} // o servidor dá sinal de 10 em 10 s
    chave().then(function(k){
      if(!k){porta('Entre com a sua conta para abrir o chat.','Entrar com a Twitch');return}
      vivo();
      return fetch('/api/chat/aovivo',{headers:{Authorization:'Bearer '+k},cache:'no-store',signal:corte.signal}).then(function(r){
        if(r.status===403){clearTimeout(cao);porta('Esta página é só do BNH. Se você é o BNH, entre com a conta do canal.','Entrar com outra conta');return}
        if(!r.ok||!r.body)throw new Error('http '+r.status);
        $('porta').hidden=true;app.hidden=false;$('queda').hidden=true;tentativas=0;
        var leitor=r.body.getReader(),txt=new TextDecoder(),resto='';
        return (function ler(){
          return leitor.read().then(function(p){
            if(p.done)throw new Error('fechou');
            vivo();
            resto+=txt.decode(p.value,{stream:true});
            var blocos=resto.split('\n\n');resto=blocos.pop();
            blocos.forEach(function(b){var m=/^event: (.+)\ndata: ([\s\S]+)$/.exec(b);if(m)receber(m[1],JSON.parse(m[2]))});
            return ler();
          });
        })();
      });
    }).catch(function(){
      clearTimeout(cao);corte.abort();tentativas++;
      if(app.hidden)porta('Sem conexão com o site. Tentando de novo…');else $('queda').hidden=false;
      setTimeout(ligar,Math.min(15000,1000*tentativas));
    });
  }

  // ---------- escrever ----------
  var enviando=false;
  function erro(t){$('erro').textContent=t;$('erro').hidden=!t}
  $('form').addEventListener('submit',function(ev){
    ev.preventDefault();
    var campo=$('texto'),t=campo.value.trim();
    if(!t||enviando)return;
    if(!pref.twitch&&!pref.kick){erro('Marque Twitch, Kick ou os dois para mandar a mensagem.');return}
    enviando=true;$('enviar').disabled=true;erro('');
    chave().then(function(k){
      return fetch('/api/chat/enviar',{method:'POST',headers:{Authorization:'Bearer '+k,'Content-Type':'application/json'},body:JSON.stringify({texto:t,twitch:pref.twitch,kick:pref.kick})});
    }).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.erro);return j})}).then(function(j){
      var ruins=Object.keys(j.erros).map(function(p){return p==='kick'?'Kick':'Twitch'});
      var foiEmAlgum=ruins.length<(pref.twitch?1:0)+(pref.kick?1:0);
      if(foiEmAlgum&&campo.value.trim()===t)campo.value='';
      if(ruins.length)erro('A mensagem não foi para a '+ruins.join(' nem para a ')+'.');
      irFim();
    }).catch(function(e){erro(e&&e.message&&!/fetch|JSON/i.test(e.message)?e.message:'Não deu para mandar. Tente de novo.')}).then(function(){enviando=false;$('enviar').disabled=false;campo.focus()});
  });

  aplicar();filtrarEv();aba(so==='eventos'?'eventos':'chat');ligar();
})();
