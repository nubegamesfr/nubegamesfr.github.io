/* Paths to the Crown - bruitages : enregistrements réels seulement, aucun son synthétisé */
(function (FOF) {
  'use strict';
  // niveaux réglés à l'oreille par le créateur le 01/01/2027 : bruitages 1,5 dB plus bas, boucles de fond 8 dB plus bas en tout
  var BRUITS = .84, FONDS = .473;
  var ctx = null, master = null, on = true, vol = 0.8;
  try { var pv = JSON.parse(localStorage.getItem('fof-music')); if (pv && typeof pv.sfx === 'number') vol = pv.sfx; } catch (e) {}
  on = vol > 0;
  FOF.sfxVolume = function (v) { vol = v; on = v > 0; regler(); };
  function regler() { if (master) master.gain.value = on ? vol * 1.5 * BRUITS : 0; if (on) boucles.forEach(function (b) { b.lancer(); }); }
  var boucles = [];
  /* sortie finale (v1.0), ETEINTE tant que le createur ne l'a pas ecoutee : limiteur, trois exemplaires d'un meme son au plus,
     placement gauche-droite de 60 % au plus. Pour l'essayer : FOF.sonFinal = true avant le premier son, ou localStorage 'fof-son-final' = '1'. */
  try { FOF.sonFinal = localStorage.getItem('fof-son-final') === '1'; } catch (e) {}
  FOF.sortieSon = function (c) {
    var l = c.createDynamicsCompressor(), g = c.createGain(); l.threshold.value = -2; l.knee.value = 2; l.ratio.value = 20; l.attack.value = .002; l.release.value = .12;
    g.gain.value = .875; l.connect(g); g.connect(c.destination); return l; // .875 : rend le volume que le navigateur ajoute de lui-meme, un son seul garde son niveau
  };
  var enCours = {};
  function ac() {
    if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); master = ctx.createGain(); master.gain.value = vol * 1.5 * BRUITS; master.connect(FOF.sonFinal ? FOF.sortieSon(ctx) : ctx.destination); setTimeout(function () { ['deplacement-b', 'deplacement-b-2', 'deplacement-b-3', 'arrivee'].forEach(function (n) { charger(n).catch(function () {}); }); }, 400); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  /* Aucun son fabriqué par le code (demande du créateur, 31/12/2026). Seuls de vrais enregistrements sont joués, par FOF.son
     et FOF.sonVictoire. Un nom absent de cette liste reste silencieux, en attendant son enregistrement. */
  var S = {
    // le plateau en 3D joue lui-meme les bruits du chantier, cales sur l'animation ; ailleurs, un seul son
    build: function () { if (!(FOF.Plateau && FOF.Plateau.chantierSonore && FOF.Plateau.chantierSonore())) { FOF.son('arrivee', 0.13); if (neuf) FOF.sonBatiment(neuf); } }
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
    loss: [['perdu-c', .352], ['perdu-c-2', .352], ['perdu-c-3', .352]],
    // troisième nombre : secondes pendant lesquelles le même moment ne sonne pas une deuxième fois (on ne coupe jamais une fin)
    conquer: [['conquete-a', .384, 1.1], ['conquete-a-2', .369, 1.1], ['conquete-a-3', .375, 1.1], ['conquete-b', .352, 1.5], ['conquete-b-2', .352, 1.6], ['conquete-b-3', .352, 1.5]],
    recruit: [['recrue-a', .334, 0.6], ['recrue-a-2', .313, 0.6], ['recrue-a-3', .317, 0.6], ['recrue-b', .28, 1.2], ['recrue-b-2', .28, 1.2], ['recrue-b-3', .28, 1.2]],
    dip: [['pacte-a', .291, 1.4], ['pacte-a-2', .283, 1.4], ['pacte-a-3', .286, 1.4]],
    error: [['refus-a', .222, 0.8], ['refus-a-2', .257, 0.8], ['refus-a-3', .222, 0.7], ['refus-b', .346, 0.4], ['refus-b-2', .34, 0.5], ['refus-b-3', .348, 0.4], ['refus-c', .48, 0.4], ['refus-c-2', .473, 0.4], ['refus-c-3', .484, 0.4]],
    tyran: [['tyran-a', .395, 5.2], ['tyran-a-2', .395, 5.4], ['tyran-a-3', .395, 5]],
    garder: [['reserve-a', .307, 0.7], ['reserve-a-2', .31, 0.7], ['reserve-a-3', .311, 0.7]],
    bad: [['malheur-d', .314, 6], ['malheur-d-2', .314, 6.2], ['malheur-d-3', .314, 5.8], ['malheur-f', .314, 5.7], ['malheur-f-2', .314, 5.9], ['malheur-f-3', .314, 5.5]],
    page: [['etape-d', .205, 1.1], ['etape-d-2', .198, 1.1], ['etape-d-3', .198, 1.1]],
    batF: [['fort-a', .199, 1.2], ['fort-a-2', .199, 1.3], ['fort-a-3', .199, 1.2], ['fort-c', .236, 1.5], ['fort-c-2', .249, 1.6], ['fort-c-3', .242, 1.5]],
    batC: [['camp-a', .608, 3.5], ['camp-a-2', .552, 3.6], ['camp-a-3', .614, 3.4], ['camp-c', .199, 1.8], ['camp-c-2', .199, 1.8], ['camp-c-3', .199, 1.8]],
    batP: [['port-a', .199, 5.8], ['port-a-2', .199, 6], ['port-a-3', .199, 5.6], ['port-b', .226, 2.8], ['port-b-2', .213, 2.9], ['port-b-3', .279, 2.7], ['port-c', .37, 1.8], ['port-c-2', .369, 1.9], ['port-c-3', .374, 1.8]],
    batCi: [['cite-a', .199, 1.7], ['cite-a-2', .199, 1.7], ['cite-a-3', .199, 1.7], ['cite-c', .226, 1.1], ['cite-c-2', .238, 1.1], ['cite-c-3', .222, 1.1]],
    batT: [['temple-a', .199, 3.8], ['temple-a-2', .199, 4], ['temple-a-3', .199, 3.7], ['temple-c', .47, 1.7], ['temple-c-2', .47, 1.7], ['temple-c-3', .474, 1.6]],
    batA: [['ambassade-a', .199, 1.9], ['ambassade-a-2', .202, 2], ['ambassade-a-3', .199, 1.9], ['ambassade-b', .246, 2.5], ['ambassade-b-2', .25, 2.6], ['ambassade-b-3', .25, 2.5], ['ambassade-c', .199, 1.4], ['ambassade-c-2', .199, 1.4], ['ambassade-c-3', .199, 1.4]],
    chevaux: [['chevaux-a', .199, 2.7], ['chevaux-a-2', .199, 2.8], ['chevaux-a-3', .199, 2.7]],
    marais: [['marais-a', .198, 6], ['marais-a-2', .198, 6.2], ['marais-a-3', .198, 5.8]],
    cote: [['cote-a', .198, 6], ['cote-a-2', .198, 6.2], ['cote-a-3', .198, 5.8], ['cote-b', .198, 5.1], ['cote-b-2', .198, 5.3], ['cote-b-3', .198, 4.9]],
    montagne: [['montagne-a', .198, 6], ['montagne-a-2', .198, 6.2], ['montagne-a-3', .198, 5.8], ['montagne-b', .198, 5], ['montagne-b-2', .198, 5.2], ['montagne-b-3', .198, 4.8]],
    foret: [['foret-a', .198, 6], ['foret-a-2', .198, 6.2], ['foret-a-3', .198, 5.8]],
    canards: [['canards-a-net', .133, 1.2], ['canards-a-net-2', .133, 1.2], ['canards-a-net-3', .133, 1.2], ['canards-b-net', .133, 3.2], ['canards-b-net-2', .133, 3.2], ['canards-b-net-3', .133, 3.1]],
    vaches: [['vaches-a-net', .133, 2.5], ['vaches-a-net-2', .133, 2.5], ['vaches-a-net-3', .133, 2.4], ['vaches-b-net', .133, 3.8], ['vaches-b-net-2', .133, 4], ['vaches-b-net-3', .133, 3.7], ['vache-n', .133, 2.5], ['vache-n-2', .133, 2.6], ['vache-n-3', .133, 2.5]],
    renard: [['renard-a', .133, 2.2], ['renard-a-2', .133, 2.3], ['renard-a-3', .133, 2.2], ['renard-b', .133, 1.7], ['renard-b-2', .133, 1.8], ['renard-b-3', .133, 1.7], ['renard-c', .133, 1.7], ['renard-c-2', .133, 1.7], ['renard-c-3', .133, 1.6]],
    corbeau: [['corbeau-b', .155, 3.1], ['corbeau-b-2', .155, 3.2], ['corbeau-b-3', .155, 3]],
    lame: [['effet-d', .249, 2.1], ['effet-d-2', .249, 2.2], ['effet-d-3', .249, 2.1]],
    parchemin: [['effet-e', .249, 1.2], ['effet-e-2', .249, 1.3], ['effet-e-3', .249, 1.2]],
    drape: [['effet-f', .267, 4.2], ['effet-f-2', .263, 4.4], ['effet-f-3', .257, 4.1]]
  };
  // prise = carte achetée ou réservée, card = posée ou défaussée, etal = marché ouvert ou carte retournée, mallet = bâtiment posé
  var PAREIL = { tap: 'select', phase: 'page', bell: 'click', flag: 'conquer', magic: 'drape', march: 'move', draw: 'etal' }, avant = {}, libre = {};
  function jouer(nom) {
    if (Date.now() < (libre[nom] || 0)) return false;
    var l = SONS[nom], n = Math.random() * l.length | 0; if (l.length > 1 && n === avant[nom]) n = (n + 1) % l.length;
    avant[nom] = n; if (l[n][2]) libre[nom] = Date.now() + l[n][2] * 1000; FOF.son(l[n][0], l[n][1]); return true;
  }
  Object.keys(SONS).forEach(function (n) { S[n] = function () { jouer(n); }; });
  S.paiement = function () { jouer('spend'); setTimeout(function () { jouer('prise'); }, 180); };
  S.reserve = function () { jouer('spend'); setTimeout(function () { jouer('garder'); }, 180); };
  /* le pion : l'enregistrement glisse puis claque ; le claquement tombe sur l'image ou le pion s'arrete (v1.0). FOF.sonPionAuClic = true : comme avant */
  var CLAQUE = { 'deplacement-b': .39, 'deplacement-b-2': .41, 'deplacement-b-3': .38 }, dernierPion = 0;
  FOF.sonPion = function (arret, cote) {
    if (FOF.sonPionAuClic || !on || Date.now() - dernierPion < 250) return; dernierPion = Date.now();
    var l = SONS.move, n = Math.random() * l.length | 0; if (n === avant.move) n = (n + 1) % l.length; avant.move = n;
    FOF.son(l[n][0], l[n][1], arret, CLAQUE[l[n][0]], cote);
  };
  S.cheval = function () { jouer(FOF.sonPionAuClic ? 'move' : 'select'); jouer('chevaux'); };
  S.oiseau = function () { jouer(FOF.sonPionAuClic ? 'move' : 'select'); jouer('corbeau'); };
  /* les bâtiments : le plateau en 3D appelle FOF.sonBatiment quand le chantier s'ouvre ; ailleurs, le bruitage « build » s'en charge */
  var bati = null, neuf = null;
  FOF.sonBatiment = function (t) { if (on && SONS['bat' + t]) jouer('bat' + t); };
  FOF.sfxRegard = function (st) { var c = {}; st.map.terr.forEach(function (t) { (t.blds || []).forEach(function (b) { c[b.t] = (c[b.t] || 0) + 1; }); }); neuf = null; if (bati) Object.keys(c).forEach(function (k) { if (c[k] > (bati[k] || 0)) neuf = k; }); bati = c; };
  /* les lieux et les animaux : discrets, un seul à la fois, et jamais le même lieu deux fois en 15 s */
  var lieuFin = 0, lieux = {}, LIEU = { M: 'montagne', F: 'foret', Ma: 'marais' };
  function nature(nom, repos) {
    var n = Date.now(); if (!on || n < lieuFin || n < (lieux[nom] || 0)) return; if (jouer(nom)) { lieuFin = n + SONS[nom][avant[nom]][2] * 1000; lieux[nom] = n + repos * 1000; }
  }
  FOF.sonLieu = function (st, loc) { if (loc[0] === 's') return nature('cote', 15); var t = st.map.terr[+loc.slice(1)]; if (t && LIEU[t.biome]) nature(LIEU[t.biome], 15); };
  FOF.sonAnimal = function (nom) { nature(nom, 25); };
  /* les animaux du plateau 3D : seulement ceux qui ont un bruitage validé, au plus un toutes les 40 s */
  var CRI = { canard: 'canards', corbeau: 'corbeau', galop: 'chevaux' }, criLibre = 0;
  FOF.surAnimal = function (nom, x, z, quoi) { if (nom === 'cheval' && quoi === 'galop') nom = 'galop';
    var g = document.getElementById('game'), n = Date.now(); if (!CRI[nom] || n < criLibre || document.hidden || !g || g.hidden || document.querySelector('#modal:not([hidden])')) return;
    criLibre = n + 40000; FOF.sonAnimal(CRI[nom]);
  };
  (function auLoin() { setTimeout(function () {
    var jeu = document.getElementById('game'), st = FOF.currentState && FOF.currentState();
    if (jeu && !jeu.hidden && st && !st.winner && !document.hidden && on && ctx && FOF.animOn !== false && !document.querySelector('#modal:not([hidden])')) {
      var B = {}; st.map.terr.forEach(function (t) { B[t.biome] = 1; }); var l = [['P', 'vaches'], ['Ma', 'canards'], ['F', 'corbeau']].filter(function (x) { return B[x[0]]; }); if (l.length) FOF.sonAnimal(l[Math.random() * l.length | 0][1]);
    }
    auLoin(); }, 50000 + Math.random() * 60000); })();
  Object.keys(PAREIL).forEach(function (n) { S[n] = S[PAREIL[n]]; });
  S.march = function () { jouer(FOF.sonPionAuClic ? 'move' : 'select'); };
  var last = {};
  var UI = { march: 1, coins: 1, card: 1, spend: 1, paiement: 1, reserve: 1, flag: 1, dip: 1, cheval: 1, oiseau: 1 };   // après ceux-là, l'effet du même geste ne sonne pas une deuxième fois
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
    try { var a = new Audio('assets/sons/' + f + '.mp3'); a.volume = Math.max(0, Math.min(1, vol * BRUITS)); var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  };
  /* bruits enregistres (fichiers), joues au meme volume que les bruitages. Rend une fonction qui arrete le son en douceur */
  var pris = {};
  // arret : dans combien de secondes le choc doit tomber ; choc : ou il se trouve dans l'enregistrement
  // cote : -1 a gauche, 1 a droite
  FOF.son = function (nom, force, arret, choc, cote) {
    if (!on || !ac()) return function () {};
    var l = enCours[nom] = (enCours[nom] || []).filter(function (x) { return x > ctx.currentTime; }); if (FOF.sonFinal && l.length > 2) return function () {};
    var but = arret === undefined ? 0 : ctx.currentTime + arret - choc;
    var g = ctx.createGain(), src = null, fini = false; g.gain.value = (force || 1) / 1.5;
    if (FOF.sonFinal && cote && ctx.createStereoPanner) { var pan = ctx.createStereoPanner(); pan.pan.value = Math.max(-.6, Math.min(.6, cote * .6)); g.connect(pan); pan.connect(master); } else g.connect(master);
    charger(nom).then(function (b) { if (fini) return; l.push(ctx.currentTime + b.duration); src = ctx.createBufferSource(); src.buffer = b; src.connect(g); src.start(Math.max(0, but), but ? Math.max(0, ctx.currentTime - but) : 0); }, function () { delete pris[nom]; });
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
    }, niveau: function (s) { if (g && !fini) vers(document.hidden ? 0 : force * FONDS / 1.5, s); },
    arreter: function (s) { if (fini) return; fini = true; boucles.splice(boucles.indexOf(b), 1); if (g) vers(0, s); if (src) try { src.stop(ctx.currentTime + (s || 0) + .1); } catch (e) {} } };
    function vers(v, s) { var p = g.gain, n = ctx.currentTime; p.cancelScheduledValues(n); p.setValueAtTime(p.value, n); p.linearRampToValueAtTime(v, n + (s || .3)); }
    boucles.push(b); b.lancer(); return b;
  };
  document.addEventListener('visibilitychange', function () { boucles.forEach(function (b) { b.niveau(.5); }); });
  /* le fond de la carte, toujours présent pendant une partie : mer, campagne, vent. Le vent est laissé de côté sur téléphone (mémoire). */
  var fond = null;
  // ces trois boucles pèsent 4 Mo : elles attendent que la carte soit affichée (8 s au plus), pour ne pas la ralentir
  var guet = 0, entree = 0, vues = 0;
  function carteLa() {
    if (pris['ambiance-mer']) return true; var n = Date.now(), P = FOF.p3d && FOF.Plateau; if (!entree) { entree = n; vues = P ? P.images : 0; }
    return n - entree > 8000 || n - entree > 2500 && (P ? P.images > vues + 20 : FOF.qualiteChoisie && FOF.qualiteChoisie() === 'potato');
  }
  function ambiance() {
    var jeu = document.getElementById('game'), la = !!jeu && !jeu.hidden;
    if (la && !fond && !carteLa()) { clearTimeout(guet); guet = setTimeout(ambiance, 400); return; }
    if (la && !fond) fond = [['mer', .20, 72], ['campagne', .20, 80], ['vent', .12, 88]].filter(function (x) { return x[0] !== 'vent' || !matchMedia('(pointer:coarse)').matches; }).map(function (x) { return FOF.boucle('ambiance-' + x[0], x[1], x[2], 3); });
    else if (!la && fond) { fond.forEach(function (b) { b.arreter(1.5); }); fond = null; }
    if (!la) { entree = 0; clearTimeout(guet); }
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
