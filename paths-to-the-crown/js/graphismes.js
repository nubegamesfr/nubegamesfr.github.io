/* Choix des graphismes : Ultra, Normal, Potato. Demandé une seule fois, AVANT que la 3D ne se charge, puis gardé.
   Les niveaux, le conseil et la mémoire du choix vivent dans plateau-choix.js (FOF.NIVEAUX, qualiteChoisie, qualiteConseillee, choisirQualite) ; ici, l'écran. Propre à cet appareil, rien n'est envoyé aux autres.
   F.Graphismes = { attend, niveau, nom, conseil, mettre, demander, fiche, change } */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var force = /[?&]plat=(2d|3d)/.test(location.search), voile = null;
  var NIV = [['ultra', 'Ultra', L('La carte en 3D, avec tous ses détails et ses éclairages.', 'The 3D map with all its detail and lighting.'), L('Pour une bonne carte graphique.', 'For a good graphics card.')],
    ['normal', 'Normal', L('La même carte en 3D, plus légère.', 'The same 3D map, lighter.'), L('Pour la plupart des appareils.', 'For most devices.')],
    ['potato', 'Potato', L('La carte à plat, sans 3D.', 'The flat map, no 3D.'), L('Deux fois moins à charger. Si ça rame, c’est celui-là.', 'Half as much to load. If things lag, pick this one.')]];
  // le conseil du jeu, et Potato si la connexion est très lente ou économisée
  function conseil() { var c = navigator.connection || {}; return c.saveData || /2g|^3g/.test(c.effectiveType || '') ? 'potato' : F.qualiteConseillee(); }
  var ici = null;   // si le navigateur refuse de garder le choix, il vaut au moins pour cette visite
  function garde() { return F.qualiteChoisie() || ici; }
  function attend() { return !force && !garde(); }
  function niveau() { if (!F.p3d) return 'potato'; var q = F.Plateau && F.Plateau.qualite && F.Plateau.qualite(); return Object.keys(F.NIVEAUX).filter(function (n) { return F.NIVEAUX[n] === q; })[0] || garde() || conseil(); }
  function mettre(n) { if (!F.NIVEAUX[n] || n !== 'potato' && !F.webgl) return; ici = n; F.choisirQualite(n); if (F.Graphismes.change) F.Graphismes.change(n); }
  function boutons(sel) {
    var c = conseil(); return '<div class="gq-l" role="group" aria-label="' + L('Graphismes', 'Graphics') + '">' + NIV.map(function (n) { var non = n[0] !== 'potato' && !F.webgl; return '<button type="button" data-gq="' + n[0] + '" aria-pressed="' + (n[0] === sel) + '"' + (non ? ' disabled' : '') + '><img src="' + (F.LOBBY_ASSETS || 'assets/lobby/') + 'g-' + n[0] + '.webp" width="600" height="400" alt=""><b>' + n[1] + '</b><span>' + n[2] + ' <small>' + (non ? L('Ce navigateur n’affiche pas la 3D.', 'This browser can’t show 3D.') : n[3]) + '</small></span>' + (n[0] === c ? '<i>' + L('Conseillé pour vous', 'Best for you') + '</i>' : '') + '</button>'; }).join('') + '</div>';
  }
  // suite() après le choix. retour() si on renonce
  function demander(suite, retour) {
    if (voile) return; var sel = garde() || conseil(), avant = document.activeElement, s = document.getElementById('setup'), h = document.documentElement, deja = h.classList.contains('embarque');
    voile = document.createElement('div'); voile.className = 'gq'; voile.setAttribute('role', 'dialog'); voile.setAttribute('aria-modal', 'true'); voile.setAttribute('aria-label', L('Choisissez vos graphismes', 'Choose your graphics'));
    voile.innerHTML = '<div class="gq-b"><h1>' + L('Choisissez vos graphismes', 'Choose your graphics') + '</h1><p>' + (F.webgl && F.lent ? L('Votre navigateur n’utilise pas la carte graphique : la 3D serait lente.', 'Your browser isn’t using your graphics card, so 3D would be slow.') : L('Chacun choisit pour son appareil. Vous pourrez changer quand vous voulez.', 'Everyone picks for their own device. You can change it anytime.')) + '</p>' + boutons(sel) + '<footer><button type="button" class="peint" data-gq-ok>' + L('Continuer', 'Continue') + '</button><button type="button" class="lien" data-gq-non>' + L('Retour', 'Back') + '</button></footer></div>';
    document.body.appendChild(voile); if (s) s.inert = true; h.classList.add('embarque');
    function clore() { voile.remove(); voile = null; document.removeEventListener('keydown', touche, true); if (s) s.inert = false; if (!deja) h.classList.remove('embarque'); }
    function non() { clore(); if (avant && avant.isConnected) avant.focus(); if (retour) retour(); }
    function touche(e) { if (e.key === 'Escape') { e.stopPropagation(); non(); } } document.addEventListener('keydown', touche, true);
    voile.onclick = function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.gq) { sel = b.dataset.gq; voile.querySelectorAll('[data-gq]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.gq === sel); }); } else if (b.dataset.gqOk !== undefined) { clore(); mettre(sel); suite(); } else non(); };
    voile.querySelector('[data-gq-ok]').focus({ preventScroll: true });
  }
  // sans lobby : une partie sur cet écran, ou une partie reprise, passe aussi par le choix la première fois
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#startBtn,#setup [data-resume]'); if (!b || b.disabled || !attend()) return; e.preventDefault(); e.stopPropagation(); demander(function () { b.click(); }); }, true);
  F.Graphismes = { attend: attend, niveau: niveau, nom: function () { var n = niveau(); return NIV.filter(function (x) { return x[0] === n; })[0][1]; }, conseil: conseil, mettre: mettre, demander: demander, boutons: boutons, niveaux: NIV, change: null };
})(window.FOF = window.FOF || {});
