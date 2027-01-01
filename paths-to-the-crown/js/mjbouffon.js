/* Paths to the Crown - mini-jeu « Le Bouffon volant ».
   Un bouffon volontaire part à la catapulte : une touche pour la force, une pour la visée, puis il rebondit sur ce qu'il trouve.
   Moins de trente secondes, on relance aussitôt. Le vol en cours et le record sont gardés dans le navigateur. */
(function (FOF) {
  'use strict';
  var T = {
    nom: 'Le Bouffon volant', titre: 'Bouffon volant', aide: 'Un bouffon dans une catapulte. Espace ou Entrée pour régler la force, puis la visée, puis pour le petit coup de pouce en l’air.', force: 'Touchez pour régler la force.', angle: 'Touchez pour viser.', vol: 'Touchez en plein vol pour un petit vent.', mForce: 'Force', mAngle: 'Visée', pas: 'pas', rejouer: 'Relancer', record: 'Nouveau record ! Le roi applaudit.',
    fin: function (n) { return n + ' pas.'; }, meilleur: function (n) { return n ? 'Votre record : ' + n + ' pas.' : 'Pas encore de record.'; },
    cris: { foin: ['Boing !', 'Moelleux !', 'Atchoum !'], tente: ['Hop là !', 'Pardon, messire !', 'Encore !'], vache: ['Meuh !', 'Coup de sabot !', 'Aïe, la vache !'], tonneau: ['Glou !', 'Santé !'], cochon: ['Hue, cochon !', 'Au galop !'], lache: ['Merci, l’ami !'], corbeaux: ['Croa !', 'Poussez-vous !'], boue: ['Splotch.'], prout: ['Prout !', 'Oups !', 'Pardon !', 'Prrrt !'] },
    boue: ['Arrêt net, tête la première.', 'La boue a gagné.', 'Il dit que l’eau est bonne.', 'On ne voit plus que les pieds.'], sol: ['Il voit des étoiles.', 'Il demande s’il est payé.', 'Il veut recommencer.', 'Rien de cassé, sauf la dignité.'],
    paliers: [[1, 'Il a quitté la cour.'], [2, 'Le roi a repris du dessert.'], [3, 'Les voisins se plaignent.'], [4, 'Frontière passée, sans payer.'], [5, 'Ici, on parle une autre langue.'], [7, 'Un évêque crie au miracle.'], [10, 'Il est entré dans la légende.'], [15, 'La catapulte demande sa retraite.'], [25, 'Là, il commence à avoir faim.']],
    regles: '<div class="mj-regle mj-r0"><i style="background-image:url(assets/minijeux/aide-bouffon.webp)"></i><p>Touchez une fois pour la force, une fois pour la visée.</p></div><div class="mj-regle mj-r1"><i style="background-image:url(assets/minijeux/aide-bouffon.webp)"></i><p>Foin, tentes, vaches et tonneaux le font rebondir. En plein vol, touchez pour un petit vent.</p></div><div class="mj-regle mj-r2"><i style="background-image:url(assets/minijeux/aide-bouffon.webp)"></i><p>La boue l’arrête net. Allez le plus loin possible.</p></div>'
  };
  var COTE = 1100, SOL = 925, PAS = 25, G = 1650, IMG = 'assets/minijeux/';
  var D = {'eglise': [0, 0, 150, 388, 0.45], 'b-chateau': [154, 0, 310, 280, 0.55], 'moulin': [468, 0, 176, 246, 0.5], 'b-tourne': [648, 0, 190, 226, 0.6], 'b-tente': [0, 392, 248, 195, 0.62], 'b-vache': [252, 392, 263, 189, 0.66], 'b-chassis': [519, 392, 300, 174, 0.6], 'b-assis': [0, 591, 179, 173, 0.6], 'b-vol': [183, 591, 267, 170, 0.62], 'arbre': [454, 591, 153, 146, 0.6], 'b-boue': [611, 591, 146, 132, 0.6], 'b-foin': [761, 591, 170, 120, 0.62], 'b-tonneau': [0, 768, 137, 116, 0.6], 'b-cochon': [141, 768, 192, 108, 0.62], 'corbeaux': [337, 768, 190, 94, 0.5], 'nuage': [531, 768, 246, 82, 0.5], 'b-bras': [0, 888, 319, 54, 0.6], 'b-mare': [323, 888, 273, 45, 0.62]};
  // largeur et hauteur utiles de chaque rencontre, en unités du monde
  var O = { foin: [230, 150], tente: [380, 270], vache: [320, 215], tonneau: [150, 125], cochon: [220, 120], boue: [370, 25], corbeaux: [230, 110] };
  /* règles pures, sans image ni son */
  var R = {
    alea: function (g) { return function () { g = (g + 0x6D2B79F5) | 0; var t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
    neuf: function (g) { return { g: g, x: 0, y: 330, vx: 0, vy: 0, p: 2, t: 0, porte: 0, sol: 0, fin: '', o: [], al: R.alea(g), bout: 500 }; },
    semer: function (e, loin) {
      while (e.bout < loin) {
        var r = e.al, x = e.bout += 430 + r() * 460, boue = x < 1900 ? 0 : Math.min(9, 1 + x / 2600), l = [['foin', 4], ['tente', 2], ['vache', 3], ['tonneau', 3], ['cochon', 1.6], ['boue', boue]], s = 0, k; l.forEach(function (q) { s += q[1]; }); s *= r(); for (k = 0; s > l[k][1]; k++) s -= l[k][1];
        e.o.push({ k: l[k][0], x: x, y: 0, x0: x }); if (r() < 0.3) { var a = x + 210; e.o.push({ k: 'corbeaux', x: a, y: 420 + r() * 620, x0: a }); }
      }
    },
    tirer: function (e, force, angle) { var v = 1000 + 1450 * force; e.vx = v * Math.cos(angle); e.vy = v * Math.sin(angle); R.semer(e, 4000); },
    prout: function (e) { if (!e.p || e.fin || e.porte) return false; e.p--; e.vy = Math.max(e.vy, 0) * 0.6 + 640; e.vx = Math.min(2600, e.vx + 230); e.sol = 0; return true; },
    // avance de dt ; renvoie ce qui s'est passé : 'foin', 'sol', 'lache', 'stop'...
    avance: function (e, dt) {
      if (e.fin) return ''; e.t += dt; R.semer(e, e.x + 4200);
      if (e.porte > 0) { e.porte -= dt; e.x += 950 * dt; if (e.sur) { e.sur.x = e.x; } e.y = 105 + Math.abs(Math.sin(e.porte * 11)) * 26; if (e.porte <= 0) { e.vx = 1120; e.vy = 820; e.sur = null; return 'lache'; } return ''; }
      e.x += e.vx * dt; e.y += e.vy * dt; e.vy -= G * dt;
      for (var i = 0; i < e.o.length; i++) {
        var q = e.o[i], c = O[q.k]; if (q.pris || q.x - c[0] / 2 > e.x) continue; if (q.x + c[0] / 2 < e.x) { if (q.x < e.x - 2500) e.o.splice(i--, 1); continue; }
        if (e.y > q.y + c[1] || e.y < q.y - 60) continue;
        if (q.k !== 'corbeaux' && q.k !== 'boue' && e.vy > 300) continue;
        q.pris = e.t; e.sol = 0;
        if (q.k === 'boue') { e.y = 0; e.vx = e.vy = 0; e.fin = 'boue'; return 'boue'; }
        if (q.k === 'foin') { e.vy = Math.max(780, -e.vy * 0.95); e.vx *= 0.94; }
        else if (q.k === 'tente') { e.vy = Math.min(1900, Math.max(1150, -e.vy * 1.12)); e.vx = Math.max(e.vx, 420); }
        else if (q.k === 'vache') { e.vy = Math.max(760, -e.vy * 0.7); e.vx = Math.min(2600, e.vx + 480); }
        else if (q.k === 'tonneau') { e.vy = Math.max(560, -e.vy * 0.75); e.vx = Math.min(2600, e.vx * 1.15 + 160); }
        else if (q.k === 'corbeaux') { e.vy = Math.max(e.vy, 0) + 430; }
        else { e.porte = 1.25; e.sur = q; e.vx = e.vy = 0; }
        if (q.k !== 'corbeaux') e.p = Math.min(2, e.p + 1); return q.k;
      }
      if (e.y <= 0) {
        e.y = 0; if (e.vy < -260) { e.vy *= -0.52; e.vx *= 0.74; e.sol = 0; return 'sol'; }
        e.vy = 0; e.sol = 1; e.vx -= Math.min(e.vx, 900 * dt); if (e.vx < 12) { e.fin = 'sol'; return 'stop'; } return '';
      }
      return '';
    },
    pas: function (e) { return Math.max(0, Math.round(e.x / PAS)); }
  };
  FOF.BouffonRegles = R;
  if (FOF.PEINTES && !FOF.PEINTES.noms.bouffon) { FOF.PEINTES.noms.bouffon = 'bonnetFou'; FOF.PEINTES.dessins.bonnetFou = [[['M26 74Q24 50 34 42Q22 38 14 56Q4 32 24 24Q40 20 46 34Q44 16 56 6Q66 20 62 36Q70 20 84 26Q100 36 90 58Q82 40 70 44Q78 54 76 74ZM24 80L78 80L76 92L26 92ZM14 58A6 6 0 1 1 13.9 58ZM90 60A6 6 0 1 1 89.9 60Z']]]; }
  var im = null, redessiner = null, calme = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var CHEMIN = { ciel: 'macon-ciel', decor: 'bouffon-decor', sol: 'bouffon-sol', collines: 'bouffon-collines' };
  function charger() { if (im) return; im = {}; Object.keys(CHEMIN).forEach(function (n) { var i = new Image(); i.onload = function () { i.pret = true; if (redessiner) redessiner(); }; i.src = IMG + CHEMIN[n] + '.webp'; im[n] = i; }); }
  function fixe() { return calme.matches || FOF.animOn === false; }

  FOF.Minijeux.enregistrer({ id: 'bouffon', nom: T.nom, regles: T.regles, ic: 'bouffon', creer: function (api) {
    var e, phase, temps = 0, force = 0, angle = 0, bras = -0.75, lance = 0, cam = { x: 0, z: 1, y: 0 }, tour = 0, grains = [], mots = [], boucle = 0, avant = 0, finT = 0, fini = null, mot = '', dernier = 0, secousse = 0, reste = 0;
    function dist() { return R.pas(e); }
    function garder() { api.ecrire('bouffon-partie', phase === 'vol' ? { g: e.g, x: e.x, y: e.y, vx: e.porte ? 1100 : e.vx, vy: e.porte ? 700 : e.vy, p: e.p } : null); }
    function nouveau() { e = R.neuf(Math.random() * 1e9 | 0); R.semer(e, 4000); phase = 'force'; temps = 0; bras = -0.75; lance = 0; cam = { x: 0, z: 1, y: 0 }; tour = 0; grains = []; mots = []; fini = null; mot = ''; dernier = 0; secousse = 0; reste = 0; garder(); api.debut('bouffon'); }
    function retrouver() {
      var v = api.lire('bouffon-partie', null); if (!v || ['g', 'x', 'y', 'vx', 'vy', 'p'].some(function (k) { return typeof v[k] !== 'number' || !isFinite(v[k]); }) || v.x < 0 || v.x > 1e6 || v.y < 0 || v.y > 2e4) return false;
      e = R.neuf(v.g); R.semer(e, v.x + 4200); e.o = e.o.filter(function (q) { return q.x > v.x - 900; }); e.o.forEach(function (q) { if (q.x < v.x + 120) q.pris = -9; }); e.x = v.x; e.y = v.y; e.vx = Math.max(0, Math.min(2600, v.vx)); e.vy = Math.max(-3000, Math.min(2500, v.vy)); e.p = Math.max(0, Math.min(2, v.p | 0)); phase = 'vol'; bras = 1.1; lance = 1; fini = null; dernier = Math.floor(dist() / 100); cadrer(1); return true;
    }
    function jauge() { return phase === 'force' ? 0.5 - 0.5 * Math.cos(temps * 2 * Math.PI / 1.25) : 0; }
    function visee() { return (43 - 33 * Math.cos(temps * 2 * Math.PI / 1.7)) * Math.PI / 180; }
    function toile() { return document.querySelector('.mlp-bouffon'); }
    function etat() { return fini ? '<b>' + T.fin(fini.d) + '</b> ' + (fini.rec ? T.record : fini.mot) : mot || (phase === 'force' ? T.force : phase === 'angle' ? T.angle : T.vol); }
    function dire() { var q = document.querySelector('.bfn-etat'); if (q && q.innerHTML !== etat()) q.innerHTML = etat(); }
    function geste() {
      if (phase === 'fini') { if (finT > 0.6) { nouveau(); api.rendre(); } return; }
      if (phase === 'force') { force = jauge(); phase = 'angle'; temps = 0; api.son('tap'); dire(); }
      else if (phase === 'angle') { angle = visee(); phase = 'part'; temps = 0; api.son('mallet'); mot = ''; dire(); }
      else if (phase === 'vol' && R.prout(e)) { api.son('vent'); crier('prout'); nuage(e.x - 50, e.y + 20, 12, '#e6d08a', -1); dire(); }
      tourner();
    }
    function crier(k) { var l = T.cris[k]; if (!l) return; mots.push({ t: 0, s: l[Math.random() * l.length | 0], x: e.x, y: e.y + 215 }); mots = mots.slice(-3); }
    function nuage(x, y, k, c, sens) { if (fixe()) return; for (var i = 0; i < k; i++) grains.push({ x: x + (Math.random() - 0.5) * 60, y: y + Math.random() * 20, vx: (Math.random() - 0.5) * 320 + (sens || 0) * 260, vy: 60 + Math.random() * 260, t: 0, r: 8 + Math.random() * 16, c: c }); }
    var BRUIT = { foin: 'drape', tente: 'drape', vache: 'vaches', tonneau: 'mallet', cochon: 'chevaux', boue: 'dip', corbeaux: 'corbeau' }, POUSSE = { foin: '#f4cf84', tente: '#e6c9a6', vache: '#e8b896', tonneau: '#e0a070', cochon: '#e8b896', boue: '#6a4238', corbeaux: '#3a2a5a', sol: '#c9a68a' };
    function arrive(q) {
      api.son(q); crier(q); if (POUSSE[q]) nuage(e.x, e.y, q === 'boue' ? 26 : q === 'sol' ? 7 : 14, POUSSE[q]); if (q && q !== 'sol' && q !== 'corbeaux' && q !== 'lache') secousse = 1;
      if (e.fin) finir(); else garder();
    }
    function finir() { var d = dist(), l = e.fin === 'boue' ? T.boue : T.sol; fini = { d: d, rec: d > 0 && api.record('bouffon', d, false), mot: l[Math.random() * l.length | 0] }; phase = 'fini'; finT = 0; api.son('fin'); if (fini.rec && d > 40) api.son('flag'); garder(); api.finie('bouffon', { score: d, record: fini.rec }); setTimeout(function () { if (fini && api.visible()) api.rendre(); }, 60); }
    function cadrer(k) { var z = Math.max(0.5, Math.min(1, 900 / (e.y + 420))), h = Math.max(0, e.y * cam.z - 560); cam.z += (z - cam.z) * (k === 1 ? 1 : fini ? k : k * 0.5); cam.y += (h - cam.y) * (k === 1 ? 1 : Math.min(1, k * 2)); cam.x = phase === 'vol' || phase === 'fini' ? e.x : 0; }

    /* ---------- dessin ---------- */
    function pose(x, nom, cx, cy, l, a, ecrase) { var q = D[nom], h = l * q[3] / q[2]; x.save(); x.translate(cx, cy); if (a) x.rotate(a); if (ecrase) x.scale(1 + ecrase * 0.16, 1 - ecrase * 0.3); x.drawImage(im.decor, q[0], q[1], q[2], q[3], -l / 2, -h, l, h); x.restore(); }
    function milieu(x, nom, cx, cy, l, a) { var q = D[nom], h = l * q[3] / q[2]; x.save(); x.translate(cx, cy); x.rotate(a); x.drawImage(im.decor, q[0], q[1], q[2], q[3], -l / 2, -h / 2, l, h); x.restore(); }
    function ecrire(x, s, a, y, t, c, al) { x.font = '600 ' + t + 'px "Grenze Gotisch", Grenze, serif'; x.textAlign = al; x.lineJoin = 'round'; x.strokeStyle = 'rgba(23,16,43,.85)'; x.lineWidth = t / 6; x.strokeText(s, a, y); x.fillStyle = c; x.fillText(s, a, y); }
    function bande(x, i, dec, y, k) { var w = i.width * k, a = -(((dec % w) + w) % w); for (; a < COTE; a += w - 0.5) x.drawImage(i, a, y, w, i.height * k); }
    function dessiner(t) {
      var c = toile(); if (!c || !im || !Object.keys(CHEMIN).every(function (n) { return im[n].pret; })) return;
      var x = c.getContext('2d'), s = c.width / COTE, v = fixe() ? 0 : t; x.setTransform(s, 0, 0, s, 0, 0); x.imageSmoothingQuality = 'high';
      var sw = im.ciel.width, sh = im.ciel.height, h = Math.max(0, sh - sw - 40 - cam.y * 0.12); x.drawImage(im.ciel, 0, h, sw, sw, 0, 0, COTE, COTE);
      if (secousse > 0 && !fixe()) x.translate(Math.sin(t * 90) * 7 * secousse, Math.cos(t * 70) * 6 * secousse);
      var z = cam.z, ox = phase === 'vol' || phase === 'fini' ? 330 : 400; if (lance < 1) ox = 400; else if (phase === 'vol' && e.x < 900) ox = 400 - 70 * e.x / 900;
      var X = function (a) { return (a - cam.x) * z + ox; }, Y = function (a) { return SOL - a * z + cam.y; };
      // nuages, collines et bâtisses au loin : ils défilent moins vite
      var i, k0, l0, a; for (i = Math.floor(cam.x * 0.06 / 620) - 1, k0 = 0; k0 < 4; k0++, i++) pose(x, 'nuage', i * 620 - cam.x * 0.06 + 300, 330 + (i * 37 % 5) * 34 + cam.y * 0.3, 250 + (i * 53 % 4) * 40);
      var cy = SOL - 250 + cam.y * 0.45; x.fillStyle = '#35203f'; x.fillRect(-20, cy + 285, COTE + 40, COTE); bande(x, im.collines, cam.x * 0.14, cy, 1.15);
      x.globalAlpha = 0.9; l0 = ['arbre', 'b-chateau', 'arbre', 'moulin', 'arbre', 'eglise', 'arbre']; for (i = Math.floor(cam.x * 0.34 / 430) - 1, k0 = 0; k0 < 5; k0++, i++) { a = l0[((i % 7) + 7) % 7]; if (i > -1) pose(x, a, i * 430 + 620 - cam.x * 0.34, SOL + 8 + cam.y * 0.8, { arbre: 130, 'b-chateau': 360, moulin: 190, eglise: 150 }[a] + (i * 31 % 3) * 16); } x.globalAlpha = 1;
      // sol
      var gy = Y(0); if (gy < COTE + 40) { x.fillStyle = '#1d1520'; x.fillRect(-20, gy + 40, COTE + 40, COTE); bande(x, im.sol, (cam.x - ox / z) * z, gy - 28 * z, z); }
      // bornes tous les cent pas, drapeau du record
      for (i = Math.max(1, Math.floor((cam.x - ox / z) / PAS / 100)); X(i * 100 * PAS) < COTE + 80; i++) { a = X(i * 100 * PAS); x.fillStyle = '#4a2c38'; x.fillRect(a - 6 * z, gy - 120 * z, 12 * z, 124 * z); x.fillStyle = '#7d4f44'; x.fillRect(a - 52 * z, gy - 150 * z, 104 * z, 50 * z); x.fillStyle = '#e0a070'; x.fillRect(a - 52 * z, gy - 150 * z, 104 * z, 4 * z); x.font = '600 ' + 42 * z + 'px Grenze, serif'; x.textAlign = 'center'; x.fillStyle = '#ffe9d2'; x.fillText(i * 100, a, gy - 112 * z); }
      var rec = api.meilleur('bouffon') || 0; if (rec > 20) { a = X(rec * PAS); if (a > -160 && a < COTE + 60) { x.fillStyle = '#2a1434'; x.fillRect(a - 5 * z, gy - 300 * z, 10 * z, 304 * z); x.fillStyle = '#e02234'; x.beginPath(); x.moveTo(a + 5 * z, gy - 298 * z); for (i = 0; i <= 10; i++) x.lineTo(a + (5 + i * 13) * z, gy - (298 - Math.sin(i * 0.7 - v * 5) * i * 1.2 - i * 1.5) * z); for (i = 10; i >= 0; i--) x.lineTo(a + (5 + i * 13) * z, gy - (222 - Math.sin(i * 0.7 - v * 5) * i * 1.2 + i * 2) * z); x.fill(); } }
      if (X(0) > -400) { milieu(x, 'b-bras', X(0), Y(0), 0.01, 0); x.save(); x.translate(X(0), Y(207)); x.scale(z, z); x.rotate(bras); var q = D['b-bras']; x.drawImage(im.decor, q[0], q[1], q[2], q[3], -278, -45, 420, 420 * q[3] / q[2]); x.restore(); }
      e.o.forEach(function (o) {
        var c0 = O[o.k], a = X(o.x), d = o.pris ? e.t - o.pris : 9, ec = d < 0.35 ? Math.sin(d / 0.35 * Math.PI) : 0; if (a < -400 || a > COTE + 400) return;
        if (o.k === 'corbeaux') { if (o.pris && d > 0.05) { milieu(x, 'corbeaux', a + d * 500 * z, Y(o.y + 60 + d * 500), c0[0] * z, -0.3); } else milieu(x, 'corbeaux', a, Y(o.y + 60 + Math.sin(v * 3 + o.x) * 14), c0[0] * z, 0); return; }
        if (o.k === 'boue') { pose(x, 'b-mare', a, Y(-34), (c0[0] + 20) * z); return; }
        if (o.k === 'tonneau' && o.pris) { milieu(x, 'b-tonneau', a - Math.min(d, 1.2) * 200 * z, Y(62), 150 * z, -Math.min(d, 1.2) * 4); return; }
        pose(x, 'b-' + o.k, a, Y(o.k === 'cochon' && e.sur === o ? Math.abs(Math.sin(e.porte * 11)) * 22 : -6), c0[0] * z, o.k === 'cochon' && e.sur === o ? Math.sin(e.porte * 22) * 0.06 : 0, o.k === 'cochon' ? 0 : ec);
      });
      grains.forEach(function (g) { x.globalAlpha = Math.max(0, 0.75 - g.t); x.fillStyle = g.c; x.beginPath(); x.arc(X(g.x), Y(g.y), g.r * (1 + g.t * 2) * z, 0, 6.3); x.fill(); }); x.globalAlpha = 1;
      // le bouffon
      if (phase === 'vol' || phase === 'fini') {
        var bx = X(e.x), by = Y(e.y), m = Math.max(z, 0.8);
        if (e.fin === 'boue') { pose(x, 'b-boue', bx, Y(-8), 130 * m, Math.sin(v * 9) * 0.07); pose(x, 'b-mare', bx, Y(-52), 190 * m); }
        else if (e.fin) { pose(x, 'b-assis', bx, Y(-10), 165 * m, Math.sin(v * 2) * 0.04); for (i = 0; i < 3; i++) etoile(x, bx + Math.cos(v * 3 + i * 2.1) * 80 * m, by - 175 * m + Math.sin(v * 3 + i * 2.1) * 16 * m, 13 * m); }
        else if (e.porte) pose(x, 'b-assis', bx, by + 12, 140 * m, Math.sin(e.porte * 22) * 0.1);
        else if (e.sol) milieu(x, 'b-vol', bx, by - 36 * m, 230 * m, 0.25);
        else if (Math.hypot(e.vx, e.vy) > 1250) milieu(x, 'b-vol', bx, by - 60 * m, 240 * m, -Math.atan2(e.vy, e.vx) * 0.9 + 0.3);
        else milieu(x, 'b-tourne', bx, by - 70 * m, 165 * m, tour);
        if (by < 20) ecrire(x, '▲', bx, 60, 60, '#ffe9d2', 'center');
      } else { x.save(); x.translate(X(0), Y(207)); x.rotate(bras); x.translate(-222, 0); x.rotate(-bras * 0.9); pose(x, 'b-tourne', 0, 26, 140, phase === 'part' ? 0 : Math.sin(v * 7) * 0.05); x.restore(); }
      if (X(0) > -400) pose(x, 'b-chassis', X(0), Y(-4), 420 * z);
      if (phase === 'force') cadran(x, jauge()); else if (phase === 'angle') fleche(x, visee(), v);
      mots.forEach(function (w) { x.globalAlpha = Math.max(0, 1 - w.t / 0.9); ecrire(x, w.s, Math.min(860, Math.max(240, X(w.x))), Math.max(260, Y(w.y) - w.t * 90), 84, '#ffe9d2', 'center'); }); x.globalAlpha = 1;
      x.setTransform(s, 0, 0, s, 0, 0); if (lance >= 1) { ecrire(x, String(dist()), 40, 132, 130, '#ffe9d2', 'left'); var lw = x.measureText(String(dist())).width; ecrire(x, T.pas, 62 + lw, 132, 56, '#ffe9d2', 'left'); }
      if (phase === 'vol') for (i = 0; i < 2; i++) bouffee(x, 1040 - i * 88, 84, i < e.p);
    }
    function etoile(x, a, y, r) { x.fillStyle = '#ffcf6a'; x.beginPath(); for (var i = 0; i < 10; i++) { var k = i % 2 ? r * 0.45 : r, g = i * Math.PI / 5 - 1.57; x.lineTo(a + Math.cos(g) * k, y + Math.sin(g) * k); } x.fill(); }
    function bouffee(x, a, y, plein) { x.beginPath(); [[-15, 7, 17], [13, 8, 19], [0, -9, 21]].forEach(function (q) { x.moveTo(a + q[0] + q[2], y + q[1]); x.arc(a + q[0], y + q[1], q[2], 0, 6.3); }); x.lineWidth = 12; x.strokeStyle = 'rgba(23,16,43,.85)'; x.stroke(); x.fillStyle = plein ? '#f2dc94' : '#4a3a5c'; x.fill(); }
    function cadran(x, f) { var a = 690, y = 760, h = 470; x.fillStyle = 'rgba(23,16,43,.85)'; x.fillRect(a - 12, y - h - 12, 94, h + 24); x.fillStyle = '#4a3a5c'; x.fillRect(a, y - h, 70, h); var g = x.createLinearGradient(0, y, 0, y - h); g.addColorStop(0, '#8a5a6a'); g.addColorStop(0.7, '#f0a060'); g.addColorStop(1, '#e02234'); x.fillStyle = g; x.fillRect(a, y - h * f, 70, h * f); x.fillStyle = '#ffe9d2'; x.fillRect(a - 22, y - h * f - 5, 114, 10); ecrire(x, T.mForce, a + 35, y - h - 40, 64, '#ffe9d2', 'center'); }
    function fleche(x, g, v) { x.save(); x.translate(400, SOL - 207); x.strokeStyle = 'rgba(23,16,43,.7)'; x.lineWidth = 26; x.beginPath(); x.arc(0, 0, 420, -76 * Math.PI / 180, -10 * Math.PI / 180); x.stroke(); x.strokeStyle = '#e0a070'; x.lineWidth = 8; x.stroke(); x.rotate(-g); x.fillStyle = 'rgba(23,16,43,.85)'; x.beginPath(); x.moveTo(110, -20); x.lineTo(390, -20); x.lineTo(390, -52); x.lineTo(486, 0); x.lineTo(390, 52); x.lineTo(390, 20); x.lineTo(110, 20); x.fill(); x.fillStyle = '#ffe9d2'; x.beginPath(); x.moveTo(122, -10); x.lineTo(402, -10); x.lineTo(402, -32); x.lineTo(464, 0); x.lineTo(402, 32); x.lineTo(402, 10); x.lineTo(122, 10); x.fill(); x.restore(); ecrire(x, T.mAngle, 700, 190, 64, '#ffe9d2', 'center'); }
    function image(t) {
      boucle = 0; if (!api.visible() || !toile()) return; var dt = Math.min(0.05, (t - avant) / 1000); avant = t; temps += dt;
      if (phase === 'part') { bras = -0.75 + Math.min(1, temps / 0.13) * 1.85; if (temps >= 0.13) { R.tirer(e, force, angle); phase = 'vol'; lance = 1; nuage(0, 300, 10, '#c9a68a'); garder(); } }
      else if (phase === 'vol') {
        reste += dt; while (reste > 1 / 120 && phase === 'vol') { reste -= 1 / 120; var q = R.avance(e, 1 / 120); if (q) arrive(q); }
        tour += dt * (2 + e.vx / 260); var d = Math.floor(dist() / 100); if (d > dernier) { dernier = d; var p = T.paliers.filter(function (w) { return w[0] === d; })[0]; if (p) { mot = '<b>' + p[1] + '</b>'; dire(); } }
      } else if (phase === 'fini') finT += dt;
      cadrer(1 - Math.exp(-dt * 6)); secousse = Math.max(0, secousse - dt * 5);
      grains.forEach(function (g) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vy -= 500 * dt; }); grains = grains.filter(function (g) { return g.t < 0.75; });
      mots.forEach(function (m) { m.t += dt; }); mots = mots.filter(function (m) { return m.t < 0.9; });
      dessiner(t / 1000); boucle = requestAnimationFrame(image);
    }
    function tourner() { if (!boucle) { avant = performance.now() - 16; boucle = requestAnimationFrame(image); } }
    R.etat = function () { return { phase: phase, force: jauge(), angle: visee(), e: e, d: dist() }; };   // pour les essais automatiques
    redessiner = function () { if (api.montre() && toile()) { dessiner(performance.now() / 1000); if (api.visible()) tourner(); } };
    document.addEventListener('touchstart', function (ev) { var w = ev.target.closest && ev.target.closest('.mlp-bouffon'); if (w && ev.cancelable) ev.preventDefault(); }, { passive: false });
    if (!retrouver()) nouveau();
    return {
      html: function () {
        charger(); var ici = document.activeElement, avait = ici && ici.classList && (ici.classList.contains('mlp-bouffon') || ici.classList.contains('bfn-rejouer')); Promise.resolve().then(function () { var c = toile(); if (!c) return; if (avait) c.focus({ preventScroll: true }); redessiner(); });
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div></div><p class="mlp-etat bfn-etat" aria-live="polite">' + etat() + '</p><canvas class="mlp-plateau mlp-bouffon" width="' + COTE + '" height="' + COTE + '" tabindex="0" role="application" aria-label="' + T.aide + '"></canvas>' +
          '<div class="mlp-pied"><span>' + T.meilleur(api.meilleur('bouffon') || 0) + '</span>' + (fini ? '<button type="button" class="bfn-rejouer">' + T.rejouer + '</button>' : '') + '</div></div>';
      },
      clic: function (ev) { if (ev.target.closest('.bfn-rejouer')) { nouveau(); return true; } return false; },
      appui: function (ev) { if (ev.target.closest('.mlp-bouffon') && !(ev.button > 0)) geste(); return false; },
      touche: function (ev) { var a = document.activeElement; if (!a || !a.classList.contains('mlp-bouffon') || ev.ctrlKey || ev.altKey || ev.metaKey || (ev.key !== ' ' && ev.key !== 'Enter')) return false; ev.preventDefault(); if (!ev.repeat) geste(); return false; },
      encours: function () { return phase === 'angle' || phase === 'part' || phase === 'vol'; },
      pause: function () { cancelAnimationFrame(boucle); boucle = 0; garder(); },
      reprise: function () { Promise.resolve().then(function () { redessiner(); }); }
    };
  } });
})(window.FOF = window.FOF || {});
