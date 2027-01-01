/* Paths to the Crown - mini-jeu « Chausse-trapes » (démineur), version peinte.
   Un pré semé de chausse-trapes : on fauche les parcelles, les chiffres disent combien de pièges les touchent,
   on plante une bannière là où l'on soupçonne un piège. Sept parcelles de large, pour le doigt.
   Chaque pré est vérifié avant d'être donné : il se traverse par la seule logique, sans deviner. */
(function (FOF) {
  'use strict';
  var T = {
    n1: 'Écuyer', n2: 'Chevalier', n3: 'Seigneur', difficulte: 'Difficulté', rejouer: 'Rejouer', recommencer: 'Recommencer',
    nom: 'Chausse-trapes (démineur)', titre: 'Chausse-trapes', pre: 'Pré de {c} parcelles sur {l}. Flèches pour se déplacer, Entrée pour faucher, Espace pour planter une bannière.', banniere: 'Bannière',
    debut: 'Fauchez une parcelle pour commencer.', but: 'Traversez le pré sans marcher sur un piège.', planter: 'Touchez les parcelles à marquer.', perdu: 'Pris au piège.', record: 'C’est votre record !',
    gagne: function (t) { return 'Pré traversé en ' + t + '.'; }, meilleur: function (t) { return 'Votre record : ' + t + '.'; }, reste: function (n) { return n + (n > 1 ? ' pièges à marquer' : ' piège à marquer'); },
    parcelle: function (r, c) { return 'Rang ' + r + ', colonne ' + c + ' : '; }, piege: 'piège.', avecBanniere: 'bannière.', herbe: 'herbe.', autour: function (n) { return n ? n + (n > 1 ? ' pièges autour.' : ' piège autour.') : 'rien autour.'; },
    regles: '<div class="mj-regle mj-r0"><i style="background-image:url(assets/minijeux/aide-chausse.webp)"></i><p>L’herbe cache des pièges. Le chiffre dit combien il y en a autour de la parcelle.</p></div><div class="mj-regle mj-r1"><i style="background-image:url(assets/minijeux/aide-chausse.webp)"></i><p>Vous devinez un piège ? Plantez une bannière : appui long, clic droit ou bouton Bannière.</p></div><div class="mj-regle mj-r2"><i style="background-image:url(assets/minijeux/aide-chausse.webp)"></i><p>Fauchez tout ce qui est sans piège, et c’est gagné.</p></div>'
  };
  // un pré par niveau : c colonnes, l lignes, p pièges ; b = nombre de coups nécessaires au minimum, pour que deux prés du même niveau se valent
  var NIVEAUX = { ecuyer: { nom: T.n1, c: 7, l: 7, p: 7, b: [9, 12] }, chevalier: { nom: T.n2, c: 9, l: 9, p: 13, b: [19, 23] }, seigneur: { nom: T.n3, c: 13, l: 9, p: 24, b: [36, 41] } };
  var VOISINS = {};   // rangés par nombre de parcelles : 49, 81 ou 117
  Object.keys(NIVEAUX).forEach(function (k) { var L = NIVEAUX[k].c, N = L * NIVEAUX[k].l, V = []; for (var q = 0; q < N; q++) { V.push([]); for (var w = 0; w < N; w++) if (w !== q && Math.abs(w % L - q % L) < 2 && Math.abs(Math.floor(w / L) - Math.floor(q / L)) < 2) V[q].push(w); } VOISINS[N] = V; });
  /* règles pures : p = liste des parcelles (1 piège), vu et ban = listes de même longueur (0 ou 1) */
  var R = { voisins: VOISINS[49], tous: VOISINS, niveaux: NIVEAUX };
  R.nombre = function (p, i) { return VOISINS[p.length][i].reduce(function (s, v) { return s + p[v]; }, 0); };
  R.ouvrir = function (p, vu, i, ban) { var V = VOISINS[p.length], pile = [i], ouvertes = []; while (pile.length) { var k = pile.pop(); if (vu[k] || (ban && ban[k])) continue; vu[k] = 1; ouvertes.push(k); if (!p[k] && !R.nombre(p, k)) V[k].forEach(function (v) { if (!vu[v]) pile.push(v); }); } return ouvertes; };
  // un joueur qui ne devine jamais arrive-t-il au bout ?
  R.logique = function (p, depart) {
    var N = p.length, V = VOISINS[N], vu = new Array(N).fill(0), sur = {}, bouge = true, reste = N - p.reduce(function (a, b) { return a + b; }, 0); R.ouvrir(p, vu, depart);
    while (bouge) {
      bouge = false; var c = [];
      for (var i = 0; i < N; i++) if (vu[i]) { var inc = V[i].filter(function (v) { return !vu[v] && !sur[v]; }), n = R.nombre(p, i) - V[i].filter(function (v) { return sur[v]; }).length; if (inc.length) c.push([inc, n]); }
      var faire = function (cases, n) { if (n === 0) { cases.forEach(function (v) { R.ouvrir(p, vu, v); }); return true; } if (n === cases.length) { cases.forEach(function (v) { sur[v] = 1; }); return true; } return false; };
      for (i = 0; i < c.length && !bouge; i++) if (faire(c[i][0], c[i][1])) bouge = true;
      for (i = 0; i < c.length && !bouge; i++) for (var j = 0; j < c.length && !bouge; j++) { if (i === j || c[i][0].length >= c[j][0].length || !c[i][0].every(function (v) { return c[j][0].indexOf(v) >= 0; })) continue; if (faire(c[j][0].filter(function (v) { return c[i][0].indexOf(v) < 0; }), c[j][1] - c[i][1])) bouge = true; }
    }
    return vu.reduce(function (a, b) { return a + b; }, 0) === reste;
  };
  // le nombre de coups nécessaires au minimum : une clairière s'ouvre d'un coup, le reste parcelle par parcelle
  R.coups = function (p) {
    var vu = new Array(p.length).fill(0), n = 0;
    p.forEach(function (x, i) { if (!x && !vu[i] && !R.nombre(p, i)) { n++; R.ouvrir(p, vu, i); } }); p.forEach(function (x, i) { if (!x && !vu[i]) n++; }); return n;
  };
  // les pièges sont posés au premier coup, jamais sur la parcelle fauchée ni autour d'elle ; on ne garde qu'un pré sans devinette et de la bonne difficulté
  R.semer = function (nv, i, alea) {
    alea = alea || Math.random; var N = nv.c * nv.l, V = VOISINS[N], libres = [], p, bon = null; for (var k = 0; k < N; k++) if (k !== i && V[i].indexOf(k) < 0) libres.push(k);
    for (var t = 0; t < 2000; t++) {
      var l = libres.slice(); p = new Array(N).fill(0); for (k = 0; k < nv.p; k++) p[l.splice(Math.floor(alea() * l.length), 1)[0]] = 1;
      var n = R.coups(p), juste = n >= nv.b[0] && n <= nv.b[1]; if ((juste || (!bon && t > 300)) && R.logique(p, i)) { if (juste) return p; bon = p; }
    }
    return bon || p;
  };
  FOF.ChausseRegles = R;

  FOF.Minijeux.enregistrer({ id: 'chausse', nom: T.nom, regles: T.regles, ic: 'trap', creer: function (api) {
    var niveau = api.lire('chausse-niveau', 'ecuyer'); if (!NIVEAUX[niveau]) niveau = 'ecuyer';
    var L, H, N, V, debout = window.matchMedia ? window.matchMedia('(max-width: 620px)') : { matches: false };   // sur téléphone, le même pré est montré debout
    function mesurer() { L = NIVEAUX[niveau].c; H = NIVEAUX[niveau].l; N = L * H; V = VOISINS[N]; curseur = Math.floor(N / 2); }
    function tourne() { return debout.matches && L !== H; }
    function ou(i) { var x = i % L, y = Math.floor(i / L); return tourne() ? [y, x] : [x, y]; }   // colonne et ligne à l'écran
    function numero(x, y) { var t = tourne(); return x < 0 || y < 0 || x >= (t ? H : L) || y >= (t ? L : H) ? -1 : t ? x * L + y : y * L + x; }
    var p, vu, ban, fini, fatal, mode = false, chrono = api.chrono(), neuves = [], origine = 0, plantee = -1, curseur = 24, clavier = false, appuye = null, long = false, tactile = false;
    function garder() { api.ecrire('chausse-partie', fini || !p ? null : { n: niveau, p: p.join(''), v: vu.join(''), b: ban.join(''), t: chrono.ms() }); }
    function retrouver() {
      var s = api.lire('chausse-partie', null), ok = function (x) { return typeof x === 'string' && /^[01]+$/.test(x) && x.length === NIVEAUX[s.n].c * NIVEAUX[s.n].l; }; if (!s || !NIVEAUX[s.n] || !ok(s.p) || !ok(s.v) || !ok(s.b)) return false;
      var d = function (x) { return x.split('').map(Number); }; p = d(s.p); vu = d(s.v); ban = d(s.b); if (p.some(function (x, i) { return x && vu[i]; })) return false;
      niveau = s.n; mesurer(); fini = null; fatal = -1; chrono.demarrer(); chrono.ecoule = Math.max(0, +s.t || 0); return true;
    }
    function nouveau() { mesurer(); p = null; vu = new Array(N).fill(0); ban = new Array(N).fill(0); fini = null; fatal = -1; neuves = []; mode = false; chrono.remise(); garder(); api.debut('chausse'); }
    function faucher(i) {
      if (vu[i] || ban[i]) return; if (!p) { p = R.semer(NIVEAUX[niveau], i); chrono.demarrer(); }
      if (p[i]) { fatal = i; fin(false); return; }
      neuves = neuves.concat(R.ouvrir(p, vu, i, ban));
      if (vu.reduce(function (a, b) { return a + b; }, 0) === N - NIVEAUX[niveau].p) fin(true);
    }
    function fin(gagne) { chrono.arreter(); fini = gagne ? { rec: api.record('chausse8-' + niveau, chrono.ms(), true) } : { perdu: true }; if (!gagne) p.forEach(function (x, i) { if (x && !vu[i]) { vu[i] = 1; neuves.push(i); } }); api.son(gagne ? 'flag' : 'bad'); api.finie('chausse', { score: gagne ? chrono.ms() : null, gagne: !!gagne, niveau: niveau, record: !!fini.rec }); }
    function agir(i, banniere) {
      if (fini) return false; neuves = []; origine = i; plantee = -1;
      if (banniere) { if (vu[i]) return false; ban[i] = 1 - ban[i]; if (ban[i]) { plantee = i; api.son('mallet'); } else api.son('oter'); }
      else if (vu[i]) { var n = R.nombre(p, i); if (!n || V[i].filter(function (v) { return ban[v]; }).length !== n) return false; V[i].forEach(function (v) { if (!fini) faucher(v); }); if (!neuves.length) return false; }
      else { if (ban[i]) return false; faucher(i); }
      if (neuves.length && !fini) api.son('tap'); garder(); return true;
    }
    function dit(i) { return T.parcelle(ou(i)[1] + 1, ou(i)[0] + 1) + (vu[i] ? (p[i] ? T.piege : T.autour(R.nombre(p, i))) : ban[i] ? T.avecBanniere : T.herbe); }
    if (!retrouver()) nouveau();
    return {
      temps: function () { return chrono.ms(); }, pause: function () { chrono.pause(); garder(); }, reprise: function () { chrono.reprise(); },
      html: function () {
        var h = '', bouge = FOF.animOn !== false, C = tourne() ? H : L, K = N / C, pose = function (i) { var q = ou(i); return 'left:' + (q[0] * 100 / C) + '%;top:' + (q[1] * 100 / K) + '%'; }, z = function (i) { return (i * 5 + Math.floor(i / L) * 3) % 8; };
        var gazon = function (i, c, st) { return '<i class="chp-h' + ((i % L + Math.floor(i / L)) % 2 ? ' imp' : '') + (c || '') + '" style="' + pose(i) + ';background-position:' + (z(i) % 4 * 100 / 3) + '% ' + (z(i) > 3 ? 100 : 0) + '%' + (st || '') + '"></i>'; };
        for (var i = 0; i < N; i++) {
          if (!vu[i]) h += gazon(i); else { if (p[i]) h += '<i class="chp-t' + (i === fatal || (fatal >= 0 && ban[i]) ? '' : ' autre') + '" style="' + pose(i) + '"></i>'; else { var n = R.nombre(p, i); if (n) h += '<b class="chp-n n' + Math.min(n, 4) + '" style="' + pose(i) + '">' + n + '</b>'; } }
        }
        if (fatal >= 0) h += '<i class="chp-t fatal" style="' + pose(fatal) + '"></i>';
        ban.forEach(function (b, k) { if (b) h += '<i class="chp-b' + (k === plantee && bouge ? ' neuve' : '') + (fini && fini.perdu && !p[k] ? ' faux' : '') + '" style="' + pose(k) + '"></i>'; });
        if (bouge) neuves.forEach(function (k) { var d = Math.max(Math.abs(k % L - origine % L), Math.abs(Math.floor(k / L) - Math.floor(origine / L))); h += gazon(k, ' fauche', ';animation-delay:' + d * 45 + 'ms'); }); neuves = []; plantee = -1;
        if (clavier) h += '<i class="chp-c" style="' + pose(curseur) + '"></i>';
        var ici = document.activeElement, avait = ici && ici.classList && ici.classList.contains('chp'); if (avait) Promise.resolve().then(function () { var c = document.querySelector('.chp'); if (c) c.focus({ preventScroll: true }); });
        var rec = api.meilleur('chausse8-' + niveau), reste = NIVEAUX[niveau].p - ban.reduce(function (a, b) { return a + b; }, 0);
        var etat = fini ? (fini.perdu ? '<b>' + T.perdu + '</b>' : '<b>' + T.gagne(api.duree(chrono.ms())) + '</b> ' + (fini.rec ? T.record : T.meilleur(api.duree(rec)))) : mode ? T.planter : !p ? T.debut : T.but;
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div><select class="mj-niveau" aria-label="' + T.difficulte + '">' + Object.keys(NIVEAUX).map(function (k) { return '<option value="' + k + '"' + (k === niveau ? ' selected' : '') + '>' + NIVEAUX[k].nom + '</option>'; }).join('') + '</select></div>' +
          '<p class="mlp-etat" aria-live="polite">' + (clavier && !fini ? dit(curseur) : etat) + '</p><div class="mlp-plateau chp chp-' + niveau + '" style="--c:' + C + ';--l:' + K + '" tabindex="0" role="application" aria-label="' + T.pre.replace('{c}', C).replace('{l}', K) + '">' + h + '</div>' +
          '<div class="mlp-pied"><span>' + (fini ? '' : T.reste(Math.max(0, reste))) + '</span><span class="trp-actions">' + (fini ? '' : '<button type="button" class="chp-mode" aria-pressed="' + mode + '">' + T.banniere + '</button>') + '<button type="button" class="mj-neuf">' + (fini ? T.rejouer : T.recommencer) + '</button></span></div></div>';
      },
      appui: function (e) {
        long = false; tactile = e.pointerType !== 'mouse'; var i = lieu(e); clearTimeout(appuye); if (i < 0 || !tactile || fini) return false;
        // appui long au doigt : plante une bannière sans passer par le bouton
        var x = e.clientX, y = e.clientY; appuye = setTimeout(function () { appuye = null; long = true; if (agir(i, true)) { clavier = false; api.rendre(); } }, 420);
        var annule = function (m) { if (m.type === 'pointermove' && Math.hypot(m.clientX - x, m.clientY - y) < 12) return; clearTimeout(appuye); ['pointermove', 'pointerup', 'pointercancel'].forEach(function (n) { document.removeEventListener(n, annule); }); };
        ['pointermove', 'pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, annule); }); return false;
      },
      clic: function (e) {
        if (e.target.closest('.mj-neuf')) { nouveau(); return true; } if (e.target.closest('.chp-mode')) { mode = !mode; return true; }
        var i = lieu(e); if (i < 0 || long) { long = false; return false; } curseur = i; var k = clavier; clavier = false; return agir(i, mode) || k;
      },
      clicDroit: function (e) { var i = lieu(e); return i >= 0 && !tactile ? agir(i, true) : false; },
      touche: function (e) {
        var a = document.activeElement; if (!a || !a.classList.contains('chp') || e.ctrlKey || e.altKey || e.metaKey) return false;
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (d) { e.preventDefault(); if (clavier) { var q = ou(curseur), va = numero(q[0] + d[0], q[1] + d[1]); if (va >= 0) curseur = va; } clavier = true; return true; }
        if (e.key === 'Enter' && clavier) { e.preventDefault(); if (fini) { nouveau(); return true; } return agir(curseur, mode); }
        if (e.key === ' ' && clavier) { e.preventDefault(); return agir(curseur, true); } return false;
      },
      change: function (e) { if (!e.target.classList.contains('mj-niveau')) return false; niveau = e.target.value; api.ecrire('chausse-niveau', niveau); nouveau(); return true; }
    };
    function lieu(e) { var z = e.target.closest('.chp'); if (!z) return -1; var r = z.getBoundingClientRect(), C = tourne() ? H : L; return numero(Math.floor((e.clientX - r.left) / r.width * C), Math.floor((e.clientY - r.top) / r.height * (N / C))); }
  } });
})(window.FOF = window.FOF || {});
