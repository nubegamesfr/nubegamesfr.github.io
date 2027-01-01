/* Paths to the Crown - mini-jeu « Le Moulin » (jeu de la marelle / des neuf pions, v1.9.16).
   Règles du jeu médiéval : 24 intersections, 9 pions chacun.
   1. Pose : chacun pose un pion à tour de rôle sur une intersection libre.
   2. Déplacement : une fois tous les pions posés, on glisse un pion vers une intersection voisine libre.
   3. Vol : un joueur réduit à 3 pions peut sauter sur n'importe quelle intersection libre.
   Aligner 3 pions sur une ligne forme un moulin : on retire alors un pion adverse qui n'est pas dans un
   moulin (sauf si tous le sont). On perd avec moins de 3 pions, ou si l'on ne peut plus bouger.
   Nulle après 40 coups de déplacement sans prise. Le joueur a les pions blancs et commence. */
(function (FOF) {
  'use strict';
  // intersections sur une grille 7 × 7
  var P = [[0,0],[3,0],[6,0],[1,1],[3,1],[5,1],[2,2],[3,2],[4,2],[0,3],[1,3],[2,3],[4,3],[5,3],[6,3],[2,4],[3,4],[4,4],[1,5],[3,5],[5,5],[0,6],[3,6],[6,6]];
  var MOULINS = [[0,1,2],[3,4,5],[6,7,8],[9,10,11],[12,13,14],[15,16,17],[18,19,20],[21,22,23],
                 [0,9,21],[3,10,18],[6,11,15],[1,4,7],[16,19,22],[8,12,17],[5,13,20],[2,14,23]];
  var ADJ = P.map(function () { return []; });
  MOULINS.forEach(function (m) { [[0,1],[1,2]].forEach(function (p) { ADJ[m[p[0]]].push(m[p[1]]); ADJ[m[p[1]]].push(m[p[0]]); }); });

  /* ---------- règles pures (testables sans interface) ---------- */
  var R = {};
  R.neuf = function () { return { b: new Array(24).fill(0), aPoser: [0, 9, 9], trait: 1, sansPrise: 0, fini: null }; };
  R.copie = function (s) { return { b: s.b.slice(), aPoser: s.aPoser.slice(), trait: s.trait, sansPrise: s.sansPrise, fini: s.fini }; };
  R.nb = function (s, p) { var n = 0; for (var i = 0; i < 24; i++) if (s.b[i] === p) n++; return n; };
  R.dansMoulin = function (b, i, p) { return MOULINS.some(function (m) { return m.indexOf(i) >= 0 && b[m[0]] === p && b[m[1]] === p && b[m[2]] === p; }); };
  R.retirables = function (b, p) {   // pions de p que l'adversaire peut retirer
    var tous = [], hors = [];
    for (var i = 0; i < 24; i++) if (b[i] === p) { tous.push(i); if (!R.dansMoulin(b, i, p)) hors.push(i); }
    return hors.length ? hors : tous;
  };
  R.vole = function (s, p) { return s.aPoser[p] === 0 && R.nb(s, p) === 3; };
  // déplacements élémentaires (sans le retrait) : {de, vers}
  R.pas = function (s, p) {
    var out = [], i;
    if (s.aPoser[p] > 0) { for (i = 0; i < 24; i++) if (!s.b[i]) out.push({ de: -1, vers: i }); return out; }
    var vol = R.vole(s, p);
    for (i = 0; i < 24; i++) if (s.b[i] === p) {
      var cibles = vol ? P.map(function (_, k) { return k; }) : ADJ[i];
      cibles.forEach(function (k) { if (!s.b[k]) out.push({ de: i, vers: k }); });
    }
    return out;
  };
  // coups complets, retrait compris : {de, vers, ret} (ret = -1 sans moulin)
  R.coups = function (s, p) {
    var o = 3 - p, out = [];
    R.pas(s, p).forEach(function (m) {
      var b = s.b.slice(); if (m.de >= 0) b[m.de] = 0; b[m.vers] = p;
      var rs = R.dansMoulin(b, m.vers, p) ? R.retirables(b, o) : [];
      if (rs.length) rs.forEach(function (r) { out.push({ de: m.de, vers: m.vers, ret: r }); });
      else out.push({ de: m.de, vers: m.vers, ret: -1 });   // moulin sans pion adverse à prendre : rien à retirer
    });
    return out;
  };
  // joue un coup complet et renvoie le nouvel état (fin de partie comprise)
  R.jouer = function (s, m) {
    var n = R.copie(s), p = s.trait, o = 3 - p, posait = n.aPoser[p] > 0;
    if (m.de >= 0) n.b[m.de] = 0; else n.aPoser[p]--;
    n.b[m.vers] = p;
    if (m.ret >= 0) { n.b[m.ret] = 0; n.sansPrise = 0; } else if (!posait) n.sansPrise++;
    n.trait = o;
    if (n.aPoser[o] === 0 && R.nb(n, o) + n.aPoser[o] < 3) n.fini = p;
    else if (!R.pas(n, o).length) n.fini = p;
    else if (n.sansPrise >= 40) n.fini = 'nulle';
    return n;
  };
  // évaluation du point de vue de p
  R.eval = function (s, p) {
    if (s.fini === p) return 1000; if (s.fini && s.fini !== 'nulle') return -1000; if (s.fini === 'nulle') return 0;
    var o = 3 - p, v = 12 * (R.nb(s, p) + s.aPoser[p] - R.nb(s, o) - s.aPoser[o]);
    MOULINS.forEach(function (m) {
      var a = 0, c = 0, v0 = 0; m.forEach(function (i) { if (s.b[i] === p) a++; else if (s.b[i] === o) c++; else v0++; });
      if (a === 2 && v0 === 1) v += 3; if (c === 2 && v0 === 1) v -= 3; if (a === 3) v += 2; if (c === 3) v -= 2;
    });
    if (s.aPoser[p] === 0 && s.aPoser[o] === 0) v += 0.3 * (R.pas(s, p).length - R.pas(s, o).length);
    return v;
  };
  function alphabeta(s, prof, a, b, p) {
    if (s.fini || prof === 0) return R.eval(s, p);
    var cs = R.coups(s, s.trait);
    if (s.trait === p) { var best = -1e9; for (var i = 0; i < cs.length; i++) { best = Math.max(best, alphabeta(R.jouer(s, cs[i]), prof - 1, a, b, p)); a = Math.max(a, best); if (a >= b) break; } return best; }
    var worst = 1e9; for (var j = 0; j < cs.length; j++) { worst = Math.min(worst, alphabeta(R.jouer(s, cs[j]), prof - 1, a, b, p)); b = Math.min(b, worst); if (a >= b) break; } return worst;
  }
  // choix de l'ordinateur ; prof 0 = écuyer (au hasard, saisit un moulin une fois sur deux)
  R.choisir = function (s, prof) {
    var p = s.trait, cs = R.coups(s, p);
    if (!cs.length) return null;
    if (!prof) {
      var prises = cs.filter(function (c) { return c.ret >= 0; });
      if (prises.length && Math.random() < 0.5) return prises[Math.floor(Math.random() * prises.length)];
      return cs[Math.floor(Math.random() * cs.length)];
    }
    // on mélange avant de trier : à valeur égale, pas toujours le même coup
    cs.sort(function () { return Math.random() - 0.5; });
    cs.sort(function (x, y) { return (y.ret >= 0) - (x.ret >= 0); });
    var best = null, bv = -1e9;
    cs.forEach(function (c) { var v = alphabeta(R.jouer(s, c), prof - 1, -1e9, 1e9, p); if (v > bv) { bv = v; best = c; } });
    return best;
  };
  FOF.MoulinRegles = R;

  /* ---------- interface peinte (plateau : assets/minijeux, fabriqué par mini-jeux/sources/moulin_couches.py) ---------- */
  var T = {
    n1: 'Écuyer', n2: 'Chevalier', n3: 'Seigneur', nom: 'Le Moulin (jeu de la marelle)', titre: 'Le Moulin', adversaire: 'Adversaire', plateau: 'Plateau du moulin. Flèches pour choisir un point, Entrée pour jouer.',
    gagne: '<b>Victoire !</b>', perdu: '<b>Défaite.</b>', nulle: '<b>Partie nulle.</b>', prendre: '<b>Moulin !</b> Prenez un pion rouge.', attente: 'Les rouges réfléchissent…',
    poser: function (n) { return n > 1 ? 'Posez un pion. Il vous en reste ' + n + '.' : 'Posez votre dernier pion.'; }, sauter: 'Sautez où vous voulez.', ou: 'Glissez-le sur un point clair.', choisir: 'Choisissez un pion blanc.',
    bilan: function (v, d) { return v + (v > 1 ? ' victoires, ' : ' victoire, ') + d + (d > 1 ? ' défaites' : ' défaite'); }, rejouer: 'Rejouer', recommencer: 'Recommencer',
    regles: '<div class="mj-regle mj-r0"><i style="background-image:url(assets/minijeux/aide-moulin.webp)"></i><p>Chacun pose 9 pions, un par tour. Vous avez les blancs.</p></div><div class="mj-regle mj-r1"><i style="background-image:url(assets/minijeux/aide-moulin.webp)"></i><p>Trois pions alignés sur un trait font un moulin : retirez un pion adverse.</p></div><div class="mj-regle mj-r2"><i style="background-image:url(assets/minijeux/aide-moulin.webp)"></i><p>Tout est posé ? Glissez un pion vers un point voisin. À&nbsp;3 pions, on saute où on veut. À&nbsp;2, on a perdu.</p></div>'
  };
  // le niveau facile joue au hasard deux fois sur cinq, et réfléchit un peu le reste du temps
  var NIVEAUX = { ecuyer: { nom: T.n1, prof: 1, erreur: 0.4 }, chevalier: { nom: T.n2, prof: 2 }, seigneur: { nom: T.n3, prof: 3 } };
  var COTE = 1100, O = 550 / 3, S = 1100 / 9, PION = 500 / 3;   // repères mesurés sur l'image du plateau
  function px(i) { return O + P[i][0] * S; } function py(i) { return O + P[i][1] * S; }
  R.coupDuNiveau = function (s, n) { return R.choisir(s, n.erreur && Math.random() < n.erreur ? 0 : n.prof); };
  FOF.Minijeux.enregistrer({ id: 'moulin', nom: T.nom, regles: T.regles, ic: 'moulin', creer: function (api) {
    var niveau = api.lire('moulin-niveau', 'ecuyer'); if (!NIVEAUX[niveau]) niveau = 'ecuyer';
    var s, sel = -1, enAttente = null, retrait = null, dernier = null, pris = null, anime = false, pensee = null, curseur = 4, clavier = false;
    var img = 'assets/minijeux/';

    /* la partie en cours est gardée dans le navigateur : on la retrouve même après un rechargement */
    function garder() { api.ecrire('moulin-partie', s.fini ? null : { s: s, a: enAttente }); }
    function retrouver() {
      var v = api.lire('moulin-partie', null), e = v && v.s;
      if (!e || !Array.isArray(e.b) || e.b.length !== 24 || !e.b.every(function (x) { return x === 0 || x === 1 || x === 2; }) || !Array.isArray(e.aPoser) || (e.trait !== 1 && e.trait !== 2) || e.fini) return false;
      if ([1, 2].some(function (p) { return !(e.aPoser[p] >= 0 && e.aPoser[p] + R.nb(e, p) <= 9 && e.aPoser[p] + R.nb(e, p) >= 3); })) return false;
      s = R.copie(e); s.sansPrise = +e.sansPrise || 0;
      var a = v.a; if (a && s.trait === 1) { a = R.pas(s, 1).filter(function (m) { return m.de === a.de && m.vers === a.vers; })[0]; if (a) ouvrirRetrait(a); }
      return true;
    }
    function ouvrirRetrait(m) {
      var b = s.b.slice(); if (m.de >= 0) b[m.de] = 0; b[m.vers] = 1;
      var rs = R.dansMoulin(b, m.vers, 1) ? R.retirables(b, 2) : []; if (!rs.length) return false;
      enAttente = m; retrait = rs; return true;
    }
    function vider() { clearTimeout(pensee); pensee = null; sel = -1; enAttente = null; retrait = null; dernier = null; pris = null; anime = false; }
    function nouveau() { vider(); s = R.neuf(); garder(); api.debut('moulin'); }
    function finPartie() {
      if (!s.fini) return;
      var v = api.lire('moulin-bilan', {}), k = niveau; v[k] = v[k] || [0, 0, 0];
      v[k][s.fini === 1 ? 0 : s.fini === 2 ? 1 : 2]++; api.ecrire('moulin-bilan', v);
      api.son(s.fini === 1 ? 'flag' : s.fini === 2 ? 'bad' : 'page'); api.finie('moulin', { score: s.fini === 1 ? 1 : 0, gagne: s.fini === 1, nulle: s.fini === 'nulle', niveau: niveau });
    }
    function appliquer(c, p, dejaPose) {
      s = R.jouer(s, c); dernier = { de: c.de, vers: c.vers, p: p, pose: dejaPose }; pris = c.ret >= 0 ? { i: c.ret, p: 3 - p } : null; anime = true;
      if (!dejaPose || c.ret >= 0) api.son(c.ret >= 0 ? 'prendre' : 'poser'); finPartie(); garder();
    }
    function tourOrdi() {
      if (s.fini || s.trait !== 2 || pensee) return;
      pensee = setTimeout(function joue() {
        if (!api.visible()) { pensee = setTimeout(joue, 500); return; }   // on attend que le joueur revienne
        pensee = null; var c = R.coupDuNiveau(s, NIVEAUX[niveau]); if (!c) return;
        appliquer(c, 2, false); api.rendre();
      }, 650);
    }
    function jouerHumain(c, dejaPose) { sel = -1; enAttente = null; retrait = null; appliquer(c, 1, dejaPose); tourOrdi(); }
    function clicPoint(i) {
      if (s.fini || s.trait !== 1 || pensee) return false;
      if (retrait) {
        if (retrait.indexOf(i) < 0) return false;
        jouerHumain({ de: enAttente.de, vers: enAttente.vers, ret: i }, true); return true;
      }
      var pas = R.pas(s, 1);
      if (s.aPoser[1] > 0 || sel >= 0) {
        var m = pas.filter(function (x) { return x.vers === i && (s.aPoser[1] > 0 || x.de === sel); })[0];
        if (m) {
          if (ouvrirRetrait(m)) { sel = -1; dernier = { de: m.de, vers: m.vers, p: 1 }; pris = null; anime = true; api.son('mallet'); garder(); return true; }
          jouerHumain({ de: m.de, vers: m.vers, ret: -1 }, false); return true;
        }
      }
      if (s.b[i] === 1 && s.aPoser[1] === 0) { sel = pas.some(function (x) { return x.de === i; }) ? (sel === i ? -1 : i) : -1; if (sel >= 0) api.son('tap'); return true; }
      return false;
    }
    // flèches : le point le plus proche dans cette direction
    function voisinVers(i, dx, dy) {
      var best = i, bd = 1e9; P.forEach(function (q, k) {
        var x = q[0] - P[i][0], y = q[1] - P[i][1], av = x * dx + y * dy, ec = Math.abs(x * dy) + Math.abs(y * dx);
        if (av > 0 && av + ec * 2.5 < bd) { bd = av + ec * 2.5; best = k; }
      }); return best;
    }
    function dehors(f) { Promise.resolve().then(f); }   // après que l'hôte a remis le HTML en place

    if (!retrouver()) nouveau();
    return {
      html: function () {
        var b = s.b.slice(); if (enAttente) { if (enAttente.de >= 0) b[enAttente.de] = 0; b[enAttente.vers] = 1; }
        var cibles = {}; if (!s.fini && s.trait === 1 && !retrait && (s.aPoser[1] > 0 || sel >= 0)) R.pas(s, 1).forEach(function (m) { if (s.aPoser[1] > 0 || m.de === sel) cibles[m.vers] = 1; });
        var bouge = anime && FOF.animOn !== false; anime = false;
        function pion(i, v, cls, style) { return '<svg class="mlp-pion' + cls + '"' + (style ? ' style="' + style + '"' : '') + ' x="' + (px(i) - PION / 2).toFixed(1) + '" y="' + (py(i) - PION / 2).toFixed(1) + '" width="' + PION.toFixed(1) + '" height="' + PION.toFixed(1) + '" viewBox="' + ((v === 1 ? 0 : 3) + i % 3) * 150 + ' 0 150 150"><image href="' + img + 'moulin-pions.webp" width="900" height="150"/></svg>'; }
        var g = '<svg class="mlp-plateau" viewBox="0 0 ' + COTE + ' ' + COTE + '" tabindex="0" role="application" aria-label="' + T.plateau + '"><image href="' + img + 'moulin-plateau.webp" width="' + COTE + '" height="' + COTE + '"/>';
        if (bouge && pris) g += '<g class="mlp-pris">' + pion(pris.i, pris.p, '') + '</g>';
        P.forEach(function (_, i) {
          var v = b[i], x = px(i).toFixed(1), y = py(i).toFixed(1), h = '';
          if (v) {
            var d = bouge && dernier && !dernier.pose && dernier.vers === i;
            h = d ? '<g class="' + (dernier.de >= 0 ? 'mlp-glisse' : 'mlp-pose') + '"' + (dernier.de >= 0 ? ' style="--dx:' + (px(dernier.de) - px(i)).toFixed(0) + 'px;--dy:' + (py(dernier.de) - py(i)).toFixed(0) + 'px"' : '') + '>' + pion(i, v, '') + '</g>' : pion(i, v, '');
          }
          if (cibles[i]) h += '<circle class="mlp-cible' + (s.aPoser[1] > 0 ? ' petite' : '') + '" cx="' + x + '" cy="' + y + '" r="' + (s.aPoser[1] > 0 ? 11 : 20) + '"/>';
          if (i === sel || (retrait && retrait.indexOf(i) >= 0) || (v === 2 && dernier && dernier.p === 2 && dernier.vers === i && s.trait === 1)) h += '<circle class="mlp-anneau' + (i === sel ? '' : retrait && retrait.indexOf(i) >= 0 ? ' prise' : ' dernier') + '" cx="' + x + '" cy="' + y + '" r="58"/>';
          if (clavier && i === curseur) h += '<rect class="mlp-curseur" x="' + (px(i) - 64).toFixed(1) + '" y="' + (py(i) - 64).toFixed(1) + '" width="128" height="128"/>';
          g += '<g class="mlp-pt' + (cibles[i] || i === sel || (retrait && retrait.indexOf(i) >= 0) || (v === 1 && !retrait && !s.aPoser[1] && s.trait === 1) ? ' actif' : '') + '" data-pt="' + i + '">' + h + '<circle class="mlp-zone" cx="' + x + '" cy="' + y + '" r="61"/></g>';
        });
        g += '</svg>';
        var etat = s.fini === 1 ? T.gagne : s.fini === 2 ? T.perdu : s.fini === 'nulle' ? T.nulle : retrait ? T.prendre : s.trait === 2 ? T.attente : s.aPoser[1] > 0 ? T.poser(s.aPoser[1]) : sel >= 0 ? (R.vole(s, 1) ? T.sauter : T.ou) : T.choisir;
        var bilan = api.lire('moulin-bilan', {})[niveau] || [0, 0, 0], avait = document.activeElement && document.activeElement.classList.contains('mlp-plateau');
        if (avait) dehors(function () { var z = document.querySelector('#minijeu .mlp-plateau, .mj-zone .mlp-plateau'); if (z) z.focus({ preventScroll: true }); });
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div><select class="mj-niveau" aria-label="' + T.adversaire + '">' +
          Object.keys(NIVEAUX).map(function (k) { return '<option value="' + k + '"' + (k === niveau ? ' selected' : '') + '>' + NIVEAUX[k].nom + '</option>'; }).join('') + '</select></div>' +
          '<p class="mlp-etat" aria-live="polite">' + etat + '</p>' + g +
          '<div class="mlp-pied"><span>' + T.bilan(bilan[0], bilan[1]) + '</span><button type="button" class="mj-neuf">' + (s.fini ? T.rejouer : T.recommencer) + '</button></div></div>';
      },
      clic: function (e) {
        var p = e.target.closest('[data-pt]'); if (p) { curseur = +p.dataset.pt; var k = clavier; clavier = false; return clicPoint(curseur) || k; }
        if (e.target.closest('.mj-neuf')) { nouveau(); return true; }
        return false;
      },
      touche: function (e) {
        var a = document.activeElement, ici = !a || a === document.body || (a.classList && a.classList.contains('mlp-plateau')); if (!ici || e.ctrlKey || e.altKey || e.metaKey) return false;
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (d) { e.preventDefault(); if (clavier) curseur = voisinVers(curseur, d[0], d[1]); clavier = true; return true; }
        if ((e.key === 'Enter' || e.key === ' ') && clavier) { e.preventDefault(); return clicPoint(curseur); }
        if (e.key === 'Escape' && sel >= 0) { e.preventDefault(); sel = -1; return true; }
        return false;
      },
      change: function (e) {
        if (!e.target.classList.contains('mj-niveau')) return false;
        niveau = e.target.value; api.ecrire('moulin-niveau', niveau); nouveau(); return true;
      },
      reprise: function () { tourOrdi(); }
    };
  } });
})(window.FOF = window.FOF || {});
