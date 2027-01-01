/* Dire clairement ce qui manque, ce que fait un bâtiment, et qui peut encore agir.
   Rien n'est recalculé ici : les comptes viennent du moteur (countBld, canBuy, canBuild, reach, attackTargets, effectAvailable).
   Une seule infobulle pour tout le jeu : souris posée, appui long au doigt, ou touche Tab. Un bouton indisponible l'ouvre aussi quand on le touche.
   Les deux langues vivent ici : L('français', 'anglais'). */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var esc = function (s) { return F.esc(s); };

  /* ---------- ce qui manque pour une carte ---------- */
  var NOMS = { C: L(['campement', 'campements'], ['camp', 'camps']), F: ['fort', 'forts'], P: ['port', 'ports'], Ci: L(['cité', 'cités'], ['city', 'cities']), T: ['temple', 'temples'], A: L(['ambassade', 'ambassades'], ['embassy', 'embassies']) };
  F.nomBat = function (t, n) { return NOMS[t][n > 1 ? 1 : 0]; };
  F.manque = function (st, p, key) {
    var d = F.unitDef(key), dip = d.req[0] === 'D', faut = d.req[1], a = dip ? p.dip : F.countBld(st, p.id, d.req[0]), n = faut - a, l = [], m = { type: d.req[0], a: a, faut: faut, cond: n > 0, or: Math.max(0, d.upkeep - p.gold) };
    if (n > 0) l.push(dip ? L(n + ' de diplomatie (' + a + ' sur ' + faut + ')', n + ' diplomacy (' + a + ' of ' + faut + ')') : n + ' ' + F.nomBat(d.req[0], n) + L(' (' + a + ' sur ' + faut + ')', ' (' + a + ' of ' + faut + ')'));
    if (m.or) l.push(m.or + L(' or', ' gold'));
    m.phrase = l.length ? L('Il vous manque ', 'You need ') + (EN ? l.join(' and ').replace(/^(\d+)/, '$1 more') : l.join(' et ')) + '.' : '';
    return m;
  };
  // pourquoi cette carte ne s'achète pas, en clair ; null si elle s'achète
  F.pourquoi = function (st, key, sauf) {
    var non = F.canBuy(st, key, sauf); if (!non) return null; var p = F.cur(st);
    return st.phase === 'recruit' && !F.achatBloque(st, p, key, sauf) && F.manque(st, p, key).phrase || non;
  };
  function nomReq(t) { return t === 'D' ? L('Diplomatie', 'Diplomacy') : F.BUILDINGS[t].name; }
  // la condition d'une carte : image et nom du bâtiment, et le compte s'il en manque, avec le signe d'alerte
  F.condHTML = function (st, p, key, t) {
    var m = F.manque(st, p, key); t = t || 20;
    return '<span class="cond aj-cond' + (m.cond ? ' manque' : '') + '">' + (m.cond ? F.ic('warn', t - 2, 'aj-w', L('Il en manque', 'Not enough')) : '') + F.ic(m.type === 'D' ? 'dip' : 'bld-' + m.type, t) + '<span class="aj-n">' + esc(nomReq(m.type)) + '</span><b>' + (m.cond ? m.a + '/' + m.faut : '× ' + m.faut) + '</b></span>';
  };
  F.prixHTML = function (st, p, key) { var d = F.unitDef(key), m = F.manque(st, p, key); return '<span class="t-or' + (m.or ? ' manque' : '') + '">' + (m.or ? F.ic('warn', 17, 'aj-w', L('Pas assez d’or', 'Not enough gold')) : '') + '<i></i>' + d.upkeep + '</span>'; };

  /* ---------- qui peut encore agir ---------- */
  function aLui(st, p) { return st.cur === p.id && !st.pending.length && !st.winner; }
  F.casesPossibles = function (st, p, piece) {
    var chef = piece === 'L', o = chef ? 'L' : piece, de = chef ? p.lpos : o.pos, n = chef ? (p.lConq || p.lFought ? 0 : p.lMovesLeft || 0) : (o.fought || o.pacif ? 0 : o.movesLeft || 0);
    if (!de || n <= 0) return false; return Object.keys(F.reach(st, de, o, p, n)).length > 0 || F.portHops(st, p, de, n).length > 0;
  };
  F.peutPacifier = function (st, p, u) {
    var t = u.pos[0] === 't' ? st.map.terr[+u.pos.slice(1)] : null;
    return !!t && F.isElite(u.key) && t.ctrl === p.id && t.blds.some(function (b) { return b.o !== p.id; }) && t.conqStamp < st.turnNo && u.arr < st.turnNo && !u.moved && !u.fought && !u.pacif && !p.flags.pacified;
  };
  F.peutConquerir = function (st, p) { var t = p.lpos && p.lpos[0] === 't' ? st.map.terr[+p.lpos.slice(1)] : null; return !!t && t.ctrl === null && t.revoltFrom !== p.id && p.lArr < st.turnNo && !p.lMoved && !p.lFought && !p.lConq; };
  // piece : 'L' pour le dirigeant, sinon l'unité
  F.peutAgir = function (st, p, piece) {
    if (!p.alive) return false;
    if (piece !== 'L' && piece.key === 'espion') return !st.winner && !(st.spies && st.spies[p.id]) && !F.refus(st, { type: 'spy', pid: p.id }) || aLui(st, p) && st.phase === 'military' && F.casesPossibles(st, p, piece);
    if (!aLui(st, p) || st.phase !== 'military') return false;
    if (F.casesPossibles(st, p, piece)) return true;
    if (piece === 'L') return F.peutConquerir(st, p) || !p.lFought && !p.lConq && F.attackTargets(st, p.lpos).length > 0;
    if (F.isElite(piece.key) && !piece.fought && !piece.pacif && F.attackTargets(st, piece.pos).length) return true;
    return F.peutPacifier(st, p, piece) || !!F.effectAvailable(st, piece);
  };
  // les armées (unités de combat et dirigeant) qui n'ont pas bougé du tour alors qu'elles le peuvent ; ni l'Espionne ni les autres cartes spéciales
  F.armeesImmobiles = function (st, p) {
    if (!aLui(st, p) || st.phase !== 'military') return []; var l = [];
    F.army(st, p.id).forEach(function (u) { if (F.isElite(u.key) && !u.moved && F.casesPossibles(st, p, u)) l.push(u.uid); });
    return l;
  };

  F.rappelArmees = function (st, p) { return F.armeesImmobiles(st, p).length ? '<button type="button" class="aj-reste" data-reste="1" title="' + L('Montrer la prochaine armée à bouger', 'Show the next army to move') + '">' + F.ic('move', 18) + L('Vous n’avez pas bougé toutes vos armées.', 'You haven’t moved all your armies.') + '</button>' : ''; };
  // toutes les lueurs respirent ensemble, quel que soit le moment où elles sont dessinées
  document.addEventListener('animationstart', function (e) { if (e.animationName === 'ajSouffle' && document.getAnimations) document.getAnimations().forEach(function (a) { if (a.animationName === 'ajSouffle') a.startTime = 0; }); });

  /* ---------- attaquer à plusieurs : un raccourci. Les renforts font leur déplacement ordinaire, puis l'assaut ordinaire part. ---------- */
  F.renforts = function (st, loc) {   // mes unités d'élite et mon dirigeant, ailleurs, qui peuvent encore venir sur cette case
    var p = F.cur(st); function vient(pos, piece, n) { return pos && pos !== loc && n > 0 && (F.reach(st, pos, piece, p, n)[loc] !== undefined || F.portHops(st, p, pos, n).indexOf(loc) >= 0); }
    var l = F.army(st, p.id).filter(function (u) { return F.isElite(u.key) && !u.fought && !u.pacif && vient(u.pos, u, u.movesLeft); }).map(function (u) { return { id: String(u.uid), nom: F.unitDef(u.key).name, art: F.unitArt(u.key), pos: u.pos }; });
    if (!p.lConq && !p.lFought && vient(p.lpos, 'L', p.lMovesLeft)) l.push({ id: 'L', nom: F.LEADERS[p.leader].name, art: F.heroRond(p.leader), pos: p.lpos, chef: true });
    return l;
  };
  function vos(x) { return x.chef ? x.nom : L((/^\S*s\b/.test(x.nom) ? 'vos ' : 'votre ') + x.nom, 'your ' + x.nom); }
  F.boutonsAttaque = function (st, loc) {
    function b(avec, nom) { return '<button class="rbtn attack" data-attack="' + loc + '" data-avec="' + avec + '"><b>' + F.ic('swords', 22) + '</b><span>' + esc(nom) + '</span></button>'; }
    var r = st.lecon ? [] : F.renforts(st, loc), p = F.cur(st); if (!r.length) return [b('', L('Attaquer', 'Attack'))];
    var la = F.unitsAt(st, loc, p.id).filter(function (u) { return F.isElite(u.key) && !u.fought && !u.pacif; }).length + (p.lpos === loc && !p.lFought && !p.lConq ? 1 : 0), e = r.filter(function (x) { return !x.chef; });
    return [b((e.length ? e : r).map(function (x) { return x.id; }).join(','), r.length === 1 ? L('Attaquer avec ', 'Attack with ') + vos(r[0]) : L('Attaquer avec des renforts', 'Attack with support')), b('', la > 1 ? L('Attaquer sans renfort', 'Attack without support') : L('Attaquer seul', 'Attack alone'))];
  };
  F.etatAvec = function (st, loc, avec) {   // la partie telle qu'elle serait, renforts arrivés : sert seulement à compter les forces
    if (!avec || !avec.length) return st; var s = Object.assign({}, st);
    s.units = st.units.map(function (u) { return avec.indexOf(String(u.uid)) < 0 ? u : Object.assign({}, u, { pos: loc }); });
    if (avec.indexOf('L') >= 0) s.players = st.players.map(function (p, i) { return i === st.cur ? Object.assign({}, p, { lpos: loc }) : p; }); return s;
  };
  F.renfortsHTML = function (st, m) {
    var r = st.lecon ? [] : F.renforts(st, m.loc); m.avec = (m.avec || []).filter(function (i) { return r.some(function (x) { return x.id === i; }); }); if (!r.length) return '';
    return '<div class="aj-renf"><div class="section-title">' + L('Venir aussi avec', 'Also bring') + '</div><div>' + r.map(function (x) { var oui = m.avec.indexOf(x.id) >= 0; return '<button type="button" class="aj-r" role="checkbox" aria-checked="' + oui + '" data-renfort="' + x.id + '">' + (x.art ? '<img src="' + x.art + '" alt="">' : '') + '<span><b>' + esc(x.nom) + '</b><small>' + esc(F.locName(st, x.pos)) + '</small></span><i>' + (oui ? F.ic('check', 20) : '') + '</i></button>'; }).join('') + '</div></div>';
  };

  /* ---------- partir ensemble ---------- pas de groupe à créer ni à défaire : des pions sur la même case forment un groupe. Aucune règle ne change, ce sont des déplacements ordinaires joués d'un seul geste */
  F.membres = function (st, loc) {   // le dirigeant et les unités d'élite de la case qui peuvent encore bouger ; les cartes spéciales gardent leur vie à elles
    var p = F.cur(st), l = F.unitsAt(st, loc, p.id).filter(function (u) { return F.isElite(u.key) && !u.fought && !u.pacif && u.movesLeft > 0; }).map(function (u) { return { id: String(u.uid), piece: u.uid, obj: u, n: u.movesLeft, nom: F.unitDef(u.key).name, art: F.unitArt(u.key), pos: loc }; });
    if (p.lpos === loc && !p.lConq && !p.lFought && p.lMovesLeft > 0) l.unshift({ id: 'L', piece: 'L', obj: 'L', n: p.lMovesLeft, nom: F.LEADERS[p.leader].name, art: F.heroRond(p.leader), pos: loc }); return l;
  };
  F.porteeCommune = function (st, g) {
    var p = F.cur(st), c = null; g.forEach(function (x) { var r = F.reach(st, x.pos, x.obj, p, x.n); F.portHops(st, p, x.pos, x.n).forEach(function (l) { if (r[l] === undefined) r[l] = x.n; }); if (!c) c = r; else Object.keys(c).forEach(function (k) { if (r[k] === undefined) delete c[k]; else c[k] = Math.max(c[k], r[k]); }); }); return c || {};
  };
  F.bullesGroupe = function (st, loc) {
    var g = F.membres(st, loc), p = F.cur(st), h = [], la = F.unitsAt(st, loc, p.id).filter(function (u) { return F.isElite(u.key) && !u.fought && !u.pacif; }).length + (p.lpos === loc && !p.lFought && !p.lConq ? 1 : 0);
    if (g.length > 1) h.push('<button class="rbtn move aj-ens" data-ensemble="' + loc + '"><b>' + F.ic('move', 22) + '</b><span>' + L('Partir ensemble', 'Move together') + '</span></button>');
    if (la > 1 && F.attackTargets(st, loc).length) h.push('<button class="rbtn attack aj-ens" data-attack="' + loc + '" data-avec=""><b>' + F.ic('swords', 22) + '</b><span>' + L('Attaquer ensemble', 'Attack together') + '</span></button>');
    return h;
  };
  F.ditGroupe = function (st, m) {   // la ligne d'aide habituelle, avec les portraits : toucher un portrait le laisse sur place
    return '<span class="aj-gr">' + m.tous.map(function (x) { var oui = m.groupe.some(function (y) { return y.id === x.id; }); return '<button type="button" role="checkbox" aria-checked="' + oui + '" data-membre="' + x.id + '" title="' + esc(x.nom) + '" aria-label="' + esc(x.nom) + '">' + (x.art ? '<img src="' + x.art + '" alt="">' : esc(x.nom.slice(0, 2))) + '</button>'; }).join('') + '</span>' + L('Touchez leur destination, ou un portrait pour le laisser ici.', 'Tap where they go, or a portrait to leave it here.');
  };

  /* ---------- la capitale ---------- */
  F.capitaleMenacee = function (st, p) {   // qui peut porter une attaque sur ma capitale à son prochain tour (unités d'élite ou dirigeant, à leur pleine portée)
    var loc = 't' + p.capital; if (!p.alive || p.capital === null) return [];
    return st.players.filter(function (q) { return q.alive && q.id !== p.id && (F.army(st, q.id).some(function (u) { return F.isElite(u.key) && (u.pos === loc || F.reach(st, u.pos, u, q, F.unitMove(st, u))[loc] !== undefined); }) || q.lpos && (q.lpos === loc || F.reach(st, q.lpos, 'L', q, 1)[loc] !== undefined)); });
  };
  F.alerteCapitale = function (st, p) {
    var l = F.capitaleMenacee(st, p).map(function (q) { return q.name; }); if (!l.length) return ''; var n = l.length > 1 ? l.slice(0, -1).join(', ') + L(' et ', ' and ') + l[l.length - 1] : l[0];
    return L('Votre capitale est menacée : ' + n + (l.length > 1 ? ' peuvent' : ' peut') + ' l’attaquer au prochain tour. Si elle tombe, la partie est perdue pour vous.', 'Your capital is under threat: ' + n + ' can attack it next turn. If it falls, you are out of the game.');
  };
  F.ditCapitale = function (st, t) {
    var q = t && t.ctrl !== null ? st.players[t.ctrl] : null; if (!q || !q.alive || q.capital !== t.id) return ''; var moi = F.cur(st).id === q.id, al = moi ? F.alerteCapitale(st, q) : '';
    return '<div class="aj-cap">' + F.ic('crown', 24) + '<span><b>' + (moi ? L('Votre capitale.', 'Your capital.') : L((/^[AEIOUYHÉÈÊÂÎÔ]/i.test(q.name) ? 'Capitale d’' : 'Capitale de ') + esc(q.name) + '.', esc(q.name) + '’s capital.')) + '</b> ' + (al ? esc(al.replace(/^[^:]*: /, '').replace(/^./, function (c) { return c.toUpperCase(); })) : moi ? L('Si elle tombe, la partie est perdue.', 'If it falls, the game is lost.') : L('Si elle tombe, la partie est perdue pour ce joueur.', 'If it falls, this player is out.')) + '</span></div>';
  };
  // carte à plat : l'étendard couronné, planté au-dessus de la case
  F.etendardPlat = function (x, y, K, hex, pid) {
    var b = F.Blasons && F.Blasons.image ? F.Blasons.image(F.Blasons.pour(pid), '#ffe9d2', 60) : '';
    return '<g class="aj-etend" pointer-events="none" transform="translate(' + x + ' ' + y + ') scale(' + K + ')"><path d="M0 0V-33" stroke="#17102b" stroke-width="4"/><path d="M0 0V-33" stroke="#f0bd4a" stroke-width="2"/><path d="M-10 -32H10V-12L0 -7.5L-10 -12Z" fill="' + hex + '" stroke="#17102b" stroke-width="1.6" stroke-linejoin="round"/><path d="M-11.5 -32H11.5" stroke="#f0bd4a" stroke-width="2.4" stroke-linecap="round"/>' + (b ? '<image href="' + b + '" x="-7.5" y="-29.5" width="15" height="17"/>' : '') + '<path d="M-8 -34L-10 -43L-5 -39L0 -46L5 -39L10 -43L8 -34Z" fill="#f0bd4a" stroke="#17102b" stroke-width="1.5" stroke-linejoin="round"/></g>';
  };

  /* ---------- ce que fait un bâtiment ---------- */
  var REGLE = {
    C: L('Un territoire peut en avoir plusieurs.', 'A territory can hold several.'), F: L('Un seul par territoire.', 'One per territory.'), P: L('Sur la côte seulement, un par territoire.', 'Coastal tiles only, one per territory.'),
    Ci: L('Une seule par territoire.', 'One per territory.'), T: L('Un seul par territoire.', 'One per territory.'), A: L('Dans votre capitale seulement. Interdite au Tyran.', 'In your capital only. Not for a Tyrant.')
  };
  function cartesDe(b) {
    var l = []; [F.ELITES, F.SPECIALS].forEach(function (g) { Object.keys(g).forEach(function (k) { var d = g[k]; if (d.req[0] === b && !d.retire) l.push([d.req[1], d.name]); }); });
    l.sort(function (x, y) { return x[0] - y[0]; }); var n = l.length - 6; if (n < 2) n = 0;
    return l.slice(0, n ? 6 : l.length).map(function (x) { return esc(x[1]) + '&nbsp;(' + x[0] + ')'; }).join(', ') + (n ? L(' et ' + n + ' autres', ' and ' + n + ' more') : '');
  }
  function bat(b, non) {
    var st = F.currentState(), p = F.cur(st), B = F.BUILDINGS[b], e = (F.effetBat ? F.effetBat(b, p)[1] : '').replace(/^.*? - /, '');
    return '<h5>' + F.ic('bld-' + b, 30) + '<span>' + esc(B.name) + '</span><span class="t-or"><i></i>' + F.bldCost(st, p, b) + '</span></h5><p>' + esc(e.charAt(0).toUpperCase() + e.slice(1)) + '</p><p>' + REGLE[b] + '</p><p class="aj-c"><b>' + L('Cartes débloquées', 'Cards it unlocks') + '</b> ' + cartesDe(b) + '</p>' + (non ? '<p class="aj-non">' + F.ic('warn', 18) + '<span>' + esc(non) + '</span></p>' : '');
  }
  // attributs d'un bouton indisponible : il garde le clavier et la souris, et dit pourquoi
  F.bloque = function (non) { return ' aria-disabled="true" data-info="txt" data-raison="' + esc(non) + '"'; };

  /* ---------- l'infobulle ---------- */
  var bulle = null, de = null, attente = 0, veille = 0, avale = 0, doigt = null;
  function cible(x) { return x && x.closest ? x.closest('[data-info]') : null; }
  function cacher() { clearTimeout(attente); clearInterval(veille); attente = veille = 0; if (de) de.removeAttribute('aria-describedby'); de = null; if (bulle) bulle.hidden = true; }
  function montrer(b) {
    if (!F.currentState || !F.currentState()) return; var i = b.dataset.info, r = b.dataset.raison || ''; clearTimeout(attente); attente = 0;
    if (!bulle) { bulle = document.createElement('div'); bulle.id = 'infoBulle'; bulle.setAttribute('role', 'tooltip'); document.body.appendChild(bulle); }
    bulle.innerHTML = i.slice(0, 4) === 'bat:' ? bat(i.slice(4), r) : '<p class="aj-non seul">' + F.ic(b.getAttribute('aria-disabled') ? 'warn' : 'check', 18) + '<span>' + esc(r) + '</span></p>'; bulle.hidden = false;
    if (de && de !== b) de.removeAttribute('aria-describedby'); de = b; b.setAttribute('aria-describedby', 'infoBulle'); placer();
    clearInterval(veille); veille = setInterval(function () { if (!de || !de.isConnected || !de.getClientRects().length) { var q = de && [].filter.call(document.querySelectorAll('[data-info="' + de.dataset.info + '"]'), function (x) { return x.dataset.tid === de.dataset.tid && x.dataset.idx === de.dataset.idx && x.dataset.raison === de.dataset.raison && x.getClientRects().length; })[0]; if (q) { de = q; placer(); } else cacher(); } }, 200);
  }
  function placer() {
    var r = de.getBoundingClientRect(), c = de.closest('.popover') ? de.closest('.popover').getBoundingClientRect() : r, w = bulle.offsetWidth, h = bulle.offsetHeight, x = c.right + 10, y = r.top + r.height / 2 - h / 2;
    if (x + w > innerWidth - 8) x = c.left - w - 10;
    if (x < 8) { x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)); y = r.top - h - 10; if (y < 8) y = r.bottom + 10; }
    bulle.style.left = Math.round(x) + 'px'; bulle.style.top = Math.round(Math.max(8, Math.min(innerHeight - h - 8, y))) + 'px';
  }
  document.addEventListener('pointerover', function (e) { if (e.pointerType !== 'mouse') return; var b = cible(e.target); if (b === de && b) return; cacher(); if (b) attente = setTimeout(function () { if (b.isConnected) montrer(b); }, 380); }, true);
  document.documentElement.addEventListener('mouseleave', cacher);
  document.addEventListener('focusin', function (e) { var b = cible(e.target); if (b && b.matches(':focus-visible')) montrer(b); });
  document.addEventListener('focusout', function (e) { if (cible(e.target) === de) cacher(); });
  document.addEventListener('pointerdown', function (e) {
    cacher(); if (e.pointerType === 'mouse') return; var b = cible(e.target); if (!b) return;
    doigt = [e.clientX, e.clientY]; attente = setTimeout(function () { avale = Date.now(); montrer(b); if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) {} }, 450);
  }, true);
  document.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' && attente && doigt && Math.hypot(e.clientX - doigt[0], e.clientY - doigt[1]) > 10) { clearTimeout(attente); attente = 0; } }, true);
  document.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') { if (attente) { clearTimeout(attente); attente = 0; } else if (avale) avale = Date.now(); } }, true);
  document.addEventListener('pointercancel', function () { if (attente) cacher(); }, true);
  document.addEventListener('contextmenu', function (e) { if (avale && Date.now() - avale < 900 && cible(e.target)) e.preventDefault(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && de) cacher(); }, true);
  document.addEventListener('click', function (e) {
    var b = cible(e.target), long = avale && Date.now() - avale < 500; avale = 0; if (!b) return;
    if (long || b.getAttribute('aria-disabled') === 'true') { e.preventDefault(); e.stopImmediatePropagation(); if (!long) montrer(b); } else cacher();
  }, true);
})(window.FOF = window.FOF || {});
