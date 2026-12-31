/* Lobby, l'image : la traversée, puis la salle (mur, arches sur la mer, étendards, bougies, table de roi).
   Aucune donnée du salon ici : on reçoit S = { W, H, mode: 'pc' | 'tel' | 'plat', places, sieges: [j | null], jour, but, intro, depart, nefs }.
   j = { nom, hex, blason, la, pret, img: {} } ; ses états d'animation (s, m, d) sont gardés sur j, pour le suivre s'il change de place. */
(function (F) {
  'use strict';
  var P = F.Peintre, T = Math.PI * 2, img = {}, DUREE = 4.2;
  function une(n) { return img[n] ? Promise.resolve() : new Promise(function (ok) { var i = new Image(); i.onload = function () { img[n] = i; ok(); }; i.onerror = ok; i.src = (F.LOBBY_ASSETS || 'assets/lobby/') + n + '.webp'; }); }
  // seules les images du format demandé sont chargées
  function charger(mode) { var f = mode === 'tel' ? 'tel' : 'pc'; return Promise.all([F.Tissus.charger(['bateau', 'etendard'], F.LOBBY_ASSETS || 'assets/lobby/')].concat(['mer', 'table', 'tringle', 'mur-' + f + '-soir', 'mur-' + f + '-feu'].map(une))); }
  function lisse(k) { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); }
  function suivre(j, cle, but, dt, v) { var a = j[cle] || 0; return j[cle] = Math.abs(but - a) < .001 ? but : a + (but - a) * (1 - Math.exp(-dt * v)); }
  // le quai de la peinture (en pixels de mer.webp) : le navire passe derrière
  var QUAI = [[0, 1416], [150, 1403], [380, 1406], [470, 1420], [482, 1455], [470, 1486], [432, 1496], [440, 1565], [414, 1610], [414, 1700], [442, 1722], [428, 1770], [424, 1826], [560, 1846], [690, 1874], [707, 1912], [708, 2008], [640, 2095], [582, 2130], [576, 2204], [680, 2238], [696, 2300], [712, 2352], [690, 2440], [640, 2510], [628, 2620], [634, 2790], [600, 2880], [0, 2880]];
  function halo(x, X, Y, r, c, a) { var g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(' + c + ',' + a + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); }
  function voile(x, i, X, Y, w, h) { if (i) x.drawImage(i, X, Y, w, h); }

  function ombre(c) { var o = P.toile(200, 380), x = o.getContext('2d'); x.filter = 'blur(7px) brightness(0)'; x.drawImage(c, 22, 14, 150, 340); return o; }
  function alea(i, k) { var v = Math.sin(i * k) * 43758.5; return v - Math.floor(v); }
  // une touche couchée : quelques poils presque parallèles, bouts inégaux
  function touche(x, X, Y, l, e, i, coul, a) { x.strokeStyle = coul; for (var b = 0; b < 4; b++) { var r = alea(i * 7 + b, 12.9), q = alea(i * 5 + b, 78.2), d = l * (.5 - .22 * r), f = l * (.5 - .3 * q), y = Y + (b / 3 - .5) * e; x.globalAlpha = a * (.55 + .45 * r); x.lineWidth = Math.max(.7, e * (.24 + .22 * q)); x.beginPath(); x.moveTo(X - d, y + (r - .5) * e * .4); x.quadraticCurveTo(X, y - e * .22 * q, X + f, y + (q - .5) * e * .5); x.stroke(); } }
  // écume : un bouillon à l'étrave, presque rien le long de la coque, puis un sillage qui s'ouvre derrière la poupe
  var ECUME = ['#ffd09c', '#f5ae7c', '#d98a86', '#a87099'];
  function ecume(x, X, Y, w, t, A) {
    x.save(); x.lineCap = 'round'; var n = 96, i, f, r, q, g, s, dens;
    // l'ombre de la coque sur l'eau, pour qu'elle y trempe
    for (i = 0; i < 26; i++) { r = alea(i, 53.3); q = alea(i, 19.7); touche(x, X + w * (-.33 + .7 * (i + r) / 26), Y + w * (.002 + .012 * q), w * (.05 + .06 * r), w * .009, i, i % 3 ? '#2b1838' : '#4a2440', A * .5); }
    for (i = 0; i < n; i++) { r = alea(i, 127.1); q = alea(i, 311.7); g = alea(i, 74.7); f = (g + t * .085) % 1; s = Math.max(0, f - .56) / .44; dens = f < .16 ? 1 : f < .56 ? .16 : .75 * (1 - s); if (r > dens) continue;
      var on = Math.sin(f * 23 + 1.3) * .004 + Math.sin(f * 61) * .002, pr = Math.max(0, 1 - f / .16), cx = X + w * (.385 - f * 1.3), cy = Y + houle(cx, w, t) * .8 + w * (on + (q - .35) * (.010 + .022 * pr + s * .10) - pr * pr * .012); touche(x, cx, cy, w * (.016 + .05 * q + .02 * s) * (1 - s * .3), w * (.0028 + .0065 * g + .003 * pr), i, ECUME[Math.min(3, (pr > .4 ? 0 : 1) + (i % 3 ? 0 : 1) + (s > .4 ? 1 : 0))], A * Math.min(1, f * 18) * (1 - s * s) * (.45 + .4 * r / dens)); }
    x.restore();
  }
  // reflet : des touches couchées qui prennent leur couleur dans le navire retourné, plus rares et plus larges vers le bas
  function reflet(x, j, c, X, Y, w, fl, t, A) {
    var p = j.img.P; if (!p) { var o = P.toile(120, 120), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 120, 120); p = j.img.P = g.getImageData(0, 0, 120, 120).data; }
    var h = w * c.height / c.width, n = 620; x.save(); x.lineCap = 'round'; for (var i = 0; i < n; i++) { var r = alea(i, 91.7), q = alea(i, 47.3), v = Math.pow((i + r) / n, 1.2), on = Math.sin(t * 1.5 + i * 1.7) * .012 * (1 + v * 2.5), u = q, k = ((Math.max(0, fl - v * .80) * 119 | 0) * 120 + (u * 119 | 0)) * 4; if (p[k + 3] < 130) continue;
      var f = .78 - .12 * v; touche(x, X + (u - .5 + on) * w, Y + v * h * .5 + houle(X + (u - .5) * w, w, t - v * .8) * .8, w * (.035 + .075 * alea(i, 17.3)) * (1 + v * .6), h * .0105 * (.6 + r), i, 'rgb(' + (p[k] * f + 8 | 0) + ',' + (p[k + 1] * f * .86 + 4 | 0) + ',' + (p[k + 2] * f + 24 | 0) + ')', A * (.8 - .66 * v) * (.75 + .25 * Math.sin(t * 1.3 + i * 2.9))); } x.restore();
  }
  // la houle : la même pour la coque, le reflet et l'écume. Mer du soir, deux longues vagues lentes
  function houle(X, w, t) { var u = X / w; return w * (.0075 * Math.sin(u * 3.1 - t * .95) + .0035 * Math.sin(u * 6.7 - t * 1.55 + 1)); }
  var FL = .838, MAT = [.478, .140];   // ligne de flottaison et tête de mât dans la peinture
  function navire(x, j, X, Y, w, t, avecReflet) {
    var c = j.img.V || (j.img.V = F.Tissus.voile(j.blason, j.hex)), h = w * c.height / c.width, d0 = w * .3, av = houle(X + d0, w, t), ar = houle(X - d0, w, t), ho = (av + ar) / 2, ro = (av - ar) / (d0 * 2) * .8, rt = (houle(X + d0, w, t - .45) - houle(X - d0, w, t - .45)) / (d0 * 2) * .8 - ro, A = x.globalAlpha, z;
    if (avecReflet) reflet(x, j, c, X, Y, w, FL, t, A);
    x.save(); x.translate(X, Y + ho); x.rotate(ro); x.drawImage(c, -w / 2, -h * FL, w, h);
    // la voile et le fanion suivent la coque avec un temps de retard, et la voile respire
    var v = j.img.W || (j.img.W = F.Tissus.seule('bateau', c)), px = (MAT[0] - .5) * w, py = -h * .60; x.save(); x.translate(px, py); x.transform(1 + .007 * Math.sin(t * .8), 0, -rt * 1.3, 1, 0, 0); x.translate(-px, -py); x.drawImage(v, -w / 2, -h * FL, w, h); x.restore();
    var g = w * .034, L = w * .2, mx = (MAT[0] - .5) * w, y = -h * (FL - MAT[1]); x.beginPath(); x.moveTo(mx, y); for (z = 1; z < 9; z++) x.lineTo(mx + L * z / 8, y + Math.sin(t * 3.2 - z * .8 + rt * 20) * g * .4 * z / 8 + g * .5 * z / 8); for (z = 8; z >= 0; z--) x.lineTo(mx + L * z / 8, y + g * (1.3 - .9 * z / 8) + Math.sin(t * 3.2 - z * .8 + rt * 20) * g * .4 * z / 8); var d = x.createLinearGradient(mx, 0, mx + L, 0); d.addColorStop(0, P.mel(j.hex, '#ffb070', .3)); d.addColorStop(.45, P.mel(j.hex, '#2a1440', .28)); d.addColorStop(1, P.mel(j.hex, '#ff9a60', .25)); x.fillStyle = d; x.fill(); x.restore();
    ecume(x, X, Y, w, t, A);
  }

  // place 0 : le joueur de cet écran, au centre. p : x, yt haut de l'étendard, h, w, y du nom, bougie bx by bh
  function placer(S) {
    var W = S.W, H = S.H, p = [], i, tw, th, X, Y, yr, k, m = S.mode, pas, ya, yf;
    // le mur peint : une travée = une arche et un pilier de 2,2 m . g = largeur vue, bas, haut de l'image, bas et haut des arches, en mètres
    var g;
    if (m === 'tel') {
      g = [9.4, -.7, 9.6, 6.2, 8.15]; pas = W * .3; var haut = 112, A = H - 158 - haut - 116, st = A * .2, b = A * .315, w = Math.min(W * .2, b / 1.8), y1 = haut + st + 20, l1 = y1 + b + 1, y2 = l1 + 48, l2 = y2 + b + 1; yr = l2 + 56; tw = W * 1.3;
      for (i = 0; i < 6; i++) { var cx = W / 2 + (i % 3 - 1) * pas; p.push({ x: cx, yt: i < 3 ? y1 : y2, h: b, w: w, y: i < 3 ? l1 : l2, bx: cx + w * .76, by: (i < 3 ? y1 : y2) + b * .98, bh: Math.min(b * .46, 52) }); }
      p = [p[1], p[0], p[2], p[4], p[3], p[5]]; ya = haut; yf = haut + st; S.nv = { y: yf - 3, w: W * .24 };
    } else {
      g = [19.8, -1.35, 5.75, 1.3, 3.72];
      if (m === 'plat') { // téléphone à l'horizontale : une rangée, bougies posées sur l'appui des arches
        pas = W * .157; var h0 = H - 62 - 58 - 46, w0 = Math.min(pas * .56, h0 / 1.75); yr = H - 52; tw = W * 1.02; ya = 50; yf = 58 + h0 * .84;
        for (i = 0; i < 6; i++) p.push({ x: W / 2 + (i - 2.5) * pas, yt: 58, h: h0, w: w0, y: 58 + h0 + 2, bx: W / 2 + (i - 2) * pas, by: yf + 3, bh: Math.min(h0 * .36, 46) });
      } else {
        pas = Math.min(W * .145, 260); var bh = Math.min(96, H * .11), yt = Math.max(100, H * .125), yl, bw, hb; yr = H * .665; yl = yr - bh * 1.2 - 56; hb = Math.min(yl - 12 - yt, pas * .56 * 1.95); bw = hb / 1.9; yt += (yl - 12 - yt - hb) * .6; tw = Math.max(W, pas * 6.9); ya = yt + hb * .13; yf = yt + hb * .88;
        for (i = 0; i < 6; i++) p.push({ x: W / 2 + (i - 2.5) * pas, yt: yt, h: hb, w: bw, y: yl, bx: W / 2 + (i - 2.5) * pas, by: yr, bh: bh });
      }
      p = [p[2], p[3], p[1], p[4], p[0], p[5]]; S.nv = { y: yf - (yf - ya) * .06, w: pas * .95 };
    }
    S.hz = yf - (yf - ya) * .3;
    th = tw * .61; X = (W - tw) / 2; Y = Math.round(yr - th * (m === 'pc' ? .245 : .2) + th * .2) - th * .2; S.t = [X, Y, tw, th]; S.places = p;
    // la mer de la traversée
    var x0 = (S.mer = P.toile(W, H)).getContext('2d'), y0; x0.fillStyle = '#17102b'; x0.fillRect(0, 0, W, H); if (m === 'tel') { k = Math.max(W / 1050, H / 1900); y0 = -830 * k; voile(x0, img.mer, -640 * k, y0, 1920 * k, 2880 * k); } else { k = W / 1920; y0 = -Math.min(2880 * k - H, 1190 * k - H * .3); voile(x0, img.mer, 0, y0, W, 2880 * k); } S.hor = y0 + 1190 * k; var qx = (S.quai = P.toile(W, H)).getContext('2d'), dx = m === 'tel' ? -640 * k : 0; qx.filter = 'blur(1px)'; qx.beginPath(); QUAI.forEach(function (q) { qx.lineTo(q[0] * k + dx, q[1] * k + y0); }); qx.fill(); qx.filter = 'none'; qx.globalCompositeOperation = 'source-in'; qx.drawImage(S.mer, 0, 0); S.cap = m === 'tel' ? [W * .62, S.hor] : [1380 * k, S.hor + 30 * k];
    // la salle, de nuit et éclairée
    var yb = Math.round(Y + th * .2), sx = pas / 2.2, sy = (yb - yf) / (g[3] - g[1]), mh = (g[2] - g[1]) * sx, lim = Math.max(sx * .86, Math.min(sx * 1.16, sy)), noms = 'mur-' + (m === 'tel' ? 'tel' : 'pc') + '-'; mh = (g[2] - g[1]) * lim; var my0 = yf - (g[2] - g[3]) * lim; k = W / (m === 'tel' ? 700 : 1150); var xl = (S.large = P.toile(W, yb)).getContext('2d'); xl.fillStyle = '#a5607e'; xl.fillRect(0, 0, W, yb); voile(xl, img.mer, 0, S.hz - 1190 * k, 1920 * k, 2880 * k);
    var g_ = g; function cal(ft, quel) { var c = P.toile(W, H), x = c.getContext('2d'), g; x.save(); x.beginPath(); x.rect(0, yb, W, H); x.clip(); x.fillStyle = '#17102b'; x.fillRect(0, yb, W, H); x.filter = ft; voile(x, img.table, X, Y, tw, th); x.filter = 'none'; g = x.createLinearGradient(0, yb, 0, yb + th * .3); g.addColorStop(0, 'rgba(9,5,19,1)'); g.addColorStop(1, 'rgba(9,5,19,0)'); x.fillStyle = g; x.save(); x.beginPath(); x.moveTo(0, yb); x.lineTo(X + tw * .098, yb); x.lineTo(X + tw * .06, yb + th * .3); x.lineTo(0, yb + th * .3); x.moveTo(W, yb); x.lineTo(X + tw * .902, yb); x.lineTo(X + tw * .94, yb + th * .3); x.lineTo(W, yb + th * .3); x.clip(); x.fillRect(0, yb, W, th * .3); x.restore(); if (Y + th < H) { g = x.createLinearGradient(0, Y + th * .84, 0, Y + th); g.addColorStop(0, 'rgba(23,16,43,0)'); g.addColorStop(1, '#17102b'); x.fillStyle = g; x.fillRect(0, Y + th * .84, W, H); } x.restore(); x.save(); x.beginPath(); x.rect(0, 0, W, yb + 1); x.clip(); voile(x, img[noms + quel], W / 2 - g_[0] * sx / 2, my0, g_[0] * sx, mh); if (my0 > 0) { x.fillStyle = '#1a1030'; x.fillRect(0, 0, W, my0 + 1); } g = x.createLinearGradient(0, Math.max(0, my0), 0, Math.max(0, my0) + yb * .24); g.addColorStop(0, my0 > 0 ? 'rgba(26,16,48,1)' : 'rgba(14,7,30,.72)'); g.addColorStop(1, 'rgba(14,7,30,0)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, W, yb); for (var e = 0; e < 2; e++) { // le bas du mur se perd dans l'ombre de la pièce ; tout à fait noir de part et d'autre de la table
          var hb2 = Math.min(yb * .3, th * (e ? .24 : .15)); g = x.createLinearGradient(0, yb - hb2, 0, yb); g.addColorStop(0, 'rgba(9,5,19,0)'); g.addColorStop(.55, 'rgba(9,5,19,' + (e ? .5 : .28) + ')'); g.addColorStop(1, 'rgba(9,5,19,' + (e ? 1 : .8) + ')'); x.fillStyle = g; if (!e) { x.fillRect(0, yb - hb2, W, hb2 + 1); continue; }
          var ba = P.toile(W, hb2 + 1), bx = ba.getContext('2d'), gb = bx.createLinearGradient(0, 0, 0, hb2), gh = bx.createLinearGradient(0, 0, W, 0), bo = Math.max(.02, (X + tw * .1) / W); gb.addColorStop(0, 'rgba(9,5,19,0)'); gb.addColorStop(.6, 'rgba(9,5,19,.55)'); gb.addColorStop(1, 'rgba(9,5,19,1)'); bx.fillStyle = gb; bx.fillRect(0, 0, W, hb2 + 1); gh.addColorStop(0, '#000'); gh.addColorStop(Math.min(.3, bo * .8), '#000'); gh.addColorStop(Math.min(.45, bo * 1.7 + .05), 'rgba(0,0,0,0)'); gh.addColorStop(1 - Math.min(.45, bo * 1.7 + .05), 'rgba(0,0,0,0)'); gh.addColorStop(1 - Math.min(.3, bo * .8), '#000'); gh.addColorStop(1, '#000'); bx.globalCompositeOperation = 'destination-in'; bx.fillStyle = gh; bx.fillRect(0, 0, W, hb2 + 1); x.drawImage(ba, 0, yb - hb2); } x.restore(); return c; }
    S.nuit = cal('brightness(.4) saturate(.65) hue-rotate(12deg)', 'soir'); S.clair = cal('brightness(1.12) saturate(1.08)', 'feu'); S.masque = P.toile(W / 2, H / 2); S.bg = S.bg || P.bougie();
  }

  function traversee(x, t, S) {
    var k = (t - S.intro) / DUREE, W = S.W, H = S.H, tel = S.mode === 'tel', m = lisse(k / .86), z = 1 + lisse(k) * (tel ? .9 : 1.15), cx = S.cap[0], cy = S.cap[1], w = Math.min(W * (tel ? .74 : .4), H * .8) * (1 - m * .82), X0 = W * (tel ? .42 : .37), Y0 = H * .84, qx = cx + W * (tel ? .02 : -.06), qy = cy + H * (tel ? .045 : .062);   // le navire finit devant les rochers, jamais dessus
    x.save(); x.translate(cx, cy); x.scale(z, z); x.translate(-cx, -cy); x.drawImage(S.mer, 0, 0, W, H); halo(x, W * .32, S.hor, W * .42, '255,190,120', .2); navire(x, S.sieges[0], X0 + (qx - X0) * m, Y0 + (qy - Y0) * Math.pow(m, .8), w, t, true); x.drawImage(S.quai, 0, 0, W, H); x.restore(); return lisse((k - .88) / .12);
  }
  function dessiner(x, t, dt, S) {
    if (S.intro) { var f = S.sieges[0] ? traversee(x, t, S) : 1; if (f <= 0) return; x.save(); x.globalAlpha = f; x.fillStyle = '#17102b'; x.fillRect(0, 0, S.W, S.H); x.restore(); if (f < .999) return; }
    S.jour += (S.but - S.jour) * (1 - Math.exp(-dt * 1.4));
    var z = S.depart ? lisse((t - S.depart) / 2.6) : 0, W = S.W, H = S.H, petit = S.mode !== 'pc', my = Math.min(S.t[1] + S.t[3] * .46, H * .81); x.save(); if (z) { var e = 1 + z * 1.7; x.translate(W / 2, my + (H / 2 - my) * z); x.scale(e, e); x.translate(-W / 2, -my); }
    x.drawImage(S.large, 0, 0); S.nefs = S.nefs.filter(function (n) { return t - n.t < 4.4; }); S.nefs.forEach(function (n) { var w = S.nv.w; navire(x, n.j, -w * .6 + (W + w * 1.2) * (t - n.t) / 4.4, S.nv.y, w, t, false); }); x.drawImage(S.nuit, 0, 0, W, H);
    var m = S.masque, g = m.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, m.width, m.height); g.setTransform(.5, 0, 0, .5, 0, 0); if (S.jour > .9) { g.fillStyle = 'rgba(255,255,255,' + (S.jour - .9) * 5 + ')'; g.fillRect(0, 0, W, H); }
    S.places.forEach(function (p, i) { var j = S.sieges[i]; if (!j) return; var s = suivre(j, 's', j.la && j.pret ? 1 : 0, dt, 1.7), v = 1 + .05 * Math.sin(t * 7 + i * 2) + .03 * Math.sin(t * 13.3 + i); if (s > .01) { halo(g, p.bx, p.by - p.bh * (petit ? 1 : .3), (S.mode === 'tel' ? W * .34 : W * .2) * v, '255,255,255', .95 * s); if (petit) halo(g, p.x, S.t[1] + S.t[3] * .5, W * .4, '255,255,255', .4 * s); } });
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.drawImage(S.clair, 0, 0, m.width, m.height); x.drawImage(m, 0, 0, W, H);
    S.places.forEach(function (p, i) { var j = S.sieges[i], on = j && j.la, s = j ? j.s || 0 : 0, w = p.w, y = p.yt;
      if (on) { var c = j.img.A || (j.img.A = F.Tissus.etendard(j.blason, j.hex)), c2 = j.img.A2 || (j.img.A2 = P.sombre(c, .62)), d = lisse(suivre(j, 'd', 1, dt, 2.2)), o = suivre(j, 'm', j.pret ? 1 : .6, dt, 2.4) * d, n = 44, vent = .02 * s * w, bas = y;
        var om = S.ombre || (S.ombre = ombre(c)), cw = c.width, ch = c.height, oh = p.h * o; x.save(); x.beginPath(); x.rect(p.x - w, y, w * 2.4, oh + w * .1); x.clip(); x.globalAlpha = .75; x.drawImage(om, p.x - w * .56, y - w * .02, w * 1.36, p.h * 1.12); x.restore();   // ombre portée sur la pierre, vers la droite : le couchant vient de gauche
        for (var a = 0; a < n && a / n < o; a++) { var q = a / n, hh = Math.min(1 / n, o - q), dx = Math.sin(t * 1.7 + q * 4 + i * 1.7) * vent * q; if (s < .98) x.drawImage(c2, 0, q * ch, cw, hh * ch, p.x - w / 2 + dx, y + q * p.h, w, hh * p.h + .8); if (s > .02) { x.globalAlpha = s; x.drawImage(c, 0, q * ch, cw, hh * ch, p.x - w / 2 + dx, y + q * p.h, w, hh * p.h + .8); x.globalAlpha = 1; } bas = y + (q + hh) * p.h; }
        var ro = Math.max(0, 1 - Math.max(0, o - .72) / .24); if (ro > .02) { var e = w * .115 * ro, rx = p.x - w * .53, rl = w * 1.06, tis = s > .5 ? c : c2; x.fillStyle = 'rgba(8,4,20,.45)'; x.beginPath(); x.ellipse(p.x + w * .06, bas + e * .75, rl * .52, e * .9, 0, 0, T); x.fill();
          x.save(); x.beginPath(); x.ellipse(rx, bas, e * .42, e, 0, 0, T); x.rect(rx, bas - e, rl, e * 2); x.ellipse(rx + rl, bas, e * .42, e, 0, 0, T); x.clip(); x.drawImage(tis, cw * .12, ch * .66, cw * .76, ch * .07, rx - e, bas - e, rl + e * 2, e * 2); var gr = x.createLinearGradient(0, bas - e, 0, bas + e); gr.addColorStop(0, 'rgba(16,8,34,.45)'); gr.addColorStop(.32, 'rgba(255,196,140,.26)'); gr.addColorStop(.6, 'rgba(16,8,34,.12)'); gr.addColorStop(1, 'rgba(12,6,28,.82)'); x.fillStyle = gr; x.fillRect(rx - e, bas - e, rl + e * 2, e * 2); x.restore();
          x.strokeStyle = 'rgba(16,8,34,.7)'; x.lineWidth = Math.max(1, e * .1); x.beginPath(); x.ellipse(rx + rl, bas, e * .42, e, 0, 0, T); x.ellipse(rx + rl, bas, e * .2, e * .5, 0, 0, T); x.stroke(); } }
      if (img.tringle) { var tl = w * 1.46, tt = tl * img.tringle.height / img.tringle.width; x.drawImage(img.tringle, p.x - tl / 2, y - tt * .42, tl, tt); }
      var h = p.bh, bx = p.bx, by = p.by; if (s > .01) halo(x, bx, by - h, h * 1.7, '255,176,84', .42 * s); x.fillStyle = 'rgba(8,4,18,.5)'; x.beginPath(); x.ellipse(bx + h * .05, by - h * .05, h * .36, h * .08, 0, 0, T); x.fill();
      x.save(); x.globalAlpha = on ? 1 : .4; x.filter = s > .98 ? 'none' : 'brightness(' + (.5 + .5 * s) + ')'; x.drawImage(S.bg, bx - h * .31, by - h, h * .62, h); x.restore();
      if (s > .02) { var fy = by - h * .86, fh = h * .3 * s * (1 + .1 * Math.sin(t * 9 + i * 3)), pe = Math.sin(t * 3.1 + i) * fh * .12; [['#ff8a3c', 1, .3], ['#ffc65a', .74, .2], ['#fff3cf', .44, .11]].forEach(function (r) { x.fillStyle = r[0]; x.beginPath(); x.moveTo(bx + pe * r[1], fy - fh * r[1]); x.quadraticCurveTo(bx + fh * r[2] * 1.3, fy - fh * .2, bx, fy + fh * .12); x.quadraticCurveTo(bx - fh * r[2] * 1.3, fy - fh * .2, bx + pe * r[1], fy - fh * r[1]); x.fill(); }); } });
    x.restore();
  }
  F.Salle = { charger: charger, placer: placer, dessiner: dessiner, DUREE: DUREE };
})(window.FOF = window.FOF || {});
