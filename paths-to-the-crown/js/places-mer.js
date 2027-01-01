/* La place d'un pion en mer. Chaque mer a plusieurs places, loin des côtes et du nom de la mer.
   Un pion prend la plus proche de la case d'où il vient. Les places sont partagées en quatre familles :
   deux pions présents ensemble ont toujours deux familles différentes (rang donné par le moteur), ils ne se gênent donc jamais,
   et aucun ne bouge quand un autre arrive ou repart. Affichage seulement : rien ici ne touche aux règles. */
(function () {
  'use strict';
  var F = window.FOF, memo = { cle: '', l: {} }, FAM = 4;
  F.nomsMers = F.nomsMers || {};   // place du nom de chaque mer, écrite par limites3d.js : { x, y, l, h } en unités de la trame
  function places(rs, loc, D) {
    var cle = rs.key + '|' + rs.gw, n = F.nomsMers.cle === rs.key ? F.nomsMers[loc] : null, k = loc + '|' + D.toFixed(1) + (n ? 'n' : '');
    if (memo.cle !== cle) memo = { cle: cle, l: {} }; if (memo.l[k]) return memo.l[k];
    var id = +loc.slice(1), b = rs.box[loc], S = rs.S, pas = Math.max(1, Math.round(D * S / 7)), cand = [];
    var dans = function (x, y) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < rs.gw && y < rs.gh && rs.kind[y * rs.gw + x] === 2 && rs.id[y * rs.gw + x] === id; };
    var large = function (x, y, r) { for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8; if (!dans(x + Math.cos(a) * r, y + Math.sin(a) * r) || !dans(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5)) return false; } return true; };
    var surNom = function (x, y) { if (!n) return false; var ux = rs.minX + x / S, uy = rs.minY + y / S; return Math.abs(ux - n.x) < n.l * 1.5 + D * .5 && Math.abs(uy - n.y) < n.h * 1.3 + D * .5; };
    var x0 = b ? b.x0 : 0, x1 = b ? b.x1 : rs.gw - 1, y0 = b ? b.y0 : 0, y1 = b ? b.y1 : rs.gh - 1;
    for (var y = y0; y <= y1; y += pas) for (var x = x0; x <= x1; x += pas) if (dans(x, y)) cand.push([x, y]);
    var l = [], an = rs.anchor[loc], ancre = an ? [(an.x - rs.minX) * S, (an.y - rs.minY) * S] : cand[0] || [0, 0];
    // du plus exigeant au plus serré : bien au large et hors du nom, puis moins de marge, puis places rapprochées, et sur le nom seulement s'il ne reste rien d'autre
    [[.72, 1, 1], [.56, 1, 1], [.5, .88, 1], [.42, .8, 1], [.56, 1, 0], [.42, .8, 0], [.36, .76, 0]].forEach(function (r) {
      if (l.length >= FAM) return;
      var c = cand.filter(function (q) { return large(q[0], q[1], r[0] * D * S) && !(r[2] && surNom(q[0], q[1])); });
      for (;;) {   // à chaque fois la place libre la plus proche de celles déjà prises : les rangs restent serrés
        var m = null, md = 1e9; c = c.filter(function (q) { return l.every(function (p) { return Math.hypot(p[0] - q[0], p[1] - q[1]) >= D * S * r[1]; }); });
        c.forEach(function (q) { var d = l.length ? Math.min.apply(null, l.map(function (p) { return Math.hypot(p[0] - q[0], p[1] - q[1]); })) : Math.hypot(q[0] - ancre[0], q[1] - ancre[1]); if (d < md - 1e-6) { md = d; m = q; } });
        if (!m || l.length > 60) break; l.push(m);
      }
    });
    if (!l.length) l.push(ancre);
    // familles : chacune au moins une place, puis chaque place va à la famille qui en est la plus loin (la première en reçoit davantage)
    var f = []; l.forEach(function (q, i) {
      if (i < FAM) return f.push(i); var bon = 0, bd = -1;
      for (var k = 0; k < FAM; k++) { var d = Math.min.apply(null, l.slice(0, i).map(function (p, j) { return f[j] === k ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 1e9; })) * (k ? 1 : 1.5); if (d > bd) { bd = d; bon = k; } } f.push(bon); });
    return memo.l[k] = l.map(function (q, i) { return { x: rs.minX + q[0] / S, y: rs.minY + q[1] / S, f: f[i], gx: q[0], gy: q[1] }; });
  }
  // écart entre une place et la case de départ : au point le plus proche de cette case
  var bordDe = {};
  function bord(rs, de) {
    var k = rs.key + rs.gw + de; if (bordDe[k]) return bordDe[k]; var t = de[0] === 't' ? 1 : 2, id = +de.slice(1), p = Math.max(2, Math.round(rs.gw / 130)), l = [];
    for (var y = 0; y < rs.gh; y += p) for (var x = 0; x < rs.gw; x += p) if (rs.kind[y * rs.gw + x] === t && rs.id[y * rs.gw + x] === id) l.push([x, y]); return bordDe[k] = l;
  }
  F.placeMer = function (st, loc, gr, D) {
    var rs = F.Board && F.Board.trame && F.Board.trame(); if (!rs || !rs.anchor[loc]) return null;
    var m = null; gr.list.forEach(function (o) { m = m || (o.leader ? st.players[o.owner].lMer : o.mer); });
    var rang = m ? m[1] : gr.owner, l = places(rs, loc, D), fam = l.filter(function (q) { return q.f === rang % FAM; }), pres = m ? bord(rs, m[0]) : [], de = m && rs.anchor[m[0]], bon = null, bd = 1e9;
    fam.forEach(function (q) { var d = 1e9; pres.forEach(function (c) { var e = (c[0] - q.gx) * (c[0] - q.gx) + (c[1] - q.gy) * (c[1] - q.gy); if (e < d) d = e; }); d = d < 1e9 ? Math.sqrt(d) : 0; if (de) d += Math.hypot(de.x - q.x, de.y - q.y) * rs.S * .15; if (d < bd) { bd = d; bon = q; } });
    if (bon) return { x: bon.x, y: bon.y };
    return { x: l[0].x + D * .42 * rang, y: l[0].y };   // mer trop petite : côte à côte, serrés, celui du joueur devant
  };
})();
