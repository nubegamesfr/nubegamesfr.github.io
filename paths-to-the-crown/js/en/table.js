/* REFONTE - la table de jeu.
   A (par défaut) : le plateau partout, les joueurs en haut, la rangée de cartes en bas.
   C (« Voir le marché ») : les cinq cartes en grand, le plateau réduit en vignette. Sur téléphone, le marché s'ouvre directement ainsi.
   ui.js garde les règles d'interface et les clics (attributs data-*) ; ce fichier ne fait que dessiner. */
(function (F) {
  'use strict';
  var esc = F.esc, $ = function (id) { return document.getElementById(id); };
  var ouverte = -1, cleOuverte = '', vueAvant = null, etaitGrand = false;

  /* ---------- petits morceaux ---------- */
  // un motif par joueur : on ne dépend jamais de la couleur seule
  var MOTIF = ['<path d="M2 2h28v9H2z"/>', '<path d="M12 0h8v40h-8z"/>', '<path d="M0 4 32 32v9L0 13z"/>', '<path fill-rule="evenodd" d="M4.0 17.0A12.0 12.0 0 1 1 28.0 17.0A12.0 12.0 0 1 1 4.0 17.0ZM5.7 17.0A10.3 10.3 0 1 0 26.3 17.0A10.3 10.3 0 1 0 5.7 17.0Z"/><path fill-rule="evenodd" d="M16.0 16.2L18.4 16.0L21.6 14.8L24.9 12.5L26.2 14.6L26.7 17.0L26.2 19.4L24.9 21.5L21.6 19.2L18.4 18.0L16.0 17.8Z"/><path fill-rule="evenodd" d="M16.8 17.0L17.0 19.4L18.2 22.6L20.5 25.9L18.4 27.2L16.0 27.7L13.6 27.2L11.5 25.9L13.8 22.6L15.0 19.4L15.2 17.0Z"/><path fill-rule="evenodd" d="M16.0 17.8L13.6 18.0L10.4 19.2L7.1 21.5L5.8 19.4L5.3 17.0L5.8 14.6L7.1 12.5L10.4 14.8L13.6 16.0L16.0 16.2Z"/><path fill-rule="evenodd" d="M15.2 17.0L15.0 14.6L13.8 11.4L11.5 8.1L13.6 6.8L16.0 6.3L18.4 6.8L20.5 8.1L18.2 11.4L17.0 14.6L16.8 17.0Z"/>', '<path d="m16 12 16 14v9L16 21 0 35v-9z"/>', '<path d="m16 7 10 12-10 13L6 19z"/>'];
  var ECU = 'M2 2h28v17c0 8-6 13-14 16C8 32 2 27 2 19z', nb = 0;
  function blason(c, i, t) {
    var peint = F.Blasons && F.Blasons.pret && F.Blasons.html(F.Blasons.pour(i), c.color(i), t); if (peint) return peint;
    var id = 'ecu' + (nb++ % 9999);
    return '<svg class="blason" width="' + t + '" height="' + Math.round(t * 1.15) + '" viewBox="0 0 32 37" aria-hidden="true"><clipPath id="' + id + '"><path d="' + ECU + '"/></clipPath><g clip-path="url(#' + id + ')"><path fill="' + c.color(i) + '" d="M0 0h32v37H0z"/><g fill="#ffe9d2">' + MOTIF[i % 6] + '</g></g><path d="' + ECU + '" fill="none" stroke="#17102b" stroke-width="2"/></svg>';
  }
  function or(n) { return '<span class="t-or"><i></i>' + n + '</span>'; }
  var IC = { terr: 'terr', dip: 'dip' };
  function ico(k) { return F.ic(IC[k] || 'bld-' + k, 20, 't-ico'); }
  function buts(c, p) {
    var v = c.st.victory, l = [['terr', 'Territories', F.terrOf(c.st, p.id).length, v.mil], ['T', 'Temples', F.countBld(c.st, p.id, 'T'), v.rel], ['dip', 'Diplomacy', p.dip, v.dip]];
    return '<span class="buts">' + l.map(function (x) {
      if (x[0] === 'dip' && p.tyran) return '<span class="but" title="Tyrant: no more Diplomacy">' + ico('dip') + '<b>✕</b></span>';
      return '<span class="but' + (x[2] >= x[3] * .7 ? ' pres' : '') + '" title="' + x[1] + ': ' + x[2] + ' of ' + x[3] + ' to win">' + ico(x[0]) + '<b>' + x[2] + '</b><small>/' + x[3] + '</small></span>';
    }).join('') + '</span>';
  }
  function revenu(c, p) { var i = F.income(c.st, p), n = F.netDe(i); return (n >= 0 ? '+' : '−') + Math.abs(n); }
  // réécrit un bloc seulement s'il a changé, en gardant le focus clavier et le défilement du carrousel
  function poser(el, html) {
    var sig = html.replace(/ecu\d+/g, ''); if (el.dataset.sig === sig) return false;
    var a = document.activeElement, sel = null, car = el.querySelector('.cartes'), x = car ? car.scrollLeft : 0;
    if (a && el.contains(a)) for (var i = 0; i < a.attributes.length; i++) { var t = a.attributes[i]; if (/^data-/.test(t.name)) { sel = '[' + t.name + '="' + t.value + '"]'; break; } }
    el.dataset.sig = sig; el.innerHTML = html;
    car = el.querySelector('.cartes'); if (car) car.scrollLeft = x;
    if (sel) { var n = el.querySelector(sel); if (n && !n.disabled) n.focus({ preventScroll: true }); }
    return true;
  }

  /* ---------- effets résumés : lisibles sur la petite carte, avant d'ouvrir quoi que ce soit ---------- */
  var COURT = {
    corbeau: '+1 Diplomacy, delivered to an enemy capital', emissaire: '+2 Diplomacy, delivered to an enemy capital', emnef: '+2 Diplomacy, delivered to an enemy capital',
    pelerin: '+2 Diplomacy on an enemy temple', heraut: '+1 Diplomacy per turn spent at peace', ambassadeur: 'Peace pact in an enemy capital',
    colonie: 'Takes a neutral territory, camp included', exploratrice: 'Takes a neutral on another continent, +3 gold', caboteur: '+3 gold per turn on an enemy port',
    caravanier: '+3 gold per turn on an enemy city', espion: 'Looks at the top card of the deck', partisan: 'Converts the buildings on a tile, except temples',
    predicateur: 'Converts an enemy temple', gouverneur: 'Converts enemy buildings on your land', pretresse: 'Rerolls the die of a lost fight',
    trebuchets: 'Destroys one enemy building per turn', maitre: '+2 defence for one of your temples', calomniateur: '−2 Diplomacy for an opponent',
    boutefeu: 'Blocks the income of an enemy tile', prelat: '+2 gold per turn and per temple', chroniqueur: '+1 Diplomacy per battle won', cartographe: 'Your pieces travel from port to port'
  };
  function art(k) { return F.unitArt(k) || 'assets/cardback.jpg'; }
  function force(d) { return '<div class="force" role="group" aria-label="Strength by terrain">' + F.BIOMES.map(function (b, i) { return '<span title="' + F.BIOME_NAMES[b] + '">' + F.ic('biome-' + b, 24, '', F.BIOME_NAMES[b]) + '<b>' + d.pow[i] + '</b></span>'; }).join('') + '</div>'; }
  function carte(c, i) {
    var st = c.st, k = st.zone[i]; if (!k) return null;
    var p = F.cur(st), d = F.unitDef(k), non = F.canBuy(st, k), depl = c.mode && c.mode.kind === 'deploy', noR = F.canReserve(st, i), pq = F.pourquoi(st, k), dz = p.flags.discarded ? 'Only one discard per turn.' : depl ? 'First choose where to deploy your unit.' : '';
    var raison = pq || 'You can buy it.';
    if (non && !noR) raison += ' You can reserve it.';
    return {
      i: i, k: k, d: d, non: non, cle: i + ':' + k + ':' + st.deck.length,
      ligne: '<div class="ligne aj-ligne">' + F.prixHTML(st, p, k) + F.condHTML(st, p, k, c.grand ? 26 : 20) + '</div>', pq: pq,
      depl: '<span class="depl" title="Movement per turn">' + (d.move ? d.move + ' tile' + (d.move > 1 ? 's' : '') + ' per turn' : 'Doesn’t move') + '</span>',
      raison: '<p class="raison">' + (F.manque(st, p, k).phrase && pq ? F.ic('warn', 18, 'aj-w') + ' ' : '') + esc(raison) + '</p>',
      gestes: '<div class="gestes"><button type="button" class="b noir" data-discard="' + i + '"' + (dz ? F.bloque(dz) : ' title="Take it out of the Market"') + '>Discard</button>' +
        '<button type="button" class="b" data-buy="' + i + '"' + (non || depl ? F.bloque(pq || dz) : '') + '>Buy, ' + d.upkeep + ' gold</button>' +
        (F.avecReserve(st) ? '<button type="button" class="b bronze" data-reserve="' + i + '"' + (noR || depl ? F.bloque(noR || dz) : ' title="' + esc('Instead of your purchase for the turn: keep it for yourself without deploying it, then pay 1 gold every turn. You can recruit it from your next turn on.') + '"') + '>Reserve, 1 gold</button>' : '') +
        '</div>'
    };
  }
  // la place d'une carte qu'on vient de réserver : rien ne s'y montre avant l'action suivante, et on peut encore annuler
  function libre(c, i, cls) {
    var a = c.attente; if (!a || a.slot !== i) return '<div class="' + cls + ' vide">No more cards</div>';
    return '<div class="' + cls + ' attend-res"><p><b>' + esc(a.nom) + '</b>Card reserved</p><button type="button" class="b" data-undo="1">Undo the reservation</button><small>The next card shows up with your next action.</small></div>';
  }
  function quotas(c) {
    var p = F.cur(c.st), n = p.flags.yusuf ? 3 : 1;
    function q(fait, t) { return '<span class="quota' + (fait ? ' fait' : '') + '">' + (fait ? F.ic('check', 14) : '') + t + '</span>'; }
    return '<span class="quotas">' + q(p.flags.yusuf ? p.flags.buys >= 3 : p.flags.bought, (n > 1 ? n + ' purchases' : '1 purchase') + (F.avecReserve(c.st) ? n > 1 ? ' or reservations' : ' or reservation' : '')) + q(p.flags.discarded, '1 discard') + '</span>';
  }

  /* ---------- en-tête : tour, phase, chronique, menu ---------- */
  var PH = [['collect', 'Income'], ['recruit', 'Recruit'], ['military', 'Military'], ['build', 'Build']];
  function entete(c) {
    var n = PH.map(function (x) { return x[0]; }).indexOf(c.st.phase);
    poser($('roundChip'), 'Round ' + c.st.round + (c.net ? ' <span class="room-code" title="Room code">' + c.net.code + '</span>' : ''));
    poser($('phases'), PH.map(function (x, i) { return '<span class="ph' + (i < n ? ' fait' : '') + '"' + (i === n ? ' aria-current="step"' : '') + '>' + x[1] + '</span>'; }).join(''));
    var g = $('game'); g.dataset.phase = c.st.phase; g.classList.toggle('attend', !c.aMoi); g.classList.toggle('grand', c.grand);
  }

  /* ---------- les joueurs ---------- */
  function joueurs(c) {
    var st = c.st, el = $('players'); el.dataset.n = st.players.length;
    poser(el, F.ordre(st).map(function (i) { return st.players[i]; }).map(function (p) {   // de gauche à droite : l'ordre de jeu
      var busy = p.id === c.acteur && p.alive && !st.winner && !c.aMoi;
      var etats = (p.tyran ? '<span class="etat tyran">' + F.ic('crown', 22) + 'Tyrant</span>' : '') + (p.pact !== null ? '<span class="etat">Pact</span>' : '') + (!p.alive ? '<span class="etat">Eliminated</span>' : '');
      return '<div class="fanion' + (p.id === st.cur ? ' actif' : '') + (p.id === c.moi.id ? ' moi' : '') + (p.alive ? '' : ' mort') + (p.tyran ? ' tyran' : '') + (F.procheVictoire(st, p).length ? ' proche' : '') + '" style="--c:' + c.color(p.id) + '">' +
        '<button type="button" class="qui" data-heroinfo="' + p.id + '" title="See ' + esc(F.LEADERS[p.leader].name) + '’s sheet">' + (F.heroRond(p.leader) ? '<img class="heros" src="' + F.heroRond(p.leader) + '" alt="">' : '') +
        '<span class="nom">' + blason(c, p.id, 22) + '<b>' + esc(p.name) + '</b>' + or(p.gold) + '</span>' + buts(c, p) +
        (busy ? '<span class="pense" aria-label="thinking"><i></i><i></i><i></i></span>' : '') + '</button>' + (etats ? '<span class="etats">' + etats + '</span>' : '') + c.espion(p) + '</div>';
    }).join(''));
  }

  /* ---------- le marché ---------- */
  function marche(c) {
    var el = $('market'), st = c.st;
    if (st.phase !== 'recruit' || st.pending.length || !c.aMoi) { el.hidden = true; ouverte = -1; return camera(c, false); }
    var tel = c.tel, l = st.zone.map(function (k, i) { return carte(c, i); });
    if (ouverte >= 0 && (!l[ouverte] || l[ouverte].k !== cleOuverte)) ouverte = -1;
    el.className = 'marche ' + (c.grand ? 'en-grand' : 'frise'); el.hidden = !c.grand && tel;
    if (!c.grand) {
      poser(el, '<div class="f-tete"><b>The Market</b>' + quotas(c) + '<button type="button" class="b2" data-showmarket="1">See the Market up close</button></div><div class="f-cartes">' + l.map(function (x, i) {
        if (!x) return libre(c, i, 'fc');
        var o = x.i === ouverte;
        return '<article class="fc' + (x.non ? ' non' : '') + (o ? ' ouverte' : '') + '" data-slotkey="' + x.cle + '">' +
          '<button type="button" class="face" data-carte="' + x.i + '" aria-expanded="' + o + '"' + (x.pq && !o ? ' data-info="txt" data-raison="' + esc(x.pq) + '"' : '') + '><img class="art" src="' + art(x.k) + '" alt=""><span class="titre">' + esc(x.d.name) + '</span>' +
          (o ? '' : '<span class="bref">' + (x.d.pow ? force(x.d) : esc(COURT[x.k] || x.d.text)) + '</span>') + x.ligne + '</button>' +
          (o ? '<div class="plus">' + (x.d.pow ? force(x.d) : '<p class="effet">' + esc(x.d.text) + '</p>') + x.depl + x.raison + x.gestes + '</div>' : '') + '</article>';
      }).join('') + '</div>');
    } else {
      var neuf = poser(el, '<h2 class="m-titre">The Market</h2><p class="m-sous">' + quotas(c) + '<span class="m-deck">Deck ' + st.deck.length + ', discard ' + st.discard.length + '</span></p>' + (F.reservesDe(st, F.cur(st).id).length ? '<div class="m-res">' + F.reservesDe(st, F.cur(st).id).map(function (r) { return '<button type="button" data-vreserve="' + r.uid + '">' + F.ic('lock', 16) + '<span>' + esc(F.unitDef(r.key).name) + '</span></button>'; }).join('') + '</div>' : '') +
        '<button type="button" class="vers-carte" data-hidemarket="1"><span>See the map</span></button><div class="cartes" tabindex="-1">' + l.map(function (x, i) {
          if (!x) return libre(c, i, 'grande');
          return '<article class="grande' + (x.non ? ' non' : '') + '" data-slotkey="' + x.cle + '">' + '<img class="art" src="' + art(x.k) + '" alt=""><div class="corps"><h3>' + esc(x.d.name) + '</h3><div class="quoi">' + (x.d.pow ? force(x.d) : '<p class="effet">' + esc(x.d.text) + '</p>') + x.depl + '</div>' + x.ligne + x.raison + x.gestes + '</div></article>';
        }).join('') + '</div><div class="points" aria-hidden="true">' + l.map(function () { return '<i></i>'; }).join('') + '</div>');
      if (neuf || !etaitGrand) points();
      if (!etaitGrand && !tel) { var v = el.querySelector('.vers-carte'); if (v) v.focus({ preventScroll: true }); }
    }
    camera(c, c.grand);
  }
  // en grand, la vignette montre tout le plateau ; au retour, on retrouve le cadrage qu'on avait
  function camera(c, grand) {
    var P = F.p3d && F.Plateau; if (grand === etaitGrand) return; etaitGrand = grand; if (!P || !P.pret || !P.vue) return;
    if (grand) { vueAvant = P.vue(); requestAnimationFrame(function () { P.camera('ensemble'); }); } else if (vueAvant) { var v = vueAvant; vueAvant = null; requestAnimationFrame(function () { P.vue(v); }); }
  }
  function points() {
    var b = document.querySelector('#market .cartes'), l = document.querySelectorAll('#market .points i'); if (!b || !l.length) return;
    var m = b.scrollLeft + b.clientWidth / 2, best = 0, d = 1e9; b.querySelectorAll('.grande').forEach(function (e, i) { var q = Math.abs(e.offsetLeft + e.offsetWidth / 2 - m); if (q < d) { d = q; best = i; } });
    l.forEach(function (e, i) { e.className = i === best ? 'ici' : ''; });
  }
  document.addEventListener('scroll', function (e) { if (e.target.classList && e.target.classList.contains('cartes')) points(); }, true);

  /* ---------- le bas : ma bourse, mes troupes, ce qu'il y a à faire, le bouton de suite ---------- */
  var SUITE = { collect: 'Go to Recruit', recruit: 'Go to Military', military: 'Go to Build', build: 'End my turn' };
  function depuis(c, max) {
    var l = c.st.log, i = l.length; while (i > 0 && l[i - 1].p !== c.moi.id && l[i - 1].k !== 'start') i--;
    return l.slice(i).slice(-max).map(function (x) { return '<li' + (x.p === null ? '' : ' style="--c:' + c.color(x.p) + '"') + '>' + esc(x.m) + '</li>'; }).join('');
  }
  function centre(c) {
    var st = c.st, p = F.cur(st), h = '';
    if (c.err) h += '<p class="alerte" role="alert">' + F.ic('warn', 18) + esc(c.err) + '</p>';
    if (!c.aMoi) {
      var a = st.players[c.acteur], d = depuis(c, c.minijeu ? 2 : 3);
      return h + '<p class="dit">' + blason(c, a.id, 22) + '<span><b>' + esc(a.name) + '</b> ' + c.faire[st.phase] + '</span></p>' + (c.minijeu ? '<div class="tt-duo"><button type="button" class="b2 tt" data-ttouvre="1">' + F.icJeu('luth', 36) + 'TicTocum</button><button type="button" class="b2 tt" data-mjouvre="1">' + F.icJeu('jeux', 36) + 'Mini-games</button></div>' : '') + (d ? '<ul class="depuis">' + d + '</ul>' : '');
    }
    if (st.phase === 'collect') {
      var q = st.collect, i = q ? q.inc : F.income(st, p), n = q ? q.net : F.netDe(i), dd = depuis(c, 3);
      h += '<p class="dit collecte"><b>Your move.</b> <span>Income <b>+' + i.total + '</b></span><span>Upkeep <b>−' + i.upkeep + '</b></span>' + (i.reserve ? '<span>Reserve <b>−' + i.reserve + '</b></span>' : '') + '<span class="total">' + or((n >= 0 ? '+' : '−') + Math.abs(n)) + '</span><button type="button" class="b2" data-collecte="1">Details</button></p>';
      if (q && q.taken) h += '<p class="alerte">' + q.taken + ' gold taken back from your units, which deserted.</p>';
      if (p.gold < 0) h += '<p class="alerte">Negative treasury: no recruiting and no building.</p>';
      if (p.tyran) h += '<p class="alerte">You’re a Tyrant: one of your territories will revolt at the end of the turn.</p>';
      return h + (dd ? '<p class="petit">Since your last turn</p><ul class="depuis">' + dd + '</ul>' : '');
    }
    if (st.phase === 'recruit') return h + (c.tel ? '<button type="button" class="b clair" data-showmarket="1">See the Market</button>' : '');
    if (st.phase === 'military') return h + (c.mode && c.mode.groupe ? '' : '<p class="dit">Tap one of your glowing pieces, then its destination.</p>');
    return h + '<p class="dit">Tap one of your territories to build there.</p><ul class="prix">' + F.BUILDING_ORDER.map(function (b) {
      var x = F.bldCost(st, p, b); return '<li class="' + (p.gold < x ? 'cher' : '') + '">' + ico(b) + '<b>' + F.BUILDINGS[b].name + '</b>' + or(x) + '<small>' + esc((c.effets[b] || [''])[0]) + '</small></li>';
    }).join('') + '</ul>';
  }
  function troupes(c) {
    var st = c.st, p = c.moi, mil = c.aMoi && st.phase === 'military' && p.id === st.cur, lic = c.aMoi && st.phase === 'recruit' && p.id === st.cur && !p.flags.released && !st.pending.length && !st.winner;
    var lm = p.lConq || p.lFought ? 0 : p.lMovesLeft || 0;
    var h = '<div class="tr chef' + (mil && !lm ? ' fini' : '') + (c.aMoi && F.peutAgir(st, p, 'L') ? ' agit' : '') + '"><button type="button" ' + (mil && lm ? 'data-move="L"' : 'data-heroinfo="' + p.id + '"') + '>' + (F.heroRond(p.leader) ? '<img src="' + F.heroRond(p.leader) + '" alt="">' : '') + '<b>' + esc(F.LEADERS[p.leader].name) + '</b><small>' + (p.lpos ? esc(F.locName(st, p.lpos)) : '') + '</small>' + (mil && lm ? '<em>' + lm + '</em>' : '') + '</button></div>';
    return h + F.army(st, p.id).map(function (u) {
      var fini = u.fought || u.pacif || u.movesLeft <= 0;
      return '<div class="tr' + (mil && fini ? ' fini' : '') + (c.aMoi && F.peutAgir(st, p, u) ? ' agit' : '') + '" data-key="' + u.key + '"><button type="button" data-mini="' + u.uid + '"><img src="' + art(u.key) + '" alt=""><b>' + esc(F.unitDef(u.key).name) + '</b><small>' + esc(F.locName(st, u.pos)) + '</small>' + (mil && !fini ? '<em title="Tiles left">' + u.movesLeft + '</em>' : '') + '</button>' +
        (lic ? '<button type="button" class="licencier" data-release="' + u.uid + '" title="Dismiss this unit to make room" aria-label="Dismiss ' + esc(F.unitDef(u.key).name) + '">' + F.ic('skull', 16) + '</button>' : '') + '</div>';
    }).join('') + F.reservesDe(st, p.id).map(function (r) {
      var pret = c.aMoi && st.phase === 'recruit' && p.id === st.cur && !st.pending.length && !F.canRecruitReserve(st, r.uid);
      return '<div class="tr reserve' + (pret ? ' pret' : '') + '" data-key="' + r.key + '"><button type="button" data-vreserve="' + r.uid + '" title="Reserved card, not deployed yet"><img src="' + art(r.key) + '" alt=""><span class="verrou">' + F.ic('lock', 15) + '</span><b>' + esc(F.unitDef(r.key).name) + '</b><small>' + (pret ? 'Recruit it' : F.manque(st, p, r.key).cond ? F.condHTML(st, p, r.key, 15) : 'Reserved') + '</small></button></div>';
    }).join('') + (c.tel ? '' : new Array(Math.max(0, 4 - F.army(st, p.id).length - F.reservesDe(st, p.id).length) + 1).join('<div class="tr libre">Free slot</div>'));
  }
  function bas(c) {
    var st = c.st, p = c.moi, cur = F.cur(st), a = st.players[c.acteur], h = '';
    h += '<section class="a-moi" aria-label="You" data-tour="Your turn"><div class="bourse" title="Your treasury, and what it earns each turn">' + or(p.gold) + '<small>' + revenu(c, p) + ' per turn</small></div>' + (c.tel ? buts(c, p) : '') + '<div class="troupes">' + troupes(c) + '</div></section>';
    h += '<section class="centre">' + centre(c) + '</section><section class="fin">';
    if (!F.Pouvoirs && cur.leader === 'yusuf' && st.phase === 'recruit' && c.aMoi && !st.pending.length) h += '<button type="button" class="b2" data-yusuf="1"' + (cur.yusufUsed ? ' disabled title="Power already used"' : ' title="Once per game: 3 purchases this turn"') + '>' + (cur.flags.yusuf ? 'Yusuf: 3 purchases this turn' : 'Yusuf: buy 3 cards') + '</button>';
    if (!F.Pouvoirs && cur.leader === 'edouard' && st.phase === 'collect' && c.aMoi) h += '<button type="button" class="b2" data-act="edouard"' + (cur.edouardUsed || cur.dip > F.EDOUARD_MAX || cur.gold < F.EDOUARD_COUT || cur.tyran || cur.attackedLast || cur.raidedLast ? ' disabled' : '') + '>' + esc(F.LEADERS.edouard.name.split(' ')[0]) + ': ' + F.EDOUARD_COUT + ' gold for 1 Diplomacy</button>';
    if (c.annulable) h += '<button type="button" class="b2" data-undo="1" title="Go back to before your last action (except combat, purchase, discard and Spy)">Undo<span> the last action</span></button>';
    h += '<button type="button" class="b go" data-next="1"' + (st.pending.length || st.winner || !c.aMoi ? ' disabled' : '') + '>' + (c.aMoi ? SUITE[st.phase] : esc(a.name) + '’s turn') + '</button>' + (c.aMoi ? F.rappelArmees(st, cur) : '') + '</section>';
    var el = $('mat'); poser(el, h); el.style.setProperty('--c', c.color(p.id));
  }

  /* ---------- mise en place : on range l'ancien en-tête dans le menu, sans perdre un bouton ---------- */
  function installer() {
    document.documentElement.classList.add('table');
    ['bar', 'left', 'right', 'mat', 'market'].forEach(function (k) { document.querySelectorAll('#game .' + k).forEach(function (e) { e.classList.remove(k); }); });
    var hd = document.querySelector('#game > header'), m = document.createElement('div'), t = document.createElement('div'), o = document.createElement('div');
    m.className = 't-menu'; m.id = 'tMenu'; t.className = 'tour'; o.className = 'outils';
    var mj = document.createElement('button'); mj.type = 'button'; mj.id = 'mjBtn'; mj.className = 'btn ghost'; mj.hidden = true; mj.setAttribute('aria-controls', 'mjFen'); mj.innerHTML = F.ic('dice', 18) + '<span class="mot" title="Play while others take their turn">Mini-games</span>';
    t.append($('roundChip'), $('phases'), $('pauseLbl')); o.append($('chatBtn'), mj, $('logBtn'), $('menuBtn'));
    ['helpBtn', 'glossBtn', 'deckBtn', 'setBtn', 'pauseBtn', 'bugBtn', 'themeBtn'].forEach(function (id) { m.append($(id)); }); m.append(hd.querySelector('.lang-btn'), $('newBtn'), $('flagBtn'));
    var lg = document.querySelector('#game .legend'); if (lg) m.append(lg);
    hd.replaceChildren(o, t, m); $('menuBtn').insertAdjacentHTML('beforeend', '<span class="mot">Menu</span>'); $('logBtn').lastChild.remove(); $('logBtn').insertAdjacentHTML('beforeend', '<span class="mot">Chronicle</span>'); $('menuBtn').setAttribute('aria-controls', 'tMenu');
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-carte],[data-panneau]'); if (!b || b.closest('#setup')) return;
      if (b.dataset.panneau) return $('logBtn').click();
      var i = +b.dataset.carte, st = F.currentState(); ouverte = ouverte === i ? -1 : i; cleOuverte = st.zone[i]; if (F.sfx) F.sfx('select'); F.rerender();
    });
  }
  F.Table = { entete: entete, joueurs: joueurs, marche: marche, bas: bas, blason: blason, get ouverte() { return ouverte; }, fermer: function () { var o = ouverte >= 0; ouverte = -1; return o; } };
  installer();
})(window.FOF = window.FOF || {});
