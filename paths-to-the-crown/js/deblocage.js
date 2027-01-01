/* Paths to the Crown - dirigeants à débloquer en jouant, et inscription aux nouvelles (deux choses sans aucun lien).
   Une partie terminée, gagnée ou perdue, donne un dirigeant de plus. Un abandon ne compte pas. Tout est gardé sur cet appareil :
   'fof-parties' = { n: nombre, vues: [[partie, dirigeant]], ann: dirigeant pas encore annoncé }.
   'fof-heroes' = '1' : débloqués avant la 1.0, ils le restent. */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var CLE = 'fof-parties', memoire = null, $ = function (i) { return document.getElementById(i); }, esc = function (s) { return F.esc(s); };
  function lire() {
    var o = null; try { o = JSON.parse(localStorage.getItem(CLE)); } catch (e) {}
    o = o || memoire || {}; return { n: Math.max(0, +o.n || 0), vues: Array.isArray(o.vues) ? o.vues : [], ann: o.ann || '' };
  }
  function ecrire(o) { memoire = o; try { localStorage.setItem(CLE, JSON.stringify(o)); } catch (e) {} }
  function tous() { try { return localStorage.getItem('fof-heroes') === '1'; } catch (e) { return false; } }
  function eus() { return tous() ? F.LOCKED_LEADERS.length : Math.min(lire().n, F.LOCKED_LEADERS.length); }
  // parties qu'il reste à terminer pour ce dirigeant ; 0 : il est jouable
  function reste(k) { var i = F.LOCKED_LEADERS.indexOf(k); return i < 0 ? 0 : Math.max(0, i + 1 - eus()); }
  function encore(n) { return L('encore ' + n + ' partie' + (n > 1 ? 's' : ''), n + ' more game' + (n > 1 ? 's' : '')); }
  function suivant() { return F.LOCKED_LEADERS.filter(reste)[0] || ''; }

  /* En ligne (siege >= 0) : mon siège. Sur un seul écran : toutes les personnes assises. Une personne éliminée a fini sa partie. */
  function finie(st, siege) {
    if (siege !== null) { var p = st.players[siege]; return !!p && !p.bot && !p.abandon && (!!st.winner || !p.alive); }
    var h = st.players.filter(function (q) { return !q.bot && !q.abandon; });
    return h.length > 0 && (!!st.winner || !h.some(function (q) { return q.alive; }));
  }
  function nom(st) { return st.t0 + '-' + st.seed; }
  function voir(st, siege) {
    if (!st || st.lecon || !finie(st, siege)) return;   // la leçon n'est pas une partie
    var o = lire(), id = nom(st); if (o.vues.some(function (v) { return v[0] === id; })) return;
    var k = suivant(); o.n++; o.vues.push([id, k]); o.vues = o.vues.slice(-30); if (k) o.ann = k; ecrire(o);
  }
  function suite() {
    var s = suivant(), n = F.LOCKED_LEADERS.filter(reste).length;
    return s ? L('Encore ' + n + ' partie' + (n > 1 ? 's' : '') + ' à terminer pour les avoir tous.', n + ' more game' + (n > 1 ? 's' : '') + ' to finish to get them all.') : L('Vous avez maintenant tous les dirigeants.', 'You now have every lord.');
  }
  function gagne(k) { return '<b>' + L('Nouveau dirigeant : ', 'New lord: ') + esc(F.LEADERS[k].name) + '</b>'; }
  // ligne de l'écran de victoire
  function annonce(st) {
    var o = lire(), v = o.vues.filter(function (x) { return x[0] === nom(st); })[0]; if (!v || !v[1]) return '';
    if (o.ann) { o.ann = ''; ecrire(o); }
    return '<div class="v-gagne" role="status"><img src="' + F.heroRond(v[1]) + '" alt=""><p>' + gagne(v[1]) + '<span>' + suite() + '</span></p></div>';
  }

  /* ---------- fenêtres, dans #heroPick ---------- */
  function fenetre(h, champ) { var el = $('heroPick'); if (!el) return; el.hidden = false; el.innerHTML = '<div class="modal-bg"><div class="modal db-f" role="dialog" aria-modal="true">' + h + '</div></div>'; var f = el.querySelector(champ || '.btn'); if (f) f.focus(); }
  function bouton(t) { return '<button class="btn" type="button" data-unlockclose="1">' + t + '</button>'; }
  function expliquer(k) {
    fenetre('<h2>' + esc(F.LEADERS[k].name) + '</h2><p>' + esc(F.LEADERS[k].text) + '</p><p><b>' + encore(reste(k)).replace(/^./, function (c) { return c.toUpperCase(); }) + L(' à terminer pour l’avoir.', ' to finish to get this lord.') + '</b></p><p class="muted">' +
      L('Gagnée ou perdue, chaque partie terminée donne un dirigeant de plus. Une partie abandonnée ne compte pas. C’est gardé sur cet appareil.', 'Won or lost, every game you finish gives you one more lord. A game you abandon doesn’t count. This is kept on this device.') +
      '</p><div class="actions">' + bouton(L('Retour aux dirigeants', 'Back to the lords')) + '</div>');
  }
  // gagné dans une partie quittée avant l'écran de victoire : on le dit à l'accueil
  function rappel() {
    var o = lire(), k = o.ann; if (!k || !F.LEADERS[k]) return; o.ann = ''; ecrire(o);
    fenetre('<div class="v-gagne"><img src="' + F.heroRond(k) + '" alt=""><p>' + gagne(k) + '<span>' + suite() + '</span></p></div><div class="actions">' + bouton(L('Fermer', 'Close')) + '</div>');
  }
  function nouvelles() {
    var sortie = ' <a href="' + L('/#contact', '/en/#contact') + '" target="_blank" rel="noopener">' + L('formulaire de contact', 'contact form') + '</a>';
    var partir = '<p class="muted">' + L('Pour vous désinscrire ou faire effacer votre adresse, à tout moment : écrivez-nous par le' + sortie + ' avec cette adresse.', 'To unsubscribe or have your address deleted, at any time: write to us through the' + sortie + ' with that address.') + '</p>';
    if (!F.sbReq || !F.CONFIG.supabaseUrl) return fenetre('<h2>' + L('Les nouvelles du jeu', 'Game news') + '</h2><p>' + L('L’inscription n’est pas ouverte sur cette version du jeu.', 'Sign-up isn’t open on this version of the game.') + '</p><div class="actions">' + bouton(L('Fermer', 'Close')) + '</div>');
    fenetre('<h2>' + L('Les nouvelles du jeu', 'Game news') + '</h2><p>' + L('C’est facultatif, et cela ne donne aucun avantage dans le jeu.', 'This is optional and gives no advantage in the game.') + '</p>' +
      '<label class="fld"><span>' + L('Votre adresse e-mail', 'Your email address') + '</span><input id="nvMail" type="email" inputmode="email" autocomplete="email" placeholder="' + L('vous@exemple.fr', 'you@example.com') + '" maxlength="120"></label>' +
      '<label class="chk"><input id="nvOk" type="checkbox"> <span>' + L('J’accepte de recevoir par e-mail les nouvelles de Paths to the Crown, envoyées par Nube Games : nouvelles versions, conseils de jeu, statistiques.', 'I agree to receive news about Paths to the Crown by email from Nube Games: new versions, gameplay tips, statistics.') + '</span></label>' + partir +
      '<p class="muted">' + L('Votre adresse est conservée chez Supabase, notre hébergeur de base de données (Europe), et n’est transmise à personne d’autre. ', 'Your address is stored with Supabase, our database host (Europe), and is not shared with anyone else. ') + '<a href="' + L('/confidentialite.html', '/en/privacy.html') + '" target="_blank" rel="noopener">' + L('Confidentialité', 'Privacy') + '</a></p>' +
      '<p id="nvErr" class="err" role="alert"></p><div class="actions">' + bouton(L('Fermer', 'Close')) + '<button class="btn primary" type="button" data-nvgo="1">' + L('M’inscrire', 'Sign up') + '</button></div>', '#nvMail');
    fenetre.fin = '<h2>' + L('Demande envoyée', 'Request sent') + '</h2><p>' + L('Si cette adresse n’était pas encore inscrite, elle l’est maintenant. Si elle l’était déjà, rien n’a changé.', 'If this address wasn’t signed up yet, it is now. If it already was, nothing has changed.') + '</p>' + partir + '<div class="actions">' + bouton(L('Fermer', 'Close')) + '</div>';
  }
  function envoyer(b) {
    var mail = $('nvMail').value.trim(), err = $('nvErr');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) { err.textContent = L('Entrez une adresse e-mail valide.', 'Enter a valid email address.'); return; }
    if (!$('nvOk').checked) { err.textContent = L('Cochez la case si vous voulez recevoir les nouvelles.', 'Tick the box if you want to receive the news.'); return; }
    err.textContent = ''; b.disabled = true;
    // adresse déjà inscrite : la base refuse le doublon. Une seule réponse, vraie dans les deux cas, pour ne rien dire de qui est inscrit
    F.sbReq('POST', 'newsletter_signups', { email: mail.slice(0, 120), consent: true, source: 'nouvelles' }, 'return=minimal').catch(function (e) { if (!/23505|duplicate|409/i.test(e && e.message || '')) throw e; })
      .then(function () { if ($('nvMail')) fenetre(fenetre.fin); }, function () { if (!$('nvErr')) return; $('nvErr').textContent = L('Envoi impossible pour le moment. Réessayez plus tard.', 'Couldn’t send it for now. Try again later.'); b.disabled = false; });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-nouvelles],[data-nvgo]'); if (!b) return; if (b.dataset.nvgo) envoyer(b); else F.Acces.quinze(nouvelles); });
  document.addEventListener('keydown', function (e) { var f = e.key === 'Escape' && document.querySelector('#heroPick:not([hidden]) .db-f [data-unlockclose]'); if (f) f.click(); });

  F.leaderLocked = function (k) { return reste(k) > 0; };
  F.Deblocage = { voir: voir, annonce: annonce, expliquer: expliquer, rappel: rappel, note: function (k) { var n = reste(k); return n ? encore(n) : ''; },
    resume: function () { var k = suivant(), n = F.LOCKED_LEADERS.length; return k ? L(eus() + ' dirigeant' + (eus() > 1 ? 's' : '') + ' débloqué' + (eus() > 1 ? 's' : '') + ' sur ' + n + '. Prochain : ', eus() + ' of ' + n + ' lords unlocked. Next: ') + F.LEADERS[k].name + L(', encore 1 partie à terminer.', ', 1 more game to finish.') : ''; },
    court: function () { var k = suivant(); return k ? F.LEADERS[k].name.split(' ')[0] + L(' : encore 1 partie', ': 1 more game') : ''; } };
})(window.FOF = window.FOF || {});
