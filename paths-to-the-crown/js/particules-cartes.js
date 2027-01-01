/* Paths to the Crown - particules des cartes, une recette par carte.
   Une seule boucle pour toutes les cartes, arrêtée dès qu'il n'y a rien à dessiner. Aucune bibliothèque, aucun son.
   F.Particules = { suivre(racine), elan(carte), mode('repos'|'survol'), change(), arreter() } */
(function (F) {
  'use strict';
  var BASE = F.PARTICULES_ASSETS || 'assets/particules/';
  var REDUIT = matchMedia('(prefers-reduced-motion: reduce)');
  // Les recettes parlent en coordonnées de l'image : 800 x 488
  var CARTES = '.fc,.grande,.tl-rang,.tl-grande,[data-particules]', IMAGES = '.fc img.art,.grande img.art,[data-particules] img.art,.tl-rang[data-tcarte]>img,.tl-grande>img';
  var IW = 800, IH = 488;
  var RECETTES = {
    boutefeu: {
      images: { flamme: 'boutefeu-flamme.webp', halo: 'boutefeu-halo.webp', sol: 'boutefeu-sol.webp' },
      boite: [290, -50, 280, 350], pied: 262, pointe: 30, sol: [110, 262, 580, 208],
      // le bord de la flamme peinte : une braise naît toujours là, jamais dans le vide
      bord: [[473, 60], [471, 65], [469, 81], [468, 90], [434, 92], [466, 100], [414, 116], [467, 123], [460, 139], [458, 140], [452, 149], [450, 164], [457, 172], [464, 181], [466, 193], [469, 215]],
      couleurs: ['#ffd08a', '#eda35c', '#d9783a', '#a8442c'], dessine: feu, naitre: braise, vivre: vivreBraise, debit: [1.2, 6], max: 30, gerbe: 22, deborde: true
    },
    // deux ou trois petites plumes se détachent derrière l'aile, et le soleil scintille sur l'eau
    corbeau: {
      images: { p1: 'corbeau-plume1.webp', p2: 'corbeau-plume2.webp' },
      bord: [[196, 82], [214, 104], [232, 128], [262, 160], [292, 186], [306, 208], [326, 226], [276, 262], [268, 272]],
      eclats: [[201,409,'#df717f'],[317,410,'#ff866e'],[204,424,'#cf6d6b'],[297,453,'#f28677'],[303,413,'#ff876d'],[279,469,'#e67b64'],[330,418,'#ec796e'],[337,437,'#db7367'],[250,418,'#ff777e'],[274,344,'#ff9499'],[303,363,'#ff9b79'],[267,414,'#ff8884'],[221,408,'#f27e95'],[290,398,'#ff8773'],[254,453,'#e67567'],[227,371,'#ff828d'],[197,399,'#c06f81'],[284,423,'#f88a71'],[289,376,'#ff8c6e'],[313,433,'#dd746a'],[253,441,'#e9756f'],[231,418,'#f57982'],[270,397,'#ff8b72'],[255,486,'#d77066'],[253,380,'#ff8673'],[273,359,'#ff906e'],[272,383,'#ff8094'],[286,440,'#df756f'],[275,481,'#d36f6a'],[242,407,'#f17777'],[346,399,'#d26f73'],[270,426,'#ee8660'],[224,391,'#e87c76'],[256,427,'#ec786b'],[329,451,'#c96963'],[325,354,'#ff8b8c'],[235,462,'#cf6863'],[334,344,'#ff88a0'],[197,436,'#a45c6b'],[243,353,'#ff8784'],[271,371,'#ff8688'],[256,400,'#f1886f'],[235,429,'#e8836a'],[333,319,'#ff9fcb'],[302,381,'#f8846b'],[350,357,'#f27c8c'],[667,470,'#cf5279'],[653,470,'#c95082'],[688,468,'#d55d85'],[627,440,'#d15988'],[583,448,'#d15a84'],[750,436,'#dd5e79'],[470,441,'#df6090'],[713,468,'#d6587e'],[799,436,'#ca557f'],[540,447,'#d5607b'],[434,446,'#db6489'],[674,436,'#d2618a'],[639,450,'#c25882'],[649,440,'#c75875'],[799,457,'#cd5d7d'],[495,445,'#ce5584']],
      dessine: eau, naitre: plume, vivre: vivrePlume, debit: [.2, 1], max: 9, gerbe: 9
    },
    // la brume passe derrière le navire, la proue lève un peu d'écume, la lanterne respire
    ecumeurs: {
      images: { brume: 'ecumeurs-brume.webp', navire: 'ecumeurs-navire.webp', lanterne: 'ecumeurs-lanterne.webp', ecume: 'ecumeurs-ecume.webp' },
      dessine: mer, naitre: embrun, vivre: vivreEmbrun, debit: [1, 16], max: 46, gerbe: 34, parRafales: true
    },
    // le sable court au ras du sol, les étoiles scintillent, la lanterne respire
    caravanier: {
      images: { sable: 'caravanier-sable.webp', lanterne: 'caravanier-lanterne.webp' },
      etoiles: [[754,79],[636,50],[765,14],[787,50],[728,78],[697,87],[754,142],[417,21],[797,16],[501,25],[86,55],[627,106],[199,30],[717,196],[746,0],[598,39],[734,0],[618,52],[15,118],[96,23],[493,66],[145,49],[732,85],[725,153],[260,20],[648,126],[9,167],[485,51],[186,5],[555,41],[109,43],[74,118],[462,81],[583,184],[76,175],[516,68],[185,85],[112,176],[467,20],[28,133],[684,197],[249,84],[186,97],[509,73],[589,100],[290,88]],
      dessine: desert, naitre: grain, vivre: vivreGrain, debit: [5, 22], max: 60, gerbe: 34
    }
  };
  var NIV = { ultra: { ips: 30, dpr: 2, braises: 1, complet: true }, normal: { ips: 20, dpr: 1.25, braises: .5, complet: false } };

  var insts = [], racines = [], images = {}, boucle = 0, dernier = 0, modeRepos = true, vus = null, tailles = null, P;

  function niveau() { var n = F.Graphismes && F.Graphismes.niveau ? F.Graphismes.niveau() : 'ultra'; return NIV[n] || null; }
  function permis() { return F.animOn !== false && !REDUIT.matches && !!niveau(); }
  function charger(cle) {
    if (images[cle]) return images[cle]; var o = images[cle] = { pret: false }, l = Object.keys(RECETTES[cle].images), reste = l.length;
    l.forEach(function (n) { var i = new Image(); i.onload = function () { o[n] = i; if (!--reste) { o.pret = true; reveiller(); } }; i.src = /^data:/.test(RECETTES[cle].images[n]) ? RECETTES[cle].images[n] : BASE + RECETTES[cle].images[n]; });
    return o;
  }

  /* ---------- le feu ---------- */
  function onde(t, g) { return Math.sin(t * 2.1 + g) * .5 + Math.sin(t * 3.7 + g * 2.3) * .3 + Math.sin(t * 6.1 + g * 4.1) * .2; }
  // l'image est découpée en bandes couchées : le pied ne bouge pas, la pointe ondule, et l'onde monte
  // les bandes sont calées sur les pixels : sans cela, leurs bords se superposent et se voient
  function bandes(c, im, r, t, ampl, etire, pas, z, oy) {
    var b = r.boite, k = im.height / b[3], h = r.pied - r.pointe, sur = function (y) { return (Math.round((r.pied - (r.pied - y) * etire) * z + oy) - oy) / z; };
    for (var y = 0, y1 = sur(b[1]); y < b[3]; y += pas) {
      var iy = b[1] + y, u = Math.max(0, (r.pied - iy) / h), y2 = sur(iy + pas); if (iy > r.pied) break;
      var dx = ampl * Math.pow(u, 1.35) * (Math.sin(t * 5.2 - u * 7) * .55 + Math.sin(t * 8.3 - u * 11 + 1.7) * .25 + onde(t * .6, 2) * .6);
      if (y2 > y1) { c.drawImage(im, 0, y * k, im.width, pas * k, b[0] + dx + (r.pied - iy) * (etire - 1) * .38, y1, b[2], y2 - y1); y1 = y2; }
    }
  }
  function feu(c, o, t, k, n) {
    var r = o.r, im = o.im, v = .5 + .5 * onde(t, o.graine), pas = Math.max(2, (n.complet ? 1 : 2) / o.s), z = o.s * o.d, oy = (o.oy + o.haut) * o.d;
    // la lumière déjà peinte dans l'herbe respire avec la flamme
    c.globalAlpha = Math.min(1, k * (.10 + .34 * v)); c.drawImage(im.sol, r.sol[0], r.sol[1], r.sol[2], r.sol[3]);
    c.globalAlpha = Math.min(1, k * (.62 + .38 * v)); bandes(c, im.halo, r, t, 3.5 + 5 * k, 1 + .06 * k * v, pas, z, oy);
    c.globalAlpha = Math.min(1, k * 2.5); if (n.complet) bandes(c, im.flamme, r, t, 2 + 4 * k, 1 + .035 * k * v, pas, z, oy); else c.drawImage(im.flamme, r.boite[0], r.boite[1], r.boite[2], r.boite[3]);
  }

  /* ---------- les braises ---------- */
  function braise(o, force) {
    var b = o.r.bord[Math.random() * o.r.bord.length | 0], f = force || 0;
    o.br.push({ x: b[0], y: b[1], vx: 16 + Math.random() * 40 + f * (Math.random() * 190 - 80), vy: -(40 + Math.random() * 36) * (1 + f * 2.6), a: 0, vie: 1.5 + Math.random() * 1.9, r: 1.7 + Math.random() * 1.9, g: Math.random() * 6.28 });
  }
  function vivreBraise(c, p, u, o, dt, t, mini) {
    var C = o.r.couleurs; p.vx += (Math.sin(t * 2.3 + p.g + p.y * .03) * 46 - (p.vx - 30) * .7) * dt; p.vy += (-48 - p.vy) * .6 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    c.globalAlpha *= Math.min(1, p.a * 7) * Math.min(1, (1 - u) * 2.4) * (.72 + .28 * Math.sin(t * 9 + p.g * 5)); tache(c, p, Math.max(mini, p.r * (1 - u * .45)), 1.45, .78, C[Math.min(C.length - 1, u * C.length | 0)]);
  }
  function tache(c, p, R, l, h, couleur) { c.fillStyle = couleur; c.beginPath(); c.ellipse(p.x, p.y, R * l, R * h, Math.atan2(p.vy, p.vx), 0, 6.283); c.fill(); }
  function grains(c, o, dt, t, k, mini) {
    for (var i = o.br.length; i--;) { var p = o.br[i]; p.a += dt; if (p.a > p.vie) { o.br.splice(i, 1); continue; } c.globalAlpha = Math.min(1, k * 1.5); o.r.vivre(c, p, p.a / p.vie, o, dt, t, mini); }
  }
  function hasard(a, b) { return a + Math.random() * (b - a); }

  /* ---------- le corbeau ---------- */
  function eau(c, o, t, k, n) {
    var l = o.r.eclats; for (var i = 0; i < l.length; i += n.complet ? 1 : 2) {
      var e = l[i], a = Math.sin(t * (1.1 + i % 5 * .23) + i * 2.4); if (a < .25) continue; a = (a - .25) / .75;
      c.globalAlpha = Math.min(1, k * 1.3) * a * .85; c.fillStyle = e[2]; c.beginPath(); c.ellipse(e[0] + Math.sin(t * .8 + i) * 2, e[1], (4 + i % 4 * 1.6) * (.5 + .5 * a), 1.1 + i % 3 * .3, 0, 0, 6.283); c.fill();
    }
  }
  // l'oiseau vole vers la droite : ses plumes restent en arrière, planent et tombent
  function plume(o, force) {
    var b = o.r.bord[Math.random() * o.r.bord.length | 0], f = force || 0;
    o.br.push({ x: b[0], y: b[1], vx: -hasard(14, 30) - f * hasard(0, 110), vy: hasard(-10, 4) - f * hasard(0, 120), a: 0, vie: f ? hasard(1.1, 1.7) : hasard(3.6, 5.2), r: hasard(.25, .4) * (f ? 1.15 : 1), g: hasard(0, 6.28), i: Math.random() < .6 ? 'p1' : 'p2', s: Math.random() < .5 ? -1 : 1 });
  }
  function vivrePlume(c, p, u, o, dt, t, mini) {
    var b = Math.sin(p.a * 2.1 + p.g); p.vx += (-20 + b * 34 - p.vx) * 1.1 * dt; p.vy += (15 - Math.abs(b) * 17 - p.vy) * 1.3 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    var im = o.im[p.i], L = Math.max(mini * 15, 160 * p.r), a = .35 + b * .55 + p.g; if (!im) return;
    c.save(); c.globalAlpha *= Math.min(1, p.a * 3) * Math.min(1, (1 - u) * 4); c.translate(p.x, p.y); c.rotate(p.s * a); c.scale(1, .45 + .55 * Math.abs(Math.cos(p.a * 1.7 + p.g))); c.drawImage(im, -L / 2, -L * .17, L, L * .34); c.restore();
  }

  /* ---------- les écumeurs ---------- */
  // le navire va vers la gauche : la brume glisse vers la droite
  function nappes(c, im, l, t, k) { l.forEach(function (b) { var u = (t * b[3] / 1000 + b[4]) % 1; c.globalAlpha = Math.min(1, k * b[5] * Math.min(1, Math.sin(Math.PI * u) * 1.8)); c.drawImage(im, -b[2] + u * (IW + b[2]), b[0], b[2], b[1]); }); }
  function mer(c, o, t, k, n) {
    var im = o.im, v = .5 + .5 * onde(t * .8, o.graine);
    nappes(c, im.brume, [[20, 150, 640, 17, .2, .85], [120, 130, 560, 24, .62, 1.05], [215, 120, 620, 20, .9, 1.1]], t, k);
    c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.drawImage(im.navire, 0, 0, IW, IH); c.globalCompositeOperation = 'source-over';
    nappes(c, im.brume, n.complet ? [[335, 90, 600, 27, .35, .8], [395, 80, 700, 21, .8, .55]] : [[345, 90, 600, 27, .35, .8]], t, k);
    c.globalAlpha = Math.min(1, k * (.35 + .6 * Math.abs(Math.sin(t * .9)))); c.drawImage(im.ecume, 260 - 3 * Math.sin(t * .9), 382 - 1.5 * Math.sin(t * 1.3), 450, 26);
    c.globalAlpha = Math.min(1, k * (.25 + 1 * v)); c.drawImage(im.lanterne, 170, 195, 95, 90);
  }
  // une gerbe à chaque fois que la proue s'enfonce
  function embrun(o, force) { var f = force || 0, s = hasard(.5, 1); o.br.push({ x: hasard(250, 274), y: hasard(391, 399), vx: hasard(-62, 46) * s, vy: -hasard(50, 128) * s * (1 + f * 1.5), a: 0, vie: 2.4, r: hasard(.7, 1.9), g: 0 }); }
  function vivreEmbrun(c, p, u, o, dt, t, mini) {
    p.vy += 190 * dt; p.vx += 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > 402) { p.a = 9; return; }
    c.globalAlpha *= Math.min(1, p.a * 9) * (.85 - .25 * Math.min(1, p.a * 1.5)); tache(c, p, Math.max(mini * .8, p.r), 1.9, .6, p.r > 1.5 ? '#eef0da' : '#cfdccb');
  }

  /* ---------- le caravanier ---------- */
  function desert(c, o, t, k, n) {
    var im = o.im, v = .5 + .5 * onde(t * .7, o.graine), l = o.r.etoiles;
    for (var i = 0; i < l.length; i++) {
      var e = l[i], a = Math.max(0, Math.sin(t * (.9 + i % 7 * .21) + i * 1.9)); a *= a; if (a < .05) continue; var R = (i < 14 ? 3.6 : 2.5) * (.6 + .4 * a);
      c.globalAlpha = Math.min(1, k * 1.4) * a; c.fillStyle = '#fff3ea'; c.beginPath(); c.ellipse(e[0], e[1], R * .62, R * .62, 0, 0, 6.283); c.fill();
      c.globalAlpha *= .13; c.beginPath(); c.ellipse(e[0], e[1], R * 1.25, R * 1.25, 0, 0, 6.283); c.fill();
    }
    c.save(); c.translate(IW, 0); c.scale(-1, 1);   // le vent vient de la droite, face au dromadaire
    nappes(c, im.sable, n.complet ? [[205, 70, 560, 34, .1, .6], [352, 80, 620, 48, .55, .75], [400, 90, 700, 62, .2, .8]] : [[205, 70, 560, 34, .1, .6], [385, 90, 640, 55, .4, .9]], t, k); c.restore();
    c.globalAlpha = Math.min(1, k * (.2 + 1 * v)); c.drawImage(im.lanterne, 180, 220, 380, 260);
  }
  // les grains partent du sol, près des sabots, ou de la crête de la dune au loin
  function grain(o, force) {
    var f = force || 0, loin = !f && Math.random() < .35, s = [[296, 420], [360, 430], [424, 432], [372, 428]][Math.random() * 4 | 0];
    o.br.push({ x: loin ? (Math.random() < .5 ? hasard(640, 800) : hasard(110, 205)) : s[0] + hasard(-14, 14), y: loin ? hasard(236, 242) : s[1] + hasard(-3, 5), vx: -hasard(40, 105) * (1 + f), vy: -hasard(4, loin ? 16 : 34) * (1 + f * 2.2), a: 0, vie: hasard(1.3, 2.8), r: hasard(.8, 1.9), g: hasard(0, 6.28) });
  }
  function vivreGrain(c, p, u, o, dt, t, mini) {
    p.vx += (-72 + Math.sin(t * 1.9 + p.g) * 26 - p.vx) * dt; p.vy += (Math.sin(t * 2.6 + p.g * 2) * 22 + 5 - p.vy) * .9 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    var d = Math.hypot(p.x - 370, (p.y - 350) * 1.1); c.globalAlpha *= Math.min(1, p.a * 5) * Math.min(1, (1 - u) * 2.2) * .85; tache(c, p, Math.max(mini * .85, p.r), 2, .62, d < 105 ? '#ffc98a' : d < 210 ? '#e9a79c' : '#c493b6');
  }

  /* ---------- une carte ---------- */
  function coupe(el) { return getComputedStyle(el).overflow !== 'visible'; }
  function mesurer(o) {
    var n = niveau(), a = o.art, w = a.offsetWidth, h = a.offsetHeight; if (!n || !w || !h) return false;
    var x = 0, y = 0, e = a; while (e && e !== o.hote) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    // même cadrage que l'image : object-fit cover et object-position
    var s = Math.max(w / IW, h / IH), pos = getComputedStyle(a).objectPosition.split(' ').map(parseFloat);
    o.s = s; o.ox = (w - IW * s) * (isNaN(pos[0]) ? 50 : pos[0]) / 100; o.oy = (h - IH * s) * (isNaN(pos[1]) ? 50 : pos[1]) / 100;
    o.w = w; o.h = h; o.haut = Math.min(o.carte.classList.contains('tl-rang') ? 7 : h < 90 ? 10 : 18, Math.round(h * .2)); o.d = Math.min(n.dpr, window.devicePixelRatio || 1);
    var W = Math.ceil(w * o.d), H = Math.ceil((h + o.haut) * o.d); if (o.cv.width !== W) o.cv.width = W; if (o.cv.height !== H) o.cv.height = H;
    o.cv.style.cssText = 'position:absolute;pointer-events:none;z-index:1;left:' + x + 'px;top:' + (y - o.haut) + 'px;width:' + w + 'px;height:' + (h + o.haut) + 'px;filter:' + getComputedStyle(a).filter;   // une carte trop chère est ternie par le jeu : le feu prend le même voile
    // le débord s'efface vers le haut
    o.fondu = o.c.createLinearGradient(0, 0, 0, o.haut); o.fondu.addColorStop(0, 'rgba(0,0,0,1)'); o.fondu.addColorStop(1, 'rgba(0,0,0,0)');
    return true;
  }
  function cle(art) { var m = /units\/([a-z]+)\./.exec(art.getAttribute('data-unite') || art.getAttribute('src') || ''); return art.getAttribute('data-unite') || (m && m[1]); }
  function poser(art) {
    var k = cle(art), r = RECETTES[k]; if (!r || art._part) return; var carte = art.closest(CARTES) || art.parentElement;
    var hote = coupe(carte) ? carte.parentElement : carte; if (getComputedStyle(hote).position === 'static') hote.style.position = 'relative';
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'particules';
    var o = { cle: k, r: r, art: art, carte: carte, hote: hote, cv: cv, c: cv.getContext('2d'), k: 0, vu: true, elan: 0, br: [], dette: 0, graine: Math.random() * 9, im: charger(k) };
    // le jeu réécrit le marché à chaque geste : la carte reprend là où elle en était, sans rallumer le feu
    var a = anciens[k]; if (a && performance.now() - a.t < 400) { o.k = a.k; o.br = a.br; o.graine = a.graine; }
    art._part = o; hote.appendChild(cv); mesurer(o); insts.push(o); if (vus) vus.observe(art); if (tailles) tailles.observe(art);
  }
  var anciens = {};
  function retirer(o) { var i = insts.indexOf(o); if (i >= 0) insts.splice(i, 1); anciens[o.cle] = { t: performance.now(), k: o.k, br: o.br, graine: o.graine }; o.art._part = null; o.cv.remove(); if (vus) vus.unobserve(o.art); if (tailles) tailles.unobserve(o.art); }
  function relire() {
    insts.slice().forEach(function (o) { if (!o.art.isConnected || !o.cv.isConnected || !permis()) retirer(o); });
    if (permis()) racines.forEach(function (r) { r.querySelectorAll(IMAGES).forEach(poser); }); reveiller();
  }

  function dessiner(o, dt, t, n) {
    var vif = /ouverte|tl-grande/.test(o.carte.className) || o.carte.matches(':hover,:focus-within'), but = vif ? (/tl-grande/.test(o.carte.className) ? .7 : .9) : modeRepos ? .5 : 0;
    o.elan = Math.max(0, o.elan - dt * 1.25); but += o.elan * .6; o.k += (but - o.k) * Math.min(1, dt * (but > o.k ? 6 : 2.6));
    if (o.k < .012 && !but) { if (o.allume) { o.c.setTransform(1, 0, 0, 1, 0, 0); o.c.clearRect(0, 0, o.cv.width, o.cv.height); o.allume = false; o.br.length = 0; } return false; }
    o.allume = true; var c = o.c, d = o.d, z = o.s * d;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, o.cv.width, o.cv.height);
    c.setTransform(z, 0, 0, z, o.ox * d, (o.oy + o.haut) * d); 
    // seuls le feu et les grains dépassent du cadre, jamais le décor
    c.save(); if (!o.r.deborde) { c.beginPath(); c.rect(-o.ox / o.s, -o.oy / o.s, o.w / o.s, o.h / o.s); c.clip(); } o.r.dessine(c, o, t, o.k, n); c.restore();
    o.dette += dt * n.braises * (o.r.debit[0] + o.r.debit[1] * o.k * o.k) * (o.r.parRafales ? Math.max(0, Math.sin(t * 2.1)) * 2.6 : 1); while (o.dette > 1) { o.dette--; if (o.br.length < o.r.max) o.r.naitre(o); }
    grains(c, o, dt, t, o.k, .62 / o.s);
    c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.fillStyle = o.fondu; c.fillRect(0, 0, o.w, o.haut); c.globalCompositeOperation = 'source-over';
    return true;
  }
  function pas(dt, t) {
    var n = niveau(), actif = false, t0 = performance.now(); if (!n || !permis()) { relire(); return false; }
    for (var i = 0; i < insts.length; i++) { var o = insts[i]; if (!o.art.isConnected) { relire(); return true; } if (o.vu && o.im.pret && dessiner(o, dt, t, n)) actif = true; else if (!o.im.pret) actif = true; }
    for (i = gerbes.length; i--;) { actif = true; if (!gerbe(gerbes[i], dt, t)) gerbes.splice(i, 1); }
    P.cout = performance.now() - t0; P.images++; return actif;
  }
  function tour(now) {
    boucle = 0; if (document.hidden || P.manuel) return; var n = niveau(); if (!n) return;
    var e = now - dernier; if (e < 1000 / n.ips - 3) { boucle = requestAnimationFrame(tour); return; }
    dernier = now; if (pas(Math.min(.08, e / 1000), now / 1000)) boucle = requestAnimationFrame(tour);
  }
  function reveiller() { if (!boucle && !P.manuel && !document.hidden && (insts.length || gerbes.length)) { dernier = performance.now() - 34; boucle = requestAnimationFrame(tour); } }

  /* ---------- l'élan de l'achat : une gerbe posée au-dessus de la page, qui survit à la carte ---------- */
  var gerbes = [];
  function elan(carte) {
    var o = insts.filter(function (x) { return x.carte === carte || carte.contains(x.art); })[0]; if (!o || !permis()) return;
    o.elan = 1; var q = o.art.getBoundingClientRect(), M = 90, cv = document.createElement('canvas'), n = niveau(), d = Math.min(n.dpr, window.devicePixelRatio || 1);
    cv.width = Math.ceil(q.width * d); cv.height = Math.ceil((q.height + M) * d); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;pointer-events:none;z-index:60;left:' + q.left + 'px;top:' + (q.top - M) + 'px;width:' + q.width + 'px;height:' + (q.height + M) + 'px'; document.body.appendChild(cv);
    var g = { r: o.r, im: o.im, br: [], cv: cv, c: cv.getContext('2d'), d: d, s: o.s, ox: o.ox, oy: o.oy + M, w: q.width, h: q.height + M, a: 0 }, nb = Math.ceil(o.r.gerbe * (n.complet ? 1 : .5));
    for (var i = 0; i < nb; i++) { o.r.naitre(g, 1); if (o.r.vivre !== vivrePlume) g.br[i].vie = .7 + Math.random() * .9; g.br[i].r *= 1.35; } gerbes.push(g); reveiller();
  }
  function gerbe(g, dt, t) {
    var c = g.c, d = g.d; g.a += dt; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, g.cv.width, g.cv.height);
    if (!g.br.length || g.a > 1.7) { g.cv.remove(); return false; }
    c.setTransform(g.s * d, 0, 0, g.s * d, g.ox * d, g.oy * d); grains(c, g, dt, t, 1, 1.05 / g.s); return true;
  }

  function evt(e) { if (e.target.closest && e.target.closest(CARTES)) reveiller(); }
  P = F.Particules = {
    images: 0, cout: 0, manuel: false, pas: pas, recettes: RECETTES, insts: insts,
    suivre: function (racine) {
      if (!racine || racines.indexOf(racine) >= 0) return; racines.push(racine);
      if (!vus && window.IntersectionObserver) vus = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.target._part) x.target._part.vu = x.isIntersecting; }); reveiller(); });
      if (!tailles && window.ResizeObserver) tailles = new ResizeObserver(function (l) { l.forEach(function (x) { if (x.target._part) mesurer(x.target._part); }); reveiller(); });
      new MutationObserver(function (l) { if (l.some(function (m) { return [].some.call(m.addedNodes, function (x) { return x.className !== 'particules' && x.nodeType === 1; }) || m.removedNodes.length && !m.addedNodes.length && m.removedNodes[0].className !== 'particules'; })) relire(); }).observe(racine, { childList: true, subtree: true });
      racine.addEventListener('pointerover', evt); racine.addEventListener('focusin', evt); racine.addEventListener('click', evt); relire();
    },
    elan: elan, mode: function (m) { modeRepos = m !== 'survol'; reveiller(); }, change: function () { insts.slice().forEach(retirer); relire(); }, arreter: function () { insts.slice().forEach(retirer); racines.length = 0; }
  };
  document.addEventListener('visibilitychange', function () { if (!document.hidden) reveiller(); });
  if (REDUIT.addEventListener) REDUIT.addEventListener('change', relire);
})(window.FOF = window.FOF || {});
