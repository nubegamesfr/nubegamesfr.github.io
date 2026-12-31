/* Survol d'une pile : toutes ses unités s'ouvrent en éventail au-dessus d'elle, chacune avec son image, sa force et son nom.
   Rien ne se clique ici : le clic garde son effet sur la pile. Les deux langues sont dans ce fichier. */
(function () {
  'use strict';
  var F = window.FOF, el = null, cle = '', fin = 0;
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
    var l = gr.list.map(function (it) { return { it: it, f: force(st, it, loc) }; }).sort(function (a, b) { return !!b.it.leader - !!a.it.leader || b.f - a.f; }), h = '';
    var tel = innerWidth < 700, pas = tel ? 84 : 122, haut = tel ? 104 : 142, par = Math.max(3, Math.min(tel ? 4 : 6, Math.floor((innerWidth - 16) / pas))), rangs = Math.ceil(l.length / par);
    var i = 0; for (var r = 0; r < rangs; r++) { // les rangs restent équilibrés : 7 unités font 4 et 3
      var k = Math.ceil((l.length - i) / (rangs - r));
      for (var j = 0; j < k; j++, i++) { var o = l[i], it = o.it, d = j - (k - 1) / 2, nom = it.leader ? F.LEADERS[st.players[own].leader].name : F.unitDef(it.key).name, src = it.leader ? F.heroArt(st.players[own].leader) : F.unitArt(it.key), e = etat(st, it, own);
        h += '<div class="ev-p' + (it.leader || F.isElite(it.key) ? ' rond' : '') + (it.leader ? ' chef' : '') + (e ? ' las' : '') + '" style="--x:' + Math.round(d * pas) + 'px;--y:' + Math.round(-r * haut + d * d * (tel ? 4 : 5)) + 'px;--t:' + (i * 18) + 'ms"><i class="ev-m">' + (src ? '<img src="' + src + '" alt="">' : '') + '</i><b class="ev-f">' + o.f + '</b><span>' + F.esc(nom) + (e ? '<small>' + e + '</small>' : '') + '</span></div>'; }
    }
    el.innerHTML = h; el.style.setProperty('--pc', col); el.dataset.l = Math.min(par, Math.ceil(l.length / rangs)) * pas; el.dataset.h = rangs * haut;
  }
  F.eventail = {
    ouvrir: function (st, loc, own, gr, r, col) {
      clearTimeout(fin); fin = 0; if (!el) { el = document.createElement('div'); el.id = 'eventail'; el.hidden = true; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
      var k = [loc, own, gr.pw, st.phase, innerWidth, gr.list.map(function (u) { return (u.uid || 'L') + ':' + u.movesLeft + !!u.fought; }).join()].join('|'), neuf = k !== cle || el.hidden; if (k !== cle) { cle = k; peindre(st, loc, own, gr, col); }
      var w = +el.dataset.l, h = +el.dataset.h, x = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, r.left + r.width / 2)), bas = r.top - 14, sous = bas - h < 6; // pas la place au-dessus : il s'ouvre dessous
      el.style.left = x + 'px'; el.style.top = (sous ? Math.min(innerHeight - 8, r.bottom + 14 + h) : bas) + 'px'; el.style.setProperty('--ox', Math.round(r.left + r.width / 2 - x) + 'px'); el.style.setProperty('--oy', (sous ? -h : 40) + 'px');
      el.classList.toggle('fixe', F.animOn === false || matchMedia('(prefers-reduced-motion: reduce)').matches); el.hidden = false; if (neuf) { el.classList.remove('on'); void el.offsetWidth; } el.classList.add('on');
    },
    // au bord de la pile la souris hésite : il attend un instant avant de se refermer
    fermer: function (net) { if (!el || el.hidden) return; if (net) { clearTimeout(fin); fin = 0; el.hidden = true; el.classList.remove('on'); return; } if (fin) return; fin = setTimeout(function () { el.classList.remove('on'); fin = setTimeout(function () { fin = 0; el.hidden = true; }, 170); }, 90); }
  };
  ['wheel', 'pointerdown', 'mouseleave'].forEach(function (n) { document.documentElement.addEventListener(n, function () { F.eventail.fermer(true); }, { passive: true, capture: n !== 'mouseleave' }); });
})();
