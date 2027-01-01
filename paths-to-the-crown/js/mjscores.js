/* Paths to the Crown - la fin des mini-jeux : record personnel en haut, les cinq meilleurs de tous les joueurs dessous.
   À charger juste après minijeu.js et avant les jeux (mjchausse.js...). FR et EN dans ce fichier. Rien d'autre n'est modifié : ce module
   enveloppe chaque jeu au moment où il s'enregistre, regarde ses records passer, et pose l'écran de fin par-dessus le plateau.
   Jeux au score : Trésor, Maître maçon, Bouffon volant, Tir à l'arc (à égalité de points, la série la plus rapide passe devant).
   Jeux au temps (speedrun), un classement par niveau : Chausse-trapes, Moulin, La Tour. Leur chrono est affiché, et s'arrête en pause.
   Serveur : trois fonctions, fof_mj_classement (lire), fof_mj_noter (inscrire), fof_mj_oublier (retirer). Sans réseau, ou si elles n'existent
   pas encore, l'écran montre le record personnel et rien ne casse. Rien n'est envoyé tant que le joueur n'a pas choisi d'afficher son nom.
   Clés de l'appareil : fof-mj-rec (records, déjà là), fof-mj-chrono (temps d'une partie en cours), fof-mj-classement (numéro tiré au hasard et nom). */
