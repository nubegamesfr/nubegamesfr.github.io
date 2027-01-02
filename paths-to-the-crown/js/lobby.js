/* Lobby en ligne : l'embarquement (nom et blason), la traversée, puis la table du roi où chacun déroule son étendard.
   Ce fichier n'écrit que son propre siège (couleur) et le tchat. Tout le reste passe par les attributs data-* que main.js écoute déjà sur #setup.
   Branchement : voir module/LISEZMOI.md.   F.Lobby = { embarquer, rendre, partir } */
(function (F) {
  'use strict';
  // les deux langues vivent ici : page française ou page anglaise, même fichier. L('français', 'anglais')
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  // un geste envoyé depuis l'autre langue est reconnu et affiché dans la sienne
  var GESTES = [['coupe', L('Trinquer', 'Toast'), 'Santé !', 'Cheers!'], ['epees', L('Défier', 'Challenge'), 'En garde !', 'On guard!'], ['cor', L('Presser', 'Hurry up'), 'On commence ?', 'Shall we start?']];
  function geste(m) { return GESTES.filter(function (g) { return g[2] === m || g[3] === m; })[0]; }
  function dit(m) { return F.Emotes.dit(m); }
  F.tchatDit = dit;
  function muet() { return !!F.tchatCoupe && F.tchatCoupe(); }
  var boite, lb, room = null, inf = {}, gens = {}, ordre = [], S = null, t = 0, avant = 0, tourne = false, mode = '', arrive = false, htmls = {}, fiche = null, retour = null, obs = null, taille = '';
  var chat = { ouvert: false, dernier: 0, msgs: [], nouveaux: 0, minuteur: null, premier: true, envoi: 0 };
  function q(s) { return lb.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function hex(id) { var c = F.PLAYER_COLORS.filter(function (x) { return x.id === id; })[0]; return c ? c.hex : '#c8413a'; }
  // Potato : le lobby est une image fixe, comme sans animation, avec des peintures quatre fois plus légères
  function potato() { return !!F.Graphismes && F.Graphismes.niveau() === 'potato'; }
  function sobre() { return potato() || F.animOn === false || matchMedia('(prefers-reduced-motion:reduce)').matches; }
  function son(q, k, D) { if (F.sonLobby) F.sonLobby(q, k, D); }
  function visible() { return !!(lb && lb.isConnected && lb.getClientRects().length); }
  function icone(n) { var d = F.PEINTES && F.PEINTES.dessins[n]; return d ? '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">' + d[0].map(function (l, i) { return l.map(function (p) { return '<path fill-rule="evenodd"' + (i ? ' fill="#e02234"' : '') + ' d="' + p + '"/>'; }).join(''); }).join('') + '</svg>' : ''; }
  // n'écrit dans la page que ce qui a changé : le clavier et le lecteur d'écran gardent leur place
  function ecrire(s, h) { if (htmls[s] !== h) { htmls[s] = h; q(s).innerHTML = h; } }
  function portrait(k) { return '<img src="' + (F.LOBBY_ASSETS || 'assets/lobby/') + 'h_' + k + '.webp" alt="">'; }

  /* ---------- embarquement : son nom, son blason, un seul bouton. faire(nom) rend une promesse (créer ou rejoindre le salon) ---------- */
  // opt.mode 'table' : partie sur cet écran, sans serveur. Nom et blason connus : on embarque directement
  function embarquer(opt, faire) {
    if (opt.mode === 'join' && !opt.vu && F.Menu && F.voirSalon) return F.Menu.inviter(opt, faire, { partir: function (v) { arrive = v; if (v) F.Salle.charger(modeDe(innerWidth, innerHeight), potato()); }, blason: function (f) { embarquer({ mode: 'join', code: opt.code, nom: opt.nom, vu: true }, f); } });   // l'ami invité voit d'abord qui l'invite
    var G = F.Graphismes; if (G && G.attend()) return G.demander(function () { embarquer(opt, faire); });   // avant toute image lourde
    if (opt.mode === 'table' && opt.nom && F.Blason.charger()) { F.Salle.charger(modeDe(innerWidth, innerHeight), potato()); arrive = true; return faire(opt.nom); }
    var B = F.Blason, z = document.createElement('div'), nom = opt.nom || '', deja = B.charger(), occupe = false, avantLui = document.activeElement; document.body.appendChild(z); F.Salle.charger(modeDe(innerWidth, innerHeight), potato());   // les images arrivent pendant qu'on choisit son blason
    function dire(s) { z.querySelector('.bz-dit').textContent = s; }
    document.documentElement.classList.add('embarque'); function clore() { z.remove(); document.documentElement.classList.remove('embarque'); }
    function fin() { clore(); if (avantLui && avantLui.isConnected) avantLui.focus(); }
    B.ouvrir(z, { nom: nom || L('Votre nom', 'Your name'), couleur: F.PLAYER_COLORS[0].hex, blason: B.MODELES[Math.random() * B.MODELES.length | 0], sansGarder: true, ferme: fin, garde: function (texte) {
      if (occupe) return; nom = nom.trim().slice(0, 16); if (!nom) { dire(L('Écrivez votre nom pour embarquer.', 'Enter your name to set sail.')); return z.querySelector('.lb-moi input,.lb-moi select').focus(); }
      try { localStorage.setItem('fof-blason', texte); localStorage.setItem('fof-name', nom); } catch (e) {}
      occupe = true; b.disabled = true; dire(opt.mode === 'table' ? '' : opt.mode === 'join' ? L('On rejoint le salon ', 'Joining room ') + opt.code + '…' : L('On ouvre votre salon…', 'Opening your room…')); arrive = true;
      Promise.resolve(faire(nom)).then(clore, function (e) { arrive = false; occupe = false; b.disabled = false; dire(e && e.message || L('Le salon ne répond pas. Réessayez.', 'The room isn’t responding. Try again.')); }); } });
    var d = z.firstChild, b = d.querySelector('[data-bz=garder]'); d.classList.add('lb-debut'); d.querySelector('h1').textContent = L('Votre nom, votre blason', 'Your name, your crest'); b.textContent = L('Embarquer', 'Set sail');
    d.querySelector('.bz-cote').insertAdjacentHTML('afterbegin', '<label class="lb-moi">' + L('Votre nom', 'Your name') + (opt.mode === 'table' ? '<input maxlength="16" autocomplete="nickname" value="' + esc(nom) + '">' : F.Acces.champNom(nom)) + '</label>'); var i = d.querySelector('.lb-moi input,.lb-moi select'); nom = i.value;
    if (G) { d.querySelector('.lb-moi').insertAdjacentHTML('afterend', '<div class="lb-gq"><span></span><button class="lien" type="button">' + L('Changer', 'Change') + '</button></div>'); var gn = d.querySelector('.lb-gq span'), dg = function () { gn.textContent = L('Graphismes : ', 'Graphics: ') + G.nom(); }; dg(); d.querySelector('.lb-gq button').onclick = function () { G.demander(function () { dg(); F.Salle.charger(modeDe(innerWidth, innerHeight), potato()); }); }; }
    i.oninput = function () { nom = i.value; d.querySelector('.bz-nom span').textContent = nom || L('Votre nom', 'Your name'); dire(''); }; i.onkeydown = function (e) { if (e.key === 'Enter') b.click(); };
    if (opt.mode === 'join') dire(L('Vous rejoignez le salon ', 'You’re joining room ') + opt.code + '.');
    if (!nom) { if (innerWidth > 820) i.focus(); } else if (deja) b.focus({ preventScroll: true });
  }

  /* ---------- la page ---------- */
  function monter() {
    boite = document.getElementById('lobby'); htmls = {}; fiche = null;
    boite.innerHTML = '<div class="lb"><canvas class="lb-scene" aria-hidden="true"></canvas><div class="lb-voile"></div>' +
      '<header class="lb-tete"><h2></h2><button class="lb-lien" type="button" data-oleave="1">' + L('Quitter', 'Leave') + '</button>' + '</header><section class="lb-graph"></section>' +
      '<div class="lb-code"><h3>' + L('Invitez vos amis', 'Invite your friends') + '</h3><p class="lb-quoi">' + L('Envoyez le lien, ou donnez ce code.', 'Send the link, or share this code.') + '</p><small>' + L('Code du salon', 'Room code') + '</small><strong id="roomCode"></strong><button class="lb-clair lb-inv" type="button" data-lb="inviter">' + L('Inviter des amis', 'Invite friends') + '</button></div>' +
      '<div class="lb-joueurs"></div><section class="lb-carte" aria-label="' + L('Carte', 'Map') + '"></section>' +
      '<div class="lb-gestes" role="group" aria-label="' + L('En attendant', 'While you wait') + '">' + GESTES.map(function (g, i) { return '<button type="button" data-geste="' + i + '">' + icone(g[0]) + g[1] + '</button>'; }).join('') + '<button type="button" data-lb="tchat" aria-expanded="false">' + icone('bulle') + '<span>' + L('Tchat', 'Chat') + '</span><i hidden></i></button></div>' +
      '<section class="lb-mien" aria-label="' + L('Votre dirigeant', 'Your lord') + '"></section><div class="lb-agir"><p class="sal-attente" role="status"></p><div class="lb-bouton"></div></div>' +
      '<p class="lb-err" role="alert"></p><p class="lb-regles"></p>' +
      '<section class="lb-tchat" aria-label="' + L('Tchat', 'Chat') + '" hidden><header><b>' + L('Tchat', 'Chat') + '</b><button class="lb-lien" type="button" data-lb="muet"></button><button class="lb-lien" type="button" data-lb="tchat">' + L('Fermer', 'Close') + '</button></header><div class="lb-msgs" role="log"></div>' + F.Emotes.html('<form><input maxlength="300" aria-label="' + L('Votre message', 'Your message') + '" placeholder="' + L('Votre message', 'Your message') + '" autocomplete="off"><button class="lb-clair" type="submit">' + L('Envoyer', 'Send') + '</button></form>') + F.noteTchat() + '</section>' +
      '<button class="lb-lien lb-passer" type="button" data-lb="passer" hidden>' + L('Passer l’arrivée', 'Skip the voyage') + '</button><div class="lb-fiche" hidden></div></div>';
    lb = boite.firstChild; lb.addEventListener('click', function (e) { var b = e.target.closest('[data-siege]'); if (b) voulu = +b.dataset.siege; }, true); lb.addEventListener('click', clic); setTimeout(peinture, 1500); if (!gardeCarte) { gardeCarte = true; document.getElementById('setup').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-carte]'); if (b && !b.isConnected) e.stopPropagation(); }); }   // bouton de carte redessiné par main.js : la table du jeu ne doit pas le prendre pour une carte du marché
    if (room.local) { lb.classList.add('table'); q('.lb-code').remove(); q('.lb-gestes').outerHTML = '<div class="lb-solo"><button class="lb-lien" type="button" data-lb="melanger">' + L('Mélanger les dirigeants', 'Shuffle the lords') + '</button><label><input type="checkbox" id="tutoChk"' + (room.tuto() ? ' checked' : '') + '>' + L('Didacticiel, 5 tours guidés', 'Tutorial, 5 guided rounds') + '</label></div>'; } lb.addEventListener('change', function (e) { if (room.local && e.target.dataset.name !== undefined) { e.target.blur(); room.nommer(+e.target.dataset.name); } }); lb.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var i = q('.lb-tchat input'), m = i.value.trim(); if (m) { i.value = ''; envoyer(m, function () { i.value = m; }); } });
    // les messages d'erreur du jeu s'affichent aussi ici
    var ne = document.getElementById('netErr'); if (obs) obs.disconnect(); if (ne) { obs = new MutationObserver(function () { if (visible()) erreur(ne.textContent); }); obs.observe(ne, { childList: true, characterData: true, subtree: true }); }
  }
  var eT; function erreur(m) { q('.lb-err').textContent = m || ''; clearTimeout(eT); if (m) eT = setTimeout(function () { if (lb) q('.lb-err').textContent = ''; }, 9000); }

  function rendre(r, infos) {
    if (!r || !r.row) return false; inf = infos || {};
    if (!lb || !lb.isConnected || room !== r) { oublier(); room = r; monter(); S = { W: 0, H: 0, jour: 0, but: 0, nefs: [], sieges: [], places: [], intro: 0, depart: 0 }; gens = {}; ordre = []; t = .01; }
    document.documentElement.classList.add('au-lobby'); accorder(); demarrer(); return true;
  }
  function pretDe(s, row) { return inf.pret ? inf.pret(s, row) : !!(s.bot || s.cid === row.host_id || s.ready); }
  function accorder() {
    var row = room.row, moi = room.seatIndex(), nouveau = !ordre.length, vus = {}, bl = F.Blasons.repartir && F.Blasons.repartir(row.seats.map(function (s, i) { return { color: s.color, blason: s.blason || (i === moi ? F.Blasons.mien() : null) }; }), moi); ordre = [];
    row.seats.forEach(function (s, i) {
      var j = gens[s.cid], c = hex(s.color), b = bl ? bl[i] : F.Blasons.texte(s.blason || (i === moi ? F.Blasons.mien() : null), s.color, i === moi); vus[s.cid] = 1;
      if (!j) { j = gens[s.cid] = { cid: s.cid, img: {}, la: nouveau || i === moi || sobre() }; if (nouveau && !arrive) j.d = 1; if (!j.la) { S.nefs.push({ j: j }); } }
      if (j.texte !== b || j.hex !== c) { if (j.texte) j.d = 0; j.texte = b; j.hex = c; j.blason = F.Blason.lire(b); j.img = {}; }
      j.nom = s.name || L('Joueur ', 'Player ') + (i + 1); j.color = s.color; j.dir = s.leader; j.bot = !!s.bot; j.sansBlason = !s.blason && !s.bot && !room.local; j.hote = s.cid === row.host_id; var pr0 = j.pret; j.pret = pretDe(s, row); if (pr0 === false && j.pret && !S.intro) son('pret'); j.moi = i === moi; if (j.moi) ordre.unshift(j); else ordre.push(j);
    });
    Object.keys(gens).forEach(function (k) { if (!vus[k]) delete gens[k]; }); S.nefs = S.nefs.filter(function (n) { return vus[n.j.cid] || n.t !== undefined; });   // parti en pleine traversée : son navire finit sa route
    asseoir();
    if (nouveau) { if (arrive && !sobre()) { S.intro = t; lb.classList.add('part', 'mer'); q('.lb-passer').hidden = false; garde(S); } else { S.jour = 1; son('salle'); } }
    arrive = false; if (fiche && !gens[fiche]) fermer(); if (fiche && fiche !== 'x') ouvrirFiche(fiche, true);
    var h = ordre.filter(function (j) { return j.hote; })[0], nh = h ? F.filtrer(h.nom) : ''; q('.lb-tete h2').textContent = EN ? nh + '’s room' : 'Salon ' + (/^[aeiouyhàâéèêëîïôûü]/i.test(nh) ? 'd’' : 'de ') + nh; if (room.local) q('.lb-tete h2').textContent = L('Votre table', 'Your table'); else q('#roomCode').textContent = row.code;
    etiquettes(); agir(); blocGraphismes();
  }
  // l'arrivée ne peut jamais rester bloquée : décor pas prêt en 6 s, ou 12 s écoulées à la montre (fenêtre cachée, appareil très lent), on entre dans la salle
  function garde(s0) { setTimeout(function () { if (lb && S === s0 && !S.vu) finArrivee(); }, 6000); setTimeout(function () { if (lb && S === s0) finArrivee(); }, 12000); }
  function finArrivee() { if (!S.intro) return; S.intro = 0; son('salle'); lb.classList.remove('part', 'mer'); q('.lb-passer').hidden = true; etiquettes(); }

  // où poser le nom, et la zone sensible du blason
  function ancre(p) { return { x: p.x, y: p.y, cy: p.yt + p.h * .4, cw: Math.max(44, p.w * .8), ch: Math.max(44, p.h * .44) }; }
  // chacun garde sa place ; un ordinateur s'assoit là où on l'a demandé
  var voulu = -1;
  function asseoir() {
    var T = [null, null, null, null, null, null], neufs = []; ordre.forEach(function (j) { if (j.siege >= 0 && !T[j.siege]) T[j.siege] = j; else neufs.push(j); });
    neufs.forEach(function (j) { var i = voulu >= 0 && !T[voulu] && !j.moi && (j.bot || room.local) ? voulu : T.indexOf(null); if (i === voulu) voulu = -1; if (i >= 0) { j.siege = i; T[i] = j; } }); S.sieges = T;
  }
  function etiquettes() {
    if (!S.places.length) return; function bot(i) { return '<button class="lb-lien lb-ordi" type="button" data-addbot="1" data-siege="' + i + '">' + (mode === 'plat' || room.local && !pc && i === S.sieges.indexOf(null) ? L('Ordinateur', 'Computer') : L('Ajouter un ordinateur', 'Add a computer')) + '</button>'; } var h = [], n = ordre.length, hote = room.isHost(), pc = mode === 'pc';
    S.places.forEach(function (p, i) { var j = S.sieges[i], a = ancre(p), st = 'left:' + a.x.toFixed(1) + 'px;top:' + a.y.toFixed(1) + 'px;' + 'max-width:' + Math.floor(Math.abs(S.places[0].x - S.places[1].x) - (pc ? 16 : 8)) + 'px;';
      if (!j) { h.push('<div class="lb-j vide' + (i === S.sieges.indexOf(null) && (pc || room.local || mode !== 'tel') ? ' deux' : '') + '" style="' + st + '">' + (i === S.sieges.indexOf(null) && (hote || mode !== 'tel') ? (room.local ? '<button class="lb-lien" type="button" data-lb="ami">' + (pc ? L('Ajouter un ami ici', 'Add a friend here') : L('Ami ici', 'Friend here')) + '</button>' : pc ? '<button class="lb-ici" type="button" data-lb="inviter">' + L('Inviter un ami', 'Invite a friend') + '</button>' : mode === 'tel' ? '' : '<button class="lb-lien" type="button" data-lb="inviter">' + L('Inviter', 'Invite') + '</button>') + (hote ? bot(i) : '') : hote ? bot(i) : '<span>' + L('Place libre', 'Open seat') + '</span>') + '</div>'); return; }
      if (j.moi) h.push('<button class="lb-cible" type="button" data-blason="1" aria-label="' + L('Changer mon blason', 'Change my crest') + '" style="left:' + a.x + 'px;top:' + a.cy + 'px;width:' + a.cw + 'px;height:' + a.ch + 'px"><i>' + L('Changer mon blason', 'Change my crest') + '</i></button>');
      h.push('<button class="lb-j" type="button" data-fiche="' + esc(j.cid) + '" style="' + st + '--c:' + j.hex + '">' + portrait(j.dir) + '<b>' + esc(F.filtrer(j.nom)) + '</b><span class="' + (j.pret ? 'pret' : 'non') + '">' + (!j.la ? L('Accoste', 'Landing') : j.bot ? L('Ordinateur', 'Computer') : room.local ? j.moi ? L('Vous', 'You') : L('Sur cet écran', 'On this screen') : j.hote ? L('Hôte', 'Host') : j.pret ? L('Prêt', 'Ready') : L('Se prépare', 'Not ready yet')) + '</span></button>'); });
    ecrire('.lb-joueurs', h.join(''));
  }
  function cartes() { return [{ cle: 'proc', nom: L('Aléatoire', 'Random') }].concat(F.historicList ? F.historicList() : []); }
  // le niveau des ordinateurs : choisi par l'hôte, seulement s'il y en a à bord
  function bots(hote) {
    if (!hote || !ordre.some(function (j) { return j.bot; })) return ''; var n = F.botNiveau(), N = { facile: L('Facile', 'Easy'), normal: L('Normal', 'Normal') };
    return '<div class="lb-niv"><h3>' + L('Ordinateurs', 'Computers') + '</h3><div class="lb-choix">' + F.botNiveaux.map(function (k) { return '<button type="button" data-niv="' + k + '" aria-pressed="' + (k === n) + '">' + N[k] + '</button>'; }).join('') + '</div></div><button class="lb-lien lb-niv-b" type="button" data-niv="' + (n === 'facile' ? 'normal' : 'facile') + '">' + L('Ordinateurs : ', 'Computers: ') + N[n] + '</button>';
  }
  var haut = 0, avantMode = '';
  function agir() {
    var row = room.row, n = row.seats.length, pr = ordre.filter(function (j) { return j.pret; }).length, tous = pr === n, hote = room.isHost(), moi = ordre[0], c = inf.carte || 'proc', LC = cartes(), ici = LC.filter(function (x) { return x.cle === c; })[0] || LC[0];
    S.but = n > 2 && tous ? 1 : pr / 9;
    ecrire('.lb-bouton', hote ? '<button class="lb-peint' + (n > 2 && tous ? ' pretes' : ' second') + '" type="button" data-ostart="1"' + (n < 3 || !tous ? ' disabled' : '') + '>' + L('Lancer la partie', 'Start the game') + '</button>' : moi && moi.pret ? '<button class="lb-clair" type="button" data-oready="0">' + L('Je ne suis plus prêt', 'I’m not ready anymore') + '</button>' : '<button class="lb-peint pretes" type="button" data-oready="1">' + L('Je suis prêt', 'I’m ready') + '</button>');
    // l'invitation : en grand tant que la table n'est pas pleine, en rouge tant qu'on ne peut pas commencer (un seul bouton rouge à la fois)
    if (!room.local) { lb.classList.toggle('appel', n < 6); if (lb.classList.contains('grandappel') !== (n < 3 && (hote || mode !== 'tel'))) taille = ''; lb.classList.toggle('grandappel', n < 3 && (hote || mode !== 'tel')); q('.lb-inv').classList.toggle('rouge', n < 3 && (hote || !!(moi && moi.pret))); q('.lb-inv').hidden = n > 5; lb.classList.toggle('pleine', n > 5); }
    ecrire('.sal-attente', n < 3 ? L('Il manque ' + (3 - n) + ' joueur' + (n < 2 ? 's' : '') + ' pour commencer.', (3 - n) + ' more player' + (n < 2 ? 's' : '') + ' needed to start.') : !tous ? L(pr + (pr > 1 ? ' joueurs prêts' : ' joueur prêt') + ' sur ' + n + '.', pr + ' of ' + n + ' players ready.') : hote ? L('Tout le monde est prêt.', 'Everyone’s ready.') : L('Tout le monde est prêt. L’hôte peut lancer la partie.', 'Everyone’s ready. The host can start the game.'));
    // votre dirigeant, toujours visible : portrait, nom, pouvoir, et le bouton pour en changer (la suite est faite par main.js)
    var D = moi && F.LEADERS[moi.dir]; ecrire('.lb-mien', D ? '<button type="button" ' + (room.local ? 'data-pickhero="' + room.rang(moi.cid) + '"' : 'data-opick="1"') + '>' + portrait(moi.dir) + '<span><small>' + L('Votre dirigeant', 'Your lord') + '</small><b>' + esc(D.name) + '</b><u>' + L('Changer<i> de dirigeant</i>', 'Change<i> lord</i>') + '</u>' + (F.Deblocage.court() ? '<em>' + esc(F.Deblocage.court()) + '</em>' : '') + '</span></button>' : '');
    var hm = q('.lb-mien').offsetHeight; if (hm !== haut) { haut = hm; lb.style.setProperty('--mien', hm + 'px'); taille = ''; }   // fiche plus haute : les gestes montent et les rangées se resserrent
    // la carte : deux ou trois choix côte à côte sur ordinateur, sinon une fiche
    ecrire('.lb-carte', '<h3>' + L('Carte', 'Map') + '</h3>' + (hote && LC.length < 4 ? '<div class="lb-choix">' + LC.map(function (x) { return '<button type="button" data-carte="' + x.cle + '" aria-pressed="' + (x.cle === c) + '">' + esc(x.nom) + '</button>'; }).join('') + '</div>' : '') + '<button class="lb-lien lb-carte-b" type="button" data-lb="carte">' + (hote && LC.length < 4 ? '<em>' + L('Carte : ', 'Map: ') + esc(ici.nom) + '</em><s>' + L('Comment gagner', 'How to win') + '</s>' : L('Carte : ', 'Map: ') + esc(ici.nom)) + '</button>' + bots(hote));
    ecrire('.lb-regles', inf.regles !== undefined && inf.regles < 2 ? L('Un joueur n’a pas encore rechargé sa page : cette partie se jouera sans la réservation de carte, pour tout le monde.', 'A player hasn’t reloaded their page yet: this game will be played without card reservation, for everyone.') : inf.regles === 2 ? L('Un joueur n’a pas encore rechargé sa page : l’ordre de jeu suivra les places du salon, sans tirage aux dés.', 'A player hasn’t reloaded their page yet: turns will follow the seats in this room, with no dice roll.') : inf.regles === 3 && F.REGLES >= 4 ? L('Un joueur n’a pas encore rechargé sa page : en cas d’égalité au combat, les deux dés seront relancés.', 'A player hasn’t reloaded their page yet: on a tie in battle, both dice will be rolled again.') : '');
    if (fiche === 'x' && htmls.quoi === 'carte') ficheCarte();
  }

  /* ---------- fiches ---------- */
  function poser(h, garder) { var f = q('.lb-fiche'); if (!garder) retour = document.activeElement; f.innerHTML = '<div class="lb-f" role="dialog" aria-modal="true">' + h + '</div>'; f.hidden = false; if (!garder) { var b = f.querySelector('[data-lb=fermer]'); if (b) b.focus(); } }
  function fermer() { fiche = null; htmls.quoi = htmls.fiche = ''; var f = q('.lb-fiche'); f.hidden = true; f.innerHTML = ''; if (retour && retour.isConnected) retour.focus(); }
  var FERME = '<button class="lb-clair" type="button" data-lb="fermer">' + L('Fermer', 'Close') + '</button>';
  // partie sur cet écran : la fiche de chacun est à vous. Nom (écouté par main.js, data-name), couleur, ami ou ordinateur, dirigeant (data-pickhero)
  function ficheTable(j, garder) {
    var k = room.rang(j.cid), n = ordre.length, h = '<div class="lb-qui"><canvas width="260" height="294"></canvas><div><label>' + L('Nom', 'Name') + '<input data-name="' + k + '" maxlength="16" autocomplete="off" value="' + esc(j.nom) + '"></label>' +
      '<div class="lb-choix" role="group" aria-label="' + L('Qui joue', 'Who plays') + '"><button type="button" data-role="0" aria-pressed="' + !j.bot + '">' + (j.moi ? L('Moi', 'Me') : L('Ami, sur cet écran', 'Friend, on this screen')) + '</button><button type="button" data-role="1" aria-pressed="' + j.bot + '">' + L('Ordinateur', 'Computer') + '</button></div>' +
      '<div class="lb-coul" role="group" aria-label="' + L('Couleur', 'Colour') + '">' + F.PLAYER_COLORS.map(function (c) { var o = ordre.some(function (x) { return x !== j && x.color === c.id; }); return '<button type="button" data-couleur="' + c.id + '" aria-label="' + esc(c.name || c.id) + '" title="' + esc(c.name || c.id) + '" style="--c:' + c.hex + '" aria-pressed="' + (c.id === j.color) + '"' + (o ? ' disabled' : '') + '></button>'; }).join('') + '</div>' + (j.moi ? '<button class="lb-lien" type="button" data-blason="1">' + L('Changer mon blason', 'Change my crest') + '</button>' : '') + '</div></div>' +
      '<div class="lb-dir">' + portrait(j.dir) + '<div><b>' + esc(F.LEADERS[j.dir].name) + '</b><p>' + esc(F.LEADERS[j.dir].text) + '</p></div></div><div class="lb-bas"><button class="lb-lien" type="button" data-pickhero="' + k + '">' + L('Changer de dirigeant', 'Change lord') + '</button>' + (j.moi || n < 4 ? '' : '<button class="lb-lien" type="button" data-rmbot="' + esc(j.cid) + '">' + L('Retirer', 'Remove') + '</button>') + FERME + '</div>';
    var e = document.activeElement, m = h + j.texte; if (garder && (htmls.fiche === m || e && e.dataset && e.dataset.name !== undefined)) return; var g = garder && e && lb.contains(e) ? e.dataset.role !== undefined ? '[data-role="' + e.dataset.role + '"]' : e.dataset.couleur ? '[data-couleur="' + e.dataset.couleur + '"]' : '' : '';
    fiche = j.cid; htmls.fiche = m; htmls.quoi = 'qui'; poser(h, garder); if (g) q('.lb-f ' + g).focus(); F.Blason.rendre(q('.lb-f canvas'), j.blason, j.hex);
  }
  function ouvrirFiche(cid, garder) {
    var j = gens[cid]; if (!j) return; if (room.local) return ficheTable(j, garder); var pris = ordre.filter(function (x) { return x !== j; }).map(function (x) { return x.color; });
    var h = '<div class="lb-qui"><canvas width="260" height="294"></canvas><div>' + (j.moi ? '<label>' + L('Votre nom', 'Your name') + '<input id="seatName" maxlength="16" autocomplete="nickname" value="' + esc(j.nom) + '"></label><div class="lb-coul" role="group" aria-label="' + L('Votre couleur', 'Your colour') + '">' + F.PLAYER_COLORS.map(function (c) { return '<button type="button" data-couleur="' + c.id + '" aria-label="' + esc(c.name || c.id) + '" title="' + esc(c.name || c.id) + '" style="--c:' + c.hex + '" aria-pressed="' + (c.id === j.color) + '"' + (pris.indexOf(c.id) >= 0 ? ' disabled' : '') + '></button>'; }).join('') + '</div><button class="lb-lien" type="button" data-blason="1">' + L('Changer mon blason', 'Change my crest') + '</button>' : '<h3>' + esc(F.filtrer(j.nom)) + '</h3><span>' + (j.bot ? L('Joué par l’ordinateur', 'Played by the computer') : j.hote ? L('Hôte du salon', 'Room host') : j.pret ? L('Prêt', 'Ready') : L('Se prépare', 'Not ready yet')) + '</span>') + '</div></div>' +
      '<div class="lb-dir">' + portrait(j.dir) + '<div><b>' + esc(F.LEADERS[j.dir].name) + '</b><p>' + esc(F.LEADERS[j.dir].text) + '</p></div></div><div class="lb-bas">' + (j.moi ? '<button class="lb-lien" type="button" data-opick="1">' + L('Changer de dirigeant', 'Change lord') + '</button>' : room.isHost() ? '<button class="lb-lien" type="button" data-rmbot="' + esc(j.cid) + '">' + (j.bot ? L('Retirer', 'Remove') : L('Exclure', 'Kick')) + '</button>' : '<span></span>') + FERME + '</div>';
    if (garder && (htmls.fiche === h + j.texte || document.activeElement && document.activeElement.id === 'seatName')) return; fiche = cid; htmls.fiche = h + j.texte; htmls.quoi = 'qui'; poser(h, garder); F.Blason.rendre(q('.lb-f canvas'), j.blason, j.hex);
  }
  function ficheCarte() { var hote = room.isHost(), c = inf.carte || 'proc', h = '<h3>' + L('La carte', 'The map') + '</h3>' + (hote ? '<div class="lb-choix grand">' + cartes().map(function (x) { return '<button type="button" data-carte="' + x.cle + '" aria-pressed="' + (x.cle === c) + '">' + esc(x.nom) + '</button>'; }).join('') + '</div>' : '<p>' + L('Choisie par l’hôte : ', 'Picked by the host: ') + esc((cartes().filter(function (x) { return x.cle === c; })[0] || {}).nom) + '.</p>') + (inf.victoire ? '<p>' + inf.victoire + '</p>' : '') + '<div class="lb-bas"><span></span>' + FERME + '</div>'; if (htmls.quoi === 'carte' && htmls.fiche === h) return; var deja = htmls.quoi === 'carte'; fiche = 'x'; htmls.quoi = 'carte'; htmls.fiche = h; poser(h, deja); }
  /* ---------- plein écran, sur ordinateur seulement ---------- */
  var plein = { possible: !!document.fullscreenEnabled && matchMedia('(hover: hover) and (pointer: fine)').matches, part: false,
    actif: function () { return !!document.fullscreenElement; }, garder: function (v) { try { localStorage.setItem('fof-plein', v ? '1' : '0'); } catch (e) {} }, voulu: function () { try { return localStorage.getItem('fof-plein') === '1'; } catch (e) { return false; } },
    entrer: function () { var r = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); return r && r.catch(function () {}); }, basculer: function () { if (plein.actif()) document.exitFullscreen(); else plein.entrer(); },
    mot: function () { return plein.actif() ? L('Quitter le plein écran', 'Exit full screen') : L('Plein écran', 'Full screen'); } };
  if (plein.possible) {
    window.addEventListener('pagehide', function () { plein.part = true; });
    document.addEventListener('fullscreenchange', function () { if (!plein.part) plein.garder(plein.actif()); if (lb && S && visible()) blocGraphismes(); var b = document.getElementById('pleinBtn'); if (b) b.lastChild.textContent = plein.mot(); });
    // le navigateur exige un clic : le choix gardé revient au premier bouton pressé sur l'accueil
    document.addEventListener('click', function (e) { if (plein.voulu() && !plein.actif() && e.target.closest && e.target.closest('[data-mode],[data-resume]')) plein.entrer(); }, true);
    var menuPlein = function () { var m = document.getElementById('tMenu'), avant = document.getElementById('setBtn'); if (!m || !avant || document.getElementById('pleinBtn')) return; var b = document.createElement('button'); b.type = 'button'; b.id = 'pleinBtn'; b.className = 'btn ghost'; b.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg><span></span>'; b.lastChild.textContent = plein.mot(); b.addEventListener('click', plein.basculer); m.insertBefore(b, avant.parentNode === m ? avant : null); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', menuPlein); else menuPlein();
  }
  // le bloc Graphismes, toujours visible dans la salle
  function blocGraphismes() { var G = F.Graphismes; if (!G) return; var n = G.niveau(), ici = G.niveaux.filter(function (x) { return x[0] === n; })[0], e = document.activeElement, g = e && e.dataset && e.dataset.gq && lb.contains(e);
    ecrire('.lb-graph', '<h3>' + L('Graphismes', 'Graphics') + '</h3><div role="group" aria-label="' + L('Graphismes', 'Graphics') + '">' + G.niveaux.map(function (x) { return '<button type="button" data-gq="' + x[0] + '" aria-pressed="' + (x[0] === n) + '"' + (x[0] !== 'potato' && !F.webgl ? ' disabled' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>' + (plein.possible ? '<button class="lb-plein" type="button" data-lb="plein">' + plein.mot() + '</button>' : '') + '<p>' + ici[2] + '</p>'); if (g) q('.lb-graph [data-gq=' + n + ']').focus(); }
  // changé depuis le salon : on recharge les peintures du bon poids et on redessine
  if (F.Graphismes) F.Graphismes.change = function () { if (!lb || !S) return; blocGraphismes(); taille = ''; S.fixe = null; ordre.forEach(function (j) { j.img = {}; }); if (sobre() && S.intro) finArrivee(); };
  function lien() { return location.origin + location.pathname + '?salon=' + room.code; }
  function inviter(b) {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ title: 'Paths to the Crown', text: L('Rejoins ma partie de Paths to the Crown. Code : ', 'Join my Paths to the Crown game. Code: ') + room.code, url: lien() }).catch(function () {});
    function main() { fiche = 'x'; htmls.quoi = 'lien'; poser('<h3>' + L('Inviter des amis', 'Invite friends') + '</h3><label>' + L('Envoyez ce lien, ou donnez le code ', 'Send this link, or share the code ') + esc(room.code) + '<input id="roomLink" readonly value="' + esc(lien()) + '"></label><div class="lb-bas"><span></span>' + FERME + '</div>'); q('#roomLink').select(); }
    if (!navigator.clipboard) return main(); var v = b.textContent; navigator.clipboard.writeText(lien()).then(function () { b.textContent = L('Lien copié', 'Link copied'); setTimeout(function () { if (b.isConnected) b.textContent = v; }, 2000); }, main);
  }
  function couleur(id) { if (room.local) return room.regler(fiche, { color: id }); room.mutate(function (row) { var i = room.seatIndex(), s = row.seats.filter(function (x) { return x.cid === room.cid; })[0]; if (i < 0 || !s || row.status !== 'lobby' || row.seats.some(function (x) { return x !== s && x.color === id; })) return null; s.color = id; return { seats: row.seats }; }).catch(function (e) { erreur(e.message); }); }

  /* ---------- tchat et gestes : un geste est un message du tchat, rien de plus n'est demandé au serveur ---------- */
  function lire() {
    if (!room || room.local || !F.chatList) return; var r = room; F.chatList(r, chat.dernier).then(function (l) { if (room !== r) return; var neufs = (l || []).filter(function (m) { return m.id > chat.dernier; }); neufs.forEach(function (m) { chat.dernier = Math.max(chat.dernier, m.id); if (F.memeEnvoye(m.msg)) return; chat.msgs.push(m); var j = ordre.filter(function (x) { return m.cid ? x.cid === m.cid : x.color === m.color; })[0]; if (!chat.premier && !muet() && !F.masque(m)) { if (j) bulle(j, m.msg); if (!chat.ouvert && !(j && j.moi) && !F.Emotes.est(m.msg)) chat.nouveaux++; } }); chat.premier = false; if (neufs.length) { chat.msgs = chat.msgs.slice(-200); listeTchat(); } }).catch(function () {});
  }
  function listeTchat() { var l = q('.lb-msgs'), i = q('.lb-gestes i'), c = q('[data-lb=muet]'); if (c && F.tchatMots) { c.textContent = muet() ? F.tchatMots().remettre : F.tchatMots().couper; c.setAttribute('aria-pressed', muet()); } l.innerHTML = chat.msgs.filter(function (m) { return !F.masque(m); }).map(function (m) { return '<p style="--c:' + hex(m.color) + '"><b>' + esc(m.name) + L(' :', ':') + '</b> ' + esc(dit(m.msg)) + (F.boutonSignaler ? F.boutonSignaler(m, m.cid === room.cid, room) : '') + '</p>'; }).join('') + F.masquesHtml(chat.msgs) || '<p>' + L('Aucun message. Dites bonjour !', 'No messages yet. Say hello!') + '</p>'; l.scrollTop = l.scrollHeight; i.hidden = !chat.nouveaux; i.textContent = chat.nouveaux; }
  function envoyer(m, rate) { F.chatSend(room, m).then(lire, function (e) { erreur(L('Message non envoyé : ', 'Message not sent: ') + e.message); if (rate) rate(); }); }
  function bulle(j, m) {
    if (!lb) return;
    var i = S.sieges.indexOf(j), p = S.places[i]; if (!p || S.intro || S.depart) return; var g = geste(m); if (g) son(g[0]); var d = document.createElement('div'), pc = mode === 'pc', l = pc ? 130 : 84, v = lb.querySelector('.lb-bulle[data-de="' + i + '"]'); if (v) v.remove();
    // ordinateur : au-dessus de la tringle. Téléphone : sur le nom, sous l'étendard, pour ne jamais cacher un blason
    d.className = 'lb-bulle' + (pc ? '' : ' bas'); d.dataset.de = i; d.style.cssText = 'left:' + Math.min(S.W - l, Math.max(l, p.x)) + 'px;top:' + (pc ? p.yt - 12 : p.y + 3) + 'px'; d.innerHTML = (g ? icone(g[0]) : '') + '<span>' + esc(dit(m)) + '</span>'; lb.appendChild(d); setTimeout(function () { d.remove(); }, g ? 3000 : 5000);
  }
  function ouvrirTchat(o) { chat.ouvert = o; q('.lb-tchat').hidden = !o; q('.lb-gestes [data-lb=tchat]').setAttribute('aria-expanded', o); chat.nouveaux = 0; listeTchat(); if (o) q('.lb-tchat input').focus({ preventScroll: true }); else q('.lb-gestes [data-lb=tchat]').focus({ preventScroll: true }); }

  var gardeCarte = false;
  function clic(e) {
    if (S.intro) { e.stopPropagation(); return finArrivee(); }
    if (e.target.classList.contains('lb-fiche')) return fermer(); var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.fiche) return ouvrirFiche(d.fiche); if (d.couleur) return couleur(d.couleur);
    if (d.emote !== undefined) { F.Emotes.fermer(b); if (F.Emotes.pret()) envoyer(F.Emotes.mot(+d.emote)); return; }
    if (d.geste !== undefined) { if (!F.Emotes.pret()) return; return envoyer(L(GESTES[+d.geste][2], GESTES[+d.geste][3])); }
    if (d.role !== undefined) return room.regler(fiche, { bot: d.role === '1' }); if (d.lb === 'ami') return room.asseoir(false); if (d.lb === 'plein') return plein.basculer(); if (d.lb === 'melanger') return room.melanger();
    if (d.lb === 'muet') { F.tchatCouper(!muet()); chat.nouveaux = 0; if (muet()) lb.querySelectorAll('.lb-bulle').forEach(function (x) { x.remove(); }); return listeTchat(); }
    if (d.lb === 'inviter') return inviter(b); if (d.lb === 'fermer') return fermer(); if (d.lb === 'carte') return ficheCarte(); if (d.gq) return F.Graphismes.mettre(d.gq); if (d.niv) { F.botNiveau(d.niv); agir(); var nv = q(b.classList.contains('lb-niv-b') ? '.lb-niv-b' : '.lb-choix [data-niv=' + d.niv + ']'); if (nv) nv.focus(); return; } if (d.lb === 'tchat') return ouvrirTchat(!chat.ouvert);
    if (d.blason || d.opick || d.rmbot || d.pickhero) { if (fiche) fermer(); }   // la suite est faite par main.js
  }
  document.addEventListener('fof-tchat', function () { if (visible() && room && !room.local) listeTchat(); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !visible() || document.querySelector('.bz')) return; if (S.intro) return finArrivee(); if (fiche) return fermer(); if (chat.ouvert) ouvrirTchat(false); });

  /* ---------- image ---------- */
  function modeDe(W, H) { return H <= 500 && W > H ? 'plat' : W <= 760 && H > W * 1.1 ? 'tel' : 'pc'; }
  function placer() {
    var c = q('.lb-scene'), W = lb.clientWidth, H = lb.clientHeight, po = potato(), dpr = Math.min(devicePixelRatio || 1, po ? 1 : F.Graphismes && F.Graphismes.niveau() === 'normal' ? 1.5 : 2); if (!W || !H) return; var m = modeDe(W, H); mode = m; lb.dataset.mode = m;
    F.Salle.charger(m, po).then(function () { if (!lb || mode !== m || po !== potato() || !visible()) return; S.W = W; S.H = H; S.mode = m; c.width = W * dpr; c.height = H * dpr; S.dpr = dpr; if (S.poids !== po) { S.poids = po; ordre.forEach(function (j) { j.img = {}; }); } if (avantMode !== m) { avantMode = m; agir(); } var bas = q('.lb-gestes,.lb-solo'); S.basTel = m === 'tel' && bas ? H - (bas.offsetHeight ? bas.offsetTop : q('.lb-mien').offsetTop) : 0; S.grTel = q('.lb-graph').offsetTop + q('.lb-graph').offsetHeight; F.Salle.placer(S); if (F.Graphismes && F.Graphismes.niveau() !== 'ultra') S.leger = true; S.vu = 1; S.fixe = null; etiquettes(); if (sobre()) une(); });
  }
  function une(dt) { if (!S.vu) return; var x = q('.lb-scene').getContext('2d'); S.sobre = sobre(); x.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); F.Salle.dessiner(x, t, dt === undefined ? 10 : dt, S); }
  function image(ms) {
    if (!visible()) return arreter(); requestAnimationFrame(image); try { pas(ms); } catch (e) { rate(e); }
  }
  function pas(ms) {
    var n = ms / 1000, dt = Math.max(0, Math.min(.2, n - avant)); avant = n; var k = lb.clientWidth + 'x' + lb.clientHeight; if (k !== taille) { taille = k; placer(); }
    if (S.vu && !document.querySelector('.bz')) { if (!sobre()) { t += dt; if (S.intro) son('mer', t - S.intro, F.Salle.DUREE); if (S.intro && t > S.intro + F.Salle.DUREE) finArrivee(); if (!S.intro) { var la = F.Salle.flotte(S, t); if (la.length) { etiquettes(); if (la.some(function (j) { return !j.bot; })) son('ami'); } } une(dt); } else if (S.nefs.length || !S.fixe || S.fixe !== etat()) { if (S.nefs.length) { S.nefs.forEach(function (n) { n.j.la = true; }); S.nefs = []; etiquettes(); } S.fixe = etat(); une(); } }
  }
  // un dessin qui échoue ne doit pas arrêter la page : on le signale une fois et on garde les noms et les boutons
  var plainte = false; function rate(e) { if (!plainte && window.console) console.error('Lobby, dessin', e); plainte = true; if (S.intro) finArrivee(); }
  F.Salle.arrivee = function () { taille = ''; ordre.forEach(function (j) { j.img = {}; }); };   // une image en retard est là
  function etat() { return ordre.map(function (j) { return j.cid + j.texte + j.hex + j.la + j.pret; }).join() + S.but + taille; }
  function demarrer() { if (tourne) return; tourne = true; taille = ''; avant = performance.now() / 1000; requestAnimationFrame(image); clearInterval(chat.minuteur); lire(); chat.minuteur = setInterval(function () { if (visible()) lire(); }, 2500); }
  function arreter() { tourne = false; son('fin'); oublier(); document.documentElement.classList.remove('au-lobby'); if (lb) lb.remove(); lb = null; room = null; }
  function oublier() { clearInterval(chat.minuteur); chat = { ouvert: false, dernier: 0, msgs: [], nouveaux: 0, minuteur: null, premier: true, envoi: 0 }; if (tourne && lb) chat.minuteur = setInterval(function () { if (visible()) lire(); }, 2500); if (obs) obs.disconnect(); }

  /* ---------- départ : toutes les bougies s'allument, on plonge vers la table, puis le jeu prend le relais ---------- */
  // l'élan part de la table, une brume dorée monte avant que la peinture ne grossisse trop, le jeu s'ouvre derrière elle, et la vraie carte finit le même mouvement
  function partir(suite) {
    if (document.hidden) return suite(); if (!visible()) return charger(suite); son('depart'); var calme = sobre() || !S.vu; finArrivee(); if (fiche) fermer(); clearInterval(chat.minuteur); lb.classList.add('part');
    if (!calme) { S.but = 1; S.depart = t; S.nefs.forEach(function (n) { n.j.la = true; }); }
    voile(suite, calme ? 'calme' : '', calme ? 380 : 1200);
  }
  // sans passer par la salle (partie reprise) : l'écran de chargement seul
  function charger(suite) { if (document.hidden) return suite(); voile(suite, 'direct' + (F.p3d ? '' : ' calme'), 120); }

  /* ---------- écran de chargement : une carte peinte, et un trait de pinceau qui suit le vrai travail ---------- */
  var PEINTURES = ['ecumeurs', 'boutefeu'], toileCh = null;
  function peinture() {   // une seule image, choisie et décodée pendant que l'on est à table
    if (toileCh || !F.p3d) return toileCh; var i = 0; try { i = (+localStorage.getItem('fof-charge') || 0) % PEINTURES.length; localStorage.setItem('fof-charge', (i + 1) % PEINTURES.length); } catch (e) {}
    toileCh = new Image(); toileCh.alt = ''; toileCh.src = (F.LOBBY_ASSETS || 'assets/lobby/') + 'charge-' + PEINTURES[i] + (innerWidth < innerHeight ? '-tel' : '') + '.webp'; if (toileCh.decode) toileCh.decode().catch(function () {}); return toileCh;
  }
  function apresImage(f) { requestAnimationFrame(function () { setTimeout(f, 30); }); }   // laisse le temps d'afficher l'étape avant un long calcul
  function voile(suite, classe, delai) {
    var v = document.createElement('div'), im = peinture(), E = [L('Les cartographes déballent leurs outils', 'The mapmakers unpack their tools'), L('Les îles sortent de l’eau', 'The islands rise from the sea'), L('Le soleil se couche sur la table', 'The sun sets over the table'), L('Tout est prêt', 'All set')], fini = false, faite = -1;
    v.className = 'lb-brume ' + classe; v.innerHTML = '<i></i><i></i><i></i><div class="lb-ch"><div class="lb-ch-t" role="status"><h2>' + L('La carte se dessine', 'Drawing the map') + '</h2><div class="lb-trait"><b><u></u></b></div><p></p></div></div>'; if (im && !/calme/.test(classe)) { v.querySelector('.lb-ch').prepend(im); toileCh = null; } document.body.appendChild(v);
    function etape(n) { if (n <= faite) return; faite = n; v.style.setProperty('--fait', [.12, .4, .72, 1][n]); v.querySelector('p').textContent = E[n]; }
    etape(F.p3d && !F.Plateau ? 0 : 1);
    setTimeout(function () {
      var n0 = F.Plateau ? F.Plateau.images : 0, debut = performance.now(), B = F.Board, prep = B.prepare, pret = F.surPlateauPret;
      // chaque étape vient du jeu : fichiers 3D arrivés, relief construit, première image dessinée
      function monter(f) { etape(1); apresImage(function () { var P = F.Plateau; if (P && P.figer) P.figer(true); try { f(); } finally { if (P) { etape(2); apresImage(function () { if (P.figer) P.figer(false); }); } } }); }
      function rendreMain() { B.prepare = prep; F.surPlateauPret = pret; }
      if (F.p3d) { B.prepare = function (st, c, f) { return prep.call(B, st, c, F.Plateau ? function () { monter(f); } : f); }; F.surPlateauPret = function () { monter(pret); }; }
      try { suite(); } catch (e) { rendreMain(); v.remove(); throw e; }
      (function attendre(deja) {   // le voile ne se lève que sur une carte déjà dessinée, vingt secondes au plus. Le premier dessin de la 3D bloque la page : tout ce qui bouge ici est en CSS
        if (F.p3d && !(F.Plateau && F.Plateau.images > n0 + 1) && performance.now() - debut < 20000) return setTimeout(attendre, 40);
        if (!F.p3d && deja !== 2) return setTimeout(function () { requestAnimationFrame(function () { attendre((deja || 0) + 1); }); }, 120);   // carte à plat : elle se peint juste après
        if (fini) return; fini = true; rendreMain(); etape(3); var vu = +getComputedStyle(v.querySelector('.lb-ch')).opacity > .05;   // affiché : on laisse le trait finir. Pas encore affiché : on ne le montre pas du tout
        if (!vu) v.classList.add('vite'); setTimeout(function () {
          var c = /calme/.test(classe) ? null : document.getElementById(F.p3d ? 'cv3d' : 'baseCv'); v.classList.add('leve'); if (c && c.animate) c.animate([{ transform: 'scale(.93)' }, { transform: 'none' }], { duration: 1500, easing: 'cubic-bezier(.16,.8,.3,1)' }); setTimeout(function () { v.remove(); }, 1500);
        }, vu ? 450 : 0);
      })(0);
    }, delai);
  }
  F.Blason.quandPret(function () { ordre.forEach(function (j) { j.img = {}; }); });   // blasons redessinés avec leur matière si le pinceau est arrivé après
  F.Lobby = { messages: function () { return chat.msgs; }, embarquer: embarquer, rendre: rendre, partir: partir, charger: charger };
})(window.FOF = window.FOF || {});
