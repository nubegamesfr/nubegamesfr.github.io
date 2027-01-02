/* Paths to the Crown - adversaires contrôlés par l'ordinateur, deuxième génération (essai, 01/01/2027).
   Même interface que l'ancien : FOF.botAct(st) renvoie UNE action ; FOF.botFailed(st, a) signale un refus.

   Principe : au lieu d'une liste de consignes, le bot ESSAIE ses coups sur une copie de la partie, puis note
   la position obtenue. La note : « dans combien de tours chacun gagne-t-il, par sa meilleure voie ? ».
   Un coup est bon s'il rapproche ma victoire ou s'il éloigne celle des autres.
   Pas de triche : la copie a une pioche factice et une graine inventée. Le bot ne lit ni la pioche ni les dés
   à venir ; une bataille est notée avec ses vraies chances (victoire et défaite pesées). */
(function (FOF) {
  'use strict';
  var R = FOF.botReglages = {
    T: 5,            // échelle de temps de la note (tours)
    terrAtt: 1,      // confiance dans la conquête par l'armée
    terrChef: 0.5,   // territoires neutres pris par tour par le dirigeant
    croiss: 0.3,     // croissance de revenu attendue par tour
    orEff: 0.8,      // un or en caisse vaut un peu moins qu'un or dépensé
    dipBase: 0.3, dipVille: 0.15, dipAmb: 1.5,
    pot: 0.5,        // poids des recrues à venir
    avance: 0.5,     // poids d'une cible à portée
    peur: 0.3,       // probabilité qu'un adversaire saisisse une attaque possible
    agr: 1,          // poids des rivaux dans la note
    attente: 0.85,   // ce qui arrivera plus tard vaut moins
    seuil: 0.0004,   // gain minimal pour agir
    depense: 10, tolere: 0.05,   // trésor au-delà duquel on bâtit, et petite perte acceptée pour le faire
    bruit: 0,        // erreur de jugement : parmi les coups UTILES, il ne prend pas toujours le meilleur
    oubli: 0,        // part des coups qu'il ne voit pas
    timide: 0,       // parmi les coups oubliés, penche vers le moins bon (0 = au hasard, 1 = toujours le moins bon)
    lent: 0,         // part des tours où il économise au lieu d'acheter ou de bâtir (sauf trésor déjà plein)
    gout: 0.5, car: null   // force du caractère (0 = seule la victoire compte, 1 = seule SA voie compte), caractère imposé (essais)
  };
  /* ---------- niveaux ----------
     « normal » : celui de ce fichier. « facile » : l'ordinateur d'avant, tel quel (bot-facile.js).
     FOF.botNiveau() : le choix de cet appareil pour la prochaine partie. FOF.botPoser(st) l'inscrit dans la partie au lancement :
     il suit donc la sauvegarde et le salon. Une partie sans ce réglage se joue en Normal. */
  FOF.botNiveaux = ['facile', 'normal'];
  Object.assign(R, { oubli: 0.9, timide: 0, bruit: 0.5, lent: 0 });
  function connu(n) { return FOF.botNiveaux.indexOf(n) >= 0 ? n : 'normal'; }
  function lu(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrit(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  FOF.botNiveau = function (n) { if (n) ecrit('fof-botniveau', connu(n)); return connu(lu('fof-botniveau')); };
  FOF.botPoser = function (st) { st.niveauBots = FOF.botNiveau(); return st; };
  // changé pendant la partie : retenu aussi sur cet appareil, car l'action d'un autre joueur peut renvoyer l'ancienne valeur
  FOF.botNiveauDe = function (st) { var c = (lu('fof-botpartie') || '').split(':'); return connu(c[0] === String(st.t0) ? c[1] : st.niveauBots); };
  FOF.botChanger = function (st, n) { st.niveauBots = connu(n); ecrit('fof-botpartie', st.t0 + ':' + st.niveauBots); };
  function facile(st) { return FOF.BotFacile && FOF.botNiveauDe(st) === 'facile'; }
  var memo = { k: null };
  function mem(st) { var k = st.t0 + ':' + st.turnNo + ':' + st.phase; if (memo.k !== k) memo = { k: k, rate: {}, file: [], passe: 0 }; return memo; }
  var sig = JSON.stringify;
  FOF.botFailed = function (st, a) { if (facile(st)) return FOF.BotFacile.rate(st, a); var m = mem(st); m.rate[sig(a)] = 1; m.file = []; };

  // tirage fixe : même partie, même tour, même coup = même jugement (pas de pion qui hésite)
  function tirage(x) { var h = 2166136261; for (var i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
  function avis(st, v, a) { return R.bruit ? v + (tirage(st.t0 + ':' + st.turnNo + sig(a)) - 0.5) * R.bruit : v; }
  // coup oublié : rang du coup parmi les oubliés (0 = vu). S'il n'a vu aucun coup utile, il joue le premier oublié : il choisit mal, mais ne reste pas planté
  function oublie(st, a) { var x = R.oubli > 0 ? tirage('o' + st.t0 + ':' + st.turnNo + sig(a)) : 1; return x < R.oubli ? x + 1e-9 : 0; }

  /* ---------- caractères ----------
     Chaque joueur préfère une voie : conquérant (mil), bâtisseur de temples (rel), diplomate (dip).
     Le dirigeant l'oriente ; le reste est tiré au sort à chaque partie, en répartissant les trois. */
  var PENCHANT = { odon: 'mil', henri: 'mil', gustave: 'mil', adele: 'rel', edouard: 'dip' }, CC = { k: null };
  FOF.botCaractere = function (st, pid) {
    if (R.car) return R.car;
    if (CC.k !== st.t0) {
      var l = [], nb = { mil: 0, rel: 0, dip: 0 }, max = Math.ceil(st.players.length / 3), ordre = ['mil', 'rel', 'dip'].sort(function (a, b) { return tirage(st.t0 + a) - tirage(st.t0 + b); });
      st.players.forEach(function (p, i) { var c = PENCHANT[p.leader]; if (c && nb[c] < max) { l[i] = c; nb[c]++; } });
      st.players.forEach(function (p, i) { if (!l[i]) { var c = ordre.slice().sort(function (a, b) { return nb[a] - nb[b]; })[0]; l[i] = c; nb[c]++; } });
      CC = { k: st.t0, l: l };
    }
    return CC.l[pid];
  };
  /* ---------- copie de la partie ---------- */
  function copier(st) {
    var c = Object.assign({}, st);
    c.seed = 12345; c.log = []; c.deck = ['espion', 'espion', 'espion', 'espion']; c.discard = [];
    c.map = Object.assign({}, st.map); c.map.terr = st.map.terr.map(function (t) { var x = Object.assign({}, t); x.blds = t.blds.map(function (b) { return Object.assign({}, b); }); return x; });
    c.players = st.players.map(function (p) { var x = Object.assign({}, p); x.flags = Object.assign({}, p.flags); x.tally = Object.assign({}, p.tally); return x; });
    c.units = st.units.map(function (u) { return Object.assign({}, u); });
    c.zone = st.zone.slice(); c.pending = st.pending.map(function (x) { return Object.assign({}, x); });
    c.victory = st.victory; c.collect = st.collect ? Object.assign({}, st.collect) : st.collect; c.spies = undefined;
    if (st.reserves) { c.reserves = {}; Object.keys(st.reserves).forEach(function (k) { c.reserves[k] = st.reserves[k].map(function (r) { return Object.assign({}, r); }); }); }
    return c;
  }
  function essai(st, a) { var c = copier(st); try { FOF.act(c, a); } catch (e) { return null; } return c; }

  /* ---------- distances (nœuds : territoires puis mers) ---------- */
  var DC = { map: null, h: {} };
  function dists(st, genre) {
    var m = st.map, id = m.seas, terr = m.terr, nT = terr.length, N = nT + m.seas.length, i, k = genre;
    if (genre !== 'corbeau') for (i = 0; i < nT; i++) { var port = false, bl = terr[i].blds; for (var j = 0; j < bl.length; j++) if (bl[j].t === 'P') port = true; k += port ? 1 : 0; }
    if (DC.map !== id) DC = { map: id, h: {}, n: 0 };
    if (DC.h[k]) return DC.h[k];
    if (++DC.n > 400) DC = { map: id, h: {}, n: 1 };
    var adj = [];
    for (i = 0; i < nT; i++) {
      var t = terr[i], l = genre === 'cotier' ? t.adj.filter(function (a) { return terr[a].seas.length; }) : t.adj.slice();
      if (t.seas.length && (genre === 'corbeau' || t.blds.some(function (b) { return b.t === 'P'; }))) t.seas.forEach(function (z) { l.push(nT + z); });
      adj.push(l);
    }
    m.seas.forEach(function (z) { adj.push(z.adjT.concat(z.adjS.map(function (x) { return nT + x; }))); });
    var D = [];
    for (i = 0; i < N; i++) {
      var d = new Uint8Array(N).fill(99), q = [i]; d[i] = 0;
      for (var h = 0; h < q.length; h++) { var u = q[h], au = adj[u]; for (var e = 0; e < au.length; e++) if (d[au[e]] === 99) { d[au[e]] = d[u] + 1; q.push(au[e]); } }
      D.push(d);
    }
    return (DC.h[k] = D);
  }
  function genreDe(key) { return key === 'corbeau' ? 'corbeau' : FOF.SPECIALS[key] && FOF.SPECIALS[key].cotier ? 'cotier' : 'n'; }
  function noeud(st, loc) { return loc[0] === 't' ? +loc.slice(1) : st.map.terr.length + +loc.slice(1); }
  function loc(st, n) { var nT = st.map.terr.length; return n < nT ? 't' + n : 's' + (n - nT); }

  /* ---------- chances d'un combat, relances des Prêtresses comprises ---------- */
  var WP = {}, attSeul = false;   // attSeul : la règle de la partie lue par lire()
  function chance(delta, aPr, dPr) {
    if (attSeul) return FOF.chanceAttSeul(delta, aPr, dPr);
    delta = Math.round(delta); delta = Math.max(-6, Math.min(6, delta)); aPr = Math.min(3, aPr || 0); dPr = Math.min(3, dPr || 0);
    var k = delta + '|' + aPr + '|' + dPr; if (WP[k] !== undefined) return WP[k];
    var w = 0, l = 0;   // les égalités se rejouent ; on compte les relances comme disponibles à chaque jet
    function fin(a, b, p) { if (a + delta > b) w += p; else if (a + delta < b) l += p; }
    function jetD(a, b, p) { if (dPr && b < a + delta) for (var x = 1; x <= 6; x++) fin(a, x, p / 6); else fin(a, b, p); }
    for (var a = 1; a <= 6; a++) for (var b = 1; b <= 6; b++) { if (aPr && a + delta < b) for (var y = 1; y <= 6; y++) jetD(y, b, 1 / 216); else jetD(a, b, 1 / 36); }
    return (WP[k] = w + l ? w / (w + l) : 0.5);
  }
  function pui(key, biome) { return FOF.isElite(key) ? FOF.ELITES[key].pow[FOF.BIOMES.indexOf(biome)] : 0; }

  /* ---------- lecture d'une position ---------- */
  var MSG = { corbeau: 1, emissaire: 2, emnef: 2 };
  function lire(st) {
    attSeul = !!st.attSeul;
    var terr = st.map.terr, nT = terr.length, P = st.players.map(function (p) {
      return { p: p, terr: [], T: 0, Ci: 0, A: 0, P: 0, F: 0, C: 0, place: 0, el: [], sp: [], dipPlus: 0, terrPlus: 0, tempPlus: 0, orPlus: 0, her: 0, inc: 0 }; });
    terr.forEach(function (t) {
      if (t.ctrl !== null) { var q = P[t.ctrl]; q.terr.push(t); var tm = false, libre = false; t.blds.forEach(function (b) { if (b.o === t.ctrl) { if (b.t === 'T') tm = true; else if (b.t !== 'A') libre = true; } }); if (!tm && (libre || t.blds.length < (q.p.capital === t.id ? 3 : 2))) q.place++; }
      t.blds.forEach(function (b) { P[b.o][b.t]++; });
    });
    var D = dists(st, 'n');
    P.forEach(function (q) { if (q.p.alive) { var i = FOF.income(st, q.p); q.inc = i.total - i.upkeep - (i.reserve || 0); } });
    st.units.forEach(function (u) {
      var q = P[u.owner], e = { u: u, n: noeud(st, u.pos), mv: FOF.unitMove(st, u), key: u.key };
      if (FOF.isElite(u.key)) { e.pow = FOF.ELITES[u.key].pow; q.el.push(e); } else q.sp.push(e);
    });
    // défense de chaque territoire
    var def = terr.map(function (t) {
      if (t.ctrl === null) return 0; var q = P[t.ctrl], d = FOF.defBonus(st, q.p, t), b = FOF.BIOMES.indexOf(t.biome);
      q.el.forEach(function (e) { if (e.n === t.id) d += e.pow[b]; });
      if (q.p.lpos === 't' + t.id) d += q.p.mod; return d;
    });
    var fixe = []; terr.forEach(function (t) { if (t.ctrl !== null) fixe.push(FOF.defBonus(st, P[t.ctrl].p, t)); }); fixe.sort(function (a, b) { return a - b; });
    return { st: st, P: P, D: D, nT: nT, def: def, typ: fixe.length ? fixe[fixe.length >> 2] : 1 };
  }
  // ce qu'une unité spéciale apportera, selon le temps qu'il lui faut pour arriver
  function speciale(L, q, e) {
    var st = L.st, p = q.p, terr = st.map.terr, best = 99, D, i, k = e.key;
    if (k === 'heraut') { if (!p.tyran) q.her++; return; }
    if (k === 'prelat' || k === 'chroniqueur' || k === 'cartographe' || k === 'espion') { if (k === 'chroniqueur' && !p.tyran) q.chr = (q.chr || 0) + 1; return; }
    D = dists(st, genreDe(k))[e.n];
    function vers(ok) { best = 99; var arg = null; for (i = 0; i < terr.length; i++) if (D[i] < best && ok(terr[i])) { best = D[i]; arg = terr[i]; } return arg; }
    function att(x) { return Math.pow(R.attente, Math.ceil(x / e.mv) + 0.6); }
    var adv = function (t) { return t.ctrl !== null && t.ctrl !== p.id && p.pact !== t.ctrl; };
    if (MSG[k]) { if (!p.tyran && vers(function (t) { return adv(t) && st.players[t.ctrl].capital === t.id; })) q.dipPlus += (MSG[k] + (q.A ? 1 : 0) - 0.35) * att(best); }
    else if (k === 'pelerin') { if (!p.tyran && vers(function (t) { return t.blds.some(function (b) { return b.t === 'T' && b.o !== p.id; }); })) q.dipPlus += (1.7 + (q.A ? 1 : 0)) * att(best); }
    else if (k === 'colonie' || k === 'exploratrice') { var cc = terr[p.capital].cont; if (vers(function (t) { return t.ctrl === null && t.revoltFrom !== p.id && (k === 'colonie' || t.cont !== cc); })) { q.terrPlus += att(best); q.orPlus += (k === 'colonie' ? 1 : 3) * att(best); } }
    else if (k === 'predicateur') { if (vers(function (t) { return adv(t) && t.blds.some(function (b) { return b.t === 'T' && b.o !== p.id; }); })) { q.tempPlus += att(best); } }
    else if (k === 'maitre') { if (vers(function (t) { return t.ctrl === p.id && t.blds.some(function (b) { return b.t === 'T' && b.o === p.id && !b.fort; }); })) q.orPlus += 1.5 * att(best); }
    else if (k === 'caravanier' || k === 'caboteur') { var ty = k === 'caboteur' ? 'P' : 'Ci'; if (vers(function (t) { return t.blds.some(function (b) { return b.t === ty && b.o !== p.id; }); }) && best > 0) q.inc += 3 * att(best); }
    else if (k === 'calomniateur') { q.calom = Math.max(q.calom || 0, vers(function (t) { return adv(t) && st.players[t.ctrl].dip > 1; }) ? att(best) : 0); }
    else if (k === 'partisan') { var v = vers(function (t) { return adv(t) && t.blds.some(function (b) { return b.t === 'Ci' && b.o !== p.id; }); }); if (v) q.orPlus += 4 * att(best); }
    else if (k === 'boutefeu') { if (vers(function (t) { return adv(t) && t.blds.some(function (b) { return b.t === 'Ci' && b.o === t.ctrl; }); })) q.orPlus += 2.5 * att(best); }
    else if (k === 'ambassadeur') { if (p.pact === null && !p.tyran && vers(function (t) { return adv(t) && st.players[t.ctrl].capital === t.id && st.players[t.ctrl].pact === null; })) q.orPlus += 1.5 * att(best); }
    else if (k === 'pretresse') { q.orPlus += q.el.some(function (x) { return x.n === e.n; }) ? 1.5 : 0.3; }
  }
  // armée : allure (ce qu'elle pourra battre, recrues à venir comprises) et avance (ce qu'elle peut frapper bientôt)
  function recrues(q) {   // puissance moyenne des élites que mes bâtiments permettent de recruter
    var x = 0; if (q.C >= 1) x = 1; if (q.C >= 3) x = 1.25; if (q.C >= 5 || q.F >= 2) x = 2.1; if (q.F >= 3) x = 2.9; if (q.T >= 4) x = Math.max(x, 3); if (q.P >= 3) x = Math.max(x, 3.4); if (q.F >= 4) x = Math.max(x, 3.3); if (q.F >= 5) x = 4; return x;
  }
  function armee(L, q, moi) {
    var p = q.p, terr = L.st.map.terr, D = L.D, el = q.el, i, h, j, av = 0, all = 0;
    var libre = Math.max(0, Math.min(3 - el.length, 4 - el.length - q.sp.length)), riche = Math.max(0, Math.min(1, (q.inc + p.gold / 6) / 4));
    var pot = R.pot * recrues(q) * Math.min(2, libre) * riche;
    // allure : contre la défense ordinaire d'une terre adverse, pour qu'un pion déplacé ailleurs n'y change rien
    var S = pot + el.reduce(function (x, e) { return x + (e.pow[0] + e.pow[1] + e.pow[2] + e.pow[3]) / 4 + (p.leader === 'odon' ? 1 : 0); }, 0);
    all = S > 0.2 ? chance(Math.round(S - L.typ)) * Math.min(1, S / 2) : 0;
    if (moi) for (i = 0; i < L.nT; i++) {
      var t = terr[i]; if (t.ctrl === null || t.ctrl === p.id || p.pact === t.ctrl) continue;
      var b = FOF.BIOMES.indexOf(t.biome), A = 0, v = 1 + t.blds.length * 0.12 + (L.P[t.ctrl].p.capital === i ? 1 : 0);
      for (h = 1; h <= 3; h++) {
        A = 0; for (j = 0; j < el.length; j++) if (D[el[j].n][i] <= el[j].mv * h) A += el[j].pow[b] + (p.leader === 'odon' ? 1 : 0);
        if (!A) continue;
        var s = chance(A - L.def[i]) * v * (h === 1 ? 1 : h === 2 ? 0.7 : 0.5); if (s > av) av = s;
      }
    }
    return { allure: all, avance: Math.min(1.6, av) };
  }
  function chefNeutre(L, q) {   // distance du dirigeant à la prochaine terre neutre
    var p = q.p, n = p.lpos ? noeud(L.st, p.lpos) : p.capital, d = 99, terr = L.st.map.terr, nb = 0;
    for (var i = 0; i < L.nT; i++) if (terr[i].ctrl === null && terr[i].revoltFrom !== p.id) { nb++; var x = L.D[n][i]; if (x < 99) { L.P.forEach(function (r) { if (r !== q && r.p.lpos === 't' + i) x += 2; }); if (x < d) d = x; } }
    return { nb: d === 99 ? 0 : nb, d: d };
  }
  function temps(L, q, perteT, moi) {
    var v = L.st.victory, p = q.p, ty = p.tyran ? 1 : 0;
    q.sp.forEach(function (e) { speciale(L, q, e); });
    var ar = armee(L, q, moi), cn = chefNeutre(L, q); q.av = ar.avance; q.al = ar.allure;
    // attaquer coûte de la diplomatie : à 0, l'armée est presque bloquée
    var frein = ty ? 1 : p.dip >= 3 ? 0.9 : p.dip >= 1 ? 0.7 : 0.35;
    var rt = (cn.nb ? R.terrChef * Math.min(1, 0.4 + cn.nb / 5) : 0) + R.terrAtt * ar.allure * frein - ty;
    var nt = q.terr.length + q.terrPlus + (cn.nb ? 0.5 * (1 - Math.min(4, cn.d)) : 0) + R.avance * ar.avance * frein - (perteT || 0);
    var tMil = Math.max(0.2, v.mil - nt) / Math.max(0.04, rt);
    var cr = Math.max(0, Math.min(1.2, R.croiss + rt * 0.7)), net = Math.max(0.2, q.inc), g = R.orEff * Math.max(-3, p.gold) + q.orPlus;
    var k = Math.max(0.2, v.rel - q.T - q.tempPlus + (perteT || 0) * q.T / Math.max(1, q.terr.length)), cT = p.leader === 'adele' ? 6 : 7, manque = Math.max(0, k * cT - g);
    var tOr = cr > 0.01 ? (-net + Math.sqrt(net * net + 2 * cr * manque)) / cr : manque / net;
    var mq = Math.max(0, k - q.place - (nt - q.terr.length)), tPl = mq / Math.max(0.06, rt);
    var tRel = Math.max(tOr, tPl) + 0.3 * Math.min(tOr, tPl) + 0.3; if (ty) tRel *= 1.8;
    var rd = q.her + (R.dipBase + R.dipVille * Math.min(3, q.Ci)) * (q.A ? R.dipAmb : 1) * Math.min(1, (net + p.gold / 6) / 3) + (q.chr || 0) * 0.3 * ar.allure;
    var tDip = ty ? 99 : Math.max(0.2, v.dip - p.dip - q.dipPlus) / rd;
    q.tps = { mil: tMil, rel: tRel, dip: tDip };
    return Math.exp(-tMil / R.T) + Math.exp(-tRel / R.T) + Math.exp(-tDip / R.T);
  }
  // ce que les autres peuvent me prendre avant mon prochain tour
  function dangers(L, me) {
    var p = me.p, perte = 0, mort = 0, terr = L.st.map.terr;
    L.P.forEach(function (r) {
      if (r === me || !r.p.alive || p.pact === r.p.id) return;
      var env = p.tyran || r.p.tyran ? R.peur * 1.15 : r.p.dip >= 1 ? R.peur : R.peur * 0.4, pire = 0, ln = r.p.lpos ? noeud(L.st, r.p.lpos) : -1;
      me.terr.forEach(function (t) {
        var b = FOF.BIOMES.indexOf(t.biome), A = 0; r.el.forEach(function (e) { if (L.D[e.n][t.id] <= e.mv) A += e.pow[b] + (r.p.leader === 'odon' ? 1 : 0); });
        if (ln >= 0 && L.D[ln][t.id] <= 1) A += r.p.mod; if (!A) return;
        var c = chance(A - L.def[t.id]) * env; if (t.id === p.capital) mort = 1 - (1 - mort) * (1 - c);
        var x = c * (1 + t.blds.length * 0.35 + (p.lpos === 't' + t.id ? 1 : 0)); if (x > pire) pire = x;
      });
      // dirigeant exposé hors de mes terres
      if (p.lpos && p.lpos[0] === 't' && terr[+p.lpos.slice(1)].ctrl !== p.id) {
        var n = +p.lpos.slice(1), bb = FOF.BIOMES.indexOf(terr[n].biome), A2 = 0, d2 = p.mod; r.el.forEach(function (e) { if (L.D[e.n][n] <= e.mv) A2 += e.pow[bb]; }); me.el.forEach(function (e) { if (e.n === n) d2 += e.pow[bb]; });
        if (ln >= 0 && L.D[ln][n] <= 1) A2 += r.p.mod; if (A2) pire = Math.max(pire, chance(A2 - d2) * env * 1.3);
      }
      perte += pire;
    });
    return { perte: perte, mort: mort };
  }
  /* ---------- la note apprise ----------
     Les poids (FOF.botPoids) viennent de milliers de parties jouées sans affichage : on a retenu quelles
     positions finissent par une victoire. Chaque joueur reçoit un score ; la note est sa part de chances. */
  FOF.botTraits = traits;
  function traits(st) {
    var L = lire(st), v = st.victory, X = [], rem = R.T, P = L.P, neut = 0;
    P.forEach(function (q) {
      var p = q.p; if (!p.alive) { X.push(null); return; }
      var dg = dangers(L, q); temps(L, q, 0, true);
      var cn = chefNeutre(L, q), cur = st.cur === p.id ? 1 : 0, ph = st.phase, a = v.mil - q.terr.length, b = v.rel - q.T, c = p.tyran ? 12 : v.dip - p.dip, pw = 0, lib = 0, etr = 0, df = 0, fort = 0, chez = 0, seuls = 0;
      q.el.forEach(function (e) { pw += (e.pow[0] + e.pow[1] + e.pow[2] + e.pow[3]) / 4; });
      q.terr.forEach(function (t) { lib += Math.max(0, (t.id === p.capital ? 3 : 2) - t.blds.length); df += Math.min(6, L.def[t.id]); if (L.def[t.id] <= 1) seuls++; t.blds.forEach(function (x) { if (x.o !== p.id) etr++; if (x.fort) fort++; }); });
      var lt = p.lpos && p.lpos[0] === 't' ? st.map.terr[+p.lpos.slice(1)] : null, cap = P.length;
      X.push([a / 10, b / 10, c / 10, Math.exp(-a / 2), Math.exp(-b / 2), p.tyran ? 0 : Math.exp(-c / 2), q.inc / 10, Math.min(25, Math.max(-3, p.gold)) / 10, Math.sqrt(Math.max(0, p.gold)) / 5,
        q.Ci / 5, q.F / 4, q.C / 5, q.P / 3, q.A ? 1 : 0, q.place / 5, lib / 6, pw / 8, q.el.length / 3, q.sp.length / 3, recrues(q) / 4, p.tyran ? 1 : 0, q.her / 2,
        q.sp.filter(function (e) { return e.key === 'prelat'; }).length * q.T / 5, q.chr || 0, q.dipPlus / 3, q.terrPlus, q.tempPlus, q.orPlus / 5, q.calom || 0,
        lt && lt.ctrl === null && lt.revoltFrom !== p.id ? 1 : 0, lt && lt.ctrl === null && p.lArr < st.turnNo ? 1 : 0, cn.nb ? Math.min(4, cn.d) / 4 : 1, Math.min(8, cn.nb) / 8, lt && lt.ctrl === p.id ? 1 : 0,
        Math.min(4, dg.perte) / 2, dg.mort, q.av || 0, q.al || 0, p.pact !== null ? 1 : 0, cur, (FOF.apres(st, st.cur).indexOf(p.id) + 1) / st.n, Math.min(40, st.round) / 20,
        Math.exp(-q.tps.mil / 4), Math.exp(-q.tps.rel / 4), Math.exp(-q.tps.dip / 4), Math.min(10, L.def[p.capital]) / 8, df / Math.max(1, q.terr.length) / 4, etr / 4, fort / 2, seuls / 5,
        cur && (ph === 'collect' || ph === 'recruit') ? 1 : 0, cur && ph === 'military' ? 1 : 0, cur && ph === 'build' ? 1 : 0, cur ? Math.min(20, Math.max(0, p.gold)) / 10 : 0, cur && p.flags.bought ? 1 : 0, cap / 6, FOF.reservesDe(st, p.id).length,
        q.terr.length * Math.min(1, cur ? 0 : 1) / 10]);
    });
    return X;
  }
  FOF.botPoids = {"h":20,"k":3,"d":[-0.3555,-0.146,-0.1477,0.8114,0.2635,-0.3497,0.248,0.1366,0.0449,0.6566,0.1898,-0.0219,0.0139,0.0664,0.0755,0.2158,0.0654,-0.1685,-0.3981,-0.1019,-0.2762,-0.1337,-0.0119,0.5212,-0.061,0.2125,-0.3699,0.172,0.0633,0.034,0.1006,-0.2399,0.2047,-0.0976,-0.0117,-0.1828,0.1117,0.1367,-0.1519,0.0101,-0.1635,0.1272,0.6516,0.1797,-0.7174,-0.0452,-0.1912,0.1723,0.3478,-0.0593,0.0789,0.0318,-0.1202,0.1745,0.1084,-0.131,0.0215,0.1106,-0.217,-0.3786,-0.0572,-0.2313,0.7765,0.2125,0.2383,-0.0409,0.1356,0.0612,0.0159,-0.0189,0.1738,0.3732,-0.1797,0.1756,-0.0044,0.2341,-0.0018,-0.0302,-0.543,-0.0094,-0.2321,-0.1017,0.124,0.1193,0.3999,-0.159,-0.0145,-0.0714,0.0068,-0.0103,0.0543,-0.0544,-0.3008,-0.4868,0.166,-0.0785,0.0352,0.0767,-0.2253,-0.1062,-0.0472,0.7767,-0.0305,-0.1455,0.0565,-0.2503,-0.1991,-0.0869,0.134,0.0786,-0.1025,0.0538,0.0653,-0.0227,-0.1025,0.0836,0.2743,0.1779,-0.4661,-0.4824,-0.4182,0.5537,-0.0426,0.0204,0.278,-0.0047,0.234,-0.1305,-0.0547,0.1635,-0.081,-0.1145,-0.3813,0.1235,0.0078,-0.1081,-0.8072,0.4013,0.2027,0.1125,0.3294,-0.2608,-0.3742,-0.5392,-0.1348,-0.0206,-0.082,0.1223,0.0034,-0.0311,-0.1383,-0.7682,-0.0414,-0.0307,-0.3013,-0.0957,-0.0148,-0.0291,0.2555,0.0976,0.7229,-0.0319,-0.0292,0.1958,-0.0445,-0.0384,-0.0523,0.0034,-0.1355,-0.0241,-0.0793,0.1444,0.0303,-0.0724],"b":[0.1477,-0.0488,-0.0615,0.0136,-0.0029,0.149,0.0243,0.1809,-0.0022,-0.0162,-0.0018,-0.1512,-0.1517,0.0205,-0.0689,-0.0259,-0.1025,-0.0468,0.0857,0.0542],"w":[0.0927,0.0342,-0.0548,-0.5162,-0.0516,0.0271,-0.1683,-0.3049,0.1875,0.0525,0.0407,-0.5729,0.2829,0.2127,-0.0177,0.0037,0.1013,0.5138,0.0376,0.277,-0.045,0.9468,-0.0518,-0.0952,-0.0594,-0.1954,-0.008,-0.2615,-0.1572,0.1757,0.0193,0.2479,0.0331,0.2251,0.2434,-0.1819,0.2594,-0.1849,-0.091,0.1181,-0.0656,-0.2419,-0.2421,0.1362,0.6559,-0.1464,-0.0051,0.1832,-0.0949,-0.1264,0.062,0.0546,-0.049,-0.0926,0.1025,0.0247,0.0093,-0.1595,-0.2289,-0.5478,0.3633,-0.0104,0.7972,-0.1638,-0.1568,0.2887,-0.0566,-0.7481,-0.2293,0.5639,0.376,-0.0661,-0.5634,-0.061,0.2266,0.1176,-0.3398,-0.1386,-0.0445,-0.381,0.2039,-0.2019,-0.0953,0.1397,0.458,0.1425,0.0644,-0.0793,-0.0604,-0.151,0.0306,0.0493,-0.6605,-0.0086,-0.123,-0.0505,0.1255,-0.1224,-0.0252,0.0112,-0.1104,0.5683,-0.6966,0.4476,0.4384,-0.2665,0.0207,-0.5741,0.0852,0.1563,-0.1201,-0.0766,-0.0374,-0.2005,0.0951,-0.0833,-0.1008,-0.1315,0.0692,0.18,0.4646,0.019,0.2735,-0.1898,-0.1168,-0.1934,0.0804,0.6558,-0.1275,0.1028,-0.0445,0.1057,-0.1693,-0.0478,-0.5178,-0.0769,-0.6268,-0.7153,-0.4963,-0.1013,-0.11,0.3923,0.1474,0.0388,0.2741,-0.0911,0.0092,-0.0476,0.2075,-0.0883,-0.4274,-0.2534,0.1265,-0.005,-0.0951,0.0955,-0.1645,-0.2971,0.268,0.7336,-0.7727,0.0023,0.4117,0.3342,0.0011,-0.2634,0.1078,0.0754,0.022,-0.0373,0.0157,0.0852,0.1403,0.1134,0.1279,0.1439,-0.4282,0.2499,-0.1919,0.0548,-0.1242,-0.0151,0.0724,0.3204,-0.0012,-0.2921,0.1999,0.2642,0.2518,0.0354,-0.1133,-0.1865,0.1627,-0.1412,-0.525,0.6332,0.1772,0.3065,0.2362,0.0614,-0.3084,-0.175,0.0272,0.1269,0.1485,0.0236,0.1355,0.1862,-0.0045,-0.1289,-0.1821,-0.0089,-0.1264,0.0845,0.1002,0.1929,0.6689,-0.2863,0.5274,-0.1511,-0.1556,-0.0758,0.1136,0.126,0.0087,0.0389,-0.0276,0.1476,0.1379,-0.2513,0.0647,-0.198,0.3694,0.2032,-0.1357,-0.4082,-0.5917,0.4002,0.0414,0.2135,0.4369,0.2976,0.1837,-0.8018,0.1081,-0.1473,0.0482,-0.2879,-0.0484,0.1887,-0.667,-0.4348,0.5649,0.1222,0.0563,-0.2496,-0.0798,0.1597,-0.1202,-0.0165,-0.3989,-0.1285,0.0139,0.0223,0.1499,0.117,-0.3573,-0.1685,-0.148,-0.1652,-0.1023,-0.1077,-0.1038,-0.4545,-0.3912,-0.2815,0.734,-0.4828,-0.3771,-0.1335,-0.0863,-0.2028,-0.0143,-0.0658,0.0055,-0.0413,-0.0049,0.5336,0.18,-0.2904,0.0117,-0.4217,0.5074,-0.4685,0.1792,-0.1737,0.3827,-0.0399,0.0362,0.1368,0.3037,-0.3289,-0.29,0.4878,-0.0996,-0.3642,0.114,0.1855,0.0119,0.4375,-0.2687,-0.523,0.0374,0.0242,-0.2577,-0.0014,0.0726,-0.0123,-0.2305,0.0268,0.0414,0.1351,-0.2866,0.1285,0.801,0.4413,-0.0088,0.0454,0.1394,0.1164,0.2516,0.4031,-0.6682,0.4575,-0.4556,-0.3296,0.1706,0.0306,-0.005,-0.0544,-0.0358,0.0554,0.0609,0.0451,0.102,-0.1427,0.4266,0.1639,-0.2733,-0.2676,-0.0857,0.1108,0.1108,0.0262,0.9166,0.1576,0.3882,0.237,0.3413,-0.2544,0.0379,-0.7538,-0.1242,0.1863,-0.0085,0.7377,-0.3826,0.1431,-0.8757,0.1287,0.1393,-0.3469,-0.1402,0.0125,0.1049,-0.0702,0.1453,0.06,0.0641,-0.4244,0.0771,-0.0183,-0.9108,-0.4994,0.0373,0.192,-0.1313,-0.2025,-0.1981,0.0232,0.4812,1.4045,0.1312,-0.3304,0.0909,0.2555,-0.0635,0.0309,-0.0891,-0.084,0.0943,0.1232,-0.0864,0.1047,-0.0548,0.363,0.3134,0.1916,0.665,-0.6322,0.0572,-0.3002,0.1295,-0.0081,0.2771,-0.4963,-0.3229,0.0694,0.101,-0.3318,-0.1508,0.2423,-0.1062,-0.0313,0.349,-0.1995,-0.0564,-0.2026,0.2477,-0.174,-0.2731,0.0268,0.2218,0.0143,-0.0409,0.2242,-0.1007,-0.073,-0.0802,0.1358,0.0557,0.4022,-0.4012,-0.1818,0.1904,0.0988,0.1928,-0.1339,-0.8139,-0.1262,-0.745,0.2546,-0.045,-0.1626,-0.2408,0.3187,-0.1374,-0.0587,0.2911,0.0245,-0.0664,-0.0026,-0.1186,-0.2156,0.2334,0.2119,-0.3677,-0.4044,-0.474,0.0574,0.2878,-0.1013,0.1398,0.8431,-0.0102,-0.5669,-1.5648,-0.1601,0.2451,0.3687,-0.1738,0.0427,0.2885,0.2265,0.2606,0.1684,0.068,-0.3197,-0.4409,0.1327,0.2245,0.2288,-0.2074,0.0073,0.0706,0.0203,0.1281,-0.0464,-0.0279,0.1844,0.1111,0.3359,0.1045,-0.2341,-0.0356,-0.7551,-0.4248,-0.2032,0.3918,-0.5912,-0.5467,-0.9041,0.0555,-0.0879,0.086,-0.0508,-0.1064,0.1518,-0.074,0.3926,-0.077,-0.0951,0.0072,0.2957,0.0248,0.1105,-0.2948,0.0154,-0.462,0.2783,0.0005,-0.4185,0.0601,0.727,0.1715,0.0711,0.0033,-0.3222,0.0358,-0.0996,-0.1471,-0.0898,-0.311,0.082,0.1735,0.0853,0.5151,-0.1241,-0.1078,-0.1719,-0.1572,-0.1216,-0.1366,0.2087,-0.0952,0.1615,0.2028,0.1367,0.2387,-0.1469,-0.1441,0.1028,-0.0259,0.5204,0.1483,-0.4218,0.0325,0.6133,-0.0131,0.0629,-0.0266,-0.2631,-0.1382,-0.1159,0.0426,-0.1192,-0.0037,-0.306,0.1168,0.128,-0.1841,-0.3255,0.1417,0.2486,0.4981,-0.3465,-0.7282,-0.1548,-0.3061,-1.0358,-0.0842,1.3514,0.6222,0.3039,0.117,-0.1719,0.2147,0.235,0.0732,0.2523,-0.1652,-0.1151,0.0145,-0.2786,0.3977,-0.0991,-0.0017,-0.1002,0.2587,0.282,-0.1382,0.0464,0.2187,-0.0229,0.5369,0.1096,0.4377,-0.2519,0.1051,0.1826,0.1189,0.52,0.0593,-0.0556,-0.6843,0.4813,0.3168,0.2621,-0.0267,-0.3388,-0.0452,0.1245,0.0206,0.0053,-0.0923,-0.5419,0.2727,0.2921,-0.127,0.1301,0.2303,0.4133,-0.0452,-0.202,-0.9327,0.0013,-0.2934,-1.4084,-0.0119,0.7558,0.1908,0.1824,0.3095,0.0112,0.3135,0.3202,-0.6995,0.0872,-0.0608,-0.5223,-0.0254,-0.0958,0.2013,0.2495,-0.0405,0.0444,0.1919,-0.1254,0.0261,-0.4705,0.2138,-0.0898,0.184,0.0548,0.4089,-0.0927,0.0361,-0.0313,-0.0953,0.206,0.0965,-0.2657,-0.7345,0.163,0.419,0.6024,0.1495,-0.6398,-0.0394,-0.0672,0.0812,-0.3107,-0.0276,-0.0477,0.2271,-0.194,0.1432,0.35,0.2254,-0.3412,-0.3446,-0.2116,-0.594,0.0372,0.0218,-0.0375,0.1522,-0.1995,0.0071,-0.6438,0.1038,-0.4811,0.0061,0.2155,-0.0462,0.1517,0.5907,0.1022,-0.2263,-0.0473,-0.0785,0.065,0.06,0.1101,-0.4066,-0.1034,-0.0332,-0.1408,0.3426,-0.2121,0.6763,0.1701,0.1164,-0.0523,0.0804,0.0211,-0.0833,-0.3481,-0.6099,-0.7127,0.0125,-0.1755,-0.0945,0.1089,-0.0049,-0.4622,-0.0623,0.1637,0.1103,-0.0071,0.1213,0.0158,0.074,-0.092,-0.2227,-0.1304,0.169,0.0833,0.3261,0.0214,0.2024,0.2451,0.0622,0.1514,0.1425,0.0265,-0.0775,0.0794,-0.42,0.315,0.1747,0.3034,-0.1389,-0.0508,-0.2936,-0.7005,-0.4062,0.1339,0.1691,0.1586,0.2524,0.2154,0.0468,-0.1781,-0.2592,0.007,0.136,0.0343,-0.4121,0.0987,-0.1285,0.0239,0.0471,0.189,0.0057,-0.073,-0.1173,0.64,-0.6464,-0.1155,0.0894,-0.1895,-0.0193,-0.1742,-0.118,-0.1597,0.0809,0.0629,-0.135,-0.1873,0.1145,0.2302,-0.4532,-0.2249,-0.0652,0.1206,0.3704,0.0577,0.2169,0.2232,0.0103,-0.064,-0.0205,0.0855,0.37,0.2891,0.1558,0.0517,-0.2141,-0.2387,-0.4255,-0.4385,-0.2551,-0.5556,-0.1062,-0.0472,0.0657,0.2585,-0.0037,0.0944,0.2973,0.0677,0.0581,-0.6036,0.213,0.0956,-0.4617,-0.1856,0.2072,-0.1713,0.1194,-0.0325,-0.1418,0.1402,0.0908,0.4955,-0.6432,0.1121,0.2306,0.2749,0.0241,0.1516,0.0765,-0.0776,-0.0238,-0.0677,0.0481,-0.03,-0.1099,0.1155,0.1167,-0.3646,0.4389,-0.7116,0.1246,-0.0529,0.2611,0.379,0.2427,0.0459,-0.2701,-0.1155,-0.1092,0.1689,-0.2911,-0.2863,-0.126,0.1548,-0.2724,0.3337,0.3151,-0.8492,0.0585,0.0783,-0.4417,-0.1943,0.1508,0.1747,-0.4015,-0.1277,-0.0034,-0.1922,-0.1153,0.0699,-0.1059,0.4966,-0.0697,0.0742,0.199,-0.0082,0.0815,-0.251,-0.7219,0.1937,-0.5792,-0.0547,0.1478,0.0124,-0.033,0.0989,0.0257,0.0351,0.2157,0.0663,-0.114,-0.0497,-0.0388,0.1192,0.356,0.4005,-0.246,-0.0278,-0.2594,-0.0733,-0.5886,-0.2464,-0.0972,-0.1927,-0.2427,0.4198,-0.0229,-0.0015,0.1936,-0.3116,0.5245,0.3889,0.35,0.0327,0.6236,0.1998,0.0433,-0.153,-0.0046,-0.2066,-0.2915,-0.095,-0.106,-0.0736,-0.0322,0.0795,-0.0304,-0.1445,0.613,0.1575,0.0635,0.1978,0.0376,-0.1079,-0.0918,0.0493,-0.1401,-0.8606,0.3079,0.0711,-0.1895,0.2475,-0.0015,0.266,0.1212,-0.0135,-0.1022,0.0878,-0.1362,0.1656,0.0947,-0.1593,-0.552,-0.0399,0.3902,0.0767,-0.1033,-0.1478,0.2893,0.3562,0.3441,-0.5382,0.9397,-0.2456,0.9548,-0.5718,0.2965,0.4456,0.1575,0.1403,0.1185,0.0773,-0.708,-0.3108,-0.1883,0.0881,-0.1432,0.2457,0.1754,0.0563,0.2574,-0.0457,-0.0893,-0.5563,-0.221,-0.2082,0.1488,0.1153,0.0224,0.2512,-0.0262,-0.0217,0.1184,0.2834,0.0926,0.2792,-0.7491,0.3531,-0.0677,0.3558,0.0059,0.2939,-0.0605,-0.1422,-0.001,-0.0396,-0.192,-0.171,-0.1542,0.1869,-0.3917,-0.3953,0.3055,-0.0189,0.3257,-0.0157,0.5865,-0.0668,-0.0302,0.0935,0.1311,-0.8603,0.2644,-0.5546,-0.223,0.1601,-0.1792,-0.4356,-0.1029,-0.0081,-0.111,-0.1256,-0.0894,-0.1774,-0.0548,0.0341,0.4092,-0.0205,0.271,0.1122,0.1377,0.1556,0.0518,-0.235,-0.2684,-0.2136,-0.0953,-0.0609,0.0369,-0.1252,-0.0356,-0.5173,-0.1483,0.5589,-0.1576,-0.1963,0.2615,0.3348,-0.093,-0.0504,-0.0173,-0.0503,0.0605,0.0215,-0.1253,0.046,-0.175,0.1271,0.4183,0.3173,-0.0343,0.1331,-0.4349,0.0719,-0.4228,0.2196,-0.0283,0.2592,-0.2125,-0.5542,-0.3942,-0.0821,-0.5245,-0.5411,-0.0195,0.1004,0.4412,0.2093,-0.253,0.4124,0.0113,-0.0093,-0.0271,-0.5644,-0.2007,-0.082,-0.135,-0.0229,-0.0644,0.2932,-0.5234,0.2106,-0.1876,0.2067,-0.5474,-0.1776,-0.1148,-0.0075,0.1937,0.1845,0.3432,-0.0787,0.6259,0.0308,-0.1051,0.2199,0.1714,-0.2001,-0.0292,-0.0856,0.1322,-0.0399,-0.0199,-0.0432,-0.1165,-0.2057],"o":[-0.2456,-0.049,0.377,0.3814,-0.6691,-0.7518,-0.1328,-0.7683,-1.1707,0.3821,0.6828,0.363,-0.6595,0.2597,0.2207,-0.5595,-0.403,0.4641,-0.0023,0.0966,0.208,0.6055,0.6418,-0.074,-0.0977,0.3049,0.8396,0.0784,0.0802,-0.61,-0.2897,0.0295,-0.4018,0.5267,0.6246,-0.0412,-0.7537,0.8585,0.7008,-0.9876,0.488,-0.869,-0.3848,0.5965,0.4887,-0.6738,0.8083,-0.58,-0.4054,0.2174,-0.4997,-0.8051,-0.308,-0.3943,-0.3489,-0.6793,0.075,-0.21,-0.3382,0.245]};
  // petit réseau : une couche cachée, plus un lien direct ; trois sorties par joueur (victoire par les terres, les temples, la diplomatie)
  var VOIES = ['mil', 'rel', 'dip'];
  function scores(W, x) {
    var n = x.length, H = W.h, K = W.k || 1, s = [], i, j, k, q = 0, z; for (k = 0; k < K; k++) { z = 0; for (i = 0; i < n; i++) z += W.d[k * n + i] * x[i]; s.push(z); }
    for (j = 0; j < H; j++) { z = W.b[j]; for (i = 0; i < n; i++) z += W.w[q++] * x[i]; z = Math.tanh(z); for (k = 0; k < K; k++) s[k] += W.o[k * H + j] * z; } return s;
  }
  function noteApprise(st, pid) {   // mes chances de gagner ; celles par une autre voie que la mienne comptent un peu moins
    var W = FOF.botPoids, t = 0, m = 0, c = R.gout && W.k ? FOF.botCaractere(st, pid) : null;
    traits(st).forEach(function (x, i) { if (x) scores(W, x).forEach(function (z, k) { var e = Math.exp(z); t += e; if (i === pid) m += e * (c && VOIES[k] !== c ? 1 - R.gout : 1); }); });
    if (R.gout && !W.k) { var g = FOF.botCaractere(st, pid), v = st.victory, q = st.players[pid], T = FOF.countBld(st, pid, 'T') / v.rel; return m / t + 0.6 * R.gout * (g === 'rel' ? T : (g === 'mil' ? FOF.terrOf(st, pid).length / v.mil : q.tyran ? 0 : q.dip / v.dip) - T); }   // première génération seulement
    return m / t;
  }
  FOF.botNote = note;
  function note(st, pid) {
    if (st.winner) return st.winner.pid === pid ? 1 : 0;
    var me = st.players[pid]; if (!me.alive) return 0;
    if (FOF.botPoids) return noteApprise(st, pid);
    var L = lire(st), m = L.P[pid], dg = dangers(L, m), autres = 0, moi, pire = 0;
    L.P.forEach(function (q) { if (q !== m && q.p.alive) { var s = temps(L, q, 0); autres += s; if (s > pire) pire = s; } });
    moi = temps(L, m, dg.perte, true) * (1 - 0.9 * dg.mort);
    if (m.calom) autres -= 0.06 * m.calom * pire;
    return moi / (moi + R.agr * (autres * 0.6 + pire * 0.6) + 0.02);
  }
  FOF.botTemps = function (st, pid) { var L = lire(st); temps(L, L.P[pid], 0); return L.P[pid].tps; };

  /* ---------- suites d'un coup : décisions et hasard ---------- */
  function choix(st) {   // toutes les réponses possibles à la décision en attente
    var pd = st.pending[0], p = st.players[pd.pid], out = [];
    if (pd.type === 'conquest') return [{ type: 'resolve', choice: 'conquer' }].concat(st.map.terr[pd.tid].blds.length ? [{ type: 'resolve', choice: 'devastate' }] : []);
    if (pd.type === 'razeSlot') return st.map.terr[pd.tid].blds.map(function (b, i) { return { type: 'resolve', idx: i }; });
    if (pd.type === 'deficit') {
      var ar = FOF.army(st, p.id).filter(function (u) { return u.gold > 0; });
      for (var k = 1; k < 1 << ar.length; k++) { var c = {}; ar.forEach(function (u, i) { if (k >> i & 1) c[u.uid] = u.gold; }); if (!FOF.deficitValide(st, p.id, c, pd.left)) out.push({ type: 'deficitTake', coins: c }); }
      return out;
    }
    return FOF.terrOf(st, p.id).filter(function (t) { return t.id !== p.capital; }).map(function (t) { return { type: 'resolve', tid: t.id }; });
  }
  function decider(st) {   // meilleure réponse, du point de vue de celui qui décide
    var pid = st.pending[0].pid, l = choix(st), best = null, bv = -99;
    if (l.length === 1) return { a: l[0], st: essai(st, l[0]) };
    l.forEach(function (a) { if (mem(st).rate[sig(a)]) return; var c = essai(st, a); if (!c) return; var v = c.pending.length && c.pending[0].type !== 'cedeTerritory' ? note(c, pid) * 0.999 : note(c, pid); if (v > bv) { bv = v; best = { a: a, st: c }; } });
    return best;
  }
  function finir(st) { var g = 0; while (st && st.pending.length && !st.winner && g++ < 6) { var d = decider(st); if (!d || !d.st) break; st = d.st; } return st; }
  // graine inventée qui donne l'issue voulue (le même tirage que les règles, sur une graine à nous)
  function graine(A, D, aPr, dPr, veut) {
    for (var g = 1; g < 4000; g++) {
      var s = { seed: g * 7919 }, a0 = aPr, d0 = dPr, a, d;
      for (;;) { a = 1 + FOF.ri(s, 6); d = 1 + FOF.ri(s, 6); if (A + a < D + d && a0 > 0) { a0--; a = 1 + FOF.ri(s, 6); } if (D + d < A + a && d0 > 0) { d0--; d = 1 + FOF.ri(s, 6); } if (A + a !== D + d) break; }
      if ((A + a > D + d) === veut) return g * 7919;
    }
    return null;
  }
  function noterAttaque(st, a, pid) {   // valeur moyenne d'une attaque
    var pv = FOF.previewAttack(st, a); if (!pv.att.length && !pv.lead) return null;
    var aPr = FOF.unitsAt(st, a.loc, pid).filter(function (u) { return u.key === 'pretresse'; }).length, dPr = pv.du.filter(function (u) { return u.key === 'pretresse'; }).length;
    var pr = pv.auto ? 1 : chance(pv.A - pv.D, aPr, dPr), v = 0;
    [true, false].forEach(function (w) {
      var pp = w ? pr : 1 - pr; if (pp < 0.001) return;
      var c = copier(st); if (!pv.auto) { var g = graine(pv.A, pv.D, aPr, dPr, w); if (g === null) return; c.seed = g; }
      try { FOF.act(c, a); } catch (e) { return; }
      c = finir(c); v += pp * note(c, pid);
    });
    return { v: v, pr: pr };
  }

  /* ---------- phases ---------- */
  function meilleur(st, pid, liste, base) {
    var best = null, bv = base + R.seuil, m = mem(st);
    var mini = bv, o, ov = 0; bv = -99; liste.forEach(function (a) { if (m.rate[sig(a)]) return; var c = essai(st, a); if (!c) return; if (c.pending.length) c = finir(c); var v = note(c, pid); if (v <= mini) return; if (v < 1 && (o = oublie(st, a))) { if (R.timide) o = o * (1 - R.timide) + R.timide * (1 - v); if (bv === -99 && o > ov) { ov = o; best = a; } return; } v = avis(st, v, a); if (v > bv) { bv = v; best = a; } });
    return best && { a: best, v: bv };
  }
  function achats(st, p) {
    var l = [], vus = {};
    st.zone.forEach(function (k, i) { if (!k || vus[k] || FOF.canBuy(st, k)) return; vus[k] = 1; FOF.deploySpots(st, k).forEach(function (t) { l.push({ type: 'buy', slot: i, tid: t }); }); });
    FOF.reservesDe(st, p.id).forEach(function (r) { if (!FOF.canRecruitReserve(st, r.uid)) FOF.deploySpots(st, r.key).forEach(function (t) { l.push({ type: 'recruitReserve', uid: r.uid, tid: t }); }); });
    return l;
  }
  // ce qu'une carte du marché apporterait à un joueur s'il l'achetait maintenant (0 s'il ne peut pas)
  function envie(st, pid, k, base) {
    var c = copier(st); c.cur = pid; c.phase = 'recruit'; c.players[pid].flags = {}; c.zone = [k]; c.pending = [];
    if (FOF.canBuy(c, k)) return 0; var b = 0;
    var s = FOF.deploySpots(c, k); if (s.indexOf(c.players[pid].capital) >= 0) s = [c.players[pid].capital]; else s = s.slice(0, 2);
    s.forEach(function (t) { var x = essai(c, { type: 'buy', slot: 0, tid: t }); if (x) b = Math.max(b, note(x, pid) - base); });
    return b;
  }
  function econome(st, p, quoi) { return R.lent > 0 && p.gold < R.depense && tirage(quoi + st.t0 + ':' + st.turnNo) < R.lent; }
  function recruter(st, p) {
    var m = mem(st), base = note(st, p.id), x = !econome(st, p, 'r') && meilleur(st, p.id, achats(st, p), base);
    if (x) return x.a;
    // armée pleine ou solde trop lourde : se séparer d'une unité devenue inutile
    if (!p.flags.released) { var y = meilleur(st, p.id, FOF.army(st, p.id).map(function (u) { return { type: 'release', uid: u.uid }; }).concat(FOF.reservesDe(st, p.id).map(function (r) { return { type: 'dropReserve', uid: r.uid }; })), base + 0.001); if (y) return y.a; }
    if (p.leader === 'yusuf' && !p.yusufUsed && p.flags.bought) { var c = essai(st, { type: 'yusuf' }); if (c && meilleur(c, p.id, achats(c, p), base + 0.004)) return { type: 'yusuf' }; }
    // défausse : la carte qui servirait le plus aux suivants, moins ce qu'elle me servira
    if (!p.flags.discarded) {
      var ord = FOF.apres(st, p.id).map(function (i) { return st.players[i]; }).filter(function (q) { return q.alive; });
      var notes = ord.map(function (q) { return note(st, q.id); }), pire = -1, pv = -1e9;
      st.zone.forEach(function (k, s) { if (!k) return; var v = -envie(st, p.id, k, base) * 0.8; ord.forEach(function (q, j) { v += envie(st, q.id, k, notes[j]) * (j === 0 ? 1 : 0.5) * (0.5 + notes[j]); }); if (v > pv) { pv = v; pire = s; } });
      var a = { type: 'discardZone', slot: pire }; if (pire >= 0 && !m.rate[sig(a)]) return a;
    }
    // réserver : seulement une carte forte qu'on pourra payer au prochain tour
    if (FOF.botReserve !== false && !p.flags.bought && !FOF.reservesDe(st, p.id).length && p.gold >= 2) {
      var br = null, bg = 0.012;
      st.zone.forEach(function (k, s) {
        if (!k || FOF.canReserve(st, s)) return; var d = FOF.unitDef(k), c = copier(st); c.players[p.id].gold += Math.max(0, FOF.netDe(FOF.income(st, p)) - 1);
        if (FOF.countBld(st, p.id, d.req[0]) < d.req[1]) return;
        var g = envie(c, p.id, k, note(c, p.id)) * 0.7; if (g > bg) { bg = g; br = { type: 'reserveZone', slot: s }; }
      });
      if (br && !m.rate[sig(br)]) return br;
    }
    return null;
  }
  function suite(st, acts) { for (var i = 0; i < acts.length; i++) { st = essai(st, acts[i]); if (!st) return null; } return st; }
  function militaire(st, p) {
    var m = mem(st), pid = p.id;
    if (m.file.length) return m.file.shift();
    var base = note(st, pid), best = null, mini = base + R.seuil, bv = -99, ov = 0, D = dists(st, 'n'), nT = st.map.terr.length;
    function voir(v, acts) { if (v <= mini || acts.some(function (a) { return m.rate[sig(a)]; })) return; var o = v < 1 ? oublie(st, acts) : 0; if (o && R.timide) o = o * (1 - R.timide) + R.timide * (1 - v); if (o) { if (bv === -99 && o > ov) { ov = o; best = acts; } return; } v = avis(st, v, acts); if (v > bv) { bv = v; best = acts; } }
    function simple(acts) { var c = suite(st, acts); if (c) { c = finir(c); voir(note(c, pid), acts); } }
    // 1. gestes immédiats ; planter sa bannière ne coûte rien et se fait toujours
    if (!m.rate[sig({ type: 'conquer' })] && essai(st, { type: 'conquer' })) return { type: 'conquer' };
    var army = FOF.army(st, pid), lt = p.lpos && p.lpos[0] === 't' ? st.map.terr[+p.lpos.slice(1)] : null;
    army.forEach(function (u) {
      if (FOF.isElite(u.key)) { if (!p.flags.pacified && u.pos[0] === 't') simple([{ type: 'pacify', uid: u.uid, tid: +u.pos.slice(1) }]); return; }
      if (FOF.effectAvailable(st, u)) simple([{ type: 'effect', uid: u.uid }]);
      if (u.movesLeft > 0) { var r = FOF.reach(st, u.pos, u, p, u.movesLeft); FOF.portHops(st, p, u.pos, u.movesLeft).forEach(function (h) { r[h] = 1; });
        Object.keys(r).forEach(function (to) { if (to[0] !== 't') return; var v = Object.assign({}, u, { pos: to }); if (FOF.effectAvailable(st, v)) simple([{ type: 'move', piece: u.uid, to: to }, { type: 'effect', uid: u.uid }]); }); }
    });
    // 2. assauts : toutes les cibles à portée, avec différentes forces
    var el = army.filter(function (u) { return FOF.isElite(u.key) && !u.fought && !u.pacif; });
    var chefOk = p.lpos && !p.lFought && !p.lConq;
    st.map.terr.forEach(function (t) {
      var l = 't' + t.id, cib = [];
      if (t.ctrl !== null && t.ctrl !== pid) cib.push({ target: t.ctrl, kind: 'terr' });
      st.players.forEach(function (q) { if (q.id !== pid && q.alive && q.id !== t.ctrl && (q.lpos === l || FOF.unitsAt(st, l, q.id).length)) cib.push({ target: q.id, kind: 'units' }); });
      if (!cib.length) return;
      var grp = el.filter(function (u) { return u.pos === l || u.movesLeft > 0 && D[noeud(st, u.pos)][t.id] <= u.movesLeft; }).sort(function (a, b) { return pui(b.key, t.biome) - pui(a.key, t.biome); });
      var chef = chefOk && (p.lpos === l || p.lMovesLeft > 0 && D[noeud(st, p.lpos)][t.id] <= p.lMovesLeft), pre = army.filter(function (u) { return u.key === 'pretresse' && u.pos !== l && u.movesLeft > 0 && D[noeud(st, u.pos)][t.id] <= u.movesLeft; });
      if (!grp.length && !chef) return;
      for (var n = 0; n <= grp.length; n++) for (var ch = 0; ch <= (chef ? 1 : 0); ch++) {
        if (!n && !ch) continue;
        var acts = grp.slice(0, n).filter(function (u) { return u.pos !== l; }).map(function (u) { return { type: 'move', piece: u.uid, to: l }; });
        if (ch && p.lpos !== l) acts.push({ type: 'move', piece: 'L', to: l });
        if (!ch && p.lpos === l && chefOk) continue;
        pre.forEach(function (u) { acts.push({ type: 'move', piece: u.uid, to: l }); });
        var c = suite(st, acts); if (!c) continue;
        cib.forEach(function (x) { var a = { type: 'attack', loc: l, target: x.target, kind: x.kind }, pv = FOF.previewAttack(c, a); if (!pv.auto && chance(pv.A - pv.D) < 0.2) return; var r = noterAttaque(c, a, pid); if (r) voir(r.v, acts.concat([a])); });
      }
    });
    if (best) { m.file = best.slice(1); return best[0]; }
    // 3. placements, pièce par pièce, tant que la position s'améliore
    if (m.passe++ > 14) return null;
    function placer(piece, from, obj, reste) {
      if (reste <= 0) return; var r = FOF.reach(st, from, obj, p, reste); FOF.portHops(st, p, from, reste).forEach(function (h) { r[h] = 1; });
      Object.keys(r).forEach(function (to) { simple([{ type: 'move', piece: piece, to: to }]); });
    }
    if (chefOk) placer('L', p.lpos, 'L', p.lMovesLeft);
    army.forEach(function (u) { if (!u.fought && !u.pacif) placer(u.uid, u.pos, u, u.movesLeft); });
    return best ? best[0] : null;
  }
  function construire(st, p) {
    if (econome(st, p, 'b')) return null;
    var l = [], base = note(st, p.id), m = mem(st), neuf = m.neuf = m.neuf || {};   // neuf : bâti ce tour-ci, on ne le rase pas aussitôt
    function faire(x) { if (!x) return null; neuf[x.a.tid + x.a.btype] = 1; return x.a; }
    FOF.terrOf(st, p.id).forEach(function (t) {
      FOF.BUILDING_ORDER.forEach(function (k) {
        if (!FOF.canBuild(st, t.id, k)) l.push({ type: 'build', tid: t.id, btype: k });
        else if (t.blds.length >= FOF.slotsOf(st, p, t.id) && p.gold >= FOF.bldCost(st, p, k)) t.blds.forEach(function (b, i) { if (b.o === p.id && b.t !== k && b.t !== 'T' && b.t !== 'A' && !neuf[t.id + b.t] && (b.t !== 'Ci' || k === 'T')) l.push({ type: 'replace', tid: t.id, idx: i, btype: k }); });
      });
    });
    var x = meilleur(st, p.id, l, base); if (x) return faire(x);
    // l'or ne dort pas : au-dessus d'un certain trésor, on bâtit la meilleure cité ou le meilleur temple possible
    if (p.gold < R.depense) return null;
    var c = R.gout ? FOF.botCaractere(st, p.id) : 'rel', ok = c === 'rel' || p.gold >= 1.5 * R.depense ? { T: 1, Ci: 1 } : c === 'mil' ? { Ci: 1, C: 1, F: 1 } : { Ci: 1, A: 1 };
    x = meilleur(st, p.id, l.filter(function (a) { return a.type === 'build' && ok[a.btype] || a.type === 'replace' && a.btype === 'T' && ok.T && st.map.terr[a.tid].blds[a.idx].t !== 'Ci'; }), base - R.tolere);
    return faire(x);
  }

  FOF.botAct = function (st) {
    if (st.winner) return null;
    if (facile(st)) return FOF.BotFacile.joue(st);
    if (st.pending.length) { var d = decider(st); return d && d.a; }
    var p = FOF.cur(st), a = null;
    if (st.phase === 'collect') { var e = p.leader === 'edouard' && meilleur(st, p.id, [{ type: 'edouard' }], note(st, p.id)); a = e && e.a; }
    else if (st.phase === 'recruit') a = recruter(st, p);
    else if (st.phase === 'military') a = militaire(st, p);
    else if (st.phase === 'build') a = construire(st, p);
    return a || { type: 'nextPhase' };
  };
  FOF.botPlan = function (st, p) { var t = FOF.botTemps(st, p.id); return Object.keys(t).map(function (k) { return k + ' ' + t[k].toFixed(1); }).join(' '); };
})(window.FOF = window.FOF || {});
