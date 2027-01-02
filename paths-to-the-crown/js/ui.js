/* Paths to the Crown - interface (hot-seat, 3 à 6 joueurs sur le même écran) */
(function (FOF) {
  'use strict';
  var annonceTour = 0, procheT = null;
  var calmT = null, radial = null, st = null, sel = null, mode = null, pop = null, err = '', modal = null, lastTurnShown = 0, zoom = 1, marketOpen = true, humainVu = null, net = null, combatSig = '';
  /* v1.9.24 - « Annuler la dernière action » (créateur, 08/10/2026) : un seul bouton, qui rend l'état
     d'avant la dernière action du joueur, et ainsi de suite tant qu'on reste dans son tour. Réponse du
     08/10 : tout s'annule SAUF ce qui révèle du hasard - un combat (les dés), un achat ou une défausse
     au marché (la carte piochée), l'Espion (la carte regardée). Ces actions vident la pile, comme la fin
     du tour ou une action d'un autre joueur reçue en ligne. Remplace « Annuler le déplacement » et
     « Phase précédente ». */
  var undoStack = [], NON_ANNULABLE = { attack: 1, buy: 1, discardZone: 1, reserveZone: 1, recruitReserve: 1, spy: 1, spyDecide: 1, surrender: 1 };
  // taille retenue du plateau (voir renderBoard) : évite que la carte saute à chaque rendu
  var fitBox = null;
  // v1.9.28 - téléphone : zoom de départ réglé une fois par partie, puis recentrage sur la capitale
  var zoomAuto = false, centrer = false;
  function telephone() { return window.matchMedia && window.matchMedia('(max-width: 620px)').matches; }
  var SAVE = 'fof-save-v1';
  var $ = function (id) { return document.getElementById(id); };
  var esc = FOF.esc;
  // v1.9 : pendant le tour d'un adversaire, l'interface se redessinait entièrement à chaque action
  // (jusqu'à plusieurs fois par seconde). Réécrire un bloc identique provoque un reflow et un
  // clignotement. On n'écrit plus que si le contenu a réellement changé.
  function setHTML(el, html) {
    if (!el) return;
    if (el.dataset.sig === html) return;
    el.dataset.sig = html; el.innerHTML = html;
  }
  function color(pid) { var p = st.players[pid]; return FOF.PLAYER_COLORS.filter(function (c) { return c.id === p.color; })[0].hex; }
  // v1.9.9 - l'icône de diplomatie est désormais le dessin du créateur (deux mains qui se serrent).
  // La classe .icn l'éclaircit par filtre, comme terr.png et bld-T.png à côté d'elle.
  function dipIcon(h) { return FOF.ic('dip', h || 18, 'icn'); }
  function blas(pid, t) { return FOF.Table ? FOF.Table.blason({ color: color }, pid, t) : ''; }
  function bIcon(t, h) { return FOF.ic('bld-' + t, h || 26, '', FOF.BUILDINGS[t].name); }
  // v1.9.6 - variante dorée, pour les boutons à fond sombre (construction, remplacement).
  function bIconOr(t, h) { return FOF.ic('bld-' + t, h || 26, '', FOF.BUILDINGS[t].name); }

  function save() { if (net) return; try { localStorage.setItem(SAVE, attente ? attente.avant : JSON.stringify(st)); } catch (e) {} }
  /* v1.0 - telephone : la partie est aussi gardee a l'instant ou l'appli passe en arriere-plan, et on demande au navigateur de ne pas l'effacer pour faire de la place */
  document.addEventListener('visibilitychange', function () { var g = document.getElementById('game'); if (document.hidden && st && !st.winner && g && !g.hidden) save(); });
  function garderParties() { try { if (matchMedia('(pointer:coarse)').matches && navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(function () {}); } catch (e) {} }
  FOF.loadSaved = function () {
    try {
      var raw = localStorage.getItem(SAVE), o = raw ? JSON.parse(raw) : null;
      if (o && FOF.expired && FOF.expired(o)) { FOF.statsAbandon(o); FOF.clearSaved(); return null; }  // abandon automatique après 48 h
      // v1.8 : les parties locales d'avant la remise à zéro sont retirées elles aussi
      if (o && FOF.PURGE_BEFORE && o.t0 < FOF.PURGE_BEFORE) { FOF.statsAbandon(o); FOF.clearSaved(); return null; }
      if (o) o.regles = 2;   // partie locale d'avant la réservation : tout se joue sur cet écran, elle en profite
      return o;
    } catch (e) { return null; }
  };
  FOF.clearSaved = function () { try { localStorage.removeItem(SAVE); } catch (e) {} };

  // net : salon en ligne (null = jeu local sur un seul écran)
  FOF.startUI = function (state, room) { garderParties();
    st = state; sel = null; mode = null; pop = null; err = ''; modal = null; lastTurnShown = 0; zoom = 1; marketOpen = grandParDefaut(); humainVu = null; fitBox = null; zoomAuto = false; centrer = false; undoStack.length = 0; attente = null; paused = false; document.body.classList.remove("paused");
    if (net) net.stop();
    net = room || null; combatSig = sig(st.lastCombat); exclu = false; combatVu = st.nCombats || 0; aVoir = [];
    if (!net) FOF.statsInit(st, 'local');
    $('setup').hidden = true; $('game').hidden = false; if (FOF.charger3D) FOF.charger3D();
    document.body.classList.toggle('online', !!net);
    FOF.Board.prepare(st, $('baseCv'), function () { render(); });
    if (net) {
      net.on(function (row) {
        if (!row.state || !st) return;
        if (row.status === 'closed') { FOF.clearOnline(); return versAccueil('La partie est terminée : il ne restait que des ordinateurs.'); }
        var mine = myTurn();
        // une écriture venue d'ailleurs (autre joueur, Espion) rend la pile d'annulation caduque
        try { if (JSON.stringify(row.state) !== (attente ? attente.avant : JSON.stringify(st))) undoStack.length = 0; } catch (eU) { undoStack.length = 0; }
        st = row.state; if (attente) reprendre();
        var moi = st.players[net.seatIndex()];
        if (moi && moi.bot && !exclu) { exclu = true; FOF.ecranExclu(FOF.tchatMessages(), net, true); }
        if (!myTurn()) { mode = null; if (modal && modal.kind === 'attack') modal = null; }
        var s2 = sig(st.lastCombat);
        if (s2 !== combatSig) { combatSig = s2; if (!st.combats && st.lastCombat && !modal) modal = { kind: 'combat', c: st.lastCombat }; }
        // v1.9.36 : un combat où je suis engagé n'est jamais perdu ; si une fenêtre est ouverte, il passe juste après
        (st.combats || []).forEach(function (x) { if (x.id > combatVu && (concerne(x) || !modal && !aVoir.length)) aVoir.push(x); }); combatVu = Math.max(combatVu, st.nCombats || 0);
        render();
      });
      net.start(1500);
    }
    render(); save();
  };
  var exclu = false;   // v1.9.26 : ce joueur a été exclu par l'hôte (message montré une fois)
  var defSel = null;   // v1.9.19 : pièces sélectionnées dans la fenêtre de trésor à découvert
  function sig(c) { return c ? JSON.stringify([c.loc, c.att, c.def, c.rolls, c.n]) : ''; }
  var combatVu = 0, aVoir = [], roulT = null, dernierBati = -1e9;
  function concerne(c) { return [c.att, c.def].some(function (i) { var q = st.players[i]; return q && (net ? net.seatIndex() === i : !q.bot); }); }
  function combatActuel() { return modal && modal.kind === 'combat' ? modal.c || st.lastCombat : null; }
  function actor() { var pd = st.pending[0]; return pd ? pd.pid : st.cur; }
  function isBotActor() { var w = st && st.players[actor()]; return !!(w && w.bot); }
  function myTurn() { if (isBotActor()) return false; return !net || net.seatIndex() === actor(); }
  FOF.myTurn = function () { return !!st && myTurn(); };
  /* v1.9.9 - « ma fiche de dirigeant » doit être la mienne. Jusqu'ici le portrait du bandeau du bas
     ouvrait la fiche du joueur ACTIF : en ligne, quand ce n'était pas mon tour, on tombait sur le
     pouvoir du voisin. moiPid() rend mon siège quand on joue en ligne, et le joueur courant en
     partie locale (où le joueur actif est bien celui qui tient la souris). */
  function moiPid() {
    if (net) { var i = net.seatIndex(); if (i >= 0 && st.players[i]) return i; }
    return FOF.cur(st).id;
  }
  FOF.currentNet = function () { return net; };
  FOF.currentState = function () { return st; };
  FOF.currentNet = function () { return net; };
  FOF.rerender = function () { if (st) render(); };

  /* Réserver peut s'annuler (demande du 01/01/2027). La règle ne change pas : tant que rien d'autre n'est joué, la réservation
     n'existe que sur cet écran et sa place au marché reste vide. L'action suivante, ou la fin du tour, la joue pour de bon :
     la carte suivante ne se montre et les autres joueurs ne l'apprennent qu'à ce moment-là. Annuler n'apprend donc rien. */
  var attente = null;
  function reserver(slot) {
    var non = FOF.canReserve(st, slot), avant = JSON.stringify(st), key = st.zone[slot];
    if (non) { err = non; if (FOF.sfx) FOF.sfx('error'); return; }
    var vu = JSON.parse(avant), deck = vu.deck.slice(), discard = vu.discard.slice();
    FOF.act(vu, { type: 'reserveZone', slot: slot }); vu.zone[slot] = null; vu.deck = deck; vu.discard = discard;
    attente = { avant: avant, slot: slot, key: key, tour: st.turnNo }; st = vu; err = '';
  }
  function confirmer() {   // vrai si une réservation attendait : elle vient d'être jouée par le moteur
    if (!attente) return false; var a = attente; attente = null; st = JSON.parse(a.avant); undoStack.length = 0;
    FOF.act(st, { type: 'reserveZone', slot: a.slot }); return true;
  }
  function reprendre() {   // en ligne, l'état vient de changer ailleurs (une Espionne) : on repose la réservation par-dessus
    var a = attente; attente = null;
    if (st.turnNo === a.tour && myTurn() && st.zone[a.slot] === a.key && !FOF.canReserve(st, a.slot)) reserver(a.slot); else err = 'Le marché a changé : votre réservation n’a pas été faite.';
  }
  function canUndo() { if (attente) return !!st && !st.winner && myTurn() && !(mode && mode.kind === 'deploy'); return !!(undoStack.length && st && !st.winner && myTurn() && !(mode && mode.kind === 'deploy')); }
  function undoMove() {
    if (!canUndo()) return;
    var local = attente, snap = local ? local.avant : undoStack.pop(); attente = null;
    try { st = JSON.parse(snap); } catch (e) { undoStack.length = 0; return; }
    mode = null; pop = null; err = ''; sel = null; radial = null; modal = null;
    if (FOF.FX) FOF.FX.reset();
    if (net && !local) net.pushState(st).then(function (ok) { if (!ok) { err = 'Synchronisation : l’état a été rechargé.'; render(); } }, function (e) { err = 'Connexion perdue : ' + e.message; render(); });
    if (FOF.sfx) FOF.sfx('page');
    FOF.statsTick(st);
    render(); save();
  }
  // une défausse est toujours confirmée (demande du 01/01/2027)
  function demander(cle, action, avant) { if (!FOF.Debut || !cle || !myTurn()) { modal = null; return dispatch(action); } modal = { kind: 'discardc', key: cle, action: action, avant: avant || null, tour: st.turnNo }; render(); }
  function envoyer() { if (net) net.pushState(st).then(function (ok) { if (!ok) { err = 'Synchronisation : l’état a été rechargé.'; render(); } }, function (e) { err = 'Connexion perdue : ' + e.message; render(); }); }
  function dispatch(a, keepPop, force, avant) {   // avant : déplacements joués dans le même geste que l'action (attaque à plusieurs) ; tout passe, ou rien
    if (!force && !myTurn()) { err = isBotActor() ? 'L’ordinateur est en train de jouer…' : 'Ce n’est pas à vous de jouer.'; return render(); }
    var confirme = confirmer();
    if (a.type === 'reserveZone' && !force) { if (confirme) envoyer(); reserver(a.slot); if (!err) { pop = null; if (FOF.FX && FOF.sfx) FOF.sfx('page'); } render(); return save(); }
    var pushed = false, curAvant = st.cur;
    if (!force && !NON_ANNULABLE[a.type]) {
      try { undoStack.push(JSON.stringify(st)); pushed = true; } catch (e) {}
      while (undoStack.length > 40) undoStack.shift();
    } else undoStack.length = 0;
    var garde = avant && avant.length ? JSON.stringify(st) : '';
    try { (avant || []).forEach(function (x) { FOF.act(st, x); }); FOF.act(st, a); err = ''; }
    catch (e) { if (garde) st = JSON.parse(garde); err = e.message; if (pushed) undoStack.pop(); if (FOF.sfx && !force) FOF.sfx('error'); }
    if (err && confirme) envoyer();
    if (st.cur !== curAvant || st.winner) undoStack.length = 0;   // tour fini : on ne revient plus en arrière
    if (!err) {
      FOF.statsTick(st);
      if (a.type === 'attack') combatSig = sig(st.lastCombat);
      if (net) net.pushState(st).then(function (ok) { if (!ok) { err = 'Synchronisation : l’état a été rechargé.'; render(); } }, function (e) { err = 'Connexion perdue : ' + e.message; render(); });
    }
    if (a.type === 'attack' && !err) { modal = { kind: 'combat', c: st.lastCombat }; combatVu = st.nCombats || 0; }
    if (a.type === 'nextPhase' || a.type === 'resolve') { mode = null; pop = null; }
    if (!keepPop && !err) pop = null;
    if (a.type === 'nextPhase' && st.phase === 'recruit') marketOpen = grandParDefaut();
    render(); save();
  }

  /* v1.9.17 - l'Espion joue hors de son tour. En ligne, son écriture pouvait croiser celle du joueur
     actif : l'état était rechargé et l'Espion perdu, alors que la carte avait déjà été montrée. On
     passe donc par net.mutate, qui relit le dernier état du salon, y rejoue l'action et réessaie en
     cas de conflit. La carte n'est montrée qu'une fois l'écriture acceptée. */
  /* Quand le dernier humain abandonne, il ne resterait que des ordinateurs : la partie s'arrête là, sans vainqueur (créateur, 31/12/2026). */
  function quiAbandonne() {   // en local, jamais l'ordinateur dont c'est le tour
    if (net) return net.seatIndex();
    var c = FOF.cur(st); if (!c.bot && c.alive) return c.id;
    var h = st.players.filter(function (p) { return !p.bot && p.alive; })[0]; return h ? h.id : -1;
  }
  function dernierHumain(pid) { return !st.players.some(function (p) { return p.alive && !p.bot && p.id !== pid; }); }
  function versAccueil(msg) {
    if (net) { net.stop(); net = null; }
    document.body.classList.remove('online'); if (paused) setPause(false);
    st = null; attente = null; mode = null; pop = null; modal = null; undoStack.length = 0; $('modal').hidden = true; $('game').hidden = true; FOF.showSetup();
    if (msg && $('netErr')) $('netErr').textContent = msg;
  }
  function arreterPartie() {
    var r = net; FOF.statsAbandon(st);
    if (r) { FOF.clearOnline(); r.mutate(function (row) { return row.status === 'playing' ? { status: 'closed' } : null; }).catch(function () {}); } else FOF.clearSaved();
    versAccueil();
  }
  function espionEnLigne(a, ok) {
    var res = attente ? attente.slot : -1; confirmer();
    net.mutate(function (row) {
      if (!row.state) return null;
      if (res >= 0) FOF.act(row.state, { type: 'reserveZone', slot: res });
      FOF.act(row.state, a);
      return { state: row.state, status: row.state.winner ? 'ended' : 'playing' };
    }).then(function (fait) { if (fait) { err = ''; if (ok) ok(); } }, function (e) { err = e.message; if (FOF.sfx) FOF.sfx('error'); render(); });
    render();
  }

  /* ================= REFONTE : plateau 3D =================
     Le plateau 3D remplit #board. Ses positions d'écran sont en pixels depuis le coin de #boardWrap. */
  function p3() { return FOF.p3d && FOF.Plateau && FOF.Plateau.pret ? FOF.Plateau : null; }
  // REFONTE - le marché en grand s'ouvre seul sur téléphone ; ailleurs la rangée de cartes suffit et le plateau reste visible
  function grandParDefaut() { return !FOF.Table || telephone(); }
  // à qui appartient le bas de l'écran : mon siège en ligne, sinon la dernière personne humaine à avoir joué
  function moiTable() {
    if (net) return st.players[moiPid()];
    var c = FOF.cur(st); if (!c.bot) { humainVu = c.id; return c; }
    if (humainVu !== null && st.players[humainVu]) return st.players[humainVu];
    return st.players.filter(function (q) { return !q.bot; })[0] || c;
  }
  function plusieursHumains() { return !net && st.players.filter(function (q) { return !q.bot && q.alive; }).length > 1; }
  function tableCtx() {
    var aMoi = myTurn(), m = moiTable();
    return { st: st, moi: m, aMoi: aMoi && !st.winner, acteur: actor(), net: net, mode: mode, grand: marketOpen && st.phase === 'recruit' && aMoi && !st.pending.length, tel: telephone(), color: color, err: pop ? '' : err, annulable: canUndo() && !attente, attente: attente ? { slot: attente.slot, nom: FOF.unitDef(attente.key).name } : null, espion: espionBtn, effets: BLD_EFF, faire: PHASE_ING, minijeu: !!FOF.Minijeu && !FOF.Minijeu.ouvert, mjRepris: !!FOF.Minijeu && FOF.Minijeu.commence };
  }
  function renderBoard3D() {
    renderMarket();
    var P = p3(), rs = FOF.Board.trame(), wrap = $('boardWrap'), mkt = $('market');
    if (!P || !rs) return;   // le module 3D ou la trame arrive : un nouveau rendu suivra
    P.monter(wrap); P.prepare(st, rs);
    if (FOF.Table) { var serre = telephone() || tableCtx().grand; P.marge(serre ? 0 : 166, serre ? 0 : 158); } else P.marge(mkt && !mkt.hidden ? mkt.offsetHeight : 0);
    var blink = null, batir = [];
    if (mode && mode.kind === 'move') blink = mode.reach;
    else if (mode && mode.kind === 'deploy') { blink = {}; mode.spots.forEach(function (tid) { blink['t' + tid] = 1; }); }
    if (st.phase === 'build' && myTurn() && !st.pending.length && !st.winner) batir = st.map.terr.filter(function (t) { return ['C', 'F', 'P', 'Ci', 'T'].some(function (ty) { return !FOF.canBuild(st, t.id, ty); }); }).map(function (t) { return t.id; });
    P.maj(st, { reach: blink, picks: myTurn() ? pickTargets() : null, sel: sel, piece: mode && mode.kind === 'move' ? mode.piece : undefined, batir: batir, moi: moiTable().id, agit: myTurn(), gris: !!(mode && mode.kind === 'deploy') }, color);
    P.surCamera = suivreCamera;
    if (!zoomAuto && telephone() && !FOF.Table) { zoomAuto = true; P.camera('capitale'); }
    renderPopover(1); renderRadial(1, { x: 0, y: 0 });
    montrerBandeau(); cadrerPose(P);
  }
  // déploiement : la caméra cadre les cases possibles, puis rend la vue d'avant (le téléphone a son propre cadrage)
  var pose = null, poseT = 0;
  function cadrerPose(P) {
    if (telephone() || !P.montrer) return; var m = mode && mode.kind === 'deploy' ? mode : null;
    if (m && m !== pose) { pose = m; clearTimeout(poseT); P.montrer(m.spots.map(function (t) { return 't' + t; }), 30, true); } else if (!m && pose) { pose = null; clearTimeout(poseT); poseT = setTimeout(function () { if (!pose) P.rendreVue(); }, 900); }
  }
  // une seule case possible : l'unité y va seule, et la caméra montre où
  function montrerPose(tid) { var P = p3(); if (!P || telephone() || !P.montrer) return; clearTimeout(poseT); P.montrer(['t' + tid], 30, true); P.anneau('t' + tid, '#ffffff'); poseT = setTimeout(function () { if (!pose) P.rendreVue(); }, 1900); }
  function suivreCamera() {
    if (pop) { var a = p3().ecran(pop.loc); if (a) { pop.x = a.x; pop.y = a.y; renderPopover(1); } }
    if (radial) { var r = p3().ecran(radial.loc); if (r) { radial.x = r.x; radial.y = r.y; renderRadial(1, { x: 0, y: 0 }); } }
  }
  function montrerBandeau() {
    var ban = banner();
    $('banner').hidden = !ban; if (ban) $('banner').innerHTML = '<span>' + ban + '</span>' + (mode ? '<button class="btn small" data-cancel="1">Annuler</button>' : '');
  }
  FOF.surPlateauPret = function () { if (st) render(); };
  // repli : on redessine le plateau à plat sans toucher à la partie en cours
  FOF.replateau = function () { var c = $('cv3d'); if (c) c.remove(); $('baseCv').dataset.key = ''; if (st) FOF.Board.prepare(st, $('baseCv'), function () { render(); }); };

  /* ================= rendu ================= */
  function render() {
    if (!st) return; FOF.Deblocage.voir(st, net ? net.seatIndex() : null);
    if (aVoir.length && (!modal || modal.kind === 'turn')) { if (modal) lastTurnShown = 0; modal = { kind: 'combat', c: aVoir.shift() }; if (sig(modal.c) !== sig(st.lastCombat) && FOF.sfx && !FOF.DesJeu.pret()) FOF.sfx('dice3d'); }
    var viewModal = modal && (modal.kind === 'gloss' || modal.kind === 'deck' || modal.kind === 'help' || modal.kind === 'endstats' || modal.kind === 'hero' || modal.kind === 'edouardc' || modal.kind === 'yusufc' || modal.kind === 'settings' || modal.kind === 'capitalc' || modal.kind === 'replacec' || modal.kind === 'killc' || modal.kind === 'stack' || modal.kind === 'spy');
    // v1.9.24 - entre la fin du tour d'un joueur proche de la victoire et le début du tour suivant :
    // une annonce avec son portrait (créateur, 08/10/2026). Elle se ferme d'un clic ou seule après 4,5 s.
    if (!modal && !viewModal && !st.winner && FOF.Tirage.aVoir(st)) { modal = { kind: 'tirage', k: 0 }; FOF.Tirage.ouvert(st, modal, function (m) { if (modal === m) { modal = null; render(); } }); }
    // un mini-jeu ou TicTocum est ouvert : son tour attend qu'on touche « Jouer mon tour »
    if (st.turnNo !== lastTurnShown && !st.winner && !viewModal && !modal && !(myTurn() && (FOF.Minijeu && FOF.Minijeu.ouvert || FOF.TicTocum && FOF.TicTocum.retient && FOF.TicTocum.retient()))) {
      // v1.9.25 : le moteur décide de l'annonce (une fois par type de victoire atteint, voir annoncerProche)
      var pa = st.procheAnnonce && st.procheAnnonce.turnNo === st.turnNo ? st.procheAnnonce : null, pp = pa ? st.players[pa.pid] : null, pres = pa ? pa.types : [];
      if (pres.length && annonceTour !== st.turnNo) {
        annonceTour = st.turnNo; modal = { kind: 'proche', pid: pp.id, types: pres };
        if (procheT) clearTimeout(procheT);
        procheT = setTimeout(function () { procheT = null; if (modal && modal.kind === 'proche') { modal = null; render(); } }, 4500);
      } else { lastTurnShown = st.turnNo; if ((!net || net.seatIndex() === st.cur) && !st.players[st.cur].bot && (!FOF.Table || FOF.Debut || plusieursHumains())) modal = { kind: 'turn' }; }
    }
    if (modal && (modal.kind === 'turn' || modal.kind === 'discardc' && !modal.spy) && (!myTurn() || modal.tour !== undefined && modal.tour !== st.turnNo)) modal = null;   // tour repris par un autre : on ne bloque rien
    if (st.winner && !viewModal && !combatActuel()) modal = { kind: 'victory' };   // le combat décisif montre ses dés d'abord
    var pbtn = $('pauseBtn'); if (pbtn) pbtn.hidden = !!net || !!st.winner;
    var plbl = $('pauseLbl'); if (plbl) plbl.hidden = !paused || !!net || !!st.winner;
    var before = FOF.FX ? FOF.FX.before() : null;
    renderHeader(); majMinijeu(); renderOpponents();
    try { renderBoard(); } catch (eB) { if (window.console) console.error('plateau', eB); }   // un souci de dessin ne doit jamais cacher une fenêtre (les dés, une décision)
    renderMat(); renderRight(); renderModal(); renderEspionFlottant();
    var waiting = !st.winner && !myTurn();
    document.body.classList.toggle('waiting', waiting); $('game').classList.toggle('deploie', !!(mode && mode.kind === 'deploy')); $('game').classList.toggle('joue', !waiting && !st.winner && !paused);
    if (FOF.Debut) FOF.Debut.onglet(!waiting && !st.winner && !paused);
    document.body.style.setProperty('--wc', color(actor()));
    if (waiting) startWaitClock();
    tickWait();
    if (FOF.Pouvoirs && FOF.Table) FOF.Pouvoirs.maj(tableCtx());
    if (FOF.Capitales) FOF.Capitales.maj(st, color);
    FOF.ditSurCarte = FOF.Conteur ? FOF.Conteur.voir(st, { moi: moiTable().id, aMoi: myTurn(), color: color }) : [];
    if (FOF.FX) FOF.FX.after(st, before, { color: color, myTurn: myTurn(), online: !!net, seat: net ? net.seatIndex() : null });
    // musique épique pendant les combats
    if (FOF.musicMode) {
      var battle = isBattle();
      // v1.9.15 : la musique de combat ne joue que tant que la fenêtre de combat est ouverte
      var vq = st.winner && st.players[st.winner.pid];   // victoire : pour celui qui gagne ; les autres n'entendent que la mer et le vent
      FOF.musicMode(st.winner && !combatActuel() ? (vq && !vq.bot && (!net || net.seatIndex() === vq.id) ? 'victoire' : 'defaite') : battle ? 'battle' : 'calm');
    }
    updateSpeedBtn();
    scheduleBot();
  }

  // musique de bataille : seulement quand un humain est concerné (pas pour les combats entre bots)
  function isBattle() {
    if (!modal || (modal.kind !== 'attack' && modal.kind !== 'combat')) return false;
    if (modal.kind === 'attack') return true;
    var c = combatActuel(); if (!c) return false;
    var hum = function (pid) { var q = st.players[pid]; return q && !q.bot && (!net || net.seatIndex() === pid); };
    return hum(c.att) || hum(c.def);
  }
  /* ---------- adversaires ordinateur : ils jouent une action à la fois, à un rythme lisible ---------- */
  var botT = null;
  var SPEEDS = ['normal', 'rapide', 'turbo'], SPEED_MS = { normal: 1800, rapide: 950, turbo: 450 }, SPEED_LBL = { normal: 'Bots : normal', rapide: 'Bots : rapide', turbo: 'Bots : très rapide' };
  var botSpeed = 'rapide';
  try { var svS = localStorage.getItem('fof-botspeed'); if (SPEEDS.indexOf(svS) >= 0) botSpeed = svS; } catch (e) {}
  function updateSpeedBtn() {
    var b = $('speedBtn'); if (!b) return;
    b.hidden = !(st && st.players.some(function (q) { return q.bot; }));
    b.innerHTML = FOF.ic('helm', 15) + ' <span class="lbl">' + SPEED_LBL[botSpeed] + '</span>';
    b.title = 'Vitesse des actions des bots (cliquez pour changer)';
  }
  // v1.9.15 - pause d'une partie locale : plus aucun bot ne joue, la table est voilée
  var paused = false;
  function botActive() {
    if (!st || st.winner || paused || !isBotActor()) return false;
    if (net && !net.isHost()) return false;          // en ligne, c'est l'hôte qui fait jouer les bots
    return true;
  }
  function setPause(on) {
    paused = !!on;
    // v1.9.24 - plus de fenêtre de pause : le plateau reste visible et utilisable, seuls les bots
    // s'arrêtent ; « Jeu en pause » s'affiche sous le bouton (créateur, 08/10/2026)
    if (paused) { if (botT) { clearTimeout(botT); botT = null; } }
    if (modal && modal.kind === 'pause') modal = null;
    document.body.classList.toggle('paused', paused);
    var pb = $('pauseBtn'); if (pb) { pb.setAttribute('aria-pressed', paused); pb.title = paused ? 'Reprendre la partie' : 'Mettre la partie en pause'; pb.setAttribute('aria-label', pb.title); pb.innerHTML = FOF.ic(paused ? 'play' : 'pause', 16); }
    var pl = $('pauseLbl'); if (pl) pl.hidden = !paused;
    if (FOF.musicDuck) FOF.musicDuck(paused);
    render();
  }
  function scheduleBot() {
    if (botT || !botActive()) return;
    var delay = SPEED_MS[botSpeed] * (FOF.animOn === false ? 0.6 : 1);
    if (modal && modal.kind === 'combat') delay = Math.max(1600, delay * 2.6, modal.fini ? (concerne(combatActuel()) ? 3200 : 900) - (Date.now() - modal.fini) : 0);
    botT = setTimeout(function () {
      botT = null; if (!botActive()) return;
      // v1.9.24 : le bot attend que tous les jets (égalités, Prêtresses) soient montrés
      if (modal && modal.kind === 'combat' && !FOF.combatRevele()) return;
      if (modal && modal.kind === 'combat' && modal.fini && concerne(combatActuel()) && Date.now() - modal.fini < 3000) return scheduleBot();
      if (modal && (modal.kind === 'proche' || modal.kind === 'tirage')) return;
      if (modal && modal.kind === 'combat') { modal = null; if (FOF.FX_flushGold) FOF.FX_flushGold(); }
      var a = FOF.botAct(st); if (!a) return;
      dispatch(a, false, true);
      if (err) { FOF.botFailed(st, a); err = ''; render(); }
    }, delay);
  }

  var PHASES = [['collect', 'Collecte'], ['recruit', 'Recrutement'], ['military', 'Militaire'], ['build', 'Construction']];
  var PHASE_ING = { collect: 'compte ses revenus', recruit: 'parcourt le marché', military: 'manœuvre ses troupes', build: 'construit des bâtiments' };
  var PHASE_SHORT = { collect: 'compte', recruit: 'recrute', military: 'manœuvre', build: 'bâtit' };

  /* horloge d'attente : rafra\u00eechit les « depuis X » sans re-rendre toute l'interface */
  function sinceTxt(t) {
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 5) return '';
    if (s < 60) return 'depuis ' + s + ' s';
    var m = Math.floor(s / 60);
    return 'depuis ' + m + ' min' + (m > 1 ? '' : '') + (s % 60 >= 30 ? ' 30' : '');
  }
  var waitTimer = null;
  function tickWait() {
    var l = document.querySelectorAll('.wsec');
    for (var i = 0; i < l.length; i++) l[i].textContent = sinceTxt(+l[i].dataset.since);
  }
  function startWaitClock() { if (!waitTimer) waitTimer = setInterval(tickWait, 1000); }
  function renderHeader() {
    if (FOF.Table) return FOF.Table.entete(tableCtx());
    var pi = PHASES.map(function (x) { return x[0]; }).indexOf(st.phase);
    setHTML($('phases'), PHASES.map(function (x, i) { if (x[0] === 'collect') return ''; return '<span class="phase ' + (i === pi ? 'on' : i < pi ? 'done' : '') + '"><span class="n">' + i + '</span><span class="t">' + x[1] + '</span></span>'; }).join(''));
    setHTML($('roundChip'), 'Tour ' + st.round + (net ? ' · <span class="room-code" title="Code du salon">' + net.code + '</span> · vous : <b style="color:' + color(net.seatIndex()) + '">' + esc(st.players[net.seatIndex()].name) + '</b>' : ''));
  }

  /* v1.9.11 - l'Espion se joue à tout moment, même au tour d'un autre : son bouton est dans le
     panneau des joueurs. En ligne, seul son propriétaire le voit ; en local, tout joueur humain. */
  function peutAgirPour(pid) { var q = st.players[pid]; return !!q && q.alive && !q.bot && !st.winner && (!net || net.seatIndex() === pid); }
  function espionBtn(p, voile) {
    if (!peutAgirPour(p.id) || FOF.Pouvoirs && !voile && p.id === moiTable().id) return '';   // le mien est un vrai bouton au-dessus de ma bande (pouvoirs.js)
    var vu = st.spies && st.spies[p.id];
    if (vu) return '<button class="btn small gold spy-btn" data-spyview="' + p.id + '">' + FOF.ic('cards', 13) + ' Carte espionnée</button>';
    if (!FOF.army(st, p.id).some(function (u) { return u.key === 'espion'; })) return '';
    var nonE = FOF.refus(st, { type: 'spy', pid: p.id });
    return '<button class="btn small gold spy-btn" data-spy="' + p.id + '" ' + (nonE ? 'disabled title="' + esc(nonE) + '"' : 'title="Usage unique : 1 or, vous regardez la carte du dessus du deck"') + '>' + FOF.ic('cards', 13) + ' Envoyer l’Espionne · 1 or</button>';
  }
  /* v1.9.17 - « à tout moment » : quand une fenêtre est ouverte (début de tour, bataille, décision en
     attente...), son voile recouvrait le panneau des joueurs et le bouton de l'Espion ne répondait
     plus (vérifié en test : clic bloqué dans les cinq situations). Le bouton est alors reproduit
     au-dessus du voile, en bas à gauche de l'écran. */
  function deNom(n) { return (/^[AEIOUYHÀÂÉÈÊËÎÔ]/i.test(n) ? 'd’' : 'de ') + esc(n); }
  function renderEspionFlottant() {
    var el = $('spyFab');
    if (!el) { el = document.createElement('div'); el.id = 'spyFab'; el.className = 'spy-fab'; document.body.appendChild(el); }
    var voile = !$('modal').hidden && !(modal && modal.kind === 'spy');
    var plusieurs = !net && st.players.filter(function (q) { return !q.bot; }).length > 1;
    var h = voile ? st.players.map(function (q) {
      if (FOF.Pouvoirs && q.id === st.cur && document.querySelector('#modal .modal.debut')) return '';   // déjà dans la fenêtre de début de tour
      var b = espionBtn(q, true); if (!b) return '';
      return plusieurs ? b.replace('</button>', ' <small>(' + esc(q.name) + ')</small></button>') : b;
    }).join('') : '';
    el.innerHTML = h; el.hidden = !h;
  }
  // v1.9.15 - revenu net par tour (revenus moins entretien), discret, sur chaque bannière
  function revenuNet(p) {
    if (!p.alive) return '';
    var inc = FOF.income(st, p), n = FOF.netDe(inc);
    return '<small class="rev">' + (n >= 0 ? '+' : '') + n + '/t</small>';
  }
  // FOF.procheVictoire est dans engine.js depuis la v1.9.25
  function statsJoueur(p) {
    var terr = FOF.terrOf(st, p.id).length, tem = FOF.countBld(st, p.id, 'T');
    return '<span title="Or (revenu net par tour entre parenthèses)"><span class="coin" style="width:11px;height:11px;vertical-align:-1px"></span> <b>' + p.gold + '</b>' + revenuNet(p) + '</span>' +
      '<span title="Diplomatie (victoire à ' + st.victory.dip + ')">' + dipIcon(13) + ' <b>' + (p.tyran ? '-' : p.dip + '/' + st.victory.dip) + '</b></span>' +
      '<span title="Territoires">' + FOF.ic('terr', 18, 'icn') + ' <b>' + terr + '/' + st.victory.mil + '</b></span>' +
      '<span title="Temples">' + FOF.ic('bld-T', 18, 'icn') + ' <b>' + tem + '/' + st.victory.rel + '</b></span>';
  }
  function renderOpponents() {
    if (FOF.Table) return FOF.Table.joueurs(tableCtx());
    // v1.9.28 - sur grand écran, la flèche réduit la colonne des dirigeants à leurs portraits
    var plie = $('game').classList.contains('mini-left');
    setHTML($('players'), '<div class="section-title"><span>Dirigeants</span><button type="button" class="plier" data-foldleft="1" aria-expanded="' + !plie + '" title="' + (plie ? 'Afficher les dirigeants' : 'Réduire les dirigeants') + '" aria-label="' + (plie ? 'Afficher les dirigeants' : 'Réduire les dirigeants') + '">' + (plie ? '›' : '‹') + '</button></div>' + st.players.map(function (p) {
      var pills = (p.tyran ? '<span class="pill tyran">Tyran</span>' : '') + (p.pact !== null ? '<span class="pill pact">Pacte</span>' : '') + (!p.alive ? '<span class="pill">Éliminé</span>' : '');
      var busy = p.id === actor() && p.alive && !st.winner && !myTurn();
      return '<div class="opp ' + (p.id === st.cur ? 'active ' : '') + (busy ? 'thinking ' : '') + (!p.alive ? 'dead' : '') + (FOF.procheVictoire(st, p).length ? ' proche' : '') + '" data-heroinfo="' + p.id + '" title="Voir la fiche de ' + esc(FOF.LEADERS[p.leader].name) + '" style="--pc:' + color(p.id) + '">' + FOF.heroImg(p.leader) +
        '<div><div class="nm"><span>' + esc(p.name) + (p.bot ? ' <small title="Ordinateur" class="botmark">' + FOF.ic('helm', 13) + '</small>' : '') + '</span>' + pills + '</div><div class="ld">' + esc(FOF.LEADERS[p.leader].name) + '</div>' +
        '<div class="st">' + statsJoueur(p) + '</div>' +
        espionBtn(p) +
        (busy ? '<div class="thinking-row">' + FOF.ic(p.bot ? 'helm' : 'crown', 13) + ' <span>' + (p.bot ? 'réfléchit' : PHASE_SHORT[st.phase]) + '</span><i class="d"></i><i class="d"></i><i class="d"></i></div>' : '') +
        '</div></div>';
    }).join(''));
  }

  /* ---------- carte ---------- */
  function renderBoard() {
    if (FOF.p3d) return renderBoard3D();
    var b = FOF.Board.bounds();
    var board = $('board'), wrap = $('boardWrap');
    if (!b) return;
    // v1.8 : le marché est dessiné d'abord, car sa hauteur décide de la place laissée à la carte.
    renderMarket();
    var mkt = $('market');
    // en mode réduit, la carte doit tenir entièrement au-dessus des vignettes : sinon son bas
    // reste caché derrière, ce qui est exactement ce qu'on cherchait à éviter en la réduisant.
    var mh = (mkt && !mkt.hidden && mkt.classList.contains('compact')) ? mkt.offsetHeight : 0;
    var dispoH = Math.max(80, board.clientHeight - 24 - (mh ? mh + 4 : 0));   // v1.9.15 : bandeau réduit sur une ligne, plus de marge de dégradé   // 14 px : le dégradé qui coiffe le marché
    // v1.9.1 - LE clignotement du mode en ligne : la barre du bas montre le joueur actif, et sa
    // hauteur change d'un joueur à l'autre (armée plus ou moins fournie, texte sur une ou deux
    // lignes). Le plateau se recalculait à chaque fois et sautait de 823×569 à 781×540 plusieurs
    // fois par seconde. On garde la taille tant que la place disponible n'a pas vraiment changé.
    var availW = Math.max(80, board.clientWidth - 24), availH = dispoH;
    var mapKey = Math.round(b.w) + 'x' + Math.round(b.h);
    if (!fitBox || fitBox.key !== mapKey || fitBox.mh !== mh ||
        Math.abs(availW - fitBox.w) > 4 || Math.abs(availH - fitBox.h) > 18) {
      fitBox = { key: mapKey, w: availW, h: availH, mh: mh };
    }
    var fit = Math.min(fitBox.w / b.w, fitBox.h / b.h);
    if (!(fit > 0)) fit = 1;
    // v1.9.28 - téléphone en portrait : la carte, deux fois plus large que haute, ne prenait qu'une
    // bande au milieu de l'écran. Au premier affichage, elle remplit la hauteur disponible et se
    // centre sur la capitale du joueur ; le pincement ou « - » la montrent en entier.
    if (!zoomAuto && telephone() && fitBox.w > 0) {
      zoomAuto = true;
      var zc = Math.min(2.6, (fitBox.h / b.h) / (fitBox.w / b.w));
      if (zc > 1.15) { zoom = zc; centrer = true; }
    }
    var sc = fit * zoom;
    wrap.style.width = Math.round(b.w * sc) + 'px'; wrap.style.height = Math.round(b.h * sc) + 'px';
    wrap.style.marginTop = Math.max(12, (fitBox.h - b.h * sc) / 2) + 'px';   // v1.9.28 : centrée aussi une fois zoomée, si elle reste moins haute que la place
    wrap.dataset.scale = sc;
    var picks = pickTargets();
    FOF.Board.overlay(st, $('ovCv'), { sel: sel, picks: picks }, color);
    FOF.Board.ambient(st, $('amCv'));
    var blink = null;
    if (mode && mode.kind === 'move') blink = mode.reach;
    else if (mode && mode.kind === 'deploy') { blink = {}; mode.spots.forEach(function (tid) { blink['t' + tid] = 1; }); }
    FOF.Board.reach(st, $('rcCv'), blink, !!(mode && mode.kind === 'deploy'));
    $('tokens').setAttribute('viewBox', b.x + ' ' + b.y + ' ' + b.w + ' ' + b.h);
    setHTML($('tokens'), tokensSVG());
    renderPopover(sc);
    renderRadial(sc, b);
    if (centrer) {
      centrer = false;
      var cap = st.players[moiPid()] && FOF.Board.anchor('t' + st.players[moiPid()].capital);
      if (cap) { var wr = wrap.getBoundingClientRect(), brr = board.getBoundingClientRect();
        board.scrollLeft = board.scrollLeft + wr.left - brr.left + (cap.x - b.x) * sc - board.clientWidth / 2;
        board.scrollTop = board.scrollTop + wr.top - brr.top + (cap.y - b.y) * sc - board.clientHeight / 2; }
    }
    var ban = banner();
    $('banner').hidden = !ban; if (ban) $('banner').innerHTML = '<span>' + ban + '</span>' + (mode ? '<button class="btn small" data-cancel="1">Annuler</button>' : '');
  }
  function tokensSVG() {
    var out = ['<defs>'], m = st.map, p = FOF.cur(st);
    st.players.forEach(function (q) { out.push('<clipPath id="cl' + q.id + '"><circle r="10.5"/></clipPath>'); });
    out.push('<clipPath id="clu"><circle r="8"/></clipPath><radialGradient id="ajG"><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset=".86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>');
    // drapeaux de capitale, aménagements, marteaux de construction
    var canBuildHere = st.phase === 'build' && myTurn() && !st.pending.length && !st.winner;
    $('tokens').classList.toggle('nohit', st.phase === 'build');
    var mallets = [];
    // pions par case (calculés d'abord : drapeau + aménagements + pions doivent tenir dans la case)
    var byLoc = {};
    st.players.forEach(function (q) { if (q.alive && q.lpos) (byLoc[q.lpos] = byLoc[q.lpos] || []).push({ leader: true, owner: q.id }); });
    st.units.forEach(function (u) { (byLoc[u.pos] = byLoc[u.pos] || []).push(u); });
    var spot = {}, moiA = moiTable().id;
    // v1.9.19 - carte historique : pions, pastilles et marteaux 20 % plus grands (créateur, 07/10/2026)
    var K = m.hist ? 1.2 : 1, bb0 = FOF.Board.bounds();
    // v1.9.24 - boîtes déjà posées : les groupes suivants les évitent (aucun chevauchement entre cases)
    var occupe = [];
    function anchorOf(loc, nb, isCap, hasMallet) {
      if (spot[loc]) return spot[loc];
      var list = byLoc[loc] || [], owners = {}; list.forEach(function (it) { owners[it.owner] = 1; });
      var n = Math.min(Object.keys(owners).length, 5);
      // boîte réelle : pastilles 15 px au-dessus de l'ancre (16 avec le bord), pions de 25 px (badges
      // compris : 31) centrés 13 px sous l'ancre, à 25 px d'écart, le tout à l'échelle K
      var topW = (isCap ? 16 : 0) + nb * 17 + (hasMallet ? 24 : 0), tokW = n ? (n - 1) * 25 + 31 : 0;
      var W = Math.max(topW, tokW, 16) * K + 2, up = ((nb || isCap || hasMallet) ? 18 : 4) * K, down = (n ? 29 : 2) * K;
      if (!nb && !n && !hasMallet) return (spot[loc] = FOF.Board.anchor(loc));
      var a = FOF.Board.place(loc, W, up, down, occupe) || FOF.Board.anchor(loc);
      // v1.9.19 - tout le groupe (pastilles au-dessus, pions en dessous) reste dans le cadre de la carte :
      // sur la carte historique, les cases touchent le bord et des pastilles sortaient du plateau.
      if (bb0 && a) a = { x: Math.max(bb0.x + W / 2 + 3, Math.min(bb0.x + bb0.w - W / 2 - 3, a.x)), y: Math.max(bb0.y + up + 3, Math.min(bb0.y + bb0.h - down - 14 * K, a.y)) };
      if (a) occupe.push({ x0: a.x - W / 2 - 1, x1: a.x + W / 2 + 1, y0: a.y - up - 1, y1: a.y + down + 1 });
      return (spot[loc] = a);
    }
    // v1.9.24 : les cases les plus petites se placent d'abord (elles ont le moins de choix)
    var ordreT = m.terr.slice().sort(function (x, y) { var bx = FOF.Board.taille ? FOF.Board.taille('t' + x.id) : 0, by = FOF.Board.taille ? FOF.Board.taille('t' + y.id) : 0; return bx - by; });
    ordreT.forEach(function (t) {
      if (!FOF.Board.anchor('t' + t.id)) return;
      var hasMallet = canBuildHere && ['C', 'F', 'P', 'Ci', 'T'].some(function (ty) { return !FOF.canBuild(st, t.id, ty); });
      var a = anchorOf('t' + t.id, t.blds.length, false, hasMallet);
      // v1.9 : le drapeau de capitale n'est plus dessiné dans la couche SVG (il passait devant
      // les fenêtres de construction). Il est peint sur le calque d'ambiance, sous l'interface.
      var nb = t.blds.length, groupW = nb * 17 - (nb ? 2 : 0), gx0 = a.x - groupW / 2;
      if (K !== 1) out.push('<g transform="translate(' + a.x + ' ' + a.y + ') scale(' + K + ') translate(' + (-a.x) + ' ' + (-a.y) + ')">');
      t.blds.forEach(function (bd, i) {
        var bx = gx0 + i * 17, by = a.y - 16;
        // v1.9.6 - pastilles d'aménagement : fond sombre et icône dorée. Le fond beige et l'icône
        // noire se fondaient dans les terrains clairs de la carte.
        out.push('<rect data-tloc="t' + t.id + '" x="' + bx + '" y="' + by + '" width="15" height="15" rx="3" fill="#201b14" stroke="' + color(bd.o) + '" stroke-width="2"/>' + FOF.ic('bld-' + bd.t, 11).replace('<svg ', '<svg x="' + (bx + 2) + '" y="' + (by + 2) + '" color="#ffe9d2" '));
        // v1.9.25 - temple fortifié par un Maître d'œuvre : petit bouclier translucide dans le coin, qui laisse l'icône lisible
        // et ne capte pas les clics (créateur, 24/10/2026)
        if (bd.fort) out.push('<path pointer-events="none" d="M' + (bx + 9) + ' ' + (by + 8.2) + 'h6.6v3.1q0 3.1-3.3 4.4q-3.3-1.3-3.3-4.4z" fill="#d9dde3" fill-opacity=".72" stroke="#201b14" stroke-width=".8"/>');
      });
      if (K !== 1) out.push('</g>');
      if (hasMallet) {
        mallets.push('<g class="mallet" data-tloc="t' + t.id + '" transform="translate(' + (a.x + ((nb ? gx0 + groupW + 11 : a.x) - a.x) * K) + ' ' + (a.y - 8.5 * K) + ') scale(' + K + ')"><g class="bob"><circle r="9.6" fill="#17102b"/><circle r="8.7" fill="#ffe9d2"/><g transform="rotate(31) translate(-6.9 -6.2)">' + FOF.ic('hammer', 40).replace('width="40" height="40"', 'width="13.6" height="13.6" color="#17102b"') + '</g><title>Construire ici</title></g></g>');
      }
    });
    st.players.forEach(function (q) { var ac = q.alive && q.capital !== null && FOF.Board.anchor('t' + q.capital); if (ac) out.push(FOF.etendardPlat(ac.x + 14 * K, ac.y - 4 * K, K * .5, color(q.id), q.id)); });
    // pions
    function puissanceDe(it, biome) {
      if (it.leader) return st.players[it.owner].mod;
      if (!FOF.isElite(it.key)) return 0;
      var d = FOF.unitDef(it.key);
      return biome ? d.pow[FOF.BIOMES.indexOf(biome)] : Math.max.apply(null, d.pow);
    }
    // v1.9.14 - une seule bulle par joueur et par case. Elle montre le dirigeant s'il est là,
    // sinon l'unité la plus puissante sur ce terrain. Pastille rouge : puissance totale du groupe.
    // Chiffre en bas à droite : nombre de pions. Le survol ouvre le détail (pileTip).
    var groups = FOF.groupesPions = {};
    Object.keys(byLoc).forEach(function (loc) {
      var tb = loc[0] === 't' ? m.terr[+loc.slice(1)].biome : null, par = {};
      byLoc[loc].forEach(function (it) { (par[it.owner] = par[it.owner] || []).push(it); });
      groups[loc] = Object.keys(par).map(function (o) {
        var list = par[o], pw = 0, rep = null, best = -1;
        list.forEach(function (it) {
          var v = puissanceDe(it, tb); pw += v;
          var score = it.leader ? 1e3 : v + (FOF.isElite(it.key) ? 0.5 : 0);
          if (score > best) { best = score; rep = it; }
        });
        return { owner: +o, list: list, rep: rep, pw: pw };
      }).sort(function (a, b) { return (b.owner === st.cur) - (a.owner === st.cur) || a.owner - b.owner; });
    });
    Object.keys(groups).forEach(function (loc) {
      if (!FOF.Board.anchor(loc)) return;
      var a = anchorOf(loc, 0, false, false);
      var gs = groups[loc], n = gs.length, gap = 25 * K;
      var bb = FOF.Board.bounds();
      if (bb) {
        var demi = ((n - 1) / 2) * gap + 16 * K;
        a = { x: Math.max(bb.x + demi, Math.min(bb.x + bb.w - demi, a.x)), y: Math.max(bb.y + 4, Math.min(bb.y + bb.h - 30 * K, a.y)) };
      }
      // le sien se dessine en dernier : s'il faut se chevaucher, il passe devant, en entier
      var devant = function (g) { return g.owner === moiA ? 1 : 0; }, rangs = gs.map(function (g, i) { return [g, i]; }).sort(function (u, v) { return devant(u[0]) - devant(v[0]); });
      rangs.forEach(function (gi) {
        var gr = gi[0], i = gi[1], mer = loc[0] === 's' && FOF.placeMer ? FOF.placeMer(st, loc, gr, 35 * K) : null;
        var x = mer ? mer.x : a.x + (i - (n - 1) / 2) * gap, y = mer ? mer.y : a.y + 13 * K;
        var it = gr.rep, col = color(gr.owner), mine = gr.owner === p.id, seul = gr.list.length === 1;
        function bouge(o) { return o.leader ? !(p.lConq || p.lFought || !(p.lMovesLeft > 0)) : !(o.fought || o.pacif || !(o.movesLeft > 0)); }
        var nMob = mine && st.phase === 'military' && !st.pending.length ? gr.list.filter(bouge).length : 0;
        var piece = seul ? (it.leader ? 'L' : it.uid) : 'G';
        var selected = mine && mode && mode.kind === 'move' && gr.list.some(function (o) { return mode.piece === (o.leader ? 'L' : o.uid); });
        var g = '<g class="tk' + (nMob ? ' can' : '') + (gr.owner === st.cur ? ' cur' : '') + (seul ? '' : ' grp') + '" data-tk="' + piece + '" data-fk="' + (it.leader ? 'L' : it.uid) + '" data-tloc="' + loc + '" data-own="' + gr.owner + '" data-x="' + x + '" data-y="' + y + '" transform="translate(' + x + ' ' + y + ')"><g class="tki"><g transform="scale(' + (1.1 * K) + ')">';
        var ringW = selected ? 3.4 : 2.4, ringC = selected ? '#fff' : col;
        if (it.leader) {
          var art = FOF.heroRond(st.players[it.owner].leader);
          g += '<circle r="11.5" fill="' + col + '"/>' + (art ? '<image href="' + art + '" x="-10.5" y="-10.5" width="21" height="22" preserveAspectRatio="xMidYMin slice" clip-path="url(#cl' + it.owner + ')"/>' : '<text y="4" text-anchor="middle" font-size="12" fill="#fff">♛</text>') +
            '<circle class="ring" r="11.5" fill="none" stroke="' + ringC + '" stroke-width="' + ringW + '"/>';
        } else {
          var ua = FOF.unitArt(it.key), cq = FOF.CADRE[it.key], el = FOF.isElite(it.key) || !seul;
          g += (el ? '<circle r="11.5" fill="' + col + '"/>' : '<rect x="-9.5" y="-9.5" width="19" height="19" rx="3.5" fill="' + col + '"/>') +
            (ua ? (cq ? '<g clip-path="url(#' + (el ? 'cl' + it.owner : 'clu') + ')"><svg x="-10.5" y="-10.5" width="21" height="21" viewBox="' + [cq[0] - cq[2] / 2, cq[1] - cq[2] / 2, cq[2], cq[2]].join(' ') + '"><image href="' + ua + '" width="800" height="488"/></svg></g>' : '<image href="' + ua + '" x="-10.5" y="-10.5" width="21" height="21" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + (el ? 'cl' + it.owner : 'clu') + ')"/>') : '<text y="3" text-anchor="middle" font-size="8" font-weight="800" fill="#fff">' + esc(FOF.unitDef(it.key).name.slice(0, 2)) + '</text>') +
            (el ? '<circle class="ring" r="11.5" fill="none" stroke="' + ringC + '" stroke-width="' + ringW + '"/>' : '<rect class="ring" x="-9.5" y="-9.5" width="19" height="19" rx="3.5" fill="none" stroke="' + ringC + '" stroke-width="' + ringW + '"/>');
        }
        if (it.leader && st.players[gr.owner].tyran) g += '<path d="M-8 -10 L-9.5 -20 L-4.5 -15 L0 -22 L4.5 -15 L9.5 -20 L8 -10 Z" fill="#17102b" stroke="#e02234" stroke-width="2" stroke-linejoin="round"/>';   // couronne noire et rouge du tyran
        else if (it.leader && seul) g += '<circle cx="9" cy="-9" r="4.2" fill="#f1d488" stroke="#2a2218" stroke-width=".8"/><text x="9" y="-8.6" class="mvbadge" style="font-size:5.5px">♛</text>';
        if (!seul) g += '<circle cx="9" cy="9" r="4.8" fill="#201b14" stroke="' + col + '" stroke-width="1.1"/><text x="9" y="9.3" class="mvbadge" style="fill:#f1d488;font-size:6px">' + gr.list.length + '</text>';
        if (nMob) { var ml = seul ? (it.leader ? p.lMovesLeft : it.movesLeft) : nMob; g += '<circle cx="-9" cy="9" r="4.6" fill="#4aa43d" stroke="#1d3a17" stroke-width=".8"/>' + (seul ? '<text x="-9" y="9.3" class="mvbadge" style="fill:#fff">' + ml + '</text>' : ''); }
        if (gr.pw > 0) g += '<circle cx="-9" cy="-9" r="5" fill="#c8413a" stroke="#2a1512" stroke-width=".9"/><text x="-9" y="-8.6" class="mvbadge" style="fill:#fff;font-size:6px">' + gr.pw + '</text>';
        if (gr.owner === moiA && myTurn() && gr.list.some(function (o) { return FOF.peutAgir(st, st.players[moiA], o.leader ? 'L' : o); })) g += '<circle class="aj-l" r="17" fill="url(#ajG)"/>';
        out.push(g + '</g></g></g>');
      });
    });
    return out.join('') + mallets.join('');
  }
  function pickTargets() {
    var pd = st.pending[0];
    if (pd && (pd.type === 'cedeTerritory' || pd.type === 'revolt')) { var pl = st.players[pd.pid]; return FOF.terrOf(st, pl.id).filter(function (t) { return t.id !== pl.capital; }).map(function (t) { return t.id; }); }
    if (mode && mode.kind === 'deploy') return null;
    return null;
  }
  function banner() {
    var pd = st.pending[0];
    if (pd && pd.type === 'cedeTerritory') return '<b>' + esc(st.players[pd.pid].name) + '</b> doit céder un territoire à ' + esc(st.players[pd.to].name) + ' : touchez un territoire vert.';
    if (pd && pd.type === 'revolt') return 'Tyrannie : <b>' + esc(st.players[pd.pid].name) + '</b> choisit le territoire qui se révolte (en vert).';
    if (pd && pd.type === 'razeSlot') return '<b>' + esc(st.players[pd.pid].name) + '</b> doit raser un aménagement ' + (pd.cause === 'conquete' ? 'de la capitale conquise' : 'de son ancienne capitale') + ', devenue un territoire ordinaire.';
    if (mode && mode.kind === 'deploy') return 'Choisissez où déployer <b>' + esc(FOF.unitDef(mode.key).name) + '</b> : une des cases éclairées.';
    if (mode && mode.groupe) return FOF.ditGroupe(st, mode);
    if (mode && mode.kind === 'move') return 'Déplacer <b>' + esc(mode.label) + '</b> : touchez une case entourée de blanc (' + mode.left + ' case' + (mode.left > 1 ? 's' : '') + ' max).';
    return '';
  }

  /* ---------- zoom à la molette et déplacement de la carte à la souris ---------- */
  var drag = null, dragMoved = false;
  function setZoom(z, cx, cy) {
    var board = $('board'), wrap = $('boardWrap'), r = wrap.getBoundingClientRect(), br = board.getBoundingClientRect();
    var fx = (cx - r.left) / r.width, fy = (cy - r.top) / r.height;
    zoom = Math.max(1, Math.min(3.2, z)); render();
    var r2 = wrap.getBoundingClientRect();
    board.scrollLeft += (r2.left + fx * r2.width) - cx; board.scrollTop += (r2.top + fy * r2.height) - cy;
  }
  document.addEventListener('wheel', function (e) {
    if (FOF.p3d || !st || !e.target.closest || !e.target.closest('#boardWrap') || e.target.closest('#popover')) return;
    e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY);
  }, { passive: false });
  /* v1.8 : tactile. Le zoom n'existait qu'à la molette et le déplacement qu'à la souris : sur
     téléphone on ne pouvait ni pincer pour zoomer, ni tirer la carte de façon fiable. */
  var tDrag = null, tPinch = null, tMoved = false;
  function surCarte(e) {
    var t = e.target;
    return !FOF.p3d && st && t && t.closest && t.closest('#boardWrap') && !t.closest('#popover') && !t.closest('#radial');
  }
  function ecart(e) {
    var a = e.touches[0], b2 = e.touches[1];
    return Math.hypot(a.clientX - b2.clientX, a.clientY - b2.clientY);
  }
  document.addEventListener('touchstart', function (e) {
    if (!surCarte(e)) return;
    if (e.touches.length === 2) {
      var a = e.touches[0], b2 = e.touches[1];
      tPinch = { d: ecart(e), z: zoom, cx: (a.clientX + b2.clientX) / 2, cy: (a.clientY + b2.clientY) / 2 };
      tDrag = null; tMoved = true;
    } else if (e.touches.length === 1 && zoom > 1) {
      var bd = $('board');
      tDrag = { x: e.touches[0].clientX, y: e.touches[0].clientY, sl: bd.scrollLeft, stp: bd.scrollTop };
      tMoved = false;
    }
  }, { passive: false });
  document.addEventListener('touchmove', function (e) {
    if (tPinch && e.touches.length === 2) {
      e.preventDefault();
      var d = ecart(e); if (!tPinch.d) return;
      setZoom(tPinch.z * (d / tPinch.d), tPinch.cx, tPinch.cy);
      return;
    }
    if (!tDrag || e.touches.length !== 1) return;
    var dx = e.touches[0].clientX - tDrag.x, dy = e.touches[0].clientY - tDrag.y;
    if (!tMoved && Math.abs(dx) + Math.abs(dy) < 8) return;
    tMoved = true; e.preventDefault();
    var bd2 = $('board');
    bd2.scrollLeft = tDrag.sl - dx; bd2.scrollTop = tDrag.stp - dy;
  }, { passive: false });
  document.addEventListener('touchend', function (e) {
    if (e.touches.length === 0) { tPinch = null; tDrag = null; }
  });
  // un glissement ne doit pas être pris pour un appui sur une case
  document.addEventListener('click', function (e) {
    if (tMoved && surCarte(e)) { tMoved = false; e.stopPropagation(); e.preventDefault(); }
  }, true);

  document.addEventListener('mousedown', function (e) {
    if (FOF.p3d || !st || e.button !== 0 || !e.target.closest('#boardWrap') || e.target.closest('#popover') || zoom <= 1) return;
    var b = $('board'); drag = { x: e.clientX, y: e.clientY, sl: b.scrollLeft, stp: b.scrollTop }; dragMoved = false;
  });
  document.addEventListener('mousemove', function (e) {
    if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragMoved && Math.abs(dx) + Math.abs(dy) < 6) return;
    dragMoved = true; var b = $('board'); b.scrollLeft = drag.sl - dx; b.scrollTop = drag.stp - dy; b.classList.add('panning');
  });
  document.addEventListener('mouseup', function () { if (drag) { drag = null; $('board').classList.remove('panning'); setTimeout(function () { dragMoved = false; }, 0); } });

  /* ---------- survol : nom et infos de la case ---------- */
  var hoverRaf = 0, hoverEv = null;
  function hoverInfo(loc) {
    if (loc[0] === 's') return '<b>' + esc(FOF.locName(st, loc)) + '</b><small>Zone de mer</small>';
    var t = st.map.terr[+loc.slice(1)], owner = t.ctrl === null ? null : st.players[t.ctrl];
    var cap = owner && owner.capital === t.id;
    var h = '<b>' + (cap ? '⚑ ' : '') + esc(t.name) + '</b><small>' + FOF.ic('biome-' + t.biome, 18) + ' ' + FOF.BIOME_NAMES[t.biome] + (t.seas.length ? ' · côtier' : '') + '</small>';
    h += '<small>' + (owner ? '<i class="dot" style="background:' + color(owner.id) + '"></i>' + esc(owner.name) + (cap ? ' · capitale' : '') : 'Neutre') + '</small>';
    if (owner) h += '<small>' + FOF.ic('shield', 14) + ' Défense : <b>+' + FOF.defBonus(st, owner, t) + '</b>' + (cap ? ' (dont +3 de capitale)' : '') + ' + dé</small>';
    else h += '<small>' + FOF.ic('shield', 14) + ' Neutre : se conquiert sans combat</small>';
    if (t.blds.length) h += '<small>' + t.blds.map(function (b) { return '' + FOF.ic('bld-' + b.t, 18) + ' ' + FOF.BUILDINGS[b.t].name + (b.fort ? ' fortifié' : '') + (b.o !== t.ctrl ? ' (' + esc(st.players[b.o].name) + ')' : ''); }).join(' · ') + '</small>';
    return h;
  }
  function onHover() {
    hoverRaf = 0; var e = hoverEv, tip = $('hoverTip'); if (!st || !e || !tip) return;
    if (radial || pop || (e.target.closest && e.target.closest('#radial,#popover'))) { tip.hidden = true; return; }
    if (p3()) {
      var h3 = p3().toucher(e.clientX, e.clientY); p3().survoler(h3 && h3.loc); if ($('cv3d')) $('cv3d').style.cursor = h3 && h3.loc ? 'pointer' : '';
      if (h3 && h3.tk) { tip.hidden = true; tip.dataset.loc = ''; var wr3 = $('boardWrap').getBoundingClientRect(), k3 = h3.tk; montrerPile(h3.loc, k3.own, { left: wr3.left + k3.x - k3.r, width: k3.r * 2, top: wr3.top + k3.y - k3.r, bottom: wr3.top + k3.y + k3.r }); return; }
      cacherPile(); if (!h3 || !h3.loc) { tip.hidden = true; return; } return poserInfo(tip, h3.loc, e);
    }
    var wrap = $('boardWrap'), rect = wrap.getBoundingClientRect(), b = FOF.Board.bounds();
    var tk = e.target.closest && e.target.closest('.tk');
    if (tk) { tip.hidden = true; tip.dataset.loc = ''; return; }
    var loc = b ? FOF.Board.locAt(st, b.x + (e.clientX - rect.left) / rect.width * b.w, b.y + (e.clientY - rect.top) / rect.height * b.h) : null;
    if (!loc || e.target.closest('#popover') || e.target.closest('#radial')) { tip.hidden = true; return; }
    poserInfo(tip, loc, e);
  }
  function poserInfo(tip, loc, e) {
    if (tip.dataset.loc !== loc) { tip.innerHTML = hoverInfo(loc); tip.dataset.loc = loc; }
    tip.hidden = false;
    var x = e.clientX + 16, y = e.clientY + 18;
    if (x + tip.offsetWidth > window.innerWidth - 8) x = e.clientX - tip.offsetWidth - 12;
    if (y + tip.offsetHeight > window.innerHeight - 8) y = e.clientY - tip.offsetHeight - 12;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  // l'infobulle s'efface quand la souris quitte la page ou que la carte bouge sous elle
  ['mouseleave', 'wheel', 'pointerdown'].forEach(function (n) { document.documentElement.addEventListener(n, function () { var t = $('hoverTip'); if (t) t.hidden = true; }, { passive: true }); });
  document.addEventListener('mousemove', function (e) {
    if (!st || !e.target.closest || !e.target.closest('#boardWrap')) { var t = $('hoverTip'); if (t && !t.hidden) t.hidden = true; if (p3()) { p3().survoler(null); if (e.target.closest) cacherPile(); } return; }
    hoverEv = e; if (!hoverRaf) hoverRaf = requestAnimationFrame(onHover);
  });

  /* ---------- survol d'une bulle : les cartes du groupe (v1.9.14) ---------- */
  // Visible à tout moment, y compris pendant le tour des autres et en phase de construction.
  // La fenêtre disparaît dès que le pointeur quitte la bulle.
  document.addEventListener('mouseover', function (e) {
    if (!st || !e.target.closest) return;
    if (FOF.p3d) return;
    var tk = e.target.closest('#tokens .tk'), pt = $('pileTip'); if (!pt) return;
    if (!tk) { if (FOF.eventail) FOF.eventail.fermer(); if (!pt.hidden) { pt.hidden = true; pt.dataset.k = ''; } return; }
    montrerPile(tk.dataset.tloc, +tk.dataset.own, tk.getBoundingClientRect());
  });
  var auDoigt = false; document.addEventListener('pointerdown', function (e) { auDoigt = e.pointerType === 'touch'; }, true); document.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') auDoigt = false; }, true);
  function cacherPile() { if (FOF.eventail) FOF.eventail.fermer(); var pt = $('pileTip'); if (pt && !pt.hidden) { pt.hidden = true; pt.dataset.k = ''; } }
  function montrerPile(loc, own, r) {
    var pt = $('pileTip'), k = loc + ':' + own;
    var gr = ((FOF.groupesPions || {})[loc] || []).filter(function (g) { return g.owner === own; })[0];
    if (!gr || auDoigt || radial && !$('radial').hidden) return;   // v1.9.36 : au doigt, l'appui ouvre la fiche de la case, avec chaque carte à lire
    if (gr.list.length > 1 && FOF.eventail) { pt.hidden = true; pt.dataset.k = ''; return FOF.eventail.ouvrir(st, loc, own, gr, r, color(own), !!mode); } if (FOF.eventail) FOF.eventail.fermer();
    var ht = $('hoverTip'); if (ht) ht.hidden = true;
    if (pt.dataset.k !== k) {
      var q = st.players[own], cartes = gr.list.map(function (it) {
        if (it.leader) return '<div class="pc hero-c">' + FOF.heroHTML(q.leader) + '</div>';
        var etat = it.fought ? 'a combattu' : it.pacif ? 'pacifie' : own === st.cur && st.phase === 'military' ? (it.movesLeft > 0 ? it.movesLeft + ' dépl. restant' + (it.movesLeft > 1 ? 's' : '') : 'immobile') : '';
        return '<div class="pc">' + FOF.cardHTML(it.key) + (etat ? '<span class="pc-etat">' + etat + '</span>' : '') + '</div>';
      });
      pt.innerHTML = '<div class="pt-h"><i class="dot" style="background:' + color(own) + '"></i><b>' + esc(q.name) + '</b><span>' + esc(FOF.locName(st, loc)) + '</span>' +
        (gr.pw > 0 ? '<em title="Puissance cumulée sur ce terrain">' + FOF.ic('swords', 14) + ' ' + gr.pw + '</em>' : '') + '</div><div class="pt-c">' + cartes.join('') + '</div>';
      pt.dataset.k = k;
    }
    pt.hidden = false;
    var w = pt.offsetWidth, h = pt.offsetHeight;
    pt.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    pt.style.top = (r.top - h - 12 >= 8 ? r.top - h - 12 : Math.min(window.innerHeight - h - 8, r.bottom + 12)) + 'px';
  }
  document.addEventListener('mousedown', function () { var pt = $('pileTip'); if (pt && !pt.hidden) { pt.hidden = true; pt.dataset.k = ''; } });

  /* ---------- survol d'une de mes unités : la carte en grand ---------- */
  document.addEventListener('mouseover', function (e) {
    var ct = $('cardTip'); if (!ct || !e.target.closest) return;
    var m = e.target.closest('[data-key]');
    if (!m || !FOF.unitDef(m.dataset.key)) { if (!ct.hidden) ct.hidden = true; return; }
    if (ct.dataset.key !== m.dataset.key) { ct.innerHTML = FOF.cardHTML(m.dataset.key); ct.dataset.key = m.dataset.key; }
    ct.hidden = false;
    var r = m.getBoundingClientRect(), w = ct.offsetWidth, hh = ct.offsetHeight;
    ct.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    ct.style.top = Math.max(8, r.top - hh - 10) + 'px';
  });

  /* ---------- clics sur la carte ---------- */
  function boardClick(e) {
    if (!st) return;
    if (p3()) {
      if (e.pointerType === 'touch' && p3().approcher(e.clientX, e.clientY)) { pop = null; radial = null; render(); return; }
      var hit = p3().toucher(e.clientX, e.clientY), k3 = hit && hit.tk, wr3 = $('boardWrap').getBoundingClientRect();
      // en construction, un jeton ne cache pas la case : le clic ouvre toujours le territoire
      var tk3 = k3 && st.phase !== 'build' ? { dataset: { tk: String(k3.piece), own: k3.own, tloc: hit.loc, x: k3.x, y: k3.y } } : null;
      return clicPlateau(hit && hit.loc, tk3, e.clientX - wr3.left, e.clientY - wr3.top);
    }
    var tk = e.target.closest('.tk'), ml = e.target.closest('.mallet');
    var wrap = $('boardWrap'), rect = wrap.getBoundingClientRect(), b = FOF.Board.bounds();
    var px = e.clientX - rect.left, py = e.clientY - rect.top;
    var loc = tk ? tk.dataset.tloc : ml ? ml.dataset.tloc : FOF.Board.locAt(st, b.x + px / rect.width * b.w, b.y + py / rect.height * b.h);
    clicPlateau(loc, tk, px, py);
  }
  // bruit d'un déplacement : des chevaux pour les cavaliers, un corbeau pour le Corbeau messager
  function pasDe(piece) { var u = st.units.filter(function (x) { return String(x.uid) === String(piece); })[0], k = u && u.key; return k === 'corbeau' ? 'oiseau' : ['nomades', 'chevaliers', 'archmontes', 'cuirassiers', 'emissaire'].indexOf(k) >= 0 ? 'cheval' : 'march'; }
  function clicPlateau(loc, tk, px, py) {
    if (loc && !tk && !mode && FOF.sonLieu) FOF.sonLieu(st, loc);
    if (FOF.sfx) FOF.sfx(mode && mode.kind === 'move' && loc && mode.reach[loc] !== undefined ? pasDe(mode.piece) : tk && +tk.dataset.own === st.cur ? 'select' : 'tap');
    if (!loc) { pop = null; if (mode && mode.kind === 'deploy') err = 'Touchez un territoire entouré de blanc pour déployer votre unité (ou « Annuler »).'; else mode = null; render(); return; }
    // clic sur un de mes pions en phase militaire : on part directement en déplacement
    if (tk && !mode && !st.pending.length && st.phase === 'military' && +tk.dataset.own === st.cur && myTurn()) {
      // v1.9.19 - une unité ouvre le même menu circulaire que le dirigeant ; une pile s'ouvre d'abord en
      // bulles individuelles, et chaque bulle ouvre ensuite son menu (créateur, 07/10/2026).
      var piece = tk.dataset.tk === 'L' ? 'L' : tk.dataset.tk === 'G' ? 'G' : +tk.dataset.tk;
      radial = { loc: loc, x: +tk.dataset.x, y: +tk.dataset.y };
      if (piece === 'G') radial.pile = true; else if (piece !== 'L') radial.uid = piece;
      sel = loc; pop = null; render(); return;
    }
    onCase(loc, px, py);
  }
  // les pions d'une même case partent ensemble : la destination doit être à portée de chacun, et chacun paie son propre déplacement
  function partirEnsemble(loc, ids) {
    var l = FOF.membres(st, loc), g = l.filter(function (x) { return !ids || ids.indexOf(x.id) >= 0; }); if (!g.length) return false;
    var r = FOF.porteeCommune(st, g); if (!Object.keys(r).length) { err = 'Ils n’ont aucune destination commune : déplacez-les un par un.'; return true; }
    mode = { kind: 'move', piece: g[0].piece, reach: r, label: '', left: 0, groupe: g, tous: l, depuis: loc }; err = ''; return true;
  }
  function startMove(piece) {
    var p = FOF.cur(st), from, budget, label, obj;
    if (piece === 'L') { if (p.lConq || p.lFought || p.lMovesLeft <= 0) return false; obj = 'L'; from = p.lpos; budget = p.lMovesLeft; label = FOF.LEADERS[p.leader].name; }
    else { obj = st.units.filter(function (u) { return u.uid === piece; })[0]; if (!obj || obj.fought || obj.pacif || obj.movesLeft <= 0) return false; from = obj.pos; budget = obj.movesLeft; label = FOF.unitDef(obj.key).name; }
    var reach = FOF.reach(st, from, obj, p, budget);
    // v1.9.24 - Cartographe : les autres ports du joueur sont atteignables, pour tous les points restants
    FOF.portHops(st, p, from, budget).forEach(function (l) { if (reach[l] === undefined) reach[l] = budget; });
    if (!Object.keys(reach).length) { err = label + ' ne peut aller nulle part (un port est nécessaire pour prendre la mer).'; return true; }
    mode = { kind: 'move', piece: piece, reach: reach, label: label, left: budget }; err = '';
    return true;
  }
  // achat au marché ou carte réservée : on choisit où déployer, puis l'action part avec sa case
  function deployer(key, ach) {
    var spots = FOF.deploySpots(st, key);
    if (spots.length === 1) { sel = 't' + spots[0]; ach.tid = spots[0]; if (FOF.Table) FOF.Table.fermer(); dispatch(ach); if (!err) montrerPose(spots[0]); return; }
    mode = { kind: 'deploy', key: key, ach: ach, spots: spots, grand: marketOpen }; marketOpen = false; if (FOF.Table) FOF.Table.fermer(); return render();
  }
  function onCase(loc, px, py) {
    var pd = st.pending[0];
    if (pd && (pd.type === 'cedeTerritory' || pd.type === 'revolt')) { if (loc[0] === 't' && myTurn()) dispatch({ type: 'resolve', tid: +loc.slice(1) }); return; }
    if (mode && mode.kind === 'deploy') {
      if (loc[0] === 't' && mode.spots.indexOf(+loc.slice(1)) >= 0) { var ach = mode.ach; mode = null; sel = loc; ach.tid = +loc.slice(1); dispatch(ach); return; }
      err = 'Impossible de déployer ici : touchez un territoire entouré de blanc (ou « Annuler »).'; pop = null; render(); return;
    }
    if (mode && mode.kind === 'move') {
      if (mode.reach[loc] !== undefined && mode.groupe && mode.groupe.length > 1) { var l = mode.groupe.map(function (x) { return { type: 'move', piece: x.piece, to: loc }; }); mode = null; sel = loc; dispatch(l.pop(), false, false, l); if (!err) roueApres(loc, 'G'); return; }
      if (mode.reach[loc] !== undefined) { var piece = mode.piece; mode = null; sel = loc; dispatch({ type: 'move', piece: piece, to: loc }); if (!err) roueApres(loc, piece); return; }
      mode = null;
    }
    sel = loc; err = '';
    pop = { loc: loc, x: px, y: py };
    render();
  }
  // la case dit ce qu'il y a dessus, le pion dit ce qu'il peut faire : toutes les actions d'un pion passent par sa roue
  function ouvrirRoue(loc, piece) {
    var a = p3() ? p3().ecran(loc) : FOF.Board.anchor(loc); if (!a) return;
    radial = { loc: loc, x: a.x, y: a.y }; if (piece === 'G') radial.pile = true; else if (piece !== 'L') radial.uid = +piece;
    sel = loc; pop = null; err = '';
  }
  // « Vous n'avez pas bougé toutes vos armées » : chaque appui montre la suivante, caméra dessus et roue ouverte
  var rgReste = -1;
  function montrerReste() {
    var p = FOF.cur(st), l = FOF.armeesImmobiles(st, p); if (!l.length) return; rgReste = (rgReste + 1) % l.length;
    var q = l[rgReste], loc = q === 'L' ? p.lpos : st.units.filter(function (u) { return u.uid === q; })[0].pos; mode = null;
    if (FOF.Table && FOF.Table.versCarte) FOF.Table.versCarte(loc); if (p3()) p3().montrer([loc], 26); else { var t = document.querySelector('#tokens .tk[data-tloc="' + loc + '"][data-own="' + p.id + '"]'); if (t) t.scrollIntoView({ block: 'center', inline: 'center' }); }
    ouvrirRoue(loc, q);
  }
  function roueApres(loc, piece) {
    // après un déplacement, proposer attaque / effet s'il y en a : au pion qui vient d'arriver, sinon le choix parmi ceux de la case
    if (st.lecon || st.phase !== 'military' || st.pending.length) return;
    var l = FOF.unitsAt(st, loc, st.cur), att = FOF.attackTargets(st, loc).length, agit = function (u) { return FOF.effectAvailable(st, u) || att && FOF.isElite(u.key) && !u.fought && !u.pacif; }, moi = piece === 'L' ? null : l.filter(function (u) { return u.uid === +piece; })[0];
    if (piece === 'L' ? att : moi && agit(moi)) ouvrirRoue(loc, piece); else if (att || l.some(agit)) ouvrirRoue(loc, 'G'); else return;
    render();
  }

  /* ---------- menu circulaire autour du dirigeant (phase militaire) ---------- */
  function renderRadial(sc, b) {
    var el = $('radial');
    if (!radial || !st || st.phase !== 'military' || !myTurn() || st.pending.length || modal) { el.hidden = true; return; }
    var p = FOF.cur(st), t = radial.loc[0] === 't' ? st.map.terr[+radial.loc.slice(1)] : null, items = [], titre = FOF.LEADERS[p.leader].name;
    var u = radial.uid !== undefined ? st.units.filter(function (x) { return x.uid === radial.uid && x.owner === p.id; })[0] : null;
    if (radial.uid !== undefined && !u) { radial = null; el.hidden = true; return; }
    if ($('radial').hidden) cacherPile();   // la roue passe devant l'éventail ouvert au survol
    if (radial.pile) {
      // bulles individuelles : le dirigeant et chaque unité du joueur sur la case
      if (p.lpos === radial.loc) items.push('<button class="rbtn pick" data-rpick="L" title="' + esc(titre) + '"><b class="rimg">' + (FOF.heroRond(p.leader) ? '<img src="' + FOF.heroRond(p.leader) + '" alt="">' : FOF.ic('crown', 20)) + '</b><span>' + esc(titre.split(' ')[0]) + '</span></button>');
      FOF.unitsAt(st, radial.loc, p.id).forEach(function (x) {
        var ar = FOF.unitArt(x.key), nm = FOF.unitDef(x.key).name;
        items.push('<button class="rbtn pick' + (FOF.isElite(x.key) ? '' : ' spe') + '" data-rpick="' + x.uid + '" title="' + esc(nm) + '"><b class="rimg">' + (ar ? '<img src="' + ar + '" alt="">' : esc(nm.slice(0, 2))) + '</b><span>' + esc(nm) + '</span></button>');
      });
      if (!st.lecon) items = FOF.bullesGroupe(st, radial.loc).concat(items);
      titre = 'Choisissez un pion';
    } else if (u) {
      titre = FOF.unitDef(u.key).name;
      var bouge = !(u.fought || u.pacif || u.movesLeft <= 0);
      items.push('<button class="rbtn move" data-move="' + u.uid + '"' + (bouge ? '' : FOF.bloque(u.fought ? 'Cette unité a déjà combattu ce tour-ci.' : u.pacif ? 'Cette unité pacifie ce tour-ci.' : 'Cette unité n’a plus de déplacement ce tour-ci.')) + '><b>' + FOF.ic('move', 20) + '</b><span>Se déplacer</span></button>');
      if (FOF.isElite(u.key) && !u.fought && !u.pacif && FOF.attackTargets(st, radial.loc).length) items = items.concat(FOF.boutonsAttaque(st, radial.loc));
      if (t && FOF.isElite(u.key) && t.ctrl === p.id && t.blds.some(function (b) { return b.o !== p.id; })) {
        var okP = t.conqStamp < st.turnNo && u.arr < st.turnNo && !u.moved && !u.fought && !p.flags.pacified;
        var cib = okP && FOF.ciblePacification(t, p.id); if (cib) titre += ' · Convertit : ' + FOF.BUILDINGS[cib.t].name;
        items.push('<button class="rbtn pacify" data-pacify="' + u.uid + '" ' + (okP ? '' : FOF.bloque(p.flags.pacified ? 'Une seule pacification par tour' : 'Une unité d’élite doit être ici depuis votre tour précédent.')) + '><b>' + FOF.ic('branch', 20) + '</b><span>Pacifier</span></button>');
      }
      var effU = FOF.effectAvailable(st, u);
      if (effU) items.push('<button class="rbtn effect" ' + (u.key === 'trebuchets' ? 'data-rpop="1"' : 'data-effect="' + u.uid + '"') + ' title="' + esc(effU) + '"><b>' + FOF.ic('star', 20) + '</b><span>Effet</span></button>');
      if (effU) titre += ' · ' + effU;
    } else {
    var canMove = !(p.lConq || p.lFought || p.lMovesLeft <= 0);
    items.push('<button class="rbtn move" data-move="L"' + (canMove ? '' : FOF.bloque(p.lConq ? 'Votre dirigeant a déjà conquis ce tour-ci.' : p.lFought ? 'Votre dirigeant a déjà combattu ce tour-ci.' : 'Votre dirigeant n’a plus de déplacement ce tour-ci.')) + '><b>' + FOF.ic('move', 20) + '</b><span>Se déplacer</span></button>');
    if (t && t.ctrl === null) {
      var revolted = t.revoltFrom === p.id;   // un tyran ne reprend pas une terre qui s'est soulevée contre lui
      var ok = !revolted && p.lArr < st.turnNo && !p.lMoved && !p.lFought && !p.lConq;
      items.push('<button class="rbtn conquer" data-conquer="1" ' + (ok ? '' : FOF.bloque(revolted ? 'Cette terre s’est soulevée contre vous : elle ne vous reconnaîtra plus' : 'Il doit être ici depuis votre tour précédent, sans avoir bougé')) + '><b>' + FOF.ic('banner', 22) + '</b><span>Conquérir</span></button>');
    }
    if (FOF.attackTargets(st, radial.loc).length) items = items.concat(FOF.boutonsAttaque(st, radial.loc));
    }
    if (FOF.eventail) items.push(FOF.eventail.bouton(radial.loc, p.id, radial.pile ? '' : u ? u.uid : 'L'));
    items.push('<button class="rbtn close" data-closeradial="1"><b>' + FOF.ic('close', 18) + '</b><span>Fermer</span></button>');
    // rayon réduit sur téléphone : à 78 px le menu couvrait un tiers de la carte
    var KR = st.map.hist ? 1.2 : 1;   // v1.9.19 : infobulles agrandies avec les pions sur la carte historique
    el.classList.toggle('grand', KR !== 1);
    var n = items.length, R = (window.innerWidth <= 620 ? 54 : 78) * KR * (n > 6 ? 1 + (n - 6) * 0.12 : 1);
    var hr = items.map(function (h, i) { var ang = -Math.PI / 2 + i * 2 * Math.PI / n; return h.replace('class="rbtn', 'style="left:' + Math.round(Math.cos(ang) * R) + 'px;top:' + Math.round(Math.sin(ang) * R) + 'px" class="rbtn'); }).join('') + '<div class="rhint">' + esc(titre) + '</div>';
    if (el.ecrit !== hr || !el.firstChild) el.innerHTML = el.ecrit = hr;   // même raison que la fiche : pas de bouton remplacé sous le doigt
    // v1.9.19 - le menu ne déborde plus du plateau : on rapproche son centre du milieu si besoin
    var wrapR = $('boardWrap'), mx = R + 40 * KR, rx = (radial.x - b.x) * sc, ry = (radial.y - b.y) * sc;
    rx = Math.max(mx, Math.min(wrapR.clientWidth - mx, rx)); ry = Math.max(mx + 30, Math.min(wrapR.clientHeight - mx, ry));
    el.style.left = rx + 'px'; el.style.top = ry + 'px';
    el.hidden = false;
  }

  /* ---------- popover contextuel ---------- */
  function renderPopover(sc) {
    var el = $('popover');
    if (!pop || st.pending.length || modal) { el.hidden = true; return; }
    var html = popContent(pop.loc);
    if (!html) { el.hidden = true; return; }
    // la fiche n'est réécrite que si elle change : en 3D elle suit la caméra à chaque image, et la réécrire pendant le film d'un chantier faisait perdre les clics
    html = '<button class="x" data-closepop="1" aria-label="Fermer">×</button>' + html + '<div class="err">' + esc(err) + '</div>';
    if (el.ecrit !== html || !el.firstChild) { var hautF = el.lieu === pop.loc ? el.scrollTop : 0; el.innerHTML = el.ecrit = html; el.lieu = pop.loc; if (hautF) el.scrollTop = hautF; }
    el.hidden = false;
    el.classList.toggle('grand', !!st.map.hist);   // v1.9.19 : 20 % plus grand sur la carte historique
    // v1.9.28 - sur téléphone, la fiche s'ouvre en bas de l'écran ; ailleurs elle reste dans la partie
    // visible de la carte, même zoomée ou défilée (elle sortait de l'écran)
    el.classList.toggle('feuille', telephone());
    if (telephone()) { el.style.left = el.style.top = el.style.maxWidth = ''; return; }
    var wrap = $('boardWrap'), bd = $('board'), W = wrap.clientWidth, H = wrap.clientHeight;
    var wr = wrap.getBoundingClientRect(), br = bd.getBoundingClientRect();
    var L = Math.max(0, br.left - wr.left), R = Math.min(W, br.right - wr.left), T = Math.max(0, br.top - wr.top), Bt = Math.min(H, br.bottom - wr.top);
    if (FOF.Table && FOF.p3d) { T += 96; Bt -= 200; }
    el.style.maxWidth = Math.max(200, R - L - 12) + 'px';
    var PW = el.offsetWidth || 300, PH = el.offsetHeight;
    var x = pop.x + 18, y = pop.y - 30;
    if (x + PW > R) x = pop.x - PW - 8;
    el.style.left = Math.max(L + 6, Math.min(x, R - PW - 6)) + 'px';
    el.style.top = Math.max(T + 6, Math.min(y, Bt - PH - 6)) + 'px';
  }
  function popContent(loc) {
    var p = FOF.cur(st), m = st.map, t = loc[0] === 't' ? m.terr[+loc.slice(1)] : null, h = [];
    h.push('<h4>' + esc(FOF.locName(st, loc)) + '</h4>');
    if (t) h.push('<div class="sub">' + FOF.BIOME_NAMES[t.biome] + (t.seas.length ? ' · côtier' : '') + ' · ' + (t.ctrl === null ? 'neutre' : blas(t.ctrl, 17) + ' <b>' + esc(st.players[t.ctrl].name) + '</b>' + (st.players[t.ctrl].capital === t.id ? ' (capitale)' : '')) + (t.ctrl !== null ? ' · défense +' + FOF.defBonus(st, st.players[t.ctrl], t) : '') + '</div>');
    else h.push('<div class="sub">Zone de mer - on n’y combat pas.</div>');
    h.push(FOF.ditCapitale(st, t));
    if (t && t.blds.length) h.push('<div class="blds-now">' + t.blds.map(function (b) { return '<span class="bchip" style="--bc:' + color(b.o) + '">' + bIcon(b.t) + FOF.BUILDINGS[b.t].name + (b.fort ? ' fortifié (+2 déf.)' : '') + (b.o !== t.ctrl ? ' · ' + esc(st.players[b.o].name) : '') + '</span>'; }).join('') + '</div>');

    if (st.phase === 'build' && t) {
      if (t.ctrl === p.id) h.push(buildPanel(p, t));
    }
    // pièces
    var rows = [];
    if (p.lpos === loc) rows.push(leaderRow(p, t));
    FOF.unitsAt(st, loc, p.id).forEach(function (u) { rows.push(unitRow(p, u, t)); });
    st.players.forEach(function (q) {
      if (q.id === p.id) return;
      if (q.lpos === loc) rows.push('<div class="pc-row" style="--pc:' + color(q.id) + '"' + lireA(loc, q.id, 'L') + '>' + FOF.heroImg(q.leader, '') + '<div class="t">' + esc(FOF.LEADERS[q.leader].name) + '<small>Dirigeant ' + deNom(q.name) + '</small></div>' + lireB(loc, q.id, 'L') + '</div>');
      FOF.unitsAt(st, loc, q.id).forEach(function (u) { var a = FOF.unitArt(u.key); rows.push('<div class="pc-row" style="--pc:' + color(q.id) + '"' + lireA(loc, q.id, u.uid) + '>' + (a ? '<img src="' + a + '" alt="">' : '') + '<div class="t">' + esc(FOF.unitDef(u.key).name) + '<small>' + esc(q.name) + '</small></div>' + lireB(loc, q.id, u.uid) + '</div>'); });
    });
    h.push(rows.join(''));
    if (h.length <= 2 && !(t && t.blds.length)) return h.join('') + '<p class="muted" style="margin:0">Rien à faire ici pour l’instant.</p>';
    return h.join('');
  }
  // lire la carte complète d'un pion (voir eventail.js)
  function lireA(loc, own, qui) { return FOF.eventail ? FOF.eventail.attr(loc, own, qui) : ''; }
  function lireB(loc, own, qui) { return FOF.eventail ? FOF.eventail.lien(loc, own, qui) : ''; }
  // pion caché, trop petit ou clavier : toucher son nom dans la fiche ouvre sa roue
  function nomPion(piece, nom) { return st.phase === 'military' && myTurn() ? '<button type="button" class="pc-nom" data-pion="' + piece + '">' + esc(nom) + '</button>' : '<b>' + esc(nom) + '</b>'; }
  function leaderRow(p, t) {
    var info = p.lConq ? 'a conquis ce tour' : p.lFought ? 'a combattu' : (p.lMovesLeft || 0) + ' déplacement';
    if (t && t.ctrl === null && st.phase === 'military' && !(p.lArr < st.turnNo && !p.lMoved)) info += ' · conquête possible au prochain tour s’il reste ici';
    return '<div class="pc-row" style="--pc:' + color(p.id) + '"' + lireA(p.lpos, p.id, 'L') + '>' + FOF.heroImg(p.leader, '') + '<div class="t">' + nomPion('L', FOF.LEADERS[p.leader].name) + '<small>' + info + '</small></div>' + lireB(p.lpos, p.id, 'L') + '</div>';
  }
  function unitRow(p, u, t) {
    var d = FOF.unitDef(u.key), acts = [], a = FOF.unitArt(u.key);
    var info = u.fought ? 'a combattu' : u.pacif ? 'pacifie' : u.movesLeft + ' déplacement' + (u.movesLeft > 1 ? 's' : '');
    var eff = FOF.effectAvailable(st, u);
    if (eff && u.key === 'trebuchets' && st.phase === 'military' && t && pop && pop.cible === u.uid) {   // ouvert depuis sa roue, pour choisir ce qu'il vise
      // v1.9.11 - le joueur choisit l'aménagement visé ; le tir est une attaque, son coût est affiché.
      // (Le Partisan affichait ici un bouton par aménagement alors qu'il les convertit tous.)
      t.blds.forEach(function (b, i) {
        if (b.o === p.id) return;
        var q = st.players[b.o], cout = q.tyran ? 0 : 1 + (b.t === 'T' ? 1 : 0) + (p.pact === q.id ? 2 : 0);
        acts.push('<button class="btn small primary" data-effect="' + u.uid + '" data-arg="' + i + '" title="' + (cout ? '-' + cout + ' diplomatie' + (p.pact === q.id ? ', rupture du pacte' : '') : 'gratuit : cible Tyran') + '">Détruire : ' + esc(FOF.BUILDINGS[b.t].name) + (b.o !== t.ctrl ? ' (' + esc(q.name) + ')' : '') + (cout ? ' · -' + cout + ' diplo.' : '') + '</button>');
      });
    } else if (eff && st.phase === 'military') info += ' · ' + esc(eff);
    var pq = FOF.Pouvoirs ? FOF.Pouvoirs.raison(st, u) : '';
    return '<div class="pc-row" style="--pc:' + color(p.id) + '"' + lireA(u.pos, p.id, u.uid) + '>' + (a ? '<img src="' + a + '" alt="">' : '') + '<div class="t">' + nomPion(u.uid, d.name) + '<small>' + info + '</small>' + (pq ? '<small class="pq">' + esc(pq) + '</small>' : '') + '</div>' + lireB(u.pos, p.id, u.uid) + acts.join('') + '</div>';
  }
  // v1.8 : l'Ambassade n'avait pas d'entrée ici et s'affichait « undefined ».
  // [libellé court sous le bouton, infobulle au survol]
  var BLD_EFF = {
    C:  ['+1 déf.',             'Campement - +1 en défense sur cette case.'],
    F:  ['+3 déf.',             'Fort - +3 en défense sur cette case.'],
    P:  ['+1 déf.',             'Port - +1 en défense, et vos unités peuvent embarquer depuis cette case.'],
    Ci: ['+1 or/tour',          'Cité - +1 or à chaque collecte.'],
    T:  ['victoire religieuse', 'Temple - compte pour la victoire religieuse. Le détruire coûte 1 diplomatie à l’assaillant.'],
    A:  ['+1 par gain diplo.',  'Ambassade - chaque gain de diplomatie obtenu par une action en rapporte 1 de plus, sauf mention contraire. Une seule, dans votre capitale, où elle occupe un emplacement.']
  };
  // v1.9.25 - les ports d'Alinor donnent +2 en défense : la fiche le dit (créateur, 24/10/2026)
  FOF.effetBat = function (b, p) { return b === 'P' && p.leader === 'alienor' ? ['+2 déf.', 'Port - +2 en défense (Alinor), et vos unités peuvent embarquer depuis cette case.'] : BLD_EFF[b] || ['', FOF.BUILDINGS[b].name]; };
  function buildPanel(p, t) {
    var slots = FOF.slotsOf(st, p, t.id);
    var h = ['<div class="section-title" style="margin-top:4px">Bâtir ici · ' + p.gold + ' or <span class="muted" style="font-weight:400">· ' + t.blds.length + '/' + slots + ' emplacement' + (slots > 1 ? 's' : '') + (t.id === p.capital ? ' (capitale)' : '') + '</span></div><div class="bgrid">'];
    FOF.BUILDING_ORDER.forEach(function (b) {
      var e = FOF.canBuild(st, t.id, b), B = FOF.BUILDINGS[b];
      var ef = FOF.effetBat(b, p);
      h.push('<button class="bbtn" data-build="' + b + '" data-tid="' + t.id + '" data-info="bat:' + b + '"' + (e ? ' aria-disabled="true" data-raison="' + esc(e) + '"' : '') + '>' + bIconOr(b) + '<span>' + B.name + '</span><span class="price">' + FOF.bldCost(st, p, b) + '<span class="coin"></span></span><small>' + esc(e || ef[0]) + '</small></button>');
    });
    h.push('</div>');
    var mine = t.blds.map(function (b, i) { return [b, i]; }).filter(function (x) { return x[0].o === p.id; });
    mine.forEach(function (x) {
      h.push('<details' + (t.blds.length >= slots ? ' open' : '') + '><summary>Remplacer le bâtiment : ' + FOF.BUILDINGS[x[0].t].name.toLowerCase() + '</summary><div class="bgrid">' + FOF.BUILDING_ORDER.filter(function (b) { return b !== x[0].t; }).map(function (b) {
        var bad = p.gold < FOF.bldCost(st, p, b) || (b !== 'C' && t.blds.some(function (o, i) { return i !== x[1] && o.t === b; })) || (b === 'P' && !t.seas.length) || (b === 'A' && (t.id !== p.capital || p.tyran));
        var pq = p.gold < FOF.bldCost(st, p, b) ? 'Il manque ' + (FOF.bldCost(st, p, b) - p.gold) + ' or' : b === 'P' && !t.seas.length ? 'Sur la côte seulement' : b === 'A' && p.tyran ? 'Interdit au Tyran' : b === 'A' && t.id !== p.capital ? 'Dans la capitale seulement' : 'Déjà présent ici';
        var efr = b === 'P' && p.leader === 'alienor' ? '+2 déf.' : (BLD_EFF[b] || [''])[0];
        return '<button class="bbtn" data-replace="' + b + '" data-idx="' + x[1] + '" data-tid="' + t.id + '" data-info="bat:' + b + '"' + (bad ? ' aria-disabled="true" data-raison="' + esc(pq) + '."' : '') + '>' + bIconOr(b) + '<span>' + FOF.BUILDINGS[b].name + '</span><span class="price">' + FOF.bldCost(st, p, b) + '<span class="coin"></span></span><small>' + esc(bad ? pq : efr) + '</small></button>';
      }).join('') + '</div></details>');
    });
    if (t.id !== p.capital) h.push('<div style="margin-top:10px"><button class="btn small gold" data-capital="' + t.id + '" ' + (p.gold < 8 ? FOF.bloque('Il manque ' + (8 - p.gold) + ' or') : '') + '>Installer la capitale ici · 8 or</button></div>');
    return h.join('');
  }

  /* ---------- marché ---------- */
  function renderMarket() {
    if (FOF.Table) return FOF.Table.marche(tableCtx());
    var el = $('market'), p = FOF.cur(st);
    // v1.8 : pendant le recrutement le marché ne se ferme plus jamais. Il se réduit seulement,
    // pour laisser voir la carte sans perdre de vue les cinq cartes en vitrine.
    var bd0 = $('board');
    // le marché appartient au joueur actif : l'afficher pendant le tour d'un bot le faisait
    // apparaître et disparaître à chaque passage, ce qui faisait clignoter toute la page.
    if (st.phase !== 'recruit' || st.pending.length || !myTurn()) { el.hidden = true; if (bd0) bd0.style.setProperty('--mh', '0px'); return; }
    var mini = !marketOpen;
    el.className = 'market' + (mini ? ' compact' : '');
    // v1.9.24 - « Regarder la carte » et « Regarder le marché » : en doré, et au même endroit dans les
    // deux états, sous la pile du deck (créateur, 08/10/2026). Sur les écrans où la pile est masquée,
    // le bouton reste dans le titre.
    var toggle = mini
      ? '<button class="btn small gold mk-toggle" data-showmarket="1" title="Réafficher les cartes en entier">Regarder le marché ▴</button>'
      : '<button class="btn small gold mk-toggle" data-hidemarket="1" title="Réduire les cartes pour regarder la carte">Regarder la carte ▾</button>';
    var nAch = p.flags.yusuf ? 3 : 1;
    var h = ['<h3><span class="mk-t">Marché · ' + nAch + ' achat' + (nAch > 1 ? 's' : '') + (FOF.avecReserve(st) ? ' ou réservation' : '') + ', 1 défausse par tour</span> <span class="mk-h3t">' + toggle + '</span></h3>' +
      '<div class="market-inner"' + (mini && !(mode && mode.kind === 'deploy') ? ' data-showmarket="1" title="Cliquez pour revoir les cartes en entier"' : '') + '>'];
    h.push('<div class="deckpile"><img src="assets/cardback.jpg" alt="Deck"><span>Deck : <b class="num">' + st.deck.length + '</b><br>Défausse : <b class="num">' + st.discard.length + '</b></span>' +
      '<div class="dp-toggle">' + toggle + '</div></div>');   // v1.9.28 : le bouton sous la pile, dans sa colonne
    st.zone.forEach(function (k, i) {
      if (!k) { h.push('<div></div>'); return; }
      var why = FOF.canBuy(st, k), d = FOF.unitDef(k);
      var noR = FOF.canReserve(st, i), enDepl = mode && mode.kind === 'deploy';
      var acts = '<div class="acts"><button class="btn buy" data-buy="' + i + '" ' + (why ? 'disabled' : '') + '>Acheter · ' + d.upkeep + ' or</button><button class="btn" data-discard="' + i + '" ' + (p.flags.discarded || enDepl ? 'disabled' : '') + '>Défausser</button>' +
        (FOF.avecReserve(st) ? '<button class="btn" data-reserve="' + i + '" ' + (noR || enDepl ? 'disabled' : '') + ' title="' + esc(noR || '') + '">Réserver · 1 or</button>' : '') + '</div><div class="why">' + esc(why || '') + '</div>';
      h.push('<div class="slot' + (why || !myTurn() ? '' : ' can-buy') + '" data-slotkey="' + i + ':' + k + ':' + st.deck.length + '">' + FOF.cardHTML(k, { actions: acts }) + '</div>');
    });
    h.push('</div>');
    // v1.8 : on ne réécrit le marché que si son contenu a réellement changé. Sinon, pendant le tour
    // d'un bot, chaque rendu reconstruisait les cinq cartes et la barre clignotait.
    var htm = h.join('');
    if (el.dataset.sig !== htm) { el.innerHTML = htm; el.dataset.sig = htm; }
    el.hidden = false;
    if (!mini) fitMarket(el);
    if (bd0) bd0.style.setProperty('--mh', el.offsetHeight + 'px');   // pour décaler les boutons de zoom
    // v1.9.24 : le bouton carte / marché garde la même place à l'écran, marché ouvert ou réduit
    function caleBouton() { if (!bd0 || el.hidden) return; var gapB = Math.max(0, Math.round(bd0.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom)); if (el.style.getPropertyValue('--mkgap') !== gapB + 'px') el.style.setProperty('--mkgap', gapB + 'px'); }
    caleBouton(); requestAnimationFrame(caleBouton);
  }
  // v1.8 : sur un écran court, les cartes débordaient du plateau et il fallait faire défiler pour
  // voir les dernières (et parfois pour atteindre le bouton Acheter). On resserre par paliers.
  // Le palier est mis en cache : le recalculer à chaque rendu faisait réapparaître le marché en
  // grand avant de le resserrer, ce qui faisait clignoter la barre et la carte à chaque tour de bot.
  var fitKey = '', fitTier = '';
  function fitMarket(el) {
    var bd = $('board'); if (!bd) return;
    // v1.9.28 - téléphone : le marché est un carrousel, chaque carte reste entière
    if (telephone()) {
      el.classList.remove('tight', 'tighter', 'row1'); fitKey = ''; fitTier = '';
      // il recouvre exactement la zone de la carte, et défile s'il le faut sur les petits écrans
      var rb = bd.getBoundingClientRect();
      el.style.setProperty('--mk-top', Math.round(rb.top) + 'px'); el.style.setProperty('--mk-h', Math.round(rb.height) + 'px');
      return;
    }
    var key = bd.clientWidth + 'x' + bd.clientHeight + ':' + el.querySelectorAll('.ucard').length;
    if (key === fitKey) {                             // rien n'a bougé : on réapplique le palier connu
      var voulu = 'market' + (fitTier ? ' ' + fitTier : '');
      if (el.className !== voulu) el.className = voulu;
      return;
    }
    fitKey = key;
    el.classList.remove('tight', 'tighter', 'row1');
    var avail = bd.clientHeight - 48;                 // on garde un bandeau de carte visible
    fitTier = '';
    if (el.offsetHeight <= avail) return;
    el.classList.add('tight'); fitTier = 'tight';
    if (el.offsetHeight <= avail) return;
    el.classList.add('tighter'); fitTier = 'tight tighter';
    if (el.offsetHeight <= avail) return;
    el.classList.add('row1'); fitTier = 'tight tighter row1';   // dernier recours : les cinq sur une rangée
  }

  /* ---------- tapis du joueur actif ---------- */
  function track(label, icon, val, max) {
    var boxes = ''; for (var i = 1; i <= max; i++) boxes += '<i class="' + (i <= val ? 'on ' : '') + (i === max ? 'goal' : '') + '"></i>';
    return '<div class="track"><span class="lbl">' + icon + label + '</span><span class="boxes">' + boxes + '</span><b class="num">' + val + '/' + max + '</b></div>';
  }
  var HINTS = {
    collect: ['Revenus encaissés, solde payée sur le trésor.', 'Passer au recrutement →'],
    recruit: ['Achetez 1 unité et défaussez 1 carte.', 'Passer à la phase militaire →'],
    military: ['Cliquez sur un de vos pions pour le déplacer (le nombre du bas = cases restantes). Cliquez sur une case pour attaquer, conquérir ou pacifier.', 'Passer à la construction →'],
    build: ['Cliquez sur un de vos territoires pour bâtir.', 'Terminer mon tour ✓']
  };
  function renderMat() {
    if (FOF.Table) return FOF.Table.bas(tableCtx());
    var p = FOF.cur(st), v = st.victory, army = FOF.army(st, p.id), inc = st.collect ? st.collect.inc : FOF.income(st, p);
    var h = ['<div class="me' + (p.tyran ? ' tyran' : '') + (FOF.procheVictoire(st, p).length ? ' proche' : '') + '" style="--pc:' + color(p.id) + '"><div class="pwrap">' + FOF.heroImg(p.leader) + (p.tyran ? '<div class="flames" aria-hidden="true">' + '<i></i>'.repeat(14) + '</div>' : '') + '</div>' + '<div class="who"><div class="ribbon" style="background:' + color(p.id) + ';color:#fff;border-color:#1b1a1d">' + esc(p.name) + '</div>' +
      '<div class="line"><span class="star gold" style="width:24px;height:24px;font-size:13px">' + p.mod + '</span><span>' + esc(FOF.LEADERS[p.leader].name) + '</span>' + (p.tyran ? '<span class="pill tyran">Tyran</span>' : '') + (p.pact !== null ? '<span class="pill pact">Pacte avec ' + esc(st.players[p.pact].name) + '</span>' : '') + '</div>' +
      '<div class="purse" data-gold="' + p.id + ':' + p.gold + '" title="Revenu : ' + inc.total + ' - solde ' + inc.upkeep + '"><span class="coin"></span><b>' + p.gold + '</b><span class="muted" style="font-size:12.5px">or · revenu ' + (inc.total - inc.upkeep >= 0 ? '+' : '') + (inc.total - inc.upkeep) + '/tour</span></div></div></div>'];
    h[0] = h[0].replace('<div class="me', '<div data-heroinfo="' + moiPid() + '" title="Voir la fiche du dirigeant" class="me');
    h.push('<div style="display:flex;gap:18px;align-items:center;min-width:0;flex-wrap:wrap"><div class="tracks" style="--pc:' + color(p.id) + '">' +
      track('Territoires', '' + FOF.ic('terr', 18, 'icn') + '', FOF.terrOf(st, p.id).length, v.mil) +
      track('Temples', '' + FOF.ic('bld-T', 18, 'icn') + '', FOF.countBld(st, p.id, 'T'), v.rel) +
      (p.tyran ? '<div class="track"><span class="lbl">' + dipIcon(15) + ' Diplomatie</span><span class="pill tyran">Tyran : plus de diplomatie</span></div>' : track('Diplomatie', dipIcon(15) + ' ', p.dip, v.dip)) + '</div>' +
      '<div class="army">' + (army.length ? army.map(function (u) {
        var a = FOF.unitArt(u.key), done = u.fought || u.pacif || u.movesLeft <= 0;
        // v1.9.2 : bouton tête de mort - licencier une unité pour libérer une place et racheter
        var lic = st.phase === 'recruit' && myTurn() && !p.flags.released && !st.pending.length && !st.winner;
        return '<div class="mini ' + (FOF.isElite(u.key) ? 'elite ' : '') + (st.phase === 'military' && done ? 'done' : '') + '" data-mini="' + u.uid + '" data-key="' + u.key + '">' +
          (lic ? '<button class="mini-kill" data-release="' + u.uid + '" title="Licencier cette unité pour faire de la place (les pièces engagées sont perdues)">' + FOF.ic('skull', 15) + '</button>' : '') +
          (a ? '<img src="' + a + '" alt="">' : '<img src="assets/cardback.jpg" alt="">') +
          (st.phase === 'military' && !done ? '<span class="mv">' + u.movesLeft + '</span>' : '') + '<div class="mn">' + esc(FOF.unitDef(u.key).name) + '</div><div class="ms">' + esc(FOF.locName(st, u.pos)) + ' · réserve ' + u.gold + '</div></div>';
      }).join('') : '<span class="muted" style="font-size:13px">Aucune unité. Recrutez-en pendant la phase de recrutement.</span>') + '</div></div>');
    var hint = HINTS[st.phase];
    if (!myTurn()) {
      var ap = st.players[actor()];
      var who = '<span class="wdot" style="background:' + color(ap.id) + '"></span><b>' + esc(ap.name) + '</b>';
      hint = ap.bot
        ? ['<span class="bot-think">' + FOF.ic('helm', 16) + ' ' + who + ' réfléchit<i>.</i><i>.</i><i>.</i></span>', 'Tour de ' + esc(ap.name) + '…']
        : ['<span class="bot-think">' + FOF.ic('crown', 16) + ' ' + who + ' ' + PHASE_ING[st.phase] + '<i>.</i><i>.</i><i>.</i> <span class="wsec" data-since="' + (st.tLast || Date.now()) + '"></span></span><span class="wbar" aria-hidden="true"><i style="background:' + color(ap.id) + '"></i></span>', 'Tour de ' + esc(ap.name) + '…'];
    }
    var blocked = mode && mode.kind === 'deploy';
    if (blocked) hint = ['Déployez d’abord votre unité (territoire qui clignote) ou annulez l’achat.', hint[1]];
    // v1.9 : le bouton n'est plus désactivé par un mode en cours (déploiement) - il l'était, et
    // une interface restée coincée rendait la fin de tour impossible. Il explique et débloque.
    h.push('<div class="cta"><div class="hint">' + hint[0] + '</div>' +
      (canUndo() ? '<button class="btn small undo" data-undo="1" title="Revenir à l’état d’avant votre dernière action (sauf combat, achat, défausse au marché et Espionne)">↶ Annuler la dernière action</button>' : '') +
      '<button class="btn primary go" data-next="1" ' + (st.pending.length || st.winner || !myTurn() ? 'disabled' : '') + '>' + hint[1] + '</button>' +
      // v1.9.24 - Yusuf : bouton du pouvoir en phase de recrutement (pas dans le texte de la carte, demande du créateur)
      (p.leader === 'yusuf' && st.phase === 'recruit' && myTurn() && !st.pending.length ? '<button class="btn small gold" data-yusuf="1" ' + (p.yusufUsed ? 'disabled title="Pouvoir déjà utilisé"' : 'title="Une fois par partie : 3 achats ce tour-ci"') + '>' + (p.flags.yusuf ? 'Yusuf : 3 achats ce tour' : 'Yusuf : acheter 3 cartes') + '</button>' : '') +
      (p.leader === 'edouard' && st.phase === 'collect' ? '<button class="btn small gold" data-act="edouard" ' + (p.edouardUsed || p.dip > FOF.EDOUARD_MAX || p.gold < FOF.EDOUARD_COUT || p.tyran || p.attackedLast || p.raidedLast ? 'disabled' : '') + '>Édouard : ' + FOF.EDOUARD_COUT + ' or → +1 diplomatie</button>' : '') + '</div>');
    setHTML($('mat'), h.join(''));
  }

  /* ---------- panneau droit ---------- */
  function renderRight() {
    var h = [];
    var p = FOF.cur(st);
    if (st.phase === 'build') {
    }
    if (err && !pop && !FOF.Table) h.push('<div class="box"><div class="err" style="margin:0">' + esc(err) + '</div></div>');
    h.push('<div class="box"><div class="section-title">Chronique</div><div class="log">' + st.log.slice(-50).reverse().map(function (l) { return '<div style="--lc:' + (l.p === null ? '#555' : color(l.p)) + '">' + esc(l.m) + '</div>'; }).join('') + '</div></div>');
    setHTML($('rightLog'), h.join(''));
  }
  // v1.9.36 - les mini-jeux ont leur fenêtre : permise pendant le tour des autres. Une simple réponse à donner
  // (défense, choix) la cache le temps de répondre ; mon vrai tour la ferme. La partie en cours reste en mémoire.
  function majMinijeu() {
    if (!FOF.Minijeu) return;
    FOF.Minijeu.monter($('minijeu'));
    FOF.Minijeu.afficher(!paused, !st.winner && myTurn(), st.cur === moiTable().id && !st.pending.length);
  }

  /* ---------- modales ---------- */
  // ouvre le glossaire / le deck par-dessus ce qui est affiché, et rend la main ensuite
  var prevModal = null;
  // v1.9.11 - les champs de la modale (props) sont posés AVANT le rendu. Avant, la modale de
  // remplacement était dessinée sans tid : le rendu plantait à chaque passage et la phase de
  // construction restait bloquée (signalé en playtest : « impossible de remplacer un campement par
  // un fort, puis plus rien ne se construit »).
  function openOver(kind, props) {
    if (modal && modal.kind !== kind) prevModal = modal; else if (!modal) prevModal = null;
    modal = { kind: kind };
    if (props) Object.keys(props).forEach(function (k) { modal[k] = props[k]; });
    render();
  }
  // v1.8 : réglages regroupés. Le style de carte, la vitesse des bots et les animations
  // occupaient chacun un bouton dans un en-tête déjà très chargé.
  function settingsHTML() {
    function chx(attr, val, cur, lbl) {
      return '<button class="btn' + (val === cur ? ' primary' : '') + '" data-' + attr + '="' + val + '">' + esc(lbl) + '</button>';
    }
    var cur = FOF.mapStyle ? FOF.mapStyle() : '';
    var styles = (FOF.MAP_STYLES || []).map(function (x) { return chx('setstyle', x.id, cur, x.name); }).join('');
    var vit = SPEEDS.map(function (k) { return chx('setspeed', k, botSpeed, SPEED_LBL[k].replace('Bots : ', '')); }).join('');
    var anim = FOF.animOn !== false;
    var avecBots = st && st.players.some(function (q) { return q.bot; });
    // REFONTE - qualité du plateau : le choix du joueur est mémorisé et l'emporte sur la détection
    var ql = FOF.p3d ? (p3() && p3().qualite()) || 'haute' : '2d';
    var qual = '<div class="set-row"><div class="set-lbl"><b>Graphismes</b><small>' + (FOF.webgl ? 'Si ça rame, descendez d’un cran. Potato : carte à plat, rien de lourd à charger.' : 'La 3D n’est pas disponible dans ce navigateur.') + '</small></div><div class="set-opts">' +
      (FOF.webgl ? chx('setqual', 'haute', ql, 'Ultra') + chx('setqual', 'basse', ql, 'Normal') : '') + chx('setqual', '2d', ql, 'Potato') + '</div></div>';
    return '<div class="modal settings"><h2>' + FOF.ic('gear', 20) + ' Réglages</h2>' + qual +
      (FOF.p3d ? '' : '<div class="set-row"><div class="set-lbl"><b>Style de la carte</b><small>Le rendu du plateau.</small></div><div class="set-opts">' + styles + '</div></div>') +
      (avecBots && (!net || net.isHost()) ? '<div class="set-row"><div class="set-lbl"><b>Niveau des ordinateurs</b><small>Leur force. Vous pouvez en changer pendant la partie.</small></div><div class="set-opts">' + FOF.botNiveaux.map(function (k) { return chx('setbot', k, FOF.botNiveauDe(st), ({ facile: 'Facile', normal: 'Normal' })[k]); }).join('') + '</div></div>' : '') +
      (avecBots ? '<div class="set-row"><div class="set-lbl"><b>Vitesse des ordinateurs</b><small>Délai entre leurs actions.</small></div><div class="set-opts">' + vit + '</div></div>' : '') +
      '<div class="set-row"><div class="set-lbl"><b>Son</b><small>Musique et bruitages.</small></div><div class="set-opts"><div class="set-audio" data-music-slot></div></div></div>' +
      '<div class="set-row"><div class="set-lbl"><b>Animations</b><small>Déplacements, bandeaux et effets.</small></div><div class="set-opts">' +
        '<button class="btn' + (anim ? ' primary' : '') + '" data-setanim="1">Activées</button>' +
        '<button class="btn' + (anim ? '' : ' primary') + '" data-setanim="0">Réduites</button></div></div>' +
      (FOF.TicTocum ? '<div class="set-row ttm-slot" data-ttm-slot></div>' : '') +
      (FOF.Blasons ? '<div class="set-row"><div class="set-lbl"><b>Dessins des autres joueurs</b><small>Sur leurs blasons. Le vôtre reste toujours visible.</small></div><div class="set-opts">' + chx('setdes', '1', FOF.Blasons.montre() ? '1' : '0', 'Affichés') + chx('setdes', '0', FOF.Blasons.montre() ? '1' : '0', 'Masqués') + '</div></div>' : '') +
      (FOF.tchatCoupe ? '<div class="set-row"><div class="set-lbl"><b>Tchat des parties en ligne</b><small>Coupé : ni bulle, ni son, ni pastille.</small></div><div class="set-opts">' + chx('settchat', '1', FOF.tchatCoupe() ? '0' : '1', 'Affiché') + chx('settchat', '0', FOF.tchatCoupe() ? '0' : '1', 'Coupé') + '</div></div>' : '') +
      (FOF.statsRefus ? '<div class="set-row"><div class="set-lbl"><b>Statistiques de partie</b><small>Sans nom ni adresse. Elles servent à équilibrer le jeu. Refusées, rien ne part à partir de maintenant.</small></div><div class="set-opts">' + chx('setstats', '1', FOF.statsRefus() ? '0' : '1', 'Envoyées') + chx('setstats', '0', FOF.statsRefus() ? '0' : '1', 'Refusées') + '</div></div>' : '') +
      '<p class="muted version">Paths to the Crown · version <b>' + FOF.CONFIG.version + '</b>' +
        ' - si ce numéro n\u2019est pas le dernier publié, rechargez la page en forçant le cache (Ctrl+Maj+R, ou Cmd+Maj+R).</p>' +
      '<div class="actions"><button class="btn primary" data-close="1">Fermer</button></div></div>';
  }
  function renderModal() {
    var el = $('modal'), pd = st.pending[0], h = null;
    if (st.winner && !combatActuel()) {
      var w = st.players[st.winner.pid], label = { mil: 'Victoire militaire', rel: 'Victoire religieuse', dip: 'Victoire diplomatique', survie: 'Dernier dirigeant debout' }[st.winner.type];
      h = '<div class="modal victory" style="--pc:' + color(w.id) + '"><div class="vcrown">' + FOF.heroImg(w.leader) + '</div><div class="v-txt"><p class="verdict">' + label + '</p><h2>' + blas(w.id, 52) + '<span>' + esc(w.name) + '</span></h2><p class="muted">' + esc(FOF.LEADERS[w.leader].name) + ' · tour ' + st.round + '</p>' + FOF.Deblocage.annonce(st) + '<div class="actions"><button class="btn primary" data-act="newgame">Revenir au menu</button><button class="btn" data-endstats="1">Statistiques de la partie</button></div></div></div>';
      if (modal && modal.kind === 'endstats') h = endStatsHTML();
    }
    // v1.9.17 - le rapport de l'Espion passe devant tout (décision en attente comprise) : on peut
    // l'envoyer à tout moment, il doit donc pouvoir s'afficher à tout moment.
    else if (modal && modal.kind === 'spy') {
      var vs = st.spies && st.spies[modal.pid];
      h = vs ? '<div class="modal edouardc spy-modal"><h2>' + FOF.ic('cards', 20) + ' Le rapport de votre Espionne</h2>' +
        '<p>' + esc(st.players[modal.pid].name) + ', voici la carte du dessus du deck. Vous seul la voyez.</p>' +
        '<div class="spy-card">' + FOF.cardHTML(vs.key) + '</div>' +
        (FOF.carteVueEnPlace(st, vs) ? '' : '<p class="warn-line">Cette carte n’est plus sur le dessus du deck : trop tard pour la défausser.</p>') +
        '<div class="actions"><button class="btn" data-spydecide="0">' + (FOF.carteVueEnPlace(st, vs) ? 'La laisser sur le deck' : 'Fermer le rapport') + '</button><button class="btn gold" data-spydecide="1"' + (FOF.carteVueEnPlace(st, vs) ? '' : ' disabled') + '>La défausser</button></div></div>'
        : '<div class="modal"><p>Aucune carte espionnée.</p><div class="actions"><button class="btn primary" data-close="1">Fermer</button></div></div>';
    } else if (modal && modal.kind === 'combat' && combatActuel()) h = combatHTML(combatActuel());
    else if (pd && net && net.seatIndex() !== pd.pid && (pd.type === 'conquest' || pd.type === 'deficit' || pd.type === 'razeSlot')) h = '<div class="modal"><h2>En attente</h2><p><b>' + esc(st.players[pd.pid].name) + '</b> prend une décision…</p></div>';
    else if (pd && pd.type === 'conquest') {
      var t = st.map.terr[pd.tid], d = st.players[pd.def];
      h = '<div class="modal">' + passHTML(pd.pid) + '<h2>' + esc(t.name) + ' est tombé</h2><p>Que faites-vous du territoire ?</p><div class="choice-grid">' +
        '<button class="btn primary" data-resolve="conquer"><b>Conquérir</b><br><small>Le territoire devient le vôtre. Les aménagements restent à leur propriétaire (pacifiez-les au tour suivant).</small></button>' +
        '<button class="btn danger" data-resolve="devastate"><b>Dévaster</b><br><small>Il est à vous, mais tous ses aménagements sont détruits.' + (d.tyran ? '' : ' -1 diplomatie (et -1 par temple détruit).') + '</small></button></div></div>';
    } else if (pd && pd.type === 'deficit') {
      var p = st.players[pd.pid];
      // v1.9.19 - les pièces de chaque unité sont affichées : on clique celles qu'on reprend (et on peut
      // les relâcher). Toute unité dont on reprend une pièce déserte. Validation d'un bloc.
      if (!defSel || defSel.pid !== pd.pid || defSel.left !== pd.left) defSel = { pid: pd.pid, left: pd.left, c: {} };
      var prise = Object.keys(defSel.c).reduce(function (a, k) { return a + defSel.c[k]; }, 0);
      var errDef = FOF.deficitValide(st, p.id, defSel.c, pd.left);
      h = '<div class="modal deficit">' + passHTML(pd.pid) + '<h2>Trésor à découvert</h2><p>Après la solde, votre trésor est à <b class="num">-' + pd.left + '</b> or. Reprenez des pièces sur vos unités jusqu’à le ramener à 0. <b>Toute unité dont vous reprenez une pièce déserte</b> ; vous pouvez reprendre toutes ses pièces.</p>' +
        FOF.army(st, p.id).map(function (u) {
          var a = FOF.unitArt(u.key), n = defSel.c[u.uid] || 0, coins = '';
          for (var i = 0; i < u.gold; i++) coins += '<button type="button" class="dcoin' + (i < n ? ' on' : '') + '" data-dcoin="' + u.uid + '|' + i + '" aria-pressed="' + (i < n) + '" title="' + (i < n ? 'Laisser cette pièce' : 'Reprendre cette pièce') + '"></button>';
          return '<div class="pc-row' + (n ? ' quitte' : '') + '" data-key="' + u.key + '" style="--pc:' + color(p.id) + '">' + (a ? '<img src="' + a + '" alt="">' : '') + '<div class="t"><b>' + esc(FOF.unitDef(u.key).name) + '</b><small>' + (n ? 'désertera' : 'solde ' + FOF.unitDef(u.key).upkeep) + '</small></div><div class="dcoins">' + (coins || '<small class="muted">aucune pièce</small>') + '</div></div>';
        }).join('') +
        '<p class="deficit-tot">Repris : <b class="num">' + prise + '</b> / ' + pd.left + ' or' + (errDef && prise ? ' · <span class="muted">' + esc(errDef) + '</span>' : '') + '</p>' +
        '<div class="actions"><button class="btn primary" data-defgo="1"' + (errDef ? ' disabled' : '') + '>Valider</button></div></div>';
    } else if (pd && pd.type === 'razeSlot') {
      // v1.9.6 - l'ancienne capitale repasse de 3 à 2 emplacements : il faut en raser un.
      var rt = st.map.terr[pd.tid];
      var conq = pd.cause === 'conquete';
      h = '<div class="modal">' + passHTML(pd.pid) + '<h2>' + FOF.ic('warn', 20) + ' ' + esc(rt.name) + (conq ? ' : une capitale conquise' : ' n’est plus votre capitale') + '</h2>' +
        '<p>' + (conq ? 'Ce n’est plus qu’un territoire ordinaire, qui ne porte que <b>2 aménagements</b>. Choisissez celui que vous rasez.' : 'Un territoire ordinaire ne porte que <b>2 aménagements</b>. Choisissez celui que vous rasez - il est perdu, sans remboursement.') + '</p>' +
        '<div class="choice-grid">' + rt.blds.map(function (b, i) {
          return '<button class="btn danger" data-resolve="raze" data-idx="' + i + '">' + bIconOr(b.t, 20) + ' <b>' + esc(FOF.BUILDINGS[b.t].name) + '</b>' +
            (b.o !== pd.pid ? '<br><small>appartient à ' + esc(st.players[b.o].name) + '</small>' : '') + '</button>';
        }).join('') + '</div></div>';
    } else if (modal && modal.kind === 'attack') h = attackHTML(modal);
    else if (modal && modal.kind === 'tirage') h = FOF.Tirage.html(tableCtx(), modal);
    else if (modal && modal.kind === 'turn') h = FOF.Debut ? FOF.Debut.html(tableCtx(), plusieursHumains()) : collectHTML();
    else if (modal && modal.kind === 'discardc') h = FOF.Debut.defausse(FOF.unitDef(modal.key).name);
    else if (modal && modal.kind === 'killc') {
      var uk = st.units.filter(function (x) { return x.uid === modal.uid; })[0];
      h = uk ? '<div class="modal edouardc"><h2>' + FOF.ic('skull', 20) + ' Licencier ' + esc(FOF.unitDef(uk.key).name) + ' ?</h2>' +
        '<p>L’unité quitte le jeu et sa carte retourne à la défausse. Les <b>' + uk.gold + ' pièce' + (uk.gold > 1 ? 's' : '') + '</b> posées sur sa carte sont perdues.</p>' +
        '<p class="warn-line">Une seule unité licenciée par tour. Vous pourrez acheter dans ce même tour de recrutement.</p>' +
        '<div class="actions"><button class="btn" data-close="1">Annuler</button><button class="btn gold" data-killgo="1">Licencier</button></div></div>'
        : '<div class="modal"><p>Unité introuvable.</p><div class="actions"><button class="btn primary" data-close="1">Fermer</button></div></div>';
    }
    else if (modal && modal.kind === 'reserve') {
      var rp0 = st.players[moiPid()], rv = FOF.reservesDe(st, rp0.id).filter(function (r) { return r.uid === modal.uid; })[0];
      if (!rv) h = '<div class="modal"><p>Cette carte n’est plus réservée.</p><div class="actions"><button class="btn primary" data-close="1">Fermer</button></div></div>';
      else {
        var aMoiR = myTurn() && rp0.id === st.cur && st.phase === 'recruit' && !st.pending.length, nonR = aMoiR ? (FOF.canRecruitReserve(st, rv.uid) && FOF.pourquoi(st, rv.key, rv.uid) || FOF.canRecruitReserve(st, rv.uid)) : 'Vous pourrez la recruter ou la défausser pendant votre recrutement.', dv = FOF.unitDef(rv.key);
        h = '<div class="modal reservee"><h2>' + esc(dv.name) + '</h2><div class="res-corps">' + FOF.cardHTML(rv.key) + '<div><p>Carte réservée : elle occupe un de vos 4 emplacements et coûte <b>1 or par tour</b>. Si vous ne pouvez pas payer, elle part à la défausse.</p>' +
          '<p>La recruter compte comme votre achat du tour.</p>' + (nonR ? '<p class="warn-line">' + esc(nonR) + '</p>' : '') + (aMoiR && rp0.flags.released ? '<p class="warn-line">Vous avez déjà licencié ou rendu une carte ce tour-ci.</p>' : '') + '</div></div>' +
          '<div class="actions"><button class="btn" data-close="1">Fermer</button>' + (aMoiR ? '<button class="btn" data-resdrop="' + rv.uid + '"' + (rp0.flags.released ? ' disabled' : '') + '>Défausser</button><button class="btn primary" data-resrecrut="' + rv.uid + '"' + (nonR ? ' disabled' : '') + '>Recruter, ' + dv.upkeep + ' or</button>' : '') + '</div></div>';
      }
    }
    else if (modal && modal.kind === 'stack') {
      var sl = modal.loc, sun = FOF.unitsAt(st, sl), slead = st.players.filter(function (q) { return q.alive && q.lpos === sl; });
      h = '<div class="modal gloss"><h2>' + esc(FOF.locName(st, sl)) + ' · ' + (sun.length + slead.length) + ' pions</h2><div class="glosswrap"><div class="stacklist">' +
        slead.map(function (q) {
          return '<div class="pc-row" style="--pc:' + color(q.id) + '">' + FOF.heroImg(q.leader, 'portrait') +
            '<div class="t"><b>' + esc(FOF.LEADERS[q.leader].name) + '</b><small>Dirigeant ' + deNom(q.name) + ' · combat +' + q.mod + '</small></div></div>';
        }).join('') +
        sun.map(function (u) {
          var d = FOF.unitDef(u.key), ar = FOF.unitArt(u.key), ow = st.players[u.owner];
          return '<div class="pc-row" style="--pc:' + color(u.owner) + '">' + (ar ? '<img src="' + ar + '" alt="">' : '') +
            '<div class="t"><b>' + esc(d.name) + '</b><small>' + esc(ow.name) + ' · ' + (FOF.isElite(u.key) ? 'élite' : 'spéciale') +
            ' · solde ' + d.upkeep + ' · réserve ' + u.gold + (u.owner === st.cur ? ' · ' + u.movesLeft + ' déplacement' + (u.movesLeft > 1 ? 's' : '') : '') + '</small></div></div>';
        }).join('') +
        '</div></div><div class="actions"><button class="btn primary" data-close="1">Fermer</button></div></div>';
    }
    else if (modal && modal.kind === 'capitalc') {
      var ct = st.map.terr[modal.tid], cp = FOF.cur(st);
      h = '<div class="modal edouardc"><h2>' + FOF.ic('crown', 20) + ' Transférer votre capitale ?</h2>' +
        '<p>Votre cour quitterait <b>' + esc(st.map.terr[cp.capital].name) + '</b> pour <b>' + esc(ct.name) + '</b>.</p>' +
        '<div class="ed-ledger"><span>Coût</span><b class="num">8 <i class="coin"></i></b><span>Après le transfert</span><b class="num' + (cp.gold - 8 < 2 ? ' low' : '') + '">' + (cp.gold - 8) + ' <i class="coin"></i></b></div>' +
        (FOF.countBld(st, cp.id, 'A')
          ? '<p class="warn-line danger">' + FOF.ic('warn', 16) + ' Votre <b>Ambassade</b> sera <b>détruite</b>. Il faudra la rebâtir (' + FOF.BUILDINGS.A.cost + ' or) dans la nouvelle.</p>'
          : '') +
        (st.map.terr[cp.capital].blds.filter(function (b) { return b.t !== 'A'; }).length > 2
          ? '<p class="warn-line danger">' + FOF.ic('warn', 16) + ' <b>' + esc(st.map.terr[cp.capital].name) + '</b> redeviendra un territoire ordinaire : <b>2 emplacements au lieu de 3</b>. Vous devrez y <b>raser un aménagement</b> juste après le transfert.</p>'
          : '') +
        '<p class="warn-line">La capitale donne +3 en défense et un troisième emplacement d’aménagement. Perdre la capitale vous élimine.</p>' +
        '<div class="actions"><button class="btn" data-close="1">Annuler</button><button class="btn gold" data-capitalgo="1">Oui, transférer · 8 or</button></div></div>';
    }
    else if (modal && modal.kind === 'replacec') {
      var rt = st.map.terr[modal.tid], rp = FOF.cur(st), vieux = rt.blds[modal.idx];
      if (!vieux) { modal = prevModal; prevModal = null; }
      else {
        var av = FOF.BUILDINGS[vieux.t], ap = FOF.BUILDINGS[modal.btype], rcout = FOF.bldCost(st, rp, modal.btype);
        h = '<div class="modal edouardc"><h2>' + FOF.ic('hammer', 20) + ' Remplacer cet aménagement ?</h2>' +
          '<p>Sur <b>' + esc(rt.name) + '</b>, <b>' + esc(av.name.toLowerCase()) + '</b> serait rasé pour y élever <b>' + esc(ap.name.toLowerCase()) + '</b>.</p>' +
          '<div class="ed-ledger"><span>Coût</span><b class="num">' + rcout + ' <i class="coin"></i></b><span>Après</span><b class="num' + (rp.gold - rcout < 2 ? ' low' : '') + '">' + (rp.gold - rcout) + ' <i class="coin"></i></b></div>' +
          '<p class="warn-line danger">' + FOF.ic('warn', 16) + ' L’ancien aménagement est <b>perdu</b>, son coût n’est pas remboursé.</p>' +
          (vieux.t === 'T' ? '<p class="warn-line danger">' + FOF.ic('warn', 16) + ' Un <b>temple</b> de moins vous éloigne de la victoire religieuse.</p>' : '') +
          '<div class="actions"><button class="btn" data-close="1">Annuler</button><button class="btn gold" data-replacego="1">Oui, remplacer · ' + rcout + ' or</button></div></div>';
      }
    }
    else if (modal && modal.kind === 'proche') {
      var prj = st.players[modal.pid], NOMS = { mil: 'militaire', rel: 'religieuse', dip: 'diplomatique' }, UNIT = { mil: ['territoire', 'territoires'], rel: ['temple', 'temples'], dip: ['point de diplomatie', 'points de diplomatie'] };
      h = '<div class="modal proche-v" style="--pc:' + color(prj.id) + '"><div class="pv-portrait">' + FOF.heroImg(prj.leader) + '</div>' +
        '<h2>' + esc(prj.name) + ' s’approche de la victoire</h2>' +
        modal.types.map(function (x) { return '<p class="pv-type"><b>Victoire ' + NOMS[x.t] + '</b> · plus que ' + x.reste + ' ' + UNIT[x.t][x.reste > 1 ? 1 : 0] + '</p>'; }).join('') +
        '<p class="muted">' + esc(FOF.LEADERS[prj.leader].name) + '</p>' +
        '<div class="actions"><button class="btn primary" data-closeproche="1">Continuer</button></div></div>';
    }
    else if (modal && modal.kind === 'settings') h = settingsHTML();
    else if (modal && modal.kind === 'help') h = aideHTML();
    else if (modal && modal.kind === 'gloss') h = glossHTML();
    else if (modal && modal.kind === 'deck') h = deckHTML();
    else if (modal && modal.kind === 'hero') {
      var hp = modal.pid !== undefined && st.players[modal.pid] ? st.players[modal.pid] : st.players[moiPid()];
      // v1.9.26 - en ligne, l'hôte peut exclure un autre joueur humain encore en vie
      var exclurePossible = net && net.isHost() && hp.id !== net.seatIndex() && !hp.bot && hp.alive && !st.winner;
      var hpPills = (hp.tyran ? '<span class="pill tyran">Tyran</span>' : '') + (hp.pact !== null ? '<span class="pill pact">Pacte avec ' + esc(st.players[hp.pact].name) + '</span>' : '') + (!hp.alive ? '<span class="pill">Éliminé</span>' : '');
      var hpArmee = FOF.army(st, hp.id).length;
      h = '<div class="modal hero-fiche"><h2 style="color:' + color(hp.id) + '">' + esc(hp.name) + '</h2>' +
        '<div class="fiche-st st">' + statsJoueur(hp) + '<span title="Unités en jeu">' + FOF.ic('swords', 14) + ' <b>' + hpArmee + '</b></span>' + hpPills + '</div>' + (FOF.Batailles ? FOF.Batailles.fiche(hp, hp.id === moiTable().id) : '') + (FOF.reservesDe(st, hp.id).length ? '<p>En réserve : <b>' + FOF.reservesDe(st, hp.id).map(function (r) { return esc(FOF.unitDef(r.key).name); }).join(', ') + '</b></p>' : '') + FOF.heroHTML(hp.leader, { attrs: 'data-grandhero="' + hp.leader + '" role="button" tabindex="0" title="Voir la carte en grand"' }) + (FOF.Pouvoirs && hp.id === moiTable().id ? FOF.Pouvoirs.fiche(tableCtx()) : '') +
        '<div class="actions">' + (exclurePossible ? '<button class="btn danger" data-kick="' + hp.id + '">Exclure ce joueur</button>' : '') + '<button class="btn primary" data-close="1">Fermer</button></div></div>';
    }
    else if (modal && modal.kind === 'kickc') {
      var kp = st.players[modal.pid];
      h = '<div class="modal"><h2>' + FOF.ic('flag', 22) + ' Exclure ' + esc(kp.name) + ' ?</h2>' +
        '<p>L’ordinateur jouera à sa place jusqu’à la fin de la partie. ' + esc(kp.name) + ' pourra encore la regarder, mais plus y jouer.</p>' +
        '<p class="warn-line">L’exclusion est irréversible.</p>' +
        '<div class="actions"><button class="btn" data-close="1">Annuler</button><button class="btn danger" data-kickgo="' + kp.id + '">Exclure</button></div></div>';
    }
    else if (modal && modal.kind === 'pause') {
      h = '<div class="modal pause-m"><h2>' + FOF.ic('pause', 22) + ' Partie en pause</h2>' +
        '<p>Les bots attendent et la carte ne bouge plus. Reprenez quand vous voulez.</p>' +
        '<div class="actions"><button class="btn primary" data-resume="1">' + FOF.ic('play', 15) + ' Reprendre</button></div></div>';
    }
    else if (modal && modal.kind === 'surrender') {
      var qa = quiAbandonne(), me = st.players[qa] || st.players.filter(function (p) { return !p.bot; })[0] || FOF.cur(st), fin = dernierHumain(qa);
      // v1.8 : quitter ne veut pas forcément dire abandonner. On propose d'abord la mise en pause.
      h = '<div class="modal surrender"><h2>' + FOF.ic('flag', 22) + ' Quitter la partie ?</h2>' +
        '<p><b>' + esc(me.name) + '</b> s’apprête à quitter. Deux possibilités :</p>' +
        '<p><b>Mettre en pause 48 h</b> - la partie est conservée telle quelle. ' +
        (net ? 'Reprenez-la quand vous voulez avec le code <b>' + net.code + '</b>. ' : 'Vous la retrouverez depuis l’accueil. ') +
        'Si personne n’y touche pendant 48 heures, elle est abandonnée automatiquement.</p>' +
        (fin ? '<p><b>Abandonner maintenant</b> - la partie s’arrête tout de suite, sans vainqueur : il ne resterait que des ordinateurs.</p>' :
        '<p><b>Abandonner maintenant</b> - vos territoires redeviennent neutres, vos aménagements sont détruits et vos unités défaussées.</p>') +
        '<p class="warn-line">L’abandon est irréversible.</p>' +
        '<div class="actions"><button class="btn" data-close="1">Continuer la partie</button>' +
        '<button class="btn primary" data-pause="1">Mettre en pause 48 h</button>' +
        '<button class="btn danger" data-surrender="1">Abandonner maintenant</button></div></div>';
    }
    else if (modal && modal.kind === 'yusufc') {
      var yp = FOF.cur(st), dejaA = yp.flags.buys || (yp.flags.bought ? 1 : 0);
      h = '<div class="modal edouardc"><h2>' + FOF.ic('cards', 20) + ' Ouvrir les coffres de Yusuf ?</h2>' +
        '<p>Ce tour-ci, vous pourrez acheter jusqu’à <b>3 cartes</b> au marché' + (dejaA ? ' (achat déjà fait compris)' : '') + ', chacune à son prix. Les plafonds de l’armée restent les mêmes : 4 unités, dont 3 élites et 3 spéciales au plus.</p>' +
        '<p class="warn-line">Ce pouvoir ne sert qu’<b>une seule fois par partie</b>.</p>' +
        '<div class="actions"><button class="btn" data-close="1">Annuler</button><button class="btn gold" data-yusufgo="1">Oui, ouvrir les coffres</button></div></div>';
    }
    else if (modal && modal.kind === 'edouardc') {
      var ep = FOF.cur(st), after = ep.gold - FOF.EDOUARD_COUT;
      h = '<div class="modal edouardc"><h2>' + dipIcon(18) + ' Acheter 1 diplomatie ?</h2>' +
        '<p>Le pouvoir d’Édouard le Sage vous coûtera <b class="num">' + FOF.EDOUARD_COUT + '</b> or et vous fera passer de <b class="num">' + ep.dip + '</b> à <b class="num">' + (ep.dip + 1) + '</b> en diplomatie' + (FOF.countBld(st, ep.id, 'A') ? ', <b>+2 avec votre Ambassade</b>' : '') + '.</p><p class="warn-line">Ce pouvoir ne sert qu’<b>une seule fois par partie</b>.</p>' +
        '<div class="ed-ledger"><span>Trésor</span><b class="num">' + ep.gold + ' <i class="coin"></i></b><span>Après l’achat</span><b class="num' + (after < 2 ? ' low' : '') + '">' + after + ' <i class="coin"></i></b></div>' +
        (st.round <= 1 ? '<p class="warn-line">Nous sommes au <b>tour 1</b> : avec ' + after + ' or il vous restera peu de quoi recruter. La plupart des unités coûtent 1 à 3 or.</p>'
          : after < 2 ? '<p class="warn-line">Il ne vous restera que ' + after + ' or pour ce tour.</p>' : '') +
        '<div class="actions"><button class="btn" data-close="1">Annuler</button><button class="btn gold" data-act="edouardgo">Oui, payer ' + FOF.EDOUARD_COUT + ' or</button></div></div>';
    }
    else if (modal && modal.kind === 'confirmNew') h = '<div class="modal"><h2>' + (net ? 'Quitter la partie en ligne ?' : 'Nouvelle partie ?') + '</h2><p>' + (net ? 'Vous pourrez la rejoindre à nouveau avec le code <b>' + net.code + '</b>.' : 'La partie en cours sera perdue.') + '</p><div class="actions"><button class="btn" data-close="1">Annuler</button><button class="btn danger" data-act="newgame">' + (net ? 'Quitter' : 'Recommencer') + '</button></div></div>';
    var html = h ? '<div class="modal-bg">' + h + '</div>' : '';
    if (el.dataset.sig !== html) {
      el.innerHTML = html; el.dataset.sig = html;
      // musicUI() ne fait que rafraîchir des contrôles existants : il faut les poser d'abord
      var slotT = el.querySelector('[data-ttm-slot]'); if (slotT && FOF.reglerTicTocum) FOF.reglerTicTocum(slotT);
      var slotA = el.querySelector('[data-music-slot]');
      if (slotA && FOF.musicHTML) { slotA.innerHTML = FOF.musicHTML(); if (FOF.musicUI) FOF.musicUI(); }
    }
    el.hidden = !h; suivreDes();
    // REFONTE - au clavier, la fenêtre ouverte prend la main et la rend en se fermant
    var cle = h ? (st.winner ? 'v' : '') + (modal ? modal.kind : '') + (pd ? pd.type : '') : '';
    if (cle !== cleModale) { if (cle && !cleModale) avantModale = document.activeElement; cleModale = cle; if (cle) { var cad = el.querySelector('.modal'); cad.tabIndex = -1; cad.setAttribute('role', 'dialog'); cad.setAttribute('aria-modal', 'true'); (cad.querySelector('[data-defaut]') || cad).focus({ preventScroll: true }); } else if (avantModale && avantModale.isConnected) avantModale.focus({ preventScroll: true }); }
  }
  var cleModale = '', avantModale = null;
  // début de tour et défausse : Échap ou un clic à côté referment sans rien faire
  function passer() {
    if (modal && (modal.kind === 'turn' || modal.kind === 'discardc')) { modal = modal.avant || null; render(); return true; }
    // v1.9.37 : toute fenêtre qui a son bouton Fermer, Annuler ou Retour se ferme aussi ainsi ; jamais un choix obligatoire ni un combat
    var b = modal && modal.kind !== 'combat' && document.querySelector('#modal [data-close]:not(:disabled),#modal [data-closestats],#modal [data-closeproche]'); if (!b) return false; b.click(); return true;
  }
  document.addEventListener('click', function (e) { if (e.target.matches && (e.target.matches('#modal .modal-bg') || e.target.closest('#modal [data-passer]'))) passer(); });
  document.addEventListener('keydown', function (e) {
    var el = $('modal'); if (!el || el.hidden) return;
    if (e.key === 'Escape' && passer()) { e.stopImmediatePropagation(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.die3d.clic')) { e.preventDefault(); e.target.click(); return; }
    if (e.key !== 'Tab') return;
    var L = [].filter.call(el.querySelectorAll('button:not(:disabled),a[href],input,select,[tabindex="0"]'), function (x) { return x.getClientRects().length; }); if (!L.length) { e.preventDefault(); return; }
    var a = document.activeElement, k = L.indexOf(a);
    if (e.shiftKey ? k <= 0 : k === L.length - 1 || !el.contains(a)) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); }
  });
  function passHTML(pid) { return pid !== st.cur ? '<div class="pass" style="--pc:' + color(pid) + '">' + blas(pid, 22) + '<span>Décision de <b>' + esc(st.players[pid].name) + '</b></span></div>' : ''; }
  function winProb(delta) { if (st.attSeul) return FOF.chanceAttSeul(delta); var w = 0, l = 0; for (var a = 1; a <= 6; a++) for (var b = 1; b <= 6; b++) { if (a + delta > b) w++; else if (a + delta < b) l++; } return w + l ? w / (w + l) : 0.5; }
  /* ---------- début de tour = collecte : bilan détaillé de l'or ---------- */
  function collectHTML() {
    var cp = FOF.cur(st), c = st.collect, inc = c ? c.inc : FOF.income(st, cp), rows = [];
    function row(lbl, v, cls) { rows.push('<div class="lg ' + (cls || '') + '"><span>' + lbl + '</span><b>' + (v > 0 ? '+' : v < 0 ? '-' : '') + Math.abs(v) + '</b></div>'); }
    row('' + FOF.ic('terr', 18, 'icn') + ' Territoires × ' + inc.terr, inc.terr, 'plus');
    if (inc.cities) row('' + FOF.ic('bld-Ci', 18, 'icn') + ' Cités × ' + inc.cities, inc.cities, 'plus');
    if (inc.ports) row('' + FOF.ic('bld-P', 18, 'icn') + ' Ports d’Alinor × ' + inc.ports, inc.ports, 'plus');
    if (inc.boutefeu) rows.push('<div class="lg minus"><span>Revenus bloqués par un Boutefeu : ' + inc.boutefeu + ' or (déjà retirés)</span><b>0</b></div>');
    if (inc.temples) row('Prélat : ' + FOF.countBld(st, cp.id, 'T') + ' temple' + (FOF.countBld(st, cp.id, 'T') > 1 ? 's' : ''), inc.temples, 'plus');
    FOF.army(st, cp.id).forEach(function (u) {
      if ((u.key === 'caboteur' || u.key === 'caravanier') && u.pos[0] === 't') {
        var typ = u.key === 'caboteur' ? 'P' : 'Ci', tt = st.map.terr[+u.pos.slice(1)];
        var bloque = tt.ctrl === cp.id && st.units.some(function (x) { return x.key === 'boutefeu' && x.pos === u.pos && x.owner !== cp.id; });
        if (!bloque && tt.blds.some(function (b) { return b.t === typ && b.o !== cp.id; })) row('Commerce : ' + esc(FOF.unitDef(u.key).name) + ' à ' + esc(tt.name), cp.leader === 'yusuf' ? 5 : 3, 'plus');
      }
    });
    FOF.army(st, cp.id).forEach(function (u) { row('Solde : ' + esc(FOF.unitDef(u.key).name), -FOF.unitDef(u.key).upkeep, 'minus'); });
    var net = c ? c.net : FOF.netDe(inc);
    if (inc.reserve) row('Cartes réservées', -inc.reserve, 'minus');
    var acts = [];
    if (cp.leader === 'edouard') acts.push('<button class="btn gold" data-act="edouard" ' + (cp.edouardUsed || cp.dip > FOF.EDOUARD_MAX || cp.gold < FOF.EDOUARD_COUT || cp.tyran || cp.attackedLast || cp.raidedLast ? 'disabled' : '') + '>Édouard : ' + FOF.EDOUARD_COUT + ' or → +1 diplomatie</button>');
    return '<div class="modal collect"><div class="pass" style="background:' + color(cp.id) + '33;border:1px solid ' + color(cp.id) + '">' + (net ? 'À vous de jouer, <b>' + esc(cp.name) + '</b> !' : 'Passez l’écran à <b>' + esc(cp.name) + '</b>') + '</div>' +
      '<div class="collect-top">' + FOF.heroImg(cp.leader) + '<div><div class="ribbon" style="background:' + color(cp.id) + ';color:#fff">' + esc(cp.name) + '</div><div class="muted">' + esc(FOF.LEADERS[cp.leader].name) + ' · tour ' + st.round + '</div></div></div>' +
      '<div class="gold-big ' + (net < 0 ? 'neg' : '') + '"><i class="coin"></i><span>' + (net >= 0 ? '+' : '-') + Math.abs(net) + '</span><small>écus ce tour</small></div>' +
      '<div class="ledger">' + rows.join('') + '<div class="lg tot"><span>Trésor</span><b>' + cp.gold + ' <i class="coin"></i></b></div></div>' +
      (c && c.taken ? '<p class="warn-line">' + c.taken + ' écus repris sur vos unités, qui ont déserté.</p>' : '') +
      (cp.gold < 0 ? '<p class="warn-line danger">Trésor négatif : ni recrutement ni construction.</p>' : '') +
      (cp.tyran ? '<p class="warn-line">Vous êtes Tyran : un de vos territoires se révoltera à la fin du tour.</p>' : '') +
      (acts.length ? '<div class="collect-acts">' + acts.join('') + '</div>' : '') +
      '<div class="actions"><button class="btn primary go" data-collectgo="1">Passer au recrutement →</button></div></div>';
  }
  var FACE = { 1: 'rotateX(0deg) rotateY(0deg)', 2: 'rotateY(-90deg)', 3: 'rotateX(-90deg)', 4: 'rotateX(90deg)', 5: 'rotateY(90deg)', 6: 'rotateY(180deg)' };
  var PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  function dieHTML(v, col, still, clic) {
    var faces = [[1, 'f1'], [2, 'f2'], [3, 'f3'], [4, 'f4'], [5, 'f5'], [6, 'f6']].map(function (f) {
      var pips = ''; for (var k = 1; k <= 9; k++) pips += '<i' + (PIPS[f[0]].indexOf(k) >= 0 ? ' class="on"' : '') + '></i>';
      return '<div class="face ' + f[1] + '">' + pips + '</div>';
    }).join('');
    return '<div class="die3d' + (still ? ' still' : '') + (clic ? ' clic' : '') + '" style="--dc:' + col + '"' + (clic ? ' data-reroll="1" role="button" tabindex="0" title="Cliquez pour relancer"' : '') + '><div class="cube" style="--final:' + FACE[v] + '">' + faces + '</div></div>';
  }
  // un camp du combat : les unités qui s'affrontent (et le dirigeant seulement s'il est engagé)
  function sideHTML(q, det, tot, die, units, lead, delay, dieOpt) {
    dieOpt = dieOpt || {};
    units = units || [];
    var troops = units.map(function (k) { var a = FOF.unitArt(k); return '<div class="trp' + (FOF.isElite(k) ? ' el' : '') + '">' + (a ? '<img src="' + a + '" alt="">' : '<div class="noart">' + esc(FOF.unitDef(k).name.slice(0, 2)) + '</div>') + '<span>' + esc(FOF.unitDef(k).name) + '</span></div>'; });
    if (lead) troops.unshift('<div class="trp lead">' + FOF.heroImg(q.leader, '') + '<span>' + esc(FOF.LEADERS[q.leader].name) + '</span></div>');
    if (!troops.length) troops.push('<div class="trp none"><img src="assets/images/garnison.jpg" alt=""><span>Garnison (aménagements)</span></div>');   // v1.9.15 : illustration de la garnison
    return '<div class="side" style="--sc:' + color(q.id) + '"><h4>' + blas(q.id, 26) + '<span>' + esc(q.name) + '</span></h4><div class="troops">' + troops.join('') + '</div>' + det.map(function (x) { return '<div class="kv"><span>' + esc(x[0]) + '</span><b class="num">+' + x[1] + '</b></div>'; }).join('') +
      (die ? (dieOpt.sans ? '' : dieHTML(die, color(q.id), dieOpt.still, dieOpt.clic)) + '<div class="total num' + (dieOpt.still ? '' : ' reveal') + '">' + tot + '</div>' + (dieOpt.msg ? '<div class="reroll-msg">' + dieOpt.msg + '</div>' : '') : '<div class="total num">' + tot + ' + ' + FOF.ic('dice', 16) + '</div>') + '</div>';
  }
  function attackHTML(m) {
    var tg = FOF.attackTargets(st, m.loc), p = FOF.cur(st);
    if (!tg.length) { modal = null; return null; }
    // v1.8 : la cible de l'attaque a son propre champ. Elle écrasait auparavant modal.kind,
    // qui sert à identifier la fenêtre : au rendu suivant la fenêtre d'attaque disparaissait,
    // ce qui rendait les Trébuchets inutilisables (le choix fermait l'écran sans rien faire).
    if (m.target === undefined) { m.target = tg[0].target; m.tkind = tg[0].kind; }
    var renf = FOF.renfortsHTML(st, m), pv = FOF.previewAttack(FOF.etatAvec(st, m.loc, m.avec), { loc: m.loc, target: m.target, kind: m.tkind });
    if (FOF.Combat && !m.prevu) { m.prevu = 1; FOF.Combat.prevoir((terre(m.loc) || {}).biome, [p.leader, st.players[m.target].leader]); }
    var d = st.players[m.target], prob = pv.auto ? 100 : Math.round(winProb(pv.A - pv.D) * 100);
    var h = ['<div class="modal attack"><h2>' + FOF.ic('swords', 22) + ' Déclarer la guerre - ' + esc(FOF.locName(st, m.loc)) + '</h2>'];
    h.push('<div class="section-title">Cible</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + tg.map(function (x) { var q = st.players[x.target]; return '<button class="btn small ' + (x.target === m.target && x.kind === m.tkind ? 'primary' : '') + '" data-tsel="' + x.target + '|' + x.kind + '">' + (x.kind === 'terr' ? 'Territoire de ' : 'Unités de ') + esc(q.name) + '</button>'; }).join('') + '</div>');
    h.push(renf);
    if (pv.lead) h.push('<div class="lead-warn">' + FOF.ic('warn', 17) + ' <b>' + esc(FOF.LEADERS[p.leader].name) + '</b> mène l’assaut en personne (+' + p.mod + (p.leader === 'odon' ? ', +1 par élite' : '') + '). En cas de défaite, vous céderez un territoire au vainqueur et votre dirigeant reviendra à votre capitale.</div>');
    h.push('<div class="duel">' + sideHTML(p, pv.detA, pv.A, 0, pv.att.map(function (u) { return u.key; }), pv.lead) + '<div class="vs">' + FOF.ic('swords', 22) + '</div>' + sideHTML(d, pv.detD, pv.D, 0, pv.du.map(function (u) { return u.key; }), pv.dl) + '</div>');
    // v1.9.19 - le coût en diplomatie est détaillé : attaque, rupture de pacte, unités spéciales détruites
    var couts = [];
    if (!d.tyran) couts.push('-1 attaque');
    if (p.pact === d.id) couts.push('-2 rupture du pacte (' + esc(d.name) + ' gagne +1)');
    if (pv.nSpe) couts.push('-' + pv.nSpe + ' pour ' + (pv.nSpe > 1 ? 'les ' + pv.nSpe + ' unités spéciales détruites' : 'l’unité spéciale détruite') + (pv.auto ? '' : ' si vous gagnez'));
    var total = pv.cost + (pv.auto ? pv.nSpe : 0);
    if (pv.auto) h.push('<p class="warn-line">Les unités spéciales seules ne se battent pas : elles sont <b>détruites d’office</b>.</p>');
    h.push('<div class="chances"><p class="ch-n"><b>' + prob + ' %</b><span>de chances de victoire</span></p><span class="ch-b" aria-hidden="true"><i style="width:' + prob + '%"></i></span></div><p class="ch-dip">' + dipIcon(20) + ' Diplomatie : <b class="num">' + (couts.length ? '-' + total + (pv.auto || !pv.nSpe ? '' : ' (-' + (total + pv.nSpe) + ' si vous gagnez)') : 'aucun coût (cible Tyran)') + '</b></p>' +
      (couts.length ? '<p class="muted">' + couts.join(' · ') + '</p>' : ''));
    h.push('<p class="muted">Si vous perdez, toutes vos unités engagées sont défaussées.</p><div class="actions"><button class="btn" data-close="1">Annuler</button><button class="btn attack-go" data-go="1">' + FOF.ic('swords', 17) + ' Lancer l’assaut</button></div></div>');
    return h.join('');
  }
  function dipLignes(c) { return (c.dip || []).map(function (x) { return '<p class="dip-loss">' + dipIcon(14) + ' ' + esc(x) + '</p>'; }).join(''); }
  /* v1.9.24 - égalité et Prêtresse : le jet suivant ne s'affiche qu'au clic sur le dé, par le joueur
     concerné (l'attaquant pour une égalité, le propriétaire de la Prêtresse pour sa relance). Si ce
     joueur est un bot ou joue sur un autre écran, le dé se relance tout seul après un court délai.
     Les valeurs sont celles tirées par le moteur : seule leur présentation est échelonnée. */
  function combatFrames(c) {
    var fr = [], a = st.players[c.att], d = st.players[c.def];
    c.rolls.forEach(function (r, i) {
      var a0 = r.a0 !== undefined ? r.a0 : r.a, d0 = r.d0 !== undefined ? r.d0 : r.d;
      fr.push(r.g ? { a: a0, d: d0, moved: 'a', egal: 1 } : { a: a0, d: d0 });
      if (r.pa) { fr[fr.length - 1].wait = { pid: a.id, nom: a.name, side: 'a', msg: 'Prêtresse : ' + esc(a.name) + ' relance son dé' }; fr.push({ a: r.a, d: d0, moved: 'a' }); }
      if (r.pd) { fr[fr.length - 1].wait = { pid: d.id, nom: d.name, side: 'd', msg: 'Prêtresse : ' + esc(d.name) + ' relance son dé' }; fr.push({ a: r.a, d: r.d, moved: 'd' }); }
      if (i < c.rolls.length - 1 && c.rolls[i + 1].g) fr[fr.length - 1].wait = { pid: a.id, nom: a.name, side: 'a', egal: 1, msg: 'Égalité ! ' + esc(a.name) + ' relance son dé' };
      else if (i < c.rolls.length - 1) fr[fr.length - 1].wait = { pid: a.id, side: 'both', msg: 'Égalité ! ' + esc(a.name) + ' relance les dés' };
    });
    return fr;
  }
  function peutCliquer(pid) { var q = st.players[pid]; return !!q && !q.bot && (!net || net.seatIndex() === pid); }
  var rerollT = null;
  function relancer() {
    if (!combatActuel()) return;
    var fr = combatFrames(combatActuel());
    if ((modal.f || 0) < fr.length - 1) {
      modal.f = (modal.f || 0) + 1; modal.fini = 0; if (FOF.sfx) FOF.sfx('dice3d');
      if (modal.f >= fr.length - 1) {   // dernier jet : le cor ou le luth, comme pour un combat d'un seul jet
        var c = combatActuel(), mine = net ? (net.seatIndex() === c.att ? c.win : net.seatIndex() === c.def ? !c.win : null) : c.win;
        if (mine !== null && FOF.sfx) setTimeout(function () { FOF.sfx(mine ? 'win' : 'loss'); }, 1350);
      }
    }
    render();
  }
  FOF.combatOuvert = function () { return !!(st && combatActuel()); };
  FOF.combatRevele = function () { var c = st && combatActuel(); if (!c || c.auto || !c.rolls.length) return true; return !!modal.fini && (modal.f || 0) >= combatFrames(c).length - 1; };
  // les dés en 3D suivent la fenêtre de combat ou celle de l'ordre de jeu. Un joueur à distance lance comme un ordinateur : les valeurs sont déjà les mêmes partout, et personne n'attend
  function campDes(q) { var h = !q.bot && (!net || net.seatIndex() === q.id); return { id: q.id, nom: q.name, couleur: color(q.id), moi: h, ordi: !h }; }
  // 1.0.1 : ce que montre la fenêtre de combat peinte (combat.js)
  function terre(loc) { return loc[0] === 't' ? st.map.terr[+loc.slice(1)] : null; }
  function vuCombat(c) {
    var t = terre(c.loc); function camp(q, det, f, l, lead) { return { nom: q.name, couleur: color(q.id), chef: q.leader, nomChef: FOF.LEADERS[q.leader].name, portrait: FOF.heroArt(q.leader), blason: blas(q.id, 62), engage: lead, det: det, force: f, troupes: l.length || lead ? l.map(function (k) { return { nom: FOF.unitDef(k).name, art: FOF.unitArt(k), elite: FOF.isElite(k) }; }) : [{ nom: GARNISON, art: 'assets/images/garnison.jpg' }] }; }
    return { bio: t && t.biome, nomBio: t ? FOF.BIOME_NAMES[t.biome] : '', A: camp(st.players[c.att], c.detA, c.A, c.unitsA || [], c.leadA), D: camp(st.players[c.def], c.detD, c.D, c.unitsD || [], c.leadD) };
  }
  var GARNISON = document.documentElement.lang === 'en' ? 'Garrison' : 'Garnison';
  function suivreDes() {
    var m = modal, c = combatActuel();
    if (m && m.kind === 'tirage') return FOF.DesJeu.suivre(m, function () { return FOF.Tirage.scene(st, m, st.players.map(campDes), render); });
    if (!c || c.auto || !c.rolls.length || $('modal').hidden) return FOF.DesJeu.suivre(null);
    FOF.DesJeu.suivre(m, function () {
      return FOF.DesJeu.combat(m, combatFrames(c), [campDes(st.players[c.att]), campDes(st.players[c.def])], [st.t0, c.id || c.n || st.turnNo, c.loc].join('-'), !concerne(c), function (quoi) {
        if (quoi === 'fin' && FOF.sfx) { var g = net ? (net.seatIndex() === c.att ? c.win : net.seatIndex() === c.def ? !c.win : null) : c.win; if (g !== null) FOF.sfx(g ? 'win' : 'loss'); }
        if (modal === m) render();
      });
    });
  }
  function combatHTML(c) {
    var a = st.players[c.att], d = st.players[c.def];
    if ((c.auto || !c.rolls.length) && FOF.Combat && FOF.Batailles) { var vs = vuCombat(c); vs.A.total = vs.D.total = null;
      return '<div class="modal battle cbm sansde awin">' + FOF.Combat.html({ titre: 'Bataille ' + deNom(FOF.locName(st, c.loc)), biome: vs.bio, nomBiome: vs.nomBio, A: vs.A, D: vs.D, fini: true, gagne: 0, verdict: 'Victoire ' + deNom(a.name), bas: FOF.Batailles.sansDe(a, d) + '<div class="des-faits">' + c.events.slice(1).map(function (e) { return '<p>' + esc(e) + '</p>'; }).join('') + dipLignes(c) + '</div><div class="actions"><button class="btn primary" data-close="1">Continuer</button></div>' }) + '</div>'; }
    if (c.auto || !c.rolls.length) return '<div class="modal battle awin"><h2>Bataille ' + deNom(FOF.locName(st, c.loc)) + '</h2>' +
      (FOF.Batailles ? FOF.Batailles.sansDe(a, d) : '') + '<div class="verdict">Victoire ' + deNom(a.name) + '</div><div>' + c.events.map(function (e) { return '<p>' + esc(e) + '</p>'; }).join('') + '</div>' + dipLignes(c) +
      '<div class="actions"><button class="btn primary" data-close="1">Continuer</button></div></div>';
    if (FOF.DesJeu.pret()) return FOF.DesJeu.html({ m: modal, vu: vuCombat(c), c: c, fr: combatFrames(c), titre: 'Bataille ' + deNom(FOF.locName(st, c.loc)), cote: function (k, v) { return k === 'a' ? sideHTML(a, c.detA, c.A + v, v, c.unitsA, c.leadA, 0, { sans: 1 }) : sideHTML(d, c.detD, c.D + v, v, c.unitsD, c.leadD, 0, { sans: 1 }); },
      verdict: c.win ? 'Victoire ' + deNom(a.name) : esc(d.name) + ' tient bon', suite: '<div class="des-faits">' + c.events.slice(1).map(function (e) { return '<p>' + esc(e) + '</p>'; }).join('') + dipLignes(c) + '</div><div class="actions"><button class="btn primary" data-close="1">Continuer</button></div>' });
    var fr = combatFrames(c), fi = Math.min(modal && modal.f || 0, fr.length - 1), f = fr[fi], fin = fi >= fr.length - 1 && !!modal.fini;   // v1.9.36 : rien ne dit qui gagne tant que les dés roulent
    if (fi >= fr.length - 1 && !modal.fini && !roulT) { var mR = modal; roulT = setTimeout(function () { roulT = null; if (modal === mR) { modal.fini = Date.now(); render(); } else if (modal && modal.kind === 'combat') render(); }, 1500); }
    var w = f.wait, clic = w && peutCliquer(w.pid);
    if (w && !clic) { if (!rerollT) rerollT = setTimeout(function () { rerollT = null; relancer(); }, 1500); }
    var msgA = w && (w.side === 'a' || w.side === 'both') ? (clic ? w.msg+ '' : w.msg + '…') : '';
    var msgD = w && w.side === 'd' ? (clic ? w.msg+ '' : w.msg + '…') : '';
    var optA = { still: fin || fi > 0 && f.moved !== 'a' && f.moved !== undefined, clic: clic && w.side !== 'd', msg: msgA };
    var optD = { still: fin || fi > 0 && f.moved !== 'd' && f.moved !== undefined, clic: clic && w.side === 'd', msg: msgD };
    var nRel = 0; for (var k = 0; k < fi; k++) if (fr[k].wait && (fr[k].wait.side === 'both' || fr[k].wait.egal)) nRel++;
    var notes = []; fr.slice(1, fi + 1).forEach(function (x) { if (x.moved && !x.egal) notes.push((x.moved === 'a' ? 'Prêtresse : ' + esc(a.name) : 'Prêtresse : ' + esc(d.name)) + ' a relancé (' + (x.moved === 'a' ? x.a : x.d) + ')'); });
    return '<div class="modal battle ' + (fin ? (c.win ? 'awin' : 'dwin') : 'pending') + '"><h2>Bataille ' + deNom(FOF.locName(st, c.loc)) + '</h2><div class="duel">' + sideHTML(a, c.detA, c.A + f.a, f.a, c.unitsA, c.leadA, 0, optA) + '<div class="vs">' + FOF.ic('swords', 22) + '</div>' + sideHTML(d, c.detD, c.D + f.d, f.d, c.unitsD, c.leadD, 0, optD) + '</div>' +
      (nRel ? '<p class="muted">Égalité : relancé ' + nRel + ' fois.</p>' : '') +
      notes.map(function (n) { return '<p class="muted">' + n + '</p>'; }).join('') +
      (clic ? '<div class="actions relance"><button class="btn primary" data-reroll="1">' + (w.side === 'both' ? 'Relancer les dés' : 'Relancer mon dé') + '</button></div>' : '') +
      (fin ? '<div class="verdict">' + (c.win ? 'Victoire de ' + esc(a.name) : esc(d.name) + ' tient bon') + '</div><div>' + c.events.map(function (e) { return '<p>' + esc(e) + '</p>'; }).join('') + '</div>' + dipLignes(c) +
        '<div class="actions"><button class="btn primary" data-close="1">Continuer</button></div>' : '') + '</div>';
  }
  /* ---------- fin de partie : le bilan, façon tableau de campagne ---------- */
  function endStatsHTML() {
    var w = st.winner ? st.players[st.winner.pid] : null;
    var mins = Math.max(1, Math.round((Date.now() - (st.t0 || Date.now())) / 60000));
    var rows = st.players.slice().sort(function (x, y) { return (y.alive ? 1 : 0) - (x.alive ? 1 : 0) || FOF.terrOf(st, y.id).length - FOF.terrOf(st, x.id).length; });
    // v1.9.24 : cases parcourues (unités et dirigeant) et pourcentage de batailles gagnées (créateur, 08/10/2026)
    var head = ['Dirigeant', 'Terr.', 'Record', 'Temples', 'Cités', 'Forts', 'Or', 'Dipl.', 'Recrues', 'Bâtis', 'Cases parcourues', 'Batailles', '% gagnées'];
    var h = ['<div class="modal endstats"><h2>' + FOF.ic('scroll', 22) + ' Bilan de la partie</h2>',
      '<p class="muted">' + st.round + ' tours · ' + mins + ' min · ' + st.players.length + ' joueurs' + (w ? ' · vainqueur : ' + esc(w.name) : '') + '</p>',
      '<div class="statwrap"><table class="stats"><thead><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>'];
    rows.forEach(function (q) {
      var t = q.tally || {};
      h.push('<tr class="' + (w && q.id === w.id ? 'win' : q.alive ? '' : 'out') + '" style="--pc:' + color(q.id) + '"><td class="who"><span><span class="dot" style="background:' + color(q.id) + '"></span>' + esc(q.name) + (q.bot ? ' ' + FOF.ic('helm', 12) : '') + '</span><small>' + esc(FOF.LEADERS[q.leader].name) + (q.tyran ? ' · Tyran' : '') + (q.alive ? '' : ' · éliminé') + '</small></td>' +
        [FOF.terrOf(st, q.id).length, t.peak || 0, FOF.countBld(st, q.id, 'T'), FOF.countBld(st, q.id, 'Ci'), FOF.countBld(st, q.id, 'F'), q.gold, q.tyran ? '-' : q.dip, t.recruit || 0, t.build || 0, t.cases || 0, t.battles || 0, t.battles ? Math.round(100 * (t.wins || 0) / t.battles) + ' %' : '-'].map(function (x) { return '<td class="num">' + x + '</td>'; }).join('') + '</tr>');
    });
    h.push('</tbody></table></div><div class="actions"><button class="btn" data-closestats="1">Retour</button><button class="btn primary" data-act="newgame">Revenir au menu</button></div></div>');
    return h.join('');
  }

  /* ---------- glossaire ---------- */
  // texte réécrit par le créateur du jeu (v1.9) - ne pas reformuler sans son accord
  var GLOSS = [
    ['Case', 'Un territoire ou une zone de mer.'],
    ['Territoire', 'Une case de terre. Il en existe 4 types : plaines, forêts, montagnes, marécage.'],
    ['Zone de mer', 'Une étendue d’eau. On ne s’y bat jamais, et il faut partir d’un port pour y entrer (sauf le Corbeau messager).'],
    ['Neutre', 'Territoire sans maître. Votre dirigeant peut le conquérir s’il y est resté depuis votre tour précédent.'],
    ['Capitale', 'La case de départ de votre dirigeant : +3 en défense. Si vous la perdez, vous perdez la partie.'],
    ['Dirigeant', 'Votre héros. Aucune solde ; il ajoute son bonus au combat sur sa case, et lui seul peut conquérir un territoire neutre.'],
    ['Unité d’élite', 'Une troupe qui se bat. Sa puissance dépend du terrain de la case. Elle peut pacifier un aménagement.'],
    ['Unité spéciale', 'Une unité qui ne combat pas et qui a un effet propre (diplomatie, or, conversion…). Attaquée seule, sans élite ni dirigeant, elle est détruite d’office ; la détruire coûte 1 de diplomatie à l’assaillant.'],
    ['Aménagement', 'Campement, fort, port, cité, temple ou ambassade. Il appartient à un joueur, qui peut être différent du maître du territoire.'],
    ['Solde', 'Le coût par tour d’une unité. À la collecte, les revenus moins la solde des unités sont calculés et appliqués au trésor (valeur positive ou négative). Si le trésor passe sous 0, vous reprenez des pièces posées sur vos unités jusqu’à le ramener à 0 ; toute unité dont vous reprenez une pièce est renvoyée. Tant que le trésor est négatif, ni recrutement ni construction.'],
    ['Conquérir', 'Prendre un territoire neutre avec son dirigeant, ou garder un territoire ennemi après une victoire (les aménagements restent à leur propriétaire).'],
    ['Dévaster', 'Dépenser 1 de diplomatie supplémentaire pour détruire tous les aménagements sur la case. Attention : un temple détruit de cette manière coûte un autre point de diplomatie.'],
    ['Pacifier', 'Sur un de vos territoires où restent des aménagements d’un autre joueur : une unité d’élite qui y est depuis votre tour précédent convertit l’aménagement le moins cher. Une seule pacification par tour.'],
    ['Convertir', 'Changer le propriétaire d’un aménagement.'],
    ['Remplacer', 'Changer le type d’un de vos aménagements en payant le prix du nouveau. L’ancien disparaît.'],
    ['Diplomatie', 'Des points que vous gagnez ou perdez selon ce que vous faites aux autres joueurs.'],
    ['Tyran', 'Ce que devient celui qui attaque sans diplomatie : il n’en gagne plus, tout le monde peut l’attaquer gratuitement, et un de ses territoires se révolte à chaque tour.'],
    ['Pacte', 'Accord de non-agression apporté par l’Ambassadeur. Le rompre en attaquant coûte 2 diplomatie (en plus de l’attaque), et le trahi en gagne 1. Si l’ambassadeur quitte la capitale, pour quelque raison que ce soit, son propriétaire perd 1 diplomatie.'],
    ['Marché', 'Les 5 cartes face visible. Un achat et une défausse par tour.'],
    ['Réserver', 'Pendant le recrutement, à la place de votre achat du tour, payer 1 or pour sortir une carte du marché, même sans remplir ses conditions. Elle occupe un de vos 4 emplacements et coûte 1 or par tour. Dès votre tour suivant, vous pouvez la recruter à son prix au lieu d’acheter au marché.'],
    ['Déployer', 'Poser l’unité achetée sur un de vos territoires qui possède l’aménagement demandé par sa carte.']
  ];
  function glossHTML() {
    return '<div class="modal gloss"><h2>' + FOF.ic('book', 22) + ' Glossaire</h2><div class="glosswrap"><dl>' +
      GLOSS.map(function (g) { return '<dt>' + esc(g[0]) + '</dt><dd>' + esc(g[1]) + '</dd>'; }).join('') +
      '</dl></div><div class="actions"><button class="btn primary" data-close="1">Fermer</button></div></div>';
  }

  /* ---------- le deck, consultable à tout moment ---------- */
  function deckHTML() {
    function group(list) {
      var c = {}; list.forEach(function (k) { c[k] = (c[k] || 0) + 1; });
      return Object.keys(c).sort(function (x, y) { return FOF.unitDef(x).name.localeCompare(FOF.unitDef(y).name); })
        .map(function (k) { return '<li class="' + (FOF.isElite(k) ? 'el' : 'sp') + '" data-key="' + k + '"><b>' + c[k] + '×</b> ' + esc(FOF.unitDef(k).name) + '<small>' + (FOF.isElite(k) ? 'élite' : 'spéciale') + ' · solde ' + FOF.unitDef(k).upkeep + '</small></li>'; }).join('');
    }
    // v1.9.2 : la zone de recrutement est consultable ici à tout moment, et survoler n'importe
    // quelle ligne affiche la carte en grand (le survol marche sur tout élément [data-key]).
    var zone = st.zone.filter(Boolean).map(function (k) {
      var ar = FOF.unitArt(k);
      return '<div class="zcard" data-key="' + k + '">' + (ar ? '<img src="' + ar + '" alt="">' : '<img src="assets/cardback.jpg" alt="">') +
        '<span>' + esc(FOF.unitDef(k).name) + '</span></div>';
    }).join('');
    return '<div class="modal deckview"><h2>' + FOF.ic('cards', 22) + ' Le deck</h2>' +
      '<div class="section-title">Le marché</div>' +
      '<div class="zonestrip">' + (zone || '<span class="muted">Zone vide</span>') + '</div>' +
      '<p class="muted" style="margin-top:12px">Il reste <b class="num">' + st.deck.length + '</b> cartes à piocher et <b class="num">' + st.discard.length + '</b> à la défausse. L’ordre de la pioche reste secret. <b>Passez sur une carte, ou touchez-la, pour la voir en grand.</b></p>' +
      '<div class="deckcols"><div><div class="section-title">Encore dans la pioche</div><ul class="decklist">' + (group(st.deck) || '<li class="muted">Pioche vide</li>') + '</ul></div>' +
      '<div><div class="section-title">Défausse</div><ul class="decklist">' + (group(st.discard) || '<li class="muted">Rien pour l’instant</li>') + '</ul></div></div>' +
      '<div class="actions"><button class="btn primary" data-close="1">Fermer</button></div></div>';
  }

  // 1.0.1 : la ligne « égalité » de l'aide suit la règle de la partie ouverte (une partie commencée avant garde l'ancienne)
  function aideHTML() { return st && !st.attSeul ? helpHTML() : helpHTML().replace(/<li>[^<]*\(c[^<]*<\/li>/, '<li>Égalité : l’attaquant relance son dé, le défenseur garde le sien.</li>'); }
  function helpHTML() {
    var v = st.victory, B = FOF.BUILDINGS, n = st.n;
    function bl(k) { return '<b>' + B[k].name + '</b> ' + B[k].cost + ' or'; }
    return '<div class="modal help"><h2>' + FOF.ic('help', 22) + ' Les règles</h2><div class="livre">' +

      '<div class="section-title">Le but</div>' +
      '<p>Trois façons de gagner. La victoire est <b>immédiate</b> dès qu’une condition est remplie. À ' + n + ' joueurs :</p>' +
      '<ul class="rules-l"><li><b>Militaire</b> - contrôler <b>' + v.mil + ' territoires</b>, votre capitale comprise.</li>' +
      '<li><b>Religieuse</b> - posséder <b>' + v.rel + ' temples</b>, y compris en terre étrangère.</li>' +
      '<li><b>Diplomatique</b> - atteindre <b>' + v.dip + ' de diplomatie</b>.</li></ul>' +

      '<div class="section-title">Qui commence</div>' +
      '<p>Chacun lance un dé. Le plus haut commence, puis on joue du plus haut au plus bas. En cas d’égalité, seuls les ex æquo relancent, pour les places qu’ils se disputent. L’ordre se lit en haut de l’écran, de gauche à droite.</p>' +

      '<div class="section-title">Le tour, en quatre phases</div>' +
      '<ol class="rules-l"><li><b>Collecte</b> - Vous touchez 1 or par territoire, 1 de plus par cité, et ce que rapportent vos unités spéciales. Vous payez ensuite la solde de vos unités. Si vous ne pouvez pas assurer la solde de vos unités, reprenez sur elles le nombre de pièces manquant. Une unité sur laquelle vous reprenez au moins une pièce déserte.</li>' +
      '<li><b>Recrutement</b> - Vous achetez et défaussez des unités du marché. Le prix d’achat est égal à la solde de la carte. Le marché est partagé par tous les joueurs.</li>' +
      '<li><b>Réserver une carte</b> - Chaque tour, vous achetez ou vous réservez, pas les deux. Réserver : payez 1 or pour sortir une carte du marché, même sans remplir ses conditions. Grisée, elle occupe un de vos 4 emplacements sans être déployée, et coûte 1 or par tour après les soldes : si vous ne pouvez pas payer, elle part à la défausse. Dès votre recrutement suivant, vous pouvez la recruter au lieu d’acheter au marché, à son prix et à ses conditions. La défausser compte comme votre licenciement du tour.</li>' +
      '<li><b>Militaire</b> - Vous déplacez vos pions, lancez des assauts, conquérez ou pacifiez des territoires, et utilisez vos unités spéciales.</li>' +
      '<li><b>Construction</b> - Vous construisez ou remplacez vos aménagements.</li></ol>' +

      '<div class="section-title">Se déplacer</div>' +
      '<p>Cliquez sur un de vos pions pour le déplacer sur les cases atteignables en surbrillance. Le nombre en bas à gauche d’un pion indique les cases qu’il lui reste. Un pion qui lance un assaut ne peut plus se déplacer.</p>' +
      '<p><b>Cases maritimes</b> - Pour <b>prendre la mer</b> il faut partir d’un territoire qui porte un port - le vôtre ou celui d’un autre joueur. Une fois en mer, vous pouvez débarquer sur toutes les côtes voisines de la zone, port ou pas.</p>' +
      '<p><b>Unités côtières</b> - L’Émissaire en nef, l’Exploratrice et le Caboteur ne vont que sur les zones de mer et les territoires côtiers.</p>' +

      '<div class="section-title">Conquérir un territoire neutre</div>' +
      '<p>Lorsque vous conquérez un territoire, il devient vôtre et vous pouvez construire dessus dès la phase de construction qui suit. Seul votre <b>dirigeant</b> peut le faire, et il doit se trouver sur le territoire neutre <b>depuis votre tour précédent</b>. Le bouton « Conquérir » apparaît alors dans son menu.</p>' +

      '<div class="section-title">Combattre</div>' +
      '<p>Amenez vos unités sur la case visée, puis cliquez sur cette case. Toutes vos unités présentes combattent ensemble.</p>' +
      '<ul class="rules-l"><li><b>Attaquant</b> : 1 dé + la puissance de chaque élite <b>selon le terrain de la case</b> + son dirigeant s’il est présent.</li>' +
      '<li><b>Défenseur</b> : 1 dé + ses unités + son dirigeant + la défense de <b>ses</b> aménagements sur la case + <b>3</b> si c’est sa capitale.</li>' +
      '<li>Égalité : on relance les dés (cliquez sur le dé).</li>' +
      '<li>Chaque attaque coûte <b>1 diplomatie</b>, sauf contre un Tyran.</li>' +
      '<li>Si votre dirigeant menait l’assaut et que vous perdez, vous cédez un territoire au vainqueur. Votre dirigeant rentre à votre capitale.</li></ul>' +

      '<div class="section-title">Bâtir</div>' +
      '<p>En phase de construction, cliquez sur un de vos territoires. Vous pouvez construire <b>trois aménagements sur votre capitale, deux sur les autres territoires</b>, jamais deux du même type - sauf le campement. L’ambassade occupe un emplacement comme les autres mais ne peut être construite que sur la capitale.</p>' +
      '<ul class="rules-l"><li>' + bl('C') + ' · +1 en défense.</li>' +
      '<li>' + bl('F') + ' · +3 en défense.</li>' +
      '<li>' + bl('P') + ' · +1 en défense et permet d’embarquer.</li>' +
      '<li>' + bl('Ci') + ' · +1 or à chaque collecte.</li>' +
      '<li>' + bl('T') + ' · compte pour la victoire religieuse. Le détruire coûte 1 de diplomatie supplémentaire à l’assaillant. Un Maître d’œuvre peut le fortifier (+2 en défense, une seule fois).</li>' +
      '<li>' + bl('A') + ' · dans votre capitale uniquement, une seule. Chaque gain de diplomatie obtenu par une action vous en rapporte <b>1 de plus</b>, sauf si le contraire est précisé sur l’unité spéciale qui permet le gain.</li></ul>' +
      '<p>Vous pouvez aussi <b>remplacer</b> un de vos aménagements en payant le prix du nouveau, ou <b>transférer votre capitale</b> sur un de vos territoires pour 8 or - votre Ambassade est alors <b>détruite</b>.</p>' +

      '<div class="section-title">Diplomatie et tyrannie</div>' +
      '<p>La diplomatie peut vous faire gagner, et c’est aussi elle qui paie vos attaques. Chaque joueur commence la partie avec <b>3 or</b> et <b>2 de diplomatie</b>.</p>' +
      '<ul class="rules-l"><li>Vous en <b>perdez</b> 1 point par attaque, 1 par unité spéciale détruite, 2 de plus si vous rompez un pacte, 1 de plus pour dévaster et 1 de plus par temple rasé. La Calomniatrice adverse peut aussi vous en retirer 2.</li>' +
      '<li>Vous en <b>gagnez</b> avec le Corbeau messager, les Émissaires (à cheval et en nef), le Pèlerin, le Héraut et le Chroniqueur (1 par bataille gagnée).</li>' +
      '<li>Vous en gagnez aussi <b>1</b> quand un adversaire vous délivre un Corbeau messager ou un Émissaire, quand un Pèlerin visite votre temple, et quand un adversaire rompt le pacte qui vous liait. Si ce gain vous fait atteindre la victoire diplomatique, vous gagnez ; si le joueur actif l’atteint en même temps, c’est lui qui l’emporte. Un Tyran ne gagne rien.</li>' +
      '<li>À <b>0</b>, un joueur qui attaque quand même devient <b>Tyran</b> : il ne gagne plus jamais de diplomatie, tout le monde peut l’attaquer sans rien payer, et un de ses territoires se révolte à chaque tour.</li>' +
      '<li>Un territoire qui s’est soulevé contre un tyran ne peut plus être conquis par ce dernier tant qu’un autre joueur ne l’a pas repris.</li></ul>' +

      '<div class="section-title">Fin de partie</div>' +
      '<p>Un joueur qui perd sa capitale est <b>éliminé</b>. S’il ne reste qu’un joueur en vie, il l’emporte. Une partie laissée de côté plus de 48 heures est abandonnée.</p>' +

      '</div><div class="actions"><button class="btn primary" data-close="1">Fermer</button></div></div>';
  }

  /* ================= événements ================= */
  document.addEventListener('click', function (e) {
    if (!st) return;
    if (radial && !e.target.closest('#radial')) radial = null;
    if (e.target.closest('#boardWrap') && !e.target.closest('#popover') && !e.target.closest('#radial')) { if (p3() ? !p3().aGlisse : !dragMoved) boardClick(e); return; }
    var el = e.target.closest('[data-capitalgo],[data-replacego],[data-setstyle],[data-setspeed],[data-setbot],[data-setanim],[data-setdes],[data-setstats],[data-settchat],[data-setqual],[data-pause],[data-resume],[data-surrender],[data-endstats],[data-closestats],[data-closeradial],[data-rpick],[data-pion],[data-rpop],[data-act],[data-buy],[data-reserve],[data-vreserve],[data-resrecrut],[data-resdrop],[data-discard],[data-defausseok],[data-move],[data-conquer],[data-pacify],[data-effect],[data-build],[data-replace],[data-capital],[data-cede],[data-attack],[data-renfort],[data-membre],[data-ensemble],[data-close],[data-resolve],[data-dcoin],[data-defgo],[data-tsel],[data-go],[data-next],[data-closepop],[data-cancel],[data-mini],[data-reste],[data-hidemarket],[data-showmarket],[data-heroinfo],[data-collectgo],[data-undo],[data-release],[data-killgo],[data-stack],[data-backphase],[data-spy],[data-spyview],[data-spydecide],[data-reroll],[data-yusuf],[data-yusufgo],[data-closeproche],[data-kick],[data-kickgo],[data-collecte]');
    if (!el) return;
    var ds = el.dataset, p = FOF.cur(st);
    if (ds.closeproche) { if (procheT) { clearTimeout(procheT); procheT = null; } modal = null; return render(); }
    if (ds.reroll) { var frR = combatActuel() && combatFrames(combatActuel())[modal.f || 0]; if (frR && frR.wait && peutCliquer(frR.wait.pid)) relancer(); return; }
    var VIEW = ds.undo || ds.release || ds.stack || ds.capital || ds.capitalgo || ds.setstyle !== undefined || ds.setspeed !== undefined || ds.setbot !== undefined || ds.setanim !== undefined || ds.setdes !== undefined || ds.setstats !== undefined || ds.settchat !== undefined || ds.setqual !== undefined || ds.pause || ds.resume || ds.surrender || ds.closeradial || ds.pion || ds.closepop || ds.vreserve || ds.cancel || ds.hidemarket || ds.showmarket || ds.close || ds.heroinfo || ds.endstats || ds.closestats || ds.act === 'newgame';
    if (FOF.sfx) FOF.sfx(clickSound(ds));
    if (ds.kick !== undefined) { modal = { kind: 'kickc', pid: +ds.kick }; return render(); }
    if (ds.kickgo !== undefined) { modal = null; if (net && net.isHost()) espionEnLigne({ type: 'exclure', pid: +ds.kickgo }); return render(); }
    if (ds.surrender) {
      var sid = quiAbandonne();
      if (dernierHumain(sid)) return arreterPartie();
      modal = null;
      return dispatch({ type: 'surrender', pid: sid }, false, true);
    }
    if (ds.endstats) { modal = { kind: 'endstats' }; return render(); }
    if (ds.closestats) { modal = null; return render(); }
    if (ds.close && modal && (modal.kind === 'tirage' || modal.kind === 'gloss' || modal.kind === 'deck' || modal.kind === 'edouardc' || modal.kind === 'yusufc' || modal.kind === 'settings' || modal.kind === 'capitalc' || modal.kind === 'replacec' || modal.kind === 'killc' || modal.kind === 'stack' || modal.kind === 'spy')) { modal = prevModal; prevModal = null; return render(); }
    if (ds.heroinfo !== undefined) { modal = { kind: 'hero', pid: +ds.heroinfo }; return render(); }   // v1.9.15 : le joueur d'id 1 voyait sa propre fiche
    if (ds.closeradial) { radial = null; return render(); }
    if (ds.rpick) { var rp = ds.rpick; radial = { loc: radial.loc, x: radial.x, y: radial.y }; if (rp !== 'L') radial.uid = +rp; return render(); }
    if (ds.pion) { if (pop) ouvrirRoue(pop.loc, ds.pion); render(); var rb = document.querySelector('#radial .rbtn:not(:disabled)'); if (rb && e.detail === 0) rb.focus(); return; }   // au clavier, on entre dans la roue
    if (ds.rpop) { var ra2 = radial; radial = null; if (p3()) { var pr = p3().ecran(ra2.loc); pop = { loc: ra2.loc, x: pr.x, y: pr.y, cible: ra2.uid }; return render(); } var aw = FOF.Board.anchor(ra2.loc), bw = FOF.Board.bounds(), scw = +$('boardWrap').dataset.scale; pop = { loc: ra2.loc, x: (aw.x - bw.x) * scw, y: (aw.y - bw.y) * scw, cible: ra2.uid }; return render(); }
    if (radial && (ds.move || ds.ensemble || ds.conquer || ds.attack || ds.pacify || ds.effect)) radial = null;
    if (ds.collecte) { modal = { kind: 'turn' }; return render(); }
    if (ds.collectgo) { modal = null; if (st.phase === 'collect' && !st.pending.length) return dispatch({ type: 'nextPhase' }); return render(); }
    // Espion : action hors tour (force), puis la modale montre la carte à son seul propriétaire
    if (ds.spy !== undefined) { var spid = +ds.spy; if (net) return espionEnLigne({ type: 'spy', pid: spid }, function () { openOver('spy', { pid: spid }); render(); }); dispatch({ type: 'spy', pid: spid }, true, true); if (!err) openOver('spy', { pid: spid }); return; }
    if (ds.spyview !== undefined) return openOver('spy', { pid: +ds.spyview });
    if (ds.spydecide === '1' && FOF.Debut && st.deck.length) { modal = { kind: 'discardc', key: st.deck[st.deck.length - 1], spy: true, avant: modal, action: { type: 'spyDecide', pid: modal.pid, discard: true } }; return render(); }
    if (ds.spydecide !== undefined) { var sm = modal, ad = { type: 'spyDecide', pid: sm.pid, discard: ds.spydecide === '1' }; modal = prevModal; prevModal = null; if (net) return espionEnLigne(ad); return dispatch(ad, true, true); }
    if (!VIEW && !myTurn()) { err = 'Ce n’est pas à vous de jouer.'; pop = null; return render(); }
    if (ds.undo) return undoMove();
    if (ds.backphase) { mode = null; pop = null; modal = null; return dispatch({ type: 'prevPhase' }); }
    if (ds.release) { modal = { kind: 'killc', uid: +ds.release }; return render(); }
    if (ds.killgo) { var uk = modal.uid; modal = null; return dispatch({ type: 'release', uid: uk }); }
    if (ds.stack) { modal = { kind: 'stack', loc: ds.stack }; return render(); }
    if (ds.next) { if (mode && mode.kind === 'deploy') { err = 'Déployez d’abord votre unité sur un territoire qui clignote, ou annulez l’achat.'; marketOpen = grandParDefaut(); return render(); } mode = null; pop = null; modal = null; return dispatch({ type: 'nextPhase' }); }
    if (ds.act === 'edouard') { openOver('edouardc'); return; }
    if (ds.yusuf) { openOver('yusufc'); return; }
    if (ds.yusufgo) { modal = prevModal; prevModal = null; marketOpen = grandParDefaut(); return dispatch({ type: 'yusuf' }); }
    if (ds.act === 'edouardgo') { modal = prevModal; prevModal = null; return dispatch({ type: 'edouard' }); }
    // v1.8 : pause - on quitte l'écran de jeu sans rien abandonner. La sauvegarde locale et le
    // salon en ligne restent en place ; la règle des 48 h existante ferme la partie si personne ne revient.
    if (ds.setstyle !== undefined) {
      FOF.setMapStyle(ds.setstyle);
      if (st) FOF.Board.prepare(st, $('baseCv'), function () { render(); });
      return render();
    }
    if (ds.setbot !== undefined) { FOF.botChanger(st, ds.setbot); return render(); }
    if (ds.setspeed !== undefined) {
      botSpeed = ds.setspeed; try { localStorage.setItem('fof-botspeed', botSpeed); } catch (e2) {}
      return render();
    }
    if (ds.setqual !== undefined) { FOF.choisirQualite(ds.setqual); return render(); }
    if (ds.settchat !== undefined) { FOF.tchatCouper(ds.settchat === '0'); return render(); }
    if (ds.setstats !== undefined) { FOF.statsChoisir(ds.setstats === '1'); return render(); }
    if (ds.setdes !== undefined) return FOF.Blasons.montrer(ds.setdes === '1');
    if (ds.setanim !== undefined) {
      FOF.animOn = ds.setanim === '1';
      try { localStorage.setItem('fof-anim', FOF.animOn ? '1' : '0'); } catch (e3) {}
      document.body.classList.toggle('no-anim', !FOF.animOn);
      return render();
    }
    if (ds.resume) { setPause(false); return; }
    if (ds.pause) {
      if (net) { net.stop(); net = null; }
      document.body.classList.remove('online');
      st = null; modal = null; $('modal').hidden = true; $('game').hidden = true; FOF.showSetup(); return;
    }
    if (ds.act === 'newgame') { if (net) { net.stop(); net = null; FOF.clearOnline(); } else { FOF.statsAbandon(st); FOF.clearSaved(); } document.body.classList.remove('online'); st = null; modal = null; $('modal').hidden = true; $('game').hidden = true; FOF.showSetup(); return; }
    if (ds.closepop) { pop = null; err = ''; return render(); }
    if (ds.cancel) { var wasDeploy = mode && mode.kind === 'deploy' ? mode : null; mode = null; if (wasDeploy) marketOpen = wasDeploy.grand || grandParDefaut(); return render(); }
    if (ds.hidemarket) { marketOpen = false; return render(); }
    if (ds.showmarket) { marketOpen = true; return render(); }
    if (ds.buy !== undefined) {
      return deployer(st.zone[+ds.buy], { type: 'buy', slot: +ds.buy });
    }
    if (ds.reserve !== undefined) return dispatch({ type: 'reserveZone', slot: +ds.reserve });
    if (ds.vreserve) { modal = { kind: 'reserve', uid: +ds.vreserve }; return render(); }
    if (ds.resrecrut) { var rz = FOF.reservesDe(st, FOF.cur(st).id).filter(function (r) { return r.uid === +ds.resrecrut; })[0]; modal = null; return rz ? deployer(rz.key, { type: 'recruitReserve', uid: rz.uid }) : render(); }
    if (ds.resdrop) { var aj = modal, rj = FOF.reservesDe(st, st.cur).filter(function (x) { return x.uid === +ds.resdrop; })[0]; if (!rj) return; return demander(rj.key, { type: 'dropReserve', uid: rj.uid }, aj); }
    if (ds.discard !== undefined) return demander(st.zone[+ds.discard], { type: 'discardZone', slot: +ds.discard });
    if (ds.defausseok && modal) { var aOk = modal.action, spyOk = modal.spy; modal = null; if (!spyOk) return dispatch(aOk); modal = prevModal; prevModal = null; return net ? espionEnLigne(aOk) : dispatch(aOk, true, true); }
    if (ds.reste) { montrerReste(); return render(); }
    if (ds.mini) {
      var u = st.units.filter(function (x) { return x.uid === +ds.mini; })[0]; if (!u) return;
      sel = u.pos; pop = null;
      if (st.phase === 'military') startMove(u.uid);
      return render();
    }
    if (ds.membre && mode && mode.tous) { var gr = mode.tous.map(function (x) { return x.id; }).filter(function (i) { var y = mode.groupe.some(function (x) { return x.id === i; }); return i === ds.membre ? !y : y; }); if (gr.length) partirEnsemble(mode.depuis, gr); return render(); }
    if (ds.ensemble) { if (partirEnsemble(ds.ensemble)) pop = null; return render(); }
    if (ds.move) { if (startMove(ds.move === 'L' ? 'L' : +ds.move)) pop = null; return render(); }
    if (ds.conquer) return dispatch({ type: 'conquer' });
    if (ds.pacify) return dispatch({ type: 'pacify', uid: +ds.pacify, tid: +sel.slice(1) }, true);
    if (ds.effect) return dispatch({ type: 'effect', uid: +ds.effect, arg: ds.arg !== undefined ? +ds.arg : undefined }, true);
    if (ds.build) { var tb = performance.now(); if (tb - dernierBati < 350) return; dernierBati = tb; }   // un double clic ne bâtit qu'une fois
    if (ds.build) return dispatch({ type: 'build', tid: +ds.tid, btype: ds.build }, true);
    // v1.9.9 - un remplacement rase un aménagement payé : on demande confirmation.
    if (ds.replace) return openOver('replacec', { tid: +ds.tid, idx: +ds.idx, btype: ds.replace });
    if (ds.replacego) { var rm = modal; modal = prevModal; prevModal = null; return dispatch({ type: 'replace', tid: rm.tid, idx: rm.idx, btype: rm.btype }, true); }
    // v1.8 : un clic malheureux transférait la cour et coûtait 10 or sans prévenir (signalé en playtest).
    if (ds.capital) return openOver('capitalc', { tid: +ds.capital });
    if (ds.capitalgo) { var tidc = modal.tid; modal = prevModal; prevModal = null; return dispatch({ type: 'moveCapital', tid: tidc }); }
    if (ds.attack) { pop = null; modal = { kind: 'attack', loc: ds.attack, withLeader: false, avec: (ds.avec || '').split(',').filter(Boolean) }; return render(); }
    if (ds.tsel) { var parts = ds.tsel.split('|'); modal.target = +parts[0]; modal.tkind = parts[1]; return render(); }
    if (ds.go) { var m = modal; modal = null; return dispatch({ type: 'attack', loc: m.loc, target: m.target, kind: m.tkind, withLeader: !!m.withLeader }, false, false, (m.avec || []).map(function (i) { return { type: 'move', piece: i === 'L' ? 'L' : +i, to: m.loc }; })); }
    if (ds.renfort) { var ir = modal.avec.indexOf(ds.renfort); if (ir < 0) modal.avec.push(ds.renfort); else modal.avec.splice(ir, 1); return render(); }
    if (ds.resolve === 'raze') return dispatch({ type: 'resolve', idx: +ds.idx });
    if (ds.resolve) return dispatch({ type: 'resolve', choice: ds.resolve });
    if (ds.dcoin) {
      var pdD = st.pending[0]; if (!pdD || pdD.type !== 'deficit' || !defSel) return;
      var parts = ds.dcoin.split('|'), uidD = +parts[0], iD = +parts[1], curD = defSel.c[uidD] || 0;
      defSel.c[uidD] = iD < curD ? iD : iD + 1;   // clic sur une pièce prise : on la relâche (et celles d'après)
      if (!defSel.c[uidD]) delete defSel.c[uidD];
      return render();
    }
    if (ds.defgo) { var cD = defSel ? defSel.c : {}; defSel = null; return dispatch({ type: 'deficitTake', coins: cD }); }
    if (ds.close) { var finC = st.winner && combatActuel(); modal = null; render(); if (finC && FOF.sonVictoire) FOF.sonVictoire(st.winner.type); if (FOF.FX_flushGold) FOF.FX_flushGold(); return; }
  });
  function clickSound(ds) {
    if (ds.next) return st.phase === 'build' ? 'bell' : 'page';
    if (ds.collectgo) return 'page';
    if (ds.reserve !== undefined) return 'reserve';
    if (ds.buy !== undefined || ds.resrecrut) return 'paiement';
    if (ds.defausseok) return 'card';
    if (ds.build || ds.replace || ds.capital) return 'mallet';
    if (ds.pacify || ds.act === 'edouard' || ds.act === 'edouardgo') return 'dip';
    if (ds.move || ds.mini) return 'select';
    if (ds.conquer) return 'flag';
    if (ds.effect) { var ue = st.units.filter(function (x) { return x.uid === +ds.effect; })[0], ke = ue && ue.key; return !ke ? 'drape' : FOF.isElite(ke) || ke === 'trebuchets' ? 'lame' : ['corbeau', 'emissaire', 'emnef', 'ambassadeur', 'pelerin', 'calomniateur', 'heraut'].indexOf(ke) >= 0 ? 'parchemin' : 'drape'; }
    if (ds.go || ds.attack || ds.tsel || ds.renfort) return 'click';   // v1.9.15 : plus de bruits de bataille (cri, épée tirée)
    if (ds.dcoin || ds.defgo) return 'spend';
    if (ds.spy !== undefined || ds.spydecide !== undefined || ds.showmarket) return 'etal';
    return 'click';
  }
  document.addEventListener('change', function (e) { if (e.target.id === 'withLeader' && modal) { modal.withLeader = e.target.checked; render(); } });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && st) { if (mode) { if (mode.kind === 'deploy') marketOpen = mode.grand || grandParDefaut(); mode = null; } else if (pop) pop = null; else if (modal && (modal.kind === 'attack' || modal.kind === 'help')) modal = null; else if (FOF.Table && !modal && !FOF.Table.fermer() && !telephone()) marketOpen = false; render(); } });
  window.addEventListener('resize', function () { if (st) render(); });
  FOF.bindBar = function () {
    var g = $('game'), lb = $('logBtn'), cleLog = FOF.Table ? 'fof-chronique' : 'fof-log2', open = !FOF.Table && window.innerWidth >= 1500;
    try { var sv = localStorage.getItem(cleLog); if (sv !== null) open = sv === '1'; } catch (e) {}
    function setLog(o) { g.classList.toggle('no-right', !o); lb.setAttribute('aria-pressed', String(o)); try { localStorage.setItem(cleLog, o ? '1' : '0'); } catch (e) {} if (st) render(); }
    setLog(open);
    lb.addEventListener('click', function () { setLog(g.classList.contains('no-right')); });
    try { if (localStorage.getItem('fof-mini-left') === '1') g.classList.add('mini-left'); } catch (e) {}
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('[data-foldleft]')) return;
      var m = g.classList.toggle('mini-left');
      try { localStorage.setItem('fof-mini-left', m ? '1' : '0'); } catch (er) {}
      if (st) render();
    });
    // v1.9.28 - téléphone : les commandes de l'en-tête sont rangées derrière un bouton de menu
    var bar = document.querySelector('#game > header'), mb = $('menuBtn');
    function setMenu(o) { bar.classList.toggle('menu-open', o); mb.setAttribute('aria-expanded', String(o)); }
    if (mb) mb.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!bar.classList.contains('menu-open')); });
    document.addEventListener('click', function (e) {
      if (mb && bar.classList.contains('menu-open') && !mb.contains(e.target)) setMenu(false);
      if (e.target.closest && e.target.closest('[data-closelog]')) setLog(false);
    });
    $('helpBtn').addEventListener('click', function () { if (!st) return; modal = { kind: 'help' }; render(); });
    $('pauseBtn').addEventListener('click', function () { if (!st || st.winner || net) return; setPause(!paused); });
    $('flagBtn').addEventListener('click', function () { if (!st || st.winner) return; modal = { kind: 'surrender' }; render(); });
    $('glossBtn').addEventListener('click', function () { if (!st) return; openOver('gloss'); });
    $('deckBtn').addEventListener('click', function () { if (!st) return; openOver('deck'); });
    $('newBtn').addEventListener('click', function () { if (!st) return; modal = { kind: 'confirmNew' }; render(); });
    var setB = $('setBtn');
    if (setB) setB.addEventListener('click', function () { if (!st) return; openOver('settings'); });
    $('zoomIn').addEventListener('click', function () { if (p3()) return p3().zoom(.8); zoom = Math.min(3.2, zoom * 1.25); render(); });
    $('zoomOut').addEventListener('click', function () { if (p3()) return p3().zoom(1.25); zoom = Math.max(1, zoom / 1.25); render(); });
  };
})(window.FOF = window.FOF || {});
