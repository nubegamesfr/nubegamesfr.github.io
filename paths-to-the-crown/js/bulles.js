/* Paths to the Crown - le tchat pendant la partie : chaque message en bulle sous le portrait de son auteur, comme dans le salon,
   et l'interrupteur du tchat ('fof-tchat' = '0' : coupé, gardé sur cet appareil). Le tchat lui-même garde l'historique (extras.js). */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var coupe = false, boite = null, actives = {}, files = {}, horloge = null;
  try { coupe = localStorage.getItem('fof-tchat') === '0'; } catch (e) {}
  F.tchatCoupe = function () { return coupe; };
  F.tchatCouper = function (v) {
    coupe = !!v; try { if (coupe) localStorage.setItem('fof-tchat', '0'); else localStorage.removeItem('fof-tchat'); } catch (e) {}
    if (coupe) vider(); document.dispatchEvent(new Event('fof-tchat'));
  };
  F.tchatMots = function () { return { couper: L('Couper le tchat', 'Mute chat'), remettre: L('Remettre le tchat', 'Unmute chat'), dit: L('Tchat coupé : ni bulle, ni son, ni pastille. Les messages restent lisibles ici.', 'Chat muted: no bubbles, no sound, no badge. You can still read messages here.') }; };

  // connexion coupée pendant une partie en ligne : un bandeau, retiré peu après le retour
  var bandeau = null, finBandeau = 0;
  document.addEventListener('fof-reseau', function (e) {
    clearTimeout(finBandeau); if (e.detail === null) { if (bandeau) bandeau.hidden = true; return; }
    if (!bandeau) { bandeau = document.createElement('div'); bandeau.id = 'reseau'; bandeau.setAttribute('role', 'status'); document.body.appendChild(bandeau); }
    bandeau.hidden = false; bandeau.classList.toggle('ok', e.detail);
    bandeau.textContent = e.detail ? L('Connexion revenue.', 'Back online.') : L('Connexion perdue. La partie reprendra dès qu’elle revient.', 'Connection lost. The game will resume when it returns.');
    if (e.detail) { finBandeau = setTimeout(function () { bandeau.hidden = true; }, 3000); setTimeout(function () { if (F.rerender) F.rerender(); }, 1200); }
  });
  function vider() { Object.keys(actives).forEach(function (k) { actives[k].el.remove(); }); actives = {}; files = {}; clearInterval(horloge); horloge = null; }
  function auteur(m) { var st = F.currentState && F.currentState(); return st ? st.players.filter(function (p) { return p.color === m.color; })[0] : null; }
  function recu(m) {
    if (coupe) return; var p = auteur(m), g = document.getElementById('game'); if (!p || !g || g.hidden) return;
    var f = files[p.id] = files[p.id] || []; f.push({ nom: F.filtrer(p.name), mot: F.tchatDit ? F.tchatDit(m.msg) : m.msg }); if (f.length > 3) f.shift();
    if (!horloge) horloge = setInterval(tour, 250); tour();
  }
  function tour() {
    var g = document.getElementById('game'); if (!g || g.hidden) return vider(); var t = Date.now(), reste = 0;
    Object.keys(files).forEach(function (id) {
      var a = actives[id], f = files[id]; if (a && t - a.t > (f.length ? 1800 : a.duree)) { a.el.remove(); delete actives[id]; a = null; }
      if (!a && f.length) montrer(id, f.shift()); if (actives[id] || f.length) reste++;
    });
    if (!reste) return vider(); placer();
  }
  function montrer(id, x) {
    if (!boite) { boite = document.createElement('div'); boite.className = 'tb-boite'; boite.setAttribute('role', 'log'); boite.setAttribute('aria-live', 'polite'); document.body.appendChild(boite); }
    var d = document.createElement('div'); d.className = 'tb'; d.innerHTML = '<span><b></b><q></q></span>'; d.querySelector('b').textContent = x.nom + L(' : ', ': '); d.querySelector('q').textContent = x.mot;
    boite.appendChild(d); actives[id] = { el: d, t: Date.now(), duree: Math.min(8000, 4000 + 40 * x.mot.length) };
  }

  /* ---------- où la mettre : sous le portrait ; à côté si un bouton est dessous ; en haut si le portrait n'est pas à l'écran ---------- */
  function touche(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  function boutons() {
    var tel = document.documentElement.classList.contains('tel');
    return [].slice.call(document.querySelectorAll('button,a[href],input,select,textarea,[role=button]')).filter(function (b) {
      if (b.closest('.tb-boite') || !tel && b.closest('#players')) return false; var r = b.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight * .6) return false;
      var h = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.max(0, r.top + r.height / 2)); return !!h && (b.contains(h) || h.contains(b) && h !== document.body && h !== document.documentElement);
    }).concat(tel && [].slice.call(document.querySelectorAll('#roundChip,#phases')) || []).map(function (b) { var r = b.getBoundingClientRect(); return { left: r.left - 6, right: r.right + 6, top: r.top - 2, bottom: r.bottom + 2 }; });
  }
  function ancre(id, tel) {
    var e = tel ? document.querySelector('#players [data-joueur="' + id + '"]') : document.querySelector('#players [data-heroinfo="' + id + '"]'); if (!e) return null;
    if (!tel) e = e.closest('.fanion') || e; var r = e.getBoundingClientRect(); if (r.width < 4 || r.right > innerWidth + 8) return null;
    if (tel) { var h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !e.contains(h)) return null; } return r;
  }
  function placer() {
    var tel = document.documentElement.classList.contains('tel'), B = boutons(), deja = [];
    Object.keys(actives).forEach(function (id) {
      var d = actives[id].el, r = ancre(id, tel), large = tel ? 190 : r ? Math.max(150, Math.min(260, r.width + 8)) : 260; d.className = 'tb'; d.style.maxWidth = large + 'px';
      var w = d.offsetWidth, h = d.offsetHeight, x, y, libre = function (x, y) { var q = { left: x, right: x + w, top: y, bottom: y + h }; return !B.concat(deja).some(function (b) { return touche(q, b); }); };
      function nommer() { d.className = 'tb loin'; w = d.offsetWidth; h = d.offsetHeight; }
      // cherche la place la plus proche qui ne cache aucun bouton ni une autre bulle ; sinon la bulle attend, invisible
      function chercher() {
        nommer(); for (var k = 0; k < 9; k++) for (var i = 0; i * 24 < innerWidth; i++) for (var s = 1; s > -2; s -= 2) {
          var u = Math.min(innerWidth - w - 6, Math.max(6, x + s * i * 24)), v = y + k * 30; if (v + h < innerHeight * .6 && libre(u, v)) { x = u; y = v; return true; } } return false;
      }
      var ok = true;
      if (r) {
        x = Math.min(innerWidth - w - 6, Math.max(6, r.left + r.width / 2 - w / 2)); y = r.bottom + (tel ? 12 : 4);
        if (libre(x, y)) d.style.setProperty('--pointe', Math.max(14, Math.min(w - 14, r.left + r.width / 2 - x)) + 'px'); else ok = chercher();
      } else { d.style.maxWidth = Math.min(300, innerWidth - 24) + 'px'; x = 8; y = tel ? 66 : 110; ok = chercher(); }
      d.style.visibility = ok ? '' : 'hidden'; if (!ok) { actives[id].t = Date.now(); return; }
      d.style.left = Math.round(x) + 'px'; d.style.top = Math.round(y) + 'px'; deja.push({ left: x, right: x + w, top: y, bottom: y + h });
    });
  }
  addEventListener('resize', function () { if (horloge) placer(); });
  /* ---------- signaler un message : le bouton ouvre la fenêtre de signaler-tchat.js ---------- */
  var vus = {};
  F.boutonSignaler = function (m, moi, net) {
    if (moi || !m.id) return ''; var h = F.boutonMasquer(m); if (F.Emotes.est(m.msg) || !F.signalerTchat.peut(net, m)) return '<span class="tb-act">' + h + '</span>'; vus[m.id] = { m: m, net: net }; var t = L('Signaler ce message', 'Report this message');
    return '<span class="tb-act">' + h + '<button type="button" class="tb-b tb-sig" data-sig="' + (+m.id) + '" title="' + t + '" aria-label="' + t + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 5c5-3 7 3 13 0v9c-6 3-8-3-13 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg></button></span>';
  };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.tb-sig'), x = b && vus[b.dataset.sig]; if (x) { e.preventDefault(); e.stopPropagation(); F.signalerTchat.ouvrir(x.net, x.m, function () { document.dispatchEvent(new Event('fof-tchat')); }); } }, true);
  /* ---------- exclu par l'hôte : les derniers messages restent là, avec « Signaler ». Le serveur l'accepte encore 24 h ---------- */
  F.ecranExclu = function (msgs, net, enPartie) {
    var d = document.createElement('dialog'), avant = document.activeElement; d.className = 'tb-exclu'; d.setAttribute('aria-labelledby', 'exclu-titre');
    msgs = msgs.slice(-40);
    function fermer() { d.close(); }
    function lister() {
      var l = d.querySelector('.tb-ex-l'), h = msgs.filter(function (m) { return !F.masque(m); }).map(function (m) { return '<p><b>' + F.esc(m.name) + L(' :', ':') + '</b> <span>' + F.esc(F.Emotes.dit(m.msg)) + '</span>' + F.boutonSignaler(m, m.cid === net.cid, net) + '</p>'; }).join('') + F.masquesHtml(msgs);
      l.innerHTML = h; d.querySelector('.tb-ex-m').hidden = !h;
    }
    d.innerHTML = '<h2 id="exclu-titre">' + L('Vous avez été exclu', 'You have been removed') + '</h2><p>' + (enPartie ? L('L’hôte vous a exclu de la partie : l’ordinateur joue à votre place. Vous pouvez continuer à la regarder.', 'The host removed you from the game: the computer plays for you. You can keep watching.') : L('L’hôte vous a retiré de ce salon.', 'The host removed you from this room.')) + '</p>' +
      '<div class="tb-ex-m"><h3>' + L('Derniers messages', 'Latest messages') + '</h3><p>' + L('Un message pose problème ? Signalez-le avec le drapeau, pendant 24 heures.', 'Is a message a problem? Report it with the flag, within 24 hours.') + '</p><div class="tb-ex-l" tabindex="0"></div></div><button type="button" class="tb-ex-f">' + L('Fermer', 'Close') + '</button>';
    document.body.appendChild(d); lister(); d.querySelector('.tb-ex-f').onclick = fermer; document.addEventListener('fof-tchat', lister);
    d.addEventListener('keydown', function (e) { e.stopPropagation(); });
    d.addEventListener('close', function () { document.removeEventListener('fof-tchat', lister); d.remove(); if (avant && avant.isConnected) avant.focus(); });
    d.showModal(); var l = d.querySelector('.tb-ex-l'); l.scrollTop = l.scrollHeight; d.querySelector('.tb-ex-f').focus({ preventScroll: true });
  };
  F.Bulles = { recu: recu, vider: vider };
})(window.FOF = window.FOF || {});
