/* Début de tour (v1.9.36) : « À vous de jouer », le compte d'or et, en une ligne par rival, ce qui s'est passé d'important.
   Contient aussi la question posée avant une défausse. Les deux langues vivent ici : L('français', 'anglais').
   Ne lit que l'état et la chronique de la partie : aucune règle, rien qui ne soit déjà visible de tous. */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  function liste(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + L(' et ', ' and ') + a[a.length - 1]; }
  function signe(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }

  /* ---------- le résumé : au plus deux faits par rival, les plus graves d'abord ; rien s'il n'y a rien ---------- */
  function depuisQuand(st, moi) {   // mon dernier tour à moi, reconnu à l'impôt levé
    for (var i = st.log.length - 1; i >= 0; i--) { var l = st.log[i]; if (l.p === moi && l.t < st.turnNo && (l.k === 'gold' || l.k === 'deficit')) return l.t; }
    return -1;
  }
  function lieuDe(st, m) { var r = null; st.map.terr.forEach(function (t) { if (m.indexOf(t.name) >= 0 && (!r || t.name.length > r.name.length)) r = t; }); return r; }
  function autre(st, m, pid) { var r = null; st.players.forEach(function (p) { if (p.id !== pid && m.indexOf(p.name) >= 0 && (!r || p.name.length > r.name.length)) r = p; }); return r; }
  var BATI = [[/fortifi/i, null], [/temple/i, L('un temple', 'a temple')], [/ambassade|embassy/i, L('une ambassade', 'an embassy')], [/cité|\bcity/i, L('une cité', 'a city')], [/\bfort/i, L('un fort', 'a fort')]];
  function resume(st, moi) {
    var t0 = depuisQuand(st, moi), faits = {}, assaut = {};
    function dire(p, note, texte) { (faits[p] = faits[p] || []).push({ n: note, t: texte }); }
    function prendre(p, lieu, victime) {
      var v = victime ? victime.id : -1, l = faits[p] = faits[p] || [], d = l.filter(function (x) { return x.v === v && x.prises; })[0];
      if (!d) l.push(d = { n: v === moi ? 8 : 6, v: v, prises: [] }); d.prises.push(lieu);
      d.t = v === moi ? L('vous a pris ', 'took ') + liste(d.prises) + L('', ' from you') : v >= 0 ? L('a pris ', 'took ') + liste(d.prises) + L(' à ', ' from ') + st.players[v].name : L('s’est étendu à ', 'expanded to ') + liste(d.prises);
    }
    st.log.forEach(function (l) {
      if (l.t <= t0 || l.p === null || l.p === undefined || !st.players[l.p]) return;
      var t = lieuDe(st, l.m), ou = t ? t.name : '', q = autre(st, l.m, l.p), k = l.k;
      if (k === 'cedeterr') { if (q && t) prendre(q.id, ou, st.players[l.p]); return; }
      if (k === 'attackwin') { if (t && q) assaut[l.p + ou] = q; return; }
      if (l.p === moi && k !== 'pact' && k !== 'pactbreak') return;
      if ((k === 'conquer' || k === 'devastate' || k === 'land') && t) prendre(l.p, ou, assaut[l.p + ou]);
      else if (k === 'attacklose' && q) dire(l.p, q.id === moi ? 7 : 3, q.id === moi ? L('a échoué contre vous', 'failed against you') + (ou ? L(' à ', ' at ') + ou : '') : L('a été repoussé par ', 'was pushed back by ') + q.name);
      else if (k === 'capfall') dire(l.p, 9, L('a perdu sa capitale', 'lost their capital'));
      else if (k === 'elim') dire(l.p, 10, L('est éliminé', 'is out of the game'));
      else if (k === 'tyran') dire(l.p, 5, L('est devenu tyran', 'became a tyrant'));
      else if (k === 'revolt' && t) dire(l.p, 5, L('a perdu ' + ou + ' dans une révolte', 'lost ' + ou + ' to a revolt'));
      else if ((k === 'pact' || k === 'pactbreak') && q) {
        var p1 = l.p === moi ? q.id : l.p, p2 = l.p === moi ? moi : q.id, avec = p2 === moi ? L('vous', 'you') : st.players[p2].name;
        if (k === 'pactbreak') { if (l.p !== moi) dire(p1, p2 === moi ? 9 : 5, L('a trahi son pacte avec ', 'broke the pact with ') + avec); }
        else if (st.players[p1].pact === p2) dire(p1, p2 === moi ? 6 : 4, L('a conclu un pacte avec ', 'made a pact with ') + avec);
      } else if (k === 'build' && t) { var b = BATI.filter(function (x) { return x[0].test(l.m); })[0]; if (b && b[1]) dire(l.p, 2, L('a bâti ', 'built ') + b[1] + L(' à ', ' at ') + ou); }
    });
    return st.players.filter(function (p) { return p.id !== moi && faits[p.id]; }).map(function (p) {
      var f = faits[p.id].sort(function (a, b) { return b.n - a.n; }); if (f[0].n >= 10) f = f.slice(0, 1);
      return { p: p.id, t: f.slice(0, 2).map(function (x) { return x.t; }).join(', ') };
    });
  }

  /* ---------- l'écran ---------- */
  function html(c, plusieurs) {
    var st = c.st, p = F.cur(st), q = st.collect, inc = q ? q.inc : F.income(st, p), net = q ? q.net : F.netDe(inc), e = F.esc, lignes = [];
    function l(nom, n) { if (n) lignes.push('<li><span>' + nom + '</span><b>' + signe(n) + '</b></li>'); }
    l(L(inc.terr > 1 ? inc.terr + ' territoires' : '1 territoire', inc.terr > 1 ? inc.terr + ' territories' : '1 territory'), inc.terr);
    l(L(inc.cities > 1 ? inc.cities + ' cités' : '1 cité', inc.cities > 1 ? inc.cities + ' cities' : '1 city'), inc.cities);
    l(L(inc.ports > 1 ? inc.ports + ' ports d’Alinor' : '1 port d’Alinor', inc.ports > 1 ? inc.ports + ' ports of Alinor' : '1 port of Alinor'), inc.ports);
    l(L('Temples, grâce au Prélat', 'Temples, thanks to the Prelate'), inc.temples);
    l(L('Commerce', 'Trade'), inc.trade);
    l(L('Solde des troupes', 'Troop upkeep'), -inc.upkeep); l(L('Cartes réservées', 'Reserved cards'), -inc.reserve);
    var av = [], r = resume(st, p.id);
    if (inc.boutefeu) av.push(L('Un Boutefeu bloque ' + inc.boutefeu + ' or de vos revenus.', 'A Firebrand blocks ' + inc.boutefeu + ' gold of your income.'));
    if (q && q.taken) av.push(L(q.taken + ' écus repris sur vos unités, qui ont déserté.', q.taken + ' gold taken back from your units, which deserted.'));
    if (F.alerteCapitale && !st.lecon) { var ac = F.alerteCapitale(st, p); if (ac) av.push(e(ac)); }
    if (p.gold < 0) av.push(L('Trésor négatif : ni recrutement ni construction.', 'Negative treasury: no recruiting, no building.'));
    if (p.tyran) av.push(L('Vous êtes Tyran : un de vos territoires se révoltera à la fin du tour.', 'You are a Tyrant: one of your territories will revolt at the end of the turn.'));
    return '<div class="modal debut" style="--pc:' + c.color(p.id) + '"><header>' + F.Table.blason(c, p.id, 96) + '<div><h2>' + (plusieurs ? L('À ' + e(p.name) + ' de jouer', e(p.name) + ', your turn') : L('À vous de jouer', 'Your turn')) + '</h2><p>' + e(p.name) + L(', tour ', ', round ') + st.round + '</p></div></header>' +
      '<div class="db-corps' + (r.length ? '' : ' seul') + '"><section class="db-or"><p class="db-net"><b>' + (net ? signe(net) : '0') + '</b> ' + L(Math.abs(net) > 1 ? 'écus ce tour' : 'écu ce tour', 'gold this turn') + '</p><ul>' + lignes.join('') + '<li class="tot"><span>' + L('Votre trésor', 'Your treasury') + '</span><b>' + p.gold + '</b></li></ul></section>' +
      (r.length ? '<section class="db-autres"><h3>' + L('Chez vos rivaux', 'Your rivals') + '</h3><ul>' + r.map(function (x) { return '<li style="--c:' + c.color(x.p) + '">' + F.Table.blason(c, x.p, 30) + '<span><b>' + e(st.players[x.p].name) + '</b> ' + e(x.t) + '</span></li>'; }).join('') + '</ul></section>' : '') + '</div>' +
      av.map(function (x) { return '<p class="warn-line">' + x + '</p>'; }).join('') +
      (F.Pouvoirs ? F.Pouvoirs.debut(c) : '') +
      '<div class="actions"><button type="button" class="btn" data-passer="1">' + L('Regarder la carte', 'Look at the map') + '</button><button type="button" class="btn primary" data-collectgo="1" data-defaut="1">' + L('Ouvrir le marché', 'Open the market') + '</button></div></div>';
  }
  function defausse(nom) {
    return '<div class="modal edouardc"><h2>' + L('Défausser cette carte ?', 'Discard this card?') + '</h2><p>' + L('Êtes-vous sûr de vouloir défausser <b>' + F.esc(nom) + '</b> ?', 'Are you sure you want to discard <b>' + F.esc(nom) + '</b>?') + '</p><div class="actions"><button type="button" class="btn" data-defausseok="1">' + L('Défausser', 'Discard') + '</button><button type="button" class="btn primary" data-passer="1" data-defaut="1">' + L('Garder', 'Keep') + '</button></div></div>';
  }

  /* ---------- l'onglet du navigateur prévient quand on regarde ailleurs ---------- */
  var titre = document.title, appel = false;
  function onglet(aMoi) { var d = !!aMoi && (document.hidden || !document.hasFocus()); if (d === appel) return; appel = d; document.title = d ? L('À vous de jouer ! ', 'Your turn! ') + titre : titre; }
  window.addEventListener('focus', function () { onglet(false); }); document.addEventListener('visibilitychange', function () { if (!document.hidden) onglet(false); });

  F.Debut = { html: html, defausse: defausse, resume: resume, onglet: onglet };
})(window.FOF = window.FOF || {});
