/* Paths to the Crown - la fenêtre des mini-jeux (v1.9.36), séparée de la chronique, pendant le tour des autres.
   Ce fichier est l'hôte : une rangée d'onglets, le jeu actif dessous. Chaque jeu vit dans son propre
   fichier (mjchausse.js, mjmoulin.js…) et s'enregistre avec FOF.Minijeux.enregistrer(def).

   Contrat d'un jeu :
     def = { id, nom, ic (nom d'icône FOF.ic), creer: function (api) { return instance; } }
     instance.html()            -> le HTML du jeu (en-tête compris), redessiné à chaque action
     instance.clic(e)           -> true s'il faut redessiner (idem clicDroit, change, touche)
     instance.temps()           -> facultatif : ms écoulées, affichées dans .mj-temps b chaque seconde
     instance.pause() / reprise() -> facultatif : appelés quand le jeu est caché ou montré
     instance.encours()         -> facultatif (jeux d'adresse) : vrai si une partie court ; un compte à rebours précède alors la reprise
   Pause : l'hôte fige le jeu (api.visible() devient faux, api.montre() reste vrai : on peut encore le dessiner).
     Quand vient le tour du joueur, il se met en pause et un grand panneau le dit (appel-tour.js). S'il choisit de finir,
     le jeu reprend après un compte à rebours, et un bandeau reste en bas de la fenêtre pour y aller.
   Fin d'une partie : chaque jeu appelle api.finie(id, { score, ... }) ; l'hôte envoie sur document l'événement
     'fof-minijeu-fini', detail = { jeu, score, ms (temps hors pause), record, ... }. Rien d'autre ne l'écoute ici.
   Les jeux ne lisent ni ne modifient l'état de la partie. Leurs parties en cours restent en mémoire
   le temps de la session ; seuls les records et le dernier jeu choisi vont dans le navigateur. */
