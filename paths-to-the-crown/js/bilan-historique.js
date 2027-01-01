/* Historique d'une partie, pour les graphiques de fin : un relevé par tour et les moments forts.
   Il vit dans l'état (st.gr), donc il suit la sauvegarde locale et le jeu en ligne sans rien envoyer de plus.
   Il ne lit que le résultat de FOF.act et ne change aucune règle. Une panne ici ne bloque jamais la partie.
   st.gr = { v: 1, h: 'tour:joueur,joueur,...;...', e: 'tour type joueur [cible case];...' }, nombres en base 36.
   Un joueur = territoires.temples.diplomatie.force.or ; vide = rien n'a changé ; x = hors jeu. */
(function (F) {
  'use strict';
  var TOURS_MAX = 400, EV_MAX = 500;
  function b36(n) { return Math.round(n).toString(36); }
  function force(st, p) {
    var a = p.mod || 0;
    F.army(st, p.id).forEach(function (u) { var d = F.ELITES[u.key]; if (d) a += (d.pow[0] + d.pow[1] + d.pow[2] + d.pow[3]) / 4; });
    return Math.round(a);
  }
  function mesure(st, p) { return p.alive ? [F.terrOf(st, p.id).length, F.countBld(st, p.id, 'T'), p.tyran ? 0 : p.dip, force(st, p), p.gold] : null; }
  function derniers(gr, n) {   // dernier texte connu de chaque joueur
    var r = [], L = gr.h ? gr.h.split(';') : [];
    for (var i = L.length - 1; i >= 0; i--) { var c = L[i].split(':')[1].split(','), plein = true; for (var j = 0; j < n; j++) { if (!r[j] && c[j]) r[j] = c[j]; if (!r[j]) plein = false; } if (plein) break; }
    return r;
  }
  function tourDe(l) { return parseInt(l.split(':')[0], 36); }
  function releve(st, tour) {
    var gr = st.gr, L = gr.h ? gr.h.split(';') : [];
    if (L.length && tourDe(L[L.length - 1]) >= tour) return;
    if (L.length >= TOURS_MAX) return;
    var av = derniers(gr, st.players.length);
    L.push(b36(tour) + ':' + st.players.map(function (p, i) { var m = mesure(st, p), t = m ? m.map(b36).join('.') : 'x'; return t === av[i] ? '' : t; }).join(','));
    st.gr = { v: 1, h: L.join(';'), e: gr.e };   // objet neuf : les essais des ordinateurs partagent l'ancien
  }
  function commencer(st, tour) { st.gr = { v: 1, h: '', e: '' }; releve(st, tour); }
  function evenement(st, tour, k, p, suite) {
    var t = b36(tour) + ' ' + k + ' ' + p + (suite ? ' ' + suite : ''), L = st.gr.e ? st.gr.e.split(';') : [];
    if (L.length >= EV_MAX || (k !== 'g' && k !== 'r' && L.indexOf(t) >= 0)) return;
    L.push(t); st.gr = { v: 1, h: st.gr.h, e: L.join(';') };
  }
  function compte(st) { return st.logN || (st.log ? st.log.length : 0); }

  var nouvelle = F.newGame, agir = F.act;
  F.newGame = function (cfg) { var st = nouvelle.apply(this, arguments); try { commencer(st, 0); } catch (e) { delete st.gr; } return st; };
  F.act = function (st, a) {
    var tour, n, vivants, tyrans;
    try {
      if (st && !st.winner) {
        if (!st.gr || st.gr.v !== 1) commencer(st, st.round - 1);   // partie commencée avant les graphiques : ils partent d'ici
        tour = st.round; n = compte(st);
        vivants = st.players.map(function (p) { return p.alive; }); tyrans = st.players.map(function (p) { return p.tyran; });
      }
    } catch (e) { tour = undefined; }
    var r = agir.apply(this, arguments);
    if (tour === undefined) return r;
    try {
      var neuf = compte(st) - n;
      (neuf > 0 ? st.log.slice(-neuf) : []).forEach(function (l) {
        if (l.k === 'attackwin' || l.k === 'attacklose') evenement(st, tour, l.k === 'attackwin' ? 'g' : 'r', l.p, a.target + ' ' + a.loc);
        else if (l.k === 'capfall') evenement(st, tour, 'c', l.p);
      });
      st.players.forEach(function (p, i) {
        if (p.tyran && !tyrans[i]) evenement(st, tour, 't', i);
        if (!p.alive && vivants[i]) evenement(st, tour, 'x', i);
      });
      if (st.winner) releve(st, st.round); else if (st.round !== tour) releve(st, st.round - 1);
    } catch (e) { if (window.console) console.warn('bilan', e && e.message); }
    return r;
  };

  // lecture : { debut, fin, H[tour][joueur] = { terr, temples, dip, force, or } ou null, ev[] }, ou null s'il n'y a rien à montrer
  F.historique = function (st) {
    try {
      var gr = st && st.gr; if (!gr || gr.v !== 1 || !gr.h) return null;
      var n = st.players.length, cours = [], H = {}, tours = [];
      function pose(t, c) { H[t] = c.slice(); tours.push(t); }
      gr.h.split(';').forEach(function (l) {
        var t = tourDe(l), c = l.split(':')[1].split(',');
        for (var i = 0; i < n; i++) if (c[i]) { var v = c[i] === 'x' ? null : c[i].split('.').map(function (x) { return parseInt(x, 36) || 0; }); cours[i] = v && { terr: v[0], temples: v[1], dip: v[2], force: v[3], or: v[4] }; }
        pose(t, cours);
      });
      var der = tours[tours.length - 1];
      if (st.winner && der < st.round) { pose(st.round, st.players.map(function (p) { var m = mesure(st, p); return m && { terr: m[0], temples: m[1], dip: m[2], force: m[3], or: m[4] }; })); der = st.round; }
      // un tour manquant (joueur en ligne resté sur une ancienne page) reprend le relevé d'avant
      for (var t = tours[0] + 1; t < der; t++) if (!H[t]) H[t] = H[t - 1];
      if (der - tours[0] < 2) return null;
      // la chute se voit : zéro au tour où un joueur sort du jeu
      for (var i = 0; i < n; i++) for (var u = tours[0] + 1; u <= der; u++) if (!H[u][i] && H[u - 1][i]) { H[u] = H[u].slice(); H[u][i] = { terr: 0, temples: 0, dip: 0, force: 0, or: 0 }; break; }
      var ev = (gr.e ? gr.e.split(';') : []).map(function (x) { var c = x.split(' '); return { r: parseInt(c[0], 36), k: c[1], p: +c[2], d: +c[3], lieu: c[4] }; }).filter(function (e) { return st.players[e.p] && e.r >= tours[0] && e.r <= der; });
      return { debut: tours[0], fin: der, H: H, ev: ev };
    } catch (e) { return null; }
  };
})(window.FOF = window.FOF || {});
