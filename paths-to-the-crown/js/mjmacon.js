/* Paths to the Crown - mini-jeu « Le Maître maçon », à la place de la Mémoire.
   Une grue promène une assise de pierre ; on touche pour la lâcher. Ce qui dépasse se casse, et la tour monte jusqu'à l'erreur.
   Un seul geste, moins d'une minute. La tour commencée est gardée dans le navigateur. */
(function (FOF) {
  'use strict';
  var T = {
    nom: 'Le Maître maçon', titre: 'Maître maçon', aide: 'Grue et tour en construction. Espace ou Entrée pour lâcher la pierre.', debut: 'Touchez pour lâcher la pierre.', monte: 'Visez juste : ce qui dépasse se casse.', parfait: 'Parfait !', rejouer: 'Rejouer', record: 'C’est votre record !',
    etages: function (n) { return n + (n > 1 ? ' étages' : ' étage'); }, fin: function (n) { return n ? n + (n > 1 ? ' étages.' : ' étage.') : 'À côté. Ça arrive aux meilleurs.'; }, meilleur: function (n) { return n ? 'Votre record : ' + n + '.' : 'Pas encore de record.'; }, ligne: function (n) { return 'Record : ' + n; },
    paliers: [[3, 'Plus haut que l’arbre !'], [8, 'Plus haut que le moulin !'], [12, 'Plus haut que l’église. Le curé boude.'], [18, 'Vous touchez les nuages.'], [24, 'Les corbeaux vous saluent.'], [34, 'Un dragon ! Faites comme si de rien n’était.'], [46, 'La Lune ! Qui va redescendre ?']],
    regles: '<div class="mj-regle mj-r0"><i style="background-image:url(assets/minijeux/aide-macon.webp)"></i><p>Touchez pour lâcher la pierre, juste au-dessus de la tour.</p></div><div class="mj-regle mj-r1"><i style="background-image:url(assets/minijeux/aide-macon.webp)"></i><p>Ce qui dépasse se casse. Trois poses parfaites de suite élargissent la tour.</p></div><div class="mj-regle mj-r2"><i style="background-image:url(assets/minijeux/aide-macon.webp)"></i><p>Montez le plus haut possible. Une pierre à côté, et c’est fini.</p></div>'
  };
  var COTE = 1100, E = 76, L0 = 400, TOL = 15, AMPL = 300, SOL = 930, IMG = 'assets/minijeux/';
  var D = {'eglise': [0, 0, 200, 517, 0.6], 'moulin': [204, 0, 211, 295, 0.6], 'dragon': [419, 0, 382, 245, 0.6], 'grue': [0, 521, 554, 174, 0.8], 'arbre': [558, 521, 153, 146, 0.6], 'socle': [0, 699, 715, 136, 0.65], 'lune': [719, 699, 134, 134, 0.6], 'corbeaux': [857, 699, 228, 112, 0.6], 'nuage': [0, 839, 271, 90, 0.55]};
  /* règles pures : une assise = [centre, largeur] */
  var R = {
    periode: function (n) { return Math.max(1.45, 3 - n * 0.045); },
    // renvoie { x, w, parfait, serie, chute: [centre, largeur] } ou null si tout tombe à côté
    poser: function (dessous, x, w, serie) {
      var d = x - dessous[0];
      if (Math.abs(d) <= TOL) { serie++; return { x: dessous[0], w: Math.min(L0, serie >= 3 ? w + 22 : w), parfait: true, serie: serie, chute: null }; }
      var g = Math.max(x - w / 2, dessous[0] - dessous[1] / 2), dr = Math.min(x + w / 2, dessous[0] + dessous[1] / 2), r = dr - g; if (r < 14) return null;
      var c = w - r; return { x: (g + dr) / 2, w: r, parfait: false, serie: 0, chute: [d > 0 ? dr + c / 2 : g - c / 2, c] };
    }
  };
  FOF.MaconRegles = R;
  if (FOF.PEINTES && !FOF.PEINTES.noms.macon) { FOF.PEINTES.noms.macon = 'maconGrue'; FOF.PEINTES.dessins.maconGrue = [[['M30 92L32 66L70 66L69 92ZM24 62L26 40L62 41L61 62ZM44 8L50 8L50 20L74 32L20 33L44 20Z']]]; }
  var im = null, redessiner = null, calme = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function charger() { if (im) return; im = {}; ['ciel', 'pierres', 'decor'].forEach(function (n) { var i = new Image(); i.onload = function () { i.pret = true; if (redessiner) redessiner(); }; i.src = IMG + 'macon-' + n + '.webp'; im[n] = i; }); }
  function fixe() { return calme.matches || FOF.animOn === false; }

  FOF.Minijeux.enregistrer({ id: 'macon', nom: T.nom, regles: T.regles, ic: 'macon', creer: function (api) {
    var b, serie, fini, temps = 0, phase = 'vole', bloc, chute = 0, cam = 0, zoom = 1, debris = [], grains = [], mots = [], secousse = 0, boucle = 0, avant = 0, finT = 0, mot = '', vise = 0;
    function n() { return b.length - 1; }   // la première assise est offerte
    function garder() { api.ecrire('macon-partie', fini || !n() ? null : { b: b, s: serie }); }
    function suspendre() { bloc = { x: 0, w: b[b.length - 1][1], d: b.length % 2 ? 1 : -1 }; temps = 0; phase = 'vole'; }
    function nouveau() { b = [[COTE / 2, L0]]; serie = 0; fini = null; cam = 0; zoom = 1; debris = []; grains = []; mots = []; mot = ''; suspendre(); garder(); api.debut('macon'); }
    function retrouver() {
      var v = api.lire('macon-partie', null); if (!v || !Array.isArray(v.b) || v.b.length < 2 || v.b.length > 400) return false;
      if (!v.b.every(function (a) { return Array.isArray(a) && a[0] > 0 && a[0] < COTE && a[1] >= 14 && a[1] <= L0; })) return false;
      b = v.b; serie = Math.max(0, v.s | 0); fini = null; cam = but(); suspendre(); return true;
    }
    function but() { return Math.max(0, b.length * E - 300); }
    function abscisse() { return COTE / 2 - bloc.d * AMPL * Math.cos(temps * 2 * Math.PI / R.periode(n())); }
    function toile() { return document.querySelector('.mlp-macon'); }
    function dire() { var e = document.querySelector('.mac-etat'), p = document.querySelector('.mac-haut'); if (e) e.innerHTML = etat(); if (p) p.textContent = T.etages(n()); }
    function etat() { return fini ? '<b>' + T.fin(n()) + '</b> ' + (fini.rec ? T.record : T.meilleur(api.meilleur('macon') || 0)) : mot || (n() ? T.monte : T.debut); }
    function lacher() {
      if (fini) { if (finT > 0.75) { nouveau(); api.rendre(); } return; }
      if (phase !== 'vole') return; bloc.x = abscisse(); phase = 'tombe'; chute = 0; api.son('lacher'); tourner();
    }
    function poussiere(x, y, k) { if (fixe()) return; for (var i = 0; i < k; i++) grains.push({ x: x + (Math.random() - 0.5) * 30, y: y, vx: (Math.random() - 0.5) * 260, vy: 40 + Math.random() * 120, t: 0, r: 5 + Math.random() * 11 }); }
    function toucher() {
      var d = b[b.length - 1], r = R.poser(d, bloc.x, bloc.w, serie), y = b.length * E;
      if (!r) { debris.push({ x: bloc.x, w: bloc.w, y: y, vy: 0, vx: (bloc.x > d[0] ? 1 : -1) * 110, a: 0, va: (bloc.x > d[0] ? 1 : -1) * 1.4, k: b.length }); api.son('rate'); finir(); return; }
      b.push([r.x, r.w]); serie = r.serie; secousse = r.parfait ? 0 : 1; api.son(r.parfait ? 'parfait' : 'casse'); if (r.parfait) { mots.push({ t: 0, s: T.parfait + (serie > 1 ? ' x' + serie : ''), x: r.x, y: y + 20 }); mots = mots.slice(-2); }
      if (r.chute) debris.push({ x: r.chute[0], w: r.chute[1], y: y, vy: 0, vx: (r.chute[0] > r.x ? 1 : -1) * 130, a: 0, va: (r.chute[0] > r.x ? 1 : -1) * 2, k: b.length - 1 });
      poussiere(r.x - r.w / 2, y, 5); poussiere(r.x + r.w / 2, y, 5);
      var p = T.paliers.filter(function (q) { return q[0] === n(); })[0]; if (p) { mot = '<b>' + p[1] + '</b>'; api.son('page'); } else if (!T.paliers.some(function (q) { return n() - q[0] < 3 && n() > q[0]; })) mot = '';
      suspendre(); garder(); dire();
    }
    function finir() { var h = n(); fini = { rec: h > 0 && api.record('macon', h, false) }; finT = 0; phase = 'fini'; if (fini.rec && h > 4) api.son('flag'); garder(); api.finie('macon', { score: h, record: fini.rec }); setTimeout(function () { if (fini && api.visible()) api.rendre(); }, 60); }

    /* ---------- dessin ---------- */
    function decor(x, nom, cx, pied, l, tour) { var q = nom === 'socle' ? [D.socle[0] + 8, D.socle[1], D.socle[2] - 16, D.socle[3]] : D[nom], h = l * q[3] / q[2]; if (tour) { x.save(); x.translate(cx, pied - h / 2); x.rotate(tour); x.drawImage(im.decor, q[0], q[1], q[2], q[3], -l / 2, -h / 2, l, h); x.restore(); } else x.drawImage(im.decor, q[0], q[1], q[2], q[3], cx - l / 2, pied - h, l, h); }
    function assise(x, cx, y, w, k) {
      var s = k * 7 % 6, ox = (k * 97) % Math.max(1, 640 - L0); x.drawImage(im.pierres, ox + (L0 - w) / 2, s * 84, w, 84, cx - w / 2, y - E, w, E + 1);
      x.fillStyle = 'rgba(255,196,140,.75)'; x.fillRect(cx - w / 2, y - E, 4, E); x.fillStyle = 'rgba(20,10,36,.5)'; x.fillRect(cx + w / 2 - 9, y - E, 9, E);
      if (k % 4 === 2 && w > 90) { x.fillStyle = '#170f26'; x.beginPath(); x.moveTo(cx - 13, y - 8); x.lineTo(cx - 13, y - 48); x.quadraticCurveTo(cx, y - 72, cx + 13, y - 48); x.lineTo(cx + 13, y - 8); x.fill(); x.fillStyle = '#ffb45e'; x.beginPath(); x.moveTo(cx - 8, y - 11); x.lineTo(cx - 8, y - 46); x.quadraticCurveTo(cx, y - 62, cx + 8, y - 46); x.lineTo(cx + 8, y - 11); x.fill(); x.fillStyle = '#170f26'; x.fillRect(cx - 1.5, y - 60, 3, 50); }
    }
    function drapeau(x, cx, y, t) { x.fillStyle = '#2a1434'; x.fillRect(cx - 4, y - 150, 8, 150); x.fillStyle = '#e02234'; x.beginPath(); x.moveTo(cx + 4, y - 148); for (var i = 0; i <= 10; i++) x.lineTo(cx + 4 + i * 12, y - 148 + Math.sin(i * 0.7 - t * 5) * i * 1.1 + i * 1.5); for (i = 10; i >= 0; i--) x.lineTo(cx + 4 + i * 12, y - 78 + Math.sin(i * 0.7 - t * 5) * i * 1.1 - i * 2); x.fill(); }
    function dessiner(t) {
      var c = toile(); if (!c || !im || !im.ciel.pret || !im.pierres.pret || !im.decor.pret) return;
      var x = c.getContext('2d'), s = c.width / COTE; x.setTransform(s, 0, 0, s, 0, 0); x.imageSmoothingQuality = 'high';
      var H = COTE * im.ciel.height / im.ciel.width, h = Math.max(0, H - COTE - cam * 0.47), sh = im.ciel.width; x.drawImage(im.ciel, 0, h / H * im.ciel.height, sh, sh, 0, 0, COTE, COTE);
      x.save(); if (zoom < 1) { x.translate(COTE / 2, SOL + 20); x.scale(zoom, zoom); x.translate(-COTE / 2, -SOL - 20); }
      if (secousse > 0 && !fixe()) x.translate(Math.sin(t * 90) * 5 * secousse, Math.cos(t * 70) * 4 * secousse);
      var Y = function (y) { return SOL - y + cam; }, vu = function (bas, haut) { return zoom < 1 || (Y(haut) < COTE && Y(bas) > 0); }, v = fixe() ? 0 : t;
      x.globalAlpha = 0.86; if (vu(0, 600)) decor(x, 'moulin', 165, Y(-12), 340); if (vu(0, 900)) decor(x, 'eglise', 925, Y(-12), 370); if (vu(0, 300)) decor(x, 'arbre', 745, Y(-14), 190); x.globalAlpha = 1;
      if (vu(17 * E, 23 * E)) { decor(x, 'nuage', 130 + Math.sin(v * 0.2) * 20, Y(17.4 * E), 470); decor(x, 'nuage', 1000 - Math.sin(v * 0.17) * 20, Y(19.6 * E), 400); }
      if (vu(22 * E, 28 * E)) decor(x, 'corbeaux', 200 + Math.sin(v * 0.5) * 40, Y(23.4 * E) + Math.sin(v * 1.7) * 14, 330);
      if (vu(32 * E, 40 * E)) decor(x, 'dragon', 870 + Math.sin(v * 0.4) * 50, Y(32.4 * E) + Math.sin(v) * 22, 520);
      if (vu(44 * E, 50 * E)) decor(x, 'lune', 215, Y(45 * E), 270);
      if (vu(-300, 60)) { if (zoom < 1) { x.fillStyle = '#1d1230'; x.fillRect(-3000, Y(-60), 7100, 2400); decor(x, 'socle', -520, Y(-205), 1120); decor(x, 'socle', 1620, Y(-205), 1120); } decor(x, 'socle', COTE / 2, Y(-205), 1120); }
      var rec = api.meilleur('macon') || 0; if (!fini && rec > 2 && vu((rec + 1) * E - 20, (rec + 1) * E + 20)) { var ry = Y((rec + 1) * E); x.strokeStyle = '#e02234'; x.lineWidth = 6; x.setLineDash([26, 16]); x.beginPath(); x.moveTo(0, ry); x.lineTo(COTE, ry); x.stroke(); x.setLineDash([]); ecrire(x, T.ligne(rec), 1076, ry - 14, 44, '#ffe9d2', 'right'); }
      b.forEach(function (a, i) { if (vu(i * E, (i + 1) * E)) assise(x, a[0], Y(i * E), a[1], i); });
      debris.forEach(function (d) { x.save(); x.translate(d.x, Y(d.y + E / 2)); x.rotate(d.a); assise(x, 0, E / 2, d.w, d.k); x.restore(); });
      grains.forEach(function (g) { x.globalAlpha = Math.max(0, 0.6 - g.t); x.fillStyle = '#e8b896'; x.beginPath(); x.arc(g.x, Y(g.y), g.r * (1 + g.t * 2), 0, 6.3); x.fill(); }); x.globalAlpha = 1;
      if (fini) { var d = b[b.length - 1], k = Math.min(3, 1 / zoom); x.save(); x.translate(d[0], Y(b.length * E)); x.scale(k, k); drapeau(x, 0, 0, v); x.restore(); }
      else {
        var px = phase === 'vole' ? abscisse() : vise, hy = 330; if (phase === 'vole') vise = px; var by = Y(0) - cam, haut = phase === 'vole' ? hy : hy + chute; var q = D.grue, gl = 1350, gh = gl * q[3] / q[2];
        x.strokeStyle = '#1d1230'; x.lineWidth = 7; x.beginPath(); if (phase === 'vole') { x.moveTo(px, 92); x.lineTo(px, hy - 46); x.moveTo(px, hy - 50); x.lineTo(px - bloc.w * 0.36, hy); x.moveTo(px, hy - 50); x.lineTo(px + bloc.w * 0.36, hy); } else { x.moveTo(px, 92); x.lineTo(px, 200); } x.stroke(); x.strokeStyle = '#e0a070'; x.lineWidth = 2.2; x.stroke();
        x.drawImage(im.decor, q[0], q[1], q[2], q[3], px - gl * 0.066, 92 - gh * 0.44, gl, gh);
        assise(x, phase === 'vole' ? px : bloc.x, haut + E, bloc.w, b.length);
      }
      mots.forEach(function (m) { x.globalAlpha = Math.max(0, 1 - m.t / 0.9); ecrire(x, m.s, m.x, Y(m.y) - 110 - m.t * 60, 76, '#ffe9d2', 'center'); }); x.globalAlpha = 1;
      x.restore();
      if (!fini) { ecrire(x, String(n()), 40, 132, 130, '#ffe9d2', 'left'); }
    }
    function ecrire(x, s, a, y, t, c, al) { x.font = '600 ' + t + 'px "Grenze Gotisch", Grenze, serif'; x.textAlign = al; x.lineJoin = 'round'; x.strokeStyle = 'rgba(23,16,43,.85)'; x.lineWidth = t / 6; x.strokeText(s, a, y); x.fillStyle = c; x.fillText(s, a, y); }
    function image(t) {
      boucle = 0; if (!api.visible() || !toile()) return; var dt = Math.min(0.05, (t - avant) / 1000); avant = t; temps += dt;
      if (phase === 'tombe') { bloc.v = (bloc.v || 500) + 9000 * dt; chute += bloc.v * dt; var fond = SOL + cam - b.length * E - E - 330; if (chute >= fond) toucher(); }
      if (fini) { finT += dt; var z = Math.min(1, 930 / (b.length * E + 330)), k = 1 - Math.exp(-dt * 3.2); zoom += (Math.min(0.999, z) - zoom) * k; cam += (0 - cam) * k; if (fixe()) { zoom = Math.min(0.999, z); cam = 0; } } else cam += (but() - cam) * (1 - Math.exp(-dt * 7));
      secousse = Math.max(0, secousse - dt * 6);
      debris.forEach(function (d) { d.vy -= 2600 * dt; d.y += d.vy * dt; d.x += d.vx * dt; d.a += d.va * dt; }); debris = debris.filter(function (d) { return d.y > -600; });
      grains.forEach(function (g) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vy -= 200 * dt; }); grains = grains.filter(function (g) { return g.t < 0.6; });
      mots.forEach(function (m) { m.t += dt; }); mots = mots.filter(function (m) { return m.t < 0.9; });
      dessiner(t / 1000); boucle = requestAnimationFrame(image);
    }
    function tourner() { if (!boucle) { avant = performance.now() - 16; boucle = requestAnimationFrame(image); } }
    R.etat = function () { return [phase, abscisse(), b[b.length - 1][0], n()]; };   // pour les essais automatiques
    redessiner = function () { if (api.montre() && toile()) { dessiner(performance.now() / 1000); if (api.visible()) tourner(); } };
    document.addEventListener('touchstart', function (e) { var z = e.target.closest && e.target.closest('.mlp-macon'); if (z && e.cancelable) e.preventDefault(); }, { passive: false });
    if (!retrouver()) nouveau();
    return {
      html: function () {
        charger(); var ici = document.activeElement, avait = ici && ici.classList && (ici.classList.contains('mlp-macon') || ici.classList.contains('mac-rejouer')); Promise.resolve().then(function () { var c = toile(); if (!c) return; if (avait) c.focus({ preventScroll: true }); redessiner(); });
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div></div><p class="mlp-etat mac-etat" aria-live="polite">' + etat() + '</p><canvas class="mlp-plateau mlp-macon" width="' + COTE + '" height="' + COTE + '" tabindex="0" role="application" aria-label="' + T.aide + '"></canvas>' +
          '<div class="mlp-pied"><span class="mac-haut">' + T.etages(n()) + '</span>' + (fini ? '<button type="button" class="mac-rejouer">' + T.rejouer + '</button>' : '<span>' + T.meilleur(api.meilleur('macon') || 0) + '</span>') + '</div></div>';
      },
      clic: function (e) { if (e.target.closest('.mac-rejouer')) { nouveau(); return true; } return false; },
      appui: function (e) { if (e.target.closest('.mlp-macon') && !(e.button > 0)) lacher(); return false; },
      touche: function (e) { var a = document.activeElement; if (!a || !a.classList.contains('mlp-macon') || e.ctrlKey || e.altKey || e.metaKey || (e.key !== ' ' && e.key !== 'Enter')) return false; e.preventDefault(); if (!e.repeat) lacher(); return false; },
      encours: function () { return !fini && (n() > 0 || phase === 'tombe'); },
      pause: function () { cancelAnimationFrame(boucle); boucle = 0; garder(); },
      reprise: function () { Promise.resolve().then(function () { redessiner(); }); }
    };
  } });
})(window.FOF = window.FOF || {});
