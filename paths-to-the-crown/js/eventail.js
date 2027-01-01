/* Survol d'une pile : toutes ses unités s'ouvrent en éventail au-dessus d'elle, chacune avec son image, sa force et son nom.
   v1.9.36 : survoler un pion ouvert montre sa carte complète ; un clic ouvre le lecteur, toutes les cartes de la pile côte à côte.
   Lire ne déplace jamais rien. Les deux langues sont dans ce fichier. */
(function () {
  'use strict';
  var F = window.FOF, el = null, cle = '', fin = 0, ouvre = 0, dedans = false, carte = null, lu = null, liste = [];
  function L(fr, en) { return document.documentElement.lang === 'en' ? en : fr; }
  function force(st, it, loc) { // même calcul que le total affiché sur la pile
    if (it.leader) return st.players[it.owner].mod; if (!F.isElite(it.key)) return 0;
    var p = F.unitDef(it.key).pow; return loc[0] === 't' ? p[F.BIOMES.indexOf(st.map.terr[+loc.slice(1)].biome)] : Math.max.apply(null, p);
  }
  function etat(st, it, own) {
    if (own !== st.cur || st.phase !== 'military') return ''; if (it.leader) return '';
    return it.fought ? L('a combattu', 'has fought') : it.pacif ? L('pacifie', 'pacifying') : it.movesLeft > 0 ? '' : L('immobile', 'cannot move');
  }
  function peindre(st, loc, own, gr, col) {
    var l = gr.list.map(function (it) { return { it: it, f: force(st, it, loc) }; }).sort(function (a, b) { return !!b.it.leader - !!a.it.leader || b.f - a.f; }), h = ''; liste = l.map(function (o) { return o.it; });
    var tel = innerWidth < 700, pas = tel ? 84 : 122, haut = tel ? 104 : 142, par = Math.max(3, Math.min(tel ? 4 : 6, Math.floor((innerWidth - 16) / pas))), rangs = Math.ceil(l.length / par);
    var i = 0; for (var r = 0; r < rangs; r++) { // les rangs restent équilibrés : 7 unités font 4 et 3
      var k = Math.ceil((l.length - i) / (rangs - r));
      for (var j = 0; j < k; j++, i++) { var o = l[i], it = o.it, d = j - (k - 1) / 2, nom = it.leader ? F.LEADERS[st.players[own].leader].name : F.unitDef(it.key).name, src = it.leader ? F.heroRond(st.players[own].leader) : F.unitArt(it.key), e = etat(st, it, own);
        h += '<div data-i="' + i + '" data-lire="' + loc + '|' + own + '|' + (it.leader ? 'L' : it.uid) + '" class="ev-p' + (it.leader || F.isElite(it.key) ? ' rond' : '') + (it.leader ? ' chef' : '') + (e ? ' las' : '') + '" style="--x:' + Math.round(d * pas) + 'px;--y:' + Math.round(-r * haut + d * d * (tel ? 4 : 5)) + 'px;--t:' + (i * 18) + 'ms"><i class="ev-m">' + (src ? '<img src="' + src + '" alt="">' : '') + '</i><b class="ev-f">' + o.f + '</b><span>' + F.esc(nom) + (e ? '<small>' + e + '</small>' : '') + '</span></div>'; }
    }
    el.innerHTML = h; el.style.setProperty('--pc', col); el.dataset.l = Math.min(par, Math.ceil(l.length / rangs)) * pas; el.dataset.h = rangs * haut;
  }
  function complete(st, it, own) { return it.leader ? '<div class="lc chef">' + F.heroHTML(st.players[own].leader) + '</div>' : '<div class="lc">' + F.cardHTML(it.key) + '</div>'; }
  function montrerCarte(p) {
    var st = F.currentState(), it = liste[+p.dataset.i]; if (!it || !st) return; if (!carte) { carte = document.createElement('div'); carte.id = 'evCarte'; document.body.appendChild(carte); }
    carte.innerHTML = complete(st, it, +p.dataset.lire.split('|')[1]); carte.hidden = false;
    var r = el.getBoundingClientRect(), demi = +el.dataset.l / 2, w = carte.offsetWidth, h = carte.offsetHeight, x = r.left + demi + 14; if (x + w > innerWidth - 8) x = r.left - demi - w - 14; // à côté de l'éventail, jamais dessus
    carte.style.left = Math.max(8, x) + 'px'; carte.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.top - h / 2 - 50)) + 'px';
  }
  function cacherCarte() { if (carte) carte.hidden = true; }
  function pile(st, loc, own) { var q = st.players[own], l = st.units.filter(function (u) { return u.owner === own && u.pos === loc; }); return q.lpos === loc ? [{ leader: true, owner: own }].concat(l) : l; }
  function lire(loc, own, qui) { // le lecteur : une simple fenêtre de lecture, au-dessus de la carte et sous les décisions du jeu
    var st = F.currentState(); if (!st) return; var l = pile(st, loc, own); if (!l.length) return; var q = st.players[own], avant = document.activeElement;
    F.eventail.fermer(true); if (!lu) { lu = document.createElement('div'); lu.id = 'lecteur'; document.body.appendChild(lu); }
    lu.innerHTML = '<div class="l-c" role="dialog" aria-modal="true" aria-label="' + F.esc(q.name) + '"><header><h2>' + F.esc(q.name) + '</h2><p>' + F.esc(F.locName(st, loc)) + (l.length > 1 ? ' · ' + l.length + L(' pions', ' pieces') : '') + '</p></header><div class="l-l' + (l.length > 4 ? ' tas' : l.length > 1 ? '' : ' une') + '">' + l.map(function (it) { var e = etat(st, it, own); return complete(st, it, own).replace('class="lc', 'data-qui="' + (it.leader ? 'L' : it.uid) + '" class="' + (String(it.leader ? 'L' : it.uid) === qui && l.length > 1 ? 'vu ' : '') + 'lc').replace(/<\/div>$/, (e ? '<p class="l-e">' + e + '</p>' : '') + '</div>'); }).join('') + '</div><button type="button" class="btn primary l-x">' + L('Fermer', 'Close') + '</button></div>';
    lu.style.setProperty('--pc', (F.PLAYER_COLORS.filter(function (c) { return c.id === q.color; })[0] || {}).hex || q.color); lu.hidden = false; lu.retour = avant; lu.querySelector('.l-x').focus({ preventScroll: true }); var v = lu.querySelector('.vu'); if (v) v.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function finir() { if (!lu || lu.hidden) return false; lu.hidden = true; if (lu.retour && lu.retour.isConnected) lu.retour.focus({ preventScroll: true }); return true; }
  // avant tous les autres clics du jeu : lire une carte ne doit ni choisir, ni déplacer
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return; if (lu && !lu.hidden && e.target.closest('#lecteur')) { e.stopImmediatePropagation(); if (!e.target.closest('.l-c') || e.target.closest('.l-x')) finir(); return; }
    var b = e.target.closest('[data-lire]'); if (!b || (e.target.closest('button') && e.target.closest('button') !== b && !e.target.closest('button').dataset.lire)) return;
    e.stopImmediatePropagation(); e.preventDefault(); var a = b.dataset.lire.split('|'); lire(a[0], +a[1], a[2]);
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && finir()) { e.stopImmediatePropagation(); e.preventDefault(); } else if (e.key === 'Tab' && lu && !lu.hidden) { e.preventDefault(); lu.querySelector('.l-x').focus(); } }, true);
  F.eventail = {
    lire: lire,
    attr: function (loc, own, qui) { return ' data-lire="' + loc + '|' + own + '|' + qui + '"'; },
    lien: function (loc, own, qui) { return '<button type="button" class="lire"' + F.eventail.attr(loc, own, qui) + '>' + L('Voir la carte', 'See the card') + '</button>'; },
    bouton: function (loc, own, qui) { return '<button type="button" class="rbtn lire-r"' + F.eventail.attr(loc, own, qui) + '><b>' + F.ic('cards', 20) + '</b><span>' + (qui ? L('Lire la carte', 'Read card') : L('Lire les cartes', 'Read cards')) + '</span></button>'; },
    ouvrir: function (st, loc, own, gr, r, col, inerte) {
      if (lu && !lu.hidden) return;
      clearTimeout(fin); fin = 0; if (!el) { el = document.createElement('div'); el.id = 'eventail'; el.hidden = true; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
        el.addEventListener('mouseover', function (e) { var p = e.target.closest('.ev-p'); dedans = true; clearTimeout(fin); fin = 0; el.classList.add('on'); if (p) montrerCarte(p); });
        el.addEventListener('mouseleave', function () { dedans = false; cacherCarte(); F.eventail.fermer(); }); }
      el.classList.toggle('inerte', !!inerte);
      var k = [loc, own, gr.pw, st.phase, innerWidth, gr.list.map(function (u) { return (u.uid || 'L') + ':' + u.movesLeft + !!u.fought; }).join()].join('|'), neuf = k !== cle || el.hidden; if (k !== cle) { cle = k; peindre(st, loc, own, gr, col); }
      var w = +el.dataset.l, h = +el.dataset.h, x = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, r.left + r.width / 2)), bas = r.top - 14, sous = bas - h < 6; // pas la place au-dessus : il s'ouvre dessous
      el.style.left = x + 'px'; el.style.top = (sous ? Math.min(innerHeight - 8, r.bottom + 14 + h) : bas) + 'px'; el.style.setProperty('--ox', Math.round(r.left + r.width / 2 - x) + 'px'); el.style.setProperty('--oy', (sous ? -h : 40) + 'px');
      el.classList.toggle('fixe', F.animOn === false || matchMedia('(prefers-reduced-motion: reduce)').matches); el.hidden = false; if (neuf) { el.classList.remove('on', 'pret'); void el.offsetWidth; clearTimeout(ouvre); ouvre = setTimeout(function () { el.classList.add('pret'); }, 260 + liste.length * 18); } /* tant qu'il se déploie il laisse passer le clic vers la pile */ el.classList.add('on');
    },
    // au bord de la pile la souris hésite : il attend un instant avant de se refermer
    fermer: function (net) { if (!el || el.hidden) return; if (net) { dedans = false; cacherCarte(); clearTimeout(fin); fin = 0; el.hidden = true; el.classList.remove('on'); return; } if (fin || dedans) return; fin = setTimeout(function () { el.classList.remove('on'); fin = setTimeout(function () { fin = 0; el.hidden = true; }, 170); }, el.classList.contains('inerte') ? 90 : 320); }
  };
  ['wheel', 'pointerdown', 'mouseleave'].forEach(function (n) { document.documentElement.addEventListener(n, function (e) { if (n === 'pointerdown' && e.target.closest && e.target.closest('#eventail')) return; F.eventail.fermer(true); }, { passive: true, capture: n !== 'mouseleave' }); });
})();
