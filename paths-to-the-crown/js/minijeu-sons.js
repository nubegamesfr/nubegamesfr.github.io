/* Paths to the Crown - sons des mini-jeux : petits objets de table et de foire, enregistrés de près, secs.
   Enregistrements réels seulement. Se charge après minijeu.js et AVANT les fichiers mj*.js.
   Chaque mini-jeu garde son api.son(nom) : ici le nom devient le bon geste, propre à ce jeu.
   Volume et muet : ceux des bruitages (FOF.son). Les fichiers d'un jeu ne sont demandés qu'à sa première ouverture.
   Pause : tout se tait dès que l'hôte appelle instance.pause() ; FOF.MinijeuxSons.couper() fait la même chose à la main. */
(function (FOF) {
  'use strict';
  // geste -> force de chaque variante (fichier : assets/sons/minijeux/<geste>-<n>.mp3)
  var SONS = {
    'arc-bander': [0.187, 0.187, 0.187],
    'arc-tir': [0.333, 0.333, 0.333],
    'arc-cible': [0.419, 0.419, 0.419],
    'arc-coeur': [0.374, 0.374, 0.374],
    'blasons-peindre': [0.21, 0.21, 0.21, 0.21, 0.21],
    'blasons-revele': [0.374, 0.374, 0.374],
    'bouffon-force': [0.236, 0.236, 0.236],
    'bouffon-lance': [0.471, 0.471, 0.471],
    'bouffon-vent': [0.333, 0.333, 0.333],
    'bouffon-foin': [0.333, 0.333, 0.333],
    'bouffon-tente': [0.374, 0.374, 0.374],
    'bouffon-vache': [0.297, 0.297, 0.297],
    'bouffon-tonneau': [0.471, 0.471, 0.471],
    'bouffon-cochon': [0.297, 0.297, 0.297],
    'bouffon-boue': [0.471, 0.471, 0.471],
    'bouffon-corbeaux': [0.265, 0.265, 0.265],
    'bouffon-sol': [0.265, 0.265, 0.265],
    'bouffon-fin': [0.333, 0.333, 0.333],
    'chausse-faucher': [0.265, 0.265, 0.265, 0.265],
    'chausse-banniere': [0.333, 0.333, 0.333, 0.333],
    'chausse-oter': [0.21, 0.21, 0.21],
    'chausse-piege': [0.471, 0.471, 0.471],
    'macon-lacher': [0.259, 0.273, 0.243],
    'macon-pose': [0.374, 0.374, 0.374, 0.374],
    'macon-parfait': [0.419, 0.419, 0.419],
    'macon-casse': [0.374, 0.374, 0.374],
    'macon-rate': [0.471, 0.471, 0.471],
    'macon-palier': [0.333, 0.333],
    'moulin-poser': [0.478, 0.493, 0.633, 0.374],
    'moulin-choisir': [0.262, 0.292, 0.25],
    'moulin-prendre': [0.374, 0.374, 0.374],
    'tour-carte': [0.338, 0.46, 0.333, 0.333],
    'tour-serie': [0.333, 0.333, 0.333],
    'tour-choisir': [0.187, 0.187, 0.187],
    'tour-pioche': [0.333, 0.333, 0.333],
    'tour-reserve': [0.265, 0.265, 0.265],
    'tresor-glisser': [0.187, 0.187, 0.187],
    'tresor-fondre': [0.333, 0.333, 0.333, 0.333, 0.333],
    'tresor-gros': [0.419, 0.419, 0.419],
    'tresor-couronne': [0.471, 0.471, 0.471],
    'tresor-bloque': [0.374, 0.374],
    'tresor-annuler': [0.21, 0.21, 0.21],
    'fin-gagne': [0.471, 0.471, 0.471],
    'fin-perdu': [0.333, 0.333, 0.333],
    'fin-neutre': [0.236, 0.236, 0.236]
  };
  /* jeu -> nom reçu -> geste, ou [geste, retard en secondes], ou une liste de ceux-là. Les noms en anglais sont ceux des bruitages du jeu, déjà dans les fichiers. */
  var NOMS = {
    arc: { bander: 'arc-bander', relacher: [], tap: 'arc-tir', mallet: 'arc-cible', flag: [['arc-coeur', .12]], page: [['fin-neutre', .5]] },
    blasons: { tap: 'blasons-peindre', flag: [['blasons-revele', .05]] },
    bouffon: { tap: 'bouffon-force', mallet: 'bouffon-lance', vent: 'bouffon-vent', foin: 'bouffon-foin', tente: 'bouffon-tente', vache: 'bouffon-vache', tonneau: 'bouffon-tonneau', cochon: 'bouffon-cochon', boue: 'bouffon-boue', corbeaux: 'bouffon-corbeaux', sol: 'bouffon-sol', fin: [['bouffon-fin', .06]], flag: [['fin-gagne', .7]],
      drape: 'bouffon-foin', vaches: 'bouffon-vache', chevaux: 'bouffon-cochon', dip: 'bouffon-boue', corbeau: 'bouffon-corbeaux' },
    chausse: { tap: 'chausse-faucher', mallet: 'chausse-banniere', oter: 'chausse-oter', bad: [['chausse-piege', 0], ['fin-perdu', .45]], flag: [['chausse-faucher', 0], ['fin-gagne', .25]] },
    macon: { lacher: 'macon-lacher', mallet: 'macon-pose', coin: 'macon-parfait', parfait: 'macon-parfait', casse: [['macon-pose', 0], ['macon-casse', .07]], rate: 'macon-rate', page: [['macon-palier', .35]], flag: [['fin-gagne', 1]] },
    moulin: { mallet: 'moulin-poser', poser: 'moulin-poser', tap: 'moulin-choisir', prendre: 'moulin-prendre', flag: [['fin-gagne', .4]], bad: [['fin-perdu', .4]], page: [['fin-neutre', .4]] },
    tour: { tap: 'tour-choisir', card: 'tour-carte', coin: 'tour-serie', pioche: 'tour-pioche', reserve: 'tour-reserve', flag: [['fin-gagne', .3]], page: [['fin-perdu', .3]] },
    tresor: { glisser: 'tresor-glisser', coin: 'tresor-fondre', fondre: 'tresor-fondre', gros: 'tresor-gros', tap: 'tresor-annuler', flag: 'tresor-couronne', page: 'tresor-bloque' }
  };
  // un geste qui en remplace un autre : la corde tendue se tait quand la flèche part
  var COUPE = { 'arc-bander': ['arc-bander'], 'arc-tir': ['arc-bander'], 'bouffon-fin': ['bouffon-sol'] };
  var vivants = [], avant = {}, dernier = {};
  function arreter(garder) { vivants = vivants.filter(function (v) { if (garder && !garder(v)) return true; v.stop(); return false; }); }
  function geste(nom, retard) {
    var f = SONS[nom], t = Date.now(); if (!f || !FOF.son || t - (dernier[nom] || 0) < 70) return;
    dernier[nom] = t; vivants = vivants.filter(function (v) { return v.fin > t; });
    (COUPE[nom] || []).forEach(function (c) { arreter(function (v) { return v.nom === c; }); });
    if (vivants.length > 5) vivants.shift().stop();
    var n = Math.random() * f.length | 0; if (f.length > 1 && n === avant[nom]) n = (n + 1) % f.length; avant[nom] = n;
    vivants.push({ nom: nom, fin: t + 1800 + (retard || 0) * 1000, stop: retard ? FOF.son('minijeux/' + nom + '-' + (n + 1), f[n], retard, 0) : FOF.son('minijeux/' + nom + '-' + (n + 1), f[n]) });
  }
  function liste(q) { return typeof q === 'string' ? [[q, 0]] : q; }
  function son(jeu, nom) {
    var q = NOMS[jeu][nom]; if (!q || (FOF.sfxOn && !FOF.sfxOn())) return;
    if (nom === 'relacher') arreter(function (v) { return v.nom === 'arc-bander'; });
    liste(q).forEach(function (x) { geste(x[0], x[1]); });
  }
  function precharger(jeu) {
    var l = {}; Object.keys(NOMS[jeu]).forEach(function (n) { liste(NOMS[jeu][n]).forEach(function (x) { l[x[0]] = 1; }); });
    if (FOF.sonPret) FOF.sonPret([].concat.apply([], Object.keys(l).map(function (g) { return SONS[g].map(function (_, i) { return 'minijeux/' + g + '-' + (i + 1); }); })));
  }
  FOF.MinijeuxSons = { couper: function () { arreter(); }, noms: NOMS, jouer: son, gestes: SONS };
  var M = FOF.Minijeux, enregistrer = M && M.enregistrer; if (!enregistrer) return;
  M.enregistrer = function (def) {
    var creer = def.creer;
    if (NOMS[def.id]) def.creer = function (api) {
      var a = Object.create(api); a.son = function (n) { son(def.id, n); };
      var j = creer(a), pause = j.pause; j.pause = function () { var r = pause && pause.apply(j, arguments); arreter(); return r; };
      precharger(def.id); return j;
    };
    enregistrer(def);
  };
})(window.FOF = window.FOF || {});