(function (F) {
  'use strict';
  var M = F.Minijeux; if (!M || M.scores) return;
  var EN = (document.documentElement.lang || '').slice(0, 2) === 'en'; function L(f, e) { return EN ? e : f; }
  function s(n, un, des) { return nb(n) + ' ' + (n > 1 ? des : un); }
  function nb(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, EN ? ',' : '\u202f'); }
  function duree(ms) { var d = Math.floor(ms / 100), m = Math.floor(d / 600), x = Math.floor(d / 10) % 60; return m + ':' + ('0' + x).slice(-2) + L(',', '.') + d % 10; }
  function esc(x) { return F.esc ? F.esc(x) : String(x).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var NIV = { ecuyer: L('Écuyer', 'Squire'), chevalier: L('Chevalier', 'Knight'), seigneur: L('Seigneur', 'Lord') };
  /* fin : ce qui, dans le HTML du jeu, dit que la partie est finie ; attente : le temps de voir la fin sur le plateau ; rejouer : le bouton du jeu */
  var JEUX = {
    tresor: { rec: 'tresor-score', partie: 'tresor-partie', attente: 1100, dit: function (n) { return s(n, 'point', L('points', 'points')); } },
    macon: { rec: 'macon', fin: function (h) { return h.indexOf('mac-rejouer') > 0; }, attente: 1700, dit: function (n) { return s(n, L('étage', 'floor'), L('étages', 'floors')); } },
    bouffon: { rec: 'bouffon', fin: function (h) { return h.indexOf('bfn-rejouer') > 0; }, attente: 1400, dit: function (n) { return s(n, L('pas', 'pace'), L('pas', 'paces')); } },
    arc: { rec: 'arc-score', fin: function (h) { return h.indexOf('arc-rejouer') > 0; }, attente: 1300, dit: function (n) { return s(n, 'point', 'points'); } },
    chausse: { temps: true, fin: function (h) { return h.indexOf('chp-mode') < 0; }, attente: 900, perdu: L('Pris au piège : pas de temps cette fois.', 'Caught in a trap: no time this round.') },
    moulin: { temps: true, partie: 'moulin-partie', bilan: 'moulin-bilan', attente: 1300, perdu: L('Il faut gagner pour avoir un temps.', 'Only a win sets a time.') },
    tour: { temps: true, partie: 'tour2-partie', bilan: 'tour2-bilan', attente: 800, perdu: L('La tour tient encore : pas de temps cette fois.', 'The tower still stands: no time this round.') }
  };

  /* ---------- le joueur : un numéro au hasard et un nom, créés seulement s'il accepte ---------- */
  var moi = null, gardable = true;
  // relu avant chaque envoi : un nom retiré dans un autre onglet ne doit pas revenir
  function relire() { var m = null, t; try { t = localStorage.getItem('fof-mj-classement'); } catch (e) { gardable = false; } if (!gardable) return; try { m = JSON.parse(t); } catch (e) {} moi = m && /^[0-9a-f]{32}$/.test(m.n) && typeof m.nom === 'string' ? m : null; }
  relire();
  function garderMoi(m) { moi = m; try { if (m) localStorage.setItem('fof-mj-classement', JSON.stringify(m)); else localStorage.removeItem('fof-mj-classement'); } catch (e) { gardable = false; } }
  function numero() { var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function rpc(f, x) {
    if (!F.sbReq || (F.onlineEnabled && !F.onlineEnabled()) || navigator.onLine === false) return Promise.reject(new Error('pas de serveur'));
    return Promise.race([F.sbReq('POST', 'rpc/' + f, x), new Promise(function (_, non) { setTimeout(function () { non(new Error('trop long')); }, 8000); })]);
  }
  function enfant() { return !!(F.Acces && F.Acces.tranche && F.Acces.tranche() && !F.Acces.peut('ligne')); }   // moins de 13 ans : il lit le classement, son nom n'y va jamais
  function permis() { return !F.Acces || !F.Acces.peut || F.Acces.peut('ligne'); }   // âge inconnu, ou réponse de plus d'un an : rien ne part avant la question
  function nomPermis(n) { return n.length >= 2 && n.length <= 16 && /[^\d\s.'’-]/.test(n) && !/[<>"`&\\@\/:]/.test(n) && !(F.filtrerMessage && F.filtrerMessage(n) !== n); }

  /* ---------- l'écran de fin ---------- */
  function habiller(id, creer, api0) {
    var J = JEUX[id]; if (!J) return creer(api0);
    var api = Object.create(api0), fin = null, montre = null, chrono = J.temps && id !== 'chausse' || id === 'arc' ? api0.chrono() : null, faux = false, donne = '', inst;

    function sauver() { if (!chrono || id === 'arc') return; var c = api0.lire('chrono', {}); if (chrono.marche && !faux) c[id] = Math.round(chrono.ms()); else delete c[id]; api0.ecrire('chrono', c); }
    function tableau(n) { return J.temps ? id + '-' + n : id; }
    function finir(x) {   // x : n (niveau), v (score ou ms, null si rien ne compte), ms, rec (record battu), best
      if (chrono) { chrono.arreter(); sauver(); }
      fin = x; fin.t = tableau(x.n); fin.vu = false; clearTimeout(montre);
      montre = setTimeout(function () { if (fin !== x) return; fin.vu = true; demander(x); if (api0.visible()) api0.rendre(); }, J.attente);
    }
    function effacer() { clearTimeout(montre); fin = null; }

    // les records passent par ici : c'est la fin d'une partie au score, ou d'un pré traversé
    api.record = function (cle, v, petit) {
      var m = id === 'chausse' && /^chausse\d-(.+)$/.exec(cle); if (cle !== J.rec && !m) return api0.record(cle, v, petit);
      if (m && v % 1) v = Math.round(v); var vieux = api0.meilleur(cle), r = api0.record(cle, v, petit), ms = null;
      if (id === 'arc') {
        ms = chrono.marche && !faux ? Math.round(chrono.ms()) : null; var a = api0.lire('chrono', {}), b = vieux === v ? a['arc-record'] : undefined;
        if (r || (vieux === v && ms !== null && (b === undefined || ms < b))) { if (ms === null) delete a['arc-record']; else a['arc-record'] = ms; api0.ecrire('chrono', a); if (!r) r = true; }
      }
      finir({ n: m ? m[1] : null, v: v, ms: ms, rec: r, best: api0.meilleur(cle) }); return r;
    };
    api.ecrire = function (cle, v) {
      if (cle === J.bilan) {   // Moulin et La Tour : le compte des victoires vient de bouger
        var avant = api0.lire(cle, {}), n = Object.keys(v).filter(function (k) { return JSON.stringify(v[k]) !== JSON.stringify(avant[k]); })[0]; api0.ecrire(cle, v);
        if (n) { var g = v[n][0] > ((avant[n] || [0])[0] || 0), t = g && !faux && chrono.marche ? Math.round(chrono.ms()) : null, r = t !== null && api0.record('temps-' + id + '-' + n, t, true); finir({ n: n, v: t, rec: r, gagne: g, best: api0.meilleur('temps-' + id + '-' + n) }); }
        return;
      }
      api0.ecrire(cle, v);
      if (cle === J.partie && v) { if (fin) effacer(); if (chrono) suivre(v); }
    };
    // le chrono part quand les cartes sont données (La Tour) ou au premier pion posé (Moulin) ; il continue si la partie est retrouvée
    function suivre(v) {
      if (id === 'tour') { var d = v.t.join() + '/' + v.p.join(); if (d !== donne && !v.h.length) { faux = false; chrono.demarrer(); } donne = d; }
      if (id === 'moulin') { var vide = v.s.aPoser[1] === 9 && !v.a; if (vide) { faux = false; chrono.remise(); } else if (!chrono.marche && !faux) chrono.demarrer(); }
      sauver();
    }
    if (chrono && id !== 'arc') {
      var p = api0.lire(J.partie, null), t0 = api0.lire('chrono', {})[id], entamee = id === 'tour' ? !!(p && p.t && p.p) : !!(p && p.s && p.s.aPoser && p.s.aPoser[1] < 9);
      if (entamee) { if (id === 'tour') donne = p.t.join() + '/' + p.p.join(); if (t0 >= 0) { chrono.demarrer(); chrono.ecoule = t0; } else faux = true; }
    }
    inst = creer(api);

    /* ---------- lire et inscrire ---------- */
    function aInscrire(x) { var b = x.best; return b === undefined || b === null || !b ? null : Math.round(b); }
    function demander(x, apres) {
      var v = aInscrire(x), q; x.etat = 'attend'; if (!apres) relire();
      if (moi && permis() && F.Acces && F.Acces.nomSur) { var ns = F.Acces.nomSur(moi.nom); if (ns !== moi.nom) garderMoi({ n: moi.n, nom: ns }); }   // 13 et 14 ans : jamais un nom libre
      if (moi && v !== null && permis()) q = rpc('fof_mj_noter', { p_joueur: moi.n, p_nom: moi.nom, p_jeu: x.t, p_valeur: v, p_ms: id === 'arc' ? api0.lire('chrono', {})['arc-record'] || null : null }).then(function (r) { if (r && r.refus && !apres) return rpc('fof_mj_classement', { p_jeu: x.t, p_joueur: moi ? moi.n : null }); return r; });
      else q = rpc('fof_mj_classement', { p_jeu: x.t, p_joueur: moi ? moi.n : null });
      return q.then(function (r) { if (r && Array.isArray(r.top)) { x.c = r; x.etat = 'la'; x.mot = ''; } else { x.etat = x.c ? 'la' : 'non'; x.mot = apres && r ? r.refus : ''; } }, function () { x.etat = x.c ? 'la' : 'non'; x.mot = apres ? 'reseau' : ''; }).then(function () { if (x.forme && !apres) return; if (x.mot === '' && apres) x.forme = false; peindre(x); });
    }
    // ne change que l'écran de fin, jamais le plateau dessous
    function peindre(x) { if (fin !== x || !x.vu || x.cache) return; var e = document.querySelector('#minijeu .mjs-fin,.mj-zone .mjs-fin'); if (!e || e.dataset.mjs !== id) return; var foyer = e.contains(document.activeElement) && document.activeElement.className; e.innerHTML = dedans(x); if (foyer && !e.contains(document.activeElement)) { var f = e.querySelector('input,select') || e.querySelector('.mjs-rejouer'); if (f) f.focus({ preventScroll: true }); } }

    function ligne(r, rang, x) { return '<li' + (r.moi ? ' class="moi"' : '') + '><i>' + rang + '</i><b>' + esc(r.nom) + '</b><span>' + (J.temps ? duree(r.v) : nb(r.v)) + (id === 'arc' && r.ms ? ' <small>' + duree(r.ms) + '</small>' : '') + '</span></li>'; }
    function dedans(x) {
      var b = aInscrire(x), h = '<div class="mjs-haut' + (x.rec ? ' neuf' : '') + '"><p>' + (x.rec ? L('Nouveau record personnel', 'New personal best') : L('Record personnel', 'Personal best')) + '</p><strong>' + (b === null ? L('Aucun', 'None yet') : J.temps ? duree(b) : J.dit(b)) + '</strong>' +
        (x.rec ? '' : '<p class="mjs-ici">' + (x.v === null ? x.gagne || (!J.perdu) ? L('Partie gagnée, mais commencée sans chrono.', 'You won, but this game started without a clock.') : J.perdu : L('Cette partie : ', 'This round: ') + (J.temps ? duree(x.v) : J.dit(x.v))) + '</p>') + '</div>';
      if (x.forme) return h + forme(x);
      h += '<div class="mjs-liste"><h3>' + (J.temps ? 'Speedrun, ' + (NIV[x.n] || '') : L('Les meilleurs de tous les temps', 'All-time best')) + '</h3><ol class="mjs-top">';
      var c = x.c, top = c ? c.top : [], i;
      if (x.etat === 'non') h += '<li class="mjs-mot">' + (navigator.onLine === false ? L('Pas de connexion : seul votre record est affiché.', 'You are offline: only your own best is shown.') : L('Le classement ne répond pas. Votre record est gardé.', 'The ranking is not answering. Your best is saved.')) + '</li>';
      else for (i = 0; i < 5; i++) h += top[i] ? ligne(top[i], i + 1, x) : '<li class="vide"><i>' + (i + 1) + '</i><b>' + (c && !i ? L('La place est libre', 'This spot is open') : '') + '</b><span>-</span></li>';
      h += '</ol>'; var dehors = c && c.rang > 5;
      if (dehors) h += '<ol class="mjs-top mjs-loin">' + ligne({ nom: moi ? moi.nom : '', v: c.v, ms: c.ms, moi: true }, nb(c.rang), x) + '</ol>';
      h += '</div><div class="mjs-bas"><button type="button" class="mjs-rejouer">' + L('Rejouer', 'Play again') + '</button><span>' +
        (x.etat === 'la' && enfant() && moi ? '<button type="button" class="mjs-nom mjs-retirer">' + L('Retirer mon nom', 'Remove my name') + '</button>' + (x.mot ? '<span class="mjs-err" role="alert">' + L('Le classement ne répond pas. Réessayez plus tard.', 'The ranking is not answering. Try again later.') + '</span>' : '') : x.etat === 'la' && !enfant() && (moi || b !== null) ? '<button type="button" class="mjs-nom">' + (moi ? L('Mon nom', 'My name') : L('Afficher mon nom', 'Show my name')) + '</button>' : '') +
        '<button type="button" class="mjs-voir">' + L('Le plateau', 'The board') + '</button></span></div>';
      return h;
    }
    function forme(x) {
      var nom = x.nom !== undefined ? x.nom : moi ? moi.nom : lireNom(), M = { nom: L('Ce nom ne convient pas : 2 à 16 caractères, avec des lettres.', 'That name won’t do: 2 to 16 characters, with letters.'), doucement: L('Trop d’envois à la fois. Attendez une minute.', 'Too many at once. Wait a minute.'), reseau: L('Le classement ne répond pas. Réessayez plus tard.', 'The ranking is not answering. Try again later.'), bloque: L('Ce nom a été retiré du classement.', 'This name was removed from the ranking.'), invalide: L('Ce score n’a pas pu être inscrit.', 'This score could not be added.') };
      return '<div class="mjs-forme"><label>' + L('Votre nom', 'Your name') + (F.Acces && F.Acces.champNom ? F.Acces.champNom(nom, 'class="mjs-champ"') : '<input maxlength="16" autocomplete="nickname" class="mjs-champ" value="' + esc(nom) + '">') + '</label>' +
        '<p>' + L('Tous les joueurs verront ce nom et vos meilleurs scores. Vous pouvez les retirer ici quand vous voulez.', 'Every player will see this name and your best scores. You can remove them here at any time.') + ' <a href="' + L('/confidentialite.html', '/en/privacy.html') + '" target="_blank" rel="noopener">' + L('En savoir plus', 'Learn more') + '</a></p>' +
        '<p class="mjs-err" role="alert">' + (x.mot ? M[x.mot] || M.reseau : '') + '</p><div class="mjs-bas"><button type="button" class="mjs-oui">' + L('Afficher mon nom', 'Show my name') + '</button><span>' + (moi ? '<button type="button" class="mjs-retirer">' + L('Retirer mon nom', 'Remove my name') + '</button>' : '') + '<button type="button" class="mjs-non">' + L('Retour', 'Back') + '</button></span></div></div>';
    }
    function lireNom() { var n = ''; try { n = localStorage.getItem('fof-name') || ''; } catch (e) {} return n.slice(0, 16); }
    function ouvrirForme(x) { var ok = function () { x.forme = true; x.mot = ''; x.nom = undefined; peindre(x); var f = document.querySelector('.mjs-forme :is(input,select)'); if (f) f.focus({ preventScroll: true }); }; if (F.Acces && F.Acces.enLigne) F.Acces.enLigne(ok, function () { peindre(x); }); else ok(); }
    function inscrire(x) {
      var f = document.querySelector('.mjs-forme :is(input,select)'), n = f ? f.value.replace(/\s+/g, ' ').trim() : ''; x.nom = n; if (!nomPermis(n)) { x.mot = 'nom'; return peindre(x); }
      var avant = moi; if (aInscrire(x) === null) { garderMoi({ n: moi.n, nom: n }); x.forme = false; return peindre(x); }   // un nouveau nom, sans score ici : il partira avec le prochain
      garderMoi({ n: moi ? moi.n : numero(), nom: n }); demander(x, true).then(function () { if (x.mot) garderMoi(avant); });
    }
    function retirer(x) { if (!moi) { x.forme = false; return demander(x); } var n = moi.n; x.mot = ''; rpc('fof_mj_oublier', { p_joueur: n }).then(function (r) { if (typeof r !== 'number') throw 0; garderMoi(null); x.c = null; x.forme = false; return demander(x); }).catch(function () { x.mot = 'reseau'; peindre(x); }); }
    function rejouer() {   // le vrai bouton du jeu, sous l'écran de fin
      var b = document.querySelector('.mj-zone .arc-rejouer,.mj-zone .bfn-rejouer,.mj-zone .mac-rejouer') || document.querySelector('.mj-zone .mlp-pied .mj-neuf'); if (!b) return false;
      effacer(); if (id === 'arc') chrono.remise(); var r = inst.clic({ target: b, preventDefault: function () {}, stopPropagation: function () {} }), p = document.querySelector('.mj-zone .mlp-plateau'); Promise.resolve().then(function () { p = document.querySelector('.mj-zone .mlp-plateau'); if (p && p.tabIndex >= 0) p.focus({ preventScroll: true }); }); return r;
    }

    /* ---------- le jeu enveloppé : même contrat, avec l'écran de fin et le chrono en plus ---------- */
    var w = {}; Object.keys(inst).forEach(function (k) { w[k] = typeof inst[k] === 'function' ? function () { return inst[k].apply(inst, arguments); } : inst[k]; });
    w.html = function () {
      var h = inst.html();
      if (J.fin) { var f = J.fin(h); if (f && !fin) finir({ n: id === 'chausse' ? api0.lire('chausse-niveau', 'ecuyer') : null, v: J.temps ? null : 0, rec: false, best: undefined }); if (!f && fin) effacer(); }
      if (fin && fin.best === undefined) fin.best = id === 'chausse' ? meilleurPre(fin.n) : api0.meilleur(J.rec);
      if (J.temps && w.temps) h = h.replace('<select class="mj-niveau"', '<span class="mj-temps mjs-chrono" role="timer" aria-label="' + L('Chrono', 'Clock') + '"><b>' + api0.duree(w.temps()) + '</b></span><select class="mj-niveau"');
      if (fin && fin.vu) h = fin.cache ? h.replace('<div class="mlp-pied">', '<button type="button" class="mjs-revenir">' + L('Classement', 'Ranking') + '</button><div class="mlp-pied">') : h.replace('<p class="mlp-etat', '<div class="mjs-fin" data-mjs="' + id + '">' + dedans(fin) + '</div><p class="mlp-etat');
      return h;
    };
    function meilleurPre(n) { return api0.meilleur('chausse8-' + n); }   // chausse7 : les anciens prés, plus petits
    if (chrono && id !== 'arc') {
      w.temps = function () { return fin && fin.v !== null && J.temps ? fin.v : chrono.ms(); };
      w.pause = function () { chrono.pause(); sauver(); if (inst.pause) inst.pause(); };
      w.reprise = function () { chrono.reprise(); if (inst.reprise) inst.reprise(); };
    }
    function dansFin(e) { return e && e.target && e.target.closest && e.target.closest('.mjs-fin,.mjs-revenir'); }
    w.clic = function (e) {
      var f = dansFin(e);
      if (f && fin) {
        var q = function (c) { return e.target.closest(c); }, x = fin;
        if (q('.mjs-rejouer')) return rejouer(); if (q('.mjs-voir')) { x.cache = true; return true; } if (q('.mjs-revenir')) { x.cache = false; return true; }
        if (q('.mjs-retirer')) retirer(x); else if (q('.mjs-nom')) ouvrirForme(x); else if (q('.mjs-oui')) inscrire(x); else if (q('.mjs-non')) { x.forme = false; x.mot = ''; peindre(x); } return false;
      }
      return fin && !fin.vu && !(e.target.closest('.trp-annuler')) ? false : inst.clic(e);
    };
    // entre la fin et l'écran, les touchers de trop ne relancent pas la partie
    ['appui', 'relache', 'survol', 'clicDroit'].forEach(function (k) { if (inst[k]) w[k] = function (e) { if (fin || dansFin(e)) return false; if (k === 'appui') tireur(e.target.closest('.mlp-arc')); return inst[k](e); }; });
    if (inst.touche) w.touche = function (e) { if (fin) return id === 'tresor' && fin.cache ? inst.touche(e) : false; if (e.key === ' ' || e.key === 'Enter') tireur(document.activeElement && document.activeElement.classList.contains('mlp-arc')); return inst.touche(e); };
    if (inst.change) w.change = function (e) { return dansFin(e) ? false : inst.change(e); };
    // Tir à l'arc : la série est chronométrée à partir du premier arc bandé
    function tireur(oui) { if (id !== 'arc' || !oui || chrono.marche || fin) return; var p = api0.lire('arc-partie', null); faux = !!(p && p.f && p.f.length); chrono.demarrer(); }
    if (id === 'arc') { var pa = inst.pause, re = inst.reprise; w.pause = function () { chrono.pause(); if (pa) pa.call(inst); }; w.reprise = function () { chrono.reprise(); if (re) re.call(inst); }; }
    return w;
  }
  // Entrée dans le champ du nom, et rien de ce qui s'y tape ne va au jeu
  document.addEventListener('keydown', function (e) { var c = e.target.closest && e.target.closest('.mjs-forme :is(input,select)'); if (!c) return; if (e.key === 'Enter') { e.preventDefault(); var b = document.querySelector('.mjs-oui'); if (b) b.click(); } if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); }, true);

  var avant = M.enregistrer;
  M.enregistrer = function (def) { var c = def.creer; def.creer = function (api) { return habiller(def.id, c, api); }; return avant(def); };
  M.scores = { jeux: JEUX, duree: duree };
})(window.FOF = window.FOF || {});
