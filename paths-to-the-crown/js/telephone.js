/* Présentation téléphone : quatre onglets (Carte, Marché, Royaume, Rivaux), un seul bouton rouge en bas.
   Ne s'active que sous 620 px de large (même seuil que ui.js). Au-dessus, table.js dessine comme avant.
   Les règles et les clics restent dans ui.js : ce fichier ne fait que dessiner et déplacer la caméra.
   Les deux langues vivent ici : L('français', 'anglais'). Branchement : voir module/LISEZMOI.md */
(function (F) {
  'use strict';
  var T = F.Table; if (!T) return;
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var $ = function (i) { return document.getElementById(i); }, esc = F.esc, avant = { entete: T.entete, joueurs: T.joueurs, marche: T.marche, bas: T.bas };
  var BAS = 122, HAUT = 62, jeux = false;   // place prise par la barre d'action et les onglets (mesurée à chaque dessin), puis par la ligne du haut
  var onglet = 'carte', ouverte = -1, cle = '', dernier = null, vueCle = '', page = null, nav = null, lieu = null, vise = null, unites = 0, rappel = null, tout = false;
  if (matchMedia('(max-width: 620px)').matches) F.reglesTel = { mer: .84, pions: 1.4 };   // lu par plateau3d.js et limites3d.js : mer calme, gros chiffres

  /* ---------- petits morceaux ---------- */
  function or(n, s) { return '<span class="t-or"><i></i>' + n + (s ? '<small>' + s + '</small>' : '') + '</span>'; }
  function art(k) { return F.unitArt(k) || 'assets/cardback.jpg'; }
  function hero(p) { return F.heroArt(p.leader) || 'assets/cardback.jpg'; }
  function signe(n) { return (n >= 0 ? '+' : '−') + Math.abs(n); }
  function net(c, p) { return F.netDe(F.income(c.st, p)); }
  function force(d) { return '<div class="tl-force">' + F.BIOMES.map(function (b, i) { return '<span title="' + F.BIOME_NAMES[b] + '">' + F.ic('biome-' + b, 30, '', F.BIOME_NAMES[b]) + '<b>' + d.pow[i] + '</b></span>'; }).join('') + '</div>'; }
  function buts(c, p) {
    var v = c.st.victory; return '<span class="tl-buts">' + [['terr', L('Territoires', 'Territories'), F.terrOf(c.st, p.id).length, v.mil], ['bld-T', L('Temples', 'Temples'), F.countBld(c.st, p.id, 'T'), v.rel], ['dip', L('Diplomatie', 'Diplomacy'), p.dip, v.dip]].map(function (x) {
      if (x[0] === 'dip' && p.tyran) return '<span><span>' + F.ic('dip', 22) + '<b>0</b></span><i class="j"></i>' + L('Tyran', 'Tyrant') + '</span>';
      return '<span class="' + (x[2] >= x[3] * .7 ? 'pres' : '') + '"><span>' + F.ic(x[0], 22) + '<b>' + x[2] + '</b> ' + L('sur ', 'of ') + x[3] + '</span><i class="j"><i style="width:' + Math.min(100, 100 * x[2] / x[3]) + '%"></i></i>' + x[1] + '</span>'; }).join('') + '</span>';
  }
  // réécrit un bloc seulement s'il a changé, sans perdre le défilement ni la place du clavier
  function poser(el, h) {
    var s = h.replace(/ecu\d+/g, ''); if (el.dataset.sig === s) return false; var a = document.activeElement, q = null, y = el.scrollTop, r = el.querySelector('.tl-grandes'), x = r ? r.scrollLeft : 0;
    if (a && el.contains(a)) for (var i = 0; i < a.attributes.length; i++) { var t = a.attributes[i]; if (/^data-/.test(t.name)) { q = '[' + t.name + '="' + t.value + '"]'; break; } }
    el.dataset.sig = s; el.innerHTML = h; el.scrollTop = y; r = el.querySelector('.tl-grandes'); if (r) r.scrollLeft = x; if (q) { var n = el.querySelector(q); if (n && !n.disabled) n.focus({ preventScroll: true }); } return true;
  }
  function anime() { return F.animOn !== false && !matchMedia('(prefers-reduced-motion:reduce)').matches; }

  /* ---------- entrer et sortir de la présentation téléphone ---------- */
  function actif() { return document.documentElement.classList.contains('tel'); }
  function entrer() {
    document.documentElement.classList.add('tel'); var g = $('game');
    if (!page) {
      page = document.createElement('section'); page.id = 'telPage'; page.hidden = true; nav = document.createElement('nav'); nav.id = 'telOnglets'; nav.setAttribute('aria-label', L('Écrans', 'Screens')); g.append(page, nav);
      var b = document.createElement('button'); b.type = 'button'; b.id = 'telVue'; b.dataset.vue = '1'; $('board').append(b);
    }
    ['players', 'mat', 'roundChip', 'phases', 'market'].forEach(function (i) { delete $(i).dataset.sig; });
  }
  function sortir() { document.documentElement.classList.remove('tel'); page.hidden = true; $('mat').style.removeProperty('display'); ['players', 'mat', 'roundChip', 'phases', 'market'].forEach(function (i) { delete $(i).dataset.sig; }); }

  /* ---------- l'onglet qui s'ouvre tout seul au bon moment ---------- */
  function choisir(c) {
    var st = c.st, m = c.mode ? c.mode.kind : '', k = [st.seed, st.turnNo, st.phase, c.aMoi, st.pending.length, m].join(); if (k === dernier) return;
    var a = (dernier || '').split(','), change = a[1] !== String(st.turnNo) || a[2] !== st.phase || a[3] !== String(c.aMoi) || a[0] !== String(st.seed), nb = st.units.length; dernier = k;
    if (a[0] !== String(st.seed)) { vueCle = ''; tout = false; onglet = 'carte'; }
    if (m || st.pending.length) aller('carte'); else if (a[5] === 'deploy') { if (nb === unites) aller('marche'); }
    else if (change && c.aMoi) aller(st.phase === 'recruit' ? 'marche' : 'carte'); else if (change && onglet === 'marche') aller('carte');
    unites = nb;
  }
  function aller(o) { if (o !== onglet && page) page.scrollTop = 0; onglet = o; ouverte = -1; }

  /* ---------- le haut : les rivaux, l'étape, le menu ---------- */
  var ETAPES = { collect: L('Collecte', 'Income'), recruit: L('Recrutement', 'Recruitment'), military: L('Armées', 'Armies'), build: L('Construction', 'Building') };
  function entete(c) {
    if (!c.tel) { if (actif()) sortir(); return avant.entete(c); } if (!actif()) entrer(); choisir(c);
    var g = $('game'), st = c.st; g.dataset.phase = st.phase; g.dataset.ecran = onglet; g.classList.toggle('attend', !c.aMoi); g.classList.remove('grand'); g.classList.toggle('serre', st.players.length > 4 || !!c.net); g.classList.toggle('ouverte', ouverte >= 0);
    poser($('roundChip'), L('Tour ', 'Round ') + st.round + (c.net ? ' <span class="room-code">' + c.net.code + '</span>' : '')); poser($('phases'), '<b>' + ETAPES[st.phase] + '</b>');
  }
  function joueurs(c) {
    if (!c.tel) return avant.joueurs(c); var st = c.st;
    poser($('players'), F.apres(st, c.moi.id).map(function (i) { return st.players[i]; }).map(function (p) { var n = F.terrOf(st, p.id).length;
      return '<button type="button" class="tl-ecu' + (p.id === c.acteur && !st.winner ? ' joue' : '') + (p.alive ? '' : ' mort') + (p.tyran ? ' tyran' : '') + (F.procheVictoire(st, p).length ? ' proche' : '') + '" data-onglet="rivaux" data-joueur="' + p.id + '" style="--c:' + c.color(p.id) + '" aria-label="' + esc(p.name) + ', ' + n + L(' territoires', ' territories') + '"><img src="' + (F.heroRond(p.leader) || hero(p)) + '" alt="">' + (p.tyran ? '<i class="ty">' + F.ic('crown', 26) + '</i>' : '') + '<b>' + n + '</b></button>'; }).join(''));
  }

  /* ---------- le marché : une liste, puis la carte en grand ---------- */
  function rangs(c) {
    var st = c.st, moi = c.moi, mon = c.aMoi && st.phase === 'recruit' && !st.pending.length, res = F.reservesDe(st, moi.id), p = F.cur(st), n = p.flags.yusuf ? 3 : 1;
    function q(f, t) { return '<span class="' + (f ? 'fait' : '') + '">' + (f ? F.ic('check', 18) : '') + t + '</span>'; }
    return '<header class="tl-tete"><h2>' + L('Le marché', 'The market') + '</h2>' + or(moi.gold) + '</header><p class="tl-note">' + (mon ? q(p.flags.yusuf ? p.flags.buys >= 3 : p.flags.bought, L(n > 1 ? '3 achats' : '1 achat', n > 1 ? '3 purchases' : '1 purchase') + (F.avecReserve(st) ? L(' ou réservation', ' or reservation') : '')) + q(p.flags.discarded, L('1 défausse', '1 discard')) : L('Vous pourrez acheter pendant votre recrutement.', 'You can buy during your recruitment phase.')) + '</p>' +
      st.zone.map(function (k, i) { if (!k && c.attente && c.attente.slot === i) return '<div class="tl-rang attend-res"><p><b>' + esc(c.attente.nom) + '</b>' + L('Carte réservée', 'Card reserved') + '</p><button type="button" class="b" data-undo="1">' + L('Annuler la réservation', 'Undo the reservation') + '</button><small>' + L('La carte suivante se montre à votre prochaine action.', 'The next card shows up with your next action.') + '</small></div>'; if (!k) return '<div class="tl-rang vide">' + L('Plus de carte', 'No card left') + '</div>'; var d = F.unitDef(k), non = mon && F.pourquoi(st, k);
        return '<button type="button" class="tl-rang' + (non ? ' non' : '') + '" data-tcarte="' + i + '"><img src="' + art(k) + '" alt=""><span><b>' + esc(d.name) + '</b><small>' + F.condHTML(st, moi, k, 20) + (mon && !non ? ' ' + L('Vous pouvez recruter', 'You can recruit') : '') + '</small></span>' + F.prixHTML(st, moi, k) + '</button>'; }).join('') +
      (res.length ? '<h3>' + L('Vos cartes réservées', 'Your reserved cards') + '</h3>' + res.map(function (r) { return rangReserve(c, r); }).join('') : '');
  }
  function rangReserve(c, r) { var d = F.unitDef(r.key), pret = c.aMoi && c.st.phase === 'recruit' && !c.st.pending.length && !F.canRecruitReserve(c.st, r.uid); return '<button type="button" class="tl-rang' + (pret ? '' : ' non') + '" data-vreserve="' + r.uid + '"><img src="' + art(r.key) + '" alt=""><span><b>' + esc(d.name) + '</b><small>' + F.ic('lock', 16) + ' ' + (pret ? L('À recruter', 'Ready to recruit') : F.manque(c.st, c.moi, r.key).cond ? F.condHTML(c.st, c.moi, r.key, 18) : L('Réservée, 1 or par tour', 'Reserved, 1 gold per round')) + '</small></span>' + or(d.upkeep) + '</button>'; }
  function grandes(c) {
    var st = c.st, p = F.cur(st), mon = c.aMoi && st.phase === 'recruit' && !st.pending.length;
    return '<header class="tl-tete"><button type="button" class="tl-retour" data-tretour="1">' + F.ic('close', 22) + L('Le marché', 'The market') + '</button>' + or(c.moi.gold) + '</header><div class="tl-grandes">' + st.zone.map(function (k, i) {
      if (!k) return '<article class="tl-grande vide">' + L('Plus de carte', 'No card left') + '</article>'; var d = F.unitDef(k), non = mon ? F.pourquoi(st, k) : L('Vous pourrez l’acheter pendant votre recrutement.', 'You can buy it during your recruitment phase.'), noR = F.canReserve(st, i);
      return '<article class="tl-grande"><img src="' + art(k) + '" alt=""><div><h3>' + esc(d.name) + '</h3>' + (d.pow ? force(d) : '<p class="effet">' + esc(d.text) + '</p>') + '<p>' + F.ic('move', 22) + (d.move ? L(d.move + (d.move > 1 ? ' cases par tour' : ' case par tour'), d.move + (d.move > 1 ? ' tiles per round' : ' tile per round')) : L('Ne se déplace pas', 'Doesn’t move')) + '</p><p class="tl-cond">' + F.condHTML(st, c.moi, k, 26) + '</p><p>' + F.ic(non ? F.manque(st, c.moi, k).phrase ? 'warn' : 'lock' : 'check', 22, non ? 'aj-w' : '') + esc(non || L('Vous avez ce qu’il faut.', 'You have what it takes.')) + '</p></div>' +
        (mon ? '<footer><button type="button" class="b" data-buy="' + i + '"' + (non ? F.bloque(non) : '') + '>' + L('Recruter pour ', 'Recruit for ') + d.upkeep + L(' or', ' gold') + '</button><span>' + (F.avecReserve(st) ? '<button type="button" class="b2" data-reserve="' + i + '"' + (noR ? F.bloque(noR) : '') + '>' + L('Réserver', 'Reserve') + '</button>' : '') + '<button type="button" class="b2" data-discard="' + i + '"' + (p.flags.discarded ? F.bloque(L('Une seule défausse par tour.', 'Only one discard per turn.')) : '') + '>' + L('Défausser', 'Discard') + '</button></span></footer>' : '') + '</article>'; }).join('') + '</div><div class="tl-points" aria-hidden="true">' + st.zone.map(function () { return '<i></i>'; }).join('') + '</div>';
  }
  function points() { var r = page && page.querySelector('.tl-grandes'); if (!r) return; var n = Math.round(r.scrollLeft / (r.firstElementChild.offsetWidth + 14)); page.querySelectorAll('.tl-points i').forEach(function (e, i) { e.className = i === n ? 'ici' : ''; }); if (n !== ouverte && c0 && c0.st.zone[n] !== undefined) { ouverte = n; cle = c0.st.zone[n]; } }

  /* ---------- mon royaume ---------- */
  function royaume(c) {
    var st = c.st, p = c.moi, i = F.income(st, p), mil = c.aMoi && st.phase === 'military' && p.id === st.cur && !st.pending.length, rec = c.aMoi && st.phase === 'recruit' && p.id === st.cur && !st.pending.length, lm = p.lConq || p.lFought ? 0 : p.lMovesLeft || 0, ar = F.army(st, p.id), res = F.reservesDe(st, p.id), es = c.espion(p);
    function cases(n) { return n ? L('Peut avancer de ' + n + (n > 1 ? ' cases' : ' case'), 'Can move ' + n + (n > 1 ? ' tiles' : ' tile')) : L('A fini pour ce tour', 'Done for this round'); }
    var terr = F.terrOf(st, p.id).slice().sort(function (a, b) { return (b.id === p.capital) - (a.id === p.capital) || b.blds.length - a.blds.length; });
    return '<header class="tl-tete"><h2>' + L('Votre royaume', 'Your realm') + '</h2></header><header class="tl-moi" style="--c:' + c.color(p.id) + '"><img src="' + hero(p) + '" alt=""><div><b>' + esc(p.name) + '</b><p>' + esc(F.LEADERS[p.leader].name) + '</p><button type="button" class="b2" data-heroinfo="' + p.id + '">' + L('Son pouvoir', 'Lord power') + '</button></div></header>' + (F.Batailles ? F.Batailles.fiche(p, true) : '') + buts(c, p) +
      '<p class="tl-argent">' + or(p.gold) + '<span>' + L('Revenus ', 'Income ') + '<b>+' + i.total + '</b></span><span>' + L('Solde ', 'Wages ') + '<b>−' + i.upkeep + '</b></span>' + (i.reserve ? '<span>' + L('Réserve ', 'Reserve ') + '<b>−' + i.reserve + '</b></span>' : '') + '</p>' + (es ? '<div class="tl-espion">' + es + '</div>' : '') +
      '<h3>' + L('Votre dirigeant', 'Your lord') + '</h3><button type="button" class="tl-rang' + (c.aMoi && F.peutAgir(st, p, 'L') ? ' agit' : '') + '" ' + (mil && lm ? 'data-move="L"' : 'data-voir="' + p.lpos + '"') + '><img src="' + hero(p) + '" alt=""><span><b>' + esc(F.LEADERS[p.leader].name) + '</b><small>' + esc(F.locName(st, p.lpos)) + (mil ? '<br>' + cases(lm) : '') + '</small></span>' + (mil && lm ? F.ic('move', 28) : '') + '</button><h3>' + L('Votre armée', 'Your army') + '<small>' + (ar.length + res.length) + L(' sur 4', ' of 4') + (res.length ? L(', réserves comprises', ', reserves included') : '') + '</small></h3>' + (ar.length + res.length ? '' : '<p>' + L('Aucune unité. Recrutez au marché.', 'No units yet. Recruit at the market.') + '</p>') +
      ar.map(function (u) { var n = u.fought || u.pacif ? 0 : u.movesLeft, d = F.unitDef(u.key); return '<div class="tl-deux"><button type="button" class="tl-rang' + (c.aMoi && F.peutAgir(st, p, u) ? ' agit' : '') + '" ' + (mil && n > 0 ? 'data-mini="' + u.uid + '"' : 'data-voir="' + u.pos + '"') + '><img src="' + art(u.key) + '" alt=""><span><b>' + esc(d.name) + '</b><small>' + esc(F.locName(st, u.pos)) + (mil ? '<br>' + cases(n) : '') + '</small></span>' + (mil && n > 0 ? F.ic('move', 28) : '') + '</button>' + (rec && !p.flags.released ? '<button type="button" class="b2" data-release="' + u.uid + '">' + L('Licencier', 'Disband') + '</button>' : '') + '</div>'; }).join('') + res.map(function (r) { return rangReserve(c, r); }).join('') +
      '<h3>' + L('Vos terres', 'Your lands') + '<small>' + terr.length + '</small></h3>' + terr.map(function (t) { return '<button type="button" class="tl-terre" data-voir="t' + t.id + '">' + F.ic('biome-' + t.biome, 34, '', F.BIOME_NAMES[t.biome]) + '<span><b>' + esc(t.name) + '</b>' + (t.id === p.capital ? '<small>' + L('Capitale', 'Capital') + '</small>' : '') + '</span><span class="bat">' + (t.blds.length ? t.blds.map(function (b) { return '<i style="--c:' + c.color(b.o) + '">' + F.ic('bld-' + b.t, 28, '', F.BUILDINGS[b.t].name) + '</i>'; }).join('') : '<small>' + L('Rien de bâti', 'Nothing built') + '</small>') + '</span></button>'; }).join('');
  }

  /* ---------- les rivaux ---------- */
  function rivaux(c) {
    var st = c.st; return '<header class="tl-tete"><h2>' + L('Vos rivaux', 'Your rivals') + '</h2></header>' + F.apres(st, c.moi.id).map(function (i) { return st.players[i]; }).map(function (p) {
      var n = F.army(st, p.id).length, es = c.espion(p), e = (!p.alive ? L('Éliminé', 'Eliminated') : p.id === c.acteur && !st.winner ? L('Joue en ce moment', 'Playing now') : esc(F.LEADERS[p.leader].name)), m = (p.tyran ? '<em class="r ty">' + F.ic('crown', 24) + L('Tyran', 'Tyrant') + '</em>' : '') + (p.pact !== null ? '<em>' + L('Pacte avec ', 'Pact with ') + esc(st.players[p.pact].name) + '</em>' : '') + (F.procheVictoire(st, p).length ? '<em class="r">' + L('Proche de la victoire', 'Close to victory') + '</em>' : '');
      return '<article class="tl-rival' + (p.alive ? '' : ' mort') + '" style="--c:' + c.color(p.id) + '"><button type="button" data-heroinfo="' + p.id + '"><img src="' + hero(p) + '" alt=""><span class="nom">' + T.blason(c, p.id, 28) + '<b>' + esc(p.name) + '</b></span><small>' + e + '</small><span class="av">' + or(p.gold) + '<span>' + F.ic('swords', 24) + '<b>' + n + '</b></span></span></button>' + (m ? '<p class="etats">' + m + '</p>' : '') + buts(c, p) + es + '</article>'; }).join('') +
      '<h3>' + L('Ce qui vient de se passer', 'What just happened') + '</h3><ul class="tl-journal">' + st.log.slice(-8).reverse().map(function (x) { return '<li' + (x.p === null ? '' : ' style="--c:' + c.color(x.p) + '"') + '>' + esc(x.m) + '</li>'; }).join('') + '</ul><p class="tl-liens"><button type="button" class="b2" data-panneau="1">' + L('Toute la chronique', 'Full chronicle') + '</button></p>';
  }

  var c0 = null;
  function marche(c) {
    if (!c.tel) return avant.marche(c); c0 = c; $('market').hidden = true; if (ouverte >= 0 && c.st.zone[ouverte] !== cle) ouverte = -1; $('game').classList.toggle('ouverte', ouverte >= 0);
    page.hidden = onglet === 'carte'; page.className = onglet + (ouverte >= 0 ? ' detail' : ''); var etait = !!page.querySelector('.tl-grandes'); if (page.hidden) { page.innerHTML = ''; delete page.dataset.sig; }
    else { poser(page, onglet === 'marche' ? ouverte >= 0 ? grandes(c) : rangs(c) : onglet === 'royaume' ? royaume(c) : rivaux(c)); if (ouverte >= 0 && !etait) { var r = page.querySelector('.tl-grandes'); r.scrollLeft = ouverte * (r.firstElementChild.offsetWidth + 14); r.addEventListener('scroll', points, { passive: true }); points(); } }
    brancherCamera();
  }

  /* ---------- le bas : ce qu'il y a à faire, mon or, le bouton rouge, les onglets ---------- */
  var SUITE = { collect: L('Ouvrir le marché', 'Open the market'), recruit: L('Passer aux armées', 'Go to armies'), military: L('Passer à la construction', 'Go to building'), build: L('Terminer mon tour', 'End my turn') };
  function dire(c) {
    var st = c.st, p = F.cur(st), h = c.err ? '<p class="al" role="alert">' + F.ic('warn', 22) + esc(c.err) + '</p>' : ''; if (onglet !== 'carte' || st.winner) return h;
    if (!c.aMoi) return h;   // la carte raconte déjà ce que font les autres (conteur.js), la suite est dans Rivaux
    if (st.phase === 'collect') { var q = st.collect; if (q && q.taken) h += '<p class="al">' + L(q.taken + ' or repris sur vos unités, qui ont déserté.', q.taken + ' gold taken back from your units, which deserted.') + '</p>'; if (p.gold < 0) h += '<p class="al">' + L('Trésor négatif : ni recrutement ni construction.', 'Negative treasury: no recruiting, no building.') + '</p>'; if (p.tyran) h += '<p class="al">' + L('Tyran : un de vos territoires se révoltera à la fin du tour.', 'Tyrant: one of your territories will revolt at the end of the turn.') + '</p>'; return h || '<p class="bref"><b>' + L('À vous de jouer.', 'Your turn.') + '</b></p>'; }
    return h || (st.phase === 'recruit' ? '' : '<p class="bref">' + (st.phase === 'military' ? L('Touchez un de vos pions, puis sa destination.', 'Tap one of your pieces, then where to send it.') : L('Touchez une de vos terres pour y bâtir.', 'Tap one of your lands to build there.')) + '</p>');
  }
  function bas(c) {
    if (!c.tel) return avant.bas(c); c0 = c; var st = c.st, p = c.moi, cur = F.cur(st), h = dire(c), l = '';
    if (!F.Pouvoirs && cur.leader === 'yusuf' && st.phase === 'recruit' && c.aMoi && !st.pending.length && !cur.yusufUsed) l += '<button type="button" class="b2" data-yusuf="1">' + L('Yusuf : acheter 3 cartes', 'Yusuf: buy 3 cards') + '</button>';
    if (!F.Pouvoirs && cur.leader === 'edouard' && st.phase === 'collect' && c.aMoi && !(cur.edouardUsed || cur.dip > F.EDOUARD_MAX || cur.gold < F.EDOUARD_COUT || cur.tyran || cur.attackedLast || cur.raidedLast)) l += '<button type="button" class="b2" data-act="edouard">' + L('Édouard : ' + F.EDOUARD_COUT + ' or contre 1 diplomatie', 'Edward: ' + F.EDOUARD_COUT + ' gold for 1 diplomacy') + '</button>';
    var joue = !c.aMoi && c.minijeu && !st.winner && onglet === 'carte'; if (!joue) jeux = false;
    if (joue && jeux) l += '<div class="tt-duo"><button type="button" class="b2 tt" data-ttouvre="1">' + F.icJeu('luth', 30) + 'TicTocum</button><button type="button" class="b2 tt" data-mjouvre="1">' + F.icJeu('jeux', 30) + L('Mini-jeux', 'Mini-games') + '</button></div>';
    if (c.annulable) l += '<button type="button" class="b2" data-undo="1">' + L('Annuler', 'Undo') + '</button>';
    poser($('mat'), (h || l ? '<div class="tl-dit">' + (h ? '<div>' + h + '</div>' : '') + l + '</div>' : '') + '<div class="tl-agir"><span class="bourse">' + or(p.gold, signe(net(c, p))) + '</span><button type="button" class="b go" data-next="1"' + (st.pending.length || st.winner || !c.aMoi ? ' disabled' : '') + '>' + (c.aMoi ? SUITE[st.phase] : L(/^[AEIOUYHÉÈÊÂÎÔ]/i.test(st.players[c.acteur].name) ? 'Tour d’' : 'Tour de ', '') + esc(st.players[c.acteur].name) + L('', '’s turn')) + '</button>' + (joue ? '<button type="button" class="b2 tl-jeux" data-tjeux="1" aria-expanded="' + jeux + '">' + (jeux ? L('Fermer', 'Close') : L('Jouer', 'Play')) + '</button>' : '') + '</div>' + (c.aMoi && onglet === 'carte' ? F.rappelArmees(st, cur) : ''));
    poser(nav, [['carte', 'castle', L('Carte', 'Map')], ['marche', 'cards', L('Marché', 'Market')], ['royaume', 'crown', L('Royaume', 'Realm')], ['rivaux', 'shield', L('Rivaux', 'Rivals')]].map(function (o) { return '<button type="button" data-onglet="' + o[0] + '"' + (onglet === o[0] ? ' aria-current="page"' : '') + '>' + F.ic(o[1], 26) + o[2] + '</button>'; }).join(''));
    poser($('telVue'), tout ? L('Chez moi', 'My lands') : L('Tout voir', 'See all'));
    mesurer(); cadrer(c); requestAnimationFrame(degager);
  }

  // la barre du bas a la même hauteur à toutes les étapes ; la carte reprend tout ce qui est au-dessus
  function mesurer() { var m = $('mat').getBoundingClientRect(), b = Math.round(innerHeight - m.top); if (!m.height || onglet !== 'carte' || Math.abs(b - BAS) < 3) return; BAS = b; if (P()) P().marge(0, 0); }

  /* ---------- la caméra : elle s'ouvre sur mon royaume et dégage la case touchée ---------- */
  function P() { return F.p3d && F.Plateau && F.Plateau.pret ? F.Plateau : null; }
  function etatCam() { var p = P(), D = null; if (p && $('cv3d')) try { D = p.debug(); } catch (e) {} return D && D.monde && D.larg ? D : null; }   // null tant que la 3D n'est pas dessinée
  function brancherCamera() {
    var p = P(), D = etatCam(); if (D && F.reglesTel) D.scene.traverse(function (m) { if (m.name === 'mer') m.material.normalScale.set(.22, .22); });   // vagues moins creusées
    if (!p || p.margeTel) return; var m = p.marge; p.margeTel = true; viser(p); p.marge = function (a, b) { return actif() ? m(F.Minijeu && F.Minijeu.hauteur || BAS, HAUT) : m(a, b); };
  }
  var enRoute = 0;
  function glisser(v) {
    var p = P(), a = p.vue(), n = ++enRoute, t0 = 0; if (!anime()) return p.vue(v);
    requestAnimationFrame(function pas(t) { if (n !== enRoute || !P()) return; t0 = t0 || t; var u = Math.min(1, (t - t0) / 420), e = 1 - Math.pow(1 - u, 3), w = {}; ['x', 'z', 'd', 'cap', 'inc'].forEach(function (k) { w[k] = a[k] + (v[k] - a[k]) * e; }); p.vue(w); if (u < 1) requestAnimationFrame(pas); });
  }
  // cadre une liste de cases dans la bande libre de l'écran, entre haut et bas (en points)
  function montrer(locs, haut, bas, dmin, dmax) {
    var p = P(), D = etatCam(); if (!D) return; var A = locs.map(function (l) { return D.monde.ancres[l]; }).filter(Boolean); if (!A.length) return;
    var v = p.vue(), max = D.but.max || v.d, cap = Math.abs(v.cap) > .8 ? Math.PI / 2 : 0, c = Math.cos(cap), s = Math.sin(cap), inc = 1.22, X = A.map(function (a) { return a.x * c - a.z * s; }), Z = A.map(function (a) { return a.x * s + a.z * c; }), mn = Math.min.apply(0, X), mx = Math.max.apply(0, X), nz = Math.min.apply(0, Z), xz = Math.max.apply(0, Z), f = 2 * Math.tan(D.cam.fov * Math.PI / 360) / D.haut;
    var d = Math.max((mx - mn + 3.4) / (D.larg * f), (xz - nz + 3.4) * Math.sin(inc) / ((bas - haut) * f), max * dmin); d = Math.min(d, max * dmax);
    var x = (mn + mx) / 2, z = (nz + xz) / 2 + ((HAUT + D.haut - BAS) / 2 - (haut + bas) / 2) * -d * f / Math.sin(inc) * -1; glisser({ x: x * c + z * s, z: -x * s + z * c, d: d, cap: cap, inc: inc });
  }
  function libre() { return innerHeight - BAS - 8; }
  function mesTerres(c) { var l = F.terrOf(c.st, c.moi.id).map(function (t) { return 't' + t.id; }); if (c.moi.lpos) l.push(c.moi.lpos); return l.concat(F.army(c.st, c.moi.id).map(function (u) { return u.pos; }).filter(function (q) { return q && q[0] === 't'; })); }
  T.versCarte = function (loc) { if (!actif()) return; aller('carte'); tout = false; if (P() && etatCam()) setTimeout(function () { montrer([loc], HAUT + 20, libre(), .3, .45); }, 30); };
  var avantPose = null, platPose = false;
  function cadrer(c) {
    var p = P(); if (onglet !== 'carte') return; if (!F.p3d) { var kp = 'plat' + c.st.seed + ':' + c.moi.id; if (vueCle !== kp) { vueCle = kp; tout = false; requestAnimationFrame(function () { if (!F.p3d && $('boardWrap').offsetWidth > 30) toutPlat(false); else vueCle = ''; }); }
      var dp = c.mode && c.mode.kind === 'deploy' && c.mode.spots.length > 1; if (dp && !platPose) { platPose = true; requestAnimationFrame(function () { toutPlat(true); }); } else if (!c.mode && platPose) { platPose = false; if (!tout) setTimeout(function () { if (!platPose && !F.p3d && actif()) toutPlat(false); }, 900); } return; } if (!p) return; if (!etatCam()) return void setTimeout(function () { if (c0 === c) cadrer(c); }, 60);
    var k = c.st.seed + ':' + c.moi.id; if (vueCle !== k) { vueCle = k; tout = false; return montrer(mesTerres(c), HAUT + 20, libre(), .34, .75); }
    if (c.mode && c.mode.kind === 'deploy') avantPose = avantPose || p.vue(); else if (avantPose) { var av = avantPose; avantPose = null; if (!av.plein) setTimeout(function () { if (P() && !avantPose) glisser(av); }, 900); }
    if (c.mode && c.mode !== vise) { vise = c.mode; var l = c.mode.kind === 'move' ? Object.keys(c.mode.reach).concat(c.mode.depuis || c.mode.piece === 'L' ? c.mode.depuis || c.moi.lpos : (c.st.units.filter(function (u) { return u.uid === c.mode.piece; })[0] || {}).pos || []) : c.mode.spots.map(function (t) { return 't' + t; }); if (l.length) { tout = false; montrer(l, HAUT + 20, libre(), .3, .8); } } else if (!c.mode) vise = null;
  }
  // une feuille s'ouvre en bas : la case touchée remonte dans la partie visible
  function degager() {
    var p = P(), f = $('popover').hidden ? $('radial').hidden ? null : $('radial') : $('popover'); if (!f || !lieu || onglet !== 'carte' || (!p && F.p3d)) { rappel = null; return; } if (rappel === lieu + f.id) return; rappel = lieu + f.id; if (!p) return degagerPlat(f);
    var y = f.getBoundingClientRect().top, a = p.ecran(lieu); if (a && a.y < y - 60 && a.y > HAUT + 40 && a.x > 40 && a.x < innerWidth - 40) return; montrer([lieu], HAUT, y, .26, .5);
  }

  // à plat : la feuille ajoute de la place sous la carte (feuille de style), on fait défiler pour garder la case au-dessus
  function degagerPlat(f) { var b = $('board'), m = $('tokens').getScreenCTM(), a = F.Board.anchor(lieu); if (!a || !m) return; var h = b.getBoundingClientRect().top, y = f.getBoundingClientRect().top, v = a.y * m.d + m.f, d = v - (h + Math.max(50, (y - h) * .55)); if (v > y - 70 && d > 0) b.scrollTo({ top: b.scrollTop + d, behavior: anime() ? 'smooth' : 'auto' }); }

  /* ---------- gestes sur la carte en 3D : le plateau colle au doigt, puis continue un peu sur sa lancée ---------- */
  var doigts = new Map(), prise = null, aGlisse = false, trace = [], attente = false;
  // point du plateau sous un point de l'écran, pour une vue donnée (même caméra que plateau3d.js)
  function sol(v, D, x, y) {
    var ci = Math.cos(v.inc), h = ci * v.d, sc = Math.sin(v.cap), cc = Math.cos(v.cap), C = [v.x + sc * h, Math.sin(v.inc) * v.d, v.z + cc * h], f = [v.x - C[0], .2 - C[1], v.z - C[2]], n = Math.hypot(f[0], f[1], f[2]); f = f.map(function (q) { return q / n; });
    var R = [cc, 0, -sc], U = [R[1] * f[2] - R[2] * f[1], R[2] * f[0] - R[0] * f[2], R[0] * f[1] - R[1] * f[0]], t = Math.tan(D.cam.fov * Math.PI / 360), of = D.cam.view && D.cam.view.enabled ? D.cam.view.offsetY : 0;
    var a = (x / D.larg * 2 - 1) * t * D.larg / D.haut, b = (1 - (y + of) / D.haut * 2) * t, d = [0, 1, 2].map(function (i) { return f[i] + R[i] * a + U[i] * b; }); if (d[1] >= -1e-4) return null; var k = -C[1] / d[1]; return { x: C[0] + d[0] * k, z: C[2] + d[2] * k };
  }
  function milieu() { var l = Array.from(doigts.values()), a = l[0], b = l[1] || a; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, e: l[1] ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }; }
  function saisir() { var D = etatCam(); if (!D || !doigts.size) { prise = null; return; } var m = milieu(), v = P().vue(); prise = { p: sol(v, D, m.x, m.y), e: m.e, d: v.d, x0: m.x, y0: m.y }; trace = []; }
  function tenir() {   // une fois par image au plus
    attente = false; var D = etatCam(); if (!prise || !prise.p || !D || !doigts.size) return; var p = P(), m = milieu(), v = p.vue(), w = { x: v.x, z: v.z, d: v.d, cap: v.cap, inc: v.inc };
    if (prise.e && m.e) w.d = Math.max(D.but.min || 12, Math.min(D.but.max || 200, prise.d * prise.e / Math.max(24, m.e)));
    var q = sol(w, D, m.x, m.y); if (!q) return; w.x += prise.p.x - q.x; w.z += prise.p.z - q.z; p.vue(w); var r = p.vue(), t = performance.now();
    if (Math.abs(r.x - w.x) + Math.abs(r.z - w.z) > .01) prise.p = sol(r, D, m.x, m.y);   // au bord de la carte : on reprend la prise ici, pour repartir aussitôt dans l'autre sens
    trace.push([t, r.x, r.z]); while (trace.length > 2 && t - trace[0][0] > 90) trace.shift();
  }
  function lancer() {
    var a = trace[0], b = trace[trace.length - 1]; if (!anime() || trace.length < 2 || performance.now() - b[0] > 60 || b[0] - a[0] < 12) return; var vx = (b[1] - a[1]) / (b[0] - a[0]), vz = (b[2] - a[2]) / (b[0] - a[0]), n = ++enRoute, t0 = b[0], max = P().vue().d * .003, k = Math.min(1, max / (Math.hypot(vx, vz) || 1)); vx *= k; vz *= k; if (Math.hypot(vx, vz) < P().vue().d * 1e-4) return;
    requestAnimationFrame(function pas(t) { if (n !== enRoute || !P()) return; roule = performance.now(); var dt = Math.max(0, Math.min(40, t - t0)), f = Math.exp(-dt / 260), v = P().vue(), w = { x: v.x + vx * dt, z: v.z + vz * dt, d: v.d, cap: v.cap, inc: v.inc }; t0 = t; P().vue(w); var r = P().vue(); if (Math.abs(r.x - w.x) > .001) vx = 0; if (Math.abs(r.z - w.z) > .001) vz = 0; vx *= f; vz *= f; if (Math.hypot(vx, vz) > v.d * 2e-5) requestAnimationFrame(pas); });
  }
  function auDoigt(e) { return actif() && e.pointerType !== 'mouse'; }
  var roule = 0;   // mouvement en cours au moment du toucher : ce toucher l'arrête, il ne choisit rien
  document.addEventListener('pointerdown', function (e) {
    if (e.target.id !== 'cv3d') return; var v = P() && P().vue(); enRoute++; if (!auDoigt(e) || !v) return;
    if (!doigts.size) aGlisse = roule && performance.now() - roule < 50; doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (doigts.size === 2) aGlisse = true; if (doigts.size < 3) saisir();
  }, true);
  addEventListener('pointermove', function (e) {
    if (!doigts.has(e.pointerId)) return; e.stopImmediatePropagation(); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!prise) return;   // le geste d'origine de plateau3d.js ne voit pas ce mouvement
    if (!aGlisse) { if (Math.hypot(e.clientX - prise.x0, e.clientY - prise.y0) < 9) return; aGlisse = true; saisir(); } if (!attente) { attente = true; requestAnimationFrame(tenir); }
  }, true);
  function lever(e) { if (!doigts.delete(e.pointerId)) return; if (doigts.size) return saisir(); if (aGlisse && prise && !prise.e && e.type === 'pointerup') lancer(); prise = null; if (aGlisse) setTimeout(function () { if (!doigts.size) aGlisse = false; }, 40); }
  addEventListener('pointerup', lever, true); addEventListener('pointercancel', lever, true);

  /* le doigt est large : s'il tombe juste à côté d'une destination, d'un pion ou d'une terre à bâtir, on prend la plus proche */
  function viser(p) {
    var t0 = p.toucher, g0 = Object.getOwnPropertyDescriptor(p, 'aGlisse'); Object.defineProperty(p, 'aGlisse', { configurable: true, get: function () { return aGlisse || g0.get.call(p); } });
    p.toucher = function (x, y) { var h = t0.call(p, x, y); return actif() && c0 ? proche(h, x, y, function (a, b) { return t0.call(p, a, b); }) : h; };
  }
  function proche(h, x, y, voir) {
    var c = c0, m = c.mode, st = c.st, ok, R = [8, 15, 22]; if (!c.aMoi || st.pending.length) return h;
    if (m) { var cible = {}; if (m.reach) cible = m.reach; else (m.spots || []).forEach(function (t) { cible['t' + t] = 1; }); ok = function (q) { return q && q.loc && cible[q.loc] !== undefined; }; }
    else if (st.phase === 'military') { ok = function (q) { return q && q.tk && +q.tk.own === st.cur; }; R = [8, 14]; if (h && h.tk) return h; }
    else if (st.phase === 'build') { ok = function (q) { var t = q && q.loc && q.loc[0] === 't' && st.map.terr[+q.loc.slice(1)]; return t && t.ctrl === st.cur; }; if (h && h.loc && h.loc[0] === 't') return h; }
    else return h;
    if (ok(h)) return h; for (var i = 0; i < R.length; i++) for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4, q = voir(x + Math.cos(a) * R[i], y + Math.sin(a) * R[i]); if (ok(q)) return q; } return h;
  }

  /* ---------- gestes sur la carte à plat : un doigt fait défiler (défilement du téléphone, avec son élan), deux doigts agrandissent ---------- */
  var pince = null, faux = false;
  function surPlat(e) { var t = e.target; return !faux && actif() && !F.p3d && t && t.closest && t.closest('#boardWrap') && !t.closest('#popover') && !t.closest('#radial'); }
  function zoomPlat() { var b = $('board'), w = $('boardWrap'), W = w.offsetWidth, H = w.offsetHeight; return W ? W / Math.max(1, Math.min(b.clientWidth - 24, (b.clientHeight - 24) * W / H)) : 1; }
  // ui.js garde l'échelle pour lui : on lui rejoue un pincement tout fait, et il redessine une seule fois, net
  function poserZoom(k, x, y) {
    var w = $('boardWrap'), z = zoomPlat(); k = Math.max(1.002, Math.min(3.2, z * k)) / z; faux = true;
    function dire(n, l) { var e = new Event(n, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: l }); w.dispatchEvent(e); } function d(r) { return [{ clientX: x - r, clientY: y }, { clientX: x + r, clientY: y }]; }
    try { dire('touchstart', d(50)); dire('touchmove', d(50 * k)); dire('touchend', []); dire('touchstart', [{ clientX: x, clientY: y }]); dire('touchend', []); } finally { faux = false; }
  }
  function toutPlat(t) { var b = $('board'), r = b.getBoundingClientRect(), z = zoomPlat(); if (t) return poserZoom(1 / z, r.left + r.width / 2, r.top + r.height / 2); poserZoom(Math.min(3.2, (b.clientHeight - 24) / ($('boardWrap').offsetHeight / z)) / z, r.left + r.width / 2, r.top + r.height / 2); centrerPlat('t' + c0.moi.capital); }
  function centrerPlat(l) { var a = F.Board.anchor(l), m = $('tokens').getScreenCTM(), b = $('board'), r = b.getBoundingClientRect(); if (!a || !m) return; b.scrollLeft += a.x * m.a + m.e - r.left - r.width / 2; b.scrollTop += a.y * m.d + m.f - r.top - r.height / 2; }
  document.addEventListener('touchstart', function (e) {
    if (!surPlat(e)) return; e.stopPropagation(); if (e.touches.length !== 2) { pince = null; return; } e.preventDefault(); var a = e.touches[0], b = e.touches[1], w = $('boardWrap'), r = w.getBoundingClientRect(), x = (a.clientX + b.clientX) / 2, y = (a.clientY + b.clientY) / 2;
    pince = { e: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, x: x, y: y, z: zoomPlat(), k: 1, dx: 0, dy: 0 }; w.style.transformOrigin = (x - r.left) + 'px ' + (y - r.top) + 'px'; w.style.willChange = 'transform';
  }, { capture: true, passive: false });
  document.addEventListener('touchmove', function (e) {
    if (!surPlat(e)) return; e.stopPropagation(); if (!pince || e.touches.length < 2) return; e.preventDefault(); var a = e.touches[0], b = e.touches[1];
    pince.k = Math.max(1 / pince.z, Math.min(3.2 / pince.z, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pince.e)); pince.dx = (a.clientX + b.clientX) / 2 - pince.x; pince.dy = (a.clientY + b.clientY) / 2 - pince.y; $('boardWrap').style.transform = 'translate(' + pince.dx + 'px,' + pince.dy + 'px) scale(' + pince.k + ')';
  }, { capture: true, passive: false });
  function finPince(e) { if (!surPlat(e)) return; e.stopPropagation(); if (!pince || e.touches.length > 1) return; var q = pince, w = $('boardWrap'), b = $('board'); pince = null; w.style.transform = w.style.transformOrigin = w.style.willChange = ''; poserZoom(q.k, q.x, q.y); b.scrollLeft -= q.dx; b.scrollTop -= q.dy; }
  document.addEventListener('touchend', finPince, true); document.addEventListener('touchcancel', finPince, true);

  /* ---------- touchers ---------- */
  document.addEventListener('click', function (e) {
    if (!actif() || e.target.id !== 'cv3d') return; var h = P() && P().toucher(e.clientX, e.clientY); lieu = h && h.loc; rappel = null;
  }, true);
  document.addEventListener('click', function (e) {
    if (!actif() || F.p3d || faux || !c0 || !e.target.closest || !e.target.closest('#boardWrap') || e.target.closest('#popover,#radial')) return; var k = e.target.closest('.tk,.mallet'), w = $('boardWrap').getBoundingClientRect(), b = F.Board.bounds(); rappel = null;
    lieu = k ? k.dataset.tloc : b && F.Board.locAt(c0.st, b.x + (e.clientX - w.left) / w.width * b.w, b.y + (e.clientY - w.top) / w.height * b.h);
  }, true);
  // après ui.js (qui referme le menu d'un pion au même clic) : sinon l'ancien menu restait affiché sans répondre
  document.addEventListener('click', function (e) {
    if (!actif() || !e.target.closest || e.target.id === 'cv3d') return;
    var b = e.target.closest('[data-onglet],[data-tcarte],[data-tretour],[data-voir],[data-vue],[data-tjeux]'); if (!b || !F.currentState()) return; var d = b.dataset; if (F.sfx) F.sfx(d.tcarte ? 'select' : 'page');
    if (d.onglet) { if (d.onglet === onglet && ouverte < 0 && page) page.scrollTop = 0; aller(d.onglet); fermerFeuilles(); }
    else if (d.tcarte) { ouverte = +d.tcarte; cle = F.currentState().zone[ouverte]; try { history.pushState({ telCarte: 1 }, ''); } catch (x) {} }
    else if (d.tretour) ouverte = -1;
    else if (d.tjeux) jeux = !jeux;
    else if (d.voir) { aller('carte'); lieu = d.voir; F.rerender(); if (P()) { tout = false; montrer([d.voir], HAUT + 20, libre(), .3, .4); setTimeout(function () { if (P()) P().anneau(d.voir, '#ffe9d2'); }, 380); } return; }
    else if (d.vue) { tout = !tout; if (!P()) { F.rerender(); return toutPlat(tout); } if (P()) { if (tout) montrer(c0.st.map.terr.map(function (t) { return 't' + t.id; }), HAUT + 34, libre() - 10, .3, 1.15); else montrer(mesTerres(c0), HAUT + 20, libre(), .34, .75); } }
    F.rerender();
  });
  function fermerFeuilles() { ['closepop', 'closeradial'].forEach(function (k) { var x = document.querySelector('[data-' + k + ']'); if (x && x.offsetParent) x.click(); }); }
  addEventListener('popstate', function () { if (actif() && ouverte >= 0) { ouverte = -1; F.rerender(); } });

  T.entete = entete; T.joueurs = joueurs; T.marche = marche; T.bas = bas; T.onglet = function (o) { if (o) { aller(o); F.rerender(); } return onglet; };
})(window.FOF = window.FOF || {});