(function (FOF) {
  'use strict';
  var defs = [], inst = {}, actif = null, root = null, visible = false, tic = null, aide = false, fen = null, permis = false, voulu = false, commence = false;
  var gele = '', tour = false, reporte = false, barre = null, voile = null, guet = null, rebours = null, depuis = 0, en = document.documentElement.lang === 'en';   // gele : '', 'pause', 'fenetre', 'aide', 'compte', 'tour'
  function L(f, e) { return en ? e : f; }
  try { actif = localStorage.getItem('fof-mj-actif'); } catch (e) {}

  var api = {
    duree: function (ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); },
    son: function (n) { if (FOF.sfx) FOF.sfx(n); },
    lire: function (cle, defaut) { try { var v = JSON.parse(localStorage.getItem('fof-mj-' + cle)); return v === null ? defaut : v; } catch (e) { return defaut; } },
    ecrire: function (cle, v) { try { localStorage.setItem('fof-mj-' + cle, JSON.stringify(v)); } catch (e) {} },
    // record : garde la meilleure valeur (plus petite si petitMieux) ; renvoie true si battu
    record: function (cle, v, petitMieux) {
      var r = api.lire('rec', {}), old = r[cle];
      if (old === undefined || (petitMieux ? v < old : v > old)) { r[cle] = v; api.ecrire('rec', r); return true; }
      return false;
    },
    meilleur: function (cle) { return api.lire('rec', {})[cle]; },
    rendre: function () { rendre(); },
    visible: function () { return visible && !gele; },
    montre: function () { return visible; },
    debut: function (id) { duree[id] = 0; if (id === actif && depuis) depuis = Date.now(); },
    finie: function (id, d) {
      var ms = (duree[id] || 0) + (id === actif && depuis ? Date.now() - depuis : 0); duree[id] = 0; if (depuis) depuis = Date.now();
      var q = { jeu: id, ms: ms }; Object.keys(d || {}).forEach(function (k) { q[k] = d[k]; });
      try { document.dispatchEvent(new CustomEvent('fof-minijeu-fini', { detail: q })); } catch (e) {}
    },
    // chronomètre qui ne tourne que lorsque le jeu est montré (pause / reprise gérées par l'hôte)
    chrono: function () {
      var c = { ecoule: 0, depuis: 0, marche: false };
      c.demarrer = function () { c.ecoule = 0; c.marche = true; c.depuis = visible && !gele ? Date.now() : 0; };
      c.arreter = function () { c.pause(); c.marche = false; };
      c.pause = function () { if (c.depuis) { c.ecoule += Date.now() - c.depuis; c.depuis = 0; } };
      c.reprise = function () { if (c.marche && !c.depuis) c.depuis = Date.now(); };
      c.ms = function () { return c.ecoule + (c.depuis ? Date.now() - c.depuis : 0); };
      c.remise = function () { c.ecoule = 0; c.depuis = 0; c.marche = false; };
      return c;
    }
  };

  /* ---------- marche, pause, reprise ---------- */
  var duree = api.lire('duree', {});
  function marche(j) { if (j && j.reprise) j.reprise(); if (!depuis) depuis = Date.now(); }
  function arret(j) { if (depuis) { duree[actif] = (duree[actif] || 0) + Date.now() - depuis; depuis = 0; api.ecrire('duree', duree); } if (j && j.pause) j.pause(); }
  function fige(r) { if (!visible || gele === 'pause' || gele === r) return; clearInterval(rebours); if (!gele) arret(inst[actif]); gele = r; majBarre(); }
  function degele() { clearInterval(rebours); gele = ''; var j = courant(); marche(j); rendre(); majBarre(); viser(); }
  function viser() { var p = root && root.querySelector('.mlp-plateau[tabindex]'); if (p && !tape()) p.focus({ preventScroll: true }); }
  function tape() { return /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || ''); }
  function relancer() {
    if (!visible || !gele) return; var j = courant(); clearInterval(rebours);
    if (!j || !j.encours || !j.encours()) return degele();
    var n = 3; gele = 'compte'; rendre(); majBarre(n);
    rebours = setInterval(function () { if (--n) majBarre(n); else degele(); }, 650);
  }
  function autreFenetre() {   // ce qui passe devant : un combat, une décision, la fin de la partie…
    if (FOF.combatOuvert && FOF.combatOuvert()) return true;
    return ['modal', 'bugModal'].some(function (i) { var e = document.getElementById(i); return e && !e.hidden && e.firstElementChild; }) || !!document.querySelector('.gq,.bz,#heroPick:not([hidden]),.grand-hero,dialog[open]');
  }
  function guetter() { var f = autreFenetre(); if (f && (!gele || gele === 'compte')) fige('fenetre'); else if (!f && gele === 'fenetre') relancer(); }
  function majBarre(n) {
    if (!barre) return; var p = gele === 'pause', c = barre.firstElementChild, z = root.querySelector('.mj-zone');
    c.setAttribute('aria-pressed', String(p)); c.disabled = gele === 'aide'; c.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="' + (p ? 'M6 3l15 9-15 9z' : 'M5 3h5v18H5zM14 3h5v18h-5z') + '"/></svg><span>' + (p ? L('Reprendre', 'Resume') : 'Pause') + '</span>';
    barre.classList.toggle('mj-atoi', tour); barre.lastElementChild.hidden = !tour;
    voile.hidden = !gele || gele === 'aide' || !z; voile.className = 'mj-voile' + (gele === 'compte' ? ' compte' : '');
    if (voile.hidden) return;
    voile.style.top = root.offsetTop + z.offsetTop + 'px'; voile.style.height = z.offsetHeight + 'px';
    voile.innerHTML = gele === 'compte' ? '<b>' + (n || 3) + '</b>' : '<p>Pause</p>' + (p ? '<button type="button" data-mjpause="1">' + L('Reprendre', 'Resume') + '</button>' : '');
  }

  function courant() {
    if (!defs.length) return null;
    var d = defs.filter(function (x) { return x.id === actif; })[0] || defs[0];
    actif = d.id;
    if (!inst[d.id]) inst[d.id] = d.creer(api);
    return inst[d.id];
  }
  function rendre() {
    if (!root || !visible) return;
    var j = courant(); if (!j) return;
    var onglets = '<div class="mj-onglets" role="tablist" aria-label="Mini-jeux">' + defs.map(function (d) {
      var on = d.id === actif;
      return '<button type="button" role="tab" class="mj-onglet' + (on ? ' on' : '') + '" aria-selected="' + on + '" data-mjtab="' + d.id + '" title="' + d.nom + '">' + FOF.ic(d.ic, 16) + '</button>';
    }).join('') + '<button type="button" class="mj-onglet mj-aide-b' + (aide ? ' on' : '') + '" data-mjaide="1" aria-pressed="' + aide + '" title="Règles du jeu" aria-label="Règles du jeu">?</button></div>';
    var d = defs.filter(function (x) { return x.id === actif; })[0];
    // v1.9.25 : règles du jeu actif, à la place du plateau tant qu'elles sont ouvertes
    root.innerHTML = onglets + (aide ? '<div class="mj-aide"><div class="mj-titre">' + d.nom + '</div>' + (d.regles || '') + '<button type="button" class="btn small primary" data-mjaide="1">Jouer</button></div>'
      : '<div class="mj-zone" data-jeu="' + actif + '">' + j.html() + '</div>');
  }
  function majTemps() {
    var j = inst[actif]; if (!root || !j || !j.temps) return;
    if (gele) return; var t = root.querySelector('.mj-temps b'); if (t) t.textContent = api.duree(j.temps());
  }
  function changer(id) {
    if (id === actif && !aide) return;
    aide = false; clearInterval(rebours);
    if (!gele) arret(inst[actif]);
    actif = id; try { localStorage.setItem('fof-mj-actif', id); } catch (e) {}
    gele = gele === 'fenetre' ? gele : 'pause'; rendre(); if (gele === 'pause') relancer(); else majBarre();
  }
  function passer(nom, e) {
    var j = inst[actif]; if (aide || gele || !j || !j[nom]) return;
    if (j[nom](e)) rendre();
  }
  function appliquer() {
    var oui = permis && voulu, b = document.getElementById('mjBtn');
    if (b) { b.hidden = !permis; b.setAttribute('aria-pressed', String(oui)); }
    if (!root || oui === visible) return;
    visible = oui; fen.hidden = !oui; document.getElementById('game').classList.toggle('mj-ouvert', oui);
    if (oui) commence = true;
    courant(); clearInterval(tic); clearInterval(guet); clearInterval(rebours);
    if (!oui) { if (!gele) arret(inst[actif]); gele = 'pause'; return; }
    tic = setInterval(majTemps, 1000); guet = setInterval(guetter, 200); gele = aide ? 'aide' : 'pause'; rendre();
    if (reporte) majBarre(); else if (!aide) relancer(); else majBarre();   // revenu tout seul : il attend « Reprendre »
    reporte = false;
  }
  function ouvrir(oui) { voulu = oui && permis; reporte = false; appliquer(); if (FOF.rerender) FOF.rerender(); }
  // on passe à son tour : la partie en cours attend, et reviendra en pause quand le tour sera fini
  function ceder() { var j = inst[actif]; fige('pause'); reporte = !!j && (!j.encours || j.encours()); voulu = reporte; permis = false; appliquer(); if (FOF.rerender) FOF.rerender(); }
  // son tour arrive : tout s'arrête et le grand panneau le dit, une fois par tour. Les règles ouvertes restent ouvertes
  function appeler() {
    if (!F0() || !F0().voir('mj', { jouer: ceder, garder: function () { if (gele !== 'aide' && gele !== 'fenetre') relancer(); } })) return;
    if (!gele || gele === 'compte' || gele === 'fenetre') fige('tour');
  }
  function F0() { return FOF.AppelTour; }
  function brancher() {
    barre = document.createElement('div'); barre.className = 'mj-sous'; voile = document.createElement('div'); voile.hidden = true;
    barre.innerHTML = '<button type="button" class="mj-pause" data-mjpause="1"></button><div class="mj-tour" role="status" hidden><b>' + L('C’est votre tour', 'It’s your turn') + '</b><button type="button" data-mjtour="1">' + L('Jouer mon tour', 'Play my turn') + '</button></div>';
    fen.appendChild(barre); fen.appendChild(voile);
    fen.addEventListener('click', function (e) {
      if (!e.target.closest) return; if (e.target.closest('[data-mjtour]')) return ceder();
      if (e.target.closest('[data-mjpause]')) { if (gele === 'pause') relancer(); else { fige('pause'); var r = voile.querySelector('button'); if (r) r.focus({ preventScroll: true }); } }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { if (!gele || gele === 'compte') fige('pause'); } });
    window.addEventListener('pagehide', function () { if (visible && !gele) arret(inst[actif]); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#mjBtn,[data-mjouvre],[data-mjferme]'); if (!b) return;
      var oui = b.id === 'mjBtn' ? !visible : !!b.dataset.mjouvre; ouvrir(oui);
      if (oui) { var c = document.querySelector('#telOnglets [data-onglet="carte"]:not([aria-current])'); if (c && document.documentElement.classList.contains('tel')) c.click(); var t = root.querySelector('.mj-onglet.on'); if (t) t.focus({ preventScroll: true }); }
    });
    fen.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); ouvrir(false); } });
    root.addEventListener('click', function (e) {
      var t = e.target.closest('[data-mjtab]'); if (t) { changer(t.dataset.mjtab); return; }
      if (e.target.closest('[data-mjaide]')) { aide = !aide; clearInterval(rebours); if (!gele) arret(inst[actif]); gele = aide ? 'aide' : 'pause'; rendre(); if (aide) majBarre(); else relancer(); var foyer = !aide && root.querySelector('.mlp-plateau[tabindex]') || root.querySelector('.mj-aide-b'); if (foyer) foyer.focus({ preventScroll: true }); return; }
      if (aide) return;
      passer('clic', e);
    });
    root.addEventListener('contextmenu', function (e) { var j = inst[actif]; if (!aide && j && j.clicDroit) { e.preventDefault(); if (j.clicDroit(e)) rendre(); } });
    root.addEventListener('change', function (e) { passer('change', e); });
    root.addEventListener('pointerdown', function (e) { passer('appui', e); });
    root.addEventListener('pointerup', function (e) { passer('relache', e); });
    root.addEventListener('pointerover', function (e) { passer('survol', e); });
    // clavier : seulement si le panneau est montré et qu'on n'écrit pas dans un champ
    document.addEventListener('keydown', function (e) {
      if (!visible || !root || e.defaultPrevented) return;
      var tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('#modal:not([hidden]) .modal')) return;
      passer('touche', e);
    });
  }

  FOF.Minijeux = {
    enregistrer: function (def) { defs.push(def); },
    api: api
  };
  // interface attendue par ui.js
  FOF.Minijeu = {
    monter: function (el) { if (root === el) return; root = el; fen = el.closest('#mjFen') || el; brancher(); },
    get ouvert() { return visible; }, get commence() { return commence; }, get hauteur() { return visible ? fen.offsetHeight : 0; },
    // libre : la partie n'est pas arrêtée ; aMoi : on attend quelque chose du joueur ; sonTour : c'est son tour de jeu (sinon, une simple réponse)
    afficher: function (libre, aMoi, sonTour) {
      var la = visible; tour = !!(libre && aMoi && sonTour && visible); permis = !!libre && (!aMoi || tour);
      if (la && !permis) reporte = true;
      if (!tour && F0()) { F0().retirer('mj'); if (gele === 'tour' && permis) relancer(); }
      appliquer(); if (tour && visible) appeler(); if (visible) majBarre(rebours && gele === 'compte' ? +(voile.textContent || 3) : 0);
    }
  };
})(window.FOF = window.FOF || {});
