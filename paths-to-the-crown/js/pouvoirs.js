/* Cartes à activer (v1.9.36) : un vrai bouton au moment où une carte peut servir, avec ce qu'elle fait et ce qu'elle
   coûte ; grisé, il dit pourquoi. Les règles sont dans engine.js, rien ici ne les change. Les deux langues vivent ici. */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var esc = F.esc; function $(i) { return document.getElementById(i); }
  function signe(s) { return s + L(' de diplomatie', ' Diplomacy'); }
  // ce que l'effet rapporte, en quelques mots
  var GAIN = {
    corbeau: signe('+1'), emissaire: signe('+2'), emnef: signe('+2'), pelerin: signe('+2'), ambassadeur: L('Pacte tant qu’il reste ici', 'Pact as long as he stays here'),
    colonie: L('La terre est à vous, avec un campement', 'The land is yours, with a camp'), exploratrice: L('La terre est à vous, et +3 or', 'The land is yours, and +3 gold'),
    partisan: L('Les bâtiments passent à vous, sauf les temples', 'The buildings become yours, except temples'), predicateur: L('Le temple passe à vous', 'The temple becomes yours'),
    gouverneur: L('Les bâtiments adverses sur vos terres passent à vous', 'Rival buildings on your lands become yours'), maitre: L('+2 défense pour ce temple', '+2 defence for this temple'), calomniateur: L('Votre rival perd 2 de diplomatie', 'Your rival loses 2 Diplomacy')
  };
  // où la carte doit se trouver pour servir
  var OU = {
    corbeau: 'cap', emissaire: 'cap', emnef: 'cap', ambassadeur: 'cap', pelerin: L('À jouer sur un temple adverse.', 'Use it on a rival temple.'), colonie: L('À jouer sur une terre neutre.', 'Use it on a neutral land.'),
    exploratrice: L('À jouer sur une terre neutre d’un autre continent que votre capitale.', 'Use it on a neutral land, on another continent than your capital.'), partisan: L('À jouer sur une terre adverse qui a des bâtiments.', 'Use it on a rival land with buildings.'),
    predicateur: L('À jouer sur une terre adverse qui a un temple.', 'Use it on a rival land with a temple.'), gouverneur: L('Aucun bâtiment adverse sur vos terres.', 'No rival building on your lands.'), maitre: L('À jouer sur un de vos temples, pas encore fortifié.', 'Use it on one of your temples, not fortified yet.'),
    calomniateur: L('À jouer sur la terre d’un rival qui a de la diplomatie à perdre.', 'Use it on the land of a rival with Diplomacy to lose.')
  };
  function raison(st, u) { // pourquoi cet effet ne se joue pas maintenant ; vide si la carte n'a rien à activer, ou si elle est prête
    var p = st.players[u.owner], o = OU[u.key]; if (u.key === 'espion') return L('Se joue avec le bouton « Envoyer l’Espionne », à tout moment.', 'Use the “Send the Spy” button, at any time.'); if (!o) return '';
    if (F.effectAvailable(st, u)) return st.phase === 'military' ? '' : L('Prête : à jouer pendant la phase militaire.', 'Ready: use it during the military phase.');
    if (p.tyran && (o === 'cap' || u.key === 'pelerin')) return L('Un Tyran ne peut pas s’en servir.', 'A Tyrant cannot use it.');
    if (u.key === 'ambassadeur' && p.pact !== null) return L('Vous avez déjà un pacte.', 'You already have a pact.');
    return o === 'cap' ? L('À jouer sur la capitale d’un adversaire.', 'Use it on a rival capital.') : o;
  }
  function bouton(o) { return '<button type="button" class="pv' + (o.non ? ' non' : '') + '" ' + (o.non ? 'disabled' : o.a) + '><img src="' + o.img + '" alt=""><span><b>' + esc(o.t) + '</b><small>' + esc(o.non || o.s) + '</small></span></button>'; }
  // le pouvoir du dirigeant, s'il s'active : prêt, ou la raison et le moment où il servira
  function chef(c) {
    var st = c.st, p = c.moi, tour = c.aMoi && p.id === st.cur && !st.pending.length, r; if (!p || !p.alive || p.bot || st.winner) return null;
    if (p.leader === 'edouard') {
      r = { a: 'data-act="edouard"', img: F.heroArt('edouard'), t: L('Gagner 1 de diplomatie', 'Gain 1 Diplomacy'), s: L('Pouvoir d’Édouard : ', 'Edward’s power: ') + F.EDOUARD_COUT + L(' or, une fois par partie', ' gold, once per game') };
      if (p.edouardUsed) { r.fini = 1; r.non = L('Pouvoir déjà utilisé dans cette partie.', 'Power already used this game.'); }
      else if (!tour) r.non = L('Se joue pendant votre tour.', 'Use it during your turn.');
      else r.non = p.tyran ? L('Impossible pour un Tyran.', 'Not for a Tyrant.') : p.dip > F.EDOUARD_MAX ? L('Il faut ' + F.EDOUARD_MAX + ' de diplomatie ou moins.', 'You need ' + F.EDOUARD_MAX + ' Diplomacy or less.') : p.attackedNow ? L('Vous avez attaqué ce tour-ci : il faut être en paix.', 'You attacked this round: you must be at peace.') : p.attackedLast || p.raidedLast ? L('Il faut un tour de paix : ni attaquer, ni être attaqué.', 'You need a round of peace: no attack made or suffered.') : p.gold < F.EDOUARD_COUT ? L('Il vous faut ' + F.EDOUARD_COUT + ' or.', 'You need ' + F.EDOUARD_COUT + ' gold.') : '';
      return r;
    }
    if (p.leader === 'yusuf') {
      r = { a: 'data-yusuf="1"', img: F.heroArt('yusuf'), t: L('Acheter 3 cartes ce tour', 'Buy 3 cards this round'), s: L('Pouvoir de Yusuf : chacune à son prix, une fois par partie', 'Yusuf’s power: each at its price, once per game') };
      if (p.yusufUsed) { r.fini = 1; r.non = p.flags.yusuf && tour ? L('Actif ce tour-ci.', 'Active this round.') : L('Pouvoir déjà utilisé dans cette partie.', 'Power already used this game.'); }
      else if (!tour || st.phase !== 'recruit') { r.non = tour && st.phase === 'collect' ? L('À activer juste après, au marché.', 'Use it right after this, at the market.') : L('Se joue pendant votre recrutement, au marché.', 'Use it during your recruitment, at the market.'); }
      return r;
    }
    return null;
  }
  function debut(c) { return liste({ st: c.st, moi: F.cur(c.st), aMoi: true }).map(bouton).join(''); }   // dans « À vous de jouer »
  // sa propre fiche : le texte explique, un seul gros bouton agit
  function fiche(c) { var r = chef(c); return r ? '<div class="pv-un"><button type="button" class="btn primary pv-go" ' + (r.non ? 'disabled' : r.a) + '>' + esc(r.t) + '</button><p>' + esc(r.non || r.s) + '</p></div>' : '<p class="pv-rien">' + L('Ce pouvoir agit tout seul, rien à activer.', 'This power always works, nothing to activate.') + '</p>'; }
  function liste(c) {
    var st = c.st, p = c.moi, l = []; if (!p || !p.alive || p.bot || st.winner) return l;
    if (st.spies && st.spies[p.id]) l.push({ a: 'data-spyview="' + p.id + '"', img: F.unitArt('espion'), t: L('Voir la carte espionnée', 'See the spied card'), s: L('À vous de la garder ou de la jeter', 'Keep it or throw it away') });
    else if (F.army(st, p.id).some(function (u) { return u.key === 'espion'; })) l.push({ a: 'data-spy="' + p.id + '"', img: F.unitArt('espion'), t: L('Envoyer l’Espionne', 'Send the Spy'), s: L('1 or : voyez la prochaine carte du marché, gardez-la ou jetez-la. Une seule fois.', '1 gold: see the next market card, keep it or throw it away. Once only.'), non: p.gold < 1 ? L('Il vous manque 1 or.', 'You need 1 gold.') : st.deck.length + st.discard.length ? '' : L('Il n’y a plus de carte à espionner.', 'There is no card left to spy on.') });
    if (!c.aMoi || st.pending.length || p.id !== st.cur) return l;
    var ch = chef(c); if (ch && !ch.fini) l.push(ch);
    if (st.phase === 'military') F.army(st, p.id).forEach(function (u) { var e = GAIN[u.key] && F.effectAvailable(st, u); if (e) l.push({ a: 'data-effect="' + u.uid + '"', img: F.unitArt(u.key), t: e, s: F.unitDef(u.key).name + L(' : ', ': ') + GAIN[u.key] }); });
    return l;
  }
  var el = null;
  function maj(c) {
    if (!el) { el = document.createElement('div'); el.id = 'pouvoirs'; $('game').appendChild(el); }
    var l = liste(c).slice(0, 3), h = l.map(bouton).join(''); if (el._h !== h) { el.innerHTML = h; el._h = h; } el.hidden = !h; el._moi = c.aMoi; $('game').classList.toggle('a-pouvoirs', !!h); requestAnimationFrame(caler);
  }
  function caler() { var m = $('mat'); if (!el || el.hidden || !m) return; var r = m.getBoundingClientRect(); var g = $('game'), ph = g.dataset.phase, libre = innerWidth > 1180 && (g.classList.contains('grand') || el._moi && (ph === 'collect' || ph === 'military')); el.style.bottom = (libre ? g.classList.contains('grand') ? 12 : 66 : Math.round(innerHeight - r.top + 8)) + 'px'; $('game').style.setProperty('--pv', el.offsetHeight + 'px'); }
  window.addEventListener('resize', caler);
  F.Pouvoirs = { maj: maj, raison: raison, debut: debut, fiche: fiche };
})(window.FOF = window.FOF || {});
