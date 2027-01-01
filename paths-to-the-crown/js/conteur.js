/* La carte raconte (v1.9.36) : ce que font les autres joueurs s'affiche là où ça se passe, pendant leur tour.
   Un trait de leur couleur pour un déplacement, une étiquette courte pour une action. Rien qui ne soit déjà dans la
   chronique ou visible sur le plateau, et la caméra ne bouge jamais toute seule. Les deux langues vivent ici. */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var NS = 'http://www.w3.org/2000/svg', DUREE = 4200, MAX = 3, avant = null, notes = [], racine = null, boucle = 0;
  function $(i) { return document.getElementById(i); }
  function voitCarte() { var g = $('game'), b = $('board'); return !!(g && !g.hidden && !g.classList.contains('grand') && b && b.getClientRects().length); }

  /* ---------- où se trouve une case à l'écran, carte en 3D ou à plat ---------- */
  function point(loc) {
    if (F.p3d && F.Plateau && F.Plateau.ecranPion) { var w = $('boardWrap').getBoundingClientRect(), e = F.Plateau.ecranPion(loc); return e ? { x: w.left + e.x, y: w.top + e.y } : null; }
    var s = $('tokens'), a = F.Board.anchor(loc), m = s && s.getScreenCTM && s.getScreenCTM(); return a && m ? { x: a.x * m.a + m.e, y: a.y * m.d + m.f } : null;
  }
  function cadre() { // la partie de la carte que rien ne recouvre
    var b = $('board').getBoundingClientRect(), r = { g: b.left + 10, d: b.right - 10, h: b.top + 10, b: b.bottom - 10 }, q = $('players'), m = $('mat'), f = $('mjFen');
    if (q && q.getClientRects().length) r.h = Math.max(r.h, q.getBoundingClientRect().bottom + 10);
    if (m && m.getClientRects().length) r.b = Math.min(r.b, m.getBoundingClientRect().top - 10);
    var v = $('pouvoirs'); if (v && !v.hidden) r.b = Math.min(r.b, v.getBoundingClientRect().top - 10);
    if (f && !f.hidden) { var k = f.getBoundingClientRect(); if (k.width > b.width * .7) r.b = Math.min(r.b, k.top - 10); else r.g = Math.max(r.g, k.right + 10); }
    return r;
  }

  /* ---------- que dire : un titre avec le lieu, puis qui ---------- */
  function lieu(st, m) { var r = null; st.map.terr.forEach(function (t) { if (m.indexOf(t.name) >= 0 && (!r || t.name.length > r.name.length)) r = t; }); return r; }
  function autre(st, m, pid) { var r = null; st.players.forEach(function (p) { if (p.id !== pid && m.indexOf(p.name) >= 0 && (!r || p.name.length > r.name.length)) r = p; }); return r; }
  function troupe(st, pid, loc) { // qui se tient là : le dirigeant d'abord, sinon la plus forte pile
    var p = st.players[pid], u = F.unitsAt(st, loc, pid); if (p.lpos === loc) return F.LEADERS[p.leader].name; return u.length ? F.unitDef(u[0].key).name : '';
  }
  function de(n) { return EN ? 'Built by ' + n : (/^[AEIOUYHÉÈÊÂÎÔ]/i.test(n) ? 'Chantier d’' : 'Chantier de ') + n; }
  var BATI = { C: L('Campement', 'Camp'), F: L('Fort', 'Fort'), P: L('Port', 'Port'), Ci: L('Cité', 'City'), T: L('Temple', 'Temple'), A: L('Ambassade', 'Embassy') };
  var PLUS = { C: L('campements', 'camps'), F: L('forts', 'forts'), P: L('ports', 'ports'), Ci: L('cités', 'cities'), T: L('temples', 'temples'), A: L('ambassades', 'embassies') };
  function dire(st, l) {
    if (l.p === null || l.p === undefined || !st.players[l.p]) return null;
    var t = lieu(st, l.m), n = st.players[l.p].name, k = l.k; if (!t) return null;
    var a = L(' à ', ' at ') + t.name, loc = 't' + t.id, q = autre(st, l.m, l.p), avec;
    if (k === 'conquer') { avec = troupe(st, l.p, loc); return { loc: loc, t: L('Bannière', 'Banner') + a, s: n + (avec ? L(', avec ', ', with ') + avec : ''), i: 'banner' }; }
    if (k === 'land') return { loc: loc, t: L('Nouvelle terre', 'New land') + L(' : ', ': ') + t.name, s: n + L(' s’y installe', ' settles there'), i: 'banner' };
    if (k === 'recruit') { var u = F.unitsAt(st, loc, l.p), d = u.length ? F.unitDef(u[u.length - 1].key).name : ''; return { loc: loc, t: (d || L('Renforts', 'Reinforcements')) + a, s: L('Recrutés par ', 'Recruited by ') + n, i: 'cards' }; }
    if (k === 'build') {
      var vieux = avant && avant.blds[t.id] || '', nv = t.blds.filter(function (b) { return b.o === l.p; }).map(function (b) { return b.t; }), a0 = vieux.split(','), nb = function (T, x) { return T.filter(function (y) { return y === x; }).length; }, b = nv.filter(function (x) { return nb(nv, x) > nb(a0, x + l.p); })[0];
      return b && BATI[b] ? { loc: loc, t: BATI[b] + a, s: de(n), i: 'hammer', serie: loc + b + l.p, nb: nb(nv, b) - nb(a0, b + l.p), a: a, b: b } : { loc: loc, t: t.name, s: l.m, i: 'hammer' };
    }
    if (k === 'attackwin' && q) return { loc: loc, t: L('Assaut', 'Assault') + a, s: n + L(' l’emporte sur ', ' beats ') + q.name, i: 'swords', g: 1 };
    if (k === 'attacklose' && q) return { loc: loc, t: L('Assaut', 'Assault') + a, s: q.name + L(' repousse ', ' drives back ') + n, i: 'shield', g: 1 };
    if (k === 'cedeterr' && q) return { loc: loc, t: t.name + L(' change de mains', ' changes hands'), s: n + L(' cède la place à ', ' gives way to ') + q.name, i: 'banner', g: 1 };
    if (k === 'devastate') return { loc: loc, t: t.name + L(' mise à sac', ' sacked'), s: L('Par ', 'By ') + n, i: 'flame', g: 1 };
    if (k === 'revolt') return { loc: loc, t: L('Révolte', 'Revolt') + a, s: L('Contre ', 'Against ') + n, i: 'flame', g: 1 };
    return { loc: loc, t: t.name, s: l.m, i: '' };
  }

  /* ---------- dessin ---------- */
  function poser() {
    if (racine && racine.isConnected) return racine; racine = document.createElement('div'); racine.id = 'conte'; racine.setAttribute('aria-hidden', 'true'); racine.appendChild(document.createElementNS(NS, 'svg')); $('game').appendChild(racine); return racine;
  }
  function ajouter(n) {
    if (n.serie) { var m = notes.filter(function (x) { return x.serie === n.serie; })[0]; if (m) { n.nb += m.nb; oter(m); } if (n.nb > 1) n.t = n.nb + ' ' + PLUS[n.b] + n.a; }   // trois campements d'affilée : une seule étiquette
    var r = poser(), svg = r.firstChild; n.fin = Date.now() + DUREE;
    n.g = document.createElementNS(NS, 'g'); n.g.style.setProperty('--tc', n.c);
    if (n.de) { n.l1 = document.createElementNS(NS, 'path'); n.l1.setAttribute('class', 'bord'); n.l2 = document.createElementNS(NS, 'path'); n.l2.setAttribute('class', 'trait'); n.l2.setAttribute('pathLength', '1'); n.g.appendChild(n.l1); n.g.appendChild(n.l2); }
    if (n.t) {
      n.fil = document.createElementNS(NS, 'path'); n.fil.setAttribute('class', 'fil'); n.g.appendChild(n.fil);
      n.e = document.createElement('div'); n.e.className = 'et' + (n.grave ? ' grave' : ''); n.e.style.setProperty('--tc', n.c); n.e.innerHTML = '<b>' + F.esc(n.t) + '</b><span>' + F.esc(n.s) + '</span>'; r.appendChild(n.e);
    }
    svg.appendChild(n.g); notes.push(n);
    var dites = notes.filter(function (x) { return x.t; }); while (dites.length > MAX) oter(dites.shift());
    if (!boucle) boucle = requestAnimationFrame(suivre);
  }
  function oter(n) { var i = notes.indexOf(n); if (i >= 0) notes.splice(i, 1); n.g.remove(); if (n.e) n.e.remove(); }
  function vider() { notes.slice().forEach(oter); }
  function touche(a, l) { return l.some(function (b) { return a.x < b.x + b.w + 8 && b.x < a.x + a.w + 8 && a.y < b.y + b.h + 8 && b.y < a.y + a.h + 8; }); }
  function suivre() {
    boucle = 0; var t = Date.now(); notes.slice().forEach(function (n) { if (t > n.fin) oter(n); else if (t > n.fin - 350) { n.g.classList.add('part'); if (n.e) n.e.classList.add('part'); } });
    if (!notes.length) return; if (!voitCarte()) { racine.hidden = true; boucle = requestAnimationFrame(suivre); return; } racine.hidden = false;
    var c = cadre(), pris = [], tel = innerWidth <= 620, R = tel ? 24 : 36;
    notes.slice().reverse().forEach(function (n) {
      var p = point(n.loc); if (!p) return;
      if (n.de) { var o = point(n.de); if (o) {
        var dx = p.x - o.x, dy = p.y - o.y, D = Math.hypot(dx, dy) || 1, k = Math.min(R, D * .28), ux = dx / D, uy = dy / D, x1 = o.x + ux * k, y1 = o.y + uy * k, x2 = p.x - ux * k, y2 = p.y - uy * k, d = 'M' + x1 + ' ' + y1 + 'Q' + ((x1 + x2) / 2 - uy * D * .16) + ' ' + ((y1 + y2) / 2 + ux * D * .16) + ' ' + x2 + ' ' + y2;
        n.l1.setAttribute('d', d); n.l2.setAttribute('d', d); } }
      if (!n.e) return; var w = n.larg || (n.larg = n.e.offsetWidth), h = n.haut || (n.haut = n.e.offsetHeight), E = R + 26, choix = [[p.x - E - w, p.y - h / 2], [p.x + E, p.y - h / 2], [p.x - w / 2, p.y - E - h], [p.x - w / 2, p.y + E]], b = null;
      var dehors = p.x < c.g || p.x > c.d || p.y < c.h || p.y > c.b;
      if (!dehors) { if (n.cote !== undefined) choix.unshift(choix[n.cote]); for (var i = 0; i < choix.length && !b; i++) { var q = { x: choix[i][0], y: choix[i][1], w: w, h: h }; if (q.x >= c.g && q.x + w <= c.d && q.y >= c.h && q.y + h <= c.b && !touche(q, pris)) { b = q; if (n.cote === undefined) n.cote = i; } } }
      if (!b) { b = { x: Math.max(c.g, Math.min(c.d - w, p.x - w / 2)), y: Math.max(c.h, Math.min(c.b - h, p.y - E - h)), w: w, h: h }; for (var j = 0; j < 6 && touche(b, pris); j++) b.y = Math.max(c.h, Math.min(c.b - h, b.y + (p.y < (c.h + c.b) / 2 ? 1 : -1) * (h + 10))); }
      pris.push(b); n.e.style.transform = 'translate(' + Math.round(b.x) + 'px,' + Math.round(b.y) + 'px)';
      var fx = Math.max(b.x, Math.min(b.x + w, p.x)), fy = Math.max(b.y, Math.min(b.y + h, p.y)), vx = Math.max(c.g, Math.min(c.d, p.x)), vy = Math.max(c.h, Math.min(c.b, p.y)), G = Math.hypot(vx - fx, vy - fy) || 1, s = dehors ? 0 : Math.min(R * .8, G * .7);
      n.fil.setAttribute('d', 'M' + fx + ' ' + fy + 'L' + (vx - (vx - fx) / G * s) + ' ' + (vy - (vy - fy) / G * s));
    });
    boucle = requestAnimationFrame(suivre);
  }

  /* ---------- comparer deux états ---------- */
  function photo(st) {
    var u = {}; st.units.forEach(function (x) { u[x.uid] = { p: x.pos, o: x.owner }; }); st.players.forEach(function (p) { if (p.lpos) u['L' + p.id] = { p: p.lpos, o: p.id }; });
    return { cle: st.t0 + ':' + st.map.terr.length, n: st.logN || st.log.length, u: u, blds: st.map.terr.map(function (t) { return t.blds.map(function (b) { return b.t + b.o; }).join(','); }) };
  }
  // appelé après chaque action ; c : { moi, aMoi, color }. Renvoie les lignes de chronique dites sur la carte, pour ne pas les répéter en bulle
  function voir(st, c) {
    var v = avant, neuf = photo(st), dites = []; if (c.aMoi || st.winner) vider();
    if (v && v.cle === neuf.cle && neuf.n >= v.n && !st.winner && voitCarte() && !c.aMoi) {
      var faits = [], trajets = {};
      Object.keys(neuf.u).forEach(function (k) { var a = v.u[k], b = neuf.u[k]; if (!a || a.p === b.p || b.o === c.moi) return; var cle = b.o + a.p + b.p; if (!trajets[cle]) trajets[cle] = { de: a.p, loc: b.p, c: c.color(b.o) }; });
      (neuf.n > v.n ? st.log.slice(-Math.min(6, neuf.n - v.n)) : []).forEach(function (l) { if (l.p === c.moi) return; var d = dire(st, l); if (d) { dites.push(l); if (d.serie && faits.some(function (x) { return x.serie === d.serie; })) return; faits.push({ loc: d.loc, t: d.t, s: d.s, c: c.color(l.p), grave: d.g, serie: d.serie, nb: d.nb, a: d.a, b: d.b }); } });
      Object.keys(trajets).forEach(function (k) { var t = trajets[k], f = faits.filter(function (x) { return x.loc === t.loc && !x.de; })[0]; if (f) f.de = t.de; else ajouter(t); });
      faits.slice(-MAX).forEach(ajouter);
    }
    avant = neuf; return dites;
  }
  F.Conteur = { voir: voir, point: point, vider: vider, reset: function () { avant = null; vider(); }, get nb() { return notes.length; } };
})(window.FOF = window.FOF || {});
