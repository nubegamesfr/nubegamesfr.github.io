/* TicTocum : le fil d'attente en manuscrits, pendant le tour des autres. Module séparé : ne lit ni ne modifie la partie.
   Rien n'est envoyé nulle part : les mèmes déjà vus sont notés dans le navigateur du joueur, c'est tout.
     FOF.TicTocum.monter({ base:'tictocum/', langue:'fr', surFermer: fn })   une fois, au chargement
     FOF.TicTocum.choix(element, fnMiniJeu)   dessine les deux boutons "Mini-jeu" et "TicTocum"
     FOF.TicTocum.ouvrir('Mathilde joue')     ouvre, ou reprend là où on en était
     FOF.TicTocum.statut('Henri joue')        change la ligne du haut
     FOF.TicTocum.aToi()                      c'est au joueur : pause, annonce, fermeture toute seule
     FOF.TicTocum.fermer()                    fermeture immédiate (bataille, échange proposé...)
   Sécurité : tant que le fil est ouvert, il regarde quatre fois par seconde si une bataille, une fenêtre du jeu ou le tour
   du joueur est arrivé, et laisse la place même si aucun appel n'a été fait. Voir occupe().
   Le nom affiché se change à un seul endroit : NOM, juste dessous. */
(function (FOF) {
  'use strict';
  var NOM = 'TicTocum';
  var CLE = 'fof-ttm-vus', ECART = 14, AVANCE = 3;
  var T = {
    fr: { mini: 'Mini-jeu', fermer: 'Fermer', oui: 'Répondre', non: 'Refuser', suivant: 'Suivant', avant: 'Précédent', aide: 'Glissez vers le haut', aideSouris: 'Molette ou flèches du clavier', toi: 'À vous de jouer', fil: 'Fil de manuscrits' },
    en: { mini: 'Mini-game', fermer: 'Close', oui: 'Answer', non: 'Decline', suivant: 'Next', avant: 'Previous', aide: 'Swipe up', aideSouris: 'Scroll or use the arrow keys', toi: 'Your turn', fil: 'Manuscript feed' }
  };
  var IC = {"fleche": "<svg viewBox=\"0 0 100 100\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M5.1 57.5L9.1 57.5L13.1 57.4L17.1 57.4L21.1 57.3L25.1 57.3L29.1 57.2L33.1 57.2L37.1 57.1L41.1 57.1L45.1 57.1L49.1 57L53.1 57L57.1 56.9L61.1 56.9L65.1 56.8L69.1 56.8L73.1 56.8L77.1 56.7L76.9 42.7L72.9 42.8L68.9 42.8L64.9 42.8L60.9 42.9L56.9 42.9L52.9 43L48.9 43L44.9 43.1L40.9 43.1L36.9 43.1L32.9 43.2L28.9 43.2L24.9 43.3L20.9 43.3L16.9 43.4L12.9 43.4L8.9 43.5L4.9 43.5Z\"/><path fill-rule=\"evenodd\" d=\"M51.2 22.1L54.1 24.8L57 27.6L59.9 30.3L62.8 33.1L65.7 35.8L68.6 38.6L71.5 41.3L74.4 44.1L77.3 46.8L80.2 49.6L83.2 52.3L86.1 55.1L95.7 44.9L92.8 42.2L89.9 39.4L87 36.7L84.1 33.9L81.2 31.2L78.2 28.4L75.3 25.7L72.4 22.9L69.5 20.2L66.6 17.4L63.7 14.7L60.8 11.9Z\"/><path fill-rule=\"evenodd\" d=\"M60.8 89.1L63.7 86.3L66.6 83.6L69.5 80.8L72.4 78.1L75.3 75.3L78.2 72.6L81.2 69.8L84.1 67.1L87 64.3L89.9 61.6L92.8 58.8L95.7 56.1L86.1 45.9L83.2 48.7L80.2 51.4L77.3 54.2L74.4 56.9L71.5 59.7L68.6 62.4L65.7 65.2L62.8 67.9L59.9 70.7L57 73.4L54.1 76.2L51.2 78.9Z\"/></svg>", "croix": "<svg viewBox=\"0 0 100 100\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M12.3 20.5L15.1 23.4L17.9 26.3L20.6 29.2L23.3 32.2L26 35.1L28.7 38.1L31.4 41L34.1 44L36.8 46.9L39.5 49.9L42.3 52.8L45.1 55.7L47.9 58.5L50.7 61.3L53.6 64.1L56.5 66.9L59.4 69.6L62.3 72.4L65.2 75.1L68.1 77.8L71 80.6L73.9 83.4L76.8 86.2L79.6 89.1L88.2 80.7L85.4 77.8L82.7 74.9L80 71.9L77.3 68.9L74.7 65.9L72 62.9L69.4 59.9L66.7 57L64 54L61.3 51L58.6 48.1L55.8 45.2L53 42.4L50.2 39.5L47.3 36.7L44.5 33.9L41.6 31.1L38.7 28.3L35.9 25.6L33 22.8L30.1 20L27.3 17.2L24.5 14.3L21.7 11.5Z\"/><path fill-rule=\"evenodd\" d=\"M79.7 10.8L76.9 13.6L74 16.4L71.1 19.2L68.2 21.9L65.3 24.7L62.4 27.4L59.4 30.1L56.5 32.8L53.6 35.6L50.7 38.3L47.8 41.1L45 43.9L42.2 46.8L39.4 49.7L36.6 52.6L33.9 55.5L31.2 58.4L28.4 61.3L25.7 64.3L23 67.2L20.3 70.1L17.5 73L14.8 75.9L12 78.8L21.2 87.9L24.1 85.1L26.9 82.3L29.8 79.5L32.7 76.8L35.6 74L38.5 71.2L41.4 68.5L44.3 65.7L47.1 62.9L50 60.1L52.8 57.3L55.6 54.4L58.4 51.6L61.2 48.7L63.9 45.7L66.6 42.8L69.3 39.8L71.9 36.8L74.6 33.8L77.3 30.9L80 27.9L82.7 25L85.5 22.1L88.3 19.2Z\"/></svg>", "de": "<svg viewBox=\"0 0 100 100\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M11.4 88.5L15.4 88.5L19.4 88.4L23.4 88.4L27.4 88.3L31.4 88.3L35.4 88.3L39.4 88.2L43.4 88.2L47.4 88.1L51.4 88.1L55.4 88L59.4 88L63.4 88L67.4 87.9L71.4 87.9L75.4 87.8L79.4 87.8L83.4 87.8L87.4 87.7L86.6 10.7L82.6 10.8L78.6 10.8L74.6 10.8L70.6 10.9L66.6 10.9L62.6 11L58.6 11L54.6 11.1L50.6 11.1L46.6 11.1L42.6 11.2L38.6 11.2L34.6 11.3L30.6 11.3L26.6 11.3L22.6 11.4L18.6 11.4L14.6 11.5L10.6 11.5ZM36 29L34.3 33.3L30.6 35.8L26 35.1L22.7 32L22.3 27.5L24.6 23.5L29 22.2L33.4 23.5L35.7 27.5ZM78 29L76.3 33.3L72.6 35.8L68 35.1L64.7 32L64.3 27.5L66.6 23.5L71 22.2L75.4 23.5L77.7 27.5ZM57 50L55.3 54.3L51.6 56.8L47 56.1L43.7 53L43.3 48.5L45.6 44.5L50 43.2L54.4 44.5L56.7 48.5ZM36 71L34.3 75.3L30.6 77.8L26 77.1L22.7 74L22.3 69.5L24.6 65.5L29 64.2L33.4 65.5L35.7 69.5ZM78 71L76.3 75.3L72.6 77.8L68 77.1L64.7 74L64.3 69.5L66.6 65.5L71 64.2L75.4 65.5L77.7 69.5Z\"/></svg>", "rouleau": "<svg viewBox=\"0 0 100 100\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M15 25L15 29L15 33L15 37L15 41L15 45L15 49L15 53L15 57L15 61L15 65L15 69L15 73L85 73L85 69L85 65L85 61L85 57L85 53L85 49L85 45L85 41L85 37L85 33L85 29L85 25ZM27 34L31.6 34L36.2 34L40.8 34L45.4 34L50 34L54.6 34L59.2 34L63.8 34L68.4 34L73 34L73 38.8L71.5 42L66.9 42L62.3 42L57.7 42L53.1 42L48.5 42L43.9 42L39.3 42L34.7 42L30.1 42L27 40.4L27 35.6ZM27 55L31.5 55L36 55L40.5 55L45 55L49.5 55L54 55L58.5 55L60 58.2L60 63L55.5 63L51 63L46.5 63L42 63L37.5 63L33 63L28.5 63L27 59.8Z\"/><path fill-rule=\"evenodd\" fill=\"#e02234\" d=\"M3.1 21L7.1 21L11.1 20.9L15.1 20.9L19.1 20.9L23.1 20.8L27.1 20.8L31.1 20.8L35.1 20.7L39.1 20.7L43.1 20.7L47.1 20.6L51.1 20.6L55.1 20.6L59.1 20.5L63.1 20.5L67.1 20.5L71.1 20.4L75.1 20.4L79.1 20.4L83.1 20.3L87.1 20.3L91.1 20.3L95.1 20.2L94.9 2.2L90.9 2.3L86.9 2.3L82.9 2.3L78.9 2.4L74.9 2.4L70.9 2.4L66.9 2.5L62.9 2.5L58.9 2.5L54.9 2.6L50.9 2.6L46.9 2.6L42.9 2.7L38.9 2.7L34.9 2.7L30.9 2.8L26.9 2.8L22.9 2.8L18.9 2.9L14.9 2.9L10.9 2.9L6.9 3L2.9 3Z\"/><path fill-rule=\"evenodd\" fill=\"#e02234\" d=\"M3.1 97L7.1 97L11.1 96.9L15.1 96.9L19.1 96.9L23.1 96.8L27.1 96.8L31.1 96.8L35.1 96.7L39.1 96.7L43.1 96.7L47.1 96.6L51.1 96.6L55.1 96.6L59.1 96.5L63.1 96.5L67.1 96.5L71.1 96.4L75.1 96.4L79.1 96.4L83.1 96.3L87.1 96.3L91.1 96.3L95.1 96.2L94.9 78.2L90.9 78.3L86.9 78.3L82.9 78.3L78.9 78.4L74.9 78.4L70.9 78.4L66.9 78.5L62.9 78.5L58.9 78.5L54.9 78.6L50.9 78.6L46.9 78.6L42.9 78.7L38.9 78.7L34.9 78.7L30.9 78.8L26.9 78.8L22.9 78.8L18.9 78.9L14.9 78.9L10.9 78.9L6.9 79L2.9 79Z\"/></svg>"};
  var D = null, t = T.fr, lg = 'fr', o = {}, el, fil, aide, pages = [], ici = -1, vus = [], recents = [], minuteur = 0, coupe = 0, veille = 0, boutons = [], rendreA = null;

  function lire() { try { vus = JSON.parse(localStorage.getItem(CLE)) || []; } catch (e) { vus = []; } }
  function noter(m) { if (vus.indexOf(m.id) < 0) { vus.push(m.id); try { localStorage.setItem(CLE, JSON.stringify(vus)); } catch (e) {} } }

  /* L'ordre : d'abord tout ce que le joueur n'a jamais vu. Jamais deux fois la même image à moins de
     ECART pages, ni la même forme de blague à moins de 3 pages. Quand tout est vu, on rebat les cartes. */
  function tirer() {
    var pris = {};
    vus.forEach(function (v) { pris[v] = 1; });
    recents.forEach(function (m) { pris[m.id] = 1; });
    var loin = function (m) { return !recents.slice(-Math.min(ECART, D.memes.length >> 1)).some(function (r) { return r.img === m.img; }); };
    var neufs = D.memes.filter(function (m) { return !pris[m.id]; });
    if (!neufs.length) { vus = []; recents = recents.slice(-Math.min(ECART, D.memes.length >> 1)); pris = {}; recents.forEach(function (m) { pris[m.id] = 1; }); neufs = D.memes.filter(function (m) { return !pris[m.id]; }); }
    var ok = neufs.filter(loin), formes = recents.slice(-2).map(function (r) { return r.k; }), mieux = ok.filter(function (m) { return formes.indexOf(m.k) < 0; });
    // les premières pages suivent l'ordre choisi dans memes.js (ordre), pour bien commencer
    for (var j = 0; j < (D.ordre || []).length; j++) { var q = ok.filter(function (m) { return m.id === D.ordre[j]; }); if (q.length) { mieux = q; break; } }
    var l = mieux.length ? mieux : ok.length ? ok : neufs.length ? neufs : D.memes, m = l[Math.floor(Math.random() * l.length)];
    recents.push(m); return m;
  }
  function ajouter(n) {
    while (n--) { var s = document.createElement('section'); s.className = 'ttm-page'; s.ttm = tirer(); fil.appendChild(s); pages.push(s); }
  }
  /* français : jamais de ? ! : ou de guillemet tout seul à la ligne */
  function propre(x) { return lg === 'fr' && x ? String(x).replace(/ ([:?!»])(?![?!])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/^- /, '-\u00a0') : x; }
  function creer(nom, cl, texte, p) { var e = document.createElement(nom); if (cl) e.className = cl; if (texte) e.textContent = propre(texte); if (p) p.appendChild(e); return e; }
  /* Un plan : le point (x, y) de l'image est posé au centre de la scène, à la hauteur voulue. */
  function poser(im, e, cle) {
    var i = D.images[cle];
    im.style.cssText = 'width:' + e[2] + 'cqw;aspect-ratio:' + i.w + '/' + i.h + ';left:50%;top:' + (e[3] || 50) + '%;transform:scaleX(' + (e[5] || 1) + ') translate(' + -e[0] + '%,' + -e[1] + '%);transform-origin:0 0';
  }
  function plan(s, k) {
    var m = s.ttm, e = m.plans[k], tx = s.querySelector('.ttm-cri');
    if (m.k !== 'duo' && m.k !== 'tier' && m.k !== 'mosaique') poser(s.querySelector('.ttm-img'), e[3] || !k || k < m.plans.length - 1 ? e : [e[0], e[1], e[2], 44, e[4], e[5]], m.img);
    if (tx && m[lg].t) { var l = m[lg].t, q = l[k] || ''; tx.textContent = propre(q); tx.hidden = !q; tx.dataset.n = k; tx.classList.toggle('enorme', k === m.plans.length - 1 && k > 0 && q.length < 30 && m.k !== 'com'); tx.classList.toggle('long', q.length > 14); }
    s.querySelector('.ttm-scene').classList.toggle('coup', k > 0);
  }
  function jouer(s) {
    clearTimeout(coupe); var k = 0, p = s.ttm.plans; plan(s, 0);
    if (p.length < 2) return;
    (function suite() { coupe = setTimeout(function () { k++; if (k >= p.length) { if (s.ttm.k === 'com') return; k = 0; } plan(s, k); suite(); }, p[k][4] || (k === p.length - 1 ? 3200 : k ? 1500 : 2400)); })();
  }
  function pop(e, n) { e.classList.add('pop'); e.style.setProperty('--i', n); return e; }
  /* un seul choix par page : la réponse s'affiche, les boutons se figent */
  function fini(c, f, txt) { if (c.classList.contains('fait')) return false; c.classList.add('fait'); f.textContent = propre(txt); return true; }
  function lien(cle) { return (o.images && o.images[cle]) || o.base + 'img/' + cle + '.webp'; }
  function vignette(cle, p) { var i = creer('img', 'ttm-img', '', p); i.alt = ''; i.decoding = 'async'; i.src = lien(cle); return i; }
  var FORME = {
    live: function (x, z) {
      var h = creer('div', 'ttm-live', '', z); creer('b', '', x.live, h); creer('span', '', x.vus, h);
      var c = creer('div', 'ttm-chat', '', z);
      x.chat.forEach(function (l, n) { var p = pop(creer('p', '', '', c), n + 1); creer('b', '', l[0], p); p.appendChild(document.createTextNode(' ' + propre(l[1]))); });
    },
    com: function (x, z) {
      var c = pop(creer('div', 'ttm-com', '', z), 3.2); creer('h3', '', x.titre, c);
      x.com.forEach(function (l, n) { var p = pop(creer('p', '', '', c), 3.2 + n * 1.3); creer('b', '', l[0], p); creer('span', '', l[1], p); });
    },
    sondage: function (x, z) {
      var c = creer('div', 'ttm-vote', '', z); creer('h3', '', x.q, c);
      x.r.forEach(function (r) {
        var b = creer('button', '', '', c); b.type = 'button'; b.style.setProperty('--p', r[1] + '%'); creer('span', '', r[0], b); creer('i', '', r[1] + ' %', b);
        b.onclick = function () { if (c.classList.contains('fait')) return; c.classList.add('fait'); b.classList.add('moi'); f.textContent = propre(x.apres); };
      });
      var f = creer('p', '', '', c); f.setAttribute('role', 'status');
    },
    mp: function (x, z) { var c = creer('div', 'ttm-mp', '', z); x.mp.forEach(function (l, n) { pop(creer('p', l[0] ? 'moi' : '', l[1], c), n * 1.15 + .4); }); },
    morts: function (x, z) {
      var c = creer('div', 'ttm-morts', '', z);
      x.morts.forEach(function (l, n) { var p = pop(creer('p', '', '', c), n + .5); creer('b', '', l[0], p); creer('i', '', '[' + l[1] + ']', p); creer('b', 'mort', l[2], p); });
      pop(creer('div', 'ttm-gros', x.gros, z), 4.8);
      var d = pop(creer('p', 'ttm-dit', '', z), 6); creer('b', '', x.dit[0] + ' :', d); d.appendChild(document.createTextNode(' ' + x.dit[1]));
    },
    avis: function (x, z) {
      var c = creer('div', 'ttm-avis', '', z); creer('h3', '', x.lieu, c); var e = creer('div', 'et', '★☆☆☆☆', c); e.setAttribute('role', 'img'); e.setAttribute('aria-label', x.note + ' / 5');
      creer('p', '', x.avis, c); var r = pop(creer('div', 'rep', '', c), 4); creer('b', '', x.rep[0], r); creer('p', '', x.rep[1], r);
    },
    perso: function (x, z) {
      creer('div', 'ttm-nouveau', x.titre, z); var c = creer('div', 'ttm-stats', '', z); creer('h3', '', x.nom, c);
      x.stats.forEach(function (l, n) { var p = pop(creer('p', '', '', c), n * .8 + .6); creer('span', '', l[0], p); var j = creer('i', '', '', p); j.style.setProperty('--p', l[1] + '%'); creer('b', '', String(l[1]), p); });
      pop(creer('p', 'ult', x.bas, c), 4.2);
    },
    seul: function (x, z) { creer('div', 'ttm-cri', x.haut, z); pop(creer('div', 'ttm-cri dessous' + (x.bas.length < 16 ? ' gros' : ''), x.bas, z), 1.9); },
    post: function (x, z, m, im) { var c = creer('div', 'ttm-post'); creer('b', '', x.qui, c); creer('p', '', x.txt, c); z.insertBefore(c, z.firstChild); var i = D.images[m.img], k = creer('div', 'ttm-cadre', '', z); k.style.flex = '0 1 ' + m.plans[0][2] * i.h / i.w + 'cqw'; k.appendChild(im); },
    chaine: function (x, z, m, im) { FORME.post(x, z, m, im); },
    etiq: function (x, z, m) {
      var e = m.plans[0], i = D.images[m.img], h = e[2] * i.h / i.w;
      x.e.forEach(function (l, n) { var p = pop(creer('p', 'ttm-etiq', l[2], z), n * 1.2 + .8);
        p.style.left = 'clamp(21cqw,calc(50% + ' + (l[0] - e[0]) / 100 * e[2] + 'cqw),79cqw)'; p.style.top = 'clamp(34px,calc(' + (e[3] || 50) + '% + ' + (l[1] - e[1]) / 100 * h + 'cqw),calc(100% - 34px))'; });
    },
    annonce: function (x, z) { var c = creer('div', 'ttm-fiche', '', z); creer('strong', '', x.prix, c); creer('h3', '', x.titre, c); creer('p', '', x.txt, c); },
    notif: function (x, z) { var c = creer('div', 'ttm-notif', '', z); x.n.forEach(function (l, n) { var p = pop(creer('p', '', '', c), n * 1.3 + .5); creer('b', '', l[0], p); creer('span', '', l[1], p); }); },
    quiz: function (x, z) {
      var c = creer('div', 'ttm-quiz', '', z); creer('h3', '', x.q, c);
      x.r.forEach(function (r, n) { var b = creer('button', n === x.ok ? 'ok' : '', r, c); b.type = 'button'; b.onclick = function () { if (fini(c, f, x.apres)) b.classList.add('moi'); }; });
      var f = creer('p', '', '', c); f.setAttribute('role', 'status');
    },
    captcha: function (x, z, m, im) {
      var c = creer('div', 'ttm-captcha', '', z); creer('h3', '', x.q, c); var g = creer('div', 'grille', '', c); g.appendChild(im);
      for (var n = 1; n < 10; n++) { var b = creer('button', '', '', g); b.type = 'button'; b.setAttribute('aria-label', n + ' / 9'); b.setAttribute('aria-pressed', 'false'); b.onclick = function () { this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') !== 'true'); }; }
      var d = creer('div', 'bas-c', '', c), f = creer('p', '', '', d), v = creer('button', 'valider', x.b, d); v.type = 'button'; f.setAttribute('role', 'status'); v.onclick = function () { fini(c, f, x.apres); };
    },
    appel: function (x, z) {
      var h = creer('div', 'ttm-appel', '', z); creer('h3', '', x.nom, h); var f = creer('p', '', x.sous, h); f.setAttribute('role', 'status');
      var c = creer('div', 'ttm-deux', '', z);
      [[t.non, x.non, 'non'], [t.oui, x.oui, 'oui']].forEach(function (l) { var b = creer('button', l[2], l[0], c); b.type = 'button'; b.onclick = function () { fini(c, f, l[1]); }; });
    },
    erreur: function (x, z) {
      var c = creer('div', 'ttm-erreur', '', z); creer('h3', '', x.titre, c); var f = creer('p', '', x.txt, c); f.setAttribute('role', 'status'); var d = creer('div', '', '', c);
      x.b.forEach(function (l) { var b = creer('button', '', l, d); b.type = 'button'; b.onclick = function () { fini(c, f, x.apres); }; });
    },
    maj: function (x, z) { var c = creer('div', 'ttm-maj', '', z); creer('h3', '', x.titre, c); x.l.forEach(function (l, n) { pop(creer('p', '', l, c), n * 1.1 + .5); }); },
    duo: function (x, z, m, im) {
      [[x.a, m.img, m.plans[0]], [x.b, m.img2, m.plans[1]]].forEach(function (l, n) { var c = creer('div', 'ttm-cadre', '', z), i = n ? vignette(l[1], c) : c.appendChild(im); poser(i, l[2], l[1]); c.style.background = D.images[l[1]].c; if (n) pop(c, 2); creer('p', 'ttm-etiq', l[0], c); });
    },
    recherche: function (x, z) { var c = creer('div', 'ttm-rech', '', z); creer('h3', '', x.q, c); x.s.forEach(function (l, n) { pop(creer('p', '', l, c), n * 1.2 + .8); }); },
    facture: function (x, z) {
      var c = creer('div', 'ttm-ticket', '', z), lig = function (a, b, cl) { var p = creer('p', cl || '', '', c); creer('span', '', a, p); creer('span', '', b, p); return p; };
      creer('h3', '', x.titre, c); x.l.forEach(function (l, n) { pop(lig(l[0], l[1]), n * .9 + .5); }); pop(lig(x.tot[0], x.tot[1], 'tot'), x.l.length * .9 + .7); pop(creer('p', 'fin', x.bas, c), x.l.length * .9 + 2);
    },
    meteo: function (x, z) { var c = creer('div', 'ttm-meteo', '', z); creer('h3', '', x.titre, c); x.l.forEach(function (l, n) { var p = pop(creer('p', '', '', c), n + .4); creer('b', '', l[0], p); creer('span', '', l[1], p); }); },
    profil: function (x, z) {
      var c = creer('div', 'ttm-profil', '', z); creer('h3', '', x.nom, c); creer('small', '', x.km, c); var f = creer('p', '', x.bio, c), d = creer('div', 'ttm-deux', '', c); f.setAttribute('role', 'status');
      [x.non, x.oui].forEach(function (l, n) { var b = creer('button', n ? 'oui' : 'non', l, d); b.type = 'button'; b.onclick = function () { fini(d, f, x.apres); }; });
    },
    vocal: function (x, z) { var c = creer('div', 'ttm-vocal', '', z), o2 = creer('div', 'onde', '', c); for (var n = 0; n < 26; n++) creer('i', '', '', o2).style.height = 15 + (n * 37 % 83) + '%'; creer('b', '', x.dur, o2); pop(creer('p', '', x.txt, c), 2); },
    tier: function (x, z, m, im) {
      im.remove(); creer('h3', 'ttm-tiertitre', x.titre, z); var c = creer('div', 'ttm-tier', '', z);
      m.rangs.forEach(function (r, n) { var l = pop(creer('div', 'rang', '', c), n * 1.1 + .3); creer('b', '', r[0], l); if (!r[1]) creer('span', '', x.moi, l); else r[1].forEach(function (v) { var k = creer('div', 'ttm-cadre', '', l); k.style.background = D.images[v[0]].c; poser(vignette(v[0], k), [v[1], v[2], v[3] * .25], v[0]); }); });
    },
    gps: function (x, z) { creer('div', 'ttm-gps', x.haut, z); pop(creer('div', 'ttm-gps dessous', x.bas, z), 1.6); },
    mosaique: function (x, z, m, im) {
      im.remove(); creer('div', 'ttm-cri', x.haut, z); var g = creer('div', 'ttm-mos', '', z), e = m.plans[0];
      for (var n = 0; n < 9; n++) { var k = pop(creer('div', 'ttm-cadre', '', g), 1.6 + n * .22); poser(vignette(m.img, k), [e[0], e[1], e[2] * (.34 + n * .09), 50, 0, n % 2 ? -1 : 1], m.img); }
      pop(creer('div', 'ttm-cri dessous', x.bas, z), 3.9);
    },
    panneau: function (x, z) { var c = creer('div', 'ttm-panneau', '', z); creer('h3', '', x.haut, c); creer('strong', '', x.nb, c); pop(creer('p', '', x.bas, c), 2); }
  };
  function remplir(s) {
    if (s.firstChild) return;
    var m = s.ttm, i = D.images[m.img], x = m[lg], z = creer('div', 'ttm-scene f-' + m.k + (m.frit ? ' frit' : ''), '', s), im = vignette(m.img, z);
    z.style.background = m.fond || i.c;
    if (x.t) creer('div', 'ttm-cri', '', z).hidden = true;
    if (FORME[m.k]) FORME[m.k](x, z, m, im);
    var p = creer('div', 'ttm-pied', '', s), l = creer('p', '', '', p); creer('b', '', '@' + x.qui, l); if (x.leg) creer('span', '', x.leg, l);
    if (x.son) creer('p', 'ttm-son', x.son, p);
    var b = creer('p', 'ttm-source', '', p), toutes = m.rangs ? [].concat.apply([], m.rangs.map(function (r) { return (r[1] || []).map(function (v) { return v[0]; }); })) : m.img2 ? [m.img, m.img2] : [m.img], dit = {};
    toutes.forEach(function (c) { var w = D.images[c]; if (dit[w.o]) return; dit[w.o] = 1; var a = creer('a', '', D.oeuvres[w.o][lg], b); a.href = w.u; a.target = '_blank'; a.rel = 'noopener noreferrer'; });
    if (x.st) creer('span', '', x.st, b);
    plan(s, 0);
  }
  function aller(n) {
    if (n === ici || n < 0) return;
    ici = n;
    if (pages.length - n < 6) ajouter(6);
    pages.forEach(function (s, k) {
      if (k >= n - 2 && k <= n + AVANCE) remplir(s); else if (s.firstChild) s.textContent = '';
      s.classList.toggle('vue', k === n); s.inert = k !== n;
    });
    el.classList.toggle('ttm-debut', n === 0 && !aide.hidden);
    noter(pages[n].ttm); if (ouvert()) jouer(pages[n]);
    el.querySelector('.ttm-nav button').disabled = n === 0;
    if (n > 0) { aide.hidden = true; el.classList.remove('ttm-debut'); }
  }
  function glisser(d) {
    var c = pages[ici + d]; if (!c) return;
    var doux = !matchMedia('(prefers-reduced-motion:reduce)').matches;
    fil.scrollTo({ top: c.offsetTop - fil.offsetTop, behavior: doux ? 'smooth' : 'auto' });
  }
  function touche(e) {
    if (!ouvert()) return;
    var k = e.key;
    if (k === 'Escape') fermer();
    else if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && e.target.tagName !== 'BUTTON')) glisser(1);
    else if (k === 'ArrowUp' || k === 'PageUp') glisser(-1);
    else return;
    e.preventDefault(); e.stopPropagation();
  }
  function ouvert() { return !!el && el.dataset.etat === 'ouvert'; }
  function etat(v) { el.dataset.etat = v; boutons.forEach(function (b) { b.setAttribute('aria-pressed', v === 'ouvert'); }); }

  function monter(opt) {
    o = opt || {}; o.base = o.base || 'tictocum/'; lg = o.langue === 'en' ? 'en' : 'fr'; t = T[lg]; D = FOF.TTM_MEMES;
    clearTimeout(minuteur); if (el) el.remove(); pages = []; recents = []; ici = -1; lire();
    el = creer('aside', 'ttm'); el.lang = lg; el.setAttribute('aria-label', NOM); el.dataset.etat = 'ferme';
    el.innerHTML = '<div class="ttm-tete"><h2 class="ttm-nom">' + NOM + '</h2><div class="ttm-statut" aria-live="polite"></div><button type="button" class="ttm-fermer" aria-label="' + t.fermer + '">' + IC.croix + '</button></div>' +
      '<div class="ttm-fil" tabindex="0" role="region" aria-label="' + t.fil + '"></div><div class="ttm-nav"><button type="button" aria-label="' + t.avant + '">' + IC.fleche + '</button><button type="button" aria-label="' + t.suivant + '">' + IC.fleche + '</button></div>' +
      '<div class="ttm-aide" aria-hidden="true">' + (matchMedia('(pointer:coarse)').matches ? t.aide : t.aideSouris) + '</div><div class="ttm-tour" role="status"><b></b><i></i></div>';
    document.body.appendChild(el);
    fil = el.querySelector('.ttm-fil'); aide = el.querySelector('.ttm-aide');
    var n = el.querySelectorAll('.ttm-nav button');
    n[0].onclick = function () { glisser(-1); }; n[1].onclick = function () { glisser(1); };
    el.querySelector('.ttm-fermer').onclick = function () { fermer(); };
    fil.addEventListener('scroll', function () { if (fil.clientHeight) aller(Math.round(fil.scrollTop / fil.clientHeight)); }, { passive: true });
    // la fenêtre change de taille (téléphone tourné) : on reste sur la même page
    if (window.ResizeObserver) new ResizeObserver(function () { if (ici > 0) fil.scrollTop = ici * fil.clientHeight; }).observe(fil);
  }
  /* Ce qui passe toujours avant TicTocum : 'bataille' (ou toute fenêtre du jeu), 'tour' (c'est au joueur), sinon ''.
     Le jeu peut donner sa propre réponse avec monter({ occupe: fn }). */
  function visible(id) { var e = document.getElementById(id); return !!e && !e.hidden && !!e.firstElementChild; }
  function occupe() {
    if (o.occupe) return o.occupe() || '';
    if ((FOF.combatOuvert && FOF.combatOuvert()) || visible('modal') || visible('bugModal')) return 'bataille';
    var g = document.getElementById('game'); return g && g.dataset.phase && !g.classList.contains('attend') ? 'tour' : '';
  }
  function garde() {
    clearInterval(veille); veille = setInterval(function () {
      if (!ouvert()) return clearInterval(veille);
      var c = occupe(); if (c === 'tour') aToi(); else if (c) fermer();
    }, 250);
  }
  function ouvrir(txt) {
    if (occupe()) return false;
    if (!el) monter(o);
    clearTimeout(minuteur); if (txt) statut(txt);
    if (!ouvert()) rendreA = document.activeElement;
    etat('ouvert');
    if (ici < 0) aller(0); else { pages[ici].classList.add('vue'); jouer(pages[ici]); }
    fil.focus({ preventScroll: true }); garde(); return true;
  }
  function statut(txt) { if (el) el.querySelector('.ttm-statut').textContent = txt || ''; }
  function fermer() {
    if (!el || el.dataset.etat === 'ferme') return;
    clearTimeout(minuteur); clearTimeout(coupe); clearInterval(veille); etat('ferme');
    if (pages[ici]) pages[ici].classList.remove('vue');       // tout mouvement s'arrête
    if (rendreA && rendreA.isConnected) rendreA.focus({ preventScroll: true });
    if (o.surFermer) o.surFermer();
  }
  function aToi() {
    if (!ouvert()) return;
    clearTimeout(coupe); if (pages[ici]) pages[ici].classList.remove('vue');
    etat('tour'); el.querySelector('.ttm-tour b').textContent = t.toi;
    minuteur = setTimeout(fermer, 950);
  }
  function choix(z, fnMini) {
    z.className = 'ttm-choix'; z.innerHTML = '<button type="button">' + IC.de + '<span>' + t.mini + '</span></button><button type="button" aria-pressed="false">' + IC.rouleau + '<span>' + NOM + '</span></button>';
    var b = z.querySelectorAll('button'); boutons = [b[1]];
    b[0].onclick = function () { fermer(); if (fnMini) fnMini(); };
    b[1].onclick = function () { if (ouvert()) fermer(); else if (ouvrir() && o.surOuvrir) o.surOuvrir(); };
  }
  document.addEventListener('keydown', touche, true);
  FOF.TicTocum = { monter: monter, choix: choix, ouvrir: ouvrir, statut: statut, aToi: aToi, fermer: fermer, ouvert: ouvert, _plan: plan };
})(window.FOF = window.FOF || {});
