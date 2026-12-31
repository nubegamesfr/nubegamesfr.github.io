/* Paths to the Crown - génération de carte (hexagones) */
(function (FOF) {
  'use strict';

  // RNG déterministe (mulberry32) : l'état du RNG vit dans la partie pour le futur multijoueur
  /* Règle du créateur (25/09/2026) : une mer ne doit pas permettre de débarquer sur plus de
     4 territoires à la fois. Une mer qui n'en borde aucun est permise : c'est de la pleine mer. */
  FOF.MAX_DEBARQUEMENTS = 4;

  FOF.rng = function (state) {
    state.seed = (state.seed + 0x6D2B79F5) | 0;
    var t = state.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  function ri(s, n) { return Math.floor(FOF.rng(s) * n); }
  function shuffle(s, a) { for (var i = a.length - 1; i > 0; i--) { var j = ri(s, i + 1); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  FOF.shuffle = shuffle; FOF.ri = ri;
  FOF.hexDistance = function (a, b, W) { return hexDist(a, b, W); };

  // Grille « odd-r » (hexagones pointe en haut)
  FOF.hexVoisins = function (h, W, H) { return nbrs(h % W, Math.floor(h / W), W, H); };
  function nbrs(c, r, W, H) {
    var odd = r & 1;
    var d = odd ? [[1,0],[-1,0],[0,-1],[1,-1],[0,1],[1,1]] : [[1,0],[-1,0],[-1,-1],[0,-1],[-1,1],[0,1]];
    var out = [];
    for (var i = 0; i < 6; i++) {
      var nc = c + d[i][0], nr = r + d[i][1];
      if (nc >= 0 && nr >= 0 && nc < W && nr < H) out.push(nr * W + nc);
    }
    return out;
  }
  FOF.hexCenter = function (idx, W, R) {
    var c = idx % W, r = Math.floor(idx / W);
    var w = Math.sqrt(3) * R;
    return { x: w * (c + 0.5 * (r & 1)) + w / 2 + 4, y: R * 1.5 * r + R + 4 };
  };

  function hexDist(a, b, W) {
    function cube(i) { var c = i % W, r = Math.floor(i / W); var x = c - (r - (r & 1)) / 2; return [x, r, -x - r]; }
    var A = cube(a), B = cube(b);
    return Math.max(Math.abs(A[0]-B[0]), Math.abs(A[1]-B[1]), Math.abs(A[2]-B[2]));
  }

  /* v1.9.17 - règle du créateur (30/09/2026) : un continent ne peut pas contenir autant de cases, ou
     plus, qu'il n'en faut pour la victoire militaire (8 + joueurs). Taille maximale : 7 + joueurs. Il
     faut donc au moins ⌈7n / (7 + n)⌉ continents : 3 à 3, 4 et 5 joueurs, 4 à 6 joueurs. */
  /* v1.9.25 (créateur, 24/10/2026) : un continent compte MOINS de territoires qu'il ne faut de temples
     pour la victoire religieuse (5 + joueurs), donc au plus 4 + joueurs ; et il y a au moins
     joueurs + 1 continents, jusqu'à joueurs + 3. */
  FOF.maxContinent = function (n) { return 4 + n; };
  FOF.minContinents = function (n) { return n + 1; };
  // v1.9.26 (créateur, 25/10/2026) : joueurs + 2 continents au plus (et non plus + 3)
  FOF.maxContinents = function (n) { return n + 2; };
  /* v1.9.26 - taille minimale d'un continent : la moyenne moins un, jamais sous 4. Les continents de
     3 territoires de la 1.9.25 faisaient des îlots où chaque frontière tirait un trait dans la mer. */
  FOF.minContinent = function (n, k) { return Math.max(4, Math.floor(7 * n / k) - 1); };
  // v1.5 : continents libres (nombre et tailles au hasard), total = 7 × joueurs
  function continentSizes(s, n, k) {
    var total = 7 * n, MIN_CONT = FOF.minContinent(n, k);
    for (var tries = 0; tries < 400; tries++) {
      // Nombre de continents. Jamais un seul (une masse unique retire tout l'intérêt de la mer),
      // jamais plus que ce que la place permet : chaque continent supplémentaire exige une ceinture
      // d'eau, et les terres disponibles valent 7 × joueurs. Mesuré : à 3 joueurs (21 cases) trois
      // masses séparées ne rentrent dans aucune grille tenant le plafond de 55 % de mer.
      //   3 j : 2      4 j : 2-3      5 j : 2-4      6 j : 2-4
      // La grille est ensuite choisie en fonction de k (voir GRID dans tryGenerate) : une masse de
      // plus demande une carte un peu plus large, sinon la génération échoue ou la mer déborde.
      var vmax = Math.min(FOF.maxContinent(n), Math.max(8, Math.ceil(total / k) + 5));
      var sizes = [], left = total;
      for (var i = 0; i < k; i++) {
        var rest = k - i - 1, lo = Math.max(MIN_CONT, left - rest * vmax), hi = Math.min(vmax, left - rest * MIN_CONT);
        if (lo > hi) break;
        var v = i === k - 1 ? left : lo + ri(s, hi - lo + 1);
        sizes.push(v); left -= v;
      }
      if (sizes.length === k && left === 0 && sizes.every(function (v) { return v >= MIN_CONT && v <= vmax; })) return { sizes: sizes, extra: 0 };
    }
    return null;   // v1.9.17 : plus de repli à deux moitiés, qui pouvait dépasser la taille maximale d'un continent
  }

  // Nombre de continents. Jamais un seul (une masse unique retire tout l'intérêt de la mer),
  // jamais plus que ce que la place permet : chaque continent supplémentaire exige une ceinture
  // d'eau, et les terres disponibles valent 7 × joueurs. Mesuré : à 3 joueurs (21 cases) trois
  // masses séparées ne tiennent dans aucune grille respectant le plafond de 55 % de mer.
  //   3 j : 2      4 j : 2-3      5 j : 2-4      6 j : 2-4
  // v1.9.17 - la taille maximale d'un continent (7 + joueurs) impose désormais un minimum :
  //   3 j : 3      4 j : 3      5 j : 3-4      6 j : 4
  // part de mer tolérée dans la boîte des centres de territoires (filtre rapide avant la découpe des
  // mers). v1.9.17 : 0,32 à 3 joueurs (trois continents obligatoires ; 0,215 avant). Mesuré : boîte à 30 % → 58 % de mer à l'écran, 34 % → 61 %.
  // v1.9.25 - plus de continents, donc plus de mer entre eux : plafond relevé à 0,62 (mesures ci-dessous)
  function seuilMer(n) { return 0.62; }

  /* Une passe : tous les essais d'un tirage de continents. Renvoie une carte CONFORME à la règle
     des 4 débarquements, ou null si aucun essai n'y est arrivé. */
  function unePasse(s, n) {
    // Le tirage se fait UNE fois par passe, avant les essais. Il était auparavant refait à chaque essai :
    // deux continents réussissent presque toujours du premier coup alors que quatre demandent
    // plusieurs tentatives, si bien que le hasard retombait sur deux dans 87 % des parties
    // (mesuré : 26 cartes à deux continents sur 30 à cinq joueurs). On tient donc le nombre voulu,
    // et on ne descend d'un cran que s'il est réellement impossible à placer.
    var kmin = FOF.minContinents(n), kmax = FOF.maxContinents(n);
    var kVoulu = FOF.FORCE_K || (kmin + ri(s, kmax - kmin + 1));
    for (var want = kVoulu; want >= kmin; want--) {
      for (var attempt = 0; attempt < 300; attempt++) {
        var m = tryGenerate(s, n, want);
        if (m && m.pireDeb <= FOF.MAX_DEBARQUEMENTS) { FOF.dernierePireDeb = m.pireDeb; return m; }
      }
    }
    // Filet de sécurité : une carte sur trois cents environ échouait à trois joueurs et la partie
    // ne démarrait pas (« Carte impossible à générer »). Plutôt que d'abandonner, on desserre le
    // filtre de mer par paliers : mieux vaut une carte un peu plus maritime que pas de partie.
    var seuilInitial = FOF.SEA_EST;
    try {
      for (var relache = 0; relache < 4; relache++) {
        FOF.SEA_EST = Math.min(seuilMer(n) + 0.04 * (relache + 1), n <= 3 ? seuilMer(n) : 1);   // v1.9.17 : à 3 j, pas de desserrage (plafond de 60 % à l'écran)
        for (var w2 = kVoulu; w2 >= kmin; w2--) {
          for (var a2 = 0; a2 < 200; a2++) {
            var m2 = tryGenerate(s, n, w2);
            if (m2 && m2.pireDeb <= FOF.MAX_DEBARQUEMENTS) { FOF.dernierePireDeb = m2.pireDeb; return m2; }
          }
        }
      }
    } finally { FOF.SEA_EST = seuilInitial; }
    return null;
  }

  /* v1.9.10 - règle STRICTE (décision du 27/09/2026) : aucune carte servie ne doit avoir une mer
     ouvrant sur plus de 4 territoires. Jusqu'en 1.9.9, la meilleure carte rencontrée était servie
     en dernier recours (une mer à 5, à 4 joueurs surtout). Désormais on refait des passes
     complètes, chacune avec un nouveau tirage de continents, jusqu'à obtenir une carte conforme.
     Le plafond de passes n'est qu'un garde-fou théorique.
     v1.9.11 - la « mer classique » est supprimée (décision du créateur, 27/09/2026) : elle ne
     produisait aucune carte conforme à 4 joueurs. Il ne reste qu'un type de mer, l'ancienne « mer
     élargie » (eau jusqu'à 3 cases des terres, 3 × joueurs + 6 zones visées). */
  FOF.MAX_PASSES_CARTE = 200;
  FOF.generateMap = function (s, n) {
    for (var passe = 0; passe < FOF.MAX_PASSES_CARTE; passe++) {
      var m = unePasse(s, n);
      if (m) return m;
    }
    throw new Error('Carte impossible à générer');
  };
  // Même chose sans bloquer la page : une passe par tâche, pour que l'écran « Génération de la
  // carte en cours » reste affiché et animé. fin(carte) ou echec(erreur).
  FOF.generateMapAsync = function (s, n, fin, echec) {
    var passe = 0;
    function suite() {
      var m = null;
      try { m = unePasse(s, n); } catch (e) { if (echec) echec(e); return; }
      if (m) { fin(m); return; }
      if (++passe >= FOF.MAX_PASSES_CARTE) { if (echec) echec(new Error('Carte impossible à générer')); return; }
      setTimeout(suite, 0);
    }
    // premier passage différé : laisse au navigateur le temps d'afficher l'écran d'attente
    setTimeout(suite, 30);
  };

  function tryGenerate(s, n, k) {
    var wide = true;   // v1.9.11 : un seul type de mer (l'ancienne « mer élargie »)
    var cs = continentSizes(s, n, k); if (!cs) return null;
    var targets = cs.sizes.slice(); if (cs.extra) targets.push(cs.extra);
    // v1.9.2 : grille choisie pour que la carte rendue tienne dans un rapport ~2:1, qui remplit
    // mieux un écran large et se lit plus clairement. Géométrie hexagonale : un pas en x vaut
    // √3·R, un pas en y vaut 1,5·R, donc le rapport rendu est 1,155 × W/H - on vise W/H ≈ 1,73.
    // La grille est dimensionnée pour que les terres occupent au moins ~45 % de la carte rendue :
    // au-delà, la mer mange l'écran (mesuré à 60-74 % avant cette correction).
    var aire = Math.round(7 * n / (FOF.LAND_TARGET || (n <= 3 ? 0.40 : 0.46)));
    // Grilles retenues après mesure, par joueurs ET par nombre de continents. Chaque couple donne
    // un rendu proche de 2:1 et une mer ≤ 55 % de la surface affichée (plafond fixé par le
    // créateur). Un continent de plus consomme de l'eau : il lui faut une grille plus large.
    //   3 j  k2 10×6 → 54 %        5 j  k2 11×7 → 48 %   k3 11×7 → 49 %   k4 12×7 → 55 %
    //   4 j  k2 10×6 → 47 %        6 j  k2 12×8 → 53 %   k3 12×8 → 54 %   k4 12×8 → 55 %
    //        k3 11×6 → 55 %
    // v1.9.17 - règle des continents : 3 j et 4 j passent à 3 continents, 6 j à 4. Plafond de mer
    // relevé à 60 % par le créateur (01/10/2026) : trois masses séparées ne tiennent pas sous 55 %
    // à 3 joueurs. Mer mesurée à l'écran : 3 j k3 10×6 → 60 %, 4 j k3 12×6 → 56 %,
    // 6 j k4 14×8 → 59 % (choisie pour la vitesse : 12×8 donnait 55 % mais 4,5 s de génération).
    // v1.9.25 - joueurs + 1 à joueurs + 3 continents : grilles remesurées (mer dans la boîte des
    // terres : 34 à 58 % selon le cas, génération en 15 à 40 ms par carte).
    var GRID = {
      3: { 4: [10, 6], 5: [10, 7], 6: [10, 7] },
      4: { 5: [12, 7], 6: [12, 7], 7: [12, 8] },
      5: { 6: [13, 8], 7: [14, 8], 8: [15, 8] },
      6: { 7: [14, 9], 8: [14, 9], 9: [15, 9] }
    };
    var TABLE = { 3: [9, 6], 4: [10, 6], 5: [11, 7], 6: [12, 8] };
    var ASP = FOF.MAP_ASPECT || 1.56;   // rapport rendu ≈ 1,155 × W/H
    var H = Math.max(5, Math.round(Math.sqrt(aire / ASP)));
    var W = Math.round(ASP * H);
    var tb = (FOF.MAP_WH && FOF.MAP_WH[n]) || (GRID[n] && GRID[n][cs.sizes.length]) || TABLE[n];
    if (tb) { W = tb[0]; H = tb[1]; }
    var N = W * H, owner = new Array(N).fill(-1);
    function ok(i, c) { // case libre, pas au bord, pas collée à un autre continent
      var col = i % W, row = Math.floor(i / W);
      if (col === 0 || row === 0 || col === W - 1 || row === H - 1) return false;
      if (owner[i] !== -1) return false;
      var nb = nbrs(col, row, W, H);
      for (var k = 0; k < nb.length; k++) if (owner[nb[k]] !== -1 && owner[nb[k]] !== c) return false;
      return true;
    }
    // v1.9.4 : graines RAPPROCHÉES. Elles étaient auparavant placées le plus loin possible les unes
    // des autres : les continents s'étalaient sur toute la grille et la mer occupait les trois
    // quarts de l'écran. On vise maintenant une distance juste suffisante pour qu'ils ne se
    // touchent pas - des masses voisines séparées par des détroits.
    var VISE = 4;
    var seeds = [];
    for (var c = 0; c < targets.length; c++) {
      var best = -1, bestS = 1e9;
      for (var t = 0; t < 80; t++) {
        var cand = ri(s, N);
        if (!ok(cand, c)) continue;
        var d = seeds.length ? Math.min.apply(null, seeds.map(function (x) { return hexDist(x, cand, W); })) : VISE;
        if (d < 3) continue;                       // jamais collées
        var score = Math.abs(d - VISE);            // ni collées, ni à l'autre bout de la carte
        if (score < bestS) { bestS = score; best = cand; }
      }
      if (best < 0) return null;
      seeds.push(best); owner[best] = c;
    }
    // croissance aléatoire, continent par continent en tourniquet
    var members = seeds.map(function (x) { return [x]; });
    var grew = true;
    while (grew) {
      grew = false;
      for (c = 0; c < targets.length; c++) {
        if (members[c].length >= targets[c]) continue;
        var front = [];
        members[c].forEach(function (i) {
          nbrs(i % W, Math.floor(i / W), W, H).forEach(function (j) { if (ok(j, c) && front.indexOf(j) < 0) front.push(j); });
        });
        if (!front.length) return null;
        // v1.9.2 : croissance compacte - on tire trois candidats et on garde le plus proche du
        // centre du continent. Des masses ramassées laissent beaucoup moins de mer à l'écran
        // qu'une croissance purement aléatoire, qui étire les continents en filaments.
        var cx = 0, cy = 0;
        members[c].forEach(function (i2) { cx += i2 % W; cy += Math.floor(i2 / W); });
        cx /= members[c].length; cy /= members[c].length;
        var pick = null, pd = 1e9;
        for (var tg = 0; tg < 3; tg++) {
          var cand2 = front[ri(s, front.length)];
          var dx2 = (cand2 % W) - cx, dy2 = Math.floor(cand2 / W) - cy;
          var dd2 = dx2 * dx2 + dy2 * dy2 * 1.6;
          if (dd2 < pd) { pd = dd2; pick = cand2; }
        }
        owner[pick] = c; members[c].push(pick); grew = true;
      }
    }
    // territoires
    var terr = [], hexToT = {};
    for (c = 0; c < targets.length; c++) {
      var biomes = [];
      for (var b = 0; b < members[c].length; b++) biomes.push(FOF.BIOMES[b % 4]);
      shuffle(s, biomes);
      members[c].forEach(function (h, k) {
        var id = terr.length;
        hexToT[h] = id;
        terr.push({ id: id, hex: h, cont: c, biome: biomes[k], ctrl: null, blds: [], adj: [], seas: [], name: '' });
      });
    }
    // zones de mer : cases d'eau à distance ≤ 2 d'une terre, découpées en zones
    var water = [];
    for (var i = 0; i < N; i++) {
      if (owner[i] !== -1) continue;
      var near = false;
      for (var q = 0; q < terr.length && !near; q++) if (hexDist(i, terr[q].hex, W) <= (FOF.SEA_BAND || (wide ? 3 : 2))) near = true;
      if (near) water.push(i);
    }
    var waterSet = {}; water.forEach(function (w) { waterSet[w] = true; });
    // adjacences terrestres (indépendantes de la mer)
    terr.forEach(function (t) {
      nbrs(t.hex % W, Math.floor(t.hex / W), W, H).forEach(function (j) {
        if (hexToT[j] !== undefined && t.adj.indexOf(hexToT[j]) < 0) t.adj.push(hexToT[j]);
      });
    });
    // chaque continent doit toucher la mer
    for (c = 0; c < targets.length; c++) {
      var touche = terr.some(function (t) {
        return t.cont === c && nbrs(t.hex % W, Math.floor(t.hex / W), W, H).some(function (j) { return waterSet[j]; });
      });
      if (!touche) return null;
    }
    // Garde-fou : la mer ne doit jamais recouvrir plus de 55 % de la carte rendue. La zone rendue
    // est la boîte englobante des centres de territoires (voir Board.prepare) ; on compte, dans
    // cette boîte, la part de cases qui ne sont pas des terres.
    // Ce test passe AVANT la découpe des mers : il rejette l'essentiel des essais ratés pour
    // presque rien, alors que la découpe coûte cher.
    var R0 = 10, bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
    terr.forEach(function (t) { var c = FOF.hexCenter(t.hex, W, R0); bx0 = Math.min(bx0, c.x); bx1 = Math.max(bx1, c.x); by0 = Math.min(by0, c.y); by1 = Math.max(by1, c.y); });
    var dansBoite = 0;
    for (var ci = 0; ci < N; ci++) {
      var cc = FOF.hexCenter(ci, W, R0);
      if (cc.x >= bx0 && cc.x <= bx1 && cc.y >= by0 && cc.y <= by1) dansBoite++;
    }
    var SEUIL = FOF.SEA_EST || seuilMer(n);
    if (dansBoite && 1 - terr.length / dansBoite > SEUIL) return null;   // marge : la boîte rendue déborde d'un rayon d'hexagone
    var decoupe = decouperMers(terr, hexToT, water, waterSet, W, H, (wide ? 3 * n + 6 : 2 * n + 4));
    if (!decoupe) return null;
    var seas = decoupe.seas, nz = seas.length;
    terr.forEach(function (t) { t.seas = decoupe.seasOfT[t.id] || []; });
    if (terr.every(function (t) { return !t.seas.length; })) return null;
    // v1.9.25 - plus de zone de pleine mer : chaque mer borde au moins un territoire (créateur, 24/10/2026)
    if (seas.some(function (z) { return !z.adjT.length; })) return null;
    /* v1.9.26 - lisibilité (créateur, 25/10/2026 : « une map comme ça ne devrait jamais passer les
       tests ») : une carte est refusée si elle a plus d'une mer pour deux territoires côtiers, plus
       ou plus de deux territoires qui donnent sur trois mers. */
    var cotiers = terr.filter(function (t) { return t.seas.length; }).length;
    if (nz > Math.ceil(cotiers / 2)) return null;
    // v1.9.28 - chaque mer touche au moins deux territoires (créateur, 25/10/2026)
    if (seas.some(function (z) { return z.adjT.length < 2; })) return null;
    if (terr.filter(function (t) { return t.seas.length > 2; }).length > 2) return null;
    // v1.9.9 - une mer sans rivage est désormais permise (pleine mer). En revanche, aucune ne doit
    // ouvrir sur plus de MAX_DEBARQUEMENTS territoires. On note le pire chiffre ici ; unePasse()
    // écarte la carte s'il dépasse la règle (v1.9.10 : règle stricte).
    var pireDeb = 0;
    seas.forEach(function (z) { if (z.adjT.length > pireDeb) pireDeb = z.adjT.length; });
    var seen = { 0: true }, st = [0];
    while (st.length) { var a = st.pop(); seas[a].adjS.forEach(function (b2) { if (!seen[b2]) { seen[b2] = true; st.push(b2); } }); }
    if (Object.keys(seen).length !== nz) return null;
    names(s, terr);
    return { W: W, H: H, terr: terr, seas: seas, water: water, seaRays: decoupe.rayons, seaTri: decoupe.triSea, nCont: targets.length, pireDeb: pireDeb };
  }

  /* ============================================================================
     v1.9.7 - DÉCOUPE DES MERS PAR RAYONS

     Règle : partout où une frontière entre deux territoires atteint la côte, un trait
     part de ce point et file vers le large en prolongeant exactement cette frontière.
     Le trait coupe la première case d'eau en deux, si bien que les deux territoires
     n'accèdent plus à la même mer à cet endroit : chacun a la sienne.

     Conséquence assumée : une case d'eau n'appartient plus forcément à une seule mer.
     Ce n'est pas un problème pour le moteur - une flotte est posée sur une ZONE de mer
     (« s3 »), jamais sur une case. Les cases ne servent qu'à fabriquer et à dessiner.

     Trop de traits feraient trop de mers : on en retire ensuite, entiers, jusqu'au
     nombre voulu. Retirer un trait entier (et jamais un morceau) garantit qu'aucune
     ligne ne se retrouve à flotter au large, détachée de la côte.
     ============================================================================ */
  var RH = 30;                                   // rayon d'une case, en unités logiques
  function coinsDe(h, W) {
    var c = FOF.hexCenter(h, W, RH), o = [];
    for (var k = 0; k < 6; k++) o.push({ x: c.x + RH * Math.sin(k * Math.PI / 3), y: c.y - RH * Math.cos(k * Math.PI / 3) });
    return o;
  }
  function memePt(a, b) { return Math.abs(a.x - b.x) < 0.6 && Math.abs(a.y - b.y) < 0.6; }
  // Débord du trait, en unités logiques, aux deux extrémités (voir peindreMur).
  FOF.RAY_MARGE = 12;
  // Peint un trait dans une trame de cellules. Utilisé à l'identique par map.js (découpe) et par
  // board.js (rendu et clic) : les deux doivent trouver exactement les mêmes faces.
  FOF.peindreMur = function (ray, valeur, mur, ok, cellDe, taille) {
    var p = ray.pts, M = FOF.RAY_MARGE;
    for (var s = 0; s < p.length - 1; s++) {
      var a = p[s], b = p[s + 1];
      var dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / L, uy = dy / L;
      var t0 = s === 0 ? -M : 0, t1 = s === p.length - 2 ? L + M : L;
      var pas = Math.max(2, Math.ceil((t1 - t0) / (taille / 3)));
      for (var k = 0; k <= pas; k++) {
        var t = t0 + (t1 - t0) * k / pas;
        var ci = cellDe(a.x + ux * t, a.y + uy * t);
        if (ci >= 0 && (!ok || ok[ci])) mur[ci] = valeur;
      }
    }
  };
  function peindreMur(ray, valeur, mur, ok, cellDe, taille) { FOF.peindreMur(ray, valeur, mur, ok, cellDe, taille); }
  // inverse de hexCenter : quelle case contient ce point ?
  FOF.hexAt = function (x, y, W, H) {
    var px = x - 4 - Math.sqrt(3) * RH / 2, py = y - RH - 4;
    var q = (Math.sqrt(3) / 3 * px - py / 3) / RH, r = (2 / 3 * py) / RH;
    var cx = q, cz = r, cy = -cx - cz, rx = Math.round(cx), ry = Math.round(cy), rz = Math.round(cz);
    var dx = Math.abs(rx - cx), dy = Math.abs(ry - cy), dz = Math.abs(rz - cz);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry;
    var col = rx + (rz - (rz & 1)) / 2, row = rz;
    if (col < 0 || row < 0 || col >= W || row >= H) return -1;
    return row * W + col;
  };

  FOF._decouperMers = function (terr, hexToT, water, waterSet, W, H, nVoulu) { return decouperMers(terr, hexToT, water, waterSet, W, H, nVoulu); };
  /* ============================================================================
     v1.9.26 - MERS CÔTIÈRES (remplace la découpe par rayons, retours du créateur du 25/10/2026 :
     « des frontières maritimes qui n'ont aucun sens », « un milliard d'îles »).

     1. Chaque morceau de mer (un sixième de case d'eau) va au territoire dont le rivage est le plus
        proche : ce sont ses eaux. Entre deux territoires voisins, la limite de leurs eaux part du
        point où leur frontière terrestre atteint la mer et file vers le large ; dans un détroit,
        c'est la ligne du milieu.
     2. Les eaux voisines sont ensuite réunies, deux à deux, tant que la mer obtenue ne permet pas
        de débarquer sur plus de MAX_DEBARQUEMENTS territoires. On réunit d'abord les plus petites,
        et à égalité celles qui partagent la plus longue limite : on obtient le moins de mers
        possible, aux formes ramassées.
     Pas de pleine mer : tout morceau d'eau appartient aux eaux d'un territoire. Les traits que le
     rendu dessine sont exactement les limites entre ces mers.
     ============================================================================ */
  function mersCotieres(terr, water, waterSet, W, H) {
    if (!water.length) return null;
    var triDe = {}, NT = water.length * 6;
    water.forEach(function (h, i) { triDe[h] = i * 6; });
    function areteVers(h, hv) {
      var cs = coinsDe(h, W), cv = coinsDe(hv, W);
      for (var k = 0; k < 6; k++) {
        var a = cs[k], b = cs[(k + 1) % 6];
        if (cv.some(function (q) { return memePt(a, q); }) && cv.some(function (q) { return memePt(b, q); })) return k;
      }
      return -1;
    }
    // triangles voisins : dans la même case, et de part et d'autre d'une arête entre deux cases d'eau
    var paires = [];
    water.forEach(function (h) {
      var base = triDe[h];
      for (var k = 0; k < 6; k++) {
        paires.push([base + (k + 5) % 6, base + k]);
        nbrs(h % W, Math.floor(h / W), W, H).forEach(function (hv) {
          if (!waterSet[hv] || hv <= h || areteVers(h, hv) !== k) return;
          var kv = areteVers(hv, h);
          if (kv >= 0) paires.push([base + k, triDe[hv] + kv]);
        });
      }
    });
    var voisins = []; for (var v = 0; v < NT; v++) voisins.push([]);
    paires.forEach(function (p) { voisins[p[0]].push(p[1]); voisins[p[1]].push(p[0]); });
    // le territoire sur lequel chaque triangle de rivage permet de débarquer
    var terrDeTri = new Int32Array(NT).fill(-1), cotiers = [];
    terr.forEach(function (t) {
      var cote = false;
      nbrs(t.hex % W, Math.floor(t.hex / W), W, H).forEach(function (j) {
        if (!waterSet[j]) return;
        var kv = areteVers(j, t.hex);
        if (kv >= 0) { terrDeTri[triDe[j] + kv] = t.id; cote = true; }
      });
      if (cote) cotiers.push(t);
    });
    if (!cotiers.length) return null;
    function centreTri(i) {
      var h = water[(i / 6) | 0], k = i % 6, c = FOF.hexCenter(h, W, RH), cs = coinsDe(h, W);
      return { x: (c.x + cs[k].x + cs[(k + 1) % 6].x) / 3, y: (c.y + cs[k].y + cs[(k + 1) % 6].y) / 3 };
    }
    // 1. les eaux de chaque territoire côtier : chaque morceau va au rivage le plus proche
    var rivage = [];
    for (var i = 0; i < NT; i++) if (terrDeTri[i] >= 0) rivage.push({ c: centreTri(i), t: terrDeTri[i] });
    var lab = new Int32Array(NT);
    for (i = 0; i < NT; i++) {
      if (terrDeTri[i] >= 0) { lab[i] = terrDeTri[i]; continue; }
      var c = centreTri(i), best = -1, bd = 1e18;
      for (var q = 0; q < rivage.length; q++) {
        var dx = rivage[q].c.x - c.x, dy = rivage[q].c.y - c.y, d = dx * dx + dy * dy;
        if (d < bd - 1e-6) { bd = d; best = rivage[q].t; }
      }
      lab[i] = best;
    }
    // les eaux d'un territoire restent d'un seul tenant : un morceau détaché (coin de baie, eau de
    // l'autre côté d'une pointe) rejoint les eaux voisines qui le bordent le plus
    for (var tour = 0; tour < 8; tour++) {
      var comp = new Int32Array(NT).fill(-1), nc = 0, file = new Int32Array(NT), garde = {}, change = false, membres = [];
      for (i = 0; i < NT; i++) {
        if (comp[i] >= 0) continue;
        var hd = 0, tl = 0, liste = []; file[tl++] = i; comp[i] = nc;
        while (hd < tl) { var u = file[hd++]; liste.push(u); voisins[u].forEach(function (j) { if (comp[j] < 0 && lab[j] === lab[u]) { comp[j] = nc; file[tl++] = j; } }); }
        membres.push(liste);
        if (garde[lab[i]] === undefined || membres[garde[lab[i]]].length < liste.length) garde[lab[i]] = nc;
        nc++;
      }
      for (var k2 = 0; k2 < nc; k2++) {
        if (garde[lab[membres[k2][0]]] === k2) continue;
        var cpt = {}, mx = 0, cible = -1;
        membres[k2].forEach(function (u) { voisins[u].forEach(function (j) { if (comp[j] !== k2) { cpt[lab[j]] = (cpt[lab[j]] || 0) + 1; if (cpt[lab[j]] > mx) { mx = cpt[lab[j]]; cible = lab[j]; } } }); });
        if (cible >= 0) { membres[k2].forEach(function (u) { lab[u] = cible; }); change = true; }
      }
      if (!change) break;
    }
    // 2. réunion des eaux voisines, sans dépasser MAX_DEBARQUEMENTS
    var zone = {}, terres = {}, cles = [];
    for (i = 0; i < NT; i++) { var z = lab[i]; if (!zone[z]) { zone[z] = true; terres[z] = {}; cles.push(z); } if (terrDeTri[i] >= 0) terres[z][terrDeTri[i]] = 1; }
    var pere = {}; cles.forEach(function (z) { pere[z] = z; });
    function racine(z) { while (pere[z] !== z) { pere[z] = pere[pere[z]]; z = pere[z]; } return z; }
    function nb(o) { return Object.keys(o).length; }
    for (;;) {
      var limites = {};
      paires.forEach(function (p) {
        var za = racine(lab[p[0]]), zb = racine(lab[p[1]]);
        if (za === zb) return;
        var cle = za < zb ? za + ':' + zb : zb + ':' + za;
        limites[cle] = (limites[cle] || 0) + 1;
      });
      var choix = null, sc = null;
      Object.keys(limites).forEach(function (cle) {
        var ab = cle.split(':').map(Number), u = {}, kk;
        for (kk in terres[ab[0]]) u[kk] = 1;
        for (kk in terres[ab[1]]) u[kk] = 1;
        var n = nb(u);
        if (n > FOF.MAX_DEBARQUEMENTS) return;
        var s2 = [Math.max(nb(terres[ab[0]]), nb(terres[ab[1]])), n, -limites[cle]];
        if (!sc || s2[0] < sc[0] || (s2[0] === sc[0] && (s2[1] < sc[1] || (s2[1] === sc[1] && s2[2] < sc[2])))) { sc = s2; choix = { a: ab[0], b: ab[1], u: u }; }
      });
      if (!choix) break;
      pere[choix.b] = choix.a; terres[choix.a] = choix.u;
    }
    var num = {}, nz = 0;
    for (i = 0; i < NT; i++) { var r = racine(lab[i]); if (num[r] === undefined) num[r] = nz++; lab[i] = num[r]; }
    // 3. mers, ancres, adjacences (même forme que la découpe par rayons)
    var seas = [], somme = [];
    for (z = 0; z < nz; z++) { seas.push({ id: z, hexes: [], adjT: [], adjS: [], anchor: { x: 0, y: 0 } }); somme.push({ x: 0, y: 0, n: 0 }); }
    for (i = 0; i < NT; i++) {
      var g = centreTri(i), z2 = lab[i], h = water[(i / 6) | 0];
      somme[z2].x += g.x; somme[z2].y += g.y; somme[z2].n++;
      if (seas[z2].hexes.indexOf(h) < 0) seas[z2].hexes.push(h);
    }
    for (z = 0; z < nz; z++) seas[z].anchor = { x: somme[z].x / somme[z].n, y: somme[z].y / somme[z].n };
    paires.forEach(function (p) {
      var za = lab[p[0]], zb = lab[p[1]];
      if (za === zb) return;
      if (seas[za].adjS.indexOf(zb) < 0) seas[za].adjS.push(zb);
      if (seas[zb].adjS.indexOf(za) < 0) seas[zb].adjS.push(za);
    });
    var seasOfT = {};
    terr.forEach(function (t) { seasOfT[t.id] = []; });
    for (i = 0; i < NT; i++) {
      var t3 = terrDeTri[i]; if (t3 < 0) continue;
      if (seasOfT[t3].indexOf(lab[i]) < 0) seasOfT[t3].push(lab[i]);
      if (seas[lab[i]].adjT.indexOf(t3) < 0) seas[lab[i]].adjT.push(t3);
    }
    return { seas: seas, seasOfT: seasOfT, rayons: [], triSea: Array.prototype.slice.call(lab) };
  }

  function decouperMers(terr, hexToT, water, waterSet, W, H, nVoulu) {
    if (!FOF.MERS_RAYONS) return mersCotieres(terr, water, waterSet, W, H);
    if (!water.length) return null;
    var hexAt = function (x, y) { return FOF.hexAt(x, y, W, H); };

    /* ---- 1. les traits : d'une jonction côtière à une autre ------------------------------
       Une JONCTION CÔTIÈRE est un sommet de la trame où deux territoires se rencontrent et où
       l'eau commence : le point exact où une frontière terrestre atteint la mer.

       Un trait doit relier deux jonctions. S'il s'arrêtait au milieu de la côte d'un territoire,
       il couperait en deux l'accès à la mer de ce territoire sans qu'aucune frontière ne le
       justifie. Seule exception : un trait qui sort par le bord de la carte.

       Entre les deux bouts, le trait enchaîne des BONDS. Un bond traverse une case d'eau de part
       en part, par son centre, et ressort par le sommet opposé : la case est donc bien coupée en
       deux. Depuis une jonction il n'y a qu'une seule case d'eau, donc le premier bond est forcé -
       et c'est exactement le prolongement de la frontière terrestre. Ensuite, le chemin est libre.  */
    function cle(p) { return Math.round(p.x * 4) + ':' + Math.round(p.y * 4); }
    var som = {};
    function noter(p, h, estTerre) {
      var k = cle(p), s = som[k] || (som[k] = { x: p.x, y: p.y, hs: [], terres: 0, eaux: [] });
      if (s.hs.indexOf(h) >= 0) return;
      s.hs.push(h);
      if (estTerre) s.terres++; else s.eaux.push(h);
    }
    terr.forEach(function (t) { coinsDe(t.hex, W).forEach(function (p) { noter(p, t.hex, true); }); });
    water.forEach(function (h) { coinsDe(h, W).forEach(function (p) { noter(p, h, false); }); });
    var estJonction = {}, estSortie = {}, jonctions = [];
    Object.keys(som).forEach(function (k) {
      var s = som[k];
      if (s.terres >= 2 && s.eaux.length) { estJonction[k] = true; jonctions.push(k); }
      // sommet du bord extérieur : il lui manque une case, donc la carte s'arrête là
      // une sortie de carte est un sommet en pleine eau au bord de la trame : jamais un point
      // de côte, sinon le trait finirait sur le rivage d'un territoire sans aucune frontière là.
      if (s.eaux.length && s.hs.length < 3 && s.terres === 0) estSortie[k] = true;
    });
    if (!jonctions.length) return null;

    // Deux façons d'aller d'une jonction à la suivante, en ligne droite comme en tournant :
    //   · le BOND  (2 R) traverse une case d'eau par son centre - c'est lui qui coupe la case ;
    //   · le PAS   (R)   longe l'arête entre deux cases d'eau.
    // Enchaînés dans la même direction, bond et pas font une ligne droite. Changer de direction
    // coûte cher (voir VIRAGE), pour que les traits restent droits et ne longent pas la côte.
    var VIRAGE = 25 * RH;
    function dirDe(a, b) {
      var an = Math.atan2(b.y - a.y, b.x - a.x) / (Math.PI / 3);
      return ((Math.round(an) % 6) + 6) % 6;
    }
    var coupsCache = {};
    function coups(k) {
      if (coupsCache[k]) return coupsCache[k];
      var s = som[k], out = [];
      s.eaux.forEach(function (h) {                                   // bonds
        var c = FOF.hexCenter(h, W, RH), p2 = { x: 2 * c.x - s.x, y: 2 * c.y - s.y }, k2 = cle(p2);
        if (som[k2]) out.push({ k: k2, d: dirDe(s, p2), L: 2 * RH });
      });
      s.hs.forEach(function (h) {                                     // pas le long d'une arête
        coinsDe(h, W).forEach(function (c2) {
          var dd = Math.sqrt((c2.x - s.x) * (c2.x - s.x) + (c2.y - s.y) * (c2.y - s.y));
          if (dd < RH * 0.5 || dd > RH * 1.5) return;                 // seuls les sommets voisins
          var k2 = cle(c2), s2 = som[k2];
          if (!s2) return;
          var deux = s.hs.filter(function (x) { return s2.hs.indexOf(x) >= 0; });
          if (deux.length !== 2) return;                              // arête du bord : on ne la suit pas
          if (deux.some(function (x) { return !waterSet[x]; })) return;
          if (out.some(function (o) { return o.k === k2; })) return;
          out.push({ k: k2, d: dirDe(s, c2), L: RH });
        });
      });
      coupsCache[k] = out;
      return out;
    }
    // Dijkstra sur (sommet, direction) : le plus droit, puis le plus court.
    function cherche(depart, versSortie) {
      // Un partenaire n'est retenu que s'il est PROCHE : un détroit, une baie, un bras de mer.
      // Au-delà, le trait part vers le bord de la carte. Sans cette limite, toutes les jonctions
      // se mariaient entre voisines le long des côtes et le large restait d'un seul tenant -
      // une mer immense qu'on traversait en un déplacement.
      var dist = {}, prec = {}, file = [], MAXL = 40 * RH;
      coups(depart).forEach(function (o) {
        var e = depart + '|' + o.d;
        // depuis une jonction, seul le bond dans l'eau est possible : c'est le prolongement exact
        // de la frontière terrestre. On l'impose en n'ouvrant que les bonds.
        if (o.L < 2 * RH) return;
        // même règle dès le premier bond : si l'autre bout du bond frôle une terre sans être une
        // jonction, ce trait ne peut pas exister - on préfère aucun trait à un trait qui semble
        // se raccrocher au rivage n'importe où.
        if (som[o.k].terres > 0 && !estJonction[o.k]) return;
        dist[o.k + '|' + o.d] = o.L; prec[o.k + '|' + o.d] = { k: depart, d: -1 };
        file.push({ k: o.k, d: o.d, c: o.L });
      });
      var vus = {};
      while (file.length) {
        file.sort(function (a, b) { return a.c - b.c; });
        var u = file.shift(), uk = u.k + '|' + u.d;
        if (vus[uk]) continue;
        vus[uk] = true;
        if (u.c > MAXL) break;
        if (versSortie ? estSortie[u.k] : (estJonction[u.k] && u.k !== depart)) {
          var pts = [], cur = { k: u.k, d: u.d };
          while (cur && cur.d >= 0) { pts.unshift({ x: som[cur.k].x, y: som[cur.k].y }); cur = prec[cur.k + '|' + cur.d]; }
          if (cur) pts.unshift({ x: som[cur.k].x, y: som[cur.k].y });
          return { fin: u.k, pts: pts, cout: u.c };
        }
        if (estJonction[u.k]) continue;                               // on ne traverse pas une jonction
        coups(u.k).forEach(function (o) {
          var c2 = u.c + o.L + (o.d === u.d ? 0 : VIRAGE);
          if (o.d === (u.d + 3) % 6) return;                          // demi-tour interdit
          // En chemin, un trait ne frôle jamais la côte : un sommet qui touche une terre sans être
          // une jonction donnerait l'impression que le trait s'y raccroche, alors qu'aucune
          // frontière n'arrive là. Seules les jonctions, où l'on s'arrête, font exception.
          if (som[o.k].terres > 0 && !estJonction[o.k]) return;
          var vk = o.k + '|' + o.d;
          if (dist[vk] !== undefined && dist[vk] <= c2) return;
          dist[vk] = c2; prec[vk] = { k: u.k, d: u.d };
          file.push({ k: o.k, d: o.d, c: c2 });
        });
      }
      return null;
    }

    // mariage des jonctions : les paires les plus droites et les plus courtes d'abord
    // Pour chaque jonction on compare les deux issues possibles - rejoindre une autre jonction,
    // ou sortir par le bord - et on garde la moins chère. Comme un virage coûte très cher, une
    // jonction qui n'a pas de vis-à-vis proche file tout droit vers le large : c'est ce qui
    // découpe la haute mer, au lieu de laisser une seule étendue qu'on traverse d'un coup.
    var propositions = [], versLeBord = {};
    jonctions.forEach(function (a) {
      var rj = cherche(a, false), rb = cherche(a, true);
      if (rb && (!rj || rb.cout < rj.cout)) versLeBord[a] = rb;
      if (rj) propositions.push({ a: a, b: rj.fin, pts: rj.pts, L: rj.cout });
    });
    propositions.sort(function (p, q) { return p.L - q.L; });
    var pris = {}, rayons = [];
    propositions.forEach(function (p) {
      if (pris[p.a] || pris[p.b] || versLeBord[p.a] || versLeBord[p.b]) return;
      pris[p.a] = pris[p.b] = true;
      rayons.push({ pts: p.pts });
    });
    Object.keys(versLeBord).forEach(function (a) {
      if (pris[a] || versLeBord[a].pts.length < 2) return;
      pris[a] = true; rayons.push({ pts: versLeBord[a].pts });
    });
    // les jonctions restées seules envoient leur trait vers le bord de la carte
    jonctions.forEach(function (a) {
      if (pris[a]) return;
      var r = cherche(a, true);
      if (!r || r.pts.length < 2) return;
      pris[a] = true; rayons.push({ pts: r.pts });
    });
    if (!rayons.length) return null;

    /* ---- 2. découpe exacte : chaque case d'eau est faite de six triangles ----------------
       Un bond traverse la case par son centre, d'un sommet au sommet opposé : il suit donc
       exactement deux rayons de l'hexagone et le partage en deux moitiés de trois triangles.
       Un pas longe une arête entre deux cases. Toute la découpe tient donc sur les triangles -
       pas de trame de pixels, pas d'approximation, et le tracé à l'écran tombe au même endroit. */
    var triDe = {};                                    // case d'eau -> index de base de ses 6 triangles
    water.forEach(function (h, i) { triDe[h] = i * 6; });
    var NT = water.length * 6;
    function indexCoin(h, p) {
      var cs = coinsDe(h, W);
      for (var k = 0; k < 6; k++) if (memePt(cs[k], p)) return k;
      return -1;
    }
    function areteVers(h, hv) {                        // quel côté de h touche hv ?
      var cs = coinsDe(h, W), cv = coinsDe(hv, W);
      for (var k = 0; k < 6; k++) {
        var a = cs[k], b = cs[(k + 1) % 6];
        if (cv.some(function (q) { return memePt(a, q); }) && cv.some(function (q) { return memePt(b, q); })) return k;
      }
      return -1;
    }
    // toutes les paires de triangles voisins, avec la clé du trait qui pourrait les séparer
    var paires = [];
    water.forEach(function (h) {
      var base = triDe[h], cs = coinsDe(h, W), c = FOF.hexCenter(h, W, RH);
      for (var k = 0; k < 6; k++) {
        paires.push({ a: base + (k + 5) % 6, b: base + k, c1: 'R' + h + ':' + k });
        var mx = (cs[k].x + cs[(k + 1) % 6].x) / 2, my = (cs[k].y + cs[(k + 1) % 6].y) / 2;
        var hv = hexAt(c.x + (mx - c.x) * 2.1, c.y + (my - c.y) * 2.1);
        if (hv < 0 || !waterSet[hv] || hv <= h) continue;
        var kv = areteVers(hv, h);
        if (kv < 0) continue;
        paires.push({ a: base + k, b: triDe[hv] + kv, c1: 'A' + h + ':' + k, c2: 'A' + hv + ':' + kv });
      }
    });
    // un segment qui part du centre d'une case vers un de ses sommets : c'est un demi-bond,
    // il coupe la case le long d'un seul rayon
    function estRayon(a, b) {
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, h = hexAt(mx, my);
      if (h < 0) return false;
      var c = FOF.hexCenter(h, W, RH);
      return memePt(a, c) || memePt(b, c);
    }
    function coupures(liste) {
      var cut = {};
      liste.forEach(function (ray, ri) {
        for (var s = 0; s < ray.pts.length - 1; s++) {
          var a = ray.pts[s], b = ray.pts[s + 1];
          var dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy);
          var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          if (L > 1.5 * RH) {                          // BOND : le milieu du segment est le centre de la case
            var h = hexAt(mx, my);
            if (h < 0 || !waterSet[h]) continue;
            var i1 = indexCoin(h, a), i2 = indexCoin(h, b);
            if (i1 < 0 || i2 < 0) continue;
            cut['R' + h + ':' + i1] = ri; cut['R' + h + ':' + i2] = ri;
          } else if (estRayon(a, b)) {                  // RAYON : du centre d'une case vers un sommet
            var hr = hexAt(mx, my);
            if (hr < 0 || !waterSet[hr]) continue;
            var cr = FOF.hexCenter(hr, W, RH);
            var pointe = memePt(a, cr) ? b : a;
            var ir = indexCoin(hr, pointe);
            if (ir >= 0) cut['R' + hr + ':' + ir] = ri;
          } else {                                     // PAS : le milieu est au milieu d'une arête
            var nx = -dy / L, ny = dx / L;
            var h1 = hexAt(mx + nx * RH * 0.35, my + ny * RH * 0.35);
            var h2 = hexAt(mx - nx * RH * 0.35, my - ny * RH * 0.35);
            if (h1 < 0 || h2 < 0 || !waterSet[h1] || !waterSet[h2]) continue;
            var k1 = areteVers(h1, h2); if (k1 >= 0) cut['A' + h1 + ':' + k1] = ri;
            var k2 = areteVers(h2, h1); if (k2 >= 0) cut['A' + h2 + ':' + k2] = ri;
          }
        }
      });
      return cut;
    }
    function construire(liste) {
      var cut = coupures(liste), pere = new Int32Array(NT);
      for (var i = 0; i < NT; i++) pere[i] = i;
      function trouve(x) { while (pere[x] !== x) { pere[x] = pere[pere[x]]; x = pere[x]; } return x; }
      var liens = [];
      paires.forEach(function (p) {
        var r = cut[p.c1];
        if (r === undefined && p.c2) r = cut[p.c2];
        if (r === undefined) { var ra = trouve(p.a), rb = trouve(p.b); if (ra !== rb) pere[rb] = ra; }
        else liens.push({ a: p.a, b: p.b, ray: r });
      });
      var tailles = {};
      for (var t = 0; t < NT; t++) { var r2 = trouve(t); tailles[r2] = (tailles[r2] || 0) + 1; }
      return { pere: pere, trouve: trouve, liens: liens, tailles: tailles };
    }

    /* ---- 3. équilibrage, et deuxième source de traits ------------------------------------
       Une mer trop grande laisse traverser la carte en un seul déplacement ; une mer minuscule
       enferme une flotte. On vise donc une TAILLE, pas un nombre.

       Deux leviers, dans cet ordre :
       · on FUSIONNE, en retirant des traits entiers, tant qu'une mer est sous le plancher ;
       · s'il reste une mer au-dessus du plafond, on la COUPE avec un embranchement.

       L'embranchement est la deuxième source de traits : les jonctions côtières sont toutes au
       bord, elles ne peuvent pas découper le large. Un trait peut donc repartir du milieu d'un
       autre trait - d'un de ses sommets intermédiaires, jamais de son milieu exact - et filer
       tout droit jusqu'à retomber sur un trait, une jonction côtière ou le bord de la carte. */
    var moyenne = NT / Math.max(1, nVoulu);
    var PLANCHER = Math.max(9, Math.round(moyenne * 0.7)), PLAFOND = Math.max(30, Math.round(moyenne * 1.8));

    function equilibrer(G, liste) {
      var trouve = G.trouve, tailles = G.tailles, liens = G.liens, pere = G.pere;
      liste = liste || rayons;
      function unir(a, b) { var ra = trouve(a), rb = trouve(b); if (ra === rb) return; pere[rb] = ra; }
      var aCote = {};
      /* v1.9.9 - on suit aussi les territoires accessibles par mer : fusionner deux petites mers
         pouvait faire passer le total au-dessus de la règle des 4 débarquements, et la coupe qui
         suivait n'avait plus toujours de tracé possible pour réparer. */
      var terrsDe = {};
      terr.forEach(function (t) {
        nbrs(t.hex % W, Math.floor(t.hex / W), W, H).forEach(function (j) {
          if (!waterSet[j]) return;
          var kv = areteVers(j, t.hex);
          if (kv < 0) return;
          var r0 = trouve(triDe[j] + kv);
          aCote[r0] = true;
          if (!terrsDe[r0]) terrsDe[r0] = {};
          terrsDe[r0][t.id] = 1;
        });
      });
      function debarqFusion(a, b) {
        var u = {}, k;
        for (k in (terrsDe[a] || {})) u[k] = 1;
        for (k in (terrsDe[b] || {})) u[k] = 1;
        return Object.keys(u).length;
      }
      var rayMort = {}, bloque = {};
      for (var tour = 0; tour < 400; tour++) {
        var petite = -1, ps = 1e9;
        Object.keys(tailles).forEach(function (r) {
          r = +r;
          if (trouve(r) !== r || bloque[r]) return;
          var urgent = !aCote[r];
          if (!urgent && tailles[r] >= PLANCHER) return;
          var score = (urgent ? -1e6 : 0) + tailles[r];
          if (score < ps) { ps = score; petite = r; }
        });
        if (petite < 0) break;
        // la plus petite voisine, d'abord sans dépasser le plafond ; si aucune ne convient,
        // on accepte quand même - mieux vaut une mer un peu grande qu'un confetti
        var choix = -1;
        [true, false].forEach(function (strict) {
          if (choix >= 0) return;
          var cs = 1e9;
          liens.forEach(function (l) {
            if (rayMort[l.ray] || (liste[l.ray] && liste[l.ray].fixe)) return;   // un embranchement ne se retire pas
            var ra = trouve(l.a), rb = trouve(l.b);
            if (ra === rb || (ra !== petite && rb !== petite)) return;
            var autre = ra === petite ? rb : ra;
            if (strict && tailles[autre] + tailles[petite] > PLAFOND) return;
            if (strict && debarqFusion(autre, petite) > FOF.MAX_DEBARQUEMENTS) return;
            if (tailles[autre] < cs) { cs = tailles[autre]; choix = l.ray; }
          });
        });
        if (choix < 0) { bloque[petite] = true; continue; }
        rayMort[choix] = true;
        liens.forEach(function (l) {
          if (l.ray !== choix) return;
          var ra = trouve(l.a), rb = trouve(l.b);
          if (ra === rb) return;
          var fu = {}, kk;
          for (kk in (terrsDe[ra] || {})) fu[kk] = 1;
          for (kk in (terrsDe[rb] || {})) fu[kk] = 1;
          var na = tailles[ra] + tailles[rb];
          unir(ra, rb);
          var nr = trouve(ra);
          tailles[nr] = na; aCote[nr] = aCote[ra] || aCote[rb]; terrsDe[nr] = fu;
          if (nr !== ra) delete tailles[ra];
          if (nr !== rb) delete tailles[rb];
        });
      }
      return { rayMort: rayMort, aCote: aCote };
    }
    function plusGrande(G) {
      var root = -1, a = 0;
      Object.keys(G.tailles).forEach(function (r) {
        if (G.trouve(+r) !== +r) return;
        if (G.tailles[r] > a) { a = G.tailles[r]; root = +r; }
      });
      return { root: root, taille: a };
    }
    function droitDepuis(k0, dir, surTrait) {
      var pts = [{ x: som[k0].x, y: som[k0].y }], cur = k0;
      for (var i = 0; i < 40; i++) {
        var cs = coups(cur), suiv = null;
        for (var j = 0; j < cs.length; j++) if (cs[j].d === dir) { suiv = cs[j]; break; }
        if (!suiv) break;
        if (som[suiv.k].terres > 0 && !estJonction[suiv.k]) break;   // pas de frôlement de côte
        cur = suiv.k;
        pts.push({ x: som[cur].x, y: som[cur].y });
        if (surTrait[cur] || estJonction[cur] || estSortie[cur]) return pts.length >= 3 ? pts : null;
      }
      return null;
    }
    function embranchements(G, cible, mort) {
      var surTrait = {}, depart = [];
      rayons.forEach(function (ray, ri) {
        if (mort[ri]) return;              // on ne greffe pas sur un trait qui a été retiré
        var lg = 0, cum = [0];
        for (var s = 0; s < ray.pts.length - 1; s++) {
          var dx = ray.pts[s + 1].x - ray.pts[s].x, dy = ray.pts[s + 1].y - ray.pts[s].y;
          lg += Math.sqrt(dx * dx + dy * dy); cum.push(lg);
        }
        ray.pts.forEach(function (p, i) {
          var k = cle(p);
          surTrait[k] = true;
          if (i === 0 || i === ray.pts.length - 1) {
            // Un trait peut aussi repartir du BOUT AU LARGE d'un autre trait. Ces points-là sont
            // en pleine eau, donc sans risque de frôler une côte, et ce sont les seuls qui
            // permettent de trancher la haute mer, loin de toute côte.
            if (som[k] && som[k].terres === 0) {
              var vois = cle(ray.pts[i === 0 ? 1 : ray.pts.length - 2]);
              depart.push({ k: k, avant: vois, apres: vois });
            }
            return;
          }
          if (Math.abs(cum[i] / lg - 0.5) < 0.03) return;            // jamais pile au milieu
          depart.push({ k: k, avant: cle(ray.pts[i - 1]), apres: cle(ray.pts[i + 1]) });
        });
      });
      // deuxième famille de points de départ : le centre d'une case que le trait traverse.
      // C'est indispensable quand un trait ne fait qu'un bond - il n'a alors aucun sommet
      // intermédiaire -, ce qui est le cas courant sur une mer étroite.
      var centres = [];
      rayons.forEach(function (ray, ri) {
        if (mort[ri]) return;
        for (var s2 = 0; s2 < ray.pts.length - 1; s2++) {
          var a2 = ray.pts[s2], b2 = ray.pts[s2 + 1];
          var dx2 = b2.x - a2.x, dy2 = b2.y - a2.y;
          if (Math.sqrt(dx2 * dx2 + dy2 * dy2) <= 1.5 * RH) continue;
          var hc = hexAt((a2.x + b2.x) / 2, (a2.y + b2.y) / 2);
          if (hc < 0 || !waterSet[hc]) continue;
          var seul = ray.pts.length === 2;                 // trait d'un seul bond : son centre EST le milieu
          centres.push({ h: hc, i1: indexCoin(hc, a2), i2: indexCoin(hc, b2), milieu: seul });
        }
      });
      var out = [];
      centres.forEach(function (ct) {
        if (ct.i1 < 0 || ct.i2 < 0) return;
        var c0 = FOF.hexCenter(ct.h, W, RH), cs0 = coinsDe(ct.h, W);
        var borde0 = false;
        for (var q = 0; q < 6; q++) if (G.trouve(triDe[ct.h] + q) === cible) borde0 = true;
        if (!borde0) return;
        for (var k0 = 0; k0 < 6; k0++) {
          if (k0 === ct.i1 || k0 === ct.i2) continue;      // pas dans l'axe du trait
          var kc = cle(cs0[k0]);
          if (!som[kc]) continue;
          if (som[kc].terres > 0 && !estJonction[kc]) continue;
          var pts0 = [{ x: c0.x, y: c0.y }, { x: cs0[k0].x, y: cs0[k0].y }];
          if (surTrait[kc] || estJonction[kc] || estSortie[kc]) { out.push(pts0); continue; }
          var suite = droitDepuis(kc, dirDe(c0, cs0[k0]), surTrait);
          if (suite) out.push(pts0.concat(suite.slice(1)));
        }
      });
      depart.forEach(function (dp) {
        var s0 = som[dp.k];
        if (!s0) return;
        var borde = false;
        s0.eaux.forEach(function (h) {
          var i0 = indexCoin(h, s0);
          if (i0 < 0) return;
          if (G.trouve(triDe[h] + i0) === cible || G.trouve(triDe[h] + (i0 + 5) % 6) === cible) borde = true;
        });
        if (!borde) return;
        var interdits = {};
        [dp.avant, dp.apres].forEach(function (k2) { if (som[k2]) interdits[dirDe(s0, som[k2])] = true; });
        for (var d = 0; d < 6; d++) {
          if (interdits[d]) continue;
          var ch = droitDepuis(dp.k, d, surTrait);
          if (ch) out.push(ch);
        }
      });
      /* v1.9.9 - TROISIÈME famille de points de départ : les sommets de la mer visée elle-même.
         Les deux familles précédentes ne partent que de traits EXISTANTS ; au milieu d'une grande
         mer il n'y en a aucun, donc aucun candidat, donc aucune coupe possible : c'est pour cela
         que des mers de 25 cases survivaient au plafond. On prend donc les coins des cases d'eau
         de cette mer et on tire dans les six directions. Les garde-fous ne changent pas :
         droitDepuis refuse toujours de longer une côte hors jonction. */
      var vus = {};
      water.forEach(function (h) {
        if (out.length >= 90) return;
        var appartient = false;
        for (var q4 = 0; q4 < 6; q4++) if (G.trouve(triDe[h] + q4) === cible) appartient = true;
        if (!appartient) return;
        var cs4 = coinsDe(h, W);
        for (var k4 = 0; k4 < 6; k4++) {
          var k5 = cle(cs4[k4]);
          if (vus[k5] || !som[k5]) continue;
          vus[k5] = 1;
          if (som[k5].terres > 0 && !estJonction[k5]) continue;
          for (var d4 = 0; d4 < 6; d4++) {
            var ch4 = droitDepuis(k5, d4, surTrait);
            if (ch4 && ch4.length > 2) out.push(ch4);
          }
        }
      });
      out.sort(function (a, b) { return b.length - a.length; });
      return out.slice(0, 16);
    }

    /* v1.9.9 - RÈGLE DU CRÉATEUR : « une mer ne doit pas permettre de débarquer sur plus de
       4 territoires à la fois ». C'est donc le nombre de territoires accessibles, et non la taille
       en cases, qui pilote le découpage. Une mer qui ne borde aucune terre est désormais permise :
       c'est de la pleine mer, on y navigue, on n'y débarque pas. C'est précisément ce qui rend les
       coupes en haute mer possibles, puisqu'elles isolent forcément des poches sans rivage.

       terrDeTri[i] : le territoire sur lequel le triangle i permet de débarquer, ou -1. Un triangle
       est une demi-arête d'une case d'eau : en face il y a une seule case, terre ou eau. */
    var terrDeTri = new Int32Array(NT);
    for (var iT = 0; iT < NT; iT++) terrDeTri[iT] = -1;
    terr.forEach(function (t) {
      nbrs(t.hex % W, Math.floor(t.hex / W), W, H).forEach(function (j) {
        if (!waterSet[j]) return;
        var kv = areteVers(j, t.hex);
        if (kv >= 0) terrDeTri[triDe[j] + kv] = t.id;
      });
    });
    // un seul balayage donne les deux classements : débarquements par mer, et tailles
    function profil(G) {
      var acc = {}, tail = {};
      for (var i = 0; i < NT; i++) {
        var r = G.trouve(i);
        tail[r] = (tail[r] || 0) + 1;
        if (!acc[r]) acc[r] = {};
        if (terrDeTri[i] >= 0) acc[r][terrDeTri[i]] = 1;
      }
      var T = [], S = [], pire = null, n = -1;
      Object.keys(acc).forEach(function (r) {
        var k = Object.keys(acc[r]).length;
        T.push(k); S.push(tail[r]);
        if (k > n) { n = k; pire = +r; }
      });
      T.sort(function (a, b) { return b - a; }); S.sort(function (a, b) { return b - a; });
      return { T: T, S: S, pire: pire, terres: n };
    }

    /* on compare des listes triées, pas un simple maximum : quand deux mers sont à égalité, couper
       l'une ne fait pas baisser le maximum et aucune coupe ne serait jamais retenue.
       [5,3,2] est meilleur que [5,5]. */
    function mieuxQue(a, b) {
      var n2 = Math.max(a.length, b.length);
      for (var i = 0; i < n2; i++) { var x = a[i] || 0, y = b[i] || 0; if (x !== y) return x < y; }
      return false;
    }
    var F = construire(rayons), MORT = equilibrer(F, rayons);
    for (var ronde = 0; ronde < 20; ronde++) {
      var ref = profil(F), pg = plusGrande(F);
      var tropOuverte = ref.terres > FOF.MAX_DEBARQUEMENTS;
      if (!tropOuverte && pg.taille <= PLAFOND) break;
      var cible2 = tropOuverte ? ref.pire : pg.root;
      var cands = embranchements(F, cible2, MORT.rayMort), mieux = null;
      cands.forEach(function (pts) {
        var liste = rayons.concat([{ pts: pts, fixe: true }]);
        var G = construire(liste);
        var M = equilibrer(G, liste);
        var pr = profil(G);
        // on n'accepte que si l'on progresse : sur les débarquements d'abord, sur la taille ensuite
        var gagneT = mieuxQue(pr.T, ref.T), egalT = !gagneT && !mieuxQue(ref.T, pr.T);
        if (tropOuverte ? !gagneT : !(gagneT || (egalT && mieuxQue(pr.S, ref.S)))) return;
        if (!mieux || mieuxQue(pr.T, mieux.pr.T) || (!mieuxQue(mieux.pr.T, pr.T) && mieuxQue(pr.S, mieux.pr.S)))
          mieux = { pts: pts, pr: pr, G: G, M: M };
      });
      if (!mieux) break;
      rayons.push({ pts: mieux.pts, fixe: true });
      F = mieux.G; MORT = mieux.M;
    }
    var pere = F.pere, lienTri = F.liens, rayMort = MORT.rayMort;
    function trouve(x) { return F.trouve(x); }

    /* ---- 5. v1.9.25 : retouches au triangle près (créateur, 24/10/2026) ------------------
       · plus de pleine mer : une mer qui ne borde aucune terre est rattachée à sa voisine ;
       · une mer qui ouvre encore sur plus de MAX_DEBARQUEMENTS territoires est partagée : ses
         territoires sont regroupés par paquets de 4 au plus, dans l'ordre où on les rencontre en
         tournant autour de la mer, et chaque triangle va au paquet dont la côte est la plus proche.
       Les traits pointillés sont redessinés par le rendu à partir des nouvelles limites. */
    var lab = new Int32Array(NT);
    for (var t0 = 0; t0 < NT; t0++) lab[t0] = trouve(t0);
    var voisinsTri = [];
    for (var v0 = 0; v0 < NT; v0++) voisinsTri.push([]);
    paires.forEach(function (p) { voisinsTri[p.a].push(p.b); voisinsTri[p.b].push(p.a); });
    function composantes() {   // relabellise : une mer = un morceau d'un seul tenant
      var vu = new Int32Array(NT).fill(-1), n = 0, file = new Int32Array(NT);
      for (var i = 0; i < NT; i++) {
        if (vu[i] >= 0) continue;
        var h = 0, q = 0; file[q++] = i; vu[i] = n;
        while (h < q) { var u = file[h++]; voisinsTri[u].forEach(function (j) { if (vu[j] < 0 && lab[j] === lab[u]) { vu[j] = n; file[q++] = j; } }); }
        n++;
      }
      for (var k = 0; k < NT; k++) lab[k] = vu[k];
      return n;
    }
    function bilan(n) {
      var terres = [], tris = [];
      for (var z = 0; z < n; z++) { terres.push({}); tris.push([]); }
      for (var i = 0; i < NT; i++) { tris[lab[i]].push(i); if (terrDeTri[i] >= 0) terres[lab[i]][terrDeTri[i]] = 1; }
      return { terres: terres, tris: tris };
    }
    function centreTri(i) {
      var h = water[(i / 6) | 0], k = i % 6, c = FOF.hexCenter(h, W, RH), cs = coinsDe(h, W);
      return { x: (c.x + cs[k].x + cs[(k + 1) % 6].x) / 3, y: (c.y + cs[k].y + cs[(k + 1) % 6].y) / 3 };
    }
    var nzT = composantes(), B0 = bilan(nzT);
    // pleine mer : rattachée à la voisine qui a le moins de rivages
    for (var zz = 0; zz < nzT; zz++) {
      if (Object.keys(B0.terres[zz]).length) continue;
      var meilleure = -1, mt = 1e9;
      B0.tris[zz].forEach(function (i) { voisinsTri[i].forEach(function (j) { var o = lab[j]; if (o === zz) return; var nt = Object.keys(B0.terres[o]).length; if (nt && nt < mt) { mt = nt; meilleure = o; } }); });
      if (meilleure >= 0) B0.tris[zz].forEach(function (i) { lab[i] = meilleure; });
    }
    nzT = composantes(); B0 = bilan(nzT);
    var prochain = nzT;
    for (var zp = 0; zp < nzT; zp++) {
      var tz = Object.keys(B0.terres[zp]).map(Number);
      if (tz.length <= FOF.MAX_DEBARQUEMENTS) continue;
      // ordre autour de la mer : angle de chaque territoire vu du centre de la mer
      var cx = 0, cy = 0;
      B0.tris[zp].forEach(function (i) { var h = water[(i / 6) | 0], c = FOF.hexCenter(h, W, RH); cx += c.x; cy += c.y; });
      cx /= B0.tris[zp].length; cy /= B0.tris[zp].length;
      tz.sort(function (a, b) {
        var ca = FOF.hexCenter(terr[a].hex, W, RH), cb = FOF.hexCenter(terr[b].hex, W, RH);
        return Math.atan2(ca.y - cy, ca.x - cx) - Math.atan2(cb.y - cy, cb.x - cx);
      });
      var nb = Math.ceil(tz.length / FOF.MAX_DEBARQUEMENTS), taille = Math.ceil(tz.length / nb), paquet = {};
      // départ du découpage au plus grand écart d'angle : un paquet ne chevauche pas ce trou
      tz.forEach(function (t, i) { paquet[t] = Math.floor(i / taille); });
      // chaque triangle va au paquet dont la côte est la plus proche à vol d'oiseau : les limites sont
      // des médiatrices, donc des traits presque droits (un parcours case à case donnait des zigzags)
      var etiquette = {}, cotes = [];
      B0.tris[zp].forEach(function (i) { if (terrDeTri[i] >= 0) { etiquette[i] = paquet[terrDeTri[i]]; cotes.push({ c: centreTri(i), e: etiquette[i] }); } });
      B0.tris[zp].forEach(function (i) {
        if (etiquette[i] !== undefined) return;
        var c = centreTri(i), dm = 1e18;
        cotes.forEach(function (o) { var d = (o.c.x - c.x) * (o.c.x - c.x) + (o.c.y - c.y) * (o.c.y - c.y); if (d < dm) { dm = d; etiquette[i] = o.e; } });
      });
      var ids = {};
      B0.tris[zp].forEach(function (i) { var e = etiquette[i] || 0; if (ids[e] === undefined) ids[e] = e === 0 ? zp : prochain++; lab[i] = ids[e]; });
    }
    nzT = composantes();
    // une mer coupée en morceaux sans rivage (rare) : rattachée comme plus haut
    B0 = bilan(nzT);
    for (var zq = 0; zq < nzT; zq++) {
      if (Object.keys(B0.terres[zq]).length) continue;
      var mq = -1; B0.tris[zq].forEach(function (i) { voisinsTri[i].forEach(function (j) { if (lab[j] !== zq && mq < 0) mq = lab[j]; }); });
      if (mq >= 0) B0.tris[zq].forEach(function (i) { lab[i] = mq; });
    }
    nzT = composantes();

    /* ---- 6. mers, ancres, adjacences ---- */
    var nz = nzT;
    var seas = [], somme = [];
    for (var z = 0; z < nz; z++) { seas.push({ id: z, hexes: [], adjT: [], adjS: [], anchor: { x: 0, y: 0 } }); somme.push({ x: 0, y: 0, n: 0 }); }
    var triSea = new Int16Array(NT);
    water.forEach(function (h) {
      var base = triDe[h], c = FOF.hexCenter(h, W, RH), cs = coinsDe(h, W);
      for (var k = 0; k < 6; k++) {
        var z2 = lab[base + k];
        triSea[base + k] = z2;
        var gx = (c.x + cs[k].x + cs[(k + 1) % 6].x) / 3, gy = (c.y + cs[k].y + cs[(k + 1) % 6].y) / 3;
        somme[z2].x += gx; somme[z2].y += gy; somme[z2].n++;
        if (seas[z2].hexes.indexOf(h) < 0) seas[z2].hexes.push(h);
      }
    });
    for (var z3 = 0; z3 < nz; z3++) {
      if (!somme[z3].n) return null;
      seas[z3].anchor = { x: somme[z3].x / somme[z3].n, y: somme[z3].y / somme[z3].n };
    }
    // mers voisines : deux triangles voisins de mers différentes
    paires.forEach(function (p) {
      var za = lab[p.a], zb = lab[p.b];
      if (za === zb) return;
      if (seas[za].adjS.indexOf(zb) < 0) seas[za].adjS.push(zb);
      if (seas[zb].adjS.indexOf(za) < 0) seas[zb].adjS.push(za);
    });
    // accès à la mer : le triangle que chaque territoire voit par-dessus son arête de côte
    var seasOfT = {};
    terr.forEach(function (t) {
      var acc = [];
      nbrs(t.hex % W, Math.floor(t.hex / W), W, H).forEach(function (j) {
        if (!waterSet[j]) return;
        var kv3 = areteVers(j, t.hex);
        if (kv3 < 0) return;
        var zf = lab[triDe[j] + kv3];
        if (zf !== undefined && acc.indexOf(zf) < 0) acc.push(zf);
      });
      seasOfT[t.id] = acc;
      acc.forEach(function (zf) { if (seas[zf].adjT.indexOf(t.id) < 0) seas[zf].adjT.push(t.id); });
    });
    // un trait qui ne sépare plus rien n'est pas dessiné
    var utile = {};
    lienTri.forEach(function (l) { if (!rayMort[l.ray] && lab[l.a] !== lab[l.b]) utile[l.ray] = true; });
    var restes = rayons.filter(function (r, i) { return utile[i]; });
    return { seas: seas, seasOfT: seasOfT, rayons: restes, triSea: Array.prototype.slice.call(triSea) };
  }

  /* ============================================================================
     v1.9.17 - CARTES HISTORIQUES
     Dessinées par le créateur, pas générées. Le graphe (noms, biomes, voisins, mers) vient de
     js/cartes.js ; la forme exacte des territoires, d'une trame d'étiquettes (assets/cartes/),
     chargée seulement par le rendu. L'état de partie ne garde que le graphe et la clé de la carte :
     la synchronisation en ligne reste légère. La règle des continents (FOF.maxContinent) et celle
     des 4 débarquements ne s'appliquent pas à ces cartes : elles sont reprises telles quelles.
     ============================================================================ */
  FOF.HIST_S = 3;                                  // pixels de trame par unité logique
  FOF.historicMap = function (cle, n) {
    var c = FOF.CARTES && FOF.CARTES[cle], v = c && c.versions[n];
    if (!v) throw new Error('Carte historique introuvable : ' + cle + ' à ' + n + ' joueurs');
    var S = FOF.HIST_S;
    return {
      hist: cle, n: n, px: v.px.slice(), W: 0, H: 0, nCont: 1 + Math.max.apply(null, v.terr.map(function (t) { return t.cont; })),
      // v1.9.24 : noCap = jamais case de départ d'un dirigeant (Île de Wight, îles anglo-normandes, créateur 08/10/2026)
      terr: v.terr.map(function (t, i) { var o = { id: i, hex: null, cont: t.cont, biome: t.biome, ctrl: null, blds: [], adj: t.adj.slice(), seas: t.seas.slice(), name: t.name }; if (t.noCap) o.noCap = 1; return o; }),
      seas: v.seas.map(function (z, i) { return { id: i, name: z.name, adjT: z.adjT.slice(), adjS: z.adjS.slice(), anchor: null }; }),
      seaRays: v.rays.map(function (r) { return { pts: [{ x: r[0] / S, y: r[1] / S }, { x: r[2] / S, y: r[3] / S }] }; })
    };
  };
  FOF.historicList = function () {
    return Object.keys(FOF.CARTES || {}).map(function (k) { return { cle: k, nom: FOF.CARTES[k].nom, joueurs: Object.keys(FOF.CARTES[k].versions).map(Number) }; });
  };
  // Distance entre deux territoires, pour écarter les capitales. Carte générée : distance en cases
  // (inchangé). Carte historique : nombre de pas, un pas par frontière terrestre, deux pour
  // traverser une mer (comme une case d'eau entre deux terres sur une carte générée).
  // v1.9.25 - distance par la terre seule (adjacences terrestres), 99 si seule la mer relie les deux cases
  FOF.distanceTerre = function (m, a, b) {
    if (a === b) return 0;
    var d = {}; d[a] = 0; var file = [a];
    while (file.length) {
      var x = file.shift();
      for (var i = 0; i < m.terr[x].adj.length; i++) { var y = m.terr[x].adj[i]; if (d[y] !== undefined) continue; d[y] = d[x] + 1; if (y === b) return d[y]; file.push(y); }
    }
    return 99;
  };
  FOF.terrDistance = function (m, a, b) {
    if (!m.hist) return hexDist(m.terr[a].hex, m.terr[b].hex, m.W);
    if (a === b) return 0;
    var d = {}; d[a] = 0;
    // parcours par couches de coût croissant (coûts 1 ou 2 : deux files suffisent)
    var courant = [a], suivant = [], apres = [], k = 0;
    while (courant.length || suivant.length || apres.length) {
      if (!courant.length) { courant = suivant; suivant = apres; apres = []; k++; continue; }
      var x = courant.pop();
      if (d[x] < k) continue;
      if (x === b) return k;
      m.terr[x].adj.forEach(function (y) { if (d[y] === undefined || d[y] > k + 1) { d[y] = k + 1; suivant.push(y); } });
      m.terr[x].seas.forEach(function (s) { m.seas[s].adjT.forEach(function (y) { if (d[y] === undefined || d[y] > k + 2) { d[y] = k + 2; apres.push(y); } }); });
    }
    return 99;
  };

  var NAMES = ['Aubelande','Brumeval','Cendrelac','Dorvanne','Éperonde','Fauxmont','Givrecœur','Hautelys','Isarde','Joncval','Karnhelm','Lorvanne','Mortebrise','Noirsable','Orgemont','Pierrelune','Riveclair','Rochebrune','Sombrelac','Taillefer','Ulmecombe','Valbrise','Wyrmelande','Ysembre','Zéphirelle','Argenfeu','Boisroux','Corvelle','Dunemar','Estival','Ferhaven','Grisecôte','Havrefleur','Ivrelande','Jaspemont','Lancerive','Merlefond','Nordelys','Oriflamme','Pâlemarche','Roncevaux','Sélune','Tourmaline','Vermilon','Vieilleroche','Aiguemorte','Bellegarde','Clairefont'];
  function names(s, terr) { var pool = shuffle(s, NAMES.slice()); terr.forEach(function (t, i) { t.name = pool[i % pool.length]; }); }
})(window.FOF = window.FOF || {});
