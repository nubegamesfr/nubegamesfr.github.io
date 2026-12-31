/* Lobby : habille un décor peint (voile, étendard) aux couleurs d'un joueur. Le décor garde sa lumière et ses plis ; le dessin (couleur, bandes, blason) est posé dans le tissu, point par point.
   <nom>.webp : la peinture ; <nom>-d.webp : où va chaque point du dessin (voir blender/donnees.cjs). */
(function (F) {
  'use strict';
  var P = F.Peintre, D = {}, TON = [238, 222, 204];
  // les 256 pas du fichier deviennent un dégradé continu (moyenne des voisins de la même toile)
  function adoucir(d, w, h) { var n = w * h, o = new Float32Array(n * 2), m = new Uint8Array(n), i, x, y; for (i = 0; i < n; i++) m[i] = d[i * 4 + 2] > 200 ? 2 : d[i * 4 + 2] > 60 ? 1 : 0; for (y = 3; y < h - 3; y++) for (x = 3; x < w - 3; x++) { i = y * w + x; if (m[i] < 2) continue; var u = 0, v = 0, k = 0; for (var b = -3; b <= 3; b += 1) for (var a = -3; a <= 3; a += 1) { var j = i + b * w + a; if (m[j] === 2 && m[2 * i - j] === 2) { u += d[j * 4]; v += d[j * 4 + 1]; k++; } } o[i * 2] = u / k / 255; o[i * 2 + 1] = v / k / 255; } return { uv: o, m: m }; }
  function charger(noms, base) { return Promise.all(noms.map(function (n) { return D[n] || (D[n] = Promise.all(['.webp', '-d.webp'].map(function (s) { return new Promise(function (ok, non) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { non(new Error('image absente : ' + n + s)); }; i.src = base + n + s; }); })).then(function (q) { var w = q[0].width, h = q[0].height, x = P.toile(w, h).getContext('2d', { willReadFrequently: true }); x.drawImage(q[1], 0, 0, w, h); var d = x.getImageData(0, 0, w, h).data; return D[n] = { im: q[0], d: adoucir(d, w, h), w: w, h: h }; }).catch(function (e) { delete D[n]; throw e; })); })); }   // une image ratée pourra être redemandée
  function habiller(nom, art, hex, plis) {
    // plis : force des plis (1 = ceux de la peinture) ; plus doux, le blason se lit mieux
    if (!D[nom] || !D[nom].im) return art;   // peinture absente : le dessin à plat, sans plis
    var f = plis || 1, M = [212, 160, 142];
    var o = D[nom], c = P.toile(o.w, o.h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(o.im, 0, 0); var I = x.getImageData(0, 0, o.w, o.h), p = I.data, d = o.d, a = art.getContext('2d').getImageData(0, 0, art.width, art.height).data, W = art.width, H = art.height, q = [1, 3, 5].map(function (k) { return parseInt(hex.substr(k, 2), 16); });
    for (var i = 0; i < p.length; i += 4) { var t = i >> 2, m = d.m[t], r, g, b; if (!m || !p[i + 3]) continue; if (m === 2) { var u = d.uv[t * 2], v = d.uv[t * 2 + 1], j = (Math.min(H - 1, v * H | 0) * W + Math.min(W - 1, u * W | 0)) * 4; r = a[j]; g = a[j + 1]; b = a[j + 2]; } else { r = q[0]; g = q[1]; b = q[2]; }
      if (f < 1) for (var z = 0; z < 3; z++) p[i + z] = M[z] + (p[i + z] - M[z]) * f;
      // la teinture : lumière du tissu clair x couleur, avec un reste de reflet pour que les ombres vivent
      p[i] = p[i] * r / TON[0] + 6; p[i + 1] = p[i + 1] * g / TON[1] + 2; p[i + 2] = p[i + 2] * b / TON[2] + 8; }
    x.putImageData(I, 0, 0); return c;
  }
  // le blason brodé : ses noirs deviennent un ton sombre du tissu, ses clairs prennent le couchant
  function brode(bl, hex) { var c = P.blason(bl, P.mel(hex, '#ffdcb4', .74), 480), x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .16; x.fillStyle = hex; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1; var o = P.toile(c.width, c.height), y = o.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = P.mel(hex, '#241338', .62); y.fillRect(0, 0, o.width, o.height); x.globalCompositeOperation = 'lighten'; x.drawImage(o, 0, 0); return c; }
  function voile(bl, hex) { var w = 640, h = 560, c = P.toile(w, h), x = c.getContext('2d'); x.fillStyle = hex; x.fillRect(0, 0, w, h); x.fillStyle = P.mel(hex, '#fff0dc', .82); [.035, .855].forEach(function (u) { x.fillRect(w * u, 0, w * .11, h); }); x.fillStyle = P.mel(hex, '#17102b', .3); [.0, .165, .83, .985].forEach(function (u) { x.fillRect(w * u, 0, w * .012, h); }); var l = 320; x.drawImage(brode(bl, hex), (w - l) / 2, h * .13, l, l * 1.13); return habiller('bateau', c, hex); }
  // l'étendard à plat : galons, blason au milieu, bas plus sombre ; les plis viennent de la peinture
  function etendard(bl, hex) { var w = 520, h = 988, c = P.toile(w, h), x = c.getContext('2d'), or = '#ffd9a0', so = P.mel(hex, '#17102b', .42); x.fillStyle = hex; x.fillRect(0, 0, w, h); x.fillStyle = so; x.fillRect(0, 0, w * .085, h); x.fillRect(w * .915, 0, w * .085, h); x.fillRect(0, 0, w, h * .06); x.fillRect(0, h * .74, w, h); x.fillStyle = or; x.fillRect(w * .085, h * .06, w * .016, h * .68); x.fillRect(w * .899, h * .06, w * .016, h * .68); x.fillRect(w * .085, h * .06, w * .83, h * .009); x.fillRect(0, h * .735, w, h * .012); x.fillRect(0, h * .75, w, h * .004); var l = w * .70; x.drawImage(brode(bl, hex), (w - l) / 2, h * .17, l, l * 1.13); return habiller('etendard', c, hex, .82); }
  // la voile seule, découpée dans le navire habillé, pour la faire bouger
  function seule(nom, c) { var o = D[nom], v = P.toile(o.w, o.h), x = v.getContext('2d'), I = c.getContext('2d').getImageData(0, 0, o.w, o.h), m = o.d.m; for (var i = 0; i < m.length; i++) if (m[i] < 2) I.data[i * 4 + 3] = 0; x.putImageData(I, 0, 0); return v; }
  F.Tissus = { seule: seule, etendard: etendard, charger: charger, habiller: habiller, voile: voile, pret: function (n) { return !!(D[n] && D[n].im); } };
})(window.FOF = window.FOF || {});
