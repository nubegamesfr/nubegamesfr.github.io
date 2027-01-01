/* Présentation téléphone : quatre onglets (Carte, Marché, Royaume, Rivaux), un seul bouton rouge en bas.
   Ne s'active que sous 620 px de large (même seuil que ui.js). Au-dessus, table.js dessine comme avant.
   Les règles et les clics restent dans ui.js : ce fichier ne fait que dessiner et déplacer la caméra.
   Les deux langues vivent ici : L('français', 'anglais'). Branchement : voir module/LISEZMOI.md */
(function (F) {
  'use strict';
  var T = F.Table; if (!T) return;
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var $ = function (i) { return document.getElementById(i); }, esc = F.esc, avant = { entete: T.entete, joueurs: T.joueurs, marche: T.marche, bas: T.bas };
  var BAS = 170, HAUT = 66;   // place prise par la barre d'action et les onglets, puis par la ligne du haut
  var onglet = 'carte', ouverte = -1, cle = '', dernier = null, vueCle = '', page = null, nav = null, lieu = null, vise = null, unites = 0, rappel = null, tout = false;
  if (matchMedia('(max-width: 620px)').matches) F.reglesTel = { mer: .84, pions: 1.4 };   // lu par plateau3d.js et limites3d.js : mer calme, gros chiffres

  /* ---------- petits morceaux ---------- */
  function or(n, s) { return '<span class="t-or"><i></i>' + n + (s ? '<small>' + s + '</small>' : '') + '</span>'; }
  function art(k) { return k === 'corbeau' ? 'assets/charte/corbeau.jpg' : F.unitArt(k) || 'assets/cardback.jpg'; }
  function hero(p) { return F.heroArt(p.leader) || 'assets/cardback.jpg'; }
  function signe(n) { return (n >= 0 ? '+' : '−') + Math.abs(n); }
  function net(c, p) { return F.netDe(F.income(c.st, p)); }
  function force(d) { return '<div class="tl-force">' + F.BIOMES.map(function (b, i) { return '<span title="' + F.BIOME_NAMES[b] + '">' + F.ic('biome-' + b, 30, '', F.BIOME_NAMES[b]) + '<b>' + d.pow[i] + '</b></span>'; }).join('') + '</div>'; }
  function condition(d) { return d.req[0] === 'D' ? L(d.req[1] + ' de diplomatie', d.req[1] + ' diplomacy') : d.req[1] + ' × ' + F.BUILDINGS[d.req[0]].name; }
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
    poser($('players'), st.players.filter(function (p) { return p.id !== c.moi.id; }).map(function (p) { var n = F.terrOf(st, p.id).length;
      return '<button type="button" class="tl-ecu' + (p.id === c.acteur && !st.winner ? ' joue' : '') + (p.alive ? '' : ' mort') + (p.tyran ? ' tyran' : '') + (F.procheVictoire(st, p).length ? ' proche' : '') + '" data-onglet="rivaux" style="--c:' + c.color(p.id) + '" aria-label="' + esc(p.name) + ', ' + n + L(' territoires', ' territories') + '"><img src="' + hero(p) + '" alt="">' + (p.tyran ? '<i class="ty">' + F.ic('crown', 26) + '</i>' : '') + '<b>' + n + '</b></button>'; }).join(''));
  }

  /* ---------- le marché : une liste, puis la carte en grand ---------- */
  function rangs(c) {
    var st = c.st, moi = c.moi, mon = c.aMoi && st.phase === 'recruit' && !st.pending.length, res = F.reservesDe(st, moi.id), p = F.cur(st), n = p.flags.yusuf ? 3 : 1;
    function q(f, t) { return '<span class="' + (f ? 'fait' : '') + '">' + (f ? F.ic('check', 18) : '') + t + '</span>'; }
    return '<header class="tl-tete"><h2>' + L('Le marché', 'The market') + '</h2>' + or(moi.gold) + '</header><p class="tl-note">' + (mon ? q(p.flags.yusuf ? p.flags.buys >= 3 : p.flags.bought, L(n > 1 ? '3 achats' : '1 achat', n > 1 ? '3 purchases' : '1 purchase') + (F.avecReserve(st) ? L(' ou réservation', ' or reservation') : '')) + q(p.flags.discarded, L('1 défausse', '1 discard')) : L('Vous pourrez acheter pendant votre recrutement.', 'You can buy during your recruitment phase.')) + '</p>' +
      st.zone.map(function (k, i) { if (!k) return '<div class="tl-rang vide">' + L('Plus de carte', 'No card left') + '</div>'; var d = F.unitDef(k), non = mon && F.canBuy(st, k);
        return '<button type="button" class="tl-rang' + (non ? ' non' : '') + '" data-tcarte="' + i + '"><img src="' + art(k) + '" alt=""><span><b>' + esc(d.name) + '</b><small>' + (mon && !non ? L('Vous pouvez recruter', 'You can recruit') : esc(non || L('Demande ', 'Needs ') + condition(d))) + '</small></span>' + or(d.upkeep) + '</button>'; }).join('') +
      (res.length ? '<h3>' + L('Vos cartes réservées', 'Your reserved cards') + '</h3>' + res.map(function (r) { return rangReserve(c, r); }).join('') : '');
  }
  function rangReserve(c, r) { var d = F.unitDef(r.key), pret = c.aMoi && c.st.phase === 'recruit' && !c.st.pending.length && !F.canRecruitReserve(c.st, r.uid); return '<button type="button" class="tl-rang' + (pret ? '' : ' non') + '" data-vreserve="' + r.uid + '"><img src="' + art(r.key) + '" alt=""><span><b>' + esc(d.name) + '</b><small>' + F.ic('lock', 16) + ' ' + (pret ? L('À recruter', 'Ready to recruit') : L('Réservée, 1 or par tour', 'Reserved, 1 gold per round')) + '</small></span>' + or(d.upkeep) + '</button>'; }
  function grandes(c) {
    var st = c.st, p = F.cur(st), mon = c.aMoi && st.phase === 'recruit' && !st.pending.length;
    return '<header class="tl-tete"><button type="button" class="tl-retour" data-tretour="1">' + F.ic('close', 22) + L('Le marché', 'The market') + '</button>' + or(c.moi.gold) + '</header><div class="tl-grandes">' + st.zone.map(function (k, i) {
      if (!k) return '<article class="tl-grande vide">' + L('Plus de carte', 'No card left') + '</article>'; var d = F.unitDef(k), non = mon ? F.canBuy(st, k) : L('Vous pourrez l’acheter pendant votre recrutement.', 'You can buy it during your recruitment phase.'), noR = F.canReserve(st, i);
      return '<article class="tl-grande"><img src="' + art(k) + '" alt=""><div><h3>' + esc(d.name) + '</h3>' + (d.pow ? force(d) : '<p class="effet">' + esc(d.text) + '</p>') + '<p>' + F.ic('move', 22) + (d.move ? L(d.move + (d.move > 1 ? ' cases par tour' : ' case par tour'), d.move + (d.move > 1 ? ' spaces per round' : ' space per round')) : L('Ne se déplace pas', 'Doesn’t move')) + '</p><p>' + F.ic(non ? 'lock' : 'check', 22) + esc(non || L('Vous avez ce qu’il faut : ', 'You have what it takes: ') + condition(d)) + '</p></div>' +
        (mon ? '<footer><button type="button" class="b" data-buy="' + i + '"' + (non ? ' disabled' : '') + '>' + L('Recruter pour ', 'Recruit for ') + d.upkeep + L(' or', ' gold') + '</button><span>' + (F.avecReserve(st) ? '<button type="button" class="b2" data-reserve="' + i + '"' + (noR ? ' disabled' : '') + '>' + L('Réserver', 'Reserve') + '</button>' : '') + '<button type="button" class="b2" data-discard="' + i + '"' + (p.flags.discarded ? ' disabled' : '') + '>' + L('Défausser', 'Discard') + '</button></span></footer>' : '') + '</article>'; }).join('') + '</div><div class="tl-points" aria-hidden="true">' + st.zone.map(function () { return '<i></i>'; }).join('') + '</div>';
  }
  function points() { var r = page && page.querySelector('.tl-grandes'); if (!r) return; var n = Math.round(r.scrollLeft / (r.firstElementChild.offsetWidth + 14)); page.querySelectorAll('.tl-points i').forEach(function (e, i) { e.className = i === n ? 'ici' : ''; }); if (n !== ouverte && c0 && c0.st.zone[n] !== undefined) { ouverte = n; cle = c0.st.zone[n]; } }

  /* ---------- mon royaume ---------- */
  function royaume(c) {
    var st = c.st, p = c.moi, i = F.income(st, p), mil = c.aMoi && st.phase === 'military' && p.id === st.cur && !st.pending.length, rec = c.aMoi && st.phase === 'recruit' && p.id === st.cur && !st.pending.length, lm = p.lConq || p.lFought ? 0 : p.lMovesLeft || 0, ar = F.army(st, p.id), res = F.reservesDe(st, p.id), es = c.espion(p);
    function cases(n) { return n ? L('Peut avancer de ' + n + (n > 1 ? ' cases' : ' case'), 'Can move ' + n + (n > 1 ? ' spaces' : ' space')) : L('A fini pour ce tour', 'Done for this round'); }
    var terr = F.terrOf(st, p.id).slice().sort(function (a, b) { return (b.id === p.capital) - (a.id === p.capital) || b.blds.length - a.blds.length; });
    return '<header class="tl-tete"><h2>' + L('Votre royaume', 'Your realm') + '</h2></header><header class="tl-moi" style="--c:' + c.color(p.id) + '"><img src="' + hero(p) + '" alt=""><div><b>' + esc(p.name) + '</b><p>' + esc(F.LEADERS[p.leader].name) + '</p><button type="button" class="b2" data-heroinfo="' + p.id + '">' + L('Son pouvoir', 'Leader power') + '</button></div></header>' + (F.Batailles ? F.Batailles.fiche(p, true) : '') + buts(c, p) +
      '<p class="tl-argent">' + or(p.gold) + '<span>' + L('Revenus ', 'Income ') + '<b>+' + i.total + '</b></span><span>' + L('Solde ', 'Wages ') + '<b>−' + i.upkeep + '</b></span>' + (i.reserve ? '<span>' + L('Réserve ', 'Reserve ') + '<b>−' + i.reserve + '</b></span>' : '') + '</p>' + (es ? '<div class="tl-espion">' + es + '</div>' : '') +
      '<h3>' + L('Votre dirigeant', 'Your leader') + '</h3><button type="button" class="tl-rang" ' + (mil && lm ? 'data-move="L"' : 'data-voir="' + p.lpos + '"') + '><img src="' + hero(p) + '" alt=""><span><b>' + esc(F.LEADERS[p.leader].name) + '</b><small>' + esc(F.locName(st, p.lpos)) + (mil ? '<br>' + cases(lm) : '') + '</small></span>' + (mil && lm ? F.ic('move', 28) : '') + '</button><h3>' + L('Votre armée', 'Your army') + '<small>' + (ar.length + res.length) + L(' sur 4', ' of 4') + (res.length ? L(', réserves comprises', ', reserves included') : '') + '</small></h3>' + (ar.length + res.length ? '' : '<p>' + L('Aucune unité. Recrutez au marché.', 'No units yet. Recruit at the market.') + '</p>') +
      ar.map(function (u) { var n = u.fought || u.pacif ? 0 : u.movesLeft, d = F.unitDef(u.key); return '<div class="tl-deux"><button type="button" class="tl-rang" ' + (mil && n > 0 ? 'data-mini="' + u.uid + '"' : 'data-voir="' + u.pos + '"') + '><img src="' + art(u.key) + '" alt=""><span><b>' + esc(d.name) + '</b><small>' + esc(F.locName(st, u.pos)) + (mil ? '<br>' + cases(n) : '') + '</small></span>' + (mil && n > 0 ? F.ic('move', 28) : '') + '</button>' + (rec && !p.flags.released ? '<button type="button" class="b2" data-release="' + u.uid + '">' + L('Licencier', 'Disband') + '</button>' : '') + '</div>'; }).join('') + res.map(function (r) { return rangReserve(c, r); }).join('') +
      '<h3>' + L('Vos terres', 'Your lands') + '<small>' + terr.length + '</small></h3>' + terr.map(function (t) { return '<button type="button" class="tl-terre" data-voir="t' + t.id + '">' + F.ic('biome-' + t.biome, 34, '', F.BIOME_NAMES[t.biome]) + '<span><b>' + esc(t.name) + '</b>' + (t.id === p.capital ? '<small>' + L('Capitale', 'Capital') + '</small>' : '') + '</span><span class="bat">' + (t.blds.length ? t.blds.map(function (b) { return '<i style="--c:' + c.color(b.o) + '">' + F.ic('bld-' + b.t, 28, '', F.BUILDINGS[b.t].name) + '</i>'; }).join('') : '<small>' + L('Rien de bâti', 'Nothing built') + '</small>') + '</span></button>'; }).join('');
  }

  /* ---------- les rivaux ---------- */
  function rivaux(c) {
    var st = c.st; return '<header class="tl-tete"><h2>' + L('Vos rivaux', 'Your rivals') + '</h2></header>' + st.players.filter(function (p) { return p.id !== c.moi.id; }).map(function (p) {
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
  function depuis(c, n) { var l = c.st.log, i = l.length; while (i > 0 && l[i - 1].p !== c.moi.id && l[i - 1].k !== 'start') i--; return l.slice(i).slice(-n).map(function (x) { return '<p class="ev"' + (x.p === null ? '' : ' style="--c:' + c.color(x.p) + '"') + '>' + esc(x.m) + '</p>'; }).join(''); }
  function dire(c) {
    var st = c.st, p = F.cur(st), h = c.err ? '<p class="al" role="alert">' + F.ic('warn', 22) + esc(c.err) + '</p>' : ''; if (onglet !== 'carte' || st.winner) return h;
    if (!c.aMoi) return h + depuis(c, 2);
    if (st.phase === 'collect') { var q = st.collect; if (q && q.taken) h += '<p class="al">' + L(q.taken + ' or repris sur vos unités, qui ont déserté.', q.taken + ' gold taken back from your units, which deserted.') + '</p>'; if (p.gold < 0) h += '<p class="al">' + L('Trésor négatif : ni recrutement ni construction.', 'Negative treasury: no recruiting, no building.') + '</p>'; if (p.tyran) h += '<p class="al">' + L('Tyran : un de vos territoires se révoltera à la fin du tour.', 'Tyrant: one of your territories will revolt at the end of the turn.') + '</p>'; return h || '<p><b>' + L('À vous de jouer.', 'Your turn.') + '</b></p>' + depuis(c, 1); }
    return h || (st.phase === 'recruit' ? '' : '<p>' + (st.phase === 'military' ? L('Touchez un de vos pions, puis sa destination.', 'Tap one of your pieces, then where to send it.') : L('Touchez une de vos terres pour y bâtir.', 'Tap one of your lands to build there.')) + '</p>');
  }
  function bas(c) {
    if (!c.tel) return avant.bas(c); c0 = c; var st = c.st, p = c.moi, cur = F.cur(st), h = dire(c), l = '';
    if (!F.Pouvoirs && cur.leader === 'yusuf' && st.phase === 'recruit' && c.aMoi && !st.pending.length && !cur.yusufUsed) l += '<button type="button" class="b2" data-yusuf="1">' + L('Yusuf : acheter 3 cartes', 'Yusuf: buy 3 cards') + '</button>';
    if (!F.Pouvoirs && cur.leader === 'edouard' && st.phase === 'collect' && c.aMoi && !(cur.edouardUsed || cur.dip > F.EDOUARD_MAX || cur.gold < F.EDOUARD_COUT || cur.tyran || cur.attackedLast || cur.raidedLast)) l += '<button type="button" class="b2" data-act="edouard">' + L('Édouard : ' + F.EDOUARD_COUT + ' or contre 1 diplomatie', 'Edward: ' + F.EDOUARD_COUT + ' gold for 1 diplomacy') + '</button>';
    if (!c.aMoi && c.minijeu && !st.winner && onglet === 'carte') l += '<button type="button" class="b2" data-ttouvre="1">TicTocum</button><button type="button" class="b2" data-mjouvre="1">' + (c.mjRepris ? L('Reprendre le mini-jeu', 'Back to the mini-game') : L('Jouer en attendant', 'Play while you wait')) + '</button>';
    if (c.annulable) l += '<button type="button" class="b2" data-undo="1">' + L('Annuler', 'Undo') + '</button>';
    poser($('mat'), (h || l ? '<div class="tl-dit">' + (h ? '<div>' + h + '</div>' : '') + l + '</div>' : '') + '<div class="tl-agir"><span class="bourse">' + or(p.gold, signe(net(c, p))) + '</span><button type="button" class="b go" data-next="1"' + (st.pending.length || st.winner || !c.aMoi ? ' disabled' : '') + '>' + (c.aMoi ? SUITE[st.phase] : L(/^[AEIOUYHÉÈÊÂÎÔ]/i.test(st.players[c.acteur].name) ? 'Tour d’' : 'Tour de ', '') + esc(st.players[c.acteur].name) + L('', '’s turn')) + '</button></div>');
    poser(nav, [['carte', 'castle', L('Carte', 'Map')], ['marche', 'cards', L('Marché', 'Market')], ['royaume', 'crown', L('Royaume', 'Realm')], ['rivaux', 'shield', L('Rivaux', 'Rivals')]].map(function (o) { return '<button type="button" data-onglet="' + o[0] + '"' + (onglet === o[0] ? ' aria-current="page"' : '') + '>' + F.ic(o[1], 26) + o[2] + '</button>'; }).join(''));
    poser($('telVue'), tout ? L('Mon royaume', 'My realm') : L('Toute la carte', 'Whole map'));
    cadrer(c); requestAnimationFrame(degager);
  }

  /* ---------- la caméra : elle s'ouvre sur mon royaume et dégage la case touchée ---------- */
  function P() { return F.p3d && F.Plateau && F.Plateau.pret ? F.Plateau : null; }
  function etatCam() { var p = P(), D = null; if (p && $('cv3d')) try { D = p.debug(); } catch (e) {} return D && D.monde && D.larg ? D : null; }   // null tant que la 3D n'est pas dessinée
  function brancherCamera() {
    var p = P(), D = etatCam(); if (D && F.reglesTel) D.scene.traverse(function (m) { if (m.name === 'mer') m.material.normalScale.set(.22, .22); });   // vagues moins creusées
    if (!p || p.margeTel) return; var m = p.marge; p.margeTel = true; p.marge = function (a, b) { return actif() ? m(F.Minijeu && F.Minijeu.hauteur || BAS, HAUT) : m(a, b); };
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
  function cadrer(c) {
    var p = P(); if (!p || onglet !== 'carte') return; if (!etatCam()) return void setTimeout(function () { if (c0 === c) cadrer(c); }, 60);
    var k = c.st.seed + ':' + c.moi.id; if (vueCle !== k) { vueCle = k; tout = false; return montrer(mesTerres(c), HAUT + 20, libre(), .34, .75); }
    if (c.mode && c.mode !== vise) { vise = c.mode; var l = c.mode.kind === 'move' ? Object.keys(c.mode.reach).concat(c.mode.piece === 'L' ? c.moi.lpos : (c.st.units.filter(function (u) { return u.uid === c.mode.piece; })[0] || {}).pos || []) : c.mode.spots.map(function (t) { return 't' + t; }); if (l.length) { tout = false; montrer(l, HAUT + 20, libre(), .3, .8); } } else if (!c.mode) vise = null;
  }
  // une feuille s'ouvre en bas : la case touchée remonte dans la partie visible
  function degager() {
    var p = P(), f = $('popover').hidden ? $('radial').hidden ? null : $('radial') : $('popover'); if (!f || !p || !lieu || onglet !== 'carte') { rappel = null; return; } if (rappel === lieu + f.id) return; rappel = lieu + f.id;
    var y = f.getBoundingClientRect().top, a = p.ecran(lieu); if (a && a.y < y - 60 && a.y > HAUT + 40 && a.x > 40 && a.x < innerWidth - 40) return; montrer([lieu], HAUT, y, .26, .5);
  }

  /* ---------- gestes ---------- */
  document.addEventListener('pointerdown', function (e) { if (e.target.id === 'cv3d') enRoute++; }, true);
  document.addEventListener('click', function (e) {
    if (!actif() || e.target.id !== 'cv3d') return; var h = P() && P().toucher(e.clientX, e.clientY); lieu = h && h.loc; rappel = null;
  }, true);
  // après ui.js (qui referme le menu d'un pion au même clic) : sinon l'ancien menu restait affiché sans répondre
  document.addEventListener('click', function (e) {
    if (!actif() || !e.target.closest || e.target.id === 'cv3d') return;
    var b = e.target.closest('[data-onglet],[data-tcarte],[data-tretour],[data-voir],[data-vue]'); if (!b || !F.currentState()) return; var d = b.dataset; if (F.sfx) F.sfx(d.tcarte ? 'select' : 'page');
    if (d.onglet) { if (d.onglet === onglet && ouverte < 0 && page) page.scrollTop = 0; aller(d.onglet); fermerFeuilles(); }
    else if (d.tcarte) { ouverte = +d.tcarte; cle = F.currentState().zone[ouverte]; try { history.pushState({ telCarte: 1 }, ''); } catch (x) {} }
    else if (d.tretour) ouverte = -1;
    else if (d.voir) { aller('carte'); lieu = d.voir; F.rerender(); if (P()) { tout = false; montrer([d.voir], HAUT + 20, libre(), .3, .4); setTimeout(function () { if (P()) P().anneau(d.voir, '#ffe9d2'); }, 380); } return; }
    else if (d.vue) { tout = !tout; if (P()) { if (tout) montrer(c0.st.map.terr.map(function (t) { return 't' + t.id; }), HAUT + 34, libre() - 10, .3, 1.15); else montrer(mesTerres(c0), HAUT + 20, libre(), .34, .75); } }
    F.rerender();
  });
  function fermerFeuilles() { ['closepop', 'closeradial'].forEach(function (k) { var x = document.querySelector('[data-' + k + ']'); if (x && x.offsetParent) x.click(); }); }
  addEventListener('popstate', function () { if (actif() && ouverte >= 0) { ouverte = -1; F.rerender(); } });

  /* ---------- didacticiel : deux étapes décrivent la barre de l'ordinateur, on dit ici où regarder au téléphone ---------- */
  var ETAPE = { 2: L('En bas, votre or et le bouton rouge, qui fait passer à la phase suivante. Vos unités et vos trois chemins vers la victoire sont dans l’onglet Royaume.', 'At the bottom: your gold, and the red button that moves on to the next phase. Your units and your three paths to victory are in the Realm tab.'),
    4: L('Vous recevez 1 or par territoire, et 1 de plus par cité. La solde de vos unités est ensuite retirée. Le détail est dans l’onglet Royaume.', 'You receive 1 gold per territory, plus 1 more per city. Your units’ wages are then taken off. The details are in the Realm tab.') };
  function relire(b) { var n = b.querySelector('.tuto-head .muted'), t = n && ETAPE[parseInt(n.textContent, 10)], q = b.querySelector('p'); if (t && actif() && q && q.textContent !== t) q.textContent = t; }
  var guet = new MutationObserver(function () { var b = $('tutoBox'); if (!b) return; guet.disconnect(); relire(b); new MutationObserver(function () { relire(b); }).observe(b, { childList: true }); });
  guet.observe(document.body, { childList: true });

  T.entete = entete; T.joueurs = joueurs; T.marche = marche; T.bas = bas; T.onglet = function (o) { if (o) { aller(o); F.rerender(); } return onglet; };
})(window.FOF = window.FOF || {});
