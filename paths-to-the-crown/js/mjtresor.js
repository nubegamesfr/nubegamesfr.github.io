/* Paths to the Crown - mini-jeu « Trésor » (façon 2048, v1.9.16).
   Une grille de 4 × 4 ; chaque poussée fait glisser toutes les pièces d'un côté, deux pièces de même
   valeur fusionnent en la pièce suivante : obole, denier, sou, gros, écu, florin, ducat, bourse,
   coffre, trésor, couronne. Une nouvelle pièce apparaît après chaque poussée. La partie s'arrête
   quand plus rien ne peut bouger. Flèches du clavier, boutons sous la grille, ou glisser la souris. */
(function (FOF) {
  'use strict';
  var N = 4;
  /* règles pures : la grille est un tableau de 16 rangs (0 vide, k = pièce de valeur 2^k) */
  var R = {};
  R.glisserLigne = function (l) {   // vers le début de la ligne ; renvoie [ligne, points]
    var v = l.filter(function (x) { return x; }), out = [], pts = 0;
    for (var i = 0; i < v.length; i++) {
      if (i + 1 < v.length && v[i] === v[i + 1]) { out.push(v[i] + 1); pts += Math.pow(2, v[i] + 1); i++; }
      else out.push(v[i]);
    }
    while (out.length < N) out.push(0);
    return [out, pts];
  };
  R.pousser = function (g, dir) {   // dir : 'g', 'd', 'h', 'b' ; renvoie {g, pts, bouge}
    var ng = g.slice(), pts = 0, bouge = false;
    for (var k = 0; k < N; k++) {
      var idx = [];
      for (var j = 0; j < N; j++) {
        if (dir === 'g') idx.push(k * N + j); else if (dir === 'd') idx.push(k * N + (N - 1 - j));
        else if (dir === 'h') idx.push(j * N + k); else idx.push((N - 1 - j) * N + k);
      }
      var r = R.glisserLigne(idx.map(function (i) { return g[i]; }));
      pts += r[1];
      idx.forEach(function (i, j) { if (ng[i] !== r[0][j]) bouge = true; ng[i] = r[0][j]; });
    }
    return { g: ng, pts: pts, bouge: bouge };
  };
  R.poser = function (g, alea) {
    alea = alea || Math.random;
    var libres = []; g.forEach(function (v, i) { if (!v) libres.push(i); });
    if (!libres.length) return g;
    var ng = g.slice(); ng[libres[Math.floor(alea() * libres.length)]] = alea() < 0.9 ? 1 : 2; return ng;
  };
  R.bloque = function (g) { return ['g', 'd', 'h', 'b'].every(function (d) { return !R.pousser(g, d).bouge; }); };
  FOF.TresorRegles = R;

  /* ce qui bouge pendant une poussée, pour l'animation : [départ, arrivée, pièce, fusionne] */
  R.trajets = function (g, dir) {
    var out = [];
    for (var k = 0; k < N; k++) {
      var idx = [], v = [], n = 0;
      for (var j = 0; j < N; j++) idx.push(dir === 'g' ? k * N + j : dir === 'd' ? k * N + N - 1 - j : dir === 'h' ? j * N + k : (N - 1 - j) * N + k);
      idx.forEach(function (i) { if (g[i]) v.push(i); });
      for (var i = 0; i < v.length; i++, n++) {
        if (i + 1 < v.length && g[v[i]] === g[v[i + 1]]) { out.push([v[i], idx[n], g[v[i]], true], [v[i + 1], idx[n], g[v[i]], true]); i++; }
        else out.push([v[i], idx[n], g[v[i]], false]);
      }
    }
    return out;
  };

  /* ---------- interface peinte (images : assets/minijeux, fabriquées par mini-jeux/sources/tresor_couches.py) ---------- */
  var T = {
    nom: 'Trésor (façon 2048)', titre: 'Trésor', but: 'Glissez pour réunir les pièces pareilles.', fini: 'Plus un geste possible.', couronne: 'La Couronne est à vous !', suite: 'Continuez.',
    grille: 'Grille du trésor. Flèches du clavier pour pousser.', vide: 'vide', g: 'Pousser à gauche', h: 'Pousser vers le haut', b: 'Pousser vers le bas', d: 'Pousser à droite',
    points: 'points', record: function (n) { return 'Votre record : ' + n + '.'; }, prochaine: 'Prochaine :', annuler: 'Annuler', rejouer: 'Rejouer', recommencer: 'Recommencer',
    regles: '<div class="mj-regle mj-r0"><i style="background-image:url(assets/minijeux/aide-tresor.webp)"></i><p>Glissez d’un côté : toutes les pièces y vont. Les flèches du clavier marchent aussi.</p></div><div class="mj-regle mj-r1"><i style="background-image:url(assets/minijeux/aide-tresor.webp)"></i><p>Deux pièces pareilles qui se touchent n’en font qu’une, qui vaut le double.</p></div><div class="mj-regle mj-r2"><i style="background-image:url(assets/minijeux/aide-tresor.webp)"></i><p>But : frapper la Couronne, 2048. Le coffre bloqué, c’est fini.</p></div>'
  };
  var DIRS = { ArrowLeft: 'g', ArrowRight: 'd', ArrowUp: 'h', ArrowDown: 'b' };
  var BORD = 92 / 1320 * 100, CASE = (100 - 2 * BORD) / 4, PIECE = CASE * 250 / 246;   // en pourcentage de l'image
  FOF.Minijeux.enregistrer({ id: 'tresor', nom: T.nom, regles: T.regles, ic: 'coins', creer: function (api) {
    var g, score, fini, couronne, avant, depart = null, anime = null;
    function garder() { api.ecrire('tresor-partie', fini ? null : { g: g, s: score, c: couronne, a: avant }); }
    function grilleOk(x) { return Array.isArray(x) && x.length === N * N && x.every(function (v) { return v % 1 === 0 && v >= 0 && v <= 17; }) && x.some(function (v) { return v; }); }
    function retrouver() {
      var v = api.lire('tresor-partie', null); if (!v || !grilleOk(v.g) || !(v.s >= 0) || R.bloque(v.g)) return false;
      g = v.g; score = +v.s; couronne = !!v.c; fini = false; avant = v.a && grilleOk(v.a.g) && v.a.s >= 0 ? { g: v.a.g, s: +v.a.s, c: !!v.a.c } : null; return true;
    }
    function nouveau() { g = R.poser(R.poser(new Array(N * N).fill(0))); score = 0; fini = false; couronne = false; avant = null; anime = null; garder(); api.debut('tresor'); }
    function pousser(d) {
      if (fini) return false;
      var r = R.pousser(g, d); if (!r.bouge) return false;
      anime = { t: R.trajets(g, d), neuve: -1 }; avant = { g: g, s: score, c: couronne };
      g = R.poser(r.g); score += r.pts; g.forEach(function (v, i) { if (v && !r.g[i]) anime.neuve = i; });
      if (!couronne && g.some(function (v) { return v >= 11; })) { couronne = true; api.son('flag'); }
      if (R.bloque(g)) { fini = true; api.record('tresor-score', score, false); api.record('tresor-piece', Math.max.apply(null, g), false); api.son('page'); api.finie('tresor', { score: score }); }
      else api.son(!r.pts ? 'glisser' : r.pts >= 128 ? 'gros' : 'fondre');
      garder(); return true;
    }
    function annuler() { if (!avant) return false; g = avant.g; score = avant.s; couronne = avant.c; avant = null; fini = false; anime = null; api.son('tap'); garder(); return true; }
    function piece(i, v, cls, de) {
      var k = Math.min(v, 13) - 1, st = 'left:' + (BORD + i % N * CASE - 2 / 246 * CASE).toFixed(3) + '%;top:' + (BORD + Math.floor(i / N) * CASE - 2 / 246 * CASE).toFixed(3) + '%;width:' + PIECE.toFixed(3) + '%;background-position:' + (k % 4 * 100 / 3).toFixed(3) + '% ' + (Math.floor(k / 4) * 100 / 3).toFixed(3) + '%';
      if (de !== undefined && de !== i) { st += ';--dx:' + ((de % N - i % N) * 98.4) + '%;--dy:' + ((Math.floor(de / N) - Math.floor(i / N)) * 98.4) + '%'; cls += ' va'; }
      return '<i class="trp-p' + cls + '" style="' + st + '"></i>';
    }
    // dès que le doigt a assez glissé, on pousse : pas besoin d'attendre qu'il se lève
    document.addEventListener('pointermove', function (e) {
      if (!depart || e.pointerId !== depart[2] || !api.visible()) return; var dx = e.clientX - depart[0], dy = e.clientY - depart[1];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; depart = null;
      if (pousser(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'd' : 'g') : (dy > 0 ? 'b' : 'h'))) api.rendre();
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { depart = null; }); });

    document.addEventListener('touchstart', function (e) { var b = e.target.closest && e.target.closest('.trp'); if (b && !e.target.closest('button') && e.cancelable) e.preventDefault(); }, { passive: false });   // un glissé rapide n'avale pas l'appui suivant
    if (!retrouver()) nouveau();
    return {
      html: function () {
        var h = '', a = anime && FOF.animOn !== false ? anime : null, ici = document.activeElement, sel = ici && ici.closest && ici.closest('.trp') ? (ici.dataset.dir ? '[data-dir="' + ici.dataset.dir + '"]' : '') : null; anime = null;
        if (sel !== null) Promise.resolve().then(function () { var z = document.querySelector('.trp' + (sel ? ' ' + sel : '')); if (z) z.focus({ preventScroll: true }); });
        if (a) {
          var nees = {}; a.t.forEach(function (m) { if (m[3]) { nees[m[1]] = 1; h += piece(m[1], m[2], ' part', m[0]); } else h += piece(m[1], m[2], '', m[0]); });
          g.forEach(function (v, i) { if (nees[i]) h += piece(i, v, ' unie'); else if (i === a.neuve) h += piece(i, v, ' neuve'); });
        } else g.forEach(function (v, i) { if (v) h += piece(i, v, ''); });
        var lignes = [0, 1, 2, 3].map(function (l) { return g.slice(l * N, l * N + N).map(function (v) { return v ? Math.pow(2, v) : T.vide; }).join(', '); }).join(' ; ');
        var best = Math.max(api.meilleur('tresor-score') || 0, score), max = Math.max.apply(null, g);
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div><span class="trp-score" title="' + T.record(best) + '"><b>' + score + '</b> ' + T.points + '</span></div>' +
          '<p class="mlp-etat" aria-live="polite">' + (fini ? '<b>' + T.fini + '</b> ' + T.record(best) : max >= 11 ? '<b>' + T.couronne + '</b> ' + T.suite : T.but) + '</p>' +
          '<div class="mlp-plateau trp" tabindex="0" role="application" aria-label="' + T.grille + ' ' + lignes + '">' + h +
          [['g', T.g], ['h', T.h], ['b', T.b], ['d', T.d]].map(function (f) { return '<button type="button" class="trp-bord ' + f[0] + '" data-dir="' + f[0] + '" aria-label="' + f[1] + '" title="' + f[1] + '"></button>'; }).join('') + '</div>' +
          '<div class="mlp-pied"><span>' + T.prochaine + ' ' + Math.pow(2, max + 1) + '</span><span class="trp-actions"><button type="button" class="trp-annuler"' + (avant ? '' : ' disabled') + '>' + T.annuler + '</button><button type="button" class="mj-neuf">' + (fini ? T.rejouer : T.recommencer) + '</button></span></div></div>';
      },
      clic: function (e) {
        var b = e.target.closest('[data-dir]'); if (b) return pousser(b.dataset.dir);
        if (e.target.closest('.trp-annuler')) return annuler();
        if (e.target.closest('.mj-neuf')) { nouveau(); return true; }
        return false;
      },
      touche: function (e) {
        var a = document.activeElement; if ((a && a !== document.body && !a.closest('.trp')) || e.ctrlKey || e.altKey || e.metaKey) return false;
        var d = DIRS[e.key]; if (d) { e.preventDefault(); return pousser(d); }
        if (e.key === 'Backspace' && a && a !== document.body) { e.preventDefault(); return annuler(); }
        return false;
      },
      appui: function (e) { if (e.target.closest('.trp') && !(e.button > 0)) depart = [e.clientX, e.clientY, e.pointerId]; return false; }
    };
  } });
})(window.FOF = window.FOF || {});
