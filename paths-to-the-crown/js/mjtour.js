/* Paths to the Crown - mini-jeu « La Tour », à la place du Solitaire.
   Une tour de cartes à démonter : on prend une carte découverte si elle vaut un de plus ou un de moins que celle du tas.
   Le Roi et le 1 se suivent. Quand rien ne va, on pioche. Chaque tour est vérifiée avant d'être donnée : elle peut toujours être démontée. */
(function (FOF) {
  'use strict';
  var T = {
    n1: 'Écuyer', n2: 'Chevalier', n3: 'Seigneur', difficulte: 'Difficulté', rejouer: 'Rejouer', recommencer: 'Recommencer',
    nom: 'La Tour (réussite)', titre: 'La Tour', table: 'Tour de cartes. Flèches gauche et droite pour choisir une carte, flèche du bas pour la pioche, Entrée pour jouer, Espace pour piocher.', signes: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'C', 'R'],
    noms: ['un 1', 'un 2', 'un 3', 'un 4', 'un 5', 'un 6', 'un 7', 'un 8', 'un 9', 'un 10', 'un Valet', 'un Cavalier', 'un Roi'], rangs: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valet', 'Cavalier', 'Roi'], de: ['de coupe', 'de denier', 'd’épée', 'de bâton'],
    but: function (a, c, b) { return 'Sur ' + c + ', posez ' + a + ' ou ' + b + '.'; }, piochez: 'Rien ne va ici : piochez une carte.', gagne: 'La tour est à terre !', perdu: function (n) { return 'Il reste ' + n + (n > 1 ? ' cartes.' : ' carte.'); }, bilan: function (v, n) { return v + (v > 1 ? ' tours démontées sur ' : ' tour démontée sur ') + n + '.'; },
    pioche: function (n) { return 'Pioche : ' + n; }, annuler: 'Annuler', surPioche: function (n) { return 'Pioche, ' + n + '. '; }, surTas: function (c) { return 'Sur le tas : ' + c + '.'; },
    regles: '<p>Démontez la tour carte par carte. Vous pouvez prendre une carte visible si elle vaut un de plus ou un de moins que celle du tas, en bas à droite. La couleur ne compte pas.</p><p>L’ordre : 1 à 10, Valet, Cavalier, Roi. Le Roi et le 1 se suivent aussi.</p><p>Une carte se découvre quand les deux qui la cachent sont parties. Si rien ne va, touchez la pioche. Chaque tour peut être démontée en entier, et vous pouvez annuler vos coups.</p>'
  };
  var COUL = ['coupe', 'denier', 'epee', 'baton'], NIVEAUX = { ecuyer: { nom: T.n1, r: 5, p: 16 }, chevalier: { nom: T.n2, r: 6, p: 22 }, seigneur: { nom: T.n3, r: 6, p: 18 } };
  /* règles pures : une carte est un nombre de 0 à 51 (rang = reste par 13, couleur = quotient) */
  var R = {};
  R.suit = function (a, b) { var d = Math.abs(a % 13 - b % 13); return d === 1 || d === 12; };
  R.rang = function (i) { var r = 0; while (i > r) { i -= r + 1; r++; } return [r, i]; };   // étage et place d'une carte de la tour
  R.dessus = function (i, n) { var q = R.rang(i); return q[0] === n - 1 ? [] : [i + q[0] + 1, i + q[0] + 2]; };
  R.libre = function (ote, i, n) { return !ote[i] && R.dessus(i, n).every(function (k) { return ote[k]; }); };
  R.possible = function (t, pioche, n) {   // parcours complet : peu d'états, moins de quelques millisecondes
    var vu = {}, N = t.length, pile = [[0, pioche.length - 1, pioche[pioche.length - 1]]], D = t.map(function (_, i) { return R.dessus(i, n).reduce(function (a, k) { return a | 1 << k; }, 0); });
    while (pile.length) { var s = pile.pop(), m = s[0], c = m + ',' + s[1] + ',' + s[2] % 13; if (m === (1 << N) - 1) return true; if (vu[c]) continue; vu[c] = 1;
      if (s[1] > 0) pile.push([m, s[1] - 1, pioche[s[1] - 1]]);
      for (var i = 0; i < N; i++) if (!(m >> i & 1) && (m & D[i]) === D[i] && R.suit(t[i], s[2])) pile.push([m | 1 << i, s[1], t[i]]); }
    return false;
  };
  R.donne = function (n, p, alea) {
    alea = alea || Math.random; var k = n * (n + 1) / 2, j, t, pi;
    for (var e = 0; e < 300; e++) { j = []; for (var i = 0; i < 52; i++) j.push(i); for (i = 51; i > 0; i--) { var q = Math.floor(alea() * (i + 1)), z = j[i]; j[i] = j[q]; j[q] = z; } t = j.slice(0, k); pi = j.slice(k, k + p + 1); if (R.possible(t, pi, n)) break; }
    return { t: t, p: pi };
  };
  FOF.TourRegles = R;
  if (FOF.PEINTES && !FOF.PEINTES.noms.tour) FOF.PEINTES.noms.tour = 'fort';

  FOF.Minijeux.enregistrer({ id: 'tour', nom: T.nom, regles: T.regles, ic: 'tour', creer: function (api) {
    var niveau = api.lire('tour-niveau', 'ecuyer'); if (!NIVEAUX[niveau]) niveau = 'ecuyer';
    var t, p, h, ote, tas, reste, fini, anime = null, curseur = -1, clavier = false, n;   // h : suite des coups (carte de la tour, ou -1 pour la pioche)
    function rejouerCoups() { ote = t.map(function () { return 0; }); reste = p.slice(); tas = [reste.pop()]; h.forEach(function (i) { if (i < 0) tas.push(reste.pop()); else { ote[i] = 1; tas.push(t[i]); } }); }
    function haut() { return tas[tas.length - 1]; } function jouables() { return t.map(function (_, i) { return i; }).filter(function (i) { return R.libre(ote, i, n) && R.suit(t[i], haut()); }); }
    function garder() { api.ecrire('tour-partie', fini ? null : { n: niveau, t: t, p: p, h: h }); }
    function retrouver() {
      var s = api.lire('tour-partie', null); if (!s || !NIVEAUX[s.n] || !Array.isArray(s.t) || !Array.isArray(s.p) || !Array.isArray(s.h)) return false; n = NIVEAUX[s.n].r; var tout = s.t.concat(s.p);
      if (s.t.length !== n * (n + 1) / 2 || s.p.length !== NIVEAUX[s.n].p + 1 || !tout.every(function (c, i) { return c % 1 === 0 && c >= 0 && c < 52 && tout.indexOf(c) === i; })) return false;
      niveau = s.n; t = s.t; p = s.p; h = []; rejouerCoups();
      for (var i = 0; i < s.h.length; i++) { var c = s.h[i]; if (c === -1 ? !reste.length : !(c >= 0 && c < t.length && R.libre(ote, c, n) && R.suit(t[c], haut()))) return false; h.push(c); rejouerCoups(); }
      fini = false; return true;
    }
    function nouveau() { n = NIVEAUX[niveau].r; var d = R.donne(n, NIVEAUX[niveau].p); t = d.t; p = d.p; h = []; fini = false; anime = { donne: true }; curseur = -1; rejouerCoups(); garder(); }
    function bilan() { var b = api.lire('tour-bilan', {})[niveau]; return Array.isArray(b) ? b : [0, 0]; }
    function finir() {
      var gagne = ote.every(Boolean); if (!gagne && (reste.length || jouables().length)) return; fini = gagne ? 'gagne' : 'perdu';
      var b = api.lire('tour-bilan', {}), v = bilan(); v[0] += gagne ? 1 : 0; v[1]++; b[niveau] = v; api.ecrire('tour-bilan', b); api.son(gagne ? 'flag' : 'page');
    }
    function prendre(i) {
      if (fini || !R.libre(ote, i, n)) return false; if (!R.suit(t[i], haut())) { var c = document.querySelector('.tou [data-to="' + i + '"]'); if (c) { c.classList.remove('non'); void c.offsetWidth; c.classList.add('non'); } return false; }
      var avant = t.map(function (_, k) { return R.libre(ote, k, n); }); h.push(i); ote[i] = 1; tas.push(t[i]); anime = { vole: i, vues: t.map(function (_, k) { return k; }).filter(function (k) { return !avant[k] && R.libre(ote, k, n); }) }; api.son('card'); finir(); garder(); return true;
    }
    function piocher() { if (fini || !reste.length) return false; h.push(-1); tas.push(reste.pop()); anime = { pioche: true }; api.son('card'); finir(); garder(); return true; }
    function annuler() { if (!h.length || fini) return false; h.pop(); rejouerCoups(); anime = null; api.son('tap'); garder(); return true; }
    function nomme(c) { return T.rangs[c % 13] + ' ' + T.de[Math.floor(c / 13)]; }
    if (!retrouver()) nouveau();
    return {
      html: function () {
        var a = anime && FOF.animOn !== false ? anime : {}, s = '', P = 85 / n, W = P * 0.93 * 280 / 250, H = W * 380 / 280, dy = (71.5 - 8.5 - P * 0.93 * 1.4) / (n - 1), J = fini ? [] : jouables(), ici = document.activeElement, avait = ici && ici.classList && ici.classList.contains('tou'); anime = null;
        if (avait) Promise.resolve().then(function () { var z = document.querySelector('.tou'); if (z) z.focus({ preventScroll: true }); });
        var xy = function (i) { var q = R.rang(i); return [50 + (q[1] - q[0] / 2) * P, 8.5 + q[0] * dy]; }, bas = 73.5, Hc = P * 0.93 * 1.4, by = Math.min(bas, 92.5 - Hc);
        var carte = function (c, x, y, cls, st, att) { var dos = c < 0; return '<i class="tou-k' + (dos ? ' dos' : '') + (cls || '') + '" style="left:' + (x - W / 2).toFixed(2) + '%;top:' + (y - W * 15 / 280).toFixed(2) + '%;width:' + W.toFixed(2) + '%;--f:' + (W / 100).toFixed(4) + ';background-position:' + (dos ? 100 : Math.floor(c / 13) * 25) + '% 0' + (st || '') + '"' + (att || '') + '>' + (dos ? '' : '<b class="c' + Math.floor(c / 13) + '">' + T.signes[c % 13] + '</b>') + '</i>'; };
        t.forEach(function (c, i) { if (ote[i]) return; var l = R.libre(ote, i, n), q = xy(i), v = (a.vues || []).indexOf(i) >= 0; s += carte(l ? c : -1, q[0], q[1], (l ? ' libre' : '') + (l && niveau === 'ecuyer' && J.indexOf(i) >= 0 ? ' va' : '') + (v ? ' vue' : '') + (a.donne ? ' donne' : '') + (clavier && curseur === i ? ' vise' : ''), a.donne ? ';animation-delay:' + i * 22 + 'ms' : '', ' data-to="' + i + '"'); });
        for (var k = Math.min(2, reste.length - 1); k >= 0; k--) s += carte(-1, 50 - P * 0.62 - k * 1.1, by, ' pioche' + (clavier && curseur < 0 && !k ? ' vise' : ''), '', ' data-pioche="1"');
        if (tas.length > 1 && (a.vole !== undefined || a.pioche)) s += carte(tas[tas.length - 2], 50 + P * 0.62, by);
        var o = a.vole !== undefined ? xy(a.vole) : a.pioche ? [50 - P * 0.62, by] : null; s += carte(haut(), 50 + P * 0.62, by, ' tas' + (o ? ' vole' : ''), o ? ';--dx:' + ((o[0] - 50 - P * 0.62) / W * 100).toFixed(1) + '%;--dy:' + ((o[1] - by) / H * 100).toFixed(1) + '%' : '');
        var b = bilan(), r = ote.filter(function (x) { return !x; }).length, etat = fini === 'gagne' ? '<b>' + T.gagne + '</b> ' + T.bilan(b[0], b[1]) : fini ? '<b>' + T.perdu(r) + '</b> ' + T.bilan(b[0], b[1]) : clavier ? (curseur < 0 ? T.surPioche(reste.length) : nomme(t[curseur]) + '. ') + T.surTas(nomme(haut())) : J.length || !reste.length ? T.but(T.noms[(haut() % 13 + 12) % 13], T.noms[haut() % 13], T.noms[(haut() + 1) % 13]) : T.piochez;
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div><select class="mj-niveau" aria-label="' + T.difficulte + '">' + Object.keys(NIVEAUX).map(function (x) { return '<option value="' + x + '"' + (x === niveau ? ' selected' : '') + '>' + NIVEAUX[x].nom + '</option>'; }).join('') + '</select></div><p class="mlp-etat" aria-live="polite">' + etat + '</p>' +
          '<div class="mlp-plateau tou" tabindex="0" role="application" aria-label="' + T.table + '">' + s + '</div><div class="mlp-pied"><span>' + T.pioche(reste.length) + '</span><span class="trp-actions">' + (fini ? '' : '<button type="button" class="tou-annuler"' + (h.length ? '' : ' disabled') + '>' + T.annuler + '</button>') + '<button type="button" class="mj-neuf">' + (fini ? T.rejouer : T.recommencer) + '</button></span></div></div>';
      },
      clic: function (e) {
        if (e.target.closest('.mj-neuf')) { nouveau(); return true; } if (e.target.closest('.tou-annuler')) return annuler(); var k = clavier; clavier = false;
        if (e.target.closest('[data-pioche]')) return piocher() || k; var b = e.target.closest('[data-to]'); return (b ? prendre(+b.dataset.to) : false) || k;
      },
      touche: function (e) {
        var a = document.activeElement; if (!a || !a.classList.contains('tou') || e.ctrlKey || e.altKey || e.metaKey) return false; var L = t.map(function (_, i) { return i; }).filter(function (i) { return R.libre(ote, i, n); }).sort(function (x, y) { x = R.rang(x); y = R.rang(y); return (x[1] - x[0] / 2) - (y[1] - y[0] / 2); });
        if (/^Arrow/.test(e.key)) { e.preventDefault(); if (!clavier || e.key === 'ArrowDown') { curseur = e.key === 'ArrowDown' ? -1 : L.length ? L[0] : -1; clavier = true; return true; } var k = L.indexOf(curseur); k = e.key === 'ArrowUp' ? Math.max(0, k) : k < 0 ? 0 : (k + (e.key === 'ArrowLeft' ? L.length - 1 : 1)) % L.length; curseur = L.length ? L[k] : -1; return true; }
        if (e.key === 'Enter' && fini) { e.preventDefault(); nouveau(); return true; } if (e.key === ' ') { e.preventDefault(); return piocher(); } if (e.key === 'Backspace') { e.preventDefault(); return annuler(); }
        if (e.key === 'Enter' && clavier) { e.preventDefault(); if (curseur < 0) return piocher(); var q = R.rang(curseur)[1] - R.rang(curseur)[0] / 2; if (!prendre(curseur)) return false; L = t.map(function (_, i) { return i; }).filter(function (i) { return R.libre(ote, i, n); }).sort(function (x, y) { var f = function (i) { var z = R.rang(i); return Math.abs(z[1] - z[0] / 2 - q); }; return f(x) - f(y); }); curseur = L.length ? L[0] : -1; return true; } return false;
      },
      change: function (e) { if (!e.target.classList.contains('mj-niveau')) return false; niveau = e.target.value; api.ecrire('tour-niveau', niveau); nouveau(); return true; }
    };
  } });
})(window.FOF = window.FOF || {});
