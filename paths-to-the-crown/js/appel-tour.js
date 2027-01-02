/* « C'est votre tour », en grand au milieu de l'écran, par-dessus un mini-jeu ou TicTocum (demande du 02/01/2027).
   L'hôte (minijeu.js, tictocum-jeu.js) se met en pause, puis appelle voir(nom, { jouer, garder }). Une seule fois par tour.
   Un clic ou une touche donnés dans le feu du jeu ne répondent pas à la place du joueur : les boutons se réveillent après un court calme. */
(function (F) {
  'use strict';
  var en = document.documentElement.lang === 'en', hotes = {}, el = null, repondu = '', pret = 0, limite = 0, veille = 0, avant = null;
  function L(f, e) { return en ? e : f; }
  function cle() { var s = F.currentState && F.currentState(); return s ? s.seed + ':' + s.turnNo : ''; }
  function dort() { return Date.now() < pret; }
  function ranger() { clearInterval(veille); if (el) el.remove(); el = null; hotes = {}; if (avant && avant.isConnected) avant.focus({ preventScroll: true }); avant = null; }
  function repondre(quoi) { if (!el || dort()) return; var h = hotes; repondu = cle(); if (quoi === 'jouer') avant = null; ranger(); Object.keys(h).forEach(function (k) { h[k][quoi](); }); }
  function calme(e) { // encore un geste du jeu : on attend un peu plus, sans dépasser deux secondes et demie
    if (!el) return; if (dort()) { pret = Math.min(limite, Math.max(pret, Date.now() + 450)); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.type !== 'keydown') return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); return repondre('garder'); }
    var b = [].slice.call(el.querySelectorAll('button')), i = b.indexOf(document.activeElement); // la touche Tab reste dans le panneau
    if (e.key === 'Tab') { e.preventDefault(); b[i < 0 ? (e.shiftKey ? b.length - 1 : 0) : (i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); } else if (i < 0) e.preventDefault();
  }
  function dessiner() {
    var mj = !!hotes.mj; el.querySelector('p').textContent = mj ? L('Votre mini-jeu est en pause. Vous ne perdez rien.', 'Your mini-game is paused. Nothing is lost.') : L('Vos rivaux ont fini de jouer.', 'Your rivals have finished playing.');
    el.querySelector('[data-at="garder"]').textContent = mj ? L('Finir d’abord', 'Finish first') : L('Continuer TicTocum', 'Keep watching');
  }
  F.AppelTour = {
    get ouvert() { return !!el; },
    // vrai : le panneau est montré, l'hôte doit rester en pause jusqu'à « jouer » ou « garder »
    voir: function (nom, h) {
      if (repondu === cle()) return false; hotes[nom] = h; if (el) { dessiner(); return true; }
      avant = document.activeElement; pret = Date.now() + 900; limite = Date.now() + 2500;
      el = document.createElement('div'); el.className = 'appel-tour dort'; el.tabIndex = -1; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'atT'); el.setAttribute('aria-describedby', 'atP');
      el.innerHTML = '<div class="at-p"><h2 id="atT">' + L('C’est votre tour', 'It’s your turn') + '</h2><p id="atP"></p><button type="button" class="at-oui" data-at="jouer">' + L('Jouer mon tour', 'Play my turn') + '</button><button type="button" class="at-non" data-at="garder"></button></div>';
      dessiner(); el.addEventListener('click', function (e) { var b = e.target.closest('[data-at]'); e.stopPropagation(); if (b) repondre(b.dataset.at); });
      el.addEventListener('pointerdown', calme); document.body.appendChild(el); el.focus({ preventScroll: true });
      veille = setInterval(function () { if (el) el.classList.toggle('dort', dort()); }, 60); return true;
    },
    // le tour est passé, ou l'hôte s'est fermé tout seul
    retirer: function (nom) { if (!hotes[nom]) return; delete hotes[nom]; if (!Object.keys(hotes).length) { avant = null; ranger(); } else dessiner(); }
  };
  document.addEventListener('keydown', function (e) { if (el && !document.querySelector('#modal:not([hidden]) .modal')) calme(e); }, true);
})(window.FOF = window.FOF || {});
