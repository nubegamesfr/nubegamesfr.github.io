/* Paths to the Crown - rendu des cartes d'unité et des fiches de dirigeant (repris des prototypes physiques) */
(function (FOF) {
  'use strict';
  var esc = FOF.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var HAS_ART = ['corbeau','emnef','partisan','predicateur','colonie','emissaire','caboteur','caravanier','trebuchets','exploratrice','gouverneur','pretresse','pillards','ecumeurs','brigands','bandits','nomades','fantassins','cuirassiers','archmontes','inflourde','arbaletriers','archers','garde','chevaliers','piquiers','espion','heraut','ambassadeur','pelerin','milice','maitre','croises','prelat','calomniateur','boutefeu','varegues','chroniqueur','cartographe'];
  var HERO_ART = ['odon','gustave','edouard','mathilde','adele','henri','hugues','alienor','yusuf','zaynab'];
  FOF.unitArt = function (key) { return HAS_ART.indexOf(key) >= 0 ? 'assets/units/' + key + '.jpg' : null; };
  FOF.heroArt = function (key) { return HERO_ART.indexOf(key) >= 0 ? 'assets/heroes/' + key + '.jpg' : null; };
  // v1.0 : portrait serré pour les ronds et les vignettes ; cadrage des pions, [centre x, centre y, côté] dans l'image de 800 x 488
  FOF.heroRond = function (key) { return HERO_ART.indexOf(key) >= 0 ? (FOF.LOBBY_ASSETS || 'assets/lobby/') + 'h_' + key + '.webp' : null; };
  FOF.CADRE = { bandits: [585, 125, 250], colonie: [340, 270, 300], chevaliers: [535, 240, 360], pretresse: [310, 230, 290] };
  FOF.heroImg = function (key, cls) {
    var a = FOF.heroArt(key);
    return a ? '<img class="' + (cls || 'portrait') + '" src="' + a + '" alt="" loading="lazy">' : '<div class="' + (cls || 'portrait') + ' none">' + FOF.ic('crown', 48) + '</div>';
  };
  // v1.9.24 - couleur de l'étoile selon la valeur, du bleu (0) au rouge (6) en passant par les
  // violets, une teinte distincte par valeur (créateur, 08/10/2026). Avant : rouge = meilleur
  // terrain de la carte, bleu = pire, or sinon.
  FOF.starClass = function (v) { return 'v' + Math.max(0, Math.min(6, v | 0)); };

  FOF.cardHTML = function (key, opts) {
    opts = opts || {};
    var d = FOF.unitDef(key), elite = FOF.isElite(key), art = FOF.unitArt(key);
    var h = '<div class="ucard parch ' + (elite ? 'elite' : '') + '">';
    h += '<div class="uh"><div class="ribbon">' + esc(d.name) + '</div><span class="arrow" title="Déplacement">' + d.move + '</span></div>';
    h += art ? '<img class="art" src="' + art + '" alt="" loading="lazy">' : '<div class="art none">' + FOF.ic('crown', 48) + '</div>';
    if (elite) {
      h += '<div class="biomes">' + FOF.BIOMES.map(function (b, i) {
        return '<div title="' + FOF.BIOME_NAMES[b] + '">' + FOF.ic('biome-' + b, 24, '', FOF.BIOME_NAMES[b]) + '<span class="star ' + FOF.starClass(d.pow[i], d.pow) + '">' + d.pow[i] + '</span></div>';
      }).join('') + '</div>';
    } else h += '<div class="txt">' + esc(d.text) + '</div>';
    var cond = d.req[0] === 'D' ? '<span class="cond">' + d.req[1] + ' <small>diplo.</small></span>' : '<span class="cond">' + d.req[1] + ' ' + FOF.ic('bld-' + d.req[0], 24, '', FOF.BUILDINGS[d.req[0]].name) + '</span>';
    h += '<div class="ft"><div><small>Solde</small><span class="coins">' + new Array(d.upkeep + 1).join('<i></i>') + '</span></div><div style="text-align:right"><small>Condition</small>' + cond + '</div></div>';
    if (opts.actions) h += opts.actions;
    return h + '</div>';
  };

  FOF.heroHTML = function (key, opts) {
    opts = opts || {};
    var L = FOF.LEADERS[key], tag = opts.button ? 'button' : 'div';
    return '<' + tag + ' class="hero parch ' + (opts.cls || '') + '" ' + (opts.attrs || '') + '>' + FOF.heroImg(key) +
      '<div class="hbody"><div class="htop"><div class="ribbon">' + esc(L.name) + '</div></div>' +
      '<div class="htop"><span class="star gold" title="Modificateur de combat (tous terrains)">' + L.mod + '</span><span class="arrow" title="Déplacement du dirigeant">1</span>' + (opts.note ? '<span class="tag">' + esc(opts.note) + '</span>' : '') + '</div>' +
      '<div class="power">' + esc(L.text) + '</div></div></' + tag + '>';
  };
})(window.FOF = window.FOF || {});
