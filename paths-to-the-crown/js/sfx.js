/* Paths to the Crown - bruitages : enregistrements réels seulement, aucun son synthétisé */
(function (FOF) {
  'use strict';
  var ctx = null, master = null, on = true, vol = 0.8;
  try { var pv = JSON.parse(localStorage.getItem('fof-music')); if (pv && typeof pv.sfx === 'number') vol = pv.sfx; } catch (e) {}
  on = vol > 0;
  FOF.sfxVolume = function (v) { vol = v; on = v > 0; if (master) master.gain.value = v * 1.5; };
  function ac() {
    if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); master = ctx.createGain(); master.gain.value = vol * 1.5; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  /* Aucun son fabriqué par le code (demande du créateur, 31/12/2026). Seuls de vrais enregistrements sont joués, par FOF.son
     et FOF.sonVictoire. Un nom absent de cette liste reste silencieux, en attendant son enregistrement. */
  var S = {
    // le plateau en 3D joue lui-meme les bruits du chantier, cales sur l'animation ; ailleurs, un seul son
    build: function () { if (!(FOF.Plateau && FOF.Plateau.chantierSonore && FOF.Plateau.chantierSonore())) FOF.son('arrivee', 0.28); }
  };
  var last = {};
  var UI = { charge: 1, click: 1, tap: 1, select: 1, march: 1, page: 1, bell: 1, coins: 1, card: 1, mallet: 1, flag: 1, magic: 1, draw: 1, dip: 1, spend: 1 };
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
    pris[nom] = pris[nom] || fetch('assets/sons/' + nom + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return ctx.decodeAudioData(b); });
    pris[nom].then(function (b) { if (fini) return; src = ctx.createBufferSource(); src.buffer = b; src.connect(g); src.start(); }, function () { delete pris[nom]; });
    return function () { fini = true; try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04); if (src) src.stop(ctx.currentTime + 0.25); } catch (e) {} };
  };
  FOF.sfx = function (name) {
    if (UI[name]) FOF.sfxLast = Date.now();
    if (!on || !S[name]) return;
    var now = Date.now(); if (last[name] && now - last[name] < 120) return; last[name] = now;
    try { if (!ac()) return; S[name](); } catch (e) {}
  };
  FOF.sfxOn = function () { return on; };
  FOF.sfxRaw = S;
  FOF.sfxToggle = function () { on = !on; try { localStorage.setItem('fof-sfx', on ? '1' : '0'); } catch (e) {} if (on) FOF.sfx('coin'); return on; };
  document.addEventListener('click', function () { if (on) ac(); }, { once: true, capture: true });
})(window.FOF = window.FOF || {});
