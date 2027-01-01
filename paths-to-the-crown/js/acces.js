/* Paths to the Crown - question d'âge avant le jeu en ligne et TicTocum, phrases toutes prêtes, joueurs masqués, phrase sous le tchat.
   L'année tapée n'est ni envoyée ni gardée : seule la tranche reste sur l'appareil (clé fof-age : moins13, 13-14, 15-17, 18plus),
   avec la date de la réponse (fof-age-date) : avant 18 ans, la question revient au bout d'un an. */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en', R = document.documentElement; function L(f, e) { return EN ? e : f; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function lire(k, s) { try { return (s || localStorage).getItem(k); } catch (e) { return null; } }
  function garder(k, v, s) { try { (s || localStorage).setItem(k, v); } catch (e) {} }
  var TR = ['moins13', '13-14', '15-17', '18plus'], tr = lire('fof-age'); if (TR.indexOf(tr) < 0) tr = null;
  var jeune = tr === 'moins13';   // garde ses protections tant que la question n'a pas eu de nouvelle réponse
  if (tr && tr !== '18plus') { var le = +lire('fof-age-date'); if (!le) garder('fof-age-date', Date.now()); else if (Date.now() - le > 31536e6) tr = null; }
  function ado() { return tr === '15-17' || tr === '18plus'; }   // 15 ans ou plus
  function peut(q) { return q === 'ligne' ? tr === '13-14' || ado() : q === '18' ? tr === '18plus' : ado(); }   // sans réponse : non
  function classes() { R.classList.toggle('age-sans-ttm', !!tr && !peut('ttm')); R.classList.toggle('age-emotes', !peut('tchat')); R.classList.toggle('age-sans-bug', jeune); } classes();

  /* ---------- l'écran : une question, ou un simple mot ---------- */
  // cote : « glisse » ou « la », pour TicTocum : la question prend la place de son panneau, à droite, sans couvrir la partie
  function ecran(h, actions, cote) {
    if (cote) h = '<div class="ac-tete"><b>TicTocum</b><button type="button" data-ac="non" aria-label="' + L('Fermer', 'Close') + '"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3"/></svg></button></div>' + h;
    var d = document.createElement('div'), avant = document.activeElement; d.className = 'ac' + (cote ? ' ac-cote ' + cote : ''); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', String(!cote)); d.setAttribute('aria-labelledby', 'acT'); d.innerHTML = '<form class="ac-pan" novalidate>' + h + '</form>'; document.body.appendChild(d);
    function clore() { d.remove(); document.removeEventListener('keydown', touche, true); if (avant && avant.isConnected) avant.focus({ preventScroll: true }); }
    function touche(e) {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); return actions.non(clore); }
      if (e.key !== 'Tab' || cote) return; var l = d.querySelectorAll('input,button'), a = l[0], z = l[l.length - 1];
      if (!d.contains(document.activeElement) || e.shiftKey && document.activeElement === a) { e.preventDefault(); (e.shiftKey ? z : a).focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
    document.addEventListener('keydown', touche, true);
    d.addEventListener('submit', function (e) { e.preventDefault(); actions.oui(clore, d); }); d.addEventListener('click', function (e) { e.stopPropagation(); if (e.target.closest('[data-ac=non]')) actions.non(clore); });
    (d.querySelector('input') || d.querySelector('[type=submit]')).focus({ preventScroll: true }); return d;
  }
  function rien() {}
  F.escBrut = F.esc;   // avant le filtre des mots : pour les champs où le joueur tape son nom
  function question(suite, non, cote) {
    ecran('<h2 id="acT">' + L('En quelle année es-tu né(e)\u00a0?', 'What year were you born?') + '</h2><input inputmode="numeric" autocomplete="off" maxlength="4" aria-labelledby="acT" aria-describedby="acN acE"><p class="ac-err" id="acE" role="alert"></p>' +
      '<p id="acN">' + L('C’est seulement pour protéger les mineurs. Nous ne gardons pas cette année : seule ta tranche d’âge reste sur ton appareil.', 'This is only to protect minors. We do not keep the year: only your age range stays on your device.') + '</p><button type="submit" class="ac-oui">' + L('Continuer', 'Continue') + '</button><button type="button" class="ac-lien" data-ac="non">' + L('Retour', 'Back') + '</button>', {
      oui: function (clore, d) {
        var i = d.querySelector('input'), v = i.value.trim(), an = new Date().getFullYear(); if (!/^\d{4}$/.test(v) || +v < an - 115 || +v > an) { d.querySelector('.ac-err').textContent = L('Écris les quatre chiffres de ton année de naissance.', 'Type the four digits of your birth year.'); return i.focus(); }
        var age = an - v - 1; i.value = ''; tr = age < 13 ? TR[0] : age < 15 ? TR[1] : age < 18 ? TR[2] : TR[3]; jeune = tr === TR[0]; garder('fof-age', tr); garder('fof-age-date', Date.now()); classes(); clore(); suite();   // calcul prudent : l'anniversaire n'est pas encore passé
      }, non: function (clore) { clore(); non(); } }, cote);
  }
  function mot(titre, texte, bouton, fin, cote) { ecran('<h2 id="acT">' + titre + '</h2><p>' + texte + '</p><button type="submit" class="ac-oui">' + bouton + '</button>', { oui: function (c) { c(); fin(); }, non: function (c) { c(); fin(); } }, cote); }
  function enLigne(ok, non) {
    non = non || rien; if (document.querySelector('.ac')) return; if (!tr) return question(function () { enLigne(ok, non); }, non);
    if (peut('ligne')) return ok(); mot(L('Pas par ici', 'Not this way'), L('Cette partie du jeu n’est pas ouverte pour toi. Tu peux jouer seul ou sur le même écran.', 'This part of the game is not open to you. You can play solo or on the same screen.'), L('D’accord', 'OK'), non);
  }
  function ttm(ok, suite) {
    var cote = suite ? 'la' : 'glisse';
    if (document.querySelector('.ac')) return; if (!tr) return question(function () { ttm(ok, true); }, rien, cote);
    if (!peut('ttm')) return mot(L('Pas par ici', 'Not this way'), L('TicTocum n’est pas ouvert pour toi. Ta partie continue.', 'TicTocum is not open to you. Your game goes on.'), L('Revenir à la partie', 'Back to the game'), rien, cote);
    if (lire('fof-ttm-vu') === '1') return ok();
    ecran('<h2 id="acT" class="ac-nom">TicTocum</h2><p>' + L('Des memes du Moyen Âge, et ça tape fort. 15 ans et plus.', 'Memes from the Middle Ages, and they don’t hold back. 15 and up.') + '</p><button type="submit" class="ac-oui">' + L('Ouvrir TicTocum', 'Open TicTocum') + '</button><button type="button" class="ac-lien" data-ac="non">' + L('Retour', 'Back') + '</button>', { oui: function (c) { garder('fof-ttm-vu', '1'); c(); ok(); }, non: function (c) { c(); } }, cote);
  }

  // les nouvelles par e-mail : pas avant 15 ans
  function quinze(ok) { if (document.querySelector('.ac')) return; if (!tr) return question(function () { quinze(ok); }, rien); if (ado()) return ok(); mot(L('Pas par ici', 'Not this way'), L('Cette inscription n’est pas ouverte pour toi.', 'This sign-up is not open to you.'), L('D’accord', 'OK'), rien); }

  /* ---------- 13 et 14 ans : un nom de la liste, jamais un nom libre en ligne ---------- */
  var NOMS = ['Aliénor', 'Bertrade', 'Énide', 'Galaad', 'Gauvain', 'Guenièvre', 'Iseult', 'Lancelot', 'Mélusine', 'Merlin', 'Morgane', 'Perceval', 'Renart', 'Roland', 'Tristan', 'Viviane', 'Ysengrin', 'Yvain'];
  function liste() { return tr === '13-14'; }
  function nomSur(n) { return liste() && NOMS.indexOf(n) < 0 ? NOMS[Math.random() * NOMS.length | 0] : n; }
  function champNom(nom, attr) { if (!liste()) return '<input maxlength="16" autocomplete="nickname" ' + (attr || '') + ' value="' + esc(nom) + '">'; nom = nomSur(nom); return '<select>' + NOMS.map(function (x) { return '<option' + (x === nom ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>'; }
  ['createRoom', 'joinRoom'].forEach(function (k) { var f = F[k]; F[k] = function () { var a = [].slice.call(arguments), n = a.length - 1; if (!peut('ligne')) return Promise.reject(new Error(L('Le jeu en ligne n’est pas ouvert.', 'Online play is not open.'))); a[n] = nomSur(a[n]); return f.apply(F, a); }; });

  /* ---------- phrases toutes prêtes : de simples messages du tchat, reconnus et traduits à l'arrivée ---------- */
  var E = [['Santé !', 'Cheers!'], ['En garde !', 'On guard!'], ['On commence ?', 'Shall we start?'], ['Bien joué !', 'Well played!'], ['À vous de jouer !', 'Your move!'], ['Faisons la paix.', 'Let us make peace.'], ['Trahison !', 'Treachery!'], ['Vengeance !', 'Vengeance!'], ['Pitié !', 'Mercy!'], ['Par ma barbe !', 'By my beard!'], ['Grand merci !', 'Many thanks!'], ['Mille excuses !', 'A thousand pardons!']], envois = [];
  function emote(m) { m = String(m || '').replace(/\s+/g, ' '); return E.filter(function (x) { return x[0].replace(/\s+/g, ' ') === m || x[1] === m; })[0]; }
  function pret() { var t = Date.now(); envois = envois.filter(function (x) { return t - x < 60000; }); if (envois.length && t - envois[envois.length - 1] < 2500 || envois.length >= 8) return false; envois.push(t); R.classList.add('emo-attend'); setTimeout(function () { R.classList.remove('emo-attend'); }, 2500); return true; }   // 2,5 s entre deux, 8 par minute
  function fermerEmo(b) { var x = b.closest('.emo'), o = x && x.querySelector('.emo-o'); if (x) { x.classList.remove('ouvert'); o.setAttribute('aria-expanded', 'false'); } }   // la phrase part, la liste des messages revient
  F.Emotes = { fermer: fermerEmo, est: emote, dit: function (m) { var x = emote(m); return x ? L(x[0], x[1]) : m; }, mot: function (i) { return L(E[i][0], E[i][1]); }, pret: pret,
    // le champ de texte et ses phrases : un petit bouton à côté du champ. Avant 15 ans, pas de champ : une seule rangée qui défile, et « Toutes »
    html: function (champ) { return '<div class="emo-l"><div class="emo"><button type="button" class="emo-o" data-emo="1" aria-expanded="false" title="' + L('Phrases toutes prêtes', 'Ready-made phrases') + '" aria-label="' + L('Phrases toutes prêtes', 'Ready-made phrases') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v12H11l-5 5v-5H3zM7.5 8.5h9M7.5 12h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg><span>' + L('Toutes', 'All') + '</span></button><div class="emo-g" role="group" aria-label="' + L('Phrases toutes prêtes', 'Ready-made phrases') + '">' + E.map(function (x, i) { return '<button type="button" data-emote="' + i + '">' + L(x[0], x[1]) + '</button>'; }).join('') + '</div></div>' + (champ || '') + '</div>'; } };
  function fermerTout(sauf) { var n = 0; document.querySelectorAll('.emo.ouvert').forEach(function (x) { if (x !== sauf) { fermerEmo(x.firstChild); n++; } }); return n; }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fermerTout()) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('pointerdown', function (e) { fermerTout(e.target.closest && e.target.closest('.emo')); }, true);
  document.addEventListener('wheel', function (e) { var g = e.target.closest && e.target.closest('html.age-emotes .emo:not(.ouvert) .emo-g'); if (g && !e.deltaX && g.scrollWidth > g.clientWidth) { g.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });   // la molette fait défiler la rangée
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-emo],#chatPanel [data-emote],[data-masque],[data-demasque]'); if (!b) return;
    if (b.dataset.emo) { var o = b.parentNode.classList.toggle('ouvert'); b.setAttribute('aria-expanded', o); return; }
    if (b.dataset.masque) return F.masquer(b.dataset.masque, true); if (b.dataset.demasque) return F.masquer(b.dataset.demasque, false);
    fermerEmo(b); var net = F.currentNet && F.currentNet(); if (net && pret()) F.chatSend(net, F.Emotes.mot(+b.dataset.emote)).then(function () { document.dispatchEvent(new Event('fof-emote')); }, function (e) { if (F.tchatErreur) F.tchatErreur(e); });
  });
  // rien de libre ne part ni n'arrive si la tranche ne le permet pas : seules les phrases toutes prêtes passent
  var liste0 = F.chatList, envoi0 = F.chatSend;
  F.chatList = function (r, a) { return liste0(r, a).then(function (l) { return peut('tchat') ? l : (l || []).filter(function (m) { return emote(m.msg); }); }); };
  F.chatSend = function (r, m) { return emote(m) || peut(F.memeEnvoye(m) ? 'ttm' : 'tchat') ? envoi0(r, m).catch(function (e) { throw e.code === '54000' ? new Error(L('trop de messages d’un coup, attendez un instant.', 'too many messages at once, wait a moment.')) : e.code === '22023' ? new Error(L('il est vide.', 'it is empty.')) : e; }) : Promise.reject(new Error(L('message libre fermé', 'free messages are closed'))); };

  /* ---------- masquer un joueur : ses messages, ses bulles, ses TicTocum. Pour cet onglet seulement, l'autre n'en sait rien ---------- */
  var mas = []; try { mas = JSON.parse(lire('fof-masques', sessionStorage)) || []; } catch (e) {} if (!Array.isArray(mas)) mas = [];
  function cle(m) { return String(m.cid || m.color); }
  F.masque = function (m) { return mas.indexOf(cle(m)) >= 0; };
  F.masquer = function (c, oui) { mas = mas.filter(function (x) { return x !== c; }); if (oui) mas.push(c); garder('fof-masques', JSON.stringify(mas), sessionStorage); document.dispatchEvent(new Event('fof-tchat')); };
  F.boutonMasquer = function (m) { var t = L('Masquer ce joueur', 'Hide this player'); return '<button type="button" class="tb-b" data-masque="' + esc(cle(m)) + '" title="' + t + '" aria-label="' + t + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12c5-8 13-8 18 0-5 8-13 8-18 0M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M4 20 20 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'; };
  F.masquesHtml = function (l) { var vu = {}; return l.filter(function (m) { return F.masque(m) && !vu[cle(m)] && (vu[cle(m)] = 1); }).map(function (m) { return '<p class="tb-cache">' + esc(m.name) + L(' : messages masqués.', ': messages hidden.') + ' <button type="button" data-demasque="' + esc(cle(m)) + '">' + L('Afficher', 'Show') + '</button></p>'; }).join(''); };

  F.noteTchat = function () { return '<p class="tb-note"><a href="' + L('/conditions.html', '/en/terms.html') + '" target="_blank" rel="noopener">' + L('Tchat enregistré, effacé 3 mois après la partie.', 'Chat is recorded, deleted 3 months after the game.') + '</a></p>'; };
  var ci = document.querySelector('#chatPanel .chat-in'); if (ci) { ci.insertAdjacentHTML('beforebegin', F.Emotes.html()); var lg = ci.previousElementSibling; lg.appendChild(ci); lg.insertAdjacentHTML('afterend', F.noteTchat()); }
  F.Acces = { age: function () { return tr === '18plus' ? 18 : tr === '15-17' ? 15 : 0; }, tranche: function () { return tr; }, jeune: function () { return jeune; }, peut: peut, enLigne: enLigne, ttm: ttm, quinze: quinze, champNom: champNom, nomSur: nomSur, liste: liste };
})(window.FOF = window.FOF || {});
