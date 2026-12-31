/* Entrée du jeu et salon : onglets du téléphone, icônes au pinceau, envoi du lien. Aucune règle de jeu, aucun échange avec le serveur ici. */
(function (F) {
  'use strict';
  var s = document.getElementById('setup'), tel = matchMedia('(max-width:620px)');
  if (!s) return;
  function appuie(sel, attr, v) { s.querySelectorAll(sel).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset[attr] === v)); }); }
  function onglet(v) { s.dataset.onglet = v; appuie('[data-onglet-jeu]', 'ongletJeu', v); s.scrollTop = 0; }
  function vue(v) { s.dataset.vue = v; appuie('[data-vue-salon]', 'vueSalon', v); s.scrollTop = 0; }
  F.salonVue = vue;
  F.salonOnglet = onglet;
  s.addEventListener('click', function (e) {
    var b = e.target.closest('[data-onglet-jeu],[data-vue-salon],[data-partager]'); if (!b) return;
    if (b.dataset.ongletJeu) return onglet(b.dataset.ongletJeu);
    if (b.dataset.vueSalon) return vue(b.dataset.vueSalon);
    var l = document.getElementById('roomLink'), c = document.getElementById('roomCode');
    navigator.share({ title: 'Paths to the Crown', text: b.dataset.partager + ' ' + c.textContent, url: l.value }).catch(function () {});
  });
  if (navigator.share && tel.matches) document.documentElement.classList.add('partage');
  document.addEventListener('DOMContentLoaded', function () {
    s.querySelectorAll('[data-ics]').forEach(function (x) { x.innerHTML = F.icS(x.dataset.ics, +x.dataset.icsT || 28); });
    var bug = document.getElementById('bugBtn2'); if (bug) bug.innerHTML = F.icS('bug', 24);
    // un lien d'invitation ouvre directement l'onglet « En ligne »
    onglet(/[?&]salon=/.test(location.search) ? 'ligne' : 'solo'); vue('joueurs');
  });
})(window.FOF = window.FOF || {});
