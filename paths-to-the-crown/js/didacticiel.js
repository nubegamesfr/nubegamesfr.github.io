/* Le didacticiel de la 1.0 : une vraie petite partie en cinq tours, menée par le Corbeau messager.
   Une seule phrase à la fois. Ce qu'il faut toucher brille, le reste s'adoucit, le mauvais geste ne fait rien.
   Les règles restent dans engine.js : ce fichier ne fait que préparer la carte, montrer, et faire jouer deux rivaux par des coups permis.
   Il remplace js/tutorial.js ET js/en/tutorial.js (les deux langues vivent ici : L('français', 'anglais')). Branchement : voir LISEZ-MOI.md */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var $ = function (i) { return document.getElementById(i); }, tous = function (q, r) { return [].slice.call((r || document).querySelectorAll(q)); };
  var ATTENTE = 'fof-lecon-attente';

  /* =============== 1. la petite partie =============== */
  // carte tirée par le jeu lui-même (graine 15, 3 joueurs), gardée telle quelle pour que la leçon ne dépende pas du hasard
  var CARTE = {"W":10,"H":6,"terr":[{"id":0,"hex":48,"cont":0,"biome":"P","ctrl":null,"blds":[],"adj":[1,3,2],"seas":[8],"name":"Hautelys"},{"id":1,"hex":47,"cont":0,"biome":"F","ctrl":null,"blds":[],"adj":[0,3],"seas":[8],"name":"Bellegarde"},{"id":2,"hex":38,"cont":0,"biome":"M","ctrl":null,"blds":[],"adj":[3,0],"seas":[2],"name":"Aiguemorte"},{"id":3,"hex":37,"cont":0,"biome":"Ma","ctrl":null,"blds":[],"adj":[2,1,0],"seas":[6,2],"name":"Isarde"},{"id":4,"hex":34,"cont":1,"biome":"P","ctrl":null,"blds":[],"adj":[5,8,6,7],"seas":[5],"name":"Orgemont"},{"id":5,"hex":33,"cont":1,"biome":"F","ctrl":null,"blds":[],"adj":[4,9,8,6],"seas":[7],"name":"Sélune"},{"id":6,"hex":44,"cont":1,"biome":"Ma","ctrl":null,"blds":[],"adj":[7,5,4],"seas":[7],"name":"Vieilleroche"},{"id":7,"hex":45,"cont":1,"biome":"F","ctrl":null,"blds":[],"adj":[6,4],"seas":[5],"name":"Wyrmelande"},{"id":8,"hex":24,"cont":1,"biome":"M","ctrl":null,"blds":[],"adj":[9,10,5,4],"seas":[1,5],"name":"Éperonde"},{"id":9,"hex":23,"cont":1,"biome":"M","ctrl":null,"blds":[],"adj":[8,10,5],"seas":[0],"name":"Nordelys"},{"id":10,"hex":13,"cont":1,"biome":"P","ctrl":null,"blds":[],"adj":[9,8],"seas":[0],"name":"Taillefer"},{"id":11,"hex":41,"cont":2,"biome":"M","ctrl":null,"blds":[],"adj":[12,13],"seas":[3],"name":"Mortebrise"},{"id":12,"hex":42,"cont":2,"biome":"P","ctrl":null,"blds":[],"adj":[11,13],"seas":[7],"name":"Roncevaux"},{"id":13,"hex":31,"cont":2,"biome":"P","ctrl":null,"blds":[],"adj":[14,11,12],"seas":[4,3,7],"name":"Ulmecombe"},{"id":14,"hex":21,"cont":2,"biome":"Ma","ctrl":null,"blds":[],"adj":[15,13],"seas":[3,4],"name":"Brumeval"},{"id":15,"hex":11,"cont":2,"biome":"F","ctrl":null,"blds":[],"adj":[14],"seas":[0],"name":"Dorvanne"},{"id":16,"hex":17,"cont":3,"biome":"M","ctrl":null,"blds":[],"adj":[20,17],"seas":[2,6],"name":"Havrefleur"},{"id":17,"hex":16,"cont":3,"biome":"F","ctrl":null,"blds":[],"adj":[16,19,18],"seas":[1,6],"name":"Sombrelac"},{"id":18,"hex":26,"cont":3,"biome":"P","ctrl":null,"blds":[],"adj":[19,17],"seas":[5,6],"name":"Noirsable"},{"id":19,"hex":15,"cont":3,"biome":"P","ctrl":null,"blds":[],"adj":[17,18],"seas":[1],"name":"Vermilon"},{"id":20,"hex":18,"cont":3,"biome":"Ma","ctrl":null,"blds":[],"adj":[16],"seas":[2],"name":"Clairefont"}],"seas":[{"id":0,"hexes":[0,1,2,3,4,10,12,14,22,32],"adjT":[15,10,9],"adjS":[1,3,4,7],"anchor":{"x":139.24737156973993,"y":56.02127659574468}},{"id":1,"hexes":[5,6,7,14,25],"adjT":[19,17,8],"adjS":[0,2,5],"anchor":{"x":314.1195731647133,"y":50.42857142857143}},{"id":2,"hexes":[7,8,9,19,28,29,39,49],"adjT":[16,20,2,3],"adjS":[1,6,8],"anchor":{"x":484.0255095262316,"y":97.57142857142857}},{"id":3,"hexes":[10,20,30,40,50,51],"adjT":[14,13,11],"adjS":[0,7],"anchor":{"x":49.033320996790806,"y":188}},{"id":4,"hexes":[22],"adjT":[13,14],"adjS":[0],"anchor":{"x":120.91342951089919,"y":131.5}},{"id":5,"hexes":[25,35,36,46,54,55],"adjT":[18,4,8,7],"adjS":[1,6,8,7],"anchor":{"x":311.43901834347554,"y":201.5}},{"id":6,"hexes":[27,36],"adjT":[16,3,18,17],"adjS":[2,5,8],"anchor":{"x":390.4638364388057,"y":133.375}},{"id":7,"hexes":[32,43,51,52,53,54],"adjT":[5,12,13,6],"adjS":[0,3,5],"anchor":{"x":182.15379734994167,"y":237.57142857142858}},{"id":8,"hexes":[36,46,49,56,57,58,59],"adjT":[1,0],"adjS":[6,5,2],"anchor":{"x":436.47143601485413,"y":246.8125}}],"water":[0,1,2,3,4,5,6,7,8,9,10,12,14,19,20,22,25,27,28,29,30,32,35,36,39,40,43,46,49,50,51,52,53,54,55,56,57,58,59],"seaRays":[],"seaTri":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,0,0,3,3,3,0,0,0,0,0,0,0,1,1,1,1,0,0,2,2,2,2,2,2,3,3,3,3,3,3,0,0,0,4,4,0,1,5,5,5,5,1,6,6,6,6,6,6,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,0,7,7,7,7,0,5,5,5,5,5,5,6,6,8,8,5,5,2,2,2,2,2,2,3,3,3,3,3,3,7,7,7,7,7,7,8,8,8,5,5,5,2,2,8,8,8,2,3,3,3,3,3,3,7,7,7,3,3,3,7,7,7,7,7,7,7,7,7,7,7,7,5,5,5,7,7,7,5,5,5,5,5,5,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8],"nCont":4,"pireDeb":4};
  var H = 7, N = 4, R = 5, C = 9, C2 = 20;      // ma capitale, la terre libre, la terre que Mathilde prendra, sa capitale, celle de Gustave
  var MOI = 2, MAT = 0, GUS = 1;                // les deux rivaux jouent avant moi
  function nomT(i) { return F.currentState().map.terr[i].name; }

  function partie(nom, couleur) {
    var libres = F.PLAYER_COLORS.map(function (c) { return c.id; }).filter(function (c) { return c !== couleur; }), j = [
      { name: L('Mathilde', 'Mathilda'), color: libres[libres.indexOf('azure') >= 0 ? libres.indexOf('azure') : 0], leader: 'mathilde', bot: true },
      { name: 'Gustave', color: '', leader: 'gustave', bot: true }, { name: nom, color: couleur, leader: 'odon', bot: false }];
    j[1].color = libres.filter(function (c) { return c !== j[0].color; })[libres.indexOf('emerald') >= 0 ? 1 : 0];
    var st = F.newGame({ players: j, pregen: { n: 3, seed: 15, graine: 15, map: CARTE } });
    st.map.terr.forEach(function (t) { t.ctrl = null; });
    [C, C2, H].forEach(function (c, i) { st.map.terr[c].ctrl = i; st.players[i].capital = c; st.players[i].lpos = 't' + c; });
    // le paquet est celui du jeu, seulement rangé : la Milice est au marché, un Corbeau vient après la première défausse
    var ordre = ['fantassins', 'pelerin', 'milice', 'caravanier', 'chevaliers', 'archers', 'corbeau'], sac = st.zone.concat(st.deck);
    ordre.forEach(function (k) { var i = sac.indexOf(k); if (i >= 0) sac.splice(i, 1); });
    st.zone = ordre.slice(0, 5); st.deck = sac.concat(ordre.slice(5).reverse());
    st.lecon = { v: 1 };
    // une leçon n'entre jamais dans les statistiques : l'heure de départ est dans le futur, la partie n'est donc jamais « assez longue »
    st.meta = { gid: 'lecon', mode: 'local', room: null, startedAt: '2999-01-01T00:00:00.000Z', lastTurn: 0, gold: j.map(function () { return [0, 0]; }), maxTerr: j.map(function () { return 0; }) };
    for (var i = 0; i < 40 && st.cur !== MOI; i++) F.act(st, rival(st));
    return st;
  }
  // un coup de rival : toujours permis par le moteur, et toujours le même
  function rival(st) {
    var p = F.cur(st), t = st.map.terr, ici = +p.lpos.slice(1), pend = st.pending[0];
    if (pend) return F.botActVrai ? F.botActVrai(st) : { type: 'nextPhase' };
    var suite = { type: 'nextPhase' };
    if (st.phase === 'build' && p.id === MAT && t[R].ctrl === MAT && !t[R].blds.length) { var b = { type: 'build', tid: R, b: 'Ci', bld: 'Ci', btype: 'Ci' }; return F.refus(st, b) ? suite : b; }
    if (st.phase !== 'military') return suite;
    if (!F.refus(st, { type: 'conquer' })) return { type: 'conquer' };
    if (p.lMoved || p.lConq || t[ici].ctrl === null) return suite;
    var but = null;
    if (p.id === MAT && ici === C && t[R].ctrl === null) but = R;
    else if (p.id === MAT && ici === R) but = C;
    else t[ici].adj.concat().sort(function (a, b) { return a - b; }).forEach(function (a) { if (but === null && t[a].ctrl === null && a !== N && a !== R) but = a; });
    if (but === null) return suite;
    var m = { type: 'move', piece: 'L', to: 't' + but }; return F.refus(st, m) ? suite : m;
  }

  /* =============== 2. ce qu'il y a à faire maintenant =============== */
  // Tout se lit dans l'état de la partie et à l'écran : recharger la page, ou fermer une fenêtre, ne perd jamais le fil.
  function visible(e) { if (!e || e.disabled) return false; var r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; var s = getComputedStyle(e); return s.visibility !== 'hidden' && +s.opacity > .05 && !e.closest('[hidden]'); }
  function vu(q) { return tous(q).filter(visible)[0] || null; }
  function tel() { return document.documentElement.classList.contains('tel'); }
  function onglet(o) { return tel() && F.Table.onglet && F.Table.onglet() !== o ? vu('[data-onglet="' + o + '"]') : null; }
  // un panneau ouvert cache le bouton : on le referme d'abord
  function couvert(e) { var r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), f = h && !e.contains(h) && h.closest('#popover') && vu('#popover [data-closepop]'); return f ? { el: f, trou: $('popover'), texte: L('Refermez d’abord cette fiche.', 'Close this panel first.') } : null; }
  function suite(texte) { var b = vu('[data-next]'), q = b && couvert(b); if (q) return q; return b ? { el: b, texte: texte } : { rien: 1 }; }
  function surCarte(d) { var o = onglet('carte'); return o ? { el: o, texte: d.texteOnglet || L('Revenez à la carte.', 'Go back to the map.') } : d; }
  // une carte du marché : l'ouvrir, puis le bouton voulu
  function auMarche(cle, geste, t1, t2) {
    var i = F.currentState().zone.indexOf(cle); if (i < 0) return null;
    var b = vu('[data-' + geste + '="' + i + '"]'); if (b) return { el: b, trou: b.closest('.fc,.grande,.tl-grande,.tl-fiche,#telPage') || b, texte: t2 };
    var o = onglet('marche'); if (o) return { el: o, texte: L('Allons voir le marché.', 'Let’s see the market.') };
    b = vu('[data-tcarte="' + i + '"],[data-carte="' + i + '"]'); if (b) return { el: b, trou: b.closest('.fc') || b, texte: t1 };
    b = vu('[data-tretour]'); if (b) return { el: b, texte: L('Pas celle-ci. Revenez aux autres cartes.', 'Not that one. Back to the other cards.') };
    b = vu('[data-showmarket]'); return b ? { el: b, texte: t1 } : null;
  }
  // la condition écrite sur une carte du marché : on la montre seulement, rien à toucher
  function conditionDe(cle) {
    var i = F.currentState().zone.indexOf(cle), o = onglet('marche'); if (i < 0) return null; if (o) return { el: o, texte: L('Allons voir le marché.', 'Let’s see the market.') };
    var b = vu('[data-tcarte="' + i + '"],[data-carte="' + i + '"]'), k = b && (b.closest('.fc') || b), e = k && k.querySelector('.cond,small'); if (!visible(e)) return null;
    return { el: e, trou: k, texte: L('Pour recruter une carte, il faut avoir les bâtiments qu’elle demande. C’est écrit ici : 1 Campement pour la Milice, 3 Forts pour les Chevaliers.', 'To recruit a card, you need the buildings it asks for. It’s written here: 1 Camp for the Militia, 3 Forts for the Knights.'), suivant: L('Suivant', 'Next'), marque: 'condition', clair: 1 };
  }
  // un pion : le toucher, choisir le geste, puis la case d'arrivée
  function pion(piece, ou, geste, but, t) {
    var r = vu('#radial [data-rpick="' + piece + '"]'); if (r) return { el: r, trou: $('radial'), texte: t.pile || t.pion };
    r = vu('#radial [data-' + geste + ']'); if (r) return { el: r, trou: $('radial'), rond: 1, texte: t.geste };
    r = vu('#popover [data-pion="' + piece + '"]'); if (r) return { el: r, trou: $('popover'), texte: L('Ici, c’est la fiche de la case. Touchez le nom pour lui donner un ordre.', 'This is the tile’s panel. Tap the name to give an order.') };   // la fiche de la case s'est ouverte au lieu du pion
    r = vu('#popover [data-closepop]'); if (r) return { el: r, trou: $('popover'), texte: L('Refermez cette fiche, on continue.', 'Close this panel and we’ll go on.') };
    if (but && vu('#banner [data-cancel]')) return surCarte({ loc: but, aussi: [ou], piece: piece, texte: t.but });
    return surCarte({ loc: ou, pion: 1, piece: piece, texte: t.pion });
  }
  function fenetre(st) {
    var m = $('modal'); if (!m || m.hidden || !m.firstElementChild) return null;
    var boite = m.querySelector('.modal') || m, r = st.round;
    function d(q, texte, plus) { var b = tous(q, m).filter(visible)[0]; return b ? { el: b, trou: boite, texte: texte, modal: 1 } : null; }
    return d('[data-collectgo]', [0,
        L('Chaque territoire vous rapporte 1 or par tour. Vous n’en avez qu’un, on va changer ça.', 'Each territory brings you 1 gold per turn. You only have one, and we’ll change that.'),
        L('Vous gagnez 1 or, et la Milice réservée vous en coûte 1. On va la recruter.', 'You earn 1 gold, and your reserved Militia costs you 1. Let’s recruit it.'),
        L('Vos deux territoires rapportent 2 or, et la Milice en coûte 2. Il vous faut plus de terres.', 'Your two territories bring in 2 gold, and the Militia costs 2. You need more land.'),
        L('Vos trois territoires rapportent 3 or. La Milice en coûte 2, il vous en reste 1.', 'Your three territories bring in 3 gold. The Militia costs 2, so you keep 1.'),
        L('La Cité est à vous. Elle rapporte 1 or de plus à chaque tour.', 'The City is yours. It brings in 1 extra gold every turn.')][r] || L('Voici ce que vous gagnez ce tour-ci.', 'Here’s what you earn this turn.')) ||
      d('[data-resrecrut]', L('Recrutez-la pour 2 or. Sa solde vous coûtera encore 2 or à chaque tour.', 'Recruit it for 2 gold. Its upkeep is another 2 gold every turn.')) ||
      d('[data-defausseok]', L('Confirmez.', 'Confirm.')) ||
      d('[data-go]', L('Attaquer coûte 1 de diplomatie. Si vous n’en avez plus, vous devenez Tyran.', 'Attacking costs 1 diplomacy. If you run out, you become a Tyrant.')) ||
      d('.des-lancer', L('Chacun ajoute un dé à sa force, le plus haut gagne. Lancez !', 'Each side adds a die to its strength, highest wins. Roll!')) || d('[data-reroll]', L('Chacun ajoute un dé à sa force, le plus haut gagne. Lancez !', 'Each side adds a die to its strength, highest wins. Roll!')) ||
      d('[data-resolve="conquer"]', L('Conquérez pour garder la Cité. Dévaster la détruit et vous coûte encore 1 de diplomatie.', 'Conquer to keep the City. Pillaging destroys it and costs you 1 more diplomacy.')) ||
      d('[data-close],[data-closepop]', boite.querySelector('.duel,.cb') || /combat/.test(boite.className) ? ((window.FOF.REGLES >= 4) ? L('Chacun ajoute un dé à sa force, et le plus haut gagne. En cas d’égalité, l’attaquant relance.', 'Each side adds a die to its strength, and the highest wins. On a tie, the attacker rolls again.') : L('Chacun ajoute un dé à sa force, et le plus haut gagne. En cas d’égalité, on relance.', 'Each side adds a die to its strength, and the highest wins. Ties are rerolled.')) : L('Refermez quand vous avez lu.', 'Close this once you’ve read it.')) || { rien: 1 };
  }
  var RIV = { 1: L('Vos rivaux jouent. Regardez bien où ils vont.', 'Your rivals are playing. Watch where they go.'), 2: L('Mathilde s’installe à ' + 'Sélune' + '. On va la lui prendre.', 'Mathilda is settling in ' + 'Sélune' + '. We’re going to take it from her.'), 3: L('Vos rivaux jouent. Ensuite, on s’occupe de Mathilde.', 'Your rivals are playing. Then we deal with Mathilda.') };
  function quoi() {
    var st = F.currentState(); if (prologue) { document.body.classList.add('lecon-visite'); return enCharge() ? { attente: 1, muet: 1, texte: '' } : { panneau: 'debut' }; } if (!st || !st.lecon || st.winner) return null;
    if (st.lecon.fin) return { panneau: 'fin' };
    if (ouvertDessus()) return { attente: 1, muet: 1, texte: '' };
    // la visite passe avant la fenêtre des revenus, cachée pendant ce temps
    var vis = F.myTurn() && st.round === 1 && st.phase === 'collect' && (st.lecon.visite || 0) < ORDRE.length; document.body.classList.toggle('lecon-visite', vis); if (vis) { var vi = visite(st); if (vi) return vi; document.body.classList.remove('lecon-visite'); }
    var w = fenetre(st); if (w) return w;
    if (!F.myTurn()) return { attente: 1, texte: RIV[st.round] || L('Les rivaux jouent.', 'Your rivals are playing.') };
    var p = F.cur(st), r = st.round, t = st.map.terr, f = st.phase, n = function (i) { return t[i].name; };
    var mil = st.units.filter(function (u) { return u.owner === MOI && u.key === 'milice'; })[0], cor = st.units.filter(function (u) { return u.owner === MOI && u.key === 'corbeau'; })[0], res = F.reservesDe(st, MOI)[0], d = null;
    if (r > 5) { st.lecon.fin = 1; return { panneau: 'fin' }; }
    if (f === 'collect') return suite(L('Passez au marché.', 'On to the market.'));
    if (f === 'recruit') {
      if (r === 1) { if (!p.flags.reserved) d = !st.lecon.condition && conditionDe('milice') || auMarche('milice', 'reserve', L('Vous n’avez pas encore de Campement. Touchez la Milice, on la réserve.', 'You don’t have a Camp yet. Tap the Militia and we’ll reserve it.'), L('Réservez-la pour 1 or, et personne ne vous la prendra. Elle coûte 1 or par tour d’attente.', 'Reserve it for 1 gold, and no one can take it. It costs 1 gold per turn while it waits.')); return d || suite(L('On achète ou on réserve une seule fois par tour. Passons aux armées.', 'You can buy or reserve once per turn. On to the armies.')); }
      if (r === 2) { if (res) { var b = vu('[data-vreserve="' + res.uid + '"]'), o = b ? null : onglet('marche') || vu('[data-showmarket]'); d = b || o ? { el: b || o, texte: b ? L('Vous avez le Campement. Touchez votre Milice.', 'You have the Camp. Tap your Militia.') : L('Retournons au marché.', 'Back to the market.') } : null; } return d || arrivee(mil, L('Votre Milice arrive dans votre capitale, là où vous avez un Campement.', 'Your Militia arrives in your capital, where your Camp is.')); }
      if (r === 3) return suite(L('Vous n’avez plus d’or. On va prendre une terre à Mathilde.', 'You’re out of gold. Let’s take some land from Mathilda.'));
      if (r === 4) { if (!p.flags.discarded) d = auMarche('pelerin', 'discard', L('Le Pèlerin ne vous sert à rien pour l’instant. Touchez sa carte.', 'The Pilgrim is no use to you right now. Tap the card.'), L('Défaussez-le. On peut le faire une fois par tour, et une autre carte arrive.', 'Discard it. You can do that once per turn, and a new card shows up.')); return d || suite(L('Me voilà, le plus beau du marché. Pour me recruter, il vous faut une Cité.', 'Here I am, the best-looking card on the market. To recruit me, you need a City.')); }
      if (!cor) d = auMarche('corbeau', 'buy', L('Vous avez votre Cité, vous pouvez me recruter. Touchez ma carte.', 'You have your City, so you can recruit me. Tap my card.'), L('Recrutez-moi pour 1 or. Je vaux bien plus.', 'Recruit me for 1 gold. I’m worth far more.')); return d || arrivee(cor, L('J’arrive là où vous avez une Cité. Si vous en avez plusieurs, vous choisissez. Passons aux armées.', 'I arrive where you have a City. If you have several, you choose. On to the armies.'));
    }
    if (f === 'military') {
      if (r === 1 && p.lpos === 't' + H) return pion('L', 't' + H, 'move', 't' + N, { pion: L('Odon le Brave, votre dirigeant. Touchez-le.', 'Odon the Brave, your lord. Tap him.'), geste: L('Déplacez-le. Un dirigeant avance d’une case par tour.', 'Move him. A lord goes one tile per turn.'), but: L(n(N) + ' n’appartient à personne. Envoyez-y Odon pour la prendre.', n(N) + ' belongs to no one. Send Odon there to take it.') });
      if (r === 1 && !annule && !st.lecon.annule) { if (tel() && F.Table.onglet && F.Table.onglet() !== 'carte') { F.Table.onglet('carte'); return { rien: 1 }; } var an = vu('[data-undo]'); if (an) return { el: an, texte: L('Vous vous êtes trompé ? Ce bouton annule votre dernière action, tant que votre tour n’est pas fini. Un combat ou un achat ne s’annule pas.', 'Made a mistake? This button undoes your last action, as long as your turn isn’t over. Fights and purchases can’t be undone.'), suivant: L('Suivant', 'Next'), marque: 'annule', libre: '[data-undo]' }; }
      if (r === 1) return suite(L('Il pourra la conquérir au prochain tour. En attendant, on bâtit.', 'He can conquer it next turn. In the meantime, we build.'));
      if (r === 2 && mil && mil.pos === 't' + H) return pion(mil.uid, 't' + H, 'move', 't' + N, { pion: L('Une unité marche dès son arrivée. Touchez la Milice.', 'Units can march the turn they arrive. Tap the Militia.'), geste: L('Déplacez-la. Elle aussi avance d’une case par tour.', 'Move it. It also goes one tile per turn.'), but: L('Envoyez-la rejoindre Odon à ' + n(N) + '.', 'Send it to join Odon at ' + n(N) + '.') });
      if (r === 2 && t[N].ctrl === null) return pion('L', 't' + N, 'conquer', null, { pion: L('Odon est là depuis un tour, il peut conquérir. Touchez votre armée.', 'Odon has been here a full turn, so he can conquer. Tap your army.'), pile: L('Choisissez Odon. Seul un dirigeant peut conquérir une terre libre.', 'Pick Odon. Only a lord can conquer free land.'), geste: L('Conquérez, il n’y a pas de combat. Odon ne fera rien d’autre ce tour-ci.', 'Conquer it, there’s no fight. Odon won’t do anything else this turn.') });
      if (r === 2) return suite(L('Cette terre est à vous et rapporte 1 or par tour. On continue.', 'This land is yours and brings in 1 gold per turn. Let’s go on.'));
      if (r === 3 && t[R].ctrl !== MOI) {
        if (p.lpos === 't' + N) return pion('L', 't' + N, 'move', 't' + R, { pion: L('Mathilde a bâti une Cité à ' + n(R) + ', puis elle est partie. On y va, touchez votre armée.', 'Mathilda built a City at ' + n(R) + ', then left. Let’s go, tap your army.'), pile: L('Choisissez Odon d’abord.', 'Pick Odon first.'), geste: L('Déplacez-le.', 'Move him.'), but: L('Envoyez-le à ' + n(R) + ', la case à attaquer.', 'Send him to ' + n(R) + ', the tile we’re attacking.') });
        if (mil && mil.pos === 't' + N) return pion(mil.uid, 't' + N, 'move', 't' + R, { pion: L('Faites venir la Milice. Pour attaquer, il faut être sur la case visée.', 'Bring the Militia over. To attack, you have to be on the target tile.'), geste: L('Déplacez-la.', 'Move it.'), but: L('Envoyez-la au même endroit qu’Odon.', 'Send it to the same tile as Odon.') });
        return pion('L', 't' + R, 'attack', null, { pion: L('Tout le monde est là. Touchez votre armée.', 'Everyone’s here. Tap your army.'), pile: L('Choisissez Odon, il mène l’assaut.', 'Pick Odon, he leads the assault.'), geste: L('Attaquez avec 5 de force : 1 pour la Milice, 3 pour Odon et 1 pour son pouvoir.', 'Attack with 5 strength: 1 from the Militia, 3 from Odon and 1 from his power.') });
      }
      if (r === 3) return suite(L(n(R) + ' est à vous. Ça vous fait trois territoires.', n(R) + ' is yours. That makes three territories.'));
      if (r === 4 && mil && mil.pos === 't' + R && t[R].blds.some(function (x) { return x.o !== MOI; }) && !mil.pacif) return pion(mil.uid, 't' + R, 'pacify', null, { pion: L('La Cité est encore à Mathilde. Touchez votre armée, on la récupère.', 'The City is still Mathilda’s. Tap your army and we’ll take it.'), pile: L('Choisissez la Milice. Elle est là depuis un tour, elle peut pacifier.', 'Pick the Militia. It has been here a full turn, so it can pacify.'), geste: L('Pacifiez la Cité, et elle est à vous.', 'Pacify the City, and it’s yours.') });
      if (r === 4) return suite(L('La Cité est à vous. Au prochain tour, vous pourrez me recruter.', 'The City is yours. Next turn, you can recruit me.'));
      if (cor && cor.pos === 't' + C) return pion(cor.uid, 't' + C, 'effect', null, { pion: L('Me voilà chez Mathilde. Touchez-moi.', 'Here I am, at Mathilda’s. Tap me.'), geste: L('Remettez la lettre. Vous gagnez 1 de diplomatie, et elle aussi.', 'Deliver the letter. You gain 1 diplomacy, and so does she.') });
      if (cor) return pion(cor.uid, cor.pos, 'move', 't' + C, { pion: L('Attaquer vous a coûté de la diplomatie, je vais en regagner. Touchez votre armée.', 'Attacking cost you diplomacy, and I’ll win some back. Tap your army.'), pile: L('Choisissez-moi. Le plus beau, c’est moi.', 'Pick me. I’m the good-looking one.'), geste: L('J’avance de trois cases par tour, et la mer ne m’arrête pas.', 'I move three tiles per turn, and the sea won’t stop me.'), but: L('Envoyez-moi à ' + n(C) + ', la capitale de Mathilde.', 'Send me to ' + n(C) + ', Mathilda’s capital.') });
      st.lecon.fin = 1; return { panneau: 'fin' };
    }
    if (f === 'build') {
      var ici = r === 1 ? H : N, fait = r === 1 ? t[H].blds.length : r !== 4 || t[N].blds.length || p.gold < 1;
      if (!fait) {
        var bb = vu('[data-build="C"][data-tid="' + ici + '"]'), x = bb ? { el: bb, trou: bb.closest('.popover') || bb, texte: r === 1 ? L('Voilà pourquoi on bâtit : chaque bâtiment débloque des cartes. Un Campement coûte 1 or et vous permet de recruter la Milice.', 'This is why we build: every building unlocks cards. A Camp costs 1 gold and lets you recruit the Militia.') : L('Avec un deuxième Campement, vous pourrez recruter d’autres unités.', 'With a second Camp, you can recruit other units.') }
          : surCarte({ loc: 't' + ici, texte: r === 1 ? L('Touchez votre capitale : elle a trois emplacements à bâtir.', 'Tap your capital: it has three building slots.') : L('Il vous reste 1 or. Bâtissez à ' + n(N) + ', ou terminez votre tour.', 'You have 1 gold left. Build at ' + n(N) + ', or end your turn.') });
        if (r === 4) x.libre = '[data-next]'; return x;
      }
      return suite([0, L('C’est tout pour ce tour. Terminez-le, et vos rivaux joueront.', 'That’s all for this turn. End it, and your rivals will play.'), L('Vous n’avez plus de quoi bâtir. Terminez votre tour.', 'You can’t afford to build anything. End your turn.'), L('Vous n’avez pas d’or pour bâtir. Terminez votre tour.', 'You have no gold to build with. End your turn.'), L('Terminez votre tour.', 'End your turn.')][r] || L('Terminez votre tour.', 'End your turn.'));
    }
    return { rien: 1 };
  }

  /* =============== 2 bis. la visite de l'écran, avant le premier geste =============== */
  var ORDRE = ['phases', 'rivaux', 'moi', 'terr', 'temples', 'dip', 'or', 'troupes', 'marche', 'bouton'], VISITE = {
    phases: [L('Voici les phases de votre tour : Collecte, on encaisse. Recrutement, on recrute. Militaire, on déplace et on attaque. Construction, on bâtit.', 'These are the phases of your turn. Income: you collect gold. Recruit: you hire. Military: you move and attack. Build: you build.'), L('Voici la phase en cours et le numéro du tour. On encaisse, on recrute, on déplace et on attaque, puis on bâtit.', 'This is the current phase and the turn number. You collect gold, hire, move and attack, then build.')],
    rivaux: [L('Voici vos rivaux, {rival1} et {rival2}. Leurs chiffres vous disent qui est en train de gagner.', 'These are your rivals, {rival1} and {rival2}. Their numbers tell you who is winning.'), L('Voici vos rivaux, {rival1} et {rival2}. Le petit chiffre, c’est leur nombre de territoires.', 'These are your rivals, {rival1} and {rival2}. The small number is how many territories they have.')],
    moi: [L('Et vous voilà, avec votre or et vos trois chiffres pour gagner. Regardons-les un par un.', 'And this is you, with your gold and your three numbers for winning. Let’s go through them.'), L('Voici votre royaume, avec vos trois chiffres pour gagner. Regardons-les un par un.', 'This is your realm, with your three numbers for winning. Let’s go through them.')],
    terr: [L('Cette icône, c’est votre nombre de territoires : {n}. Il vous en faut {but} pour gagner. Si vous perdez votre capitale, vous perdez la partie.', 'This icon is your number of territories: {n}. You need {but} to win. If you lose your capital, you lose the game.')],
    temples: [L('Celle-ci, c’est le nombre de temples : {n}. À {but}, vous gagnez aussi. Un seul de ces buts suffit.', 'This one is the number of temples: {n}. Reach {but} and you win too. You only need one of these goals.')],
    dip: [L('Celle-ci, c’est la diplomatie : {n}. Il en faut {but} pour gagner. Attaquer en coûte 1, et si vous attaquez à zéro, vous devenez Tyran.', 'This one is diplomacy: {n}. You need {but} to win. Attacking costs 1, and if you attack at zero, you become a Tyrant.')],
    or: [L('Votre or : {or} en caisse, {revenu} par tour. Un territoire rapporte 1 or, et chaque unité vous coûte sa solde à chaque tour.', 'Your gold: {or} now, {revenu} per turn. A territory brings in 1 gold, and each unit costs you its upkeep every turn.')],
    troupes: [L('Voici votre dirigeant. À côté, vous avez {places} places pour vos milices et vos autres unités.', 'This is your lord. Next to him, you have {places} slots for your militias and other units.'), L('Voici votre armée. Vous avez {places} places pour vos milices et vos autres unités.', 'This is your army. You have {places} slots for your militias and other units.')],
    marche: [L('Au Recrutement, le marché s’ouvre : cinq cartes, les mêmes pour tous les joueurs. Vous en achetez ou réservez une par tour.', 'In the Recruit phase, the market opens: five cards, shared by all players. You buy or reserve one per turn.'), L('Voici le marché : cinq cartes, les mêmes pour tous les joueurs. Au Recrutement, vous en achetez ou réservez une par tour.', 'This is the market: five cards, shared by all players. In the recruitment phase, you buy or reserve one per turn.')],
    bouton: [L('Le grand bouton rouge passe à la phase suivante. À la dernière, il termine votre tour.', 'The big red button takes you to the next phase. In the last one, it ends your turn.')]
  };
  // ce que montre chaque étape : [ordinateur, téléphone, écran du téléphone]. Plusieurs éléments : le halo les entoure tous
  function montres(k) {
    var t = tel(), moi = '#players .fanion.moi ', R = '#telPage .tl-buts>span:nth-child(', B = moi + '.but:nth-child(', l = {
      phases: [['#phases'], ['#game .tour'], 'carte'], rivaux: [['#players .fanion:not(.moi)'], ['#players .tl-ecu'], 'carte'], moi: [[moi.trim()], ['#telPage .tl-moi', '#telPage .tl-buts'], 'royaume'],
      terr: [[B + '1)'], [R + '1)'], 'royaume'], temples: [[B + '2)'], [R + '2)'], 'royaume'], dip: [[B + '3)'], [R + '3)'], 'royaume'], or: [[moi + '.t-or'], ['#telPage .tl-argent'], 'royaume'],
      troupes: [['#mat .troupes'], ['#telPage h3:nth-of-type(2)', '#telPage h3:nth-of-type(2)+p'], 'royaume'], marche: [['#phases .ph:nth-child(2)'], ['#telOnglets [data-onglet=marche]'], 'carte'], bouton: [['#mat [data-next]'], ['#mat [data-next]'], 'carte']
    }[k]; return { q: l[t ? 1 : 0], ecran: l[2] };
  }
  var vide = '', videA = 0, annule = false;
  function visite(st) {
    var i = st.lecon.visite || 0; if (i >= ORDRE.length) return null; var k = ORDRE[i], m = montres(k), p = F.cur(st), v = st.victory, n = F.netDe(F.income(st, p));
    if (tel() && F.Table.onglet && F.Table.onglet() !== m.ecran) { F.Table.onglet(m.ecran); return { rien: 1 }; }
    var e = []; m.q.forEach(function (q) { e = e.concat(tous(q).filter(visible)); }); if (!e.length && k === 'marche') e = [vu('#phases')].filter(Boolean);
    if (!e.length) { if (vide !== k) { vide = k; videA = performance.now(); } else if (performance.now() - videA > 1500 && vu('[data-next]')) st.lecon.visite = i + 1; return { rien: 1 }; }   // toujours pas à l'écran sur cet appareil : on passe
    vide = '';
    var val = { rival1: st.players[MAT].name, rival2: st.players[GUS].name, or: p.gold, revenu: (n < 0 ? '−' : '+') + Math.abs(n), places: 4, n: k === 'terr' ? F.terrOf(st, p.id).length : k === 'temples' ? F.countBld(st, p.id, 'T') : p.dip, but: k === 'terr' ? v.mil : k === 'temples' ? v.rel : v.dip };
    return { el: e[0], els: e, visite: i, texte: (tel() && VISITE[k][1] || VISITE[k][0]).replace(/\{(\w+)\}/g, function (_, c) { return val[c]; }), suivant: i === ORDRE.length - 1 ? L('À vous', 'Your turn') : L('Suivant', 'Next') };
  }
  // ce que la personne a ouvert par-dessus la partie (TicTocum, mini-jeux, réglages, chronique, tchat, fiche) : la leçon s'efface, puis reprend au même endroit
  // la carte se charge encore : le corbeau attend, sinon son bouton s'affiche avant de pouvoir répondre
  F.enCharge = function () { return enCharge(); };
  function enCharge() { var v = document.querySelector('.lb-brume'); return !!v && (!v.classList.contains('leve') || +getComputedStyle(v).opacity > .25) || !!F.p3d && !(F.Plateau && F.Plateau.images > 1); }
  function ouvertDessus() {
    if (vu('.ttm,.ac,.appel-tour,#mjFen,#chatPanel,#bugModal,#soundPanel,dialog[open],#lecteur,.grand-hero')) return true;
    var b = $('menuBtn'); if (b && b.getAttribute('aria-expanded') === 'true') return true;
    var m = $('modal'); if (m && !m.hidden && m.firstElementChild && !m.querySelector('[data-collectgo],[data-resrecrut],[data-defausseok],[data-go],[data-reroll],[data-resolve],.duel,.cb,[class*=combat]')) return true;
    var c = cours && !cours.rien && !cours.attente && !cours.panneau && !cours.modal && boite, h = c && document.elementFromPoint(boite.x, boite.y); while (h && h.parentElement && h.parentElement !== document.body) h = h.parentElement;
    return !!h && ['game', 'lecon', 'modal'].indexOf(h.id) < 0 && h !== document.body && h !== document.documentElement;
  }
  // une unité vient d'arriver : on montre sa case avant de continuer
  function arrivee(u, texte) { if (!u) return suite(texte); if (tel() && F.Table.onglet && F.Table.onglet() !== 'carte') { F.Table.onglet('carte'); return { rien: 1 }; } return vu('[data-next]') ? { loc: u.pos, pion: 1, piece: u.uid, texte: texte, suivant: L('Suivant', 'Next'), faire: '[data-next]', libre: '[data-next]' } : { rien: 1 }; }

  /* =============== 3. la mise en évidence =============== */
  var prologue = false, taille = '', racine, voile, or, halo, fleche, guide, mot, oiseau, actif = false, cours = null, cleVue = '', depuis = 0, trous = [], voulu = [], force = 0, forceVoulue = 0, grains = [], texture = null, dernier = 0, decide = 0, image = 0, boite = null, coin = '', gene = 0, sansBut = 0, dpr = 1;
  function fige() { return F.animOn === false || matchMedia('(prefers-reduced-motion:reduce)').matches; }
  function el(n, c, p) { var e = document.createElement(n); if (c) e.className = c; (p || racine).appendChild(e); return e; }
  function bati() {
    if (racine) return;
    if (!$('lcCss')) { var l = document.createElement('link'); l.id = 'lcCss'; l.rel = 'stylesheet'; l.href = 'css/didacticiel.css?v=1.0.0'; document.head.appendChild(l); }
    racine = document.createElement('div'); racine.id = 'lecon'; document.body.appendChild(racine);
    voile = el('canvas', 'lc-voile'); halo = el('canvas', 'lc-halo'); or = el('canvas', 'lc-or'); fleche = el('canvas', 'lc-fleche'); guide = el('div', 'lc-guide'); guide.setAttribute('role', 'status'); guide.setAttribute('aria-live', 'polite');
    oiseau = el('div', 'lc-oiseau', guide); mot = el('div', 'lc-mot', guide);
    peindreFleche(); addEventListener('resize', function () { texture = null; cleVue = ''; });
  }
  function hasard(s) { return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
  // le voile : de larges touches violettes, toutes proches, jamais du noir
  function toile() {
    var W = Math.ceil(innerWidth / 3), K = Math.ceil(innerHeight / 3), c = document.createElement('canvas'), g = c.getContext('2d'), a = hasard(77), T = ['#3a2a68', '#2f2157', '#463479', '#35245c', '#523a7c'];
    c.width = voile.width = W; c.height = voile.height = K; g.fillStyle = '#382863'; g.fillRect(0, 0, W, K); g.lineCap = 'round';
    for (var i = 0; i < 260; i++) { var x = a() * W, y = a() * K, l = 30 + a() * 70, q = -.35 + a() * .5; g.globalAlpha = .1 + a() * .16; g.strokeStyle = T[a() * 5 | 0]; g.lineWidth = 7 + a() * 16; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(q) * l * .5, y + Math.sin(q) * l * .5 - 5, x + Math.cos(q) * l, y + Math.sin(q) * l); g.stroke(); }
    texture = c; or.width = innerWidth; or.height = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  }
  function contour(g, t, d) {   // bord de trou un peu tremblé, comme découpé au pinceau
    var x = t.x / 3, y = t.y / 3, a = t.w / 6 + d, b = t.h / 6 + d, n = 44, p = t.rond ? 2 : 5, al = hasard(41), i, u, c, s, k; g.beginPath();
    for (i = 0; i < n; i++) { u = i / n * 6.2832; c = Math.cos(u); s = Math.sin(u); k = 1 + (al() - .5) * .035; g.lineTo(x + Math.sign(c) * Math.pow(Math.abs(c), 2 / p) * a * k, y + Math.sign(s) * Math.pow(Math.abs(s), 2 / p) * b * k); } g.closePath();
  }
  function peindreVoile() {
    var g = voile.getContext('2d'); if (!texture) toile(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, voile.width, voile.height); if (force < .01) return;
    g.globalAlpha = .66 * force; g.drawImage(texture, 0, 0); g.globalCompositeOperation = 'destination-out';
    trous.forEach(function (t) { for (var d = 7; d >= 0; d -= 1.75) { g.globalAlpha = d ? .36 : 1; contour(g, t, d); g.fill(); } }); g.globalCompositeOperation = 'source-over';
  }
  var peint = { w: 0, h: 0 };   // la taille du rond déjà peint : un pion qui grandit peu à peu doit aussi le faire repeindre
  function peindreHalo(t) {
    var m = 34, W = Math.round(t.w + m * 2), K = Math.round(t.h + m * 2), g, i, p = [], n = 90, e = t.rond ? 2 : 6, a = t.w / 2 + (t.rond ? 2 : 9), b = t.h / 2 + (t.rond ? 2 : 9);
    halo.width = W * dpr; halo.height = K * dpr; halo.style.width = W + 'px'; halo.style.height = K + 'px'; g = halo.getContext('2d'); g.scale(dpr, dpr);
    for (i = -3; i <= n + 4; i++) { var u = i / n * 6.2832 - 2.2, c = Math.cos(u), s = Math.sin(u), k = 1 + (i < 0 ? -i : i > n ? i - n : 0) * .006 + .012 * Math.sin(u * 3); p.push([W / 2 + Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * a * k, K / 2 + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * b * k]); }
    // la lueur, posée en couches larges et transparentes
    g.lineJoin = g.lineCap = 'round'; [[46, .07], [34, .1], [22, .16], [14, .2]].forEach(function (q) { g.strokeStyle = 'rgba(255,196,84,' + q[1] + ')'; g.lineWidth = q[0]; g.beginPath(); p.forEach(function (o, j) { j ? g.lineTo(o[0], o[1]) : g.moveTo(o[0], o[1]); }); g.stroke(); });
    var E = t.rond ? 9 : Math.max(7, Math.min(10, Math.min(t.w, t.h) * .1));
    if (F.Pinceau) F.Pinceau.trait(g, p, '#f3b43c', E, 23 + Math.round(t.w) % 9); else { g.strokeStyle = '#f3b43c'; g.lineWidth = E; g.stroke(); }
  }
  // rien à toucher ici, le geste est sur « Suivant » : un simple trait crème sous ce que l'on montre, ni rond, ni flèche
  function peindreRepere(t, clair) {
    var m = 34, W = Math.round(t.w + m * 2), K = Math.round(t.h + m * 2), g, l = Math.max(t.w, 26) / 2, y = K / 2 + t.h / 2 + 5; halo.width = W * dpr; halo.height = K * dpr; halo.style.width = W + 'px'; halo.style.height = K + 'px'; g = halo.getContext('2d'); g.scale(dpr, dpr);
g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = clair ? '#5a3a8c' : '#ffe9d2'; g.shadowColor = clair ? 'transparent' : '#17102b'; g.shadowBlur = 5; g.beginPath(); g.moveTo(W / 2 - l, y + 1); g.quadraticCurveTo(W / 2, y - 3, W / 2 + l, y); g.stroke();
  }
  function peindreFleche() {
    var g, d = Math.min(2, devicePixelRatio || 1); fleche.width = 76 * d; fleche.height = 92 * d; g = fleche.getContext('2d'); g.scale(d, d); if (!F.Pinceau) return;
    F.Pinceau.trait(g, [[36, 10], [39, 30], [37, 52], [38, 72]], '#f3b43c', 13, 5, true); F.Pinceau.trait(g, [[13, 47], [24, 62], [38, 79]], '#f3b43c', 12, 8, true); F.Pinceau.trait(g, [[63, 45], [52, 61], [39, 79]], '#f3b43c', 12, 11, true);
  }
  /* où se trouve, à l'écran, ce qu'il faut toucher */
  function case_(loc, pied, piece) {
    var w = $('boardWrap'); if (!w) return null; var r = w.getBoundingClientRect(), P = F.p3d && F.Plateau, a, R2;
    if (P && P.jeton && pied) { a = P.jeton(loc, MOI, piece); if (a) { R2 = Math.max(24, a.r * 1.3); return { x: r.left + a.x, y: r.top + a.y, w: R2 * 2, h: R2 * 2, rond: 1 }; } }   // sur la carte en 3D, le rond suit le jeton lui-même, pas le sol sous lui
    if (P && P.ecran) { a = pied && P.ecranPion ? P.ecranPion(loc) : P.ecran(loc); if (!a) return null; R2 = Math.max(34, (P.serre ? P.serre() : 90) * .5); return { x: r.left + a.x, y: r.top + a.y, w: R2 * 2, h: R2 * 1.7, rond: 1 }; }
    if (pied) { var tk = tous('#tokens .tk[data-tloc="' + loc + '"][data-own="' + MOI + '"]')[0]; if (tk) { var q = tk.getBoundingClientRect(), z = Math.max(46, Math.min(q.width, q.height) * 1.12); return { x: q.left + q.width / 2, y: q.top + q.height / 2, w: z, h: z, rond: 1 }; } }
    var b = F.Board.bounds(), k; a = F.Board.anchor(loc); if (!b || !a) return null; k = r.width / b.w; R2 = Math.max(30, 29 * k); return { x: r.left + (a.x - b.x) * k, y: r.top + (a.y - b.y) * k, w: R2 * 2, h: R2 * 2, rond: 1 };
  }
  function deEl(e, m) { var r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width + (m || 0) * 2, h: r.height + (m || 0) * 2, rond: 0 }; }
  function union(l, m) { var g = 1e9, h = 1e9, d = -1e9, b = -1e9; l.forEach(function (e) { if (!e.isConnected) return; var r = e.getBoundingClientRect(); g = Math.min(g, r.left); h = Math.min(h, r.top); d = Math.max(d, r.right); b = Math.max(b, r.bottom); }); m = m || 0; return { x: (g + d) / 2, y: (h + b) / 2, w: d - g + m * 2, h: b - h + m * 2, rond: 0 }; }
  function endroit(c) { return c.els && c.el.isConnected ? dansEcran(union(c.els, 4)) : c.loc ? case_(c.loc, c.pion, c.piece) : c.el && c.el.isConnected ? dansEcran(deEl(c.el)) : null; }
  function dansEcran(b) { var g = Math.max(11, b.x - b.w / 2), d = Math.min(innerWidth - 11, b.x + b.w / 2), h = Math.max(8, b.y - b.h / 2), s = Math.min(innerHeight - 8, b.y + b.h / 2); if (d > g + 8 && s > h + 8) { b.x = (g + d) / 2; b.w = d - g; b.y = (h + s) / 2; b.h = s - h; } return b; }
  function trousDe(c, b) {
    var l = [c.loc ? { x: b.x, y: b.y, w: b.w * 1.25, h: b.h * 1.25, rond: 1 } : c.els ? union(c.els, 12) : deEl(c.el, 14)];
    if (c.trou && c.trou !== c.el && c.trou.isConnected) l.push(deEl(c.trou, 10)); (c.aussi || []).forEach(function (o) { var q = case_(o, 1, c.piece); if (q) { q.w *= 1.1; q.h *= 1.1; l.push(q); } });
    if (c.libre) { var n = vu(c.libre); if (n) l.push(deEl(n, 8)); } return l;
  }

  /* =============== 4. le corbeau et sa phrase =============== */
  var TOURS = 5;
  function sceaux(st) { var h = ''; for (var i = 1; i <= TOURS; i++) h += '<i class="' + (i < st.round || st.lecon.fin ? 'fait' : i === st.round ? 'ici' : '') + '"></i>'; return '<span class="lc-sceaux" role="img" aria-label="' + L('Tour ' + Math.min(st.round, TOURS) + ' sur ' + TOURS, 'Turn ' + Math.min(st.round, TOURS) + ' of ' + TOURS) + '">' + h + '</span>'; }
  var doute = false;
  function dire(c) {
    var st = F.currentState(), h; guide.classList.toggle('grand', !!c.panneau); guide.dataset.p = c.panneau || '';
    if (doute) h = '<p>' + L('Vous partez déjà ? Je n’ai pas fini de tout vous apprendre.', 'Leaving already? I haven’t taught you everything yet.') + '</p><div class="lc-bas"><button type="button" class="lc-rouge" data-lc="passer">' + L('Passer la leçon', 'Skip the lesson') + '</button><button type="button" class="lc-lien" data-lc="rester">' + L('Je reste', 'I’ll stay') + '</button></div>';
    else if (c.panneau === 'debut') h = '<h2>' + L('Maître Corbeau', 'Master Raven') + '</h2><p>' + L('Je porte les lettres de toute cette cour, et je suis mieux habillé qu’elle. Suivez mes indications pendant cinq tours, et je vous apprends à être au-dessus d’eux.', 'I carry letters for this whole court, and I’m better dressed than any of them. Follow my lead for five turns, and I’ll teach you to rise above them all.') + '</p><div class="lc-bas"><button type="button" class="lc-rouge" data-lc="debut">' + L('Je vous suis', 'Lead the way') + '</button><button type="button" class="lc-lien" data-lc="passer">' + L('Je sais déjà jouer', 'I know how to play') + '</button></div>';
    else if (c.panneau === 'fin') {
      var a = attente(), v = (a || st).victory, x = function (i, n, t) { return '<li>' + F.ic(i, 34) + '<b>' + n + '</b><span>' + t + '</span></li>'; };
      h = '<h2>' + L('Bon règne !', 'Long may you reign!') + '</h2><p>' + L('Il y a trois façons de gagner, et la partie s’arrête dès que quelqu’un en réussit une.', 'There are three ways to win, and the game ends as soon as someone manages one.') + '</p><ul class="lc-voies">' + x('terr', v.mil, L('territoires', 'territories')) + x('bld-T', v.rel, L('temples', 'temples')) + x('dip', v.dip, L('de diplomatie', 'diplomacy')) + '</ul><div class="lc-bas"><button type="button" class="lc-rouge" data-lc="vraie">' + (a ? L('Jouer ma partie', 'Play my game') : L('Continuer cette partie', 'Keep playing this game')) + '</button>' + (a ? '<button type="button" class="lc-lien" data-lc="garder">' + L('Continuer celle-ci', 'Keep playing this one') + '</button>' : '') + '</div>';
    } else h = '<p>' + String(c.texte).replace(/ ([:?!;])/g, '\u00a0$1') + '</p><div class="lc-bas">' + (c.suivant ? '<button type="button" class="lc-rouge" data-lc="suite">' + c.suivant + '</button>' : sceaux(st)) + '<button type="button" class="lc-lien" data-lc="doute">' + L('Passer la leçon', 'Skip the lesson') + '</button></div>';
    if (mot.dataset.h !== h) { mot.innerHTML = h; mot.dataset.h = h; mot.classList.remove('neuf'); void mot.offsetWidth; mot.classList.add('neuf'); var b = mot.querySelector('.lc-rouge'); if (b && c.panneau) { mot.tabIndex = -1; mot.focus({ preventScroll: true }); } }
  }
  // la place du corbeau : le coin libre le plus proche, sans jamais couvrir ce qui brille
  function placer(c, l) {
    var W = innerWidth, K = innerHeight, t = tel(), w = guide.offsetWidth, h = guide.offsetHeight, m = t ? 8 : 22, bas = t ? 130 : 24, haut = t ? 66 : 70, o;
    if (c.panneau) { o = { k: 'c', x: (W - w) / 2, y: (K - h) / 2 }; }
    else {
      if (c.attente || !l.length) l = []; else { var b0 = l[0], dz = tel() ? 78 : 100, au = b0.y - b0.h / 2 > 128; l = [{ x: b0.x, y: b0.y + (au ? -dz / 2 : dz / 2), w: Math.max(b0.w, 70), h: b0.h + dz }].concat(l.slice(1)); }   // la flèche compte avec la cible
      var P = t ? [['b', m, K - h - bas], ['h', m, haut], ['m', m, (K - h) / 2]] : [['hg', m, haut + 60], ['hd', W - w - m, haut + 60], ['bd', W - w - m, K - h - 210], ['bg', m, K - h - 210], ['md', W - w - m, (K - h) / 2], ['mg', m, (K - h) / 2], ['h', (W - w) / 2, haut], ['b', (W - w) / 2, K - h - bas]], best = 1e18;
      P.forEach(function (q, i) {
        var cout = i * 40 + (t && i === 2 ? 30000 : 0) - (q[0] === coin ? 130 : 0); l.forEach(function (r, j) { var g = j ? 4 : t ? 6 : 22, dx = Math.min(q[1] + w, r.x + r.w / 2 + g) - Math.max(q[1], r.x - r.w / 2 - g), dy = Math.min(q[2] + h, r.y + r.h / 2 + g) - Math.max(q[2], r.y - r.h / 2 - g); if (dx > 0 && dy > 0) cout += dx * dy * (j ? 1 : 60) + (j ? 200 : 90000); if (!j) cout += Math.hypot(q[1] + w / 2 - r.x, q[2] + h / 2 - r.y) * .35; });
        if (cout < best) { best = cout; o = { k: q[0], x: q[1], y: q[2] }; }
      });
    }
    o.y = Math.max(-18, Math.min(o.y, K - h - 10)); coin = o.k; guide.style.transform = 'translate(' + Math.round(o.x) + 'px,' + Math.round(o.y) + 'px)'; guide.classList.toggle('tourne', !!(l[0] && l[0].x < o.x + w / 2));
  }

  /* =============== 5. la boucle =============== */
  function gerbe(b, n) { if (fige() || !b) return; for (var i = 0; i < n; i++) { var u = Math.random() * 6.283, v = 1.2 + Math.random() * 4.6; grains.push({ x: b.x + Math.cos(u) * b.w * .4, y: b.y + Math.sin(u) * b.h * .4, vx: Math.cos(u) * v, vy: Math.sin(u) * v - 1.6, g: .075, v: 0, d: 55 + Math.random() * 45, r: 2 + Math.random() * 3.4, a: Math.random() * 6, c: Math.random() * 4 | 0 }); } }
  function poussiere(b) { var u = Math.random() * 6.283; grains.push({ x: b.x + Math.cos(u) * (b.w / 2 + 8), y: b.y + Math.sin(u) * (b.h / 2 + 8), vx: Math.cos(u) * .25, vy: -.25 - Math.random() * .55, g: -.002, v: 0, d: 70 + Math.random() * 60, r: 1.3 + Math.random() * 2.3, a: Math.random() * 6, c: Math.random() * 4 | 0 }); }
  var ORS = ['#ffdf94', '#f6b73f', '#fff0c8', '#e8912c'], sale = false;
  function peindreGrains(k) {
    var g = or.getContext('2d'); if (!grains.length && !sale) return; g.clearRect(0, 0, or.width, or.height); sale = grains.length > 0;
    grains = grains.filter(function (p) { p.v += k; if (p.v > p.d) return false; p.vy += p.g * k; p.vx *= .985; p.x += p.vx * k; p.y += p.vy * k; p.a += .05 * k; var f = p.v / p.d, o = Math.min(1, f * 6) * (1 - f) * 1.3; g.globalAlpha = Math.min(1, o * (.72 + .28 * Math.sin(p.v * .22 + p.a))); g.fillStyle = ORS[p.c]; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.beginPath(); g.ellipse(0, 0, p.r * 1.5, p.r * .62, 0, 0, 6.3); g.fill(); g.restore(); return true; }); g.globalAlpha = 1;
  }
  function memeCle(c) { return c.panneau ? 'P' + c.panneau : (c.texte || '') + (c.loc || '') + (c.attente || '') + (c.muet ? 'muet' : '') + (c.rien || '') + (c.visite === undefined ? '' : 'v' + c.visite); }
  function tour(t) {
    image = 0; if (!actif) return; image = requestAnimationFrame(tour);
    var k = Math.min(3, (t - dernier) / 16.7 || 1); dernier = t; var st = F.currentState();
    if (!st || !st.lecon && !prologue || ($('game') && $('game').hidden)) { prologue = false; return arreter(); }
    if (t - decide > 110) {
      decide = t; var c = quoi(); if (!c) return arreter();
      if (c.rien) { if (!sansBut) sansBut = t; if (t - sansBut > 700 && cours && !cours.rien) { cours = c; forceVoulue = 0; cleVue = ''; halo.classList.remove('la'); fleche.classList.remove('la'); } }
      else {
        sansBut = 0; var q = memeCle(c);
        if (q !== cleVue) { if (cleVue && boite && !doute && cours && !cours.panneau && !cours.attente && !cours.suivant) { gerbe(boite, 26); guide.classList.remove('saut'); void guide.offsetWidth; guide.classList.add('saut'); } cleVue = q; boite = null; if (c.attente && doute) doute = false; depuis = t; cours = c; dire(c); placer(c, c.attente || c.panneau ? [] : [endroit(c)].filter(Boolean)); halo.classList.remove('la'); fleche.classList.remove('la'); racine.classList.toggle('pause', !!c.attente); racine.classList.toggle('montre', !!c.suivant); racine.classList.toggle('muet', !!c.muet); }
        else cours = c;
        if (c.loc || c.el) montrer(c); var g = guide.offsetWidth + ':' + guide.offsetHeight + ':' + innerWidth + ':' + innerHeight; if (g !== taille) { taille = g; placer(c, voulu); }
      }
    }
    if (cours && !cours.rien) {
      var b = cours.panneau || cours.attente || doute ? null : endroit(cours);
      forceVoulue = cours.attente ? 0 : cours.modal ? .45 : 1;
      if (b && t - depuis > 160) {
        var neuf = !boite || Math.abs(peint.w - b.w) + Math.abs(peint.h - b.h) > 3; boite = b; voulu = trousDe(cours, b); if (neuf) { peint = { w: b.w, h: b.h }; if (cours.suivant) peindreRepere(b, cours.clair); else peindreHalo(b); placer(cours, voulu); }
        halo.style.transform = 'translate(' + (b.x - b.w / 2 - 34) + 'px,' + (b.y - b.h / 2 - 34) + 'px)'; halo.classList.toggle('la', !cours.suivant || !cours.loc);
        var dessus = b.y - b.h / 2 > 128, z = tel() ? .74 : 1; fleche.style.transform = 'translate(' + (b.x - 38 * z) + 'px,' + (dessus ? b.y - b.h / 2 - 12 - 92 * z : b.y + b.h / 2 + 12 + 92 * z) + 'px) scale(' + z + ',' + (dessus ? z : -z) + ')'; fleche.classList.toggle('la', !cours.modal && !cours.suivant);   // dans une fenêtre, le halo suffit : la flèche cacherait le bouton voisin
        if (!fige() && !cours.suivant && grains.length < 90 && Math.random() < .3 * k) poussiere(b);
      } else if (!b) { voulu = []; if (doute) { boite = null; halo.classList.remove('la'); fleche.classList.remove('la'); } }
    }
    // le voile suit en douceur
    var bouge = Math.abs(force - forceVoulue) > .004; force += (forceVoulue - force) * (fige() ? 1 : Math.min(1, .13 * k)); if (!bouge) force = forceVoulue;
    while (trous.length > voulu.length) { trous.pop(); bouge = true; }
    voulu.forEach(function (v, i) { var o = trous[i]; if (!o) { trous[i] = { x: v.x, y: v.y, w: v.w * (fige() ? 1 : 2.2), h: v.h * (fige() ? 1 : 2.2), rond: v.rond }; bouge = true; return; } var e = Math.abs(o.x - v.x) + Math.abs(o.y - v.y) + Math.abs(o.w - v.w) + Math.abs(o.h - v.h); if (e > .6) { var z = fige() ? 1 : Math.min(1, .2 * k); ['x', 'y', 'w', 'h'].forEach(function (n) { o[n] += (v[n] - o[n]) * z; }); o.rond = v.rond; bouge = true; } });
    if (bouge || !texture) peindreVoile();
    peindreGrains(k);
    var im = fige() ? 0 : Math.floor(t / 105) % 16; if (oiseau.dataset.i !== String(im)) { oiseau.dataset.i = im; oiseau.style.backgroundPosition = (im % 4) / 3 * 100 + '% ' + Math.floor(im / 4) / 3 * 100 + '%'; }
  }
  // la case visée est hors du cadre (carte agrandie, petit écran) : on y amène la vue
  var montre = '', dehors = 0;
  function montrer(c) {
    if (c.el) { var q = c.el.getBoundingClientRect(), h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (montre !== cleVue && (!h || !c.el.contains(h) && !h.closest('#lecon'))) { montre = cleVue; c.el.scrollIntoView({ block: 'center', inline: 'nearest' }); } return; }
    var b = case_(c.loc), k = c.loc + cleVue;
    if (F.p3d) {   // carte en 3D : la caméra va chercher la case restée hors de l'écran
      if (!b || !F.Plateau || !F.Plateau.montrer || b.x > 24 && b.x < innerWidth - 24 && b.y > 70 && b.y < innerHeight - 110) { dehors = 0; return; }
      var t = performance.now(); if (!dehors) dehors = t; if (t - dehors > 500) { dehors = t + 1200; F.Plateau.montrer([c.loc]); } return;
    }
    if (!b || montre === k) return; montre = k; var d = $('board'); if (!F.p3d && d && (b.x < 30 || b.x > innerWidth - 30 || b.y < 90 || b.y > innerHeight - 150)) { var r = d.getBoundingClientRect(); d.scrollLeft += b.x - r.left - r.width / 2; d.scrollTop += b.y - r.top - r.height / 2; } }

  /* seuls le bon geste, le menu et le corbeau répondent ; faire glisser la carte reste permis */
  function permis(e) {
    var x = e.target; if (!x || !x.closest) return true;
    if (x.closest('#lecon')) return true; if (prologue) return false; if (!cours || cours.rien || cours.attente) return true; if (cours.panneau || doute) return false;
    if (x.closest('#menuBtn,.t-menu,.bar .menu,#soundPanel,#bugModal,#logBtn,#right')) return true;
    if (cours.libre && x.closest(cours.libre)) return true; if (cours.suivant) return false; if (cours.el) return cours.el.contains(x) || x.contains(cours.el) && e.detail === 0;
    if (!x.closest('#boardWrap') || x.closest('#popover,#radial')) return false;
    var tk = x.closest('.tk'); if (tk && tk.dataset.tloc) return tk.dataset.tloc === cours.loc;
    if (F.p3d && F.Plateau && F.Plateau.toucher) { var h = F.Plateau.toucher(e.clientX, e.clientY); return !!h && h.loc === cours.loc || F.Plateau.aGlisse; }
    var r = $('boardWrap').getBoundingClientRect(), b = F.Board.bounds(); return F.Board.locAt(F.currentState(), b.x + (e.clientX - r.left) / r.width * b.w, b.y + (e.clientY - r.top) / r.height * b.h) === cours.loc;
  }
  function surPion(e) {   // sur sa propre case, seul le pion répond : toucher le sol ouvrirait la fiche du territoire par-dessus
    var x = e.target; if (!x.closest || !x.closest('#boardWrap')) return true; if (F.p3d && F.Plateau && F.Plateau.toucher) { var h = F.Plateau.toucher(e.clientX, e.clientY); return !h || !!h.tk || F.Plateau.aGlisse; }
    return !!x.closest('.tk');
  }
  function garde(e) {
    if (!actif) return; var b = e.target && e.target.closest && e.target.closest('[data-lc]');
    if (b) { e.stopPropagation(); e.preventDefault(); return agir(b.dataset.lc); }
    if (seul) return; if (permis(e)) { if (cours && cours.marque && e.target.closest && e.target.closest('[data-undo]')) annule = true;   // annulé pour essayer : on refait le geste, sans réexpliquer
      if (cours && cours.pion && !(cours.libre && e.target.closest && e.target.closest(cours.libre)) && !surPion(e)) { e.stopPropagation(); e.preventDefault(); } return; }
    e.stopPropagation(); e.preventDefault(); if (doute) { doute = false; cleVue = ''; return; }   // toucher à côté : on reste
    if (performance.now() - gene < 500) return; gene = performance.now();
    racine.classList.remove('non'); void racine.offsetWidth; racine.classList.add('non'); if (boite) gerbe(boite, 8);
  }
  var dernierSuite = 0;   // un double clic ne saute pas une étape
  var seul = false;   // vrai pendant que la leçon appuie elle-même sur le bouton rouge
  addEventListener('click', garde, true);

  function agir(a) {
    var st = F.currentState(); if (F.sfx) F.sfx(a === 'debut' ? 'corbeau' : a === 'vraie' ? 'prise' : 'page');
    if (a === 'doute') { doute = true; dire(cours || { texte: '' }); return placer(cours || {}, voulu); }
    if (a === 'suite') { var c = cours; if (!c || !c.suivant || performance.now() - dernierSuite < 400) return; dernierSuite = performance.now(); cleVue = ''; if (c.faire) { var b = vu(c.faire); if (b) { seul = true; try { b.click(); } finally { seul = false; } } } else if (c.marque) st.lecon[c.marque] = 1; else st.lecon.visite = c.visite + 1; decide = 0; return; }
    if (a === 'rester') { doute = false; cleVue = ''; return; }
    if (a === 'debut') { prologue = false; decide = 0; return; }
    if (a === 'garder') { delete st.lecon; oublier(); arreter(); return F.rerender(); }
    if (a === 'passer') prologue = false;
    if (a === 'passer' || a === 'vraie') return rendre();
  }

  /* =============== 6. début, fin, reprise =============== */
  function attente() { try { var o = JSON.parse(localStorage.getItem(ATTENTE)); if (o && o.players) return o; } catch (e) {} return reserve; }
  var reserve = null;   // la même partie, gardée ici si le navigateur refuse d'enregistrer
  function oublier() { reserve = null; try { localStorage.removeItem(ATTENTE); } catch (e) {} }
  function rendre() {   // la partie choisie à l'accueil attendait : on la rend telle quelle
    var o = attente(), st = F.currentState(); doute = false; arreter(); oublier();
    if (o) { o.t0 = o.tLast = Date.now(); if (o.meta) o.meta.startedAt = new Date().toISOString(); if (F.Lobby && F.Lobby.charger) return F.Lobby.charger(function () { F.startUI(o); }); return F.startUI(o); }
    if (st && st.lecon) { delete st.lecon; F.rerender(); }
  }
  function lancer() { bati(); actif = true; doute = false; cours = null; cleVue = ''; boite = null; trous = []; voulu = []; force = 0; grains = []; montre = ''; coin = ''; racine.hidden = false; annule = false; document.body.classList.add('lecon-on'); if (!image) image = requestAnimationFrame(tour); }
  function arreter() { actif = false; if (image) cancelAnimationFrame(image); image = 0; if (racine) { racine.hidden = true; halo.classList.remove('la'); fleche.classList.remove('la'); } document.body.classList.remove('lecon-on', 'lecon-visite'); }
  // l'accueil donne la partie choisie : on la met de côté et on charge tout de suite la carte de la leçon, une seule fois. Le corbeau se présente dessus, rien ne joue pendant ce temps
  F.tutorialStart = function (choisie) {
    if (!choisie || choisie.lecon) return; var h = choisie.players.filter(function (p) { return !p.bot; })[0] || choisie.players[0]; reserve = choisie;
    try { localStorage.setItem(ATTENTE, JSON.stringify(choisie)); } catch (e) {}
    prologue = true; F.startUI(partie(h.name, h.color));
  };
  F.tutorialStop = function () { var st = F.currentState && F.currentState(); if (st && st.lecon) rendre(); };
  F.tutorialOn = function () { return actif; };
  // les deux rivaux de la leçon suivent leur texte ; partout ailleurs, l'ordinateur joue comme d'habitude
  function brancher() {
    if (F.botActVrai || !F.botAct || !F.startUI) return; F.botActVrai = F.botAct;
    F.botAct = function (st) { if (prologue) return null; return st && st.lecon ? rival(st) : F.botActVrai.apply(F, arguments); };
    var demarrer = F.startUI; F.startUI = function (st) { var r = demarrer.apply(F, arguments); if (st && st.lecon) lancer(); else if (actif) arreter(); return r; };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
  F.Lecon = { partie: partie, quoi: quoi, ou: function () { return cours && !cours.rien ? endroit(cours) : null; }, cours: function () { return cours; } };   // pour les essais automatiques

})(window.FOF = window.FOF || {});
