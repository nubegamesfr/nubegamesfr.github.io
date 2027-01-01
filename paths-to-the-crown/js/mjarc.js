/* Paths to the Crown - mini-jeu « Tir à l'arc », à la place du Taquin.
   Trois flèches sur une cible de paille. On appuie pour bander l'arc, on glisse pour viser, on lâche pour tirer.
   La mire se resserre quand l'archer retient son souffle, puis tremble s'il attend trop. Le fanion montre le vent, qui pousse la flèche.
   Le jeu ne touche jamais à la partie en cours ; la série est gardée dans le navigateur entre deux flèches. */
(function (FOF) {
  'use strict';
  var T = {
    nom: 'Tir à l’arc', titre: 'Tir à l’arc', aide: 'Cible de tir à l’arc. Flèches pour viser, maintenez Espace pour bander l’arc, relâchez pour tirer.',
    debut: 'Appuyez, visez, lâchez.', souffle: 'Retenez votre souffle, puis lâchez.', encore: 'Arc bandé. Glissez, puis touchez pour tirer.',
    vent: function (v) { return v ? 'Vent ' + ['léger', 'moyen', 'fort'][Math.abs(v) - 1] + ' à ' + (v < 0 ? 'gauche' : 'droite') + '.' : 'Pas de vent.'; },
    points: function (p) { return p === 10 ? 'En plein cœur, 10 points !' : p ? p + (p > 1 ? ' points.' : ' point.') : 'À côté.'; },
    score: function (n) { return n + (n > 1 ? ' points' : ' point'); }, fleche: function (n, t) { return 'Flèche ' + n + ' sur ' + t; },
    fin: function (n) { return n + (n > 1 ? ' points sur 30.' : ' point sur 30.'); }, record: 'C’est votre record !', meilleur: function (n) { return 'Votre record : ' + n + '.'; }, rejouer: 'Rejouer',
    regles: '<div class="mj-regle mj-r0"><i style="background-image:url(assets/minijeux/aide-arc.webp)"></i><p>Appuyez pour bander l’arc, glissez pour viser, lâchez pour tirer. Tirez quand le cercle est petit.</p></div><div class="mj-regle mj-r1"><i style="background-image:url(assets/minijeux/aide-arc.webp)"></i><p>Le fanion montre le vent : visez un peu de l’autre côté.</p></div><div class="mj-regle mj-r2"><i style="background-image:url(assets/minijeux/aide-arc.webp)"></i><p>Trois flèches. Le cœur vaut 10 points.</p></div>'
  };
  var COTE = 1100, CX = 507, CY = 583, RAYON = 205, FLECHES = 3, IMG = 'assets/minijeux/';   // repères mesurés sur l'image
  /* règles pures : positions en fraction du rayon de la cible */
  var R = {
    points: function (x, y) { var d = Math.hypot(x, y); return d <= 0.095 ? 10 : d <= 0.24 ? 8 : d <= 0.435 ? 6 : d <= 0.625 ? 4 : d <= 0.805 ? 2 : d <= 1 ? 1 : 0; },
    derive: function (vent) { return vent * 0.16; },
    // largeur du tremblement selon le temps passé l'arc bandé (en secondes)
    souffle: function (t) { return t < 1.3 ? 0.22 - 0.16 * (1 - Math.pow(1 - t / 1.3, 2)) : t < 2.8 ? 0.06 : Math.min(0.26, 0.06 + (t - 2.8) * 0.075); },
    vent: function (avant, alea) { var v; do { v = Math.floor((alea || Math.random)() * 7) - 3; } while (v === avant); return v; },
    total: function (f) { return f.reduce(function (s, a) { return s + a[2]; }, 0); }
  };
  FOF.ArcRegles = R;
  if (FOF.PEINTES && !FOF.PEINTES.noms.arc) {
    FOF.PEINTES.noms.arc = 'cibleArc';
    FOF.PEINTES.dessins.cibleArc = [[['M50 8A42 42 0 1 1 49.9 8ZM50 20A30 30 0 1 0 50.1 20Z', 'M50 30A20 20 0 1 1 49.9 30ZM50 41A9 9 0 1 0 50.1 41Z']]];
  }
  var images = null;
  function charger() {
    if (images) return images; images = {};
    ['fond', 'bois', 'fanion', 'fleche'].forEach(function (n) { var i = new Image(); i.onload = function () { i.pret = true; if (redessiner) redessiner(); }; i.src = IMG + 'arc-' + n + '.webp'; images[n] = i; });
    return images;
  }
  var redessiner = null, calme = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function fixe() { return calme.matches || FOF.animOn === false; }

  FOF.Minijeux.enregistrer({ id: 'arc', nom: T.nom, regles: T.regles, ic: 'arc', creer: function (api) {
    var tirs, vent, fini, phase = 'repos', vise = [-0.55, 0.5], but = vise.slice(), t0 = 0, leve = 0, vol = null, touche = null, doigt = null, clavier = false, ferme = false, boucle = 0, avant = 0, tissu = null, message = '', arrete = 0;
    function garder() { api.ecrire('arc-partie', fini ? null : { f: tirs, v: vent }); }
    function retrouver() {
      var v = api.lire('arc-partie', null);
      if (!v || !Array.isArray(v.f) || v.f.length >= FLECHES || !(v.v >= -3 && v.v <= 3) || v.v % 1) return false;
      if (!v.f.every(function (a) { return Array.isArray(a) && a.length === 3 && isFinite(a[0]) && isFinite(a[1]) && a[2] === R.points(a[0], a[1]); })) return false;
      tirs = v.f; vent = v.v; fini = false; return true;
    }
    function nouveau() { tirs = []; vent = R.vent(vent); fini = false; phase = 'repos'; vol = null; touche = null; message = ''; placer(); garder(); api.debut('arc'); }
    function placer() { var a = Math.random() * 6.283; but = [Math.cos(a) * 0.72, Math.sin(a) * 0.6]; vise = but.slice(); }
    function toileIci() { return document.querySelector('.mlp-arc'); }
    function dire() { var e = document.querySelector('.mlp-etat-arc'); if (e) e.innerHTML = etat(); }
    function etat() {
      if (fini && phase === 'repos') return '<b>' + T.fin(R.total(tirs)) + '</b> ' + (fini.rec ? T.record : T.meilleur(api.meilleur('arc-score') || 0));
      if (phase === 'tendu') return ferme ? T.encore : T.souffle;
      if (phase === 'vol') return '…';
      return (message ? '<b>' + message + '</b> ' : '') + T.vent(vent) + (tirs.length ? '' : ' ' + T.debut);
    }
    /* mire réellement affichée : visée + souffle */
    function mire(t) {
      var k = R.souffle((t - t0) / 1000), s = (t - t0) / 1000;
      return [vise[0] + k * (Math.sin(s * 2.3) + 0.6 * Math.sin(s * 4.1 + 1)) * 0.75, vise[1] + k * (Math.sin(s * 1.9 + 2) + 0.6 * Math.sin(s * 3.7)) * 0.75, k];
    }
    function bander() { if (phase !== 'repos' || fini) return false; phase = 'tendu'; ferme = false; t0 = performance.now(); api.son('bander'); dire(); tourner(); return true; }
    function baisser() { if (phase !== 'tendu') return; phase = 'repos'; ferme = false; doigt = null; api.son('relacher'); dire(); }
    function lacher() {
      if (phase !== 'tendu') return;
      var m = mire(performance.now()), x = m[0] + R.derive(vent), y = m[1]; x = Math.round(x * 1000) / 1000; y = Math.round(y * 1000) / 1000;
      var p = R.points(x, y); tirs.push([x, y, p]); phase = 'vol'; ferme = false; doigt = null;
      vol = { t: performance.now(), x: x, y: y, p: p }; if (tirs.length >= FLECHES) { fini = { rec: R.total(tirs) > 0 && api.record('arc-score', R.total(tirs), false) }; }
      var v = vent; vent = R.vent(v); garder(); vol.vent = v; api.son('tap'); dire(); tourner();
    }
    function arriver() {
      var v = vol; vol = null; phase = 'repos'; touche = v.p ? { i: tirs.length - 1, t: performance.now() } : null; message = T.points(v.p); placer();
      if (v.p) api.son('mallet'); if (v.p === 10) api.son('flag'); if (fini && v.p !== 10) api.son('page'); if (fini) api.finie('arc', { score: R.total(tirs), record: fini.rec });
      api.rendre();
    }
    /* ---------- dessin ---------- */
    function fanion(x, t) {
      var w = vol ? vol.vent : vent, f = Math.abs(w) / 3, n = 40, L = 168, c = tissu || (tissu = document.createElement('canvas')), g;
      c.width = 300; c.height = 300; g = c.getContext('2d'); g.translate(40, 50);
      var base = w ? 0.62 - f * 0.6 : 1.42, v = 2.2 + f * 5.5, px = 0, py = 0, pas = L / n, ph = fixe() ? 1.3 : t / 1000 * v;
      for (var i = 0; i < n; i++) {
        var u = i / n, a = base + Math.sin(u * 7.5 - ph) * (0.1 + 0.34 * u) * (w ? 1 : 0.25);
        g.save(); g.translate(px, py); g.rotate(a * (0.25 + 0.75 * Math.min(1, u * 3)));
        g.globalCompositeOperation = 'source-over'; g.drawImage(images.fanion, i * 6.5, 0, 6.6, 130, 0, -41, pas + 1.2, 82);
        g.globalCompositeOperation = 'source-atop'; var o = Math.cos(u * 7.5 - ph) * (0.2 + 0.3 * u); g.fillStyle = o > 0 ? 'rgba(40,6,40,' + o.toFixed(2) + ')' : 'rgba(255,190,130,' + (-o * 0.7).toFixed(2) + ')'; g.fillRect(0, -41, pas + 0.4, 82);
        g.restore(); px += Math.cos(a) * pas; py += Math.sin(a) * pas;
      }
      x.lineCap = 'round'; x.strokeStyle = '#2a1434'; x.lineWidth = 9; x.beginPath(); x.moveTo(146, 842); x.lineTo(140, 426); x.stroke();
      x.strokeStyle = '#f0a070'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(143, 834); x.lineTo(137, 428); x.stroke();
      x.save(); x.translate(140, 478); if (w < 0) x.scale(-1, 1); x.drawImage(c, -40, -50); x.restore();
    }
    function plantee(x, a, i, t) {
      if (!a[2]) return;
      var d = touche && touche.i === i && !fixe() ? (t - touche.t) / 1000 : 9, tr = d < 0.6 ? Math.sin(d * 55) * 0.13 * Math.exp(-d * 8) : 0;
      x.save(); x.translate(CX + a[0] * RAYON, CY + a[1] * RAYON); x.rotate(tr); x.drawImage(images.fleche, -51, -85, 170, 170); x.restore();
    }
    function dessiner(t) {
      var c = toileIci(); if (!c || !images || !images.fond.pret) return !!c;
      var x = c.getContext('2d'), m = phase === 'tendu' ? mire(t) : [vise[0], vise[1], 0.2], k = leve;
      x.setTransform(c.width / COTE, 0, 0, c.width / COTE, 0, 0); x.imageSmoothingQuality = 'high';
      x.drawImage(images.fond, 0, 0, COTE, COTE);
      if (images.fanion.pret) fanion(x, t);
      if (images.fleche.pret) tirs.forEach(function (a, i) { if (!(vol && i === tirs.length - 1)) plantee(x, a, i, t); });
      // l'arc suit un peu la visée ; au repos il est baissé
      if (images.bois.pret && !(fini && phase === 'repos')) {
        var e = k * k * (3 - 2 * k), dx = 150 * (1 - e) + m[0] * 16, dy = 90 * (1 - e) + Math.max(-16, Math.min(40, m[1] * 16)), tire = phase === 'vol' ? 0 : e;
        x.save(); x.translate(dx, dy);
        var nx = 1075 + 108 * tire, ny = 690 + 182 * tire;   // encoche : la corde se tend en arrière
        x.strokeStyle = '#f3c08c'; x.lineWidth = 3.4; x.lineJoin = 'round'; x.beginPath(); x.moveTo(930, -130); x.lineTo(nx, ny); x.lineTo(1125, 1330); x.stroke();
        x.drawImage(images.bois, 600, -300, 533, 1667);
        if (phase !== 'vol') {
          var qx = 648 + 70 * (1 - e), qy = 546 - 6 * (1 - e), a = Math.atan2(ny - qy, nx - qx), l = Math.hypot(nx - qx, ny - qy);
          x.translate(qx, qy); x.rotate(a); x.strokeStyle = '#190d28'; x.lineWidth = 14; x.beginPath(); x.moveTo(60, 0); x.lineTo(l, 0); x.stroke(); x.strokeStyle = '#ffc58a'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(60, -6); x.lineTo(l, -6); x.stroke();
          x.fillStyle = '#190d28'; x.beginPath(); x.moveTo(0, 0); x.lineTo(52, -13); x.lineTo(92, -5); x.lineTo(92, 7); x.lineTo(52, 15); x.fill(); x.fillStyle = '#ffd9a8'; x.beginPath(); x.moveTo(0, 0); x.lineTo(52, -13); x.lineTo(92, -5); x.lineTo(60, -1); x.fill();
        }
        x.restore();
      }
      if (vol) {
        var q = Math.min(1, (t - vol.t) / 380), r = 1 - Math.pow(1 - q, 1.6), fx = CX + vol.x * RAYON, fy = CY + vol.y * RAYON, sx = 820, sy = 620, s = 2.6 - 1.6 * r;
        var X = sx + (fx - sx) * r, Y = sy + (fy - sy) * r - Math.sin(r * Math.PI) * 60; x.save(); x.globalAlpha = vol.p ? 1 : 1 - Math.max(0, q - 0.6) * 2.5; x.translate(X, Y); x.scale(s, s); x.drawImage(images.fleche, -51, -85, 170, 170); x.restore();
      }
      if (phase !== 'vol' && !fini) {
        var gx = CX + m[0] * RAYON, gy = CY + m[1] * RAYON, gr = 15 + m[2] * 190; x.globalAlpha = phase === 'tendu' ? 1 : 0.7;
        [['rgba(23,16,43,.6)', 13], ['#ffe9d2', 7]].forEach(function (z) { x.strokeStyle = z[0]; x.lineWidth = z[1]; x.beginPath(); x.arc(gx, gy, gr, 0, 6.3); x.stroke(); x.fillStyle = z[0]; x.beginPath(); x.arc(gx, gy, z[1] === 13 ? 10 : 7, 0, 6.3); x.fill(); }); x.globalAlpha = 1;
      }
      return true;
    }
    function image(t) {
      boucle = 0; if (!api.visible() || !toileIci()) return;
      var dt = Math.min(60, t - avant), actif = phase !== 'repos' || (leve > 0.001) || (touche && t - touche.t < 700);
      if (!actif && dt < 30) { boucle = requestAnimationFrame(image); return; }   // au repos, seul le fanion bouge : trente images par seconde suffisent
      avant = t; leve = phase === 'repos' ? Math.max(0, leve - dt / 260) : Math.min(1, leve + dt / 240);
      var k = 1 - Math.exp(-dt / 45); vise[0] += (but[0] - vise[0]) * k; vise[1] += (but[1] - vise[1]) * k;
      if (vol && t - vol.t >= (fixe() ? 60 : 380)) { arriver(); return; }
      dessiner(t); if (actif || !fixe()) boucle = requestAnimationFrame(image);
    }
    function tourner() { if (!boucle) { avant = performance.now() - 16; boucle = requestAnimationFrame(image); } }
    redessiner = function () { if (api.montre() && toileIci()) { dessiner(arrete || performance.now()); if (api.visible()) tourner(); } };
    function bouger(x, y) { var d = Math.hypot(x, y); but = d > 1.15 ? [x / d * 1.15, y / d * 1.15] : [x, y]; }
    // le doigt peut sortir de l'image sans perdre la visée
    document.addEventListener('pointermove', function (e) {
      if (!doigt || e.pointerId !== doigt.id) return; var c = toileIci(); if (!c) return;
      var k = COTE / c.getBoundingClientRect().width / RAYON * 1.15; bouger(doigt.b[0] + (e.clientX - doigt.x) * k, doigt.b[1] + (e.clientY - doigt.y) * k);
      if (Math.hypot(e.clientX - doigt.x, e.clientY - doigt.y) > 8) doigt.glisse = true;
    });
    document.addEventListener('pointerup', function (e) {
      if (!doigt || e.pointerId !== doigt.id) return; var d = doigt; doigt = null; if (phase !== 'tendu') return;
      // un appui bref laisse l'arc bandé : on vise en glissant ou aux flèches, un second appui bref tire
      if (!d.tire && !d.glisse && performance.now() - t0 < 260) { ferme = true; dire(); return; }
      if (d.tire && d.glisse) return;
      lacher();
    });
    document.addEventListener('pointercancel', function (e) { if (doigt && e.pointerId === doigt.id) baisser(); });
    document.addEventListener('keyup', function (e) {
      if ((e.key !== ' ' && e.key !== 'Enter') || phase !== 'tendu' || !clavier) return; clavier = false;
      if (performance.now() - t0 < 260) { ferme = true; dire(); return; } lacher();
    });
    document.addEventListener('touchstart', function (e) { var b = e.target.closest && e.target.closest('.mlp-arc'); if (b && !e.target.closest('button') && e.cancelable) e.preventDefault(); }, { passive: false });   // un glissé rapide n'avale pas l'appui suivant
    window.addEventListener('blur', function () { if (phase === 'tendu') baisser(); });

    if (!retrouver()) nouveau(); else placer();
    return {
      html: function () {
        charger(); var n = Math.min(FLECHES, tirs.length + (fini ? 0 : 1)), ici = document.activeElement, avait = ici && (ici.classList.contains('mlp-arc') || ici.classList.contains('arc-rejouer'));
        Promise.resolve().then(function () { var c = toileIci(); if (!c) return; if (avait) c.focus({ preventScroll: true }); redessiner(); });
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div></div><p class="mlp-etat mlp-etat-arc" aria-live="polite">' + etat() + '</p>' +
          '<canvas class="mlp-plateau mlp-arc" width="' + COTE + '" height="' + COTE + '" tabindex="0" role="application" aria-label="' + T.aide + '"></canvas>' +
          '<div class="mlp-pied"><span>' + T.score(R.total(tirs)) + '</span>' + (fini ? '<button type="button" class="arc-rejouer">' + T.rejouer + '</button>' : '<span>' + T.fleche(n, FLECHES) + '</span>') + '</div></div>';
      },
      clic: function (e) { if (e.target.closest('.arc-rejouer')) { nouveau(); return true; } return false; },
      appui: function (e) {
        if (!e.target.closest('.mlp-arc') || e.button > 0 || doigt) return false;
        if (phase === 'tendu' && ferme) { doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, b: but.slice(), tire: true }; return false; }
        if (bander()) doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, b: but.slice() };
        return false;
      },
      touche: function (e) {
        var a = document.activeElement, ici = a && a.classList && a.classList.contains('mlp-arc'); if (!ici || e.ctrlKey || e.altKey || e.metaKey) return false;
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (d) { e.preventDefault(); if (!fini) { bouger(but[0] + d[0] * 0.07, but[1] + d[1] * 0.07); tourner(); } return false; }
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault(); if (e.repeat) return false;
          if (fini && phase === 'repos') { nouveau(); return true; }
          if (phase === 'tendu' && ferme) { clavier = false; lacher(); } else if (bander()) clavier = true;
          return false;
        }
        if (e.key === 'Escape' && phase === 'tendu') { e.preventDefault(); baisser(); }
        return false;
      },
      encours: function () { return phase !== 'repos' || (!fini && tirs.length > 0); },
      // l'arc bandé se baisse (aucune flèche perdue) ; une flèche en vol s'arrête et repart d'où elle était
      pause: function () { if (phase === 'tendu') baisser(); arrete = arrete || performance.now(); cancelAnimationFrame(boucle); boucle = 0; },
      reprise: function () { if (arrete) { var d = performance.now() - arrete; arrete = 0; if (vol) vol.t += d; if (touche) touche.t += d; } Promise.resolve().then(function () { redessiner(); }); }
    };
  } });
})(window.FOF = window.FOF || {});
