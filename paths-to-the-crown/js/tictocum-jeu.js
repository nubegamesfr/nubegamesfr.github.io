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
  function partie() { return F.currentNet && F.currentNet(); }
  function joueurs() { var n = partie(), s = F.currentState && F.currentState(); if (!n || !s) return []; var moi = n.seatIndex(); return s.players.filter(function (p) { return !p.bot && p.id !== moi; }).map(function (p) { return { id: p.id, nom: F.filtrer(p.name) }; }); }
  // un meme voyage par le tchat du salon : rien de nouveau n'est demande au serveur. Le reglage de chacun est respecte chez lui.
  function envoyer(ids, meme) { var n = partie(); return n && F.chatSend ? F.chatSend(n, '§ttm:' + [].concat(ids).join(',') + ':' + meme) : Promise.reject(new Error('hors ligne')); }
  function bouton() { document.documentElement.classList.toggle('sans-ttm', !T.reglages().fil); } // coupe dans les reglages : le bouton disparait
  function monter() { if (pret) return; pret = true; T.monter({ base: 'tictocum/', langue: en ? 'en' : 'fr', occupe: occupe, joueurs: joueurs, envoyer: envoyer, surRegler: bouton, surTour: function (h) { return !!F.AppelTour && F.AppelTour.voir('ttm', h); }, finTour: function () { var o = !!F.AppelTour && F.AppelTour.ouvert; if (o) F.AppelTour.retirer('ttm'); return o; }, surFermer: function () { if (F.AppelTour) F.AppelTour.retirer('ttm'); if (F.rerender && F.myTurn && F.myTurn()) F.rerender(); }, age: F.Acces.age }); } // les j'aime de tous passent par tictocum/votes.js
  // vrai : ce message est un meme, le tchat ne l'affiche pas. Les vieux messages relus en arrivant dans la partie ne se rejouent pas
  F.memeDuTchat = function (r, n) {
    var m = F.memeEnvoye(r.msg); if (!m) return false;
    var neuf = F.memeDuTchat.code === n.code && Date.now() - F.memeDuTchat.depuis > 2000;
    if (neuf && F.Acces.peut('ttm') && !F.masque(r) && m[1].split(',').indexOf(String(n.seatIndex())) >= 0 && r.cid !== n.cid) { monter(); T.recevoir({ de: r.name, meme: m[2] }); } return true;
  };
  setInterval(function () { var n = partie(), c = n ? n.code : null; if (F.memeDuTchat.code !== c) { F.memeDuTchat.code = c; F.memeDuTchat.depuis = Date.now(); } }, 500);
  F.reglerTicTocum = function (z) { monter(); T.reglage(z); };
  try { if ((JSON.parse(localStorage.getItem('fof-ttm-reglages')) || {}).fil === false) document.documentElement.classList.add('sans-ttm'); } catch (e) {}
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ttouvre],[data-mjouvre]'); if (!b) return;
    if (b.hasAttribute('data-mjouvre')) { if (pret) T.fermer(); return; }
    F.Acces.ttm(function () { monter(); if (T.ouvert()) T.fermer(); else T.ouvrir(); });
  });
})(window.FOF);
