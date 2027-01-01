/* Aucun clic perdu (v1.9.37). Pendant le tour des autres, l'affichage se redessine sans cesse : si un bouton est remplacé entre
   l'appui et le relâchement, le navigateur n'envoie aucun clic. Ici, on retrouve alors le même bouton, au même endroit, et on l'actionne une fois. */
(function () {
  'use strict';
  var pris = null, QUOI = 'button,a[href],[role="button"],[data-close]';
  function bouton(x) { return x && x.closest ? x.closest(QUOI) : null; }
  function signe(b) { return b.tagName + [].map.call(b.attributes, function (a) { return /^(data-|aria-label$|id$)/.test(a.name) ? a.name + '=' + a.value : ''; }).join('|') + '|' + b.textContent.trim(); }
  document.addEventListener('pointerdown', function (e) {
    var b = e.isPrimary && !e.button ? bouton(e.target) : null; pris = b && !b.disabled ? { b: b, s: signe(b), x: e.clientX, y: e.clientY, id: e.pointerId, clic: false } : null;
  }, true);
  document.addEventListener('pointercancel', function () { pris = null; }, true);
  document.addEventListener('click', function (e) { if (pris && bouton(e.target) && signe(bouton(e.target)) === pris.s) pris.clic = true; }, true);
  document.addEventListener('pointerup', function (e) {
    var p = pris; if (!p || p.id !== e.pointerId) return; var x = e.clientX, y = e.clientY;
    if (Math.hypot(x - p.x, y - p.y) > 14) { pris = null; return; }
    // le clic normal arrive juste après le relâchement (au doigt, un peu plus tard) : on lui laisse sa chance
    setTimeout(function () {
      if (pris === p) pris = null; if (p.clic || p.b.isConnected) return;
      var b = bouton(document.elementFromPoint(x, y)); if (b && !b.disabled && signe(b) === p.s) b.click();
    }, e.pointerType === 'mouse' ? 0 : 60);
  }, true);
})();
