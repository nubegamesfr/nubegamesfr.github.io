/* Batailles et tyrans (v1.9.36) : le combat sans dé expliqué en grand, l'annonce « Vous êtes un tyran » et le rappel
   sur la fiche. Aucune règle ici : tout vient de engine.js. Les deux langues vivent ici. */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  // des unités spéciales seules sont détruites d'office : on le dit en gros, sinon on cherche les dés
  function sansDe(a, d) {
    return '<div class="sans-de"><p class="sd-t">' + L('Pas de dé cette fois', 'No dice this time') + '</p><p>' + L('<b>' + F.esc(d.name) + '</b> n’avait ici que des unités spéciales. Elles ne se battent pas : <b>' + F.esc(a.name) + '</b> gagne sans lancer.', '<b>' + F.esc(d.name) + '</b> only had special units here. They do not fight: <b>' + F.esc(a.name) + '</b> wins without a roll.') + '</p></div>';
  }
  function effets(moi) {
    return moi ? [L('Vous ne gagnez plus jamais de diplomatie, et tous peuvent vous attaquer sans rien payer.', 'You never gain Diplomacy again, and everyone can attack you for free.'), L('À la fin de chacun de vos tours, un de vos territoires se révolte.', 'At the end of each of your turns, one of your territories revolts.'), L('C’est pour toute la partie. Il vous reste la victoire militaire ou religieuse.', 'This lasts all game. You can still win by military or religion.')]
      : [L('Vous pouvez l’attaquer sans perdre de diplomatie.', 'You can attack them without losing Diplomacy.'), L('Un de ses territoires se révolte à la fin de chacun de ses tours, jusqu’à la fin de la partie.', 'One of their territories revolts at the end of each of their turns, for the rest of the game.')];
  }
  function annonce(p, moi, fixe) {
    document.querySelectorAll('.fx-tyran').forEach(function (e) { e.remove(); });
    var el = document.createElement('div'), fini = false; el.className = 'fx-tyran' + (fixe ? ' still' : ''); el.setAttribute('role', 'alert');
    el.innerHTML = '<div class="ty-crown">' + F.ic('crown', 120) + '</div><div class="ty-t">' + (moi ? L('Vous êtes un tyran', 'You are a tyrant') : F.esc(p.name) + L(' est un tyran', ' is a tyrant')) + '</div><div class="ty-s">' + effets(moi).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div><button type="button" class="btn primary ty-ok">' + L('Compris', 'Got it') + '</button>';
    function fermer() { if (fini) return; fini = true; el.classList.add('out'); setTimeout(function () { el.remove(); }, 600); }
    el.addEventListener('click', fermer); document.body.appendChild(el); if (moi) el.querySelector('.ty-ok').focus({ preventScroll: true }); else setTimeout(fermer, 7000);
  }
  function fiche(p, moi) { return p.tyran ? '<div class="ty-fiche">' + F.ic('crown', 44) + '<div><b>' + L('Tyran', 'Tyrant') + '</b>' + effets(moi).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div></div>' : ''; }
  F.Batailles = { sansDe: sansDe, tyran: annonce, fiche: fiche };
})(window.FOF = window.FOF || {});
