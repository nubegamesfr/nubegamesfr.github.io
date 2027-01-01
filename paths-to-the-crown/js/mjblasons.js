/* Paths to the Crown - mini-jeu « Blasons » (picross), version peinte.
   Les armes, ou le signe, des douze vraies dynasties du jeu, dans leurs couleurs. Les chiffres au bout de chaque ligne et de
   chaque colonne donnent la longueur des suites de cases peintes. Toutes les grilles ont été vérifiées (mini-jeux/sources/grilles.js) :
   chacune se résout par la seule logique ; quelques-unes ont une case offerte au départ. À la fin, le vrai blason du jeu apparaît. */
(function (FOF) {
  'use strict';
  var T = {
    n1: 'Écuyer', n2: 'Chevalier', n3: 'Seigneur', difficulte: 'Difficulté', rejouer: 'Rejouer', recommencer: 'Recommencer',
    nom: 'Blasons (picross)', titre: 'Blasons', choix: 'Choisir un blason', grille: 'Grille de neuf sur neuf. Flèches pour se déplacer, Entrée pour peindre, X pour marquer une case vide.', blason: function (n) { return 'Blason ' + n; },
    but: 'Retrouvez les armes d’une vraie dynastie.', marquer: 'Touchez les cases qui restent vides.', vide: 'Case vide', effacer: 'Effacer', suivant: 'Suivant', trouves: function (a, b) { return a + (a > 1 ? ' trouvés sur ' : ' trouvé sur ') + b; },
    'case': function (r, c, v) { return 'Ligne ' + r + ', colonne ' + c + ' : ' + ['libre', 'peinte', 'vide'][v] + '.'; },
    regles: '<p>Un blason est caché dans la grille. Les chiffres disent combien de cases peintes se suivent, dans l’ordre. Par exemple « 3 1 » : trois cases peintes, au moins une vide, puis une peinte.</p><p>Appuyez pour peindre une case, glissez pour en peindre plusieurs. Le bouton Case vide, ou le clic droit, marque d’un point celles qui restent vides.</p><p>Commencez par les grands chiffres. Chaque grille se résout sans deviner, et le vrai blason apparaît à la fin.</p>'
  };
  // d : rang de la dynastie dans FOF.Blason ; f et c : couleur du champ et du dessin ; o : cases offertes
  var GRILLES = [
    { d: 2, f: '#a82c36', c: '#ecd9bd', o: [], g: '001000100001111100001000100001111100001000100001111100001000100001111100001000100' },
    { d: 11, f: '#704832', c: '#ecd9bd', o: [], g: '000000000111111111111111111011000110011000110011000110011000110011000110111000111' },
    { d: 3, f: '#3b5f94', c: '#e0ab46', o: [], g: '111111111110101011101010101110101011101010101110101011101010101110101011111111111' },
    { d: 9, f: '#6b4a86', c: '#e0ab46', o: [], g: '000110000011111101110111111011111101000000000101111110111111011101111110000011000' },
    { d: 8, f: '#3a2f46', c: '#ecd9bd', o: [40], g: '000010000000101000001000100011111110000010000000101000001101100010010010111111111' },
    { d: 4, f: '#a82c36', c: '#ecd9bd', o: [], g: '011001001111100110011100010111100110011111110001111110011100110010101101110101011' },
    { d: 1, f: '#e0cba8', c: '#b0303a', o: [], g: '001100001011110010110110001011110011110111111011111110111100110010100101110110101' },
    { d: 5, f: '#3f659a', c: '#ecd9bd', o: [], g: '111000111011100011001110001100111000110011100111001110011100111001110011100111001' },
    { d: 6, f: '#22797d', c: '#ecd9bd', o: [45], g: '000010000001111100001111100001111100000010000100010001110010011011111110001111100' },
    { d: 10, f: '#35704a', c: '#e0ab46', o: [5], g: '001111000011111100011011000011110011001100001000111011000001110011100110000111110' },
    { d: 0, f: '#3f659a', c: '#ecd9bd', o: [0], g: '111000000101100000110110000011011000001101100000110110000011011000001101000000111' },
    { d: 7, f: '#a82c36', c: '#ecd9bd', o: [0], g: '111000000111100000011110000001111000000111000000111100000011110000001111000000111' }];
  var N = 9, MARGE = 19, IMG = 'assets/minijeux/';
  function indices(l) { var o = [], n = 0; l.forEach(function (v) { if (v === 1) n++; else if (n) { o.push(n); n = 0; } }); if (n) o.push(n); return o.length ? o : [0]; }
  // les pavés peints prennent la couleur de la dynastie
  var teintes = {}, pave = null;
  function teinter(c, suite) {
    if (teintes[c]) return teintes[c]; if (!pave) { pave = new Image(); pave.src = IMG + 'blasons-email.webp'; }
    if (!pave.complete || !pave.naturalWidth) { pave.addEventListener('load', suite, { once: true }); return ''; }
    try { var t = document.createElement('canvas'), x = t.getContext('2d'); t.width = t.height = 512; x.drawImage(pave, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = c; x.fillRect(0, 0, 512, 512); x.globalAlpha = 0.5; x.globalCompositeOperation = 'screen'; x.fillRect(0, 0, 512, 512); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(pave, 0, 0); teintes[c] = 'url(' + t.toDataURL() + ')'; } catch (e) { teintes[c] = 'url(' + IMG + 'blasons-email.webp)'; }
    return teintes[c];
  }
  FOF.Minijeux.enregistrer({ id: 'blasons', nom: T.nom, regles: T.regles, ic: 'blason', creer: function (api) {
    var faits = api.lire('armes-faits', []), num = api.lire('armes-num', 0), g, lignes, colonnes, fini, vide = false, trait = null, curseur = 40, clavier = false;
    if (!Array.isArray(faits)) faits = []; faits = faits.filter(function (k) { return GRILLES[k]; }); if (!GRILLES[num]) num = 0;
    function ligne(r) { return g.slice(r * N, r * N + N); } function colonne(c) { var o = []; for (var r = 0; r < N; r++) o.push(g[r * N + c]); return o; }
    function offerte(i) { return GRILLES[num].o.indexOf(i) >= 0; }
    function charger(k, neuf) {
      num = k; api.ecrire('armes-num', k); fini = false; trait = null; vide = false; var s = GRILLES[k].g.split('').map(Number); lignes = []; colonnes = []; g = s;
      for (var i = 0; i < N; i++) { lignes.push(indices(ligne(i))); colonnes.push(indices(colonne(i))); }
      g = new Array(N * N).fill(0); GRILLES[k].o.forEach(function (i) { g[i] = 1; });
      for (i = 0; i < N * N; i++) if (!lignes[Math.floor(i / N)][0] || !colonnes[i % N][0]) g[i] = 2;
      var v = neuf ? null : api.lire('armes-partie', null); if (v && v.k === k && typeof v.g === 'string' && /^[012]{81}$/.test(v.g)) { g = v.g.split('').map(Number); GRILLES[k].o.forEach(function (i) { g[i] = 1; }); }
      garder();
    }
    function garder() { api.ecrire('armes-partie', fini ? null : { k: num, g: g.join('') }); }
    function ok(a, b) { return indices(a).join() === b.join(); }
    function verifier() { for (var i = 0; i < N; i++) if (!ok(ligne(i), lignes[i]) || !ok(colonne(i), colonnes[i])) return false; fini = true; if (faits.indexOf(num) < 0) { faits.push(num); api.ecrire('armes-faits', faits); } garder(); api.son('flag'); return true; }
    // pendant le glissé on ne touche qu'aux cases concernées : le doigt garde la main sur l'image
    function peindre(i) {
      if (fini || offerte(i) || g[i] === trait.v || (trait.v === 2 && g[i] === 1) || (trait.v === 1 && g[i] === 2 && trait.glisse) || (!trait.v && g[i] !== trait.de)) return;
      g[i] = trait.v; var z = document.querySelector('.blz'); if (z) { var c = z.querySelector('[data-bl="' + i + '"]'), r = Math.floor(i / N), k = i % N; c.className = classe(i) + (g[i] === 1 ? ' neuf' : ''); z.querySelector('[data-bll="' + r + '"]').classList.toggle('ok', ok(ligne(r), lignes[r])); z.querySelector('[data-blc="' + k + '"]').classList.toggle('ok', ok(colonne(k), colonnes[k])); }
      if (trait.v === 1 && !trait.son) { trait.son = true; api.son('tap'); }
      if (verifier()) { trait = null; api.rendre(); } else garder();
    }
    function classe(i) { return 'blz-c' + (g[i] === 1 ? ' plein' : g[i] === 2 ? ' croix' : ''); }
    function debuter(i, droit) { var m = droit || vide ? 2 : 1; trait = { v: g[i] === m ? 0 : m, de: g[i], dernier: i }; if (!droit && !vide && g[i] === 2) trait = { v: 0, de: 2, dernier: i }; peindre(i); if (trait) trait.glisse = true; }
    document.addEventListener('pointermove', function (e) {
      if (!trait || !api.visible()) return; if (e.pointerType === 'mouse' && !(e.buttons & 3)) { trait = null; return; }
      var t = document.elementFromPoint(e.clientX, e.clientY), b = t && t.closest && t.closest('[data-bl]'); if (!b) return; var i = +b.dataset.bl; if (i === trait.dernier) return;
      // un geste rapide saute des cases : on les complète
      var a = trait.dernier, n = Math.max(Math.abs(i % N - a % N), Math.abs(Math.floor(i / N) - Math.floor(a / N))); trait.dernier = i;
      for (var k = 1; k <= n && trait; k++) peindre(Math.round(Math.floor(a / N) + (Math.floor(i / N) - Math.floor(a / N)) * k / n) * N + Math.round(a % N + (i % N - a % N) * k / n));
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { trait = null; }); });
    // le navigateur ne doit pas prendre un glissé rapide pour un défilement : il avalerait l'appui suivant
    document.addEventListener('touchstart', function (e) { if (e.target.closest && e.target.closest('.blz') && e.cancelable) e.preventDefault(); }, { passive: false });
    charger(num);
    function apres() {
      var z = document.querySelector('.blz'); if (!z) return; var G = GRILLES[num], f = teinter(G.c, apres); if (f) z.style.setProperty('--pave', f);
      var c = z.querySelector('canvas'); if (c && FOF.Blason) FOF.Blason.quandPret(function () { FOF.Blason.rendre(c, FOF.Blason.MODELES[G.d], '#ffe9d2'); });
    }
    return {
      pause: function () { trait = null; },
      html: function () {
        var G = GRILLES[num], D = FOF.Blason && FOF.Blason.DYNASTIES[G.d] || ['', ''], h = '', bouge = FOF.animOn !== false, ici = document.activeElement, avait = ici && ici.classList && ici.classList.contains('blz');
        Promise.resolve().then(function () { apres(); if (avait) { var z = document.querySelector('.blz'); if (z) z.focus({ preventScroll: true }); } });
        colonnes.forEach(function (l, c) { h += '<div class="blz-i col' + (ok(colonne(c), l) ? ' ok' : '') + '" data-blc="' + c + '" style="left:' + (MARGE + c * 9) + '%">' + l.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>'; });
        lignes.forEach(function (l, r) { h += '<div class="blz-i lig' + (ok(ligne(r), l) ? ' ok' : '') + '" data-bll="' + r + '" style="top:' + (MARGE + r * 9) + '%">' + l.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>'; });
        h += '<div class="blz-champ" style="--champ:' + G.f + '">'; g.forEach(function (v, i) { h += '<i class="' + classe(i) + '" data-bl="' + i + '" style="background-position:' + ((i * 7 + Math.floor(i / N)) % 4 * 100 / 3) + '% ' + ((i * 3 + Math.floor(i / N) * 5) % 4 * 100 / 3) + '%"></i>'; });
        h += '<u style="left:33.33%"></u><u style="left:66.66%"></u><u class="h" style="top:33.33%"></u><u class="h" style="top:66.66%"></u>' + (clavier && !fini ? '<i class="chp-c" style="left:' + curseur % N * 100 / N + '%;top:' + Math.floor(curseur / N) * 100 / N + '%"></i>' : '') + '</div>';
        if (fini) h += '<div class="blz-fin' + (bouge ? ' bouge' : '') + '"><canvas width="500" height="566"></canvas></div>';
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div><select class="mj-niveau blz-choix" aria-label="' + T.choix + '">' + GRILLES.map(function (x, k) { var o = faits.indexOf(k) >= 0 && FOF.Blason; return '<option value="' + k + '"' + (k === num ? ' selected' : '') + '>' + (o ? FOF.Blason.DYNASTIES[x.d][0] + ' ✓' : T.blason(k + 1)) + '</option>'; }).join('') + '</select></div>' +
          '<p class="mlp-etat" aria-live="polite">' + (fini ? '<b>' + D[0] + '</b>, ' + D[1] + '.' : vide ? T.marquer : clavier ? T.case(Math.floor(curseur / N) + 1, curseur % N + 1, g[curseur]) : T.but) + '</p><div class="mlp-plateau blz' + (fini ? ' fini' : '') + '" tabindex="0" role="application" aria-label="' + T.grille + '">' + h + '</div>' +
          '<div class="mlp-pied"><span>' + T.trouves(faits.length, GRILLES.length) + '</span><span class="trp-actions">' + (fini ? '<button type="button" class="blz-suivant">' + T.suivant + '</button>' : '<button type="button" class="blz-vide" aria-pressed="' + vide + '">' + T.vide + '</button><button type="button" class="mj-neuf">' + T.effacer + '</button>') + '</span></div></div>';
      },
      appui: function (e) { var b = e.target.closest('[data-bl]'); if (!b || fini || (e.button !== 0 && e.button !== 2)) return false; if (e.target.releasePointerCapture && e.pointerId !== undefined) try { e.target.releasePointerCapture(e.pointerId); } catch (x) {} var k = clavier; clavier = false; curseur = +b.dataset.bl; if (k) { var c = document.querySelector('.blz .chp-c'); if (c) c.remove(); } debuter(curseur, e.button === 2); return false; },
      clicDroit: function () { return false; },
      clic: function (e) {
        if (e.target.closest('.blz-suivant')) { var k = (num + 1) % GRILLES.length; for (var t = 1; t <= GRILLES.length; t++) { var c = (num + t) % GRILLES.length; if (faits.indexOf(c) < 0) { k = c; break; } } charger(k, true); return true; }
        if (e.target.closest('.mj-neuf')) { charger(num, true); return true; } if (e.target.closest('.blz-vide')) { vide = !vide; return true; } return false;
      },
      touche: function (e) {
        var a = document.activeElement; if (!a || !a.classList.contains('blz') || e.ctrlKey || e.altKey || e.metaKey || fini) return false;
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (d) { e.preventDefault(); if (clavier) curseur = Math.max(0, Math.min(N - 1, Math.floor(curseur / N) + d[1])) * N + Math.max(0, Math.min(N - 1, curseur % N + d[0])); clavier = true; return true; }
        if ((e.key === 'Enter' || e.key === ' ' || e.key === 'x' || e.key === 'X') && clavier) { e.preventDefault(); debuter(curseur, e.key === 'x' || e.key === 'X'); trait = null; return true; } return false;
      },
      change: function (e) { if (!e.target.classList.contains('blz-choix')) return false; charger(+e.target.value, true); return true; }
    };
  } });
})(window.FOF = window.FOF || {});
