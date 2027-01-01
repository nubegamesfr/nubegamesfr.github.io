/* Entrée du jeu : « Jouer avec des amis » (créer, ou entrer un code), « Jouer seul », et l'arrivée d'un ami invité.
   Les clics restent traités par main.js (data-mode, data-blason) : ici, seulement l'écran. Français et anglais. */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  function $(i) { return document.getElementById(i); } function esc(s) { return F.esc(String(s)); }
  var s = $('setup'), mn = null; if (!s) return;
  function hex(id) { return (F.PLAYER_COLORS.filter(function (c) { return c.id === id; })[0] || F.PLAYER_COLORS[0]).hex; }
  function ecu(texte, coul, t) { return F.Blasons && texte ? F.Blasons.html(texte, coul, t) : ''; }

  /* ---------- accueil ---------- */
  function monter() {
    var vieux = s.querySelector('.a-jouer'), carte = s.querySelector('.mode-grid'), code = $('joinCode'), err = $('netErr'), note = $('onlineNote'), M = F.Blason && F.Blason.MODELES, trois = '';
    if (!vieux || !carte || !code || mn) return;
    if (M) [[0, 'azure'], [3, 'emerald'], [1, 'gold']].forEach(function (x) { trois += ecu(F.Blason.ecrire(M[x[0]]), hex(x[1]), 54); });
    mn = document.createElement('div'); mn.className = 'mn'; mn.innerHTML =
      '<div class="mn-un"><button type="button" class="mn-p" data-menu="amis"><span><b>' + L('Jouer avec des amis', 'Play with friends') + '</b><em>' + L('Chacun sur son téléphone ou son ordinateur', 'Everyone on their own phone or computer') + '</em></span><span class="mn-ecus" aria-hidden="true">' + trois + '</span></button>' +
      '<button type="button" class="mn-p clair" data-mode="vite"><span><b>' + L('Jouer seul', 'Play solo') + '</b><em>' + L('Contre trois ordinateurs', 'Against three computers') + '</em></span><img class="mn-tete" src="assets/lobby/h_odon.webp" width="62" height="62" alt=""></button>' +
      '<div class="mn-l"><button type="button" data-mode="local">' + L('Préparer une partie', 'Set up a game') + '</button>' + (F.Blasons ? '<button type="button" data-blason="1">' + L('Mon blason', 'My crest') + '</button>' : '') + '</div></div>' +
      '<div class="mn-deux mn-pan" hidden><div class="mn-h"><h2 tabindex="-1">' + L('Jouer avec des amis', 'Play with friends') + '</h2><button type="button" class="mn-lien" data-menu="retour">' + L('Retour', 'Back') + '</button></div><div class="mn-avis"></div>' +
      '<p>' + L('Créez la partie, puis envoyez le lien à vos amis.', 'Create the game, then send your friends the link.') + '</p><button type="button" class="mn-r" data-mode="create">' + L('Créer une partie', 'Create a game') + '</button>' +
      '<div class="mn-ou">' + L('ou', 'or') + '</div><h3 id="mnCode">' + L('Un ami vous a donné un code\u00a0?', 'Did a friend give you a code?') + '</h3><div class="mn-code"><i></i><i></i><i></i><i></i><i></i></div><button type="button" class="mn-rej" id="joinBtn" data-mode="join">' + L('Rejoindre la partie', 'Join the game') + '</button></div>';
    var b = $('joinBtn'); if (b) b.remove(); carte.parentNode.insertBefore(mn, carte); vieux.hidden = true; carte.hidden = true;   // le champ du nom reste dans la page : main.js le lit, l'écran suivant le remplit
    mn.querySelector('.mn-code').appendChild(code); code.removeAttribute('maxlength'); code.removeAttribute('placeholder'); code.removeAttribute('aria-label'); code.setAttribute('aria-labelledby', 'mnCode'); code.setAttribute('autocapitalize', 'characters'); code.setAttribute('spellcheck', 'false');
    code.addEventListener('input', lettres); code.addEventListener('focus', lettres); code.addEventListener('blur', lettres);
    var av = mn.querySelector('.mn-avis'); if (note) av.appendChild(note); if (err) av.appendChild(err);
    s.classList.add('menu-a'); mn.addEventListener('click', function (e) { var x = e.target.closest('[data-menu]'); if (!x) return; if (x.dataset.menu !== 'amis') return vue(false, true); F.Acces.enLigne(function () { vue(true, true); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mn.querySelector('.mn-deux').hidden && s.dataset.etape === 'mode' && !document.querySelector('.mn-inv,.bz,.gq,.modal')) vue(false, true); });
    var q = new URLSearchParams(location.search).get('salon'); if (q) { code.value = F.normCode(q); vue(true); } lettres();
  }
  // un lien collé en entier dans la case du code marche aussi
  function lettres() { var c = $('joinCode'), m = /salon=([a-z0-9]{5})/i.exec(c.value), v = F.normCode(m ? m[1] : c.value), ici = document.activeElement === c; if (c.value !== v) c.value = v; c.parentNode.querySelectorAll('i').forEach(function (i, k) { i.textContent = v[k] || ''; i.className = ici && k === Math.min(v.length, 4) ? 'ici' : ''; }); }
  function vue(amis, focus) {
    var en = !F.onlineEnabled || F.onlineEnabled(); mn.querySelector('.mn-un').hidden = amis; mn.querySelector('.mn-deux').hidden = !amis; s.classList.toggle('menu-amis', amis); s.scrollTop = 0;
    mn.querySelectorAll('.mn-deux [data-mode]').forEach(function (b) { b.disabled = !en; }); $('joinCode').disabled = !en; if (!amis && $('netErr')) $('netErr').textContent = '';
    if (focus) mn.querySelector(amis ? '.mn-deux h2' : '[data-menu=amis]').focus({ preventScroll: true });
  }

  /* ---------- l'ami invité : qui invite, son nom, un bouton. Appelé par FOF.Lobby.embarquer en mode « join » ----------
     faire(nom) rejoint le salon. outils.blason() ouvre l'éditeur complet, outils.partir(v) prépare la traversée. */
  function inviter(opt, faire, outils) {
    var b = $('joinBtn'), mot = b && b.textContent, err = $('netErr'); if (document.querySelector('.mn-inv')) return;
    function dire(m) { vue(true); if (err) err.textContent = m; }
    if (b) { b.disabled = true; b.textContent = L('On cherche la partie…', 'Looking for the game…'); }
    F.voirSalon(opt.code).then(function (row) {
      var moi = null; try { moi = sessionStorage.getItem('fof-cid'); } catch (e) {}
      if (row.seats.some(function (x) { return x.cid === moi; })) return Promise.resolve(faire(opt.nom)).catch(function (e) { dire(e.message); });   // déjà assis : il reprend sa place
      if (row.status !== 'lobby') return dire(L('Cette partie a déjà commencé. Demandez à vos amis d’en créer une autre.', 'This game has already started. Ask your friends to create another one.'));
      if (row.seats.length >= 6) return dire(L('Cette partie est complète : 6 joueurs sont déjà à la table.', 'This game is full: 6 players are already at the table.'));
      ecran(row);
    }, function (e) { dire(e && e.status === undefined && /:/.test(e.message || '') ? L('Aucune partie avec le code ', 'No game with the code ') + opt.code + L('. Vérifiez-le avec votre ami.', '. Check it with your friend.') : e && e.message || L('Le jeu ne répond pas. Réessayez.', 'The game isn’t responding. Try again.')); }).then(function () { if (b) { b.disabled = false; b.textContent = mot; } });

    function ecran(row) {
      var h = row.seats.filter(function (x) { return x.cid === row.host_id; })[0] || row.seats[0], n = row.seats.length, B = F.Blasons, d = document.createElement('div'), nom = opt.nom || '', occupe = false, avant = document.activeElement;
      try { nom = nom || localStorage.getItem('fof-name') || ''; } catch (e) {}
      function bl(x, t) { return B ? ecu(B.texte(x.blason, x.color), hex(x.color), t) : ''; }
      d.className = 'mn-inv'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'mnInv');
      d.innerHTML = '<form class="mn-pan"><div class="mn-hote">' + bl(h, 96) + '</div><h2 id="mnInv">' + L(esc(F.filtrer(h.name)) + ' vous invite', esc(F.filtrer(h.name)) + ' invited you') + '</h2><p>' + (n < 2 ? L('La partie vous attend.', 'The game is waiting for you.') : L(n + ' joueurs sont déjà à la table.', n + ' players are already at the table.')) + '</p>' +
        '<label>' + L('Votre nom', 'Your name') + F.Acces.champNom(nom, 'enterkeyhint="go"') + '</label><p class="mn-dit" role="alert"></p><button type="submit" class="mn-r">' + L('Rejoindre la partie', 'Join the game') + '</button><div class="mn-l">' + (F.Blason ? '<button type="button" data-inv="blason">' + L('Choisir mon blason', 'Choose my crest') + '</button>' : '') + '<button type="button" data-inv="non">' + L('Retour', 'Back') + '</button></div></form>';
      document.body.appendChild(d); s.inert = true; document.documentElement.classList.add('embarque');
      var i = d.querySelector('input,select'), ok = d.querySelector('[type=submit]'), dit = d.querySelector('.mn-dit');
      function clore() { d.remove(); s.inert = false; document.removeEventListener('keydown', touche); document.documentElement.classList.remove('embarque'); }
      function non() { clore(); vue(true); if (avant && avant.isConnected) avant.focus(); }
      function touche(e) { if (e.key === 'Escape' && !document.querySelector('.bz,.gq')) non(); } document.addEventListener('keydown', touche);
      function aller() {
        if (occupe) return; occupe = true; ok.disabled = true; dit.textContent = '';
        try { localStorage.setItem('fof-name', nom); if (F.Blason && !F.Blason.charger()) { var M = F.Blason.MODELES; localStorage.setItem('fof-blason', F.Blason.ecrire(M[Math.random() * M.length | 0])); } } catch (e) {}
        outils.partir(true); Promise.resolve(faire(nom)).then(clore, function (e) { outils.partir(false); occupe = false; ok.disabled = false; dit.textContent = e && e.message || L('Le jeu ne répond pas. Réessayez.', 'The game isn’t responding. Try again.'); });
      }
      d.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); nom = i.value.trim().slice(0, 16); if (!nom) { dit.textContent = L('Écrivez votre nom pour rejoindre la partie.', 'Enter your name to join the game.'); return i.focus(); } var G = F.Graphismes; if (G && G.attend()) G.demander(aller); else aller(); });
      d.addEventListener('click', function (e) { var x = e.target.closest('[data-inv]'); if (!x) return; if (x.dataset.inv === 'non') return non(); opt.nom = i.value.trim(); outils.blason(function (v) { return Promise.resolve(faire(v)).then(clore); }); });
      if (!nom && innerWidth > 820) i.focus(); else ok.focus({ preventScroll: true });
    }
  }
  F.Menu = { vue: vue, inviter: inviter };
  // après salon.js : l'onglet « En ligne » disparaît, tout est sous « Jouer »
  document.addEventListener('DOMContentLoaded', function () { var o = s.querySelector('[data-onglet-jeu=ligne]'); if (o) o.remove(); if (F.salonOnglet) F.salonOnglet('solo'); });
  monter();
})(window.FOF = window.FOF || {});
