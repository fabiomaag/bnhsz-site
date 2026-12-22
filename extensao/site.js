// Roda no site bnhsz.com.br: liga a extensão à conta da pessoa (pra contar o tempo na Kick).
(function () {
  function contarEstado() {
    try {
      chrome.runtime.sendMessage({ tipo: 'estado' }, (r) => {
        window.postMessage({ tipo: 'bnh-extensao', instalada: true, conectado: !!(r && r.conectado), id: (r && r.id) || '', nome: (r && r.nome) || '' }, location.origin);
      });
    } catch (e) {}
  }
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data) return;
    if (e.data.tipo === 'bnh-conectar' && e.data.token) {
      chrome.runtime.sendMessage({ tipo: 'conectar', token: e.data.token, id: e.data.id, nome: e.data.nome }, () => contarEstado());
    } else if (e.data.tipo === 'bnh-pergunta') {
      contarEstado();
    }
  });
  contarEstado();
})();
