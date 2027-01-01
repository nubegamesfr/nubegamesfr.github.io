/* Paths to the Crown - bouton animations, signalement de bug, tchat du mode en ligne */
(function (FOF) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return FOF.esc(s); };

  /* ---------- animations on/off ---------- */
  FOF.animOn = true;
  try { if (localStorage.getItem('fof-anim') === '0') FOF.animOn = false; } catch (e) {}
  function applyAnim() {
    document.body.classList.toggle('no-anim', !FOF.animOn);
    var b = $('animBtn'); if (b) { b.setAttribute('aria-pressed', String(FOF.animOn)); b.title = FOF.animOn ? 'Désactiver les animations' : 'Activer les animations'; b.classList.toggle('off', !FOF.animOn); }
  }

  /* ---------- signaler un bug ---------- */
  function openBug() {
    if (FOF.Acces.jeune()) return;
    var el = $('bugModal');
    el.innerHTML = '<div class="modal-bg"><div class="modal"><h2>' + FOF.ic('bug', 20) + ' Signaler un bug</h2>'+'<p class="muted">Décrivez ce qui s’est passé et ce que vous attendiez. L’état de la partie est joint automatiquement pour nous aider à reproduire le problème.</p>' +
      '<textarea id="bugText" rows="6" maxlength="3000" placeholder="Ex. : j’ai acheté une unité mais je ne pouvais la déployer nulle part…"></textarea>' +
      '<input id="bugContact" maxlength="120" placeholder="Votre nom ou contact (facultatif)">' +
      (FOF.currentState && FOF.currentState() && FOF.currentState().graine ? '<p class="muted">Carte numéro ' + FOF.currentState().graine + ', ' + FOF.currentState().n + ' joueurs.</p>' : '') +
      '<p class="err" id="bugErr"></p><div class="actions"><button class="btn" data-bugclose="1">Annuler</button><button class="btn primary" data-bugsend="1">Envoyer</button></div></div></div>';
    el.hidden = false; setTimeout(function () { var t = $('bugText'); if (t) t.focus(); }, 50);
  }
  function sendBug(btn) {
    var msg = ($('bugText').value || '').trim(); if (msg.length < 5) { $('bugErr').textContent = 'Décrivez le problème en quelques mots.'; return; }
    var st = FOF.currentState && FOF.currentState(), net = FOF.currentNet && FOF.currentNet();
    var ctx = { version: FOF.CONFIG.version, url: location.href, ua: navigator.userAgent, screen: innerWidth + 'x' + innerHeight,
      mode: net ? 'online' : st ? 'local' : 'accueil', room: net ? net.code : null,
      phase: st ? st.phase : null, round: st ? st.round : null, turn: st ? st.turnNo : null, cur: st ? st.cur : null, graine: st && st.graine || FOF.derniereGraine || null, plateau: FOF.p3d ? '3d' : '2d' };
    var row = { message: msg, contact: ($('bugContact').value || '').trim().slice(0, 120) || null, context: ctx, state: st || null };
    btn.disabled = true;
    if (!FOF.sbReq || !FOF.CONFIG.supabaseUrl) { $('bugErr').textContent = 'Envoi impossible (serveur non configuré).'; btn.disabled = false; return; }
    FOF.sbReq('POST', 'bug_reports', row, 'return=minimal').then(function () {
      $('bugModal').innerHTML = '<div class="modal-bg"><div class="modal" style="text-align:center"><h2>Merci !</h2><p>Votre signalement a bien été envoyé.</p><div class="actions" style="justify-content:center"><button class="btn primary" data-bugclose="1">Fermer</button></div></div></div>';
    }, function (e) { $('bugErr').textContent = 'Envoi impossible : ' + e.message; btn.disabled = false; });
  }

  /* ---------- tchat (parties en ligne) ---------- */
  var chat = { open: false, last: 0, code: null, timer: null, unread: 0, msgs: [], premier: true };
  function chatRoom() { var net = FOF.currentNet && FOF.currentNet(); return net ? net : null; }
  function chatTick() {
    var net = chatRoom();
    $('chatBtn').hidden = !net;
    if (!net) { $('chatPanel').hidden = true; if (chat.code) { chat.code = null; chat.msgs = []; chat.last = 0; } return; }
    if (chat.code !== net.code) { chat.code = net.code; chat.msgs = []; chat.last = 0; chat.unread = 0; chat.premier = true; if (FOF.Bulles) FOF.Bulles.vider(); renderChat(); }
    FOF.chatList(net, chat.last).then(function (rows) {
      var premier = chat.premier, muet = FOF.tchatCoupe && FOF.tchatCoupe(); chat.premier = false;
      rows = (rows || []).filter(function (r) { return r.id > chat.last; });   // deux lectures en même temps : pas deux bulles
      if (!rows || !rows.length) return;
      rows = rows.filter(function (r) { chat.last = Math.max(chat.last, r.id); return !(FOF.memeDuTchat && FOF.memeDuTchat(r, net)); }); if (!rows.length) return; // un meme envoye n'est pas un message
      rows.forEach(function (r) { chat.msgs.push(r); if (FOF.masque(r)) return; if (!premier && !muet && !chat.open && r.cid !== net.cid) chat.unread++; if (!premier && !muet && FOF.Bulles) FOF.Bulles.recu(r); });
      if (chat.msgs.length > 200) chat.msgs = chat.msgs.slice(-200);
      if (!premier && !muet && rows.some(function (r) { return r.cid !== net.cid && !FOF.masque(r); }) && FOF.sfx) FOF.sfx(chat.open ? 'tap' : 'select');
      renderChat();
    }).catch(function () {});
  }
  function hex(id) { var c = (FOF.PLAYER_COLORS || []).filter(function (x) { return x.id === id; })[0]; return c ? c.hex : '#ccc'; }
  // REFONTE : le blason du joueur à côté de son nom, pour ne pas dépendre de la couleur seule
  function ecu(id) { var st = FOF.currentState && FOF.currentState(), q = st && st.players.filter(function (p) { return p.color === id; })[0]; return q && FOF.Table ? FOF.Table.blason({ color: function () { return hex(id); } }, q.id, 18) : ''; }
  function renderChat() {
    var muet = FOF.tchatCoupe && FOF.tchatCoupe(), mots = FOF.tchatMots && FOF.tchatMots(), t = $('chatMute'); if (t && mots) { t.textContent = muet ? mots.remettre : mots.couper; t.setAttribute('aria-pressed', String(!!muet)); $('chatMuet').hidden = !muet; $('chatMuet').textContent = mots.dit; }
    var b = $('chatBtn'); if (b) b.classList.toggle('coupe', !!muet); if (b) b.innerHTML = FOF.ic('chat', 17) + (chat.unread ? '<span class="badge">' + (chat.unread > 99 ? '99+' : chat.unread) + '</span>' : '');
    var list = $('chatList'); if (!list) return;
    var moi = chatRoom(); list.innerHTML = chat.msgs.filter(function (m) { return !FOF.masque(m); }).map(function (m) { return '<div class="cmsg" style="--pc:' + hex(m.color) + '"><b>' + ecu(m.color) + esc(m.name) + '</b> ' + esc(FOF.Emotes.dit(m.msg)) + (FOF.boutonSignaler ? FOF.boutonSignaler(m, moi && m.cid === moi.cid, moi) : '') + '</div>'; }).join('') + FOF.masquesHtml(chat.msgs) || '<div class="muted">Aucun message. Dites bonjour !</div>';
    list.scrollTop = list.scrollHeight;
  }
  function sendChat() {
    var net = chatRoom(), inp = $('chatInput'); if (!net || !inp) return;
    var msg = inp.value.trim().slice(0, 300); if (!msg) return;
    inp.value = '';
    FOF.chatSend(net, msg).then(chatTick, function (e) { inp.value = msg; FOF.tchatErreur(e); });
  }
  FOF.tchatMessages = function () { return chat.msgs; };
  FOF.tchatErreur = function (e) { alertLine('Message non envoyé : ' + e.message); };
  function alertLine(t) { var l = $('chatList'); if (l) { l.insertAdjacentHTML('beforeend', '<div class="err">' + esc(t) + '</div>'); l.scrollTop = l.scrollHeight; } }

  document.addEventListener('DOMContentLoaded', function () {
    applyAnim();
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('#animBtn,#bugBtn,#bugBtn2,#chatBtn,[data-bugclose],[data-bugsend],[data-chatsend],[data-chatclose],#chatMute'); if (!t) return;
      if (t.id === 'animBtn') { FOF.animOn = !FOF.animOn; try { localStorage.setItem('fof-anim', FOF.animOn ? '1' : '0'); } catch (x) {} applyAnim(); if (FOF.rerender) FOF.rerender(); }
      if (t.id === 'bugBtn' || t.id === 'bugBtn2') openBug();   // v1.9.28 : bugBtn2 n'a plus d'onclick (CSP)
      if (t.dataset.bugclose) { $('bugModal').hidden = true; $('bugModal').innerHTML = ''; }
      if (t.dataset.bugsend) sendBug(t);
      if (t.id === 'chatBtn') { chat.open = !$('chatPanel').hidden ? false : true; $('chatPanel').hidden = !chat.open; if (chat.open) { chat.unread = 0; renderChat(); if (FOF.Acces.peut('tchat')) setTimeout(function () { $('chatInput').focus(); }, 30); } else renderChat(); }
      if (t.dataset.chatclose) { chat.open = false; $('chatPanel').hidden = true; }
      if (t.id === 'chatMute') FOF.tchatCouper(!FOF.tchatCoupe());
      if (t.dataset.chatsend) sendChat();
    });
    document.addEventListener('keydown', function (e) { if (e.target.id === 'chatInput' && e.key === 'Enter') { e.preventDefault(); sendChat(); } if (e.key === 'Escape' && !$('bugModal').hidden) { $('bugModal').hidden = true; } });
    document.addEventListener('fof-emote', chatTick);
    document.addEventListener('fof-tchat', function () { chat.unread = 0; renderChat(); });
    chat.timer = setInterval(chatTick, 2500);
  });

  /* ---------- v1.9.15 - habillage : « Encre et braise » par défaut, « Feutre et or » au choix ---------- */
  // Le choix ne se propose qu'en Potato (demande du 01/01/2027) ; en Ultra et Normal, « Encre et braise » pour tous.
  // La préférence reste en mémoire. 'partout' ou 'jamais' changent la règle sans toucher au reste.
  var CHOIX_HABILLAGE = 'potato';
  function auChoix() { return CHOIX_HABILLAGE === 'partout' || CHOIX_HABILLAGE === 'potato' && !document.documentElement.classList.contains('p3d'); }
  function suivreNiveau() {
    var h = document.documentElement, t = 'braise'; h.classList.toggle('habillages', auChoix());
    if (auChoix()) try { t = localStorage.getItem('fof-theme') === 'feutre' ? 'feutre' : 'braise'; } catch (e) {}
    if (h.dataset.theme !== t) { h.dataset.theme = t; majBoutonsHabillage(); if (FOF.rerender) FOF.rerender(); }
  }
  var HABILLAGES = { braise: 'Encre et braise', feutre: 'Feutre et or' };
  function habillage() { var t = document.documentElement.dataset.theme; return HABILLAGES[t] ? t : 'braise'; }
  function majBoutonsHabillage() {
    var cur = habillage(), next = cur === 'braise' ? 'feutre' : 'braise';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.title = 'Habillage : ' + HABILLAGES[cur] + ' (cliquer pour ' + HABILLAGES[next] + ')';
      b.innerHTML = FOF.ic('theme', 16) + (b.classList.contains('setup-theme') ? ' <span>' + HABILLAGES[cur] + '</span>' : '');
      b.setAttribute('aria-label', b.title);
    });
  }
  FOF.setTheme = function (t) {
    if (!HABILLAGES[t]) t = 'braise';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('fof-theme', t); } catch (e) {}
    majBoutonsHabillage();
    if (FOF.rerender) FOF.rerender();
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-theme-toggle]'); if (!b) return;
    FOF.setTheme(habillage() === 'braise' ? 'feutre' : 'braise');
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', majBoutonsHabillage); else majBoutonsHabillage();
  var trois = null; function surNiveau() { var d = document.documentElement.classList.contains('p3d'); if (d !== trois) { trois = d; suivreNiveau(); } }
  surNiveau(); new MutationObserver(surNiveau).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
})(window.FOF = window.FOF || {});
