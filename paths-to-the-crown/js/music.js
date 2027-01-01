/* Paths to the Crown - musique (v1.9.34). Treize morceaux choisis par le créateur, une liste par moment, fondu enchaîné partout.
   Un seul morceau chargé à la fois, à la demande, depuis music/. Crédits (CC BY et CC BY-SA) : credits.html et CREDITS.md.
   Volumes séparés : musique et effets sonores. En ligne, tous les joueurs entendent la musique de partie au même endroit : voir synchro.js. */
(function (FOF) {
  'use strict';
  var SB = 'Scott Buckley';
  /* d = où commencer, en secondes ; fin = durée du dernier fondu quand elle n'est pas de SUITE secondes. Niveaux déjà égalisés (-18 LUFS). */
  var LISTES = {
    bateau: [{ t: 'The Great Sea', a: SB, f: 'the-great-sea' }, { t: 'Path Through The Mountains', a: SB, f: 'path-through-the-mountains' }],
    table: [{ t: 'Memories Of Stone', a: SB, f: 'memories-of-stone' }, { t: 'Passage Of Time', a: SB, f: 'passage-of-time', fin: 10 }],
    partie: [{ t: 'Village Ambiance', a: 'Alexander Nakarada', f: 'village-ambiance' }, { t: 'Eidolon', a: SB, f: 'eidolon' }, { t: 'Last And First Light', a: SB, f: 'last-and-first-light' },
      { t: 'Recercada primera', a: 'Diego Ortiz, Phillip W. Serna', f: 'recercada-primera', r: 1 }, { t: 'Recercada segunda', a: 'Diego Ortiz, Phillip W. Serna', f: 'recercada-segunda', r: 1 }],
    combat: [{ t: 'Legionnaire (2022)', a: SB, f: 'legionnaire-2022' }, { t: 'Song Of The Forge', a: SB, f: 'song-of-the-forge', d: 60 }],
    victoire: [{ t: 'Jade', a: SB, f: 'jade' }, { t: 'Into The Wilds', a: SB, f: 'into-the-wilds' }],
    silence: []
  };
  /* v1.9.9 - la réglette suit une courbe perceptive et ne dépasse jamais PLAFOND. */
  var PLAFOND = 0.4;
  function ampli(v) { v = Math.max(0, Math.min(1, v)); return PLAFOND * Math.pow(v, 2.5); }
  var prefs = { vol: 0.45, sfx: 0.8, muted: false };
  try { var sv = JSON.parse(localStorage.getItem('fof-music')); if (sv) { if (typeof sv.vol === 'number') prefs.vol = sv.vol; if (typeof sv.sfx === 'number') prefs.sfx = sv.sfx; prefs.muted = !!sv.muted; } } catch (e) {}
  function savePrefs() { try { localStorage.setItem('fof-music', JSON.stringify(prefs)); } catch (e) {} }

  /* ---------- fondus ----------
     Puissance constante : sin(x·pi/2) en montant, cos(x·pi/2) en descendant. L'ancien morceau ne baisse que quand le nouveau joue vraiment. */
  var SUITE = 6, AVANCE = 20;
  function duree(de, vers) {
    if (vers === 'combat') return 1.5; if (de === 'combat') return 3;
    if (vers === 'silence') return 4; if (vers === 'victoire') return 1; if (de === 'victoire') return 3;
    if (de === 'bateau' && vers === 'table') return 4; return 5;
  }
  var ctx = null, maitre = null, scene = 'bateau', voix = null, attente = null, gardee = null, vieilles = [], dernier = {}, joues = {}, started = false, sourdine = 1, force = false, echecs = 0;
  function moteur() {
    if (ctx) return ctx; var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); maitre = ctx.createGain(); maitre.gain.value = 0; maitre.connect(ctx.destination); return ctx;
  }
  function niveau(s) { if (ctx) { maitre.gain.cancelScheduledValues(ctx.currentTime); maitre.gain.setTargetAtTime(prefs.muted ? 0 : ampli(prefs.vol) * sourdine, ctx.currentTime, s || .05); } }
  // où en est le fondu de cette voix, de 0 (muette) à 1 (pleine)
  function pos(v) { var x = v.s ? Math.min(1, (ctx.currentTime - v.t0) / v.s) : 1; return v.p0 + (v.p1 - v.p0) * x; }
  function fondre(v, cible, s) {
    var p0 = pos(v), t = ctx.currentTime, n = 65, c = new Float32Array(n), g = v.g.gain;
    for (var i = 0; i < n; i++) { var p = p0 + (cible - p0) * i / (n - 1); c[i] = Math.sin(p * Math.PI / 2); }
    v.p0 = p0; v.p1 = cible; v.t0 = t; v.s = s;
    try { g.cancelScheduledValues(t); g.setValueCurveAtTime(c, t, s); } catch (e) { try { g.cancelScheduledValues(0); g.setValueAtTime(c[0], t); g.linearRampToValueAtTime(c[n - 1], t + s); } catch (e2) { g.value = c[n - 1]; } }
  }
  function jeter(v) { if (!v) return; clearTimeout(v.fin); v.mort = true; try { v.el.pause(); v.src.disconnect(); v.g.disconnect(); v.el.removeAttribute('src'); v.el.load(); } catch (e) {} vieilles = vieilles.filter(function (x) { return x !== v; }); }
  function eteindre(v, s, garder) {
    if (!v || v.mort) return; clearTimeout(v.fin); fondre(v, 0, s); if (vieilles.indexOf(v) < 0) vieilles.push(v);
    v.fin = setTimeout(function () { vieilles = vieilles.filter(function (x) { return x !== v; }); if (garder && gardee === v) v.el.pause(); else jeter(v); }, s * 1000 + 120);
  }
  /* ---------- partie en ligne : le même morceau, au même endroit, pour tous (synchro.js) ----------
     n = rang du morceau dans la suite commune, zero = heure commune de sa première seconde. Celui qui passe un morceau devient libre ; les autres ne bougent pas. */
  var libre = null, repos = 0, S = FOF.synchro, H = FOF.horloge;
  function commun() { var c = S && scene === 'partie' ? S.morceau(LISTES.partie, SUITE) : null; return c && c.cle !== libre ? c : null; }
  function suit(v) { return v.zero !== undefined && !(v.cle && v.cle === libre); }
  function cible(v) { return H.heure() - v.zero + retard(); }
  function retard() { return Math.min(.4, ctx.outputLatency || 0); }   // retard propre à l'appareil (casque Bluetooth) : on lit un peu en avance
  // amène une voix muette à la bonne seconde, puis la laisse entrer
  function caler(v) {
    if (v.cale) return; v.cale = true; var n = 0, avance = .08, l = [], attend = 0; v.el.playbackRate = 1; v.e = 0;
    (function essai() {
      setTimeout(function () {
        if (v.mort || v.el.paused || !suit(v)) { v.cale = false; if (!v.mort && !v.el.paused) entrer(v); return; }
        if ((v.el.seeking || v.el.readyState < 3) && attend++ < 400) return essai();
        l.push(v.el.currentTime - cible(v)); if (l.length < 3) return essai();
        var e = l.sort(function (a, b) { return a - b; })[1]; l = [];
        if (Math.abs(e) < .015 || n > 5 && Math.abs(e) < .2 || n > 9) { v.cale = false; return entrer(v); }
        if (n++) avance -= e; try { v.el.currentTime = Math.max(0, cible(v) + avance); } catch (x) {} essai();
      }, 40);
    })();
  }
  function entrer(v) { var e = v.entree; v.entree = null; if (e) { v.retour = false; e(); } else if (v.retour) { v.retour = false; if (v === voix) fondre(v, 1, .6); } ui(); }
  // les horloges audio dérivent : sous 90 millièmes de seconde on corrige sans que ça s'entende, au-delà on baisse, on se replace, on remonte
  function surveiller() {
    var v = voix, el = v && v.el; if (!v || !suit(v) || v.cale || v.retour || el.paused || el.seeking || el.readyState < 3) return;
    var e = el.currentTime - cible(v); v.e = v.e ? v.e * .5 + e * .5 : e;
    if (Math.abs(v.e) > .09) { v.retour = true; fondre(v, 0, .25); setTimeout(function () { caler(v); }, 280); return; }
    var r = el.playbackRate; if (r !== 1 ? Math.abs(v.e) < .008 || (v.e > 0) !== (r < 1) : Math.abs(v.e) < .035) r = 1; else r = v.e > 0 ? .996 : 1.004;
    if (r !== el.playbackRate) { el.preservesPitch = el.webkitPreservesPitch = false; el.playbackRate = r; }
  }
  // true : la musique commune tient la partie, il n'y a rien d'autre à faire
  function rythme() {
    var c = commun(); if (!c) return false; if (!started || prefs.muted) return true;
    var v = attente && attente.lance ? attente : voix;
    if (v && !v.mort && v.cle === c.cle && v.n === c.n) {
      v.zero = c.zero;
      if (v === attente && Date.now() - v.vu > 15000) { attente = null; jeter(v); repos = Date.now() + 5000; }
      else if (v === voix && !attente && c.fin - H.heure() < SUITE + AVANCE) attente = creer('partie', c.suivant, c.cle);
      return true;
    }
    if (Date.now() < repos) return true;
    var s = voix && voix.cle === c.cle && voix.n === c.n - 1 ? SUITE : 3;
    if (!attente || attente.lance || attente.n !== c.n || attente.cle !== c.cle) { if (attente && attente !== voix) jeter(attente); attente = creer('partie', c, c.cle); }
    attente.vu = Date.now(); lancer(attente, s, s); return true;
  }
  setInterval(function () { if (ctx && !prefs.muted) { rythme(); surveiller(); } }, 1000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && ctx && !prefs.muted) { rythme(); surveiller(); } });
  // jamais deux fois le même morceau, jamais les deux Recercada de suite ; ceux qu'on a le moins entendus passent d'abord
  function choisir(nom) {
    var L = LISTES[nom], av = dernier[nom]; if (nom === 'victoire') return !av || av === L[1] ? L[0] : L[1];
    var l = L.filter(function (m) { return m !== av && !(m.r && av && av.r); }); if (!l.length) l = L;
    var min = Math.min.apply(null, l.map(function (m) { return joues[m.f] || 0; })); l = l.filter(function (m) { return (joues[m.f] || 0) === min; });
    return l[Math.random() * l.length | 0];
  }
  // c, cle : morceau commun et partie, quand la musique est partagée
  function creer(nom, c, cle) {
    var m = c ? c.m : choisir(nom), el = new Audio(), v = { m: m, scene: nom, el: el, p0: 0, p1: 0, t0: 0, s: 0, vu: Date.now(), t: 0, essais: 0 };
    el.preload = 'auto'; v.src = ctx.createMediaElementSource(el); v.g = ctx.createGain(); v.g.gain.value = 0; v.src.connect(v.g); v.g.connect(maitre);
    v.aller = m.d || 0; if (c) { v.zero = c.zero; v.n = c.n; v.cle = cle; }
    el.addEventListener('loadedmetadata', function () { if (suit(v)) v.aller = Math.max(0, cible(v) + .2); if (v.aller) try { el.currentTime = v.aller; } catch (e) {} v.aller = 0; });
    el.addEventListener('timeupdate', function () {
      var t = el.currentTime, d = el.duration; if (Math.abs(t - v.t) > .05) { v.t = t; v.vu = Date.now(); }
      if (v === voix && v.scene === 'partie' && suit(v)) return void rythme();
      if (v !== voix || !d || !isFinite(d)) return; var reste = d - t, f = m.fin || SUITE;
      if (reste < f + AVANCE && !attente) attente = creer(scene);
      if (reste <= f && attente && !attente.lance) lancer(attente, f, Math.max(1, reste));
    });
    el.addEventListener('playing', function () { v.vu = Date.now(); echecs = 0; if (suit(v)) { if (v.entree || v.retour) caler(v); return; } if (v.entree) { var e = v.entree; v.entree = null; e(); } ui(); });
    el.addEventListener('ended', function () { if (v === voix && !(attente && attente.lance)) suivant(1); });
    el.addEventListener('error', function () {
      if (v.mort) return; if (v.essais++ < 1 && v.t > 0) return reprendre(v);
      if (nom === 'partie' && suit(v)) { if (v === attente) attente = null; if (v === voix) voix = null; jeter(v); repos = Date.now() + 8000; return; }   // réseau coupé : on retentera, sans changer de morceau
      if (v === attente || v === voix) { var active = v === voix || v.lance; if (v === attente) attente = null; dernier[nom] = m; joues[m.f] = (joues[m.f] || 0) + 1; jeter(v); if (v === voix) voix = null; if (active && ++echecs < LISTES[nom].length) setTimeout(function () { if (scene === nom) suivant(2); }, 600); }
    });
    el.src = 'music/' + m.f + '.mp3'; return v;
  }
  function reprendre(v) { v.aller = v.t; v.vu = Date.now(); v.el.src = 'music/' + v.m.f + '.mp3'; jouer(v); }
  function jouer(v) { if (!started || prefs.muted) return; if (ctx.state !== 'running') ctx.resume(); var p = v.el.play(); if (p) p.catch(function () {}); }
  // v entre en scène : elle monte en s secondes dès qu'elle joue, et l'ancienne descend en sortie secondes à partir de là
  function lancer(v, s, sortie, garder) {
    v.lance = true;
    v.entree = function () {
      if (v.mort) return; var a = voix !== v ? voix : null; voix = v; if (attente === v) attente = null; dernier[v.scene] = v.m; if (v.scene === 'combat' && v.zero === undefined && S) S.jeCombats(v.m.f, function () { return H.heure() + retard() - v.el.currentTime; }); joues[v.m.f] = (joues[v.m.f] || 0) + (v.compte ? 0 : 1); v.compte = 1;
      clearTimeout(v.fin); fondre(v, 1, s); if (a) eteindre(a, sortie, garder && garder === a); ui();
    };
    jouer(v);
  }
  function suivant(s) { if (scene === 'partie' && rythme()) return; if (attente && (attente.scene !== scene || attente.lance)) { if (attente !== voix) jeter(attente); attente = null; } if (!LISTES[scene].length) return; var v = attente || creer(scene); attente = v; lancer(v, s, s); }
  // en Potato, ou tant que les graphismes ne sont pas choisis, rien à télécharger avant la partie
  function permis(nom) { if (force || (nom !== 'bateau' && nom !== 'table')) return true; var q = FOF.qualiteChoisie ? FOF.qualiteChoisie() : 'ultra'; return !!q && q !== 'potato'; }
  function aller(nom) {
    if (!LISTES[nom] || nom === scene) return;
    var de = scene, s = duree(de, nom), a = voix, w = attente; scene = nom; echecs = 0; force = false;
    if (!started || prefs.muted) return;
    // la musique de partie attend, en pause, la fin du combat
    if (nom === 'combat' || nom === 'partie') { if (nom === 'combat') gardee = w && w.scene === 'partie' && w.compte ? w : a && a.scene === 'partie' ? a : gardee; }
    else { if (gardee && gardee !== a && gardee !== w && vieilles.indexOf(gardee) < 0) jeter(gardee); gardee = null; }
    if (w) { w.entree = null; w.lance = false; if (w === gardee) w.el.pause(); else if (w !== a) jeter(w); attente = null; }
    if (!LISTES[nom].length || !permis(nom)) { voix = null; if (a) eteindre(a, s); return ui(); }
    if (a && a.scene === nom) { fondre(a, 1, s); return ui(); }
    if (nom === 'partie') {   // au retour d'un combat, la partie reprend là où les autres en sont
      var c = commun(); if (S) S.jeCombats();
      if (c && !(gardee && !gardee.mort && gardee.n === c.n && gardee.cle === c.cle)) { if (gardee && vieilles.indexOf(gardee) < 0) jeter(gardee); gardee = null; repos = 0; attente = creer(nom, c, c.cle); return lancer(attente, s, s); }
    }
    if (nom === 'partie' && gardee && !gardee.mort) {
      var g = gardee, e; gardee = null; clearTimeout(g.fin); vieilles = vieilles.filter(function (x) { return x !== g; }); attente = g; lancer(g, s, s);
      if (!g.el.paused && g.entree && g.el.readyState > 2) { e = g.entree; g.entree = null; e(); }
      return;
    }
    var k = nom === 'combat' && S && S.combat(), km = k && LISTES.combat.filter(function (m) { return m.f === k.f; })[0];
    attente = creer(nom, km ? { m: km, zero: k.z } : null); lancer(attente, s, s, gardee);
  }
  FOF.musicScene = aller;
  // le jeu annonce « battle » ou « calm », ou la fin de partie : « victoire », « defaite »
  FOF.musicMode = function (nom) { aller({ battle: 'combat', calm: 'partie', defaite: 'silence' }[nom] || nom); };
  // v1.9.15 - pendant une pause, la musique baisse de deux tiers
  FOF.musicDuck = function (on) { sourdine = on ? 0.35 : 1; niveau(.3); };
  // chien de garde : morceau bloqué depuis 8 s, ou coupé par le système (appel, veille)
  setInterval(function () {
    if (!started || prefs.muted || !ctx) return;
    if (document.visibilityState === 'visible' && ctx.state !== 'running') ctx.resume();
    var v = voix || (attente && attente.lance ? attente : null);
    if (!v) { if (LISTES[scene].length && !attente && echecs < LISTES[scene].length && permis(scene)) suivant(2); return; }
    if (v.el.paused && !v.el.ended && document.visibilityState === 'visible') return jouer(v);
    if (!v.el.paused && Date.now() - v.vu > 8000 && v.essais++ < 4) reprendre(v);
  }, 3000);
  function start() {
    if (started || prefs.muted) return; if (!moteur()) return; started = true; if (ctx.state !== 'running') ctx.resume(); niveau();
    if (LISTES[scene].length && permis(scene)) { suivant(2); ui(); }
  }
  function couper() { niveau(.05); setTimeout(function () { if (prefs.muted) [voix, attente].concat(vieilles).forEach(function (v) { if (v) v.el.pause(); }); }, 300); }
  function rallumer() { if (!started) return start(); niveau(); if (ctx.state !== 'running') ctx.resume(); if (voix && voix.scene === scene) { if (suit(voix)) { voix.vu = Date.now(); voix.retour = true; fondre(voix, 0, .03); if (!voix.el.paused) caler(voix); } jouer(voix); } else if (LISTES[scene].length && permis(scene)) { if (voix) { eteindre(voix, .2); voix = null; } suivant(2); } }
  function applyAll() { niveau(); if (FOF.sfxVolume) FOF.sfxVolume(prefs.sfx); }
  function encours() { return voix ? voix.m : null; }
  // l'accueil et le bateau ont la même musique ; le lobby dit quand on arrive à la table (sons-lobby.js)
  document.addEventListener('DOMContentLoaded', function () { var jeu = document.getElementById('game'); if (jeu) new MutationObserver(function () { if (jeu.hidden) aller('bateau'); else if (scene === 'bateau' || scene === 'table') aller('partie'); }).observe(jeu, { attributes: true, attributeFilter: ['hidden'] }); });
  FOF.musicEtat = function () { return { scene: scene, titre: voix && voix.m.f, rang: voix && voix.n, ecart: voix && suit(voix) ? voix.el.currentTime - cible(voix) : null, vitesse: voix && voix.el.playbackRate, libre: !!libre, temps: voix && voix.el.currentTime, niveau: voix && ctx ? voix.g.gain.value : 0, attente: attente && attente.m.f, autres: vieilles.map(function (v) { return [v.m.f, v.g.gain.value]; }), gardee: gardee && gardee.m.f, maitre: maitre && maitre.gain.value, aller: function (t) { if (voix) voix.el.currentTime = t; } }; };

  function ui() {
    document.querySelectorAll('.music').forEach(function (el) {
      var off = prefs.muted || prefs.vol === 0, m = encours();
      var b = el.querySelector('[data-mute]'), r = el.querySelector('input[data-vol="music"]'), r2 = el.querySelector('input[data-vol="sfx"]'), n = el.querySelector('.mtitle');
      if (b) { b.innerHTML = off ? FOF.ic('mute', 16) : FOF.ic('note', 16); b.setAttribute('aria-pressed', String(off)); b.title = (off ? 'Activer la musique' : 'Couper la musique') + (m ? ' - en cours : ' + m.t + ' (' + m.a + ')' : ''); }
      if (r && document.activeElement !== r) r.value = Math.round(prefs.vol * 100);
      if (r2 && document.activeElement !== r2) r2.value = Math.round(prefs.sfx * 100);
      var fx = el.querySelector('[data-msfx]'); if (fx) { fx.innerHTML = prefs.sfx > 0 ? FOF.ic('bell', 16) : FOF.ic('bellOff', 16); fx.title = prefs.sfx > 0 ? 'Couper les bruitages' : 'Activer les bruitages'; }
      if (n) n.innerHTML = FOF.ic('note', 13) + ' ' + FOF.esc(m ? m.t + ' · ' + m.a : 'Musique');
      var rj = el.querySelector('[data-mrejoin]'), pt = libre && S && S.partie(); if (rj) rj.style.display = pt && pt.cle === libre ? '' : 'none';
      el.classList.toggle('off', off); el.classList.toggle('battle', scene === 'combat');
    });
  }
  FOF.musicHTML = function () {
    return '<div class="music" role="group" aria-label="Son">' +
      '<button type="button" class="btn small ghost" data-mute="1">' + FOF.ic('note', 16) + '</button><input type="range" min="0" max="100" data-vol="music" aria-label="Volume de la musique" title="Volume de la musique">' +
      '<button type="button" class="btn small ghost" data-msfx="1">' + FOF.ic('bell', 16) + '</button><input type="range" min="0" max="100" data-vol="sfx" aria-label="Volume des bruitages" title="Volume des bruitages">' +
      '<button type="button" class="btn small ghost" data-mskip="1" title="Morceau suivant" aria-label="Morceau suivant">' + FOF.ic('skip', 15) + '</button>' +
      '<button type="button" class="btn small ghost" data-mrejoin="1" style="display:none" title="Réécouter la même musique que les autres joueurs, au même endroit">Revenir avec les autres</button>' +
      '<span class="mtitle" title="Musiques de Scott Buckley, Alexander Nakarada et Phillip W. Serna, licences CC BY et CC BY-SA"></span></div>';
  };
  var lastSfx = 0.8;
  document.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('.music');
    if (m && e.target.closest('[data-mute]')) {
      prefs.muted = !prefs.muted; if (!prefs.muted && prefs.vol === 0) prefs.vol = 0.45;
      savePrefs(); applyAll(); if (prefs.muted) couper(); else { force = true; rallumer(); }
      return ui();
    }
    if (m && e.target.closest('[data-msfx]')) { if (prefs.sfx > 0) { lastSfx = prefs.sfx; prefs.sfx = 0; } else prefs.sfx = lastSfx || 0.8; savePrefs(); applyAll(); if (prefs.sfx) FOF.sfx('coin'); return ui(); }
    if (m && e.target.closest('[data-mrejoin]')) { libre = null; repos = 0; if (!prefs.muted && !started) start(); else if (!prefs.muted) rythme(); return ui(); }
    if (m && e.target.closest('[data-mskip]')) { force = true; if (prefs.muted) return; var cm = started && commun(); if (cm) { libre = cm.cle; ui(); } if (!started) start(); else if (moteur()) suivant(1.5); return; }
    if (!m) start(); // premier clic : les navigateurs bloquent la lecture automatique
  }, true);
  document.addEventListener('input', function (e) {
    if (!e.target.closest || !e.target.closest('.music') || e.target.type !== 'range') return;
    var v = +e.target.value / 100;
    if (e.target.dataset.vol === 'sfx') { prefs.sfx = v; }
    else { prefs.vol = v; prefs.muted = v === 0; if (prefs.muted) couper(); else rallumer(); }
    savePrefs(); applyAll(); ui();
  });
  document.addEventListener('change', function (e) { if (e.target.dataset && e.target.dataset.vol === 'sfx' && prefs.sfx > 0) FOF.sfx('coins'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') start(); }, true);
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-music-slot]').forEach(function (s) { s.innerHTML = FOF.musicHTML(); });
    applyAll(); ui();
  });
  FOF.musicUI = ui;
})(window.FOF = window.FOF || {});
