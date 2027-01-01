/* Paths to the Crown - mini-jeu « Mémoire » (paires), version peinte.
   Des cartes carrées, un objet médiéval et une couleur par paire. Les cartes se retournent sur place ; la partie est gardée. */
(function (FOF) {
  'use strict';
  var T = {
    n1: 'Écuyer', n2: 'Chevalier', n3: 'Seigneur', difficulte: 'Difficulté', rejouer: 'Rejouer', recommencer: 'Recommencer',
    nom: 'Mémoire (paires)', titre: 'Mémoire', nombre: 'Nombre de paires', table: 'Cartes posées. Flèches pour se déplacer, Entrée pour retourner.', objets: ['lion', 'bateau', 'cor', 'couronne', 'épée', 'heaume', 'cloche', 'coupe', 'château', 'livre', 'étoile', 'blé'],
    but: function (n) { return 'Retrouvez les ' + n + ' paires.'; }, paires: function (a, b) { return a + (a > 1 ? ' paires sur ' : ' paire sur ') + b + '.'; }, essais: function (n) { return n + (n > 1 ? ' essais' : ' essai'); }, carte: function (n) { return 'Carte ' + n + ' : '; }, cachee: 'cachée',
    gagne: function (n) { return 'Tout est trouvé en ' + n + ' essais.'; }, record: 'C’est votre record !', meilleur: function (n) { return 'Votre record : ' + n + '.'; },
    regles: '<p>Chaque objet est peint sur deux cartes. Retournez-en deux à la fois.</p><p>Si elles sont pareilles, elles restent visibles. Sinon elles se cachent de nouveau : retenez leur place.</p><p>But : tout retrouver en peu d’essais. Écuyer : 6 paires. Chevalier : 8. Seigneur : 10.</p>'
  };
  // colonnes, rangs : 6, 8 ou 10 paires
  var NIVEAUX = { ecuyer: { nom: T.n1, c: 4, r: 3 }, chevalier: { nom: T.n2, c: 4, r: 4 }, seigneur: { nom: T.n3, c: 5, r: 4 } };
  function melanger(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  FOF.Minijeux.enregistrer({ id: 'memoire', nom: T.nom, regles: T.regles, ic: 'cards', creer: function (api) {
    var niveau = api.lire('memoire-niveau', 'ecuyer'); if (!NIVEAUX[niveau]) niveau = 'ecuyer';
    var k, gagnees, ouvertes, essais, fini, attente = null, curseur = 0, clavier = false, donne = false;
    function garder() { api.ecrire('memoire-partie', fini ? null : { n: niveau, k: k, g: gagnees, e: essais }); }
    function retrouver() {
      var s = api.lire('memoire-partie', null); if (!s || !NIVEAUX[s.n] || !Array.isArray(s.k) || !Array.isArray(s.g)) return false; var n = NIVEAUX[s.n].c * NIVEAUX[s.n].r, vus = {};
      if (s.k.length !== n || s.g.length !== n || !s.k.every(function (x) { vus[x] = (vus[x] || 0) + 1; return x % 1 === 0 && x >= 0 && x < 12; }) || Object.keys(vus).some(function (x) { return vus[x] !== 2; })) return false;
      niveau = s.n; k = s.k; gagnees = s.g.map(function (x) { return x ? 1 : 0; }); essais = Math.max(0, s.e | 0); ouvertes = []; fini = false; return gagnees.some(function (x) { return !x; });
    }
    function nouveau() { clearTimeout(attente); attente = null; var n = NIVEAUX[niveau].c * NIVEAUX[niveau].r, l = melanger([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, n / 2); k = melanger(l.concat(l)); gagnees = new Array(n).fill(0); ouvertes = []; essais = 0; fini = false; curseur = 0; donne = true; garder(); }
    function carte(i) { return document.querySelector('.mmp [data-me="' + i + '"]'); }
    function dire() { var e = document.querySelector('.mmp-etat'), p = document.querySelector('.mmp-essais'); if (e) e.innerHTML = etat(); if (p) p.textContent = T.essais(essais); }
    function etat() { var n = gagnees.reduce(function (a, b) { return a + b; }, 0) / 2; return fini ? '<b>' + T.gagne(essais) + '</b> ' + (fini.rec ? T.record : T.meilleur(api.meilleur('memoire2-' + niveau))) : n ? T.paires(n, k.length / 2) : T.but(k.length / 2); }
    function montrer(i, oui) { var c = carte(i); if (c) { c.classList.toggle('face', oui); c.setAttribute('aria-label', T.carte(i + 1) + (oui ? T.objets[k[i]] : T.cachee)); } }
    function refermer() { clearTimeout(attente); attente = null; ouvertes.forEach(function (i) { montrer(i, false); }); ouvertes = []; }
    function retourner(i) {
      if (fini || gagnees[i] || (ouvertes.length === 1 && ouvertes[0] === i)) return; if (ouvertes.length === 2) { var deja = ouvertes.indexOf(i) >= 0; refermer(); if (deja) return; }   // on n'attend pas : un appui referme les deux d'avant
      ouvertes.push(i); montrer(i, true); api.son('card'); if (ouvertes.length < 2) return; essais++; var a = ouvertes[0], b = ouvertes[1];
      if (k[a] === k[b]) { gagnees[a] = gagnees[b] = 1; ouvertes = []; [a, b].forEach(function (x) { var c = carte(x); if (c) c.classList.add('gagnee'); }); if (gagnees.every(Boolean)) { fini = { rec: api.record('memoire2-' + niveau, essais, true) }; api.son('flag'); garder(); setTimeout(function () { if (fini && api.visible()) api.rendre(); }, 650); } else api.son('coin'); }
      else attente = setTimeout(refermer, 1100);
      garder(); dire();
    }
    if (!retrouver()) nouveau();
    return {
      pause: function () { refermer(); },
      html: function () {
        var N = NIVEAUX[niveau], ici = document.activeElement, m = ici && ici.dataset && ici.dataset.me, d = donne && FOF.animOn !== false; donne = false;
        if (m !== undefined && m !== null) Promise.resolve().then(function () { var c = carte(curseur); if (c) c.focus({ preventScroll: true }); });
        return '<div class="mlp"><div class="mlp-tete"><div class="mj-titre">' + T.titre + '</div><select class="mj-niveau" aria-label="' + T.nombre + '">' + Object.keys(NIVEAUX).map(function (x) { return '<option value="' + x + '"' + (x === niveau ? ' selected' : '') + '>' + NIVEAUX[x].nom + '</option>'; }).join('') + '</select></div>' +
          '<p class="mlp-etat mmp-etat" aria-live="polite">' + etat() + '</p><div class="mlp-plateau mmp' + (FOF.animOn === false ? ' fixe' : '') + '" style="--c:' + N.c + ';--r:' + N.r + '" role="group" aria-label="' + T.table + '">' +
          k.map(function (x, i) { var f = gagnees[i] || ouvertes.indexOf(i) >= 0; return '<button type="button" class="mmp-c' + (f ? ' face' : '') + (gagnees[i] ? ' gagnee' : '') + (d ? ' donne' : '') + '" data-me="' + i + '" tabindex="' + (i === curseur ? 0 : -1) + '" style="--t:' + i * 28 + 'ms" aria-label="' + T.carte(i + 1) + (f ? T.objets[x] : T.cachee) + '"><i class="dos"></i><i class="obj" style="background-position:' + (x % 4 * 100 / 3) + '% ' + (Math.floor(x / 4) * 100 / 3) + '%"></i></button>'; }).join('') +
          '</div><div class="mlp-pied"><span class="mmp-essais">' + T.essais(essais) + '</span><button type="button" class="mj-neuf">' + (fini ? T.rejouer : T.recommencer) + '</button></div></div>';
      },
      clic: function (e) { var b = e.target.closest('[data-me]'); if (b) { var v = carte(curseur); if (v) v.tabIndex = -1; curseur = +b.dataset.me; b.tabIndex = 0; retourner(curseur); return false; } if (e.target.closest('.mj-neuf')) { nouveau(); return true; } return false; },
      touche: function (e) {
        var a = document.activeElement; if (!a || !a.dataset || a.dataset.me === undefined || e.ctrlKey || e.altKey || e.metaKey) return false; var N = NIVEAUX[niveau], d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return false;
        e.preventDefault(); a.tabIndex = -1; curseur = Math.max(0, Math.min(N.r - 1, Math.floor(curseur / N.c) + d[1])) * N.c + Math.max(0, Math.min(N.c - 1, curseur % N.c + d[0])); var c = carte(curseur); c.tabIndex = 0; c.focus({ preventScroll: true }); return false;
      },
      change: function (e) { if (!e.target.classList.contains('mj-niveau')) return false; niveau = e.target.value; api.ecrire('memoire-niveau', niveau); nouveau(); return true; }
    };
  } });
})(window.FOF = window.FOF || {});
