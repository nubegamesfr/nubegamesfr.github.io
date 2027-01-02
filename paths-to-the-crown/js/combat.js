/* Paths to the Crown - fenêtre de combat : le paysage du terrain derrière, les deux chefs en grand, les dés au milieu.
   FOF.Combat.html(d) rend le contenu de la fenêtre. Il montre, il ne calcule aucune règle.
     d = { titre, biome: 'P'|'F'|'M'|'Ma', nomBiome, fini, gagne: 0|1|null, verdict (titre et verdict : HTML déjà échappé), bas (HTML sous les dés), A: camp, D: camp }
     camp = { nom, couleur, chef (clé), nomChef, portrait (image carrée de secours), blason (HTML), engage, det: [[texte, n]], force, total (ou null), troupes: [{ nom, art, elite }] }
   Les dés se posent dans .cb-des (FOF.Des). */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var FONDS = { P: 'plaine', F: 'foret', M: 'montagne', Ma: 'marecage' }, CHEFS = { gustave: 1, henri: 1, edouard: 1, yusuf: 1, odon: 1 }, R = function () { return F.Combat.racine; };   // terrains et chefs déjà peints ; les autres gardent une solution de secours
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function chef(c, k) { return CHEFS[c.chef] ? '<img class="cb-chef ' + k + '" alt="" src="' + R() + 'assets/combat/chef-' + c.chef + '.webp">' : '<img class="cb-chef carre ' + k + '" alt="" src="' + esc(c.portrait) + '">'; }
  function camp(c, k, d) {
    var t = (c.troupes || []).map(function (u) { return '<li' + (u.elite ? ' class="el"' : '') + '><img alt="" src="' + esc(u.art) + '"><span>' + esc(u.nom) + '</span></li>'; }).join('');
    return '<section class="cb-camp ' + k + (d.fini && d.gagne !== null ? (d.gagne === (k === 'a' ? 0 : 1) ? ' gagne' : ' perd') : '') + '" style="--sc:' + c.couleur + '"><header>' + c.blason + '<div><h3>' + esc(c.nom) + '</h3><p>' + esc(c.nomChef) + (c.engage ? L(' se bat en personne', ' fights in person') : '') + '</p></div></header>' +
      '<dl>' + c.det.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>+' + x[1] + '</dd></div>'; }).join('') + '</dl>' + (t ? '<ul>' + t + '</ul>' : '') + '</section>';
  }
  function html(d) {
    var a = d.A, b = d.D, va = a.total == null ? a.force : a.total, vb = b.total == null ? b.force : b.total, p = va + vb > 0 ? Math.max(8, Math.min(92, 100 * va / (va + vb))) : 50, f = FONDS[d.biome];
    return '<div class="cb' + (d.fini ? ' fini' : '') + '" style="--ca:' + a.couleur + ';--cd:' + b.couleur + ';--p:' + p.toFixed(1) + '%' + '">' +
      '<picture class="cb-fond">' + (f ? '<source media="(max-width:900px) and (orientation:portrait),(max-width:560px)" srcset="' + R() + 'assets/combat/' + f + '-tel.webp"><img alt="" src="' + R() + 'assets/combat/' + f + '.webp">' : '') + '</picture>' + chef(a, 'a') + chef(b, 'b') + '<div class="cb-bas"></div>' +
      '<header class="cb-tete"><h2>' + d.titre + '</h2><p>' + esc(d.nomBiome) + '</p><div class="cb-force" role="img" aria-label="' + esc(a.nom) + ' ' + va + ', ' + esc(b.nom) + ' ' + vb + '"><b>' + va + '</b><i></i><b>' + vb + '</b></div></header>' +
      '<div class="cb-centre"><div class="cb-des des-ici"></div><div class="cb-mot" aria-live="polite">' + (d.verdict ? '<strong class="verdict">' + d.verdict + '</strong>' : '') + (d.bas || '') + '</div></div>' + camp(a, 'a', d) + camp(b, 'b', d) + '</div>';
  }
  // les images du prochain combat, demandées dès la fenêtre d'attaque
  function prevoir(bio, l) { var t = document.documentElement.classList.contains('tel'); [FONDS[bio] && FONDS[bio] + (t ? '-tel' : '')].concat(l.filter(function (k) { return CHEFS[k]; }).map(function (k) { return 'chef-' + k; })).forEach(function (n) { if (n) new Image().src = R() + 'assets/combat/' + n + '.webp'; }); }
  F.Combat = { html: html, prevoir: prevoir, racine: '', FONDS: FONDS, CHEFS: CHEFS };
})(window.FOF = window.FOF || {});
