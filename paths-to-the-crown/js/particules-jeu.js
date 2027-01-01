/* Branche les particules des cartes (particules-cartes.js) sur le marché, sur PC et sur téléphone.
   Rien en Potato, ni quand les animations sont coupées : c'est le module qui le vérifie. */
(function (F) {
  'use strict';
  var P = F.Particules, page = null; if (!P) return;
  P.suivre(document.getElementById('market'));
  // la page du téléphone n'existe qu'une fois la partie ouverte
  function tel() { if (page) return; page = document.getElementById('telPage'); if (page) P.suivre(page); }
  tel(); var g = document.getElementById('game'); if (!page && g && window.MutationObserver) { var o = new MutationObserver(function () { tel(); if (page) o.disconnect(); }); o.observe(g, { childList: true }); }
  // avant que le jeu ne redessine le marché : d'où l'écoute en phase de capture
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-buy]'), c = b && !b.disabled && b.closest('.fc,.grande,.tl-grande'); if (c) P.elan(c);
    if (e.target.closest && e.target.closest('[data-setanim],[data-setqual],#animBtn,[data-gq-ok]')) setTimeout(P.change, 60);
  }, true);
})(window.FOF = window.FOF || {});
