/* Les blasons dans la partie : qui a lequel, images toutes prêtes, étendards, envoi aux autres joueurs en ligne.
   Un blason ne fait jamais partie des règles ni de l'état : il voyage dans le siège (seats[].blason) et peut manquer sans rien casser. */
(function (F) {
  'use strict';
  var B = F.Blason, pret = false, lus = {}, images = {}, MAX = 3000;
  // sans blason choisi (ordinateur, ancienne page, refus du serveur) : un modèle par couleur de joueur
  var SECOURS = {};
  [['crimson', 2], ['azure', 0], ['emerald', 10], ['gold', 3], ['violet', 9], ['teal', 6]].forEach(function (x) { SECOURS[x[0]] = B.ecrire(B.MODELES[x[1]]); });
  function montre() { try { return localStorage.getItem('fof-dessins') !== '0'; } catch (e) { return true; } }
  function mien() { try { var t = localStorage.getItem('fof-blason'); return B.lire(t) ? t : null; } catch (e) { return null; } }
  // texte du blason d'un joueur ; moi : c'est le mien, je vois toujours mon dessin
  function texte(t, couleur, moi) { if (!t || !lire(t)) return SECOURS[couleur] || SECOURS.crimson; return moi || montre() ? t : t.slice(0, 8); }
  function lire(t) { if (!(t in lus)) lus[t] = B.lire(t); return lus[t]; }
  function pour(pid) {
    var st = F.currentState && F.currentState(), p = st && st.players[pid]; if (!p) return SECOURS.crimson;
    var net = F.currentNet && F.currentNet();
    if (net && net.row) { var s = net.row.seats.filter(function (x) { return x.color === p.color; })[0]; var moi = s && s.cid === net.cid; return texte(s && s.blason || (moi ? mien() : null), p.color, moi); }
    return texte(pid === 0 && !p.bot ? mien() : null, p.color, true);
  }
  function image(t, hex, px) {
    if (!pret) return ''; var cle = t + hex + px; if (images[cle]) return images[cle];
    var c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * 131 / 116); B.rendre(c, lire(t), hex, px < 150); return images[cle] = c.toDataURL();
  }
  function html(t, hex, l) { var u = image(t, hex, Math.round(l * 2.5)); return u ? '<img class="blason" width="' + l + '" height="' + Math.round(l * 1.13) + '" src="' + u + '" alt="">' : ''; }

  /* ---------- en ligne ---------- */
  // un dessin trop lourd est simplifié (pixels doublés, puis quadruplés), puis laissé de côté
  function alleger(t, max) {
    if (t.length <= max) return t; var b = B.lire(t); if (!b || !b.d) return t.slice(0, 8);
    for (var k = 2; k <= 4; k *= 2) { var d = new Uint8Array(b.d.length); for (var i = 0; i < d.length; i++) { var x = i % 160, y = (i - x) / 160; d[i] = b.d[(y - y % k) * 160 + x - x % k]; } var r = B.ecrire({ e: b.e, p: b.p, a: b.a, b: b.b, s: b.s, n: b.n, c: b.c, d: d }); if (r.length <= max) return r; }
    return t.slice(0, 8);
  }
  // toujours à part, après être entré dans le salon : si le serveur refuse, la partie continue avec un blason tout prêt
  function envoyer(r) {
    var t = mien(); if (!t || !r || r.blasonRefuse) return Promise.resolve(false); t = alleger(t, MAX);
    function essai(x) {
      return r.mutate(function (row) { var s = row.seats[r.seatIndex()]; if (!s || row.status !== 'lobby' || s.blason === x) return null; s.blason = x; return { seats: row.seats }; }).then(function () {
        var s = r.row.seats[r.seatIndex()]; if (r.row.status !== 'lobby' || (s && s.blason === x)) return true;
        if (x.length > 8) return essai(x.slice(0, 8)); r.blasonRefuse = true; return false;
      });
    }
    return essai(t).catch(function (e) { if (window.console) console.warn('Blason non envoyé', e && e.message); return false; });
  }
  // retire d'une écriture de sièges ce qu'un serveur strict pourrait refuser : d'abord les dessins, puis les blasons
  function reduire(seats) {
    var gros = seats.some(function (s) { return s.blason && s.blason.length > 8; }); if (!gros && !seats.some(function (s) { return s.blason; })) return null;
    return seats.map(function (s) { var o = {}; for (var k in s) if (k !== 'blason' || gros) o[k] = k === 'blason' ? String(s[k]).slice(0, 8) : s[k]; return o; });
  }

  /* ---------- étendard : toile à la couleur du joueur, blason dessus (table 3D) ---------- */
  function etendard(c, pid, hex) {
    var g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h); g.fillStyle = hex; g.fillRect(0, 0, w, h); var o = g.createLinearGradient(0, 0, w, 0); [[0, .22], [.25, 0], [.5, .14], [.75, 0], [1, .2]].forEach(function (q) { o.addColorStop(q[0], 'rgba(23,16,43,' + q[1] + ')'); }); g.fillStyle = o; g.fillRect(0, 0, w, h);
    if (!pret) return; var e = document.createElement('canvas'); e.width = Math.round(w * .92); e.height = Math.round(e.width * 131 / 116); B.rendre(e, lire(pour(pid)), '#ffe9d2', true); g.drawImage(e, w * .04, h * .07);
  }
  F.Blasons = { pour: pour, texte: texte, mien: mien, image: image, html: html, envoyer: envoyer, reduire: reduire, alleger: alleger, etendard: etendard, montre: montre, get pret() { return pret; },
    montrer: function (oui) { try { localStorage.setItem('fof-dessins', oui ? '1' : '0'); } catch (e) {} F.Blasons.change(); },
    change: function () { if (F.Plateau && F.Plateau.blasons) F.Plateau.blasons(); if (F.rerender) F.rerender(); } };
  B.quandPret(function () { pret = true; F.Blasons.change(); if (F.surBlasons) F.surBlasons(); });
})(window.FOF = window.FOF || {});
