/* Paths to the Crown - bruitages : enregistrements réels seulement, aucun son synthétisé */
(function (FOF) {
  'use strict';
  var ctx = null, master = null, on = true, vol = 0.8;
  try { var pv = JSON.parse(localStorage.getItem('fof-music')); if (pv && typeof pv.sfx === 'number') vol = pv.sfx; } catch (e) {}
  on = vol > 0;
  FOF.sfxVolume = function (v) { vol = v; on = v > 0; regler(); };
  function regler() { if (master) master.gain.value = on ? vol * 1.5 : 0; if (on) boucles.forEach(function (b) { b.lancer(); }); }
  var boucles = [];
  function ac() {
    if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); master = ctx.createGain(); master.gain.value = vol * 1.5; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  /* Aucun son fabriqué par le code (demande du créateur, 31/12/2026). Seuls de vrais enregistrements sont joués, par FOF.son
     et FOF.sonVictoire. Un nom absent de cette liste reste silencieux, en attendant son enregistrement. */
  var S = {
    // le plateau en 3D joue lui-meme les bruits du chantier, cales sur l'animation ; ailleurs, un seul son
    build: function () { if (!(FOF.Plateau && FOF.Plateau.chantierSonore && FOF.Plateau.chantierSonore())) FOF.son('arrivee', 0.13); }
  };
  /* sons gardés par le créateur (31/12/2026) : moment -> [fichier, force]. Plusieurs fichiers : au hasard, jamais deux fois le même de suite. */
  var SONS = {
    coin: [['piece-1', .444], ['piece-3', .28]],
    coins: [['pieces-2', .362]],
    spend: [['payer-1', .28]],
    turn: [['tour-cloche', .314]],
    click: [['clic-a', .323], ['clic-a-2', .298], ['clic-a-3', .333]],
    select: [['clic-c', .391], ['clic-c-2', .383], ['clic-c-3', .387]],
    prise: [['carte-c', .275], ['carte-c-2', .283], ['carte-c-3', .309]],
    card: [['carte-b', .222], ['carte-b-2', .222], ['carte-b-3', .222]],
    etal: [['carte-a', .249], ['carte-a-2', .249], ['carte-a-3', .249]],
    move: [['deplacement-b', .355], ['deplacement-b-2', .345], ['deplacement-b-3', .346]],
    mallet: [['deplacement-c', .249], ['deplacement-c-2', .249], ['deplacement-c-3', .249]],
    dice3d: [['des-b', .395], ['des-b-2', .395], ['des-b-3', .395]],
    win: [['gagne-a', .395], ['gagne-a-2', .395], ['gagne-a-3', .395]],
    loss: [['perdu-c', .352], ['perdu-c-2', .352], ['perdu-c-3', .352]]
  };
  // prise = carte achetée ou réservée, card = posée ou défaussée, etal = marché ouvert ou carte retournée, mallet = bâtiment posé
  var PAREIL = { tap: 'select', page: 'click', bell: 'click', flag: 'click', magic: 'click', march: 'move', draw: 'etal' }, avant = {};
  function jouer(nom) {
    var l = SONS[nom], n = Math.random() * l.length | 0; if (l.length > 1 && n === avant[nom]) n = (n + 1) % l.length;
    avant[nom] = n; FOF.son(l[n][0], l[n][1]);
  }
  Object.keys(SONS).forEach(function (n) { S[n] = function () { jouer(n); }; });
  S.paiement = function () { jouer('spend'); setTimeout(function () { jouer('prise'); }, 180); };
  Object.keys(PAREIL).forEach(function (n) { S[n] = S[PAREIL[n]]; });
  var last = {};
  var UI = { march: 1, coins: 1, card: 1, spend: 1, paiement: 1 };   // après ceux-là, l'effet du même geste ne sonne pas une deuxième fois
  FOF.sfxLast = 0;
  /* v1.9.24 - sons de victoire (créateur, 08/10/2026), 5 s au plus, enregistrements CC0 de Freesound
     montés pour le jeu (détail dans CREDITS.md) : militaire = cri de guerre et boucliers, religieuse =
     chœur, diplomatique = trompette. Ils remplacent l'ancien arpège de victoire / défaite. Volume : celui
     des bruitages.
     v1.9.25 - remplacés par trois sons Pixabay choisis par le créateur (24/10/2026), 2,5 à 5 s :
     militaire = tambours, religieuse = cloche, diplomatique = lyre (détail dans CREDITS.md). */
  var VICT = { mil: 'victoire-militaire', rel: 'victoire-religieuse', dip: 'victoire-diplomatique' };
  FOF.sonVictoire = function (type) {
    var f = VICT[type]; if (!f || !on) return;
    try { var a = new Audio('assets/sons/' + f + '.mp3'); a.volume = Math.max(0, Math.min(1, vol)); var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  };
  /* bruits enregistres (fichiers), joues au meme volume que les bruitages. Rend une fonction qui arrete le son en douceur */
  var pris = {};
  FOF.son = function (nom, force) {
    if (!on || !ac()) return function () {};
    var g = ctx.createGain(), src = null, fini = false; g.gain.value = (force || 1) / 1.5; g.connect(master);
    charger(nom).then(function (b) { if (fini) return; src = ctx.createBufferSource(); src.buffer = b; src.connect(g); src.start(); }, function () { delete pris[nom]; });
    return function () { fini = true; try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04); if (src) src.stop(ctx.currentTime + 0.25); } catch (e) {} };
  };
  function charger(nom, leger) {
    if (pris[nom]) return pris[nom];
    // les longues boucles sont gardées en 24 kHz : moitié moins de mémoire, sans différence à ce volume
    var C = leger && window.OfflineAudioContext ? new OfflineAudioContext(2, 1, 24000) : ctx;
    pris[nom] = fetch('assets/sons/' + nom + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return C.decodeAudioData(b); });
    pris[nom].catch(function () { delete pris[nom]; });
    return pris[nom];
  }
  FOF.sonPret = function (l, longs) { if (!on || !ac()) return; l.forEach(function (n) { charger(n); }); (longs || []).forEach(function (n) { charger(n, true); }); };
  /* boucle sans couture : le fichier a une seconde de trop de chaque côté (duree = longueur utile). Se tait quand l'onglet est caché. */
  FOF.boucle = function (nom, force, duree, fondu) {
    var g = null, src = null, fini = false, b = { lancer: function () {
      if (g || fini || !on || !ac()) return; g = ctx.createGain(); g.gain.value = 0; g.connect(master);
      charger(nom, true).then(function (x) { if (fini) return; src = ctx.createBufferSource(); src.buffer = x; src.loop = true; src.loopStart = 1; src.loopEnd = 1 + duree; src.connect(g); src.start(0, 1); b.niveau(fondu); }, function () { g = null; });
    }, niveau: function (s) { if (g && !fini) vers(document.hidden ? 0 : force / 1.5, s); },
    arreter: function (s) { if (fini) return; fini = true; boucles.splice(boucles.indexOf(b), 1); if (g) vers(0, s); if (src) try { src.stop(ctx.currentTime + (s || 0) + .1); } catch (e) {} } };
    function vers(v, s) { var p = g.gain, n = ctx.currentTime; p.cancelScheduledValues(n); p.setValueAtTime(p.value, n); p.linearRampToValueAtTime(v, n + (s || .3)); }
    boucles.push(b); b.lancer(); return b;
  };
  document.addEventListener('visibilitychange', function () { boucles.forEach(function (b) { b.niveau(.5); }); });
  /* le fond de la carte, toujours présent pendant une partie : mer, campagne, vent. Le vent est laissé de côté sur téléphone (mémoire). */
  var fond = null;
  function ambiance() {
    var jeu = document.getElementById('game'), la = !!jeu && !jeu.hidden;
    if (la && !fond) fond = [['mer', .20, 72], ['campagne', .20, 80], ['vent', .12, 88]].filter(function (x) { return x[0] !== 'vent' || !matchMedia('(pointer:coarse)').matches; }).map(function (x) { return FOF.boucle('ambiance-' + x[0], x[1], x[2], 3); });
    else if (!la && fond) { fond.forEach(function (b) { b.arreter(1.5); }); fond = null; }
  }
  document.addEventListener('DOMContentLoaded', function () { var jeu = document.getElementById('game'); if (jeu) new MutationObserver(ambiance).observe(jeu, { attributes: true, attributeFilter: ['hidden'] }); ambiance(); });
  FOF.sfx = function (name) {
    if (UI[name]) FOF.sfxLast = Date.now();
    if (!on || !S[name]) return;
    var now = Date.now(); if (last[name] && now - last[name] < 120) return; last[name] = now;
    try { if (!ac()) return; S[name](); } catch (e) {}
  };
  FOF.sfxOn = function () { return on; };
  FOF.sfxRaw = S;
  FOF.sfxToggle = function () { on = !on; try { localStorage.setItem('fof-sfx', on ? '1' : '0'); } catch (e) {} regler(); if (on) FOF.sfx('coin'); return on; };
  document.addEventListener('click', function () { if (on) ac(); }, { once: true, capture: true });
})(window.FOF = window.FOF || {});
