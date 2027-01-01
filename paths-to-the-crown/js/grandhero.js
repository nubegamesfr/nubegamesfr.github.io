/* Paths to the Crown - la fiche d'un dirigeant : toucher sa carte la montre en grand, rien d'autre. */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en', el = null, retour = null;
  function fermer() { if (!el) return; el.remove(); el = null; if (retour && retour.isConnected) retour.focus({ preventScroll: true }); }
  function ouvrir(k, b) {
    var a = F.heroArt(k); if (!a || el) return; retour = b; el = document.createElement('div'); el.className = 'grand-hero'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', F.LEADERS[k].name);
    el.innerHTML = '<figure><img src="' + a + '" alt=""><figcaption><b>' + F.esc(F.LEADERS[k].name) + '</b><span>' + F.esc(F.LEADERS[k].text) + '</span></figcaption></figure><button type="button">' + (EN ? 'Close' : 'Fermer') + '</button>';
    document.body.appendChild(el); el.querySelector('button').focus();
  }
  document.addEventListener('click', function (e) {
    if (el) { e.stopPropagation(); e.preventDefault(); return fermer(); }
    var b = e.target.closest && e.target.closest('[data-grandhero]'); if (b) { e.stopPropagation(); ouvrir(b.dataset.grandhero, b); }
  }, true);
  document.addEventListener('keydown', function (e) {
    if (el) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key === 'Tab') { e.stopPropagation(); e.preventDefault(); if (e.key !== 'Tab') fermer(); } return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.grandhero) { e.preventDefault(); e.stopPropagation(); ouvrir(e.target.dataset.grandhero, e.target); }
  }, true);
})(window.FOF = window.FOF || {});
