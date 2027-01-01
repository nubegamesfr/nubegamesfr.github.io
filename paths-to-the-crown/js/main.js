/* Paths to the Crown - accueil : choix du mode (local / en ligne), salon, choix des dirigeants par fiches */
(function (FOF) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return FOF.esc(s); };
  var count = 4, rows = [], picking = null, room = null, step = 'mode';
  var tutoWanted = true; try { tutoWanted = localStorage.getItem('fof-tuto') !== '0'; } catch (e) {}
  // v1.9.17 - choix de la carte : 'proc' (générée) ou la clé d'une carte historique (FOF.CARTES)
  var carte = 'proc'; try { carte = localStorage.getItem('fof-carte') || 'proc'; } catch (e) {}
  function carteValide(c) { return c && (c === 'proc' || (FOF.CARTES && FOF.CARTES[c])) ? c : 'proc'; }
  carte = carteValide(carte);
  // la réservation n'existe en ligne que si tous les humains assis ont cette version du jeu (voir FOF.REGLES)
  function reglesDuSalon(row) { return row.seats.every(function (s) { return s.bot || s.regles >= 2 || (room && s.cid === room.cid); }) ? FOF.REGLES : 1; }
  function carteDuSalon(row) { var h = row.seats.filter(function (s) { return s.cid === row.host_id; })[0]; return carteValide(h && h.carte); }
  // deux familles : cartes procédurales (générées à chaque partie) et cartes historiques (dessinées)
  function mapPickHTML(val, actif) {
    function bouton(c, nom, titre) {
      return '<button type="button" class="mp-b" data-carte="' + c + '" aria-pressed="' + (val === c) + '"' + (actif ? '' : ' disabled') + ' title="' + esc(titre) + '">' + esc(nom) + '</button>';
    }
    return '<span class="muted mp-l">Carte</span>' +
      '<div class="mp-grp"><small>Procédurales</small>' + bouton('proc', 'Aléatoire', 'Une nouvelle carte générée pour chaque partie') + '</div>' +
      '<div class="mp-grp"><small>Historiques</small>' + FOF.historicList().map(function (h) { return bouton(h.cle, h.nom, 'Carte dessinée, de ' + Math.min.apply(null, h.joueurs) + ' à ' + Math.max.apply(null, h.joueurs) + ' joueurs'); }).join('') + '</div>';
  }
  var DEFAULT_NAMES = ['Aurèle', 'Bérénice', 'Corentin', 'Daphné', 'Élouan', 'Faustine'];
  var LEAD_KEYS = Object.keys(FOF.LEADERS);
  var TRIAL = ['hugues', 'alienor', 'yusuf', 'zaynab'];
  /* ---------- dirigeants à débloquer ----------
     Hugues et Alinor ne sont pas jouables tant que le joueur n'a pas laissé son adresse e-mail et
     accepté d'être recontacté. Le déblocage est mémorisé dans le navigateur. Les bots peuvent les
     jouer : c'est ce qui donne envie de les débloquer. */
  var LOCKED = FOF.LOCKED_LEADERS;
  function isLocked(k) { return FOF.leaderLocked(k); }
  // « Hugues le Bâtisseur, Alinor l’Amirale et Yusuf le Marchand » (v1.9.19 : trois dirigeants)
  function nomsVerrou() { var n = LOCKED.map(function (k) { return esc(FOF.LEADERS[k].name); }); return n.length > 1 ? n.slice(0, -1).join(', ') + ' et ' + n[n.length - 1] : n.join(''); }
  // Les dirigeants verrouillés sont repoussés en fin de liste : avec 6 sièges au plus pour 8
  // dirigeants, ils ne sont jamais distribués tant qu'ils ne sont pas débloqués - ni au joueur,
  // ni aux autres sièges de la partie locale, qui sont eux aussi des humains.
  function shuffled() {
    var l = LEAD_KEYS.slice().sort(function () { return Math.random() - 0.5; });
    return l.filter(function (k) { return !isLocked(k); }).concat(l.filter(isLocked));
  }
  function colorHex(id) { return FOF.PLAYER_COLORS.filter(function (c) { return c.id === id; })[0].hex; }
  // les seuils étaient figés dans une table et ne suivaient plus l'équilibrage : on les calcule.
  function winText(n, c) {
    if (!n) return '';
    var nomC = c && c !== 'proc' && FOF.CARTES[c] ? ' (' + FOF.CARTES[c].nom + ')' : '';
    return 'À ' + n + ' joueurs : ' + (7 * n) + ' territoires sur la carte' + nomC + '. Victoire à ' + (8 + n) + ' territoires, '
      + (5 + n) + ' temples ou 12 de diplomatie.';
  }
  function setErr(msg) { $('netErr').textContent = msg || ''; }
  /* v1.9.10 - écran « Génération de la carte en cours ». La carte doit respecter strictement la
     règle des 4 débarquements : il faut parfois plusieurs passes (jusqu'à ~1 s mesurée à 4 joueurs).
     Personne n'est renvoyé du salon pendant ce temps : on affiche simplement ce voile. */
  function ecranGeneration(on) {
    var el = $('genMap');
    if (!on) {
      if (!el || el.classList.contains('fin')) return;
      el.classList.add('fin'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350);
      return;
    }
    if (el && !el.classList.contains('fin')) return;
    if (el) el.parentNode.removeChild(el);
    el = document.createElement('div'); el.id = 'genMap'; el.className = 'gen-map';
    el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<p class="gen-titre">La carte se dessine</p><i class="gen-trait" aria-hidden="true"></i><p class="gen-etape" id="genEtape">Chaque partie a sa propre carte.</p>';
    document.body.appendChild(el);
  }
  // partie locale : si une carte ne convient pas, on en redessine une seul, trois fois ; ensuite on propose de réessayer
  function carteSure(n, choix, utiliser, abandon) {
    var essai = 0;
    function rate(err) {
      if (window.console) console.warn('Carte ratée, essai ' + (essai + 1), err && err.message, 'graine', FOF.derniereGraine);
      if (++essai < 4) { var e = $('genEtape'); if (e) e.textContent = 'Cette carte ne convenait pas, une autre arrive.'; return setTimeout(lancer, 60); }
      ecranGeneration(false); echecCarte(function () { essai = 0; if (choix === 'proc') ecranGeneration(true); lancer(); }, abandon);
    }
    function lancer() { FOF.prepareMap(n, function (pg) { try { utiliser(pg); } catch (e) { rate(e); } }, rate, choix); }
    if (choix === 'proc') ecranGeneration(true);
    lancer();
  }
  function echecCarte(encore, abandon) {
    var el = document.createElement('div'); el.className = 'gen-map gen-echec'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', 'La carte n’a pas pu être dessinée');
    el.innerHTML = '<p class="gen-titre">La carte n’a pas pu être dessinée</p><p class="gen-etape">Vos réglages sont gardés.</p><div class="gen-actions"><button type="button" class="gen-oui">Réessayer</button><button type="button" class="gen-non">Revenir en arrière</button></div>';
    document.body.appendChild(el);
    el.querySelector('.gen-oui').onclick = function () { el.remove(); encore(); };
    el.querySelector('.gen-non').onclick = function () { el.remove(); abandon(); };
    el.querySelector('.gen-oui').focus();
  }
  function myName() { var v = ($('myName').value || '').trim().slice(0, 16); try { localStorage.setItem('fof-name', v); } catch (e) {} return v; }

  function show(s) {
    if (step !== s) { $('setup').scrollTop = 0; if (FOF.salonVue) FOF.salonVue('joueurs'); }
    $('setup').dataset.etape = s;
    step = s;
    $('stepMode').hidden = s !== 'mode'; $('stepLocal').hidden = s !== 'local'; $('stepLobby').hidden = s !== 'lobby';
    var ian = $('artNote'); if (ian) ian.hidden = s !== 'mode';
    var cat = $('catalog'); if (cat) { cat.hidden = s !== 'mode'; if (s === 'mode') renderCatalog(); }
    if (s === 'mode') renderMode(); if (s === 'local') renderLocal(); if (s === 'lobby') renderLobby();
  }

  /* ---------- choix du mode ---------- */
  function renderMode() {
    var on = FOF.onlineEnabled();
    $('stepMode').classList.toggle('offline', !on);
    $('onlineNote').hidden = on;
    var saved = FOF.loadSaved(), sOn = FOF.loadOnline(), h = [];
    if (saved && !saved.winner) h.push('<button class="btn" type="button" data-resume="local">Reprendre la partie locale (tour ' + saved.round + ', ' + saved.players.length + ' joueurs)</button>');
    if (on && sOn) h.push('<button class="btn" type="button" data-resume="online">Revenir au salon ' + esc(sOn.code) + '</button>');
    if (FOF.Blasons) h.push('<button class="btn mon-blason" type="button" data-blason="1">' + FOF.Blasons.html(FOF.Blasons.texte(FOF.Blasons.mien(), 'crimson', true), colorHex('crimson'), 30) + '<span>Mon blason</span></button>');
    $('resumeBox').innerHTML = h.join('');
  }

  /* ---------- catalogue : tous les dirigeants et toutes les cartes du deck (v1.9.12) ---------- */
  var catTab = 'heroes', catFiltre = 'tout';
  function renderCatalog() {
    var el = $('catalog'); if (!el) return;
    var h = ['<div class="cat-head"><h2 id="catTitle">L’arsenal</h2><p>Les dirigeants que l’on peut incarner et les ' + FOF.cartesEnJeu().length + ' cartes du deck (' + FOF.cartesEnJeu().reduce(function (s, k) { return s + FOF.copies(k); }, 0) + ' exemplaires en tout).</p>' +
      '<div class="cat-tabs" role="tablist">' +
      '<button type="button" role="tab" aria-selected="' + (catTab === 'heroes') + '" class="cat-tab' + (catTab === 'heroes' ? ' on' : '') + '" data-cattab="heroes">Dirigeants <b>' + LEAD_KEYS.length + '</b></button>' +
      '<button type="button" role="tab" aria-selected="' + (catTab === 'cards') + '" class="cat-tab' + (catTab === 'cards' ? ' on' : '') + '" data-cattab="cards">Cartes du deck <b>' + FOF.cartesEnJeu().length + '</b></button></div></div>'];
    if (catTab === 'heroes') {
      h.push('<div class="cat-grid heroes">' + LEAD_KEYS.map(function (k) {
        return FOF.heroHTML(k, { note: isLocked(k) ? 'à débloquer' : '' });
      }).join('').replace(/heroes\/(\w+)\.jpg/g, 'heroes/petits/$1.webp') + '</div>');
    } else {
      h.push('<div class="cat-filters">' + [['tout', 'Toutes'], ['el', 'Élites'], ['sp', 'Spéciales']].map(function (f) {
        return '<button type="button" class="chip' + (catFiltre === f[0] ? ' on' : '') + '" data-catf="' + f[0] + '">' + f[1] + '</button>';
      }).join('') + '</div>');
      var keys = FOF.cartesEnJeu(catFiltre);   // v1.9.25 : sans les cartes retirées (Trébuchets, Gouverneur)
      h.push('<div class="cat-grid cards">' + keys.map(function (k) { return '<div class="cat-card">' + FOF.cardHTML(k) + '<span class="cat-x" title="Exemplaires dans le deck">×' + FOF.copies(k) + '</span></div>'; }).join('') + '</div>');
    }
    el.innerHTML = h.join('');
  }

  /* ---------- jeu local ---------- */
  function initRows() {
    var ls = shuffled(); rows = [];
    for (var i = 0; i < 6; i++) rows.push({ name: DEFAULT_NAMES[i], color: FOF.PLAYER_COLORS[i].id, leader: ls[i] });
  }
  function renderLocal() {
    if (room && room.local) { room.maj(); return renderLobby(); }
    $('countPick').innerHTML = '<span class="muted" style="margin-right:6px">Joueurs</span>' + [3, 4, 5, 6].map(function (n) { return '<button type="button" aria-pressed="' + (n === count) + '" data-count="' + n + '">' + n + '</button>'; }).join('') + '<button type="button" class="allbots" data-allbots="1" title="Vous contre l’ordinateur">' + FOF.icS('helm', 15) + ' Jouer contre des bots</button>';
    $('rows').innerHTML = rows.slice(0, count).map(function (r, i) {
      var hex = colorHex(r.color);
      return '<div class="prow"><button type="button" class="swatch" data-swatch="' + i + '" style="background:' + hex + '" aria-label="Changer de couleur"></button>' +
        '<div class="pname-box"><input id="pname' + i + '" data-name="' + i + '" value="' + esc(r.name) + '" maxlength="16" aria-label="Nom du joueur ' + (i + 1) + '">' +
        '<button type="button" class="btn small bot-toggle' + (r.bot ? ' on' : '') + '" data-bot="' + i + '" aria-pressed="' + !!r.bot + '" title="Joueur humain ou ordinateur">' + (r.bot ? FOF.icS('helm', 14) + ' Ordinateur' : FOF.icS('person', 14) + ' Humain') + '</button></div>' +
        FOF.heroHTML(r.leader, { button: true, attrs: 'type="button" data-pickhero="' + i + '" title="Changer de dirigeant"', note: TRIAL.indexOf(r.leader) >= 0 ? 'à l’essai · changer' : 'changer' }) + '</div>';
    }).join('');
    $('mapPick').innerHTML = mapPickHTML(carte, true);
    $('winInfo').textContent = winText(count, carte);
    var tw = document.getElementById('tutoOpt');
    if (tw) tw.innerHTML = '<label class="tuto-check"><input type="checkbox" id="tutoChk"' + (tutoWanted ? ' checked' : '') + '> ' + FOF.icS('book', 15) + ' Didacticiel (3 tours, on peut l’arrêter à tout moment)</label>';
  }

  /* ---------- salon en ligne ---------- */
  // L'hôte et les bots comptent toujours comme prêts : l'hôte se déclare en lançant la partie.
  function seatReady(s, row) { return !!(s.bot || s.cid === row.host_id || s.ready); }
  function blasonSiege(s, mine, hex) {
    var im = FOF.Blasons.html(FOF.Blasons.texte(s.blason || (mine && FOF.Blasons.mien()), s.color, mine), hex, 48);
    return mine ? '<button type="button" class="siege-blason" data-blason="1" aria-label="Changer mon blason" title="Changer mon blason">' + im + '</button>' : '<span class="siege-blason">' + im + '</span>';
  }
  // l'éditeur s'ouvre par-dessus la page ; en ligne, le blason gardé part aussitôt aux autres joueurs
  function ouvrirBlason() {
    var z = document.createElement('div'), s = room && room.row && room.row.seats[room.seatIndex()], b = document.activeElement; document.body.appendChild(z);
    var fin = function () { z.remove(); if (b && b.isConnected) b.focus(); renderMode(); if (room) renderLobby(); };
    FOF.Blason.ouvrir(z, { nom: s ? s.name : myName() || 'Votre nom', couleur: colorHex(s ? s.color : FOF.PLAYER_COLORS[0].id), ferme: fin, garde: function () { fin(); if (room) FOF.Blasons.envoyer(room).then(function () { if (room) renderLobby(); }); } });
  }
  FOF.surBlasons = function () { if (room) renderLobby(); else if (step === 'mode') renderMode(); };
  function renderLobby() {
    if (!room || !room.row) return;
    if (FOF.Lobby) { var rl = room.row; FOF.Lobby.rendre(room, { pret: seatReady, carte: carteDuSalon(rl), regles: reglesDuSalon(rl), victoire: winText(Math.max(3, rl.seats.length), carteDuSalon(rl)) }); return; }
    var row = room.row, me = room.seatIndex(), n = row.seats.length, host = room.isHost();
    var nRdy = row.seats.filter(function (s) { return seatReady(s, row); }).length, allRdy = nRdy === n;
    var link = location.origin + location.pathname + '?salon=' + row.code;
    var cs = carteDuSalon(row);
    var h = ['<button class="lien sal-quitter" type="button" data-oleave="1">Quitter le salon</button>' +
      '<div class="sal-code"><small>Code du salon</small><div class="big-code" id="roomCode">' + row.code + '</div>' +
      '<p>Donnez ce code à vos amis, ou envoyez-leur le lien.</p><input readonly value="' + esc(link) + '" id="roomLink" aria-label="Lien du salon"><button class="lien" type="button" data-copy="1">Copier le lien</button><button class="lien sal-envoi" type="button" data-partager="Rejoins ma partie de Paths to the Crown. Code :">Envoyer le lien</button></div>'];
    h.push('<div class="seats">');
    row.seats.forEach(function (s, i) {
      var mine = i === me, hex = colorHex(s.color), rdy = seatReady(s, row);
      var role = s.cid === row.host_id ? 'Hôte' : s.bot ? 'Ordinateur' : '';
      var etat = s.cid === row.host_id || s.bot ? '' : '<span class="rdy' + (rdy ? ' on' : '') + '">' + FOF.icS(rdy ? 'check' : 'hourglass', 16) + ' ' + (rdy ? 'Prêt' : 'Pas encore prêt') + '</span>';
      var sortir = host && !mine ? '<button type="button" class="lien" data-rmbot="' + esc(s.cid) + '">' + (s.bot ? 'Retirer' : 'Exclure') + '</button>' : '';
      h.push('<div class="prow seat' + (mine ? ' mine' : '') + '">' +
        (mine ? '<button type="button" class="swatch" data-oswatch="1" style="background:' + hex + '" aria-label="Changer de couleur" title="Changer de couleur"></button>' : '<span class="swatch" style="background:' + hex + '"></span>') +
        (FOF.Blasons ? blasonSiege(s, mine, hex) : '') + '<div class="pname-box">' + (mine ? '<input id="seatName" value="' + esc(s.name) + '" maxlength="16" aria-label="Votre nom">' : '<b class="sal-nom">' + esc(s.name) + '</b>') +
        '<div class="sal-etat">' + (role ? '<span>' + role + '</span>' : '') + etat + sortir + '</div></div>' +
        (mine ? FOF.heroHTML(s.leader, { button: true, attrs: 'type="button" data-opick="1" title="Changer de dirigeant"', note: 'changer' }) : FOF.heroHTML(s.leader, { note: '' })) + '</div>');
    });
    for (var k = n; k < 6; k++) h.push('<div class="prow seat empty"><span>Place libre' + (k < 3 ? ', il faut au moins 3 joueurs' : '') + '</span>' +
      (host && k === n ? '<button class="lien" type="button" data-addbot="1">Ajouter un ordinateur</button>' : '') + '</div>');
    h.push('</div><div class="map-pick">' + mapPickHTML(cs, host) + (host ? '' : '<small class="mp-note">Choisie par l’hôte</small>') + '</div>');
    h.push('<p class="note">' + winText(Math.max(3, n), cs) + '</p><div class="setup-actions">');
    if (host) {
      var lock = n < 3 || !allRdy;
      h.push('<button class="btn primary" type="button" data-ostart="1" ' + (lock ? 'disabled' : '') + '>Lancer la partie</button>');
      if (lock) h.push('<p class="sal-attente">' + (n < 3 ? 'Il manque ' + (3 - n) + ' joueur' + (3 - n > 1 ? 's' : '') + ' pour commencer.' : nRdy + (nRdy > 1 ? ' joueurs prêts sur ' : ' joueur prêt sur ') + n + '.') + '</p>');
    } else {
      var moi = me >= 0 && seatReady(row.seats[me], row);
      h.push(moi ? '<button class="lien" type="button" data-oready="0">Je ne suis plus prêt</button>' : '<button class="btn primary" type="button" data-oready="1">Je suis prêt</button>');
      h.push('<p class="sal-attente">' + (allRdy ? 'Tout le monde est prêt. L’hôte peut lancer la partie.' : nRdy + (nRdy > 1 ? ' joueurs prêts sur ' : ' joueur prêt sur ') + n + '.') + '</p>');
    }
    h.push('</div>');
    if (reglesDuSalon(row) < 2) h.push('<p class="sal-attente">Un joueur n’a pas encore rechargé sa page : cette partie se jouera sans la réservation de carte, pour tout le monde.</p>');
    $('lobby').innerHTML = h.join('');
  }
  function embarquer(m, code) {
    FOF.Lobby.embarquer({ mode: m, code: code, nom: $('myName').value.trim() }, function (nom) { $('myName').value = nom; return (m === 'create' ? FOF.createRoom(nom) : FOF.joinRoom(code, nom)).then(enterRoom); });
  }
  /* ---------- la table du lobby, pour une partie sur cet écran ---------- */
  function prenom(r) { return FOF.LEADERS[r.leader].name.split(' ')[0]; }
  function rangee(r, i) {   // un ordinateur porte le nom de son dirigeant, tant qu'on ne lui en a pas donné un autre
    if (!r.id) r.id = 'ici-' + Math.random().toString(36).slice(2, 8);
    if (r.bot && (!r.name.trim() || r.name === r.auto || DEFAULT_NAMES.indexOf(r.name) >= 0)) r.name = r.auto = prenom(r); else if (!r.bot && (!r.name.trim() || r.name === r.auto)) r.name = i ? DEFAULT_NAMES[i] : myName() || moiNom;
    return { cid: r.id, name: r.name.trim(), color: r.color, leader: r.leader, bot: !!r.bot, ready: true, regles: FOF.REGLES };
  }
  var moiNom = document.documentElement.lang === 'en' ? 'You' : 'Vous';
  function Table() { this.local = true; this.code = ''; this.listeners = []; this.maj(); }
  Table.prototype = {
    maj: function () { var s = rows.slice(0, count).map(rangee); s[0].carte = carte; this.cid = s[0].cid; this.row = { code: '', host_id: this.cid, status: 'lobby', seats: s, version: 1 }; },
    seatIndex: function () { return 0; }, isHost: function () { return true; }, stop: function () {}, mutate: function () { return Promise.resolve(true); }, tuto: function () { return tutoWanted; },
    rang: function (cid) { return rows.map(function (r) { return r.id; }).indexOf(cid); },
    regler: function (cid, p) { var r = rows[this.rang(cid)]; if (!r) return; for (var k in p) r[k] = p[k]; renderLocal(); },
    nommer: function (i) { if (i === 0 && !rows[0].bot && rows[0].name.trim()) { $('myName').value = rows[0].name.trim(); myName(); } renderLocal(); },
    asseoir: function (bot) {
      if (count > 5) return; var r = rows[count], la = rows.slice(0, count), libre = function (l, k) { return l.filter(function (x) { return !la.some(function (y) { return y[k] === x; }); })[0]; };
      if (la.some(function (x) { return x.color === r.color; })) r.color = libre(FOF.PLAYER_COLORS.map(function (c) { return c.id; }), 'color'); if (la.some(function (x) { return x.leader === r.leader; })) r.leader = libre(shuffled(), 'leader');
      if (r.bot && !bot) r.name = r.auto || ''; r.bot = bot; count++; renderLocal();
    },
    retirer: function (cid) { var i = this.rang(cid); if (i < 1 || count < 4) return; rows.push(rows.splice(i, 1)[0]); count--; renderLocal(); },
    melanger: function () { $('shuffleBtn').click(); }
  };
  function contreOrdinateurs() { rows.slice(1).forEach(function (r) { r.bot = true; }); }
  function table(vite) {
    if (vite) { count = 4; carte = 'proc'; initRows(); contreOrdinateurs(); } else if (!rows.some(function (r) { return r.id; })) contreOrdinateurs();
    FOF.Lobby.embarquer({ mode: 'table', nom: ($('myName').value || '').trim() }, function (nom) { $('myName').value = nom; myName(); if (!rows[0].bot) rows[0].name = nom; room = new Table(); show('lobby'); });
  }
  // true : le clic a été traité ici
  function clicTable(d) {
    if (d.addbot) room.asseoir(true); else if (d.rmbot) room.retirer(d.rmbot); else if (d.ostart) $('startBtn').click(); else if (d.oleave) { room = null; show('mode'); } else return false; return true;
  }

  function enterRoom(r) {
    room = r; FOF.saveOnline(r.code, r.cid, r.sec);
    try { history.replaceState(null, '', location.pathname + '?salon=' + r.code); } catch (e) {}
    r.on(onRoom); r.start(1500);
    onRoom(r.row);
    if (FOF.Blasons) FOF.Blasons.envoyer(r);
  }
  function onRoom(row) {
    if (!room) return;
    if (room.seatIndex() < 0) { var c = room.code; leaveLocal(); setErr('L’hôte vous a retiré du salon ' + c + '.'); return; }   // v1.9.26 : un départ volontaire passe par leaveLocal avant
    if (row.status !== 'lobby' && row.state) {
      var r = room; room = null; r.listeners = []; r.stop();
      picking = null; renderPicker();
      if (FOF.Lobby) FOF.Lobby.partir(function () { FOF.startUI(row.state, r); }); else FOF.startUI(row.state, r);
      return;
    }
    if (step !== 'lobby') show('lobby'); else if (!document.activeElement || document.activeElement.id !== 'seatName') renderLobby();
    // v1.9.25 - la fenêtre de déblocage (e-mail) reste ouverte quand un autre joueur change de dirigeant
    if (picking && picking.online && !picking.unlock) renderPicker();
  }
  function leaveLocal() { if (room) { room.stop(); room.listeners = []; } room = null; FOF.clearOnline(); try { history.replaceState(null, '', location.pathname); } catch (e) {} show('mode'); }
  function mySeatUpdate(fn) {
    if (!room) return;
    room.mutate(function (row) {
      var i = -1; row.seats.forEach(function (s, k) { if (s.cid === room.cid) i = k; });
      if (i < 0 || row.status !== 'lobby') return null;
      if (fn(row.seats[i], row) === false) return null;
      return { seats: row.seats };
    }).catch(function (e) { setErr(e.message); });
  }

  /* ---------- galerie des dirigeants ---------- */
  function renderPicker() {
    var el = $('heroPick');
    if (!picking) { el.hidden = true; el.innerHTML = ''; return; }
    var who, owner = {}, myKey, online = picking.online;
    if (online) {
      if (!room || !room.row) { picking = null; return renderPicker(); }
      var seats = room.row.seats, me = room.seatIndex();
      seats.forEach(function (x, i) { owner[x.leader] = i; });
      who = seats[me]; myKey = who.leader;
    } else {
      rows.slice(0, count).forEach(function (x, i) { owner[x.leader] = i; });
      who = rows[picking.idx]; myKey = who.leader;
    }
    el.hidden = false;
    el.innerHTML = '<div class="modal-bg"><div class="modal wide"><h2>Choisissez le dirigeant de <span style="color:' + colorHex(who.color) + '">' + esc(who.name || 'ce joueur') + '</span></h2>' +
      '<p class="muted">Chaque fiche indique la force au combat du dirigeant, son déplacement et son pouvoir.' + (online ? ' Un dirigeant déjà choisi par un autre joueur n’est pas disponible.' : ' Un dirigeant déjà pris peut être échangé : cliquez dessus pour intervertir.') + '</p>' +
      '<div class="gallery">' + LEAD_KEYS.map(function (k) {
        var o = owner[k], mine = k === myKey, taken = o !== undefined && !mine;
        var name = taken ? (online ? room.row.seats[o].name : rows[o].name) : '';
        var lock = isLocked(k);
        var note = lock ? 'à débloquer' : mine ? 'actuel' : taken ? 'pris par ' + name + (online ? '' : ' · échanger') : TRIAL.indexOf(k) >= 0 ? 'à l’essai' : '';
        return FOF.heroHTML(k, { button: true, cls: (lock ? 'locked ' : '') + (mine ? 'chosen' : taken ? 'taken' : ''), attrs: 'type="button" data-hero="' + k + '"' + (online && taken ? ' disabled' : ''), note: note });
      }).join('') + '</div><div class="actions"><button class="btn" type="button" data-closepick="1">Fermer</button></div></div></div>';
  }


  /* ---------- déblocage des deux dirigeants ---------- */
  function showUnlock(k) {
    var el = $('heroPick'); if (!el) return;
    if (picking) picking.unlock = k;
    var nom = FOF.LEADERS[k] ? FOF.LEADERS[k].name : 'ce dirigeant';
    el.hidden = false;
    el.innerHTML = '<div class="modal-bg"><div class="modal" style="max-width:520px">' +
      '<h2>Débloquer ' + esc(nom) + '</h2>' +
      '<p class="muted">' + nomsVerrou() + ' se débloquent ensemble, définitivement, sur ce navigateur.</p>' +
      '<label class="fld"><span>Votre adresse e-mail</span>' +
      '<input id="unlockMail" type="email" inputmode="email" autocomplete="email" placeholder="vous@exemple.fr" maxlength="120"></label>' +
      '<label class="chk"><input id="unlockOk" type="checkbox"> <span>J’accepte d’être recontacté par Nube Games au sujet de l’avancée de Paths to the Crown (conseils de jeu, statistiques des dirigeants et des cartes, nouvelles versions). Désinscription à tout moment.</span></label>' +
      '<p class="muted" style="font-size:12px">Votre adresse ne sert qu’à cela. Elle est conservée chez Supabase, notre hébergeur de base de données (Europe), et n’est transmise à personne d’autre. Désinscription à tout moment par le formulaire de contact.</p>' +
      '<p id="unlockErr" class="err" role="alert"></p>' +
      '<div class="actions"><button class="btn" type="button" data-unlockclose="1">Plus tard</button>' +
      '<button class="btn primary" type="button" data-unlockgo="1">Débloquer</button></div></div></div>';
    var f = $('unlockMail'); if (f) f.focus();
  }
  function doUnlock() {
    var mail = (($('unlockMail') || {}).value || '').trim();
    var okBox = $('unlockOk'), err = $('unlockErr'), btn = document.querySelector('[data-unlockgo]');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) { err.textContent = 'Entrez une adresse e-mail valide.'; return; }
    if (!okBox || !okBox.checked) { err.textContent = 'Cochez la case pour accepter d’être recontacté.'; return; }
    err.textContent = ''; if (btn) btn.disabled = true;
    var row = { message: 'Déblocage des dirigeants', contact: mail.slice(0, 120),
      context: { source: 'unlock-heroes', consent: true, version: FOF.CONFIG.version, url: location.href } };
    function fini() {
      try { localStorage.setItem('fof-heroes', '1'); } catch (e) {}
      $('heroPick').innerHTML = '<div class="modal-bg"><div class="modal" style="max-width:480px;text-align:center">' +
        '<h2>C’est débloqué</h2><p>' + nomsVerrou() +
        ' sont désormais jouables. Merci, vous serez tenu au courant de la suite.</p>' +
        '<div class="actions" style="justify-content:center"><button class="btn primary" type="button" data-unlockdone="1">Choisir mon dirigeant</button></div></div></div>';
    }
    if (!FOF.sbReq || !FOF.CONFIG.supabaseUrl) { fini(); return; }
    // Le repli vers bug_reports ne vaut QUE si la table dédiée n'existe pas encore. Une erreur de
    // droits ou de réseau ne doit pas faire atterrir une adresse e-mail dans la table des bugs :
    // ce sont deux traitements différents, et l'utilisateur n'a pas consenti à ça.
    function tableAbsente(e) {
      var m = (e && e.message ? e.message : '') + '';
      return /PGRST205|PGRST20[0-9]|does not exist|n.existe pas|Not Found|404/i.test(m);
    }
    FOF.sbReq('POST', 'newsletter_signups', { email: mail.slice(0, 120), consent: true, source: 'unlock-heroes' }, 'return=minimal')
      .then(fini, function (e1) {
        if (!tableAbsente(e1)) { err.textContent = 'Envoi impossible : ' + e1.message; if (btn) btn.disabled = false; return; }
        FOF.sbReq('POST', 'bug_reports', row, 'return=minimal').then(fini, function (e) {
          err.textContent = 'Envoi impossible : ' + e.message; if (btn) btn.disabled = false;
        });
      });
  }
  FOF.showSetup = function () {
    $('setup').hidden = false; $('game').hidden = true; picking = null; renderPicker();
    initRows(); setErr('');
    var q = new URLSearchParams(location.search).get('salon');
    if (q) $('joinCode').value = FOF.normCode(q);
    show('mode');
  };

  document.addEventListener('DOMContentLoaded', function () {
    FOF.bindBar();
    try { $('myName').value = localStorage.getItem('fof-name') || ''; } catch (e) {}
    $('setup').addEventListener('click', function (e) {
      var cb = e.target.closest('[data-cattab],[data-catf]');
      if (cb) { if (cb.dataset.cattab) catTab = cb.dataset.cattab; if (cb.dataset.catf) catFiltre = cb.dataset.catf; return renderCatalog(); }
      var bc = e.target.closest('[data-carte]');
      if (bc && !bc.disabled) {
        var vc = carteValide(bc.dataset.carte);
        if (step === 'lobby' && !(room && room.local)) return mySeatUpdate(function (s, row) { if (row.host_id !== room.cid) return false; s.carte = vc; });
        carte = vc; try { localStorage.setItem('fof-carte', carte); } catch (x) {}
        return renderLocal();
      }
      var b = e.target.closest('[data-blason],[data-mode],[data-resume],[data-back],[data-count],[data-swatch],[data-pickhero],[data-copy],[data-oswatch],[data-opick],[data-ostart],[data-oready],[data-oleave],[data-bot],[data-addbot],[data-rmbot],[data-allbots]'); if (!b) return;
      var d = b.dataset; setErr(''); if (room && room.local && clicTable(d)) return;
      if (FOF.Lobby && (d.mode === 'local' || d.mode === 'vite')) return table(d.mode === 'vite');
      if (d.mode === 'local') return show('local');
      if (d.mode === 'create' || d.mode === 'join') {
        var nm = myName();
        if (!nm && !FOF.Lobby) { setErr('Entrez votre nom d’abord.'); $('myName').focus(); return; }
        var code = FOF.normCode($('joinCode').value);
        if (d.mode === 'join' && code.length !== 5) { setErr('Le code de salon fait 5 caractères.'); $('joinCode').focus(); return; }
        if (FOF.Lobby) return embarquer(d.mode, code);
        b.disabled = true;
        (d.mode === 'create' ? FOF.createRoom(nm) : FOF.joinRoom(code, nm)).then(enterRoom, function (err) { setErr(err.message); }).then(function () { b.disabled = false; });
        return;
      }
      if (d.resume === 'local') { var s = FOF.loadSaved(); if (s) FOF.Lobby.charger(function () { FOF.startUI(s); }); return; }
      if (d.resume === 'online') {
        var so = FOF.loadOnline(); if (!so) return;
        FOF.resumeRoom(so.code, so.cid, so.sec).then(enterRoom, function (err) { FOF.clearOnline(); setErr(err.message); renderMode(); });
        return;
      }
      if (d.blason) return ouvrirBlason();
      if (d.bot !== undefined) { var rb = rows[+d.bot]; rb.bot = !rb.bot; if (rb.bot && (/^(Joueur|Player|Eudes|Félicie|Bot )/.test(rb.name) || DEFAULT_NAMES.indexOf(rb.name) >= 0)) rb.name = 'Bot ' + FOF.LEADERS[rb.leader].name.split(' ')[0]; return renderLocal(); }
      // « Jouer maintenant » : vous contre trois ordinateurs, carte neuve
      if (d.mode === 'vite') { count = 4; carte = 'proc'; initRows(); rows[0].name = myName() || 'Vous'; rows.slice(1, 4).forEach(function (r) { r.bot = true; r.name = FOF.LEADERS[r.leader].name.split(' ')[0]; }); renderLocal(); return $('startBtn').click(); }
      if (d.allbots) { rows.slice(1, count).forEach(function (r) { r.bot = true; r.name = 'Bot ' + FOF.LEADERS[r.leader].name.split(' ')[0]; }); return renderLocal(); }
      if (d.addbot) {
        return room.mutate(function (row) {
          if (row.status !== 'lobby' || row.seats.length >= 6 || row.host_id !== room.cid) return null;
          var usedC = row.seats.map(function (s) { return s.color; }), usedL = row.seats.map(function (s) { return s.leader; });
          var col = FOF.PLAYER_COLORS.filter(function (c) { return usedC.indexOf(c.id) < 0; })[0].id, ld = FOF.randomHumanLeader(usedL);
          row.seats.push({ cid: 'bot-' + Math.random().toString(36).slice(2, 8), name: 'Bot ' + FOF.LEADERS[ld].name.split(' ')[0], color: col, leader: ld, bot: true });
          return { seats: row.seats };
        }).catch(function (err) { setErr(err.message); });
      }
      if (d.rmbot) {
        var rid = d.rmbot;
        return room.mutate(function (row) { if (row.status !== 'lobby' || row.host_id !== room.cid) return null; return { seats: row.seats.filter(function (s) { return s.cid !== rid; }) }; }).catch(function (err) { setErr(err.message); });
      }
      if (d.back) return show('mode');
      if (d.count) { count = +d.count; return renderLocal(); }
      if (d.pickhero !== undefined) { picking = { idx: +d.pickhero }; return renderPicker(); }
      if (d.swatch !== undefined) {
        var i = +d.swatch, taken = rows.slice(0, count).map(function (r) { return r.color; });
        var idx = FOF.PLAYER_COLORS.map(function (c) { return c.id; }).indexOf(rows[i].color);
        for (var k = 1; k <= 6; k++) { var c = FOF.PLAYER_COLORS[(idx + k) % 6].id; if (taken.indexOf(c) < 0) { rows[i].color = c; break; } }
        return renderLocal();
      }
      if (d.copy) { var inp = $('roomLink'); inp.select(); try { navigator.clipboard.writeText(inp.value); } catch (x) { document.execCommand('copy'); } b.textContent = 'Lien copié ✓'; return; }
      if (d.oswatch) return mySeatUpdate(function (s, row) {
        var taken = row.seats.map(function (x) { return x.color; }), ids = FOF.PLAYER_COLORS.map(function (c) { return c.id; }), idx = ids.indexOf(s.color);
        for (var k = 1; k <= 6; k++) { var c = ids[(idx + k) % 6]; if (taken.indexOf(c) < 0) { s.color = c; return; } }
        return false;
      });
      if (d.opick) { picking = { online: true }; return renderPicker(); }
      if (d.oready !== undefined) { var want = d.oready === '1'; return mySeatUpdate(function (s) { s.ready = want; }); }
      if (d.ostart) {
        b.disabled = true;
        var nPrev = room.row ? room.row.seats.length : 0, cSalon = room.row ? carteDuSalon(room.row) : 'proc';
        // La carte est préparée AVANT l'écriture du salon. Si le nombre de joueurs a changé entre-temps
        // (départ de dernière seconde), newGame la refait elle-même, de façon synchrone.
        var fini = function (err) { ecranGeneration(false); if (err) setErr(err.message); b.disabled = false; if (room) renderLobby(); };
        carteSure(nPrev, cSalon, function (pg) {
          // essai à blanc : une carte où les capitales ne se placent pas est refusée ici, avant d'écrire dans le salon
          FOF.newGame({ pregen: pg, players: room.row.seats.map(function (s) { return { name: s.name, color: s.color, leader: s.leader, bot: !!s.bot }; }) });
          room.mutate(function (row) {
            if (row.status !== 'lobby' || row.seats.length < 3) return null;
            if (!row.seats.every(function (s) { return seatReady(s, row); })) return null;
            var st = FOF.newGame({ regles: reglesDuSalon(row), pregen: pg, players: row.seats.map(function (s, i) { return { name: s.name || 'Joueur ' + (i + 1), color: s.color, leader: s.leader, bot: !!s.bot }; }) });
            FOF.statsInit(st, 'online', row.code);
            FOF.statsTick(st);
            return { status: 'playing', state: st };
          }).then(function (ok) { fini(ok === false ? new Error('Un joueur vient de changer. Vérifiez que tout le monde est prêt, puis relancez.') : null); }, fini);
        }, function () { fini(); });
        return;
      }
      if (d.oleave) {
        var r = room;
        r.listeners = []; r.stop();   // v1.9.26 : sans quoi notre propre départ s'afficherait comme une exclusion
        r.mutate(function (row) {
          var seats = row.seats.filter(function (s) { return s.cid !== r.cid; });
          if (row.status !== 'lobby') return null;
          var patch = { seats: seats };
          if (row.host_id === r.cid) { patch.host_id = seats.length ? seats[0].cid : r.cid; if (!seats.length) patch.status = 'closed'; }
          return patch;
        }).catch(function () {}).then(function () { leaveLocal(); });
      }
    });
    $('setup').addEventListener('change', function (e) {
      if (e.target.id === 'seatName') { var v = e.target.value.trim().slice(0, 16); if (v) { try { localStorage.setItem('fof-name', v); } catch (x) {} mySeatUpdate(function (s) { s.name = v; }); } }
    });
    $('setup').addEventListener('keydown', function (e) { if (e.target.id === 'seatName' && e.key === 'Enter') e.target.blur(); if (e.target.id === 'joinCode' && e.key === 'Enter') $('joinBtn').click(); });
    $('heroPick').addEventListener('click', function (e) {
      if (e.target.closest('[data-unlockgo]')) return doUnlock();
      if (e.target.closest('[data-unlockclose]') || e.target.closest('[data-unlockdone]')) { if (picking) delete picking.unlock; return renderPicker(); }
      if (e.target.classList.contains('modal-bg') || e.target.closest('[data-closepick]')) { picking = null; return renderPicker(); }
      if (picking && picking.unlock) return;   // clics dans la fenêtre de déblocage
      var b = e.target.closest('[data-hero]'); if (!b || b.disabled) return;
      var k = b.dataset.hero;
      if (isLocked(k)) return showUnlock(k);
      if (picking.online) {
        picking = null; renderPicker();
        return mySeatUpdate(function (s, row) { if (row.seats.some(function (x) { return x.leader === k && x.cid !== room.cid; })) return false; s.leader = k; });
      }
      var other = -1;
      rows.forEach(function (x, i) { if (x.leader === k && i !== picking.idx) other = i; });
      if (other >= 0) rows[other].leader = rows[picking.idx].leader;
      rows[picking.idx].leader = k; picking = null; renderPicker(); renderLocal();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && picking) { picking = null; renderPicker(); } });
    $('setup').addEventListener('input', function (e) { if (e.target.dataset.name !== undefined) rows[+e.target.dataset.name].name = e.target.value; if (e.target.id === 'joinCode') e.target.value = FOF.normCode(e.target.value); });
    $('shuffleBtn').addEventListener('click', function () {
      var ls = shuffled();
      rows.forEach(function (r, i) { r.leader = ls[i]; }); renderLocal();
    });
    $('startBtn').addEventListener('click', function () {
      var players = rows.slice(0, count).map(function (r, i) { return { name: (r.name || 'Joueur ' + (i + 1)).trim(), color: r.color, leader: r.leader, bot: !!r.bot }; });
      var chk = document.getElementById('tutoChk');
      tutoWanted = chk ? chk.checked : tutoWanted;
      try { localStorage.setItem('fof-tuto', tutoWanted ? '1' : '0'); localStorage.removeItem('fof-widesea'); } catch (e) {}
      var btn = $('startBtn'); if (btn.disabled) return;
      btn.disabled = true;
      carteSure(players.length, carte, function (pg) {
        var nv = FOF.newGame({ players: players, pregen: pg });
        ecranGeneration(false); btn.disabled = false;
        var ouvrir = function () { FOF.startUI(nv); if (tutoWanted && FOF.tutorialStart) FOF.tutorialStart(); };
        if (room && room.local) { room = null; picking = null; renderPicker(); FOF.Lobby.partir(ouvrir); } else ouvrir();
      }, function () { btn.disabled = false; btn.focus(); });
    });
    FOF.showSetup();
    // reprise automatique seulement dans l'onglet qui était déjà assis dans ce salon (après un rechargement)
    var q = new URLSearchParams(location.search).get('salon'), so = FOF.loadOnline(), mine = null;
    try { mine = sessionStorage.getItem('fof-cid'); } catch (e) {}
    if (q && so && so.code === FOF.normCode(q) && so.cid === mine && FOF.onlineEnabled()) FOF.resumeRoom(so.code, so.cid, so.sec).then(enterRoom, function () {});
    else if (q && FOF.Lobby && FOF.onlineEnabled() && FOF.normCode(q).length === 5) embarquer('join', FOF.normCode(q));
  });
})(window.FOF = window.FOF || {});
