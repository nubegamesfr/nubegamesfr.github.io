/* Les dés en 3D (des3d.js) branchés sur les combats et sur l'ordre de jeu (1.0).
   Le moteur a déjà tiré toutes les valeurs : ici on les montre, tour par tour. L'état affiché vit dans la fenêtre (modal) :
     m.f  le lancer en cours    m.roule  les dés de ce lancer roulent    m.fini  heure où le dernier est posé
   Une seule table à la fois. suivre() est appelé après chaque rendu et remet l'assiette dans la case .des-ici, où qu'elle soit :
   la mise en page du combat (combat() plus bas et la fin de aide-jeu.css) peut donc changer sans toucher au reste.
   Les deux langues vivent ici : L('français', 'anglais'). */
(function (F) {
  'use strict';
  var EN = document.documentElement.lang === 'en'; function L(f, e) { return EN ? e : f; }
  var ici = null, prete = 0;   // ici : { m, t, mort }
  function pause(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function qualite() { var q = F.Graphismes && F.Graphismes.niveau ? F.Graphismes.niveau() : F.p3d ? F.qualiteChoisie() || 'normal' : 'potato'; return q; }
  function finir() { if (!ici) return; ici.mort = true; if (ici.t) ici.t.fermer(); ici = null; }
  var D = F.DesJeu = {
    pret: function () { return !!(F.Des && F.Des.ouvrir); },
    // m : la fenêtre ; camps, graine ; jouer(t, vivant) déroule les lancers
    suivre: function (m, o) {
      if (!m || !D.pret()) { finir(); if (!prete && D.pret() && !(F.enCharge && F.enCharge())) { prete = 1; setTimeout(function () { if (!ici) F.Des.preparer(qualite()).catch(function () {}); }, 6000); } return; }
      var e = document.querySelector('#modal .des-ici');
      if (ici && ici.m === m) { if (ici.t && e) ici.t.poser(e); return; }
      finir(); if (!e) return; prete = 1;
      var moi = ici = { m: m, t: null, mort: false }, s = o();
      F.Des.ouvrir(e, { camps: s.camps, graine: s.graine, qualite: qualite(), reduit: F.animOn === false || !!m.fini || undefined }).then(function (t) {
        if (moi.mort) return t.fermer(); moi.t = t; var x = document.querySelector('#modal .des-ici'); if (x) t.poser(x);
        return s.jouer(t, function () { return !moi.mort; });
      }).catch(function (x) { if (window.console) console.error('dés', x); if (!moi.mort) s.secours(); });
    },
    // les lancers d'un combat ; fr : combatFrames(c)
    combat: function (m, fr, camps, graine, vite, dire) {
      return { camps: camps, graine: graine, secours: function () { m.f = fr.length - 1; m.roule = false; m.fini = m.fini || Date.now(); dire('fin'); },
        jouer: async function (t, vivant) {
          for (var i = 0; i < fr.length; i++) {
            var f = fr[i], l = []; if (f.moved !== 'd') l.push({ id: camps[0].id, valeur: f.a }); if (f.moved !== 'a') l.push({ id: camps[1].id, valeur: f.d });
            if (!m.fini) { m.f = i; m.roule = true; dire('roule'); }
            var fin = t.manche(l); if (vite) setTimeout(function () { if (vivant()) l.forEach(function (x) { t.lancer(x.id); }); }, 350);
            await fin; if (!vivant()) return;
            if (m.fini) continue;
            m.roule = false; if (i === fr.length - 1) { m.fini = Date.now(); dire('fin'); } else { dire('pose'); await pause(vite ? 700 : 1300); if (!vivant()) return; }
          }
        } };
    },
    // la fenêtre du combat : x = { titre, a, d, fr, c, m, cote(camp, valeur), verdict, suite }
    html: function (x) {
      var m = x.m, n = x.fr.length, i = Math.min(m.f || 0, n - 1), f = x.fr[i], fin = !!m.fini, r = !fin && m.roule !== false, w = !r && !fin && f.wait, e = F.esc;
      var mot = w ? (w.side === 'both' ? L('Égalité ! On relance.', 'A tie! Roll again.') : w.egal ? L('Égalité ! ' + e(w.nom) + ' relance son dé.', 'A tie! ' + e(w.nom) + ' rolls again.') : L('Prêtresse : ' + e(w.nom) + ' relance son dé.', 'Priestess: ' + e(w.nom) + ' rolls again.')) : '';
      var cl = (fin ? (x.c.win ? 'awin' : 'dwin') : 'pending') + (i || fin || !r ? ' pose' : '');
      if (F.Combat && x.vu) {   // 1.0.1 : la fenêtre peinte (combat.js). Le total de chacun n'apparaît que quand son dé est posé
        var v = x.vu; v.A.total = r && f.moved !== 'd' ? null : v.A.force + f.a; v.D.total = r && f.moved !== 'a' ? null : v.D.force + f.d;
        return '<div class="modal battle cbm ' + cl + '">' + F.Combat.html({ titre: x.titre, biome: v.bio, nomBiome: v.nomBio, A: v.A, D: v.D, fini: fin, gagne: fin ? (x.c.win ? 0 : 1) : null, verdict: fin ? x.verdict : '', bas: fin ? x.suite : '<p class="des-dit">' + mot + '</p>' }) + '</div>';
      }
      return '<div class="modal battle des3 ' + cl + '"><h2>' + x.titre + '</h2><div class="duel">' + x.cote('a', r && f.moved !== 'd' ? 0 : f.a) + '<div class="des-mil"><div class="des-ici"></div>' +
        (fin ? '<div class="verdict">' + x.verdict + '</div>' + x.suite : '<p class="des-dit" aria-live="polite">' + mot + '</p>') + '</div>' + x.cote('d', r && f.moved !== 'a' ? 0 : f.d) + '</div>' + '</div>';
    }
  };
})(window.FOF = window.FOF || {});
