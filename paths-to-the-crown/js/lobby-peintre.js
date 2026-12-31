/* Peintre : repasse un dessin à plat en coups de brosse, puis fabrique les objets du lobby (étendard, nef, rempart, bougie). */
(function (F) {
  'use strict';
  function toile(w, h) { var c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function hasard(g) { return function () { g |= 0; g = g + 0x6D2B79F5 | 0; var t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mel(a, b, k) { a = rgb(a); b = rgb(b); return '#' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0'); }).join(''); }
  // sens(x, y) : angle du coup de brosse ; tailles : du plus gros au plus fin
  function peindre(src, o) {
    var w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, c = toile(w, h), x = c.getContext('2d'), R = hasard(o.graine || 7), dens = o.dens || 1; x.drawImage(src, 0, 0); x.lineCap = 'round';
    (o.tailles || [22, 11, 5]).forEach(function (t, k) { var n = w * h / (t * t) * [1.5, 1.4, .8][k] * dens;
      while (n-- > 0) { var X = R() * w, Y = R() * h, i = ((Y | 0) * w + (X | 0)) * 4; if (d[i + 3] < 90) continue; var a = o.sens(X, Y) + (R() - .5) * .15, L = t * (2.4 + R() * 3), v = (R() - .5) * (o.jeu || 26), ch = (R() - .5) * 18, ca = Math.cos(a), sa = Math.sin(a), e = Math.max(1, t / 5);
        for (var p = -2; p <= 2; p++) { var q = v + (R() - .5) * 12, ox = -sa * p * e, oy = ca * p * e, j = (R() - .5) * t * .3; x.globalAlpha = .5 + R() * .35; x.strokeStyle = 'rgb(' + (d[i] + q + ch | 0) + ',' + (d[i + 1] + q | 0) + ',' + (d[i + 2] + q - ch | 0) + ')'; x.lineWidth = e * (.8 + R() * .7); x.beginPath(); x.moveTo(X + ox - ca * (L / 2 + j), Y + oy - sa * (L / 2 + j)); x.lineTo(X + ox + ca * (L / 2 - j), Y + oy + sa * (L / 2 - j)); x.stroke(); } } });
    // bord : le dessin d'origine, un peu débordé par la brosse
    x.globalAlpha = 1; var m = toile(w, h), g = m.getContext('2d'); g.drawImage(src, 0, 0); for (var b = 0; b < 26; b++) { g.globalAlpha = .5; g.drawImage(src, (R() - .5) * 5, (R() - .5) * 5); } x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-over'; return c;
  }
  function sombre(c, k) { var o = toile(c.width, c.height), x = o.getContext('2d'); x.filter = 'brightness(' + k + ') saturate(.72)'; x.drawImage(c, 0, 0); return o; }
  function blason(b, coul, w) { var c = toile(w, w * 1.13); F.Blason.rendre(c, b, coul); return c; }
  function plis(x, w, h, n, f) { var g = x.createLinearGradient(0, 0, w, h * .06); for (var i = 0; i <= n * 2; i++) g.addColorStop(i / (n * 2), i % 2 ? 'rgba(23,12,44,' + f * (.6 + .4 * Math.sin(i * 2.3)) + ')' : 'rgba(255,214,160,' + f * .3 + ')'); x.fillStyle = g; x.fillRect(0, 0, w, h); }

  /* étendard : tissu seul, sans la hampe */
  function etendard(b, coul) {
    var w = 300, h = 560, c = toile(w, h), x = c.getContext('2d'), f = new Path2D('M8 6H292V470L246 548L198 482L150 556L102 482L54 548L8 470Z'); x.save(); x.clip(f); x.fillStyle = coul; x.fillRect(0, 0, w, h);
    x.fillStyle = mel(coul, '#17102b', .42); x.fillRect(0, 0, 30, h); x.fillRect(270, 0, 30, h); x.fillRect(0, 0, w, 40); x.fillStyle = '#ffdca8'; x.fillRect(30, 40, 5, h); x.fillRect(265, 40, 5, h); x.fillRect(0, 40, w, 5);
    x.fillStyle = mel(coul, '#17102b', .3); x.beginPath(); x.moveTo(0, 430); x.lineTo(300, 430); x.lineTo(300, 560); x.lineTo(0, 560); x.fill(); x.fillStyle = '#ffdca8'; x.fillRect(0, 426, w, 6); plis(x, w, h, 4, .34);
    var o = x.createLinearGradient(0, 0, 0, h); o.addColorStop(0, 'rgba(23,12,44,.35)'); o.addColorStop(.12, 'rgba(23,12,44,0)'); o.addColorStop(1, 'rgba(23,12,44,.3)'); x.fillStyle = o; x.fillRect(0, 0, w, h); x.restore();
    c = peindre(c, { graine: 11, sens: function (X) { return Math.PI / 2 + Math.sin(X * .05) * .12; }, tailles: [24, 13, 7] }); x = c.getContext('2d'); x.drawImage(blason(b, '#ffe9d2', 420), 48, 110, 204, 230); x.globalCompositeOperation = 'source-atop'; plis(x, w, h, 4, .2); return c;
  }

  /* nef à clins, comme les bateaux du nord et de la tapisserie de Bayeux. e : 0 voile roulée, 1 voile hissée, 2 barque vide */
  function nef(b, coul, e) {
    var W = 800, H = 720, c = toile(W, H), x = c.getContext('2d'), bois = '#3a2338', clair = '#8a4b45', T = Math.PI * 2; x.lineCap = 'round'; x.lineJoin = 'round';
    function trait(p, l, k) { x.strokeStyle = k; x.lineWidth = l; x.stroke(new Path2D(p)); }
    if (e < 2) { // gréement
      trait('M400 600V60', 15, '#2b1a30'); trait('M396 600V60', 4, '#e08a5c');
      ['M400 80L95 500', 'M400 80L735 440', 'M400 110L300 570', 'M400 110L350 575', 'M400 110L470 575', 'M400 110L520 570'].forEach(function (p) { trait(p, 2.6, '#2b1a30'); });
    }
    if (e === 1) { var s = new Path2D('M176 142Q400 122 640 136Q668 300 610 482Q500 520 400 506Q290 520 206 486Q246 300 176 142Z'); x.save(); x.clip(s); for (var i = 0; i < 7; i++) { x.fillStyle = i % 2 ? mel(coul, '#ffe0b0', .72) : coul; x.beginPath(); x.moveTo(176 + i * 67, 110); x.quadraticCurveTo(232 + i * 58, 310, 196 + i * 60, 540); x.lineTo(196 + (i + 1) * 60, 540); x.quadraticCurveTo(232 + (i + 1) * 58, 310, 176 + (i + 1) * 67, 110); x.fill(); }
      var g = x.createLinearGradient(170, 0, 660, 80); g.addColorStop(0, 'rgba(255,196,120,.55)'); g.addColorStop(.35, 'rgba(255,170,110,.1)'); g.addColorStop(.62, 'rgba(40,16,60,.08)'); g.addColorStop(1, 'rgba(34,14,58,.62)'); x.fillStyle = g; x.fillRect(0, 0, W, H); g = x.createLinearGradient(0, 380, 0, 520); g.addColorStop(0, 'rgba(34,14,58,0)'); g.addColorStop(1, 'rgba(34,14,58,.5)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore(); trait('M158 138Q400 118 656 132', 13, '#2b1a30'); trait('M158 134Q400 114 656 128', 3.5, '#f0a878'); }
    if (e === 0) { trait('M205 262Q400 246 600 258', 12, '#2b1a30'); var r = new Path2D('M210 262Q300 252 400 254Q520 250 596 258Q606 286 580 292Q400 322 228 296Q202 286 210 262Z'); x.fillStyle = mel(coul, '#17102b', .22); x.fill(r); x.save(); x.clip(r); for (i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,220,170,.28)'; x.fillRect(200 + i * 70, 240, 34, 90); } x.fillStyle = 'rgba(23,12,44,.4)'; x.fillRect(200, 288, 420, 40); x.restore(); for (i = 0; i < 7; i++) trait('M' + (240 + i * 56) + ' 248q-8 26 2 54', 4, '#2b1a30'); }
    // coque
    var P = e === 2 ? ['M205 580C290 612 340 620 400 620C465 620 520 610 600 570', 'C575 640 500 668 430 668H370C300 668 230 640 205 580Z'] : ['M70 478C130 562 240 594 390 596C550 596 672 570 742 446', 'C736 584 650 682 500 690H270C140 680 80 604 70 478Z'], q = new Path2D(P[0] + P[1]); x.fillStyle = bois; x.fill(q); x.save(); x.clip(q); var hg = x.createLinearGradient(0, 520, 0, 690); hg.addColorStop(0, 'rgba(190,96,74,.75)'); hg.addColorStop(.45, 'rgba(80,38,62,.5)'); hg.addColorStop(1, 'rgba(18,10,38,.95)'); x.fillStyle = hg; x.fillRect(0, 0, W, H);
    for (i = 1; i < 6; i++) { x.save(); x.translate(0, i * (e === 2 ? 9 : 17)); trait(P[0], e === 2 ? 2 : 4, '#1c1028'); x.translate(0, e === 2 ? 2 : 4); trait(P[0], 1.6, 'rgba(240,150,110,' + (.5 - i * .08) + ')'); x.restore(); } hg = x.createLinearGradient(60, 0, 760, 0); hg.addColorStop(0, 'rgba(255,170,110,.32)'); hg.addColorStop(.5, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(18,10,38,.6)'); x.fillStyle = hg; x.fillRect(0, 0, W, H); x.restore(); trait(P[0], e === 2 ? 5 : 11, '#251530'); x.save(); x.translate(0, -4); trait(P[0], e === 2 ? 2 : 4, '#f0a070'); x.restore();
    if (e < 2) { x.save(); x.translate(0, 58); trait('M70 424C58 384 62 352 82 332C98 320 112 332 104 346', 13, '#2b1a30'); trait('M66 420C54 384 58 350 80 329', 3.5, '#f0a878'); x.translate(0, 16); trait('M742 376C752 330 740 296 716 284C698 278 686 292 696 306', 13, '#2b1a30'); trait('M737 372C747 330 734 298 712 287', 3.5, '#e08a5c'); x.restore();
      trait('M150 500L104 676', 11, '#2b1a30'); x.fillStyle = '#3a2338'; x.fill(new Path2D('M112 610L134 616L118 700L88 694Z')); }
    c = peindre(c, { graine: 5 + e, sens: function (X, Y) { return Y > 500 || Y < 60 ? Math.atan((X - 400) / 1100) * -.6 : e === 1 ? Math.PI / 2 - (X - 400) / 1500 : 0; }, tailles: [15, 9, 5], dens: .8, jeu: 22 }); x = c.getContext('2d');
    if (e < 2) { // écus le long du bord, puis blason
      for (i = 0; i < 9; i++) { var X = 180 + i * 55, Y = 566 + 24 * (1 - Math.pow((X - 395) / 250, 2)), k = i % 2 ? '#f0d3ae' : coul; x.fillStyle = '#1c1028'; x.beginPath(); x.arc(X, Y, 24, 0, T); x.fill(); x.fillStyle = k; x.beginPath(); x.arc(X, Y, 20, 0, T); x.fill(); x.save(); x.clip(); x.fillStyle = 'rgba(28,14,48,.42)'; x.beginPath(); x.arc(X + 9, Y + 9, 22, 0, T); x.fill(); x.fillStyle = 'rgba(255,214,160,.35)'; x.beginPath(); x.arc(X - 9, Y - 9, 12, 0, T); x.fill(); x.restore(); x.fillStyle = '#c98a4a'; x.beginPath(); x.arc(X, Y, 5, 0, T); x.fill(); }
      if (e === 1) { x.drawImage(blason(b, '#ffe9d2', 420), 306, 200, 200, 226); } else x.drawImage(blason(b, coul, 300), 338, 352, 124, 140); }
    return c;
  }

  /* rempart : rangs de pierres, merlons aux abscisses données */
  function rempart(w, h, merl, lm, hm, g) {
    var c = toile(w, h), x = c.getContext('2d'), R = hasard(g || 3), rang = Math.max(26, hm * .62);
    function bloc(X, Y, l, u) { var k = R(); x.fillStyle = mel('#231838', '#4a3150', k * .75); x.fillRect(X, Y, l, u); x.fillStyle = 'rgba(16,9,34,.75)'; x.fillRect(X, Y + u - 5, l, 5); x.fillRect(X + l - 5, Y, 5, u); x.fillStyle = 'rgba(214,120,110,' + (.12 + k * .16) + ')'; x.fillRect(X, Y, l - 5, 4); x.fillRect(X, Y, 4, u - 5); }
    function mur(X0, X1, Y0, Y1) { for (var Y = Y0, r = 0; Y < Y1; Y += rang, r++) for (var X = X0 - (r % 2 ? rang * .9 : 0); X < X1;) { var l = rang * (1.5 + R() * 1.1), a = Math.max(X, X0), z = Math.min(X + l, X1); if (z - a > 3) bloc(a, Y, z - a - 2, Math.min(rang, Y1 - Y) - 2); X += l; } }
    x.fillStyle = '#140c26'; merl.forEach(function (m) { x.fillRect(m - lm / 2, 8, lm, hm); }); x.fillRect(0, hm, w, h); mur(0, w, hm, h); merl.forEach(function (m) { mur(m - lm / 2, m + lm / 2, 8, hm); });
    x.fillStyle = '#f0a070'; merl.forEach(function (m) { x.fillRect(m - lm / 2 - 6, 2, lm + 12, 8); }); var d = [-1e3].concat(merl, [w + 1e3]); for (var i = 0; i < d.length - 1; i++) { x.fillStyle = '#b8627a'; x.fillRect(d[i] + lm / 2, hm - 3, d[i + 1] - d[i] - lm, 6); }
    c = peindre(c, { graine: 9, sens: function (X, Y) { return Math.sin(X * .008 + Y * .05) * .16; }, tailles: [11, 7, 4], dens: .7, jeu: 16 }); x = c.getContext('2d'); var o = x.createLinearGradient(0, 0, 0, h); o.addColorStop(0, 'rgba(23,16,43,0)'); o.addColorStop(1, 'rgba(23,16,43,.82)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = o; x.fillRect(0, 0, w, h); return c;
  }

  /* bougie dans son bougeoir de laiton, sans la flamme */
  function bougie() {
    var c = toile(160, 260), x = c.getContext('2d'), g; g = x.createLinearGradient(50, 0, 110, 0); g.addColorStop(0, '#f6dcb0'); g.addColorStop(.5, '#d9a877'); g.addColorStop(1, '#6d4458'); x.fillStyle = g; x.fill(new Path2D('M56 48Q80 40 104 48L106 196H54ZM56 60q-7 30-3 52q6 8 8-4z'));
    g = x.createLinearGradient(20, 0, 140, 0); g.addColorStop(0, '#e6a94e'); g.addColorStop(.4, '#a5652f'); g.addColorStop(1, '#3a2036'); x.fillStyle = g; x.fill(new Path2D('M46 176H114L108 206H52ZM12 206Q80 192 148 206Q150 236 80 244Q10 236 12 206Z')); x.strokeStyle = '#ffd98c'; x.lineWidth = 3; x.stroke(new Path2D('M16 207Q80 194 144 207')); x.strokeStyle = '#2b1a30'; x.lineWidth = 4; x.stroke(new Path2D('M80 46V32'));
    return peindre(c, { graine: 4, sens: function (X, Y) { return Y > 176 ? 0 : Math.PI / 2; }, tailles: [10, 5, 3], jeu: 28 });
  }
  F.Peintre = { peindre: peindre, toile: toile, hasard: hasard, mel: mel, sombre: sombre, blason: blason, etendard: etendard, nef: nef, rempart: rempart, bougie: bougie };
})(window.FOF = window.FOF || {});
