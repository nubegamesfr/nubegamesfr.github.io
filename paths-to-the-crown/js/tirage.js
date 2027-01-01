/* L'ordre de jeu tiré aux dés (1.0) : on montre des lancers déjà faits par le moteur (st.tirage), donc les mêmes chez tout le monde en ligne.
   m.k : le lancer montré (0 à n-1), n pour le résultat. Les deux langues vivent ici : L('français', 'anglais'). */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var vu = null;
  function liste(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + L(' et ', ' and ') + a[a.length - 1]; }
  function rang(i) { return EN ? (i + 1) + '<sup>' + (['st', 'nd', 'rd'][i] || 'th') + '</sup>' : (i + 1) + '<sup>' + (i ? 'e' : 'er') + '</sup>'; }
  function cle(st) { return 'fof-tirage-' + st.seed + '-' + st.t0; }
  function pause(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function qui(st, k) { return st.tirage[k].map(function (v, i) { return v ? i : -1; }).filter(function (i) { return i >= 0; }); }
  F.Tirage = {
    // une seule fois par partie et par onglet, pendant le premier tour de table
    aVoir: function (st) { if (!st.tirage || st.round !== 1 || vu === cle(st)) return false; try { if (sessionStorage.getItem(cle(st))) return false; } catch (e) {} return true; },
    // filet : si l'écran reste ouvert sans personne devant, la partie part quand même
    ouvert: function (st, m, fermer) { vu = cle(st); m.fermer = fermer; if (!F.DesJeu.pret()) { m.k = st.tirage.length; setTimeout(function () { fermer(m); }, 15000); } },
    scene: function (st, m, camps, rendre) {
      var n = st.tirage.length; function bout() { m.k = n; m.pret = true; rendre(); setTimeout(function () { m.fermer(m); }, 9000); }
      return { camps: camps, graine: st.t0 + '-ordre', secours: bout, jouer: async function (t, vivant) {
        while (F.enCharge && F.enCharge() && vivant()) await pause(200); if (!vivant()) return; try { sessionStorage.setItem(cle(st), '1'); } catch (e) {}
        for (var k = 0; k < n; k++) { m.k = k; if (k) m.pret = true; rendre(); await t.manche(qui(st, k).map(function (i) { return { id: i, valeur: st.tirage[k][i] }; })); if (!vivant()) return; await pause(k < n - 1 ? 1100 : 1500); if (!vivant()) return; }
        bout();
      } };
    },
    html: function (c, m) {
      var st = c.st, T = st.tirage, n = T.length, k = m.k, e = F.esc, nom = function (i) { return e(st.players[i].name); };
      var tete = '<div class="modal tirage' + (k < n ? ' roule' : '') + (m.pret ? ' pose' : '') + '"><h2>' + L('Qui commence ?', 'Who goes first?') + '</h2><p class="ti-dit" aria-live="polite">', bas = function (mot, p) { return '<div class="actions"><button type="button" class="btn' + p + '" data-close="1">' + mot + '</button></div></div>'; };
      if (k < n) return tete + (k ? L('Égalité : ' + liste(qui(st, k).map(nom)) + ' relancent.', 'A tie: ' + liste(qui(st, k).map(nom)) + ' roll again.') : L('Chacun lance un dé, le plus haut commence.', 'Everyone rolls a die, the highest goes first.')) + '</p><div class="des-ici"></div>' + bas(L('Passer', 'Skip'), '');
      return tete + L(nom(st.ordre[0]) + ' commence. Ensuite, du plus haut dé au plus bas.', nom(st.ordre[0]) + ' goes first, then from highest die to lowest.') + '</p><ol>' + st.ordre.map(function (i, r) {
        var p = st.players[i];
        return '<li' + (r ? '' : ' class="un"') + ' style="--c:' + c.color(i) + '"><img src="' + F.heroRond(p.leader) + '" alt=""><span class="ti-nom">' + F.Table.blason(c, i, 26) + '<b>' + e(p.name) + '</b></span><span class="ti-avant">' + T.map(function (l) { return l[i] ? '<i>' + l[i] + '</i>' : ''; }).join('') + '</span><span class="ti-rang">' + rang(r) + '</span></li>';
      }).join('') + '</ol>' + bas(L('Commencer la partie', 'Start the game'), ' primary');
    }
  };
})(window.FOF = window.FOF || {});
