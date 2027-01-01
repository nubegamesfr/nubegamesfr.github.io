/* Le lien entre le jeu et TicTocum (dossier tictocum/, livré tel quel). Ne lit que l'affichage, n'agit jamais sur la partie. */
(function (F) {
  'use strict';
  if (!F.TicTocum) return;
  var en = document.documentElement.lang === 'en', T = F.TicTocum, pret = false;
  function vu(id) { var e = document.getElementById(id); return !!e && !e.hidden && !!e.firstElementChild; }
  function occupe() {
    if ((F.combatOuvert && F.combatOuvert()) || vu('modal') || vu('bugModal')) return 'bataille';
    var g = document.getElementById('game'); if (!g || g.hidden) return 'bataille';
    return g.dataset.phase && !g.classList.contains('attend') ? 'tour' : '';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ttouvre],[data-mjouvre]'); if (!b) return;
    if (b.hasAttribute('data-mjouvre')) { if (pret) T.fermer(); return; }
    if (!pret) { pret = true; T.monter({ base: 'tictocum/', langue: en ? 'en' : 'fr', occupe: occupe }); }
    if (T.ouvert()) T.fermer(); else T.ouvrir();
  });
})(window.FOF);
