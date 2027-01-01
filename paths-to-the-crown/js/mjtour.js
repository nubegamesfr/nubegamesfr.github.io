/* Paths to the Crown - mini-jeu « La Tour ».
   Une tour de cartes à démonter avec deux tas et une place de réserve : on pose une carte découverte si elle vaut un de plus ou un de moins que celle d'un tas.
   Le Roi et le 1 se suivent. La pioche recouvre les deux tas. Chaque tour est vérifiée avant d'être donnée : elle peut toujours être démontée. */
(function (FOF) {
  'use strict';
  var T = {
    n1: 'Écuyer', n2: 'Chevalier', n3: 'Seigneur', difficulte: 'Difficulté', rejouer: 'Rejouer', recommencer: 'Recommencer',
    nom: 'La Tour (réussite)', titre: 'La Tour', table: 'Tour de cartes, deux tas et une réserve. Flèches pour choisir une carte, Entrée pour jouer, R pour la réserve, Espace pour piocher.', signes: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'C', 'R'],
    noms: ['un 1', 'un 2', 'un 3', 'un 4', 'un 5', 'un 6', 'un 7', 'un 8', 'un 9', 'un 10', 'un Valet', 'un Cavalier', 'un Roi'], rangs: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valet', 'Cavalier', 'Roi'], de: ['de coupe', 'de denier', 'd’épée', 'de bâton'],
    but: 'Posez une carte voisine sur un tas.', piochez: 'Rien ne va : réserve ou pioche.', dernier: 'Plus de pioche. Reste la réserve.', lequel: 'Sur quel tas ? Touchez-le.', montrer: 'Aucun tas ne va : touchez la réserve.', ranger: 'Touchez la carte à mettre en réserve.', reserve: 'Réserve', serie: function (n) { return '<b>' + n + ' cartes d’affilée !</b>'; }, gagne: 'La tour est à terre !', perdu: function (n) { return 'Il reste ' + n + (n > 1 ? ' cartes.' : ' carte.'); }, bilan: function (v, n) { return v + (v > 1 ? ' tours démontées sur ' : ' tour démontée sur ') + n + '.'; },
    pioche: function (n) { return 'Pioche : ' + n; }, annuler: 'Annuler', surPioche: function (n) { return 'Pioche, ' + n + '. '; }, surTas: function (a, b) { return 'Tas : ' + a + ', ' + b + '.'; },
    regles: '<div class="mj-regle mj-r0"><i style="background-image:url(assets/minijeux/aide-tour.webp)"></i><p>Prenez une carte qui vaut un de plus ou un de moins que celle d’un tas. Le Roi et le 1 se suivent.</p></div><div class="mj-regle mj-r1"><i style="background-image:url(assets/minijeux/aide-tour.webp)"></i><p>La réserve garde une carte pour plus tard : touchez-la, puis touchez la carte.</p></div><div class="mj-regle mj-r2"><i style="background-image:url(assets/minijeux/aide-tour.webp)"></i><p>Rien ne va ? La pioche change les deux tas. Démontez toute la tour pour gagner.</p></div>'
  };
  var NIVEAUX = { ecuyer: { nom: T.n1, r: 5, p: 8 }, chevalier: { nom: T.n2, r: 6, p: 8 }, seigneur: { nom: T.n3, r: 7, p: 8 } }, RES = 2;
  /* règles pures : une carte est un nombre de 0 à 51 (rang = reste par 13, couleur = quotient).
     Un coup : -1 = piocher ; i * 3 + d = carte i de la tour vers le tas d (0 ou 1) ou la réserve (2) ; 900 + d = la réserve vers le tas d. */
  var R = {};
  R.suit = function (a, b) { var d = Math.abs(a % 13 - b % 13); return d === 1 || d === 12; };
  R.rang = function (i) { var r = 0; while (i > r) { i -= r + 1; r++; } return [r, i]; };   // étage et place d'une carte de la tour
  R.dessus = function (i, n) { var q = R.rang(i); return q[0] === n - 1 ? [] : [i + q[0] + 1, i + q[0] + 2]; };
  R.libre = function (ote, i, n) { return !ote[i] && R.dessus(i, n).every(function (k) { return ote[k]; }); };
  // cherche une suite de coups qui démonte tout, en s'arrêtant après « budget » positions ; renvoie la suite, ou null
  R.solution = function (t, pioche, n, budget) {
    var N = t.length, plein = Math.pow(2, N) - 1, vu = {}, reste = budget || 20000, suite = [], D = t.map(function (_, i) { return R.dessus(i, n).reduce(function (a, k) { return a | 1 << k; }, 0); }), q = pioche.length;
    function va(m, a, b, v, k) {
      if (m === plein) return true; if (reste-- < 0) return false; var x = a % 13, y = b % 13, c = m + ',' + Math.min(x, y) + ',' + Math.max(x, y) + ',' + (v < 0 ? -1 : v % 13) + ',' + k; if (vu[c]) return false; vu[c] = 1; var i, L = [];
      for (i = 0; i < N; i++) if (!(m >> i & 1) && (m & D[i]) === D[i]) L.push(i);
      for (i = L.length - 1; i >= 0; i--) { if (R.suit(t[L[i]], a)) { suite.push(L[i] * 3); if (va(m | 1 << L[i], t[L[i]], b, v, k)) return true; suite.pop(); } if (R.suit(t[L[i]], b)) { suite.push(L[i] * 3 + 1); if (va(m | 1 << L[i], a, t[L[i]], v, k)) return true; suite.pop(); } }
      if (v >= 0) { if (R.suit(v, a)) { suite.push(900); if (va(m, v, b, -1, k)) return true; suite.pop(); } if (R.suit(v, b)) { suite.push(901); if (va(m, a, v, -1, k)) return true; suite.pop(); } }
      else for (i = 0; i < L.length; i++) { suite.push(L[i] * 3 + 2); if (va(m | 1 << L[i], a, b, t[L[i]], k)) return true; suite.pop(); }
      if (k >= 2) { suite.push(-1); if (va(m, pioche[k - 1], pioche[k - 2], v, k - 2)) return true; suite.pop(); } return false;
    }
    return va(0, pioche[q - 1], pioche[q - 2], -1, q - 2) ? suite : null;
  };
  R.donne = function (n, p, alea) {
    alea = alea || Math.random; var k = n * (n + 1) / 2, j, t, pi, e, i;
    for (e = 0; e < 60; e++) { j = []; for (i = 0; i < 52; i++) j.push(i); for (i = 51; i > 0; i--) { var q = Math.floor(alea() * (i + 1)), z = j[i]; j[i] = j[q]; j[q] = z; } t = j.slice(0, k); pi = j.slice(k, k + 2 * p + 2); if (R.solution(t, pi, n, 4000)) break; }
    return { t: t, p: pi, sur: e < 60 };
  };
  FOF.TourRegles = R;
  if (FOF.PEINTES && !FOF.PEINTES.noms.tour) FOF.PEINTES.noms.tour = 'fort';

  FOF.Minijeux.enregistrer({ id: 'tour', nom: T.nom, regles: T.regles, ic: 'tour', creer: function (api) {
    var niveau = api.lire('tour-niveau', 'ecuyer'); if (!NIVEAUX[niveau]) niveau = 'ecuyer';
    var t, p, h, ote, tas, res, reste, serie, fini, n, anime = null, choix = null, arme = false, clavier = false, curseur = null;   // choix : carte touchée qui attend sa place (numéro, ou 'r')
    function depart() { ote = t.map(function () { return 0; }); reste = p.slice(); tas = [[reste.pop()], [reste.pop()]]; res = -1; serie = 0; }
    function appliquer(c) { if (c < 0) { tas[0].push(reste.pop()); tas[1].push(reste.pop()); serie = 0; } else if (c >= 900) { tas[c - 900].push(res); res = -1; } else { var i = Math.floor(c / 3), d = c % 3; ote[i] = 1; if (d === RES) res = t[i]; else { tas[d].push(t[i]); serie++; } } }
    function permis(c) { if (c === -1) return reste.length >= 2; if (c === 900 || c === 901) return res >= 0 && R.suit(res, haut(c - 900)); if (!(c >= 0 && c < t.length * 3) || c % 1) return false; var i = Math.floor(c / 3); return R.libre(ote, i, n) && (c % 3 === RES ? res < 0 : R.suit(t[i], haut(c % 3))); }
    function haut(d) { return tas[d][tas[d].length - 1]; } function valeur(q) { return q === 'r' ? res : t[q]; } function coup(q, d) { return q === 'r' ? 900 + d : q * 3 + d; }
    function places(q) { return (q === 'r' ? [0, 1] : [0, 1, RES]).filter(function (d) { return permis(coup(q, d)); }); } function surTas(q) { return places(q).filter(function (d) { return d !== RES; }); }
    function libres() { return t.map(function (_, i) { return i; }).filter(function (i) { return R.libre(ote, i, n); }); } function jouables() { return libres().filter(function (i) { return surTas(i).length; }); }
    function garder() { api.ecrire('tour2-partie', fini ? null : { n: niveau, t: t, p: p, h: h }); }
    function retrouver() {
      var s = api.lire('tour2-partie', null); if (!s || !NIVEAUX[s.n] || !Array.isArray(s.t) || !Array.isArray(s.p) || !Array.isArray(s.h)) return false; n = NIVEAUX[s.n].r; var tout = s.t.concat(s.p);
      if (s.t.length !== n * (n + 1) / 2 || s.p.length !== 2 * NIVEAUX[s.n].p + 2 || !tout.every(function (c, i) { return c % 1 === 0 && c >= 0 && c < 52 && tout.indexOf(c) === i; })) return false;
      niveau = s.n; t = s.t; p = s.p; h = []; depart(); for (var i = 0; i < s.h.length; i++) { if (!permis(s.h[i])) return false; h.push(s.h[i]); appliquer(s.h[i]); } fini = false; return true;
    }
    function nouveau() { n = NIVEAUX[niveau].r; var d = R.donne(n, NIVEAUX[niveau].p); t = d.t; p = d.p; h = []; fini = false; choix = null; arme = false; curseur = null; anime = { donne: true }; depart(); garder(); api.debut('tour'); }
    function bilan() { var b = api.lire('tour2-bilan', {})[niveau]; return Array.isArray(b) ? b : [0, 0]; }
    function bloque() {   // plus rien à piocher, à poser, ni à découvrir en rangeant une carte
      if (reste.length || jouables().length || (res >= 0 && surTas('r').length)) return false; if (res >= 0) return true;
      if (ote.filter(function (x) { return !x; }).length === 1) return false; return !libres().some(function (i) { var o = ote.slice(); o[i] = 1; return t.some(function (c, k) { return !ote[k] && k !== i && !R.libre(ote, k, n) && R.libre(o, k, n); }); });
    }
    function finir() {
      var gagne = ote.every(Boolean); if (!gagne && !bloque()) return; fini = gagne ? 'gagne' : 'perdu';
      var b = api.lire('tour2-bilan', {}), v = bilan(); v[0] += gagne ? 1 : 0; v[1]++; b[niveau] = v; api.ecrire('tour2-bilan', b); api.son(gagne ? 'flag' : 'page'); api.finie('tour', { score: ote.filter(Boolean).length, gagne: gagne, niveau: niveau });
    }
    function position(q) { return q === 'r' ? [X(0), Y0()] : xy(q); }
    function jouer(q, d) {
      var c = coup(q, d); if (fini || !permis(c)) return false; var o = position(q), avant = libres(), s0 = serie; h.push(c); appliquer(c); choix = null; arme = false;
      anime = { de: o, vers: d, vues: libres().filter(function (i) { return avant.indexOf(i) < 0; }) }; api.son(d === RES ? 'reserve' : serie > s0 && serie >= 5 ? 'coin' : 'card'); if (serie > s0 && serie > 2) api.record('tour-serie', serie, false); finir(); garder(); return true;
    }
    function refus(q) { var c = document.querySelector('.tou [data-to="' + q + '"]'); if (c) { c.classList.remove('non'); void c.offsetWidth; c.classList.add('non'); } return false; }
    // toucher une carte : elle part seule s'il n'y a qu'un tas possible, sinon elle attend qu'on montre sa place
    function toucher(q) {
      if (fini || (q !== 'r' && !R.libre(ote, q, n))) return false; if (arme && q !== 'r') return jouer(q, RES); if (choix === q) { choix = null; return true; }
      var l = surTas(q); if (l.length === 1) return jouer(q, l[0]); if (!places(q).length) { if (choix !== null) { choix = null; return true; } return refus(q); } choix = q; arme = false; api.son('tap'); return true;
    }
    function place(d) {
      if (fini) return false; if (choix !== null) { if (jouer(choix, d)) return true; choix = null; return d === RES && res >= 0 ? toucher('r') : true; }
      if (d === RES) { if (res >= 0) return toucher('r'); arme = !arme; api.son('reserve'); return true; } return false;
    }
    function piocher() { if (fini || !permis(-1)) return false; h.push(-1); appliquer(-1); choix = null; arme = false; anime = { pioche: true }; api.son('pioche'); finir(); garder(); return true; }
    function annuler() { if (!h.length || fini) return false; h.pop(); depart(); h.forEach(appliquer); anime = null; choix = null; arme = false; api.son('tap'); garder(); return true; }
    function nomme(c) { return T.rangs[c % 13] + ' ' + T.de[Math.floor(c / 13)]; }
    var P; function X(k) { return 50 + [-29.5, -10.5, 9.5, 28.5][k]; } function Y0() { return Math.min(73.5, 92.5 - 85 / n * 0.93 * 1.4); }
    function xy(i) { P = 85 / n; var q = R.rang(i), dy = (71.5 - 8.5 - P * 0.93 * 1.4) / (n - 1); return [50 + (q[1] - q[0] / 2) * P, 8.5 + q[0] * dy]; }
    function ligne(bas) { return bas ? (res >= 0 ? ['r'] : []).concat(reste.length ? ['p'] : []) : libres().sort(function (x, y) { x = R.rang(x); y = R.rang(y); return (x[1] - x[0] / 2) - (y[1] - y[0] / 2); }); }
    if (!retrouver()) nouveau();
    return {
      html: function () {
        P = 85 / n; var a = anime && FOF.animOn !== false ? anime : {}, s = '', W = P * 0.93 * 280 / 250, H = W * 380 / 280, J = fini ? [] : jouables(), ici = document.activeElement, avait = ici && ici.classList && ici.classList.contains('tou'); anime = null;
        if (avait) Promise.resolve().then(function () { var z = document.querySelector('.tou'); if (z) z.focus({ preventScroll: true }); });
        var by = Y0(), aide = niveau === 'ecuyer', cibles = choix === null ? [] : places(choix), vise = function (q) { return clavier && choix === null && curseur === q ? ' vise' : ''; };
        var style = function (x, y) { return 'left:' + (x - W / 2).toFixed(2) + '%;top:' + (y - W * 15 / 280).toFixed(2) + '%;width:' + W.toFixed(2) + '%;--f:' + (W / 100).toFixed(4); };
        var carte = function (c, x, y, cls, st, att) { var dos = c < 0; return '<i class="tou-k' + (dos ? ' dos' : '') + (cls || '') + '" style="' + style(x, y) + ';background-position:' + (dos ? 100 : Math.floor(c / 13) * 25) + '% 0' + (st || '') + '"' + (att || '') + '>' + (dos ? '' : '<b class="c' + Math.floor(c / 13) + '">' + T.signes[c % 13] + '</b>') + '</i>'; };
        var vol = function (o, x) { return ';--dx:' + ((o[0] - x) / W * 100).toFixed(1) + '%;--dy:' + ((o[1] - by) / H * 100).toFixed(1) + '%'; };
        t.forEach(function (c, i) { if (ote[i]) return; var l = R.libre(ote, i, n), q = xy(i), v = (a.vues || []).indexOf(i) >= 0; s += carte(l ? c : -1, q[0], q[1], (l ? ' libre' : '') + (l && aide && choix === null && J.indexOf(i) >= 0 ? ' va' : '') + (choix === i ? ' choisie' : '') + (v ? ' vue' : '') + (a.donne ? ' donne' : '') + vise(i), a.donne ? ';animation-delay:' + i * 22 + 'ms' : '', ' data-to="' + i + '"'); });
        // réserve, pioche, puis les deux tas
        s += '<i class="tou-place' + (arme || cibles.indexOf(RES) >= 0 ? ' cible' : '') + '" style="' + style(X(0), by) + '" data-place="2">' + (res < 0 ? '<span>' + T.reserve + '</span>' : '') + '</i>';
        if (res >= 0) s += carte(res, X(0), by, ' libre' + (choix === 'r' ? ' choisie' : '') + (aide && choix === null && surTas('r').length ? ' va' : '') + (a.vers === RES ? ' vole' : '') + vise('r'), a.vers === RES ? vol(a.de, X(0)) : '', ' data-to="r"');
        for (var k = Math.min(3, reste.length / 2) - 1; k >= 0; k--) s += carte(-1, X(1) - k * 1.1, by, ' pioche' + (k ? '' : vise('p')), '', ' data-pioche="1"');
        [0, 1].forEach(function (d) { var m = a.pioche || a.vers === d, o = a.pioche ? [X(1), by] : a.de; if (m && tas[d].length > 1) s += carte(tas[d][tas[d].length - 2], X(2 + d), by, ' sous'); s += carte(haut(d), X(2 + d), by, ' pile' + (cibles.indexOf(d) >= 0 ? ' cible' : '') + (clavier && choix !== null && curseur === 'd' + d ? ' vise' : '') + (m ? ' vole' : ''), m ? vol(o, X(2 + d)) : '', ' data-place="' + d + '"'); });
        var b = bilan(), r = ote.filter(function (x) { return !x; }).length, etat = fini === 'gagne' ? '<b>' + T.gagne + '</b> ' + T.bilan(b[0], b[1]) : fini ? '<b>' + T.perdu(r) + '</b> ' + T.bilan(b[0], b[1]) : clavier && choix === null && curseur !== null ? (curseur === 'p' ? T.surPioche(reste.length / 2) : nomme(valeur(curseur)) + '. ') + T.surTas(nomme(haut(0)), nomme(haut(1))) : arme ? T.ranger : choix !== null ? (surTas(choix).length > 1 ? T.lequel : T.montrer) : J.length || (res >= 0 && surTas('r').length) ? (serie > 2 ? T.serie(serie) : T.but) : reste.length ? T.piochez : T.dernier;
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div><select class="mj-niveau" aria-label="' + T.difficulte + '">' + Object.keys(NIVEAUX).map(function (x) { return '<option value="' + x + '"' + (x === niveau ? ' selected' : '') + '>' + NIVEAUX[x].nom + '</option>'; }).join('') + '</select></div><p class="mlp-etat" aria-live="polite">' + etat + '</p>' +
          '<div class="mlp-plateau tou" tabindex="0" role="application" aria-label="' + T.table + '">' + s + '</div><div class="mlp-pied"><span>' + T.pioche(reste.length / 2) + '</span><span class="trp-actions">' + (fini ? '' : '<button type="button" class="tou-annuler"' + (h.length ? '' : ' disabled') + '>' + T.annuler + '</button>') + '<button type="button" class="mj-neuf">' + (fini ? T.rejouer : T.recommencer) + '</button></span></div></div>';
      },
      clic: function (e) {
        if (e.target.closest('.mj-neuf')) { nouveau(); return true; } if (e.target.closest('.tou-annuler')) return annuler(); var k = clavier; clavier = false;
        if (e.target.closest('[data-pioche]')) return piocher() || k; var b = e.target.closest('[data-to]'), q = e.target.closest('[data-place]'); return (b ? toucher(b.dataset.to === 'r' ? 'r' : +b.dataset.to) : q ? place(+q.dataset.place) : false) || k;
      },
      touche: function (e) {
        var a = document.activeElement; if (!a || !a.classList.contains('tou') || e.ctrlKey || e.altKey || e.metaKey) return false;
        if (e.key === 'Enter' && fini) { e.preventDefault(); nouveau(); return true; } if (e.key === ' ') { e.preventDefault(); return piocher(); } if (e.key === 'Backspace') { e.preventDefault(); return annuler(); }
        if ((e.key === 'r' || e.key === 'R') && typeof curseur === 'number' && clavier) { e.preventDefault(); return jouer(curseur, RES) ? suivre() : false; }
        if (/^Arrow/.test(e.key)) {
          e.preventDefault(); clavier = true; if (choix !== null) { var c = places(choix).map(function (d) { return 'd' + d; }), z = c.indexOf(curseur); curseur = c[(z + (e.key === 'ArrowLeft' ? c.length - 1 : 1)) % c.length]; return true; }
          var bas = curseur === 'r' || curseur === 'p'; if (e.key === 'ArrowDown' && ligne(1).length) bas = true; if (e.key === 'ArrowUp') bas = false; var L = ligne(bas), k = L.indexOf(curseur); if (!L.length) L = ligne(!bas); curseur = k < 0 ? L[0] : L[(k + (e.key === 'ArrowLeft' ? L.length - 1 : e.key === 'ArrowRight' ? 1 : 0)) % L.length]; return true;
        }
        if (e.key === 'Enter' && clavier && curseur !== null) { e.preventDefault(); if (choix !== null) { var d = typeof curseur === 'string' && curseur[0] === 'd' ? +curseur[1] : places(choix)[0]; place(d); return suivre(); } if (curseur === 'p') return piocher(); if (!toucher(curseur)) return false; if (choix !== null) { curseur = 'd' + places(choix)[0]; return true; } return suivre(); } return false;
      },
      change: function (e) { if (!e.target.classList.contains('mj-niveau')) return false; niveau = e.target.value; api.ecrire('tour-niveau', niveau); nouveau(); return true; }
    };
    function suivre() { var L = ligne(0); curseur = jouables()[0]; if (curseur === undefined) curseur = L.length ? L[0] : null; return true; }
  } });
})(window.FOF = window.FOF || {});
