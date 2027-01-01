/* Paths to the Crown - sons du salon : enregistrements choisis par le créateur (31/12/2026). lobby.js annonce les moments, ce fichier joue. */
(function (F) {
  'use strict';
  var mer = null, salle = null, k0 = 0, suite = 0, dernier = '', presse = false, DOS = 'lobby/';
  var TOUS = ['voile-2', 'coque-1', 'coque-2', 'coque-3', 'corde-1', 'corde-2', 'accostage', 'bougie-1', 'bougie-2', 'bougie-3', 'lancement', 'presser-C', 'presser-D', 'etendard-B1', 'etendard-B2', 'trinquer-B1', 'trinquer-B2', 'defier-B1', 'defier-B2'];
  function chemin(n) { return DOS + n; }
  function un(n, f) { F.son(DOS + n, f || 1); }
  function lun(a, b) { un(Math.random() < .5 ? a : b); }
  function deroule() { setTimeout(function () { lun('etendard-B1', 'etendard-B2'); }, 500); }
  function craque() { var l = TOUS.slice(1, 6).filter(function (n) { return n !== dernier; }); dernier = l[Math.random() * l.length | 0]; un(dernier); }
  function entrer() { if (!salle) salle = F.boucle(DOS + 'salle-boucle', 1, 32, 1.5); }
  function finMer(s) { if (mer) mer.arreter(s); mer = null; }
  // k = secondes depuis le début de la traversée, D = sa durée
  var M = {
    mer: function (k, D) {
      if (!mer) { mer = F.boucle(DOS + 'bateau-boucle', 1, 24, .4); k0 = 0; suite = 1.1 + Math.random() * .5; }
      if (k0 < .3 && k >= .3) un('voile-2');
      if (k >= suite && k < D - 1) { craque(); suite = k + 1.5 + Math.random() * 1.5; }
      if (k0 < D - .15 && k >= D - .15) un('accostage');
      k0 = k;
    },
    salle: function () { finMer(1.5); if (!salle) deroule(); entrer(); },
    ami: function () { un('accostage', .5); deroule(); },
    pret: function () { var i = 1 + (Math.random() * 3 | 0); un('bougie-' + i, i === 1 ? 1 : .6); },
    cor: function () { un(presse ? 'presser-D' : 'presser-C'); presse = true; },   // le cor la première fois, le tambour ensuite
    coupe: function () { lun('trinquer-B1', 'trinquer-B2'); },
    epees: function () { lun('defier-B1', 'defier-B2'); },
    depart: function () { un('lancement'); },
    fin: function () { presse = false; finMer(.5); if (salle) salle.arreter(1.2); salle = null; }
  };
  F.sonLobby = function (quoi, k, D) { try { if (F.musicScene) { if (quoi === 'mer') F.musicScene('bateau'); else if (quoi === 'salle') F.musicScene('table'); else if (quoi === 'fin' && document.getElementById('game').hidden) F.musicScene('bateau'); } if (F.boucle) M[quoi](k, D); } catch (e) {} };
  // chargés dès qu'on demande un salon, pour être là quand le bateau part
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-mode="create"],[data-mode="join"],[data-mode="vite"],[data-mode="local"],.lb-debut') && F.sonPret) { F.sonPret(TOUS.slice(0, 7).map(chemin), [DOS + 'bateau-boucle']); setTimeout(function () { F.sonPret(['etendard-B1', 'etendard-B2'].map(chemin), [DOS + 'salle-boucle']); }, 1200); setTimeout(function () { F.sonPret(TOUS.slice(7).map(chemin)); }, 3000); } }, true);
})(window.FOF = window.FOF || {});
