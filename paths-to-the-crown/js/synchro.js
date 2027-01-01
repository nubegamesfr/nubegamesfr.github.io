/* Paths to the Crown - musique commune d'une partie en ligne. Aucun son ne voyage : chaque appareil calcule où en est le morceau.
   1. une heure commune, celle du serveur, lue dans l'en-tête Date des réponses que le salon reçoit déjà ;
   2. un départ commun et un ordre des morceaux tiré de ce départ, portés par l'état de la partie (state.mus).
   Le lecteur (music.js) demande ici quel morceau joue et à quelle seconde. Le même fichier sert en français et en anglais. */
(function (FOF) {
  'use strict';
  /* ---------- heure commune ----------
     Date ne donne que la seconde entière. Chaque réponse encadre pourtant l'écart : l'heure lue est tombée entre l'envoi et la réception.
     En croisant ces encadrements, l'écart se resserre à quelques centièmes. d = heure du serveur moins heure d'ici, en ms. */
  var bas = -Infinity, haut = Infinity, vu = 0, repere = null, sondes = 0, trajet = 1000;
  function glisse() { return Date.now() - performance.now(); }   // change si l'horloge de l'appareil est remise à l'heure, ou après une veille
  function note(date, envoi, recu) {
    var D = Date.parse(date); if (!D) return;
    if (repere !== null && Math.abs(glisse() - repere) > 150) { bas = -Infinity; haut = Infinity; sondes = 0; }
    trajet = Math.min(trajet, recu - envoi); repere = glisse(); var age = vu ? (recu - vu) * 5e-5 : 0; vu = recu; bas -= age; haut += age;   // deux horloges dérivent un peu
    var b = D - recu, h = D + 1000 - envoi; if (b > haut || h < bas) { bas = b; haut = h; } else { bas = Math.max(bas, b); haut = Math.min(haut, h); }
  }
  function ecart() { return haut - bas < 1e5 ? (bas + haut) / 2 : 0; }
  function heure() { return (Date.now() + ecart()) / 1000; }
  // quelques petites lectures du salon, chacune envoyée pour arriver quand la seconde du serveur devrait changer : c'est ce qui resserre le plus vite.
  // On s'arrête quand l'encadrement ne dépasse plus guère l'aller-retour du réseau : il ne peut pas faire mieux.
  function regler(lire) {
    if (sondes >= 14) return; sondes++;
    var d = 0; if (haut - bas < 1e5) { d = 1000 - (((Date.now() + ecart()) % 1000) + 1000) % 1000 - trajet / 2; if (d < 20) d += 1000; }
    setTimeout(function () { var fin = function () { if (haut - bas > Math.max(50, trajet * 1.3)) regler(lire); }; lire().then(fin, fin); }, d);
  }
  FOF.horloge = { note: note, heure: heure, regler: regler, marge: function () { return (haut - bas) / 2; }, ecart: ecart };

  /* ---------- la suite des morceaux ---------- */
  // durées mesurées des fichiers de music/, en secondes. Un morceau absent d'ici coupe la synchronisation, sans rien casser d'autre.
  var DUREES = { 'village-ambiance': 374.36, 'eidolon': 187.638, 'last-and-first-light': 463.856, 'recercada-primera': 95.138, 'recercada-segunda': 84.506 };
  var suite = null;
  function hasard(g) { return function () { g = (g + 0x6D2B79F5) | 0; var t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // mêmes règles que le lecteur : jamais deux fois le même, jamais les deux Recercada de suite, les moins entendus d'abord
  function prolonger(s) {
    var av = s.l.length ? s.l[s.l.length - 1] : null, L = s.L, l = L.filter(function (m) { return !av || m !== av.m && !(m.r && av.m.r); }); if (!l.length) l = L;
    var min = Math.min.apply(null, l.map(function (m) { return s.n[m.f] || 0; })); l = l.filter(function (m) { return (s.n[m.f] || 0) === min; });
    var m = l[s.h() * l.length | 0]; s.n[m.f] = (s.n[m.f] || 0) + 1; s.l.push({ m: m, n: s.l.length, debut: av ? av.fin - s.fondu : 0, fin: (av ? av.fin - s.fondu : 0) + DUREES[m.f] });
  }
  // la partie en ligne en cours, ou null (partie sur un seul écran, partie finie)
  function partie() {
    var net = FOF.currentNet && FOF.currentNet(), st = net && FOF.currentState(); if (!st || st.winner || !st.t0) return null;
    // sans signature (hôte resté sur une ancienne version) : le départ est l'heure de création, un jour plus tôt pour ne jamais tomber avant le début
    var o = st.mus && st.mus.o; return { cle: st.t0, o: o || st.t0 / 1000 - 86400, moi: net.seatIndex(), st: st };
  }
  // le morceau commun du moment : { m, n : rang, zero : heure commune de sa première seconde, suivant }
  function morceau(L, fondu) {
    var p = partie(); if (!p || !L.every(function (m) { return DUREES[m.f]; })) return null;
    if (!suite || suite.cle !== p.cle || suite.o !== p.o) suite = { cle: p.cle, o: p.o, L: L, fondu: fondu, h: hasard(Math.floor(p.cle / 7) | 0), n: {}, l: [] };
    var x = Math.max(0, heure() - p.o), i = 0; while (suite.l.length < 2 || suite.l[suite.l.length - 2].debut <= x) prolonger(suite);
    for (i = suite.l.length - 1; i > 0 && suite.l[i].debut > x; i--);
    function un(e) { return { m: e.m, n: e.n, zero: p.o + e.debut, fin: p.o + e.fin }; }
    var r = un(suite.l[i]); r.suivant = un(suite.l[i + 1]); r.cle = p.cle; return r;
  }
  /* ---------- combats ----------
     Celui qui attaque entend la musique dès qu'il prépare son attaque. En attaquant, il écrit dans l'état quel morceau et depuis quand :
     le défenseur le rejoint au même endroit. */
  var ancre = null;
  function combat() {
    var p = partie(), c = p && p.st.mus && p.st.mus.c, k = p && p.st.lastCombat; if (!c || !k || c.p === p.moi || k.att !== c.p || k.def !== p.moi) return null;
    var t = heure() - c.z; return t > 0 && t < 180 ? c : null;
  }
  function jeCombats(f, zero) { var p = partie(); ancre = p && f ? { f: f, zero: zero, p: p.moi } : null; }   // zero() : mesuré au moment d'écrire, quand le son est bien lancé
  // appelé par net.js juste avant chaque écriture du salon
  function signer(patch) {
    var s = patch && patch.state; if (!s || typeof s !== 'object') return;
    if (patch.status === 'playing' && !s.mus && !(FOF.currentNet && FOF.currentNet())) s.mus = { o: Math.round(heure() * 1000) / 1000 };   // lancement de la partie
    if (ancre) { s.mus = s.mus || {}; s.mus.c = { f: ancre.f, z: Math.round(ancre.zero() * 1000) / 1000, p: ancre.p }; }
  }
  FOF.synchro = { partie: partie, morceau: morceau, combat: combat, jeCombats: jeCombats, signer: function (p) { try { signer(p); } catch (e) {} } };
})(window.FOF = window.FOF || {});
