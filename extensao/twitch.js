// Roda nas páginas da Twitch: confere se a live do BNH está aberta e tocando.
(function () {
  const CANAL = 'bnhsz';
  function ehLiveDoBnh() {
    const h = location.hostname, p = location.pathname.toLowerCase().replace(/\/+$/, '');
    if (h === 'www.twitch.tv') return p === '/' + CANAL;
    if (h === 'player.twitch.tv') return (new URLSearchParams(location.search).get('channel') || '').toLowerCase() === CANAL;
    return false;
  }
  function tocando() {
    const v = document.querySelector('video');
    return !!v && !v.paused && !v.ended && v.readyState >= 2;
  }
  setInterval(() => {
    if (!ehLiveDoBnh() || !tocando()) return;
    try { chrome.runtime.sendMessage({ tipo: 'tocando' }); } catch (e) { /* extensão foi atualizada, recarregue a página */ }
  }, 30000);
})();
