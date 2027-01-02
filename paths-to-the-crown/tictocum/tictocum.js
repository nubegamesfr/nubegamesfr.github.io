/* TicTocum : le fil d'attente en manuscrits, pendant le tour des autres. Module séparé : ne lit ni ne modifie la partie.
   Les mèmes vus et les réglages restent dans le navigateur du joueur. Les votes aussi, et ils sont comptés pour tous si votes.js
   est chargé (FOF.TTM_VOTES, ou monter({ votes: ... }) ; monter({ votes: null }) pour ne rien envoyer).
     FOF.TicTocum.monter({ base:'tictocum/', langue:'fr', surFermer: fn })   une fois, au chargement
     FOF.TicTocum.choix(element, fnMiniJeu)   dessine les deux boutons "Mini-jeu" et "TicTocum"
     FOF.TicTocum.ouvrir('Mathilde joue')     ouvre, ou reprend là où on en était
     FOF.TicTocum.statut('Henri joue')        change la ligne du haut
     FOF.TicTocum.aToi()                      c'est au joueur : pause, annonce, fermeture toute seule
     FOF.TicTocum.fermer()                    fermeture immédiate (bataille, échange proposé...)
     FOF.TicTocum.recevoir({ de:'Odon', meme:'s1-m48r-mp' })   un joueur a envoyé un mème : petite annonce, jamais par-dessus une bataille
     FOF.TicTocum.reglage(element)            dessine les deux interrupteurs (TicTocum, mèmes des autres joueurs)
     FOF.TicTocum.retirer(['id', ...])        les mèmes que les joueurs ont rejetés ne sortent plus
   Sons : vrais enregistrements (SOURCES-SONS.md), posés sur les mèmes qui ont une entrée dans D.sons (sons.js). monter({ volume: fn })
   peut donner le volume des bruitages (0 à 1) ; sinon il est lu dans les réglages du jeu.
   Fonctions que le jeu peut donner à monter() : voter(id, v) avec v = 1, -1 ou 0 ; joueurs() rend [{ id, nom }] ;
   envoyer(idJoueur, idMeme) rend une promesse ou rien.
   Sécurité : tant que le fil est ouvert, il regarde quatre fois par seconde si une bataille, une fenêtre du jeu ou le tour
   du joueur est arrivé, et laisse la place même si aucun appel n'a été fait. Voir occupe().
   Le nom affiché se change à un seul endroit : NOM, juste dessous. */
(function (FOF) {
  'use strict';
  var NOM = 'TicTocum';
  var CLE = 'fof-ttm-vus', FORCE = .32, ECART = 14, AVANCE = 3;
  var T = {
    fr: { mini: 'Mini-jeu', fermer: 'Fermer', oui: 'Répondre', non: 'Refuser', suivant: 'Suivant', avant: 'Précédent', aide: 'Glissez vers le haut', aideSouris: 'Molette ou flèches du clavier', toi: 'À vous de jouer', sonOui: 'Couper le son', sonNon: 'Remettre le son', aime: 'J\'aime', pas: 'J\'aime pas', plus: 'Noté, vous ne le verrez plus.', envoieTon: 'Envoie ton TicTocum', deJoueur: 'Par un joueur', horsVotes: 'Compteur injoignable. Votre vote est gardé.', envoi: 'Envoyer', envoiA: 'Envoyer à un joueur', tous: 'Tout le monde', aChacun: 'Choisissez un ou plusieurs joueurs', seul: 'Il faut un autre joueur : lancez une partie en ligne.', aQui: 'Envoyer à qui ?', parti: 'Envoyé à ', rate: 'Pas parti, réessayez.', attends: 'Doucement, un envoi toutes les 10 secondes.', recu: ' vous envoie un meme', voir: 'Voir', tard: 'Non merci', stop: 'Ne plus en recevoir', regFil: 'TicTocum', regFilD: 'Le fil de memes pendant le tour des autres', regRec: 'Memes des autres joueurs', regRecD: 'Laisser les joueurs de la partie vous en envoyer', fil: 'Fil de manuscrits', oubli: 'Effacer mes votes', oubliD: 'Vos j\'aime et j\'aime pas, ici et sur le serveur', oublie: 'C\'est effacé.', oubliNon: 'Le serveur ne répond pas. Réessayez plus tard.' },
    en: { mini: 'Mini-game', fermer: 'Close', oui: 'Answer', non: 'Decline', suivant: 'Next', avant: 'Previous', aide: 'Swipe up', aideSouris: 'Scroll or use the arrow keys', toi: 'Your turn', sonOui: 'Mute', sonNon: 'Unmute', aime: 'Like', pas: 'Dislike', plus: 'Noted. You won\'t see it again.', envoieTon: 'Send your TicTocum', deJoueur: 'By a player', horsVotes: 'Counter unreachable. Your vote is saved.', envoi: 'Send', envoiA: 'Send to a player', tous: 'Everyone', aChacun: 'Pick one or more players', seul: 'You need another player: start an online game.', aQui: 'Send to who?', parti: 'Sent to ', rate: 'Did not go through. Try again.', attends: 'Easy. One every 10 seconds.', recu: ' sent you a meme', voir: 'Watch', tard: 'No thanks', stop: 'Stop receiving these', regFil: 'TicTocum', regFilD: 'The meme feed during other players\' turns', regRec: 'Memes from other players', regRecD: 'Let players in your game send you memes', fil: 'Manuscript feed', oubli: 'Delete my votes', oubliD: 'Your likes and dislikes, here and on the server', oublie: 'All gone.', oubliNon: 'The server is not answering. Try again later.' }
  };
  var IC = {"fleche": "<svg viewBox=\"0 0 100 100\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M5.1 57.5L9.1 57.5L13.1 57.4L17.1 57.4L21.1 57.3L25.1 57.3L29.1 57.2L33.1 57.2L37.1 57.1L41.1 57.1L45.1 57.1L49.1 57L53.1 57L57.1 56.9L61.1 56.9L65.1 56.8L69.1 56.8L73.1 56.8L77.1 56.7L76.9 42.7L72.9 42.8L68.9 42.8L64.9 42.8L60.9 42.9L56.9 42.9L52.9 43L48.9 43L44.9 43.1L40.9 43.1L36.9 43.1L32.9 43.2L28.9 43.2L24.9 43.3L20.9 43.3L16.9 43.4L12.9 43.4L8.9 43.5L4.9 43.5Z\"/><path fill-rule=\"evenodd\" d=\"M51.2 22.1L54.1 24.8L57 27.6L59.9 30.3L62.8 33.1L65.7 35.8L68.6 38.6L71.5 41.3L74.4 44.1L77.3 46.8L80.2 49.6L83.2 52.3L86.1 55.1L95.7 44.9L92.8 42.2L89.9 39.4L87 36.7L84.1 33.9L81.2 31.2L78.2 28.4L75.3 25.7L72.4 22.9L69.5 20.2L66.6 17.4L63.7 14.7L60.8 11.9Z\"/><path fill-rule=\"evenodd\" d=\"M60.8 89.1L63.7 86.3L66.6 83.6L69.5 80.8L72.4 78.1L75.3 75.3L78.2 72.6L81.2 69.8L84.1 67.1L87 64.3L89.9 61.6L92.8 58.8L95.7 56.1L86.1 45.9L83.2 48.7L80.2 51.4L77.3 54.2L74.4 56.9L71.5 59.7L68.6 62.4L65.7 65.2L62.8 67.9L59.9 70.7L57 73.4L54.1 76.2L51.2 78.9Z\"/></svg>", "croix": "<svg viewBox=\"0 0 100 100\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M12.3 20.5L15.1 23.4L17.9 26.3L20.6 29.2L23.3 32.2L26 35.1L28.7 38.1L31.4 41L34.1 44L36.8 46.9L39.5 49.9L42.3 52.8L45.1 55.7L47.9 58.5L50.7 61.3L53.6 64.1L56.5 66.9L59.4 69.6L62.3 72.4L65.2 75.1L68.1 77.8L71 80.6L73.9 83.4L76.8 86.2L79.6 89.1L88.2 80.7L85.4 77.8L82.7 74.9L80 71.9L77.3 68.9L74.7 65.9L72 62.9L69.4 59.9L66.7 57L64 54L61.3 51L58.6 48.1L55.8 45.2L53 42.4L50.2 39.5L47.3 36.7L44.5 33.9L41.6 31.1L38.7 28.3L35.9 25.6L33 22.8L30.1 20L27.3 17.2L24.5 14.3L21.7 11.5Z\"/><path fill-rule=\"evenodd\" d=\"M79.7 10.8L76.9 13.6L74 16.4L71.1 19.2L68.2 21.9L65.3 24.7L62.4 27.4L59.4 30.1L56.5 32.8L53.6 35.6L50.7 38.3L47.8 41.1L45 43.9L42.2 46.8L39.4 49.7L36.6 52.6L33.9 55.5L31.2 58.4L28.4 61.3L25.7 64.3L23 67.2L20.3 70.1L17.5 73L14.8 75.9L12 78.8L21.2 87.9L24.1 85.1L26.9 82.3L29.8 79.5L32.7 76.8L35.6 74L38.5 71.2L41.4 68.5L44.3 65.7L47.1 62.9L50 60.1L52.8 57.3L55.6 54.4L58.4 51.6L61.2 48.7L63.9 45.7L66.6 42.8L69.3 39.8L71.9 36.8L74.6 33.8L77.3 30.9L80 27.9L82.7 25L85.5 22.1L88.3 19.2Z\"/></svg>", "de": "<svg viewBox=\"0 0 100 100\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M11.4 88.5L15.4 88.5L19.4 88.4L23.4 88.4L27.4 88.3L31.4 88.3L35.4 88.3L39.4 88.2L43.4 88.2L47.4 88.1L51.4 88.1L55.4 88L59.4 88L63.4 88L67.4 87.9L71.4 87.9L75.4 87.8L79.4 87.8L83.4 87.8L87.4 87.7L86.6 10.7L82.6 10.8L78.6 10.8L74.6 10.8L70.6 10.9L66.6 10.9L62.6 11L58.6 11L54.6 11.1L50.6 11.1L46.6 11.1L42.6 11.2L38.6 11.2L34.6 11.3L30.6 11.3L26.6 11.3L22.6 11.4L18.6 11.4L14.6 11.5L10.6 11.5ZM36 29L34.3 33.3L30.6 35.8L26 35.1L22.7 32L22.3 27.5L24.6 23.5L29 22.2L33.4 23.5L35.7 27.5ZM78 29L76.3 33.3L72.6 35.8L68 35.1L64.7 32L64.3 27.5L66.6 23.5L71 22.2L75.4 23.5L77.7 27.5ZM57 50L55.3 54.3L51.6 56.8L47 56.1L43.7 53L43.3 48.5L45.6 44.5L50 43.2L54.4 44.5L56.7 48.5ZM36 71L34.3 75.3L30.6 77.8L26 77.1L22.7 74L22.3 69.5L24.6 65.5L29 64.2L33.4 65.5L35.7 69.5ZM78 71L76.3 75.3L72.6 77.8L68 77.1L64.7 74L64.3 69.5L66.6 65.5L71 64.2L75.4 65.5L77.7 69.5Z\"/></svg>", "rouleau": "<svg viewBox=\"0 0 100 100\" fill=\"currentColor\" aria-hidden=\"true\"><path fill-rule=\"evenodd\" d=\"M15 25L15 29L15 33L15 37L15 41L15 45L15 49L15 53L15 57L15 61L15 65L15 69L15 73L85 73L85 69L85 65L85 61L85 57L85 53L85 49L85 45L85 41L85 37L85 33L85 29L85 25ZM27 34L31.6 34L36.2 34L40.8 34L45.4 34L50 34L54.6 34L59.2 34L63.8 34L68.4 34L73 34L73 38.8L71.5 42L66.9 42L62.3 42L57.7 42L53.1 42L48.5 42L43.9 42L39.3 42L34.7 42L30.1 42L27 40.4L27 35.6ZM27 55L31.5 55L36 55L40.5 55L45 55L49.5 55L54 55L58.5 55L60 58.2L60 63L55.5 63L51 63L46.5 63L42 63L37.5 63L33 63L28.5 63L27 59.8Z\"/><path fill-rule=\"evenodd\" fill=\"#e02234\" d=\"M3.1 21L7.1 21L11.1 20.9L15.1 20.9L19.1 20.9L23.1 20.8L27.1 20.8L31.1 20.8L35.1 20.7L39.1 20.7L43.1 20.7L47.1 20.6L51.1 20.6L55.1 20.6L59.1 20.5L63.1 20.5L67.1 20.5L71.1 20.4L75.1 20.4L79.1 20.4L83.1 20.3L87.1 20.3L91.1 20.3L95.1 20.2L94.9 2.2L90.9 2.3L86.9 2.3L82.9 2.3L78.9 2.4L74.9 2.4L70.9 2.4L66.9 2.5L62.9 2.5L58.9 2.5L54.9 2.6L50.9 2.6L46.9 2.6L42.9 2.7L38.9 2.7L34.9 2.7L30.9 2.8L26.9 2.8L22.9 2.8L18.9 2.9L14.9 2.9L10.9 2.9L6.9 3L2.9 3Z\"/><path fill-rule=\"evenodd\" fill=\"#e02234\" d=\"M3.1 97L7.1 97L11.1 96.9L15.1 96.9L19.1 96.9L23.1 96.8L27.1 96.8L31.1 96.8L35.1 96.7L39.1 96.7L43.1 96.7L47.1 96.6L51.1 96.6L55.1 96.6L59.1 96.5L63.1 96.5L67.1 96.5L71.1 96.4L75.1 96.4L79.1 96.4L83.1 96.3L87.1 96.3L91.1 96.3L95.1 96.2L94.9 78.2L90.9 78.3L86.9 78.3L82.9 78.3L78.9 78.4L74.9 78.4L70.9 78.4L66.9 78.5L62.9 78.5L58.9 78.5L54.9 78.6L50.9 78.6L46.9 78.6L42.9 78.7L38.9 78.7L34.9 78.7L30.9 78.8L26.9 78.8L22.9 78.8L18.9 78.9L14.9 78.9L10.9 78.9L6.9 79L2.9 79Z\"/></svg>"};
  // coeur et pouce vers le bas, en aplats comme les icônes du jeu
  IC.coeur = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M50 90C33 74 9 57 8 34 7 20 17 10 29 11 39 11 46 17 50 26 55 16 62 10 73 11 85 12 93 22 92 35 90 57 67 74 50 90Z"/></svg>';
  IC.pouce = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M6 12L25 11 26 56 7 57ZM32 13C45 7 62 8 79 10 85 11 87 17 84 22 90 24 91 31 87 35 92 38 92 45 88 48 91 52 89 59 83 60L60 61C63 71 64 82 60 90 57 95 49 94 48 88 46 76 41 66 32 57Z"/></svg>';
  // le logo : un luth en forme de note, d'une seule couleur
  IC.logo = '<svg viewBox="-4 -2 108 104" class="ttm-logo" aria-hidden="true"><g fill-rule="evenodd" transform="rotate(20 50 55) translate(-1 -3) scale(.97)"><path fill="currentColor" d="M45 46L46 17C46 12 48 9 52 9L80 21C84 23 84 27 82 30L78 38L56 28L55 46C60 54 80 62 80 80C80 94 66 101 50 101C34 101 20 94 20 80C20 62 40 54 45 46ZM50 66C45 66 41 69 41 74C41 79 45 82 50 82C55 82 59 79 59 74C59 69 55 66 50 66ZM38 90L62 90L63 94L37 94ZM60 12L63 3L68 5L65 14ZM72 17L76 8L81 10L77 19ZM62 29L59 38L64 40L67 31Z"/></g></svg>';
  IC.plus = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M41 10L58 8 59 41 92 42 90 59 59 58 57 92 41 90 42 59 9 57 10 41 42 42Z"/></svg>';
  IC.plume = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M5 47L94 8 72 92 49 66 37 86 33 59 78 23 26 54Z"/></svg>';
  IC.son = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M6 36L24 36 47 14 49 86 24 65 5 64Z"/><path class="onde-son" d="M60 34L68 28C78 41 78 59 67 73L59 66C67 55 67 45 60 34ZM75 21L83 15C98 37 98 65 82 87L74 80C86 61 86 40 75 21Z"/><path class="croix-son" d="M59 37L66 30 78 43 90 30 97 37 85 50 97 63 90 70 78 57 66 70 59 63 71 50Z"/></svg>';
  var CV = 'fof-ttm-votes', CR = 'fof-ttm-reglages', votes = {}, reg = {}, retires = {}, attente = [], guet = 0, dernierEnvoi = 0, derniers = {}, mot, reglages = [];
  var D = null, t = T.fr, lg = 'fr', o = {}, el, fil, aide, pages = [], ici = -1, vus = [], recents = [], minuteur = 0, coupe = 0, veille = 0, boutons = [], rendreA = null;

  function lire() { try { vus = JSON.parse(localStorage.getItem(CLE)) || []; } catch (e) { vus = []; } votes = lisJ(CV); envoyes = lisJ(CE); reg = lisJ(CR); }
  function lisJ(c) { try { return JSON.parse(localStorage.getItem(c)) || {}; } catch (e) { return {}; } }
  function ecrisJ(c, v) { try { localStorage.setItem(c, JSON.stringify(v)); } catch (e) {} }

  /* ---- les votes de tous. Chaque appareil garde ses votes (votes) et ce que le serveur a déjà reçu (envoyes) : la différence est ce
     qui reste à envoyer. Une panne ne se voit pas, le vote part à la prochaine occasion. ---- */
  var CE = 'fof-ttm-envoyes', CI = 'fof-ttm-votant', envoyes = {}, totaux = null, dateTot = 0, part = false, panne = 0, recul = 1, barres = [], muetS = false;   // muetS : le serveur n'a pas répondu
  function serveur() { var s = o.votes === undefined ? FOF.TTM_VOTES : o.votes; return s && s.voter && s.totaux ? s : null; }
  function votant(creer) {
    try {
      var n = localStorage.getItem(CI); if (/^[0-9a-f]{32}$/.test(n || '')) return n; if (!creer) return '';
      var a = new Uint8Array(16); crypto.getRandomValues(a); n = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      localStorage.setItem(CI, n); return localStorage.getItem(CI) === n ? n : '';
    } catch (e) { return ''; }   // stockage interdit : on ne compte pas, sinon la même personne voterait dix fois
  }
  function compter() {   // les totaux, au plus toutes les 5 minutes
    var s = serveur(); if (!s || Date.now() < panne || Date.now() - dateTot < (totaux ? 300000 : 15000)) return;
    dateTot = Date.now(); var avant = Object.assign({}, envoyes);
    Promise.resolve().then(function () { return s.totaux(); }).then(function (l) {
      if (!Array.isArray(l)) throw 0; muetS = false; totaux = Object.create(null);
      l.forEach(function (x) { totaux[x.meme] = { aime: +x.aime || 0, pas: +x.pas || 0, moi: avant[x.meme] || 0 }; });
      rafraichir(); pousser();
    }).catch(function () { panne = Date.now() + 120000; muetS = true; rafraichir(); });
  }
  function pousser() {
    var s = serveur(), id, k; if (!s || part || Date.now() < panne) return;
    for (k in votes) if (votes[k] !== envoyes[k]) { id = k; break; }
    if (!id) for (k in envoyes) if (!votes[k]) { id = k; break; }
    if (!id) return; var n = votant(true), v = votes[id] || 0; if (!n) return; part = true;
    Promise.resolve().then(function () { return s.voter(n, id, v); }).then(function (r) {
      part = false; if (!r || r.refus === 'doucement') throw 0; recul = 1;
      if (v) envoyes[id] = v; else delete envoyes[id]; ecrisJ(CE, envoyes);
      if (!r.refus && totaux) { totaux[id] = { aime: +r.aime || 0, pas: +r.pas || 0, moi: v }; rafraichir(); }
      setTimeout(pousser, 120);
    }).catch(function () { part = false; panne = Date.now() + 60000 * recul; setTimeout(pousser, 60000 * recul + 1000); recul = Math.min(60, recul * 2); });   // 1, 2, 4 minutes... jusqu'à une heure
  }
  function nombre(id, sens) {   // ce que dit le serveur, avec mon vote du moment à la place de celui qu'il connaît
    if (!totaux) return null; var x = totaux[id] || { aime: 0, pas: 0, moi: 0 };
    return Math.max(0, (sens > 0 ? x.aime : x.pas) - (x.moi === sens) + (votes[id] === sens));
  }
  function court(n) { if (n < 1000) return '' + n; var k = n < 1e6 ? n / 1e3 : n / 1e6, m = k < 10 ? Math.floor(k * 10) / 10 : Math.floor(k); return ('' + m).replace('.', lg === 'fr' ? ',' : '.') + (lg === 'fr' ? '\u00a0' : '') + (n < 1e6 ? 'k' : 'M'); }
  function rafraichir() { barres = barres.filter(function (f) { return f(); }); }
  function oublier() {
    var n = votant(), s = serveur(), vide = function () { votes = {}; envoyes = {}; totaux = null; dateTot = 0; ecrisJ(CV, votes); ecrisJ(CE, envoyes); try { localStorage.removeItem(CI); } catch (e) {} compter(); rafraichir(); };
    if (!n || !s || !s.oublier) { vide(); return Promise.resolve(); }
    return Promise.resolve().then(function () { return s.oublier(n); }).then(vide);
  }

  /* L'âge de celui qui regarde : age() vient du jeu (monter({ age: fonction })) et rend 18 (18 ans et plus), 15 (15 à 17 ans) ou 0.
     Pas de réponse, erreur, autre chose : 0. Memes 18+ : dans le fil à 18 seulement ; envoyés par un ami, dès 15, avec l'image pixelisée. */
  function age() { try { var a = o.age ? o.age() : 0; return a === 18 || a === 15 ? a : 0; } catch (e) { return 0; } }
  function interdit(m, recu) { return (D.adultes || []).indexOf(m.id) >= 0 && age() < (recu ? 15 : 18); }
  function jete(m) { return votes[m.id] === -1 || retires[m.id]; }
  function noter(m) { if (m !== INVITE && vus.indexOf(m.id) < 0) { vus.push(m.id); try { localStorage.setItem(CLE, JSON.stringify(vus)); } catch (e) {} } }

  /* L'ordre : d'abord tout ce que le joueur n'a jamais vu. Jamais deux fois la même image à moins de
     ECART pages, ni la même forme de blague à moins de 3 pages. Quand tout est vu, on rebat les cartes. */
  function tirer() {
    var pris = {};
    vus.forEach(function (v) { pris[v] = 1; });
    recents.forEach(function (m) { pris[m.id] = 1; });
    var loin = function (m) { return !recents.slice(-Math.min(ECART, D.memes.length >> 1)).some(function (r) { return r.img === m.img; }); };
    var permis = D.memes.filter(function (m) { return !interdit(m) && !retires[m.id]; }), tous = permis.filter(function (m) { return !jete(m); }); if (tous.length < 30) tous = permis;
    var neufs = tous.filter(function (m) { return !pris[m.id]; });
    if (!neufs.length) { vus = []; recents = recents.slice(-Math.min(ECART, D.memes.length >> 1)); pris = {}; recents.forEach(function (m) { pris[m.id] = 1; }); neufs = tous.filter(function (m) { return !pris[m.id]; }); }
    var ok = neufs.filter(loin), formes = recents.slice(-2).map(function (r) { return r.k; }), mieux = ok.filter(function (m) { return formes.indexOf(m.k) < 0; });
    // un meme très connu (champ « vrai ») une page sur deux, tant qu'il en reste que le joueur n'a pas vus
    var der = recents[recents.length - 1], connu = !!der && !der.vrai, ce = ok.filter(function (m) { return !!m.vrai === connu; });
    if (ce.length) { ok = ce; mieux = ok.filter(function (m) { return formes.indexOf(m.k) < 0; }); } else connu = false;
    // les premières pages suivent l'ordre choisi dans memes.js (ordre), pour bien commencer
    for (var j = 0; !connu && j < (D.ordre || []).length; j++) { var q = ok.filter(function (m) { return m.id === D.ordre[j]; }); if (q.length) { mieux = q; break; } }
    var l = mieux.length ? mieux : ok.length ? ok : neufs.length ? neufs : tous, m = l[Math.floor(Math.random() * l.length)];
    recents.push(m); return m;
  }
  var INVITE = { id: 'invite', k: 'invite', img: 'm145v', plans: [[50, 50, 112]], fr: {}, en: {} };   // la page « Envoie ton TicTocum », si envois.js est chargé
  function ajouter(n) {
    while (n--) { var s = document.createElement('section'); s.className = 'ttm-page'; s.ttm = FOF.TTM_ENVOIS && pages.length % 16 === 5 ? INVITE : tirer(); fil.appendChild(s); pages.push(s); }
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
    if (m.k === 'film') return film(s, k); if (m.k === 'invite') return;
    if (m.k !== 'duo' && m.k !== 'tier' && m.k !== 'mosaique' && m.k !== 'grille') poser(s.querySelector('.ttm-img'), e[3] || !k || k < m.plans.length - 1 ? e : [e[0], e[1], e[2], 44, e[4], e[5]], m.img);
    if (tx && m[lg].t) { var l = m[lg].t, q = l[k] || ''; tx.textContent = propre(q); tx.hidden = !q; tx.dataset.n = k; tx.classList.toggle('enorme', k === m.plans.length - 1 && k > 0 && q.length < 30 && m.k !== 'com'); tx.classList.toggle('long', q.length > 14); }
    s.querySelector('.ttm-scene').classList.toggle('coup', k > 0);
  }
  /* film : une petite vidéo tournée en 1300. Chaque plan peut changer d'image ; les commentaires arrivent après la chute. */
  function film(s, k) {
    var m = s.ttm, x = m[lg], e = m.plans[k], c = e[6] || m.img, st = s.querySelector('.ttm-soust'), b = s.querySelector('.ttm-film');
    s.querySelectorAll('.ttm-img').forEach(function (i) { var oui = i.dataset.c === c; i.hidden = !oui; if (oui) poser(i, [e[0], e[1], e[2], e[3] || 46, 0, e[5]], c); if (oui && m.pale) i.style.filter = 'saturate(' + (1 - k * .48) + ') brightness(' + (1 + k * .16) + ')'; if (oui && m.filtres) i.style.filter = m.filtres[k] || ''; });
    s.querySelector('.ttm-scene').style.background = D.images[c].c;
    st.textContent = propre(x.t[k] || ''); st.hidden = !x.t[k]; b.classList.toggle('ttm-fin', k === m.plans.length - 1);
    s.querySelector('.ttm-scene').classList.toggle('coup', k > 0);
  }
  function duree(m, k) { return m.k === 'film' ? 1150 + 52 * (m[lg].t[k] || '').length + (k ? 0 : 20 * (m[lg].titre || '').length) : 0; }
  function jouer(s) {
    clearTimeout(coupe); taire(.25); partition(s); var k = 0, p = s.ttm.plans, tour = 0; plan(s, 0);
    if (p.length < 2) return;
    (function suite() { coupe = setTimeout(function () { k++; if (k >= p.length) { if (s.ttm.k === 'com' || s.ttm[lg].com) return; k = 0; tour++; } plan(s, k); if (!tour) sonner(s.ttm, 'p' + k); suite(); }, p[k][4] || duree(s.ttm, k) || (k === p.length - 1 ? 3200 : k ? 1500 : 2400)); })();
  }
  /* ---- sons ---- rien ne se charge tant qu'un mème sonore n'est pas affiché. Le son d'un mème joue une fois, au premier passage.
     En changeant de page il s'éteint doucement ; bataille ou tour du joueur : fondu de 0,12 s et silence. */
  var ctx = null, sortie = null, prets = {}, actifs = [], prevus = [];
  function niveau() {
    if (reg.son === false) return 0;
    if (o.volume) return Math.max(0, Math.min(1, +o.volume() || 0));
    if (FOF.sfxOn && !FOF.sfxOn()) return 0;
    var v = lisJ('fof-music').sfx; return typeof v === 'number' ? v : .8;
  }
  function charger(n) {
    return prets[n] = prets[n] || octets(lienSon(n)).then(function (b) { return new Promise(function (oui, non) { ctx.decodeAudioData(b, oui, non); }); }).catch(function (e) { delete prets[n]; throw e; });
  }
  function octets(u) {
    if (u.indexOf('data:') === 0) return Promise.resolve(Uint8Array.from(atob(u.split(',')[1]), function (c) { return c.charCodeAt(0); }).buffer);
    return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); });
  }
  function lienSon(n) { return (o.sons && o.sons[n]) || o.base + 'sons/' + n + '.mp3'; }
  function audio() {
    if (!ctx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ctx = new A(); sortie = ctx.createGain(); sortie.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume(); return true;
  }
  function bruit(n, force) {
    var v = niveau(), lot = actifs; if (!v || document.hidden || !audio()) return;
    sortie.gain.cancelScheduledValues(0); sortie.gain.value = v * FORCE;
    charger(n).then(function (b) {
      if (lot !== actifs || !ouvert()) return;
      var g = ctx.createGain(), s = ctx.createBufferSource(); g.gain.value = force || 1; s.buffer = b; s.connect(g); g.connect(sortie); s.start(); actifs.push([s, g]);
    }, function () {});
  }
  /* le volume ou la coupure des bruitages du jeu a changé pendant un son : il suit tout de suite. Onglet caché : silence. */
  function suivre() { if (!sortie) return; var v = document.hidden ? 0 : niveau(); if (v) sortie.gain.setTargetAtTime(v * FORCE, ctx.currentTime, .03); else if (actifs.length || prevus.length) taire(.12); }
  function taire(d) {
    prevus.forEach(clearTimeout); prevus = []; var l = actifs; actifs = [];
    l.forEach(function (x) { try { var n = ctx.currentTime, p = x[1].gain; p.setValueAtTime(p.value, n); p.linearRampToValueAtTime(0, n + d); x[0].stop(n + d + .03); } catch (e) {} });
  }
  /* D.sons[id] = [[moment, son, force], ...] : moment en ms depuis l'arrivée, 'p1' = au plan 1, 'clic' = au clic dans le mème */
  function sonner(m, quand) { ((D.sons || {})[m.id] || []).forEach(function (x) { if (x[0] === quand) { if (x[3]) prevus.push(setTimeout(function () { bruit(x[1], x[2]); }, x[3])); else bruit(x[1], x[2]); } }); }
  function partition(s) {
    var l = (D.sons || {})[s.ttm.id]; if (!l) return;
    if (niveau() && audio()) l.forEach(function (x) { charger(x[1]).catch(function () {}); });
    l.forEach(function (x) { if (typeof x[0] === 'number') prevus.push(setTimeout(function () { bruit(x[1], x[2]); }, x[0])); });
  }
  function pop(e, n) { e.classList.add('pop'); e.style.setProperty('--i', n); return e; }
  /* un seul choix par page : la réponse s'affiche, les boutons se figent */
  function fini(c, f, txt) { if (c.classList.contains('fait')) return false; c.classList.add('fait'); f.textContent = propre(txt); sonner(pages[ici].ttm, 'clic'); return true; }
  function lien(cle) { return (o.images && o.images[cle]) || o.base + 'img/' + (age() === 18 && D.fichiers18 && D.fichiers18[cle] || cle) + '.webp'; }
  function vignette(cle, p) { var i = creer('img', 'ttm-img', '', p); i.alt = ''; i.decoding = 'async'; i.src = lien(cle); return i; }
  var FORME = {
    film: function (x, z, m, im) {
      im.dataset.c = m.img; im.hidden = true;
      m.plans.forEach(function (e) { if (e[6] && !z.querySelector('[data-c="' + e[6] + '"]')) { var i = vignette(e[6], z); i.dataset.c = e[6]; i.hidden = true; } });
      if (x.titre) creer('div', 'ttm-accroche', x.titre, z);
      if (x.re) { var q = creer('div', 'ttm-accroche re', '', z); creer('small', '', (lg === 'fr' ? 'Réponse à ' : 'Replying to ') + x.re[0], q); creer('span', '', x.re[1], q); }
      var b = creer('div', 'ttm-film', '', z); creer('p', 'ttm-soust', '', b);
      if (x.com) { var c = creer('div', 'ttm-avisfilm', '', b); x.com.forEach(function (l, n) { var p = pop(creer('p', '', '', c), 1.5 + n * 1.5); creer('b', '', l[0], p); p.appendChild(document.createTextNode(' ' + propre(l[1]))); }); }
    },
    /* fausse pub louche : la croix minuscule s'enfuit, et finit par gagner */
    louche: function (x, z) {
      var c = creer('div', 'ttm-louche', '', z), n = 0, v = creer('button', 'ttm-croixette', '×', c); v.type = 'button'; v.setAttribute('aria-label', t.fermer);
      creer('h3', '', x.titre, c); var f = creer('p', '', x.txt, c), g = creer('button', 'go', x.go, c); f.setAttribute('role', 'status'); g.type = 'button';
      v.onclick = function () { c.dataset.n = ++n; f.textContent = propre(x.fuite[Math.min(n, x.fuite.length) - 1]); if (n >= x.fuite.length) v.remove(); };
      g.onclick = function () { if (fini(c, f, x.apres)) v.remove(); };
    },
    pochette: function (x, z, m, im) {
      var c = creer('div', 'ttm-pochette', '', z), k = creer('div', 'ttm-cadre', '', c); k.appendChild(im); creer('b', '', x.nom, k); creer('strong', '', x.titre, k);
      var l = creer('ol', '', '', c); x.l.forEach(function (y, n) { pop(creer('li', '', y, l), n * .9 + .8); }); pop(creer('p', '', x.bas, c), x.l.length * .9 + 1.2);
    },
    abo: function (x, z) {
      creer('div', 'ttm-abonom', x.site, z); var v = creer('div', 'ttm-abov', '', z); creer('span', '', x.flou, v);
      var c = creer('div', 'ttm-fiche ttm-abo', '', z); creer('h3', '', x.nom, c); creer('small', '', x.chiffres, c); var f = creer('p', '', x.txt, c); f.setAttribute('role', 'status');
      x.l.forEach(function (l) { var b = creer('button', '', '', c); b.type = 'button'; creer('span', '', l[0], b); creer('b', '', l[1], b); b.onclick = function () { if (fini(c, f, l[2])) v.classList.add('ouvre'); }; });
    },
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
        b.onclick = function () { if (fini(c, f, x.apres)) b.classList.add('moi'); };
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
    erreur: function (x, z) {
      var c = creer('div', 'ttm-erreur', '', z); creer('h3', '', x.titre, c); var f = creer('p', '', x.txt, c); f.setAttribute('role', 'status'); var d = creer('div', '', '', c);
      x.b.forEach(function (l) { var b = creer('button', '', l, d); b.type = 'button'; b.onclick = function () { fini(c, f, x.apres); }; });
    },
    maj: function (x, z) { var c = creer('div', 'ttm-maj', '', z); creer('h3', '', x.titre, c); x.l.forEach(function (l, n) { pop(creer('p', '', l, c), n * 1.1 + .5); }); },
    /* légende : un bandeau facultatif, puis des mots collés sur l'image comme etiq (4e valeur : 'bulle' pour une réplique) */
    legende: function (x, z, m, im) { if (x.titre) creer('div', 'ttm-accroche', x.titre, z); FORME.etiq(x, z, m, im); },
    /* lignes : deux à quatre cases empilées, image d'un côté, texte de l'autre. m.cases = [image, x %, y %, largeur en % de la case, sens] ; m.gauche : image à gauche */
    lignes: function (x, z, m, im) {
      im.remove(); z.classList.add('n' + x.l.length); if (m.gauche) z.classList.add('gauche');
      x.l.forEach(function (l, n) { var e = m.cases[n], r = pop(creer('div', 'ttm-ligne', '', z), n * 1.1 + .2), k = creer('div', 'ttm-cadre', '', r); k.style.background = D.images[e[0]].c; poser(vignette(e[0], k), [e[1], e[2], e[3] * .5, 50, 0, e[4] || 1], e[0]); creer('p', '', l, r); });
    },
    duo: function (x, z, m, im) {
      [[x.a, m.img, m.plans[0]], [x.b, m.img2, m.plans[1]]].forEach(function (l, n) { var c = creer('div', 'ttm-cadre', '', z), i = n ? vignette(l[1], c) : c.appendChild(im); poser(i, l[2], l[1]); c.style.background = D.images[l[1]].c; if (n) pop(c, 2); creer('p', 'ttm-etiq', l[0], c); });
    },
    recherche: function (x, z) { var c = creer('div', 'ttm-rech', '', z); creer('h3', '', x.q, c); x.s.forEach(function (l, n) { pop(creer('p', '', l, c), n * 1.2 + .8); }); },
    facture: function (x, z) {
      var c = creer('div', 'ttm-ticket', '', z), lig = function (a, b, cl) { var p = creer('p', cl || '', '', c); creer('span', '', a, p); creer('span', '', b, p); return p; };
      creer('h3', '', x.titre, c); x.l.forEach(function (l, n) { pop(lig(l[0], l[1]), n * .9 + .5); }); pop(lig(x.tot[0], x.tot[1], 'tot'), x.l.length * .9 + .7); pop(creer('p', 'ttm-fin', x.bas, c), x.l.length * .9 + 2);
    },
    meteo: function (x, z) { var c = creer('div', 'ttm-meteo', '', z); creer('h3', '', x.titre, c); x.l.forEach(function (l, n) { var p = pop(creer('p', '', '', c), n + .4); creer('b', '', l[0], p); creer('span', '', l[1], p); }); },
    profil: function (x, z) {
      var c = creer('div', 'ttm-profil', '', z); creer('h3', '', x.nom, c); creer('small', '', x.km, c); var f = creer('p', '', x.bio, c), d = creer('div', 'ttm-deux', '', c); f.setAttribute('role', 'status');
      [x.non, x.oui].forEach(function (l, n) { var b = creer('button', n ? 'oui' : 'non', l, d); b.type = 'button'; b.onclick = function () { fini(d, f, x.apres); }; });
    },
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
    /* 25 cases ; m.cases = [image, x %, y %, largeur en % de la case]. m.reste : la seule case qui survit à la chute */
    grille: function (x, z, m, im) {
      im.remove(); creer('h3', 'ttm-tiertitre', x.titre, z); var g = creer('div', 'ttm-25' + (m.reste === undefined ? '' : ' tri'), '', z);
      x.l.forEach(function (l, n) { var e = m.cases[n % m.cases.length], k = creer('div', 'ttm-cadre' + (n === m.reste ? ' reste' : ''), '', g); k.style.background = D.images[e[0]].c; poser(vignette(e[0], k), [e[1], e[2], e[3] * .2, 42], e[0]); creer('span', '', l, k); });
      pop(creer('p', 'ttm-25bas', x.bas, z), m.reste === undefined ? 3 : 4.2);
    },
    cookies: function (x, z) { var c = creer('div', 'ttm-fiche ttm-cookies', '', z); creer('h3', '', x.titre, c); var f = creer('p', '', x.txt, c), d = creer('div', '', '', c); f.setAttribute('role', 'status'); x.b.forEach(function (l) { var b = creer('button', '', l, d); b.type = 'button'; b.onclick = function () { fini(c, f, x.apres); }; }); },
    mdp: function (x, z) { var c = creer('div', 'ttm-fiche ttm-mdp', '', z); creer('h3', '', x.titre, c); creer('div', 'champ', x.champ, c); x.r.forEach(function (l, n) { pop(creer('p', l[1] ? 'ok' : 'ko', l[0], c), n * 1.1 + .6); }); },
    pub: function (x, z) { creer('div', 'ttm-pubt', x.pub, z); var c = creer('div', 'ttm-pub', '', z), d = creer('div', '', '', c); creer('b', '', x.nom, d); creer('p', '', x.txt, d); creer('span', 'go', x.go, c); var b = creer('button', 'ttm-passer', x.passer, z); b.type = 'button'; b.onclick = function () { b.textContent = propre(x.apres); }; },
    suivi: function (x, z) { var c = creer('div', 'ttm-fiche ttm-suivi', '', z); creer('h3', '', x.titre, c); x.l.forEach(function (l, n) { var p = pop(creer('p', '', '', c), n * 1.1 + .4); creer('b', '', l[0], p); creer('span', '', l[1], p); }); },
    temps: function (x, z) { var c = creer('div', 'ttm-fiche ttm-temps', '', z); creer('h3', '', x.titre, c); creer('strong', '', x.tot, c); x.l.forEach(function (l, n) { var p = pop(creer('p', '', '', c), n * .9 + .5); creer('span', '', l[0], p); creer('b', '', l[1], p); creer('i', '', '', p).style.setProperty('--p', l[2] + '%'); }); pop(creer('small', '', x.bas, c), x.l.length * .9 + 1); },
    story: function (x, z) { var h = creer('div', 'ttm-story', '', z), g = creer('div', 'traits', '', h); for (var n = 0; n < 4; n++) creer('i', n < 2 ? 'plein' : '', '', g); creer('b', '', x.nom, h); creer('span', '', x.il, h); creer('p', 'ttm-storyt', x.txt, z); x.rep && pop(creer('p', 'ttm-storyr', x.rep, z), 2.4); },
    tendances: function (x, z) { var c = creer('div', 'ttm-fiche ttm-tend', '', z); creer('h3', '', x.titre, c); x.l.forEach(function (l, n) { var p = pop(creer('p', '', '', c), n * 1.1 + .4); creer('b', '', l[0], p); creer('span', '', l[1], p); }); },
    captxt: function (x, z, m, im) { var c = creer('div', 'ttm-captcha txt', '', z); creer('h3', '', x.q, c); var g = creer('div', 'vue', '', c); g.appendChild(im); creer('b', 'mot', x.mot, c); var d = creer('div', 'bas-c', '', c), f = creer('p', '', '', d), v = creer('button', 'valider', x.b, d); v.type = 'button'; f.setAttribute('role', 'status'); v.onclick = function () { fini(c, f, x.apres); }; },
    panneau: function (x, z) { var c = creer('div', 'ttm-panneau', '', z); creer('h3', '', x.haut, c); creer('strong', '', x.nb, c); pop(creer('p', '', x.bas, c), 2); }
  };
  function remplir(s) {
    if (s.firstChild) return;
    if (s.ttm !== INVITE && interdit(s.ttm, s.recu)) s.ttm = tirer();   // la réponse d'âge a changé depuis que la page est prête
    if (s.ttm === INVITE) return FOF.TTM_ENVOIS.invite(s);
    var m = s.ttm, i = D.images[m.img], x = m[lg], z = creer('div', 'ttm-scene f-' + m.k + (m.frit ? ' frit' : ''), '', s), im = vignette(m.img, z);
    z.style.background = m.fond || i.c;
    if (x.t) creer('div', 'ttm-cri', '', z).hidden = true;
    if (FORME[m.k]) FORME[m.k](x, z, m, im);
    var p = creer('div', 'ttm-pied', '', s), l = creer('p', '', '', p); creer('b', '', '@' + x.qui, l); if (x.leg || x.st) creer('span', '', x.leg + (x.st ? ' (' + x.st + ')' : ''), l);
    if (x.son) creer('p', 'ttm-son', x.son, p);
    var b = creer('p', 'ttm-source', '', p), toutes = m.rangs ? [].concat.apply([], m.rangs.map(function (r) { return (r[1] || []).map(function (v) { return v[0]; }); })) : m.cases ? m.cases.map(function (e) { return e[0]; }) : m.img2 ? [m.img, m.img2] : [m.img].concat(m.plans.map(function (e) { return e[6] || m.img; })), dit = {};
    toutes.forEach(function (c) { var w = D.images[c]; if (dit[w.o]) return; dit[w.o] = 1; var a = creer('a', '', D.oeuvres[w.o][lg], b); a.href = w.u; a.target = '_blank'; a.rel = 'noopener noreferrer'; });
    if (m.joueur) { creer('span', 'ttm-joueur', t.deJoueur, b); if (FOF.TTM_ENVOIS) FOF.TTM_ENVOIS.signal(m, b); }
    barre(s, p);
    plan(s, 0);
  }
  /* j'aime, j'aime pas, envoyer : un vote par mème et par personne, modifiable, gardé sur l'appareil */
  function barre(s, p) {
    var id = s.ttm.id, b = creer('div', 'ttm-barre', '', p), g = creer('div', 'ttm-votes', '', b), l = [[1, 'coeur', t.aime], [-1, 'pouce', t.pas]].map(function (x) {
      var k = creer('button', 'v' + x[0], '', g); k.type = 'button'; k.innerHTML = IC[x[1]]; creer('span', '', x[2], k); creer('em', '', '', k);
      k.onclick = function () {
        var v = votes[id] === x[0] ? 0 : x[0]; if (v) votes[id] = v; else delete votes[id]; ecrisJ(CV, votes); montre();
        dire(v === -1 ? t.plus : ''); if (o.voter) try { o.voter(id, v); } catch (e) {} pousser(); compter();
      };
      return [x[0], k];
    });
    /* comme l'ancien YouTube : les deux nombres et la part de j'aime. Toujours les vrais chiffres ; un tiret tant que le serveur n'a rien dit */
    var jauge = creer('div', 'ttm-part', '', g), plein = creer('i', '', '', jauge), hs = creer('p', 'ttm-hs', '', g); jauge.setAttribute('aria-hidden', 'true');
    function montre() {
      var a = nombre(id, 1), n = nombre(id, -1), sait = a !== null;
      l.forEach(function (x) {
        var v = x[0] > 0 ? a : n; x[1].setAttribute('aria-pressed', votes[id] === x[0]); x[1].lastChild.textContent = sait ? court(v) : '-';
        x[1].setAttribute('aria-label', (x[0] > 0 ? t.aime : t.pas) + (sait ? ', ' + v : '')); x[1].title = x[0] > 0 ? t.aime : t.pas;
      });
      jauge.classList.toggle('ttm-vide', !sait || !(a + n)); plein.style.setProperty('--a', sait && a + n ? a / (a + n) : 0);
      hs.textContent = !sait && (muetS || !serveur()) ? t.horsVotes : ''; return b.isConnected;
    }
    montre(); barres.push(montre);
    if (o.envoyer && o.joueurs && !interdit(s.ttm)) { var e = creer('button', 'env', '', b); e.type = 'button'; e.innerHTML = IC.plume; creer('span', '', t.envoiA, e); e.onclick = function () { aQui(id, e); }; }
  }
  function dire(x) { var d = el.querySelector('.ttm-dire'); clearTimeout(mot); d.textContent = propre(x) || ''; d.hidden = !x; if (x) mot = setTimeout(function () { d.hidden = true; }, 2600); }
  function aQui(id, bouton) {
    var tous = o.joueurs() || [], choisis = {}; if (!tous.length) return dire(t.seul);
    var f = el.querySelector('.ttm-qui'); f.textContent = ''; f.hidden = false; creer('h3', '', t.aQui, f); if (tous.length > 1) creer('p', '', t.aChacun, f);
    function fin() { f.hidden = true; if (bouton.isConnected) bouton.focus({ preventScroll: true }); }
    function partir(l) {
      fin(); if (!l.length) return; if (Date.now() - dernierEnvoi < 10000) return dire(t.attends);
      dernierEnvoi = Date.now();
      Promise.resolve().then(function () { return o.envoyer(l.map(function (j) { return j.id; }), id); }).then(function () { dire(t.parti + l.map(function (j) { return j.nom; }).join(', ')); }, function () { dernierEnvoi = 0; dire(t.rate); });
    }
    if (tous.length === 1) { var u = creer('button', '', tous[0].nom, f); u.type = 'button'; u.onclick = function () { partir(tous); }; }
    else {
      var cases = tous.map(function (j) { var b = creer('button', 'case', j.nom, f); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.onclick = function () { choisis[j.id] = !choisis[j.id]; voir(); }; return b; }), tm = creer('button', 'case', t.tous, f), go = creer('button', 'go', t.envoi, f);
      tm.type = go.type = 'button'; tm.onclick = function () { var v = pris().length < tous.length; tous.forEach(function (j) { choisis[j.id] = v; }); voir(); }; go.onclick = function () { partir(pris()); };
      var pris = function () { return tous.filter(function (j) { return choisis[j.id]; }); }, voir = function () { var n = pris().length; cases.forEach(function (b, i) { b.setAttribute('aria-pressed', String(!!choisis[tous[i].id])); }); tm.setAttribute('aria-pressed', String(n === tous.length)); go.disabled = !n; }; voir();
    }
    var n = creer('button', 'non', t.fermer, f); n.type = 'button'; n.onclick = fin; f.querySelector('button').focus({ preventScroll: true });
  }
  function aller(n) {
    if (n === ici || n < 0) return;
    ici = n; el.querySelector('.ttm-qui').hidden = true; dire('');
    if (pages.length - n < 6) ajouter(6);
    pages.forEach(function (s, k) {
      if (k >= n - 2 && k <= n + AVANCE) remplir(s); else if (s.firstChild) s.textContent = '';
      s.classList.toggle('vue', k === n); s.inert = k !== n;
    });
    el.classList.toggle('ttm-debut', n === 0 && !aide.hidden);
    noter(pages[n].ttm); if (ouvert()) { jouer(pages[n]); compter(); }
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
    var k = e.key, a = el.querySelector('.ttm-atelier:not([hidden])');
    if (a) { e.stopPropagation(); if (k === 'Escape') FOF.TTM_ENVOIS.fermer(); return; }   // on écrit : ni le fil ni les raccourcis du jeu ne réagissent
    if (enVue && k !== 'Escape') { if (/^(Arrow|Page)/.test(k)) e.preventDefault(); return; }
    if (k === 'Escape') { var qf = el.querySelector('.ttm-qui'); if (qf.hidden) fermer(); else qf.hidden = true; }
    else if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && e.target.tagName !== 'BUTTON')) glisser(1);
    else if (k === 'ArrowUp' || k === 'PageUp') glisser(-1);
    else return;
    e.preventDefault(); e.stopPropagation();
  }
  function ouvert() { return !!el && el.dataset.etat === 'ouvert'; }
  function etat(v) { el.dataset.etat = v; boutons.forEach(function (b) { b.setAttribute('aria-pressed', v === 'ouvert'); }); }

  function monter(opt) {
    o = opt || {}; o.base = o.base || 'tictocum/'; lg = o.langue === 'en' ? 'en' : 'fr'; t = T[lg]; D = FOF.TTM_MEMES;
    var dehors = FOF.TTM_RETIRES || []; if (dehors.length) D.memes = D.memes.filter(function (m) { return dehors.indexOf(m.id) < 0; });
    clearTimeout(minuteur); if (el) el.remove(); pages = []; recents = []; ici = -1; lire();
    el = creer('aside', 'ttm'); el.lang = lg; el.setAttribute('aria-label', NOM); el.dataset.etat = 'ferme';
    el.innerHTML = '<div class="ttm-tete"><h2 class="ttm-nom">' + IC.logo + NOM + '</h2><div class="ttm-statut" aria-live="polite"></div>' + (FOF.TTM_ENVOIS ? '<button type="button" class="ttm-plus" aria-label="' + t.envoieTon + '" title="' + t.envoieTon + '">' + IC.plus + '</button>' : '') + '<button type="button" class="ttm-muet">' + IC.son + '</button><button type="button" class="ttm-fermer" aria-label="' + t.fermer + '">' + IC.croix + '</button></div>' +
      '<div class="ttm-fil" tabindex="0" role="region" aria-label="' + t.fil + '"></div><div class="ttm-nav"><button type="button" aria-label="' + t.avant + '">' + IC.fleche + '</button><button type="button" aria-label="' + t.suivant + '">' + IC.fleche + '</button></div>' +
      '<div class="ttm-aide" aria-hidden="true">' + (matchMedia('(pointer:coarse)').matches ? t.aide : t.aideSouris) + '</div><div class="ttm-dire" role="status" hidden></div><div class="ttm-qui" role="dialog" aria-label="' + t.aQui + '" hidden></div><div class="ttm-tour" role="status"><b></b><i></i></div><button type="button" class="ttm-stop">' + t.stop + '</button>';
    document.body.appendChild(el);
    fil = el.querySelector('.ttm-fil'); aide = el.querySelector('.ttm-aide');
    var n = el.querySelectorAll('.ttm-nav button');
    n[0].onclick = function () { glisser(-1); }; n[1].onclick = function () { glisser(1); };
    var at = creer('div', 'ttm-attend', ''); at.hidden = true; at.setAttribute('role', 'status'); creer('b', '', lg === 'en' ? 'It’s your turn' : 'C’est votre tour', at); var jt = creer('button', '', lg === 'en' ? 'Play my turn' : 'Jouer mon tour', at); jt.type = 'button'; jt.onclick = function () { fermer(); }; el.querySelector('.ttm-tete').insertBefore(at, el.querySelector('.ttm-tete').firstChild);
    el.querySelector('.ttm-fermer').onclick = function () { fermer(); }; el.querySelector('.ttm-stop').onclick = function () { regler('rec', false); };
    if (FOF.TTM_ENVOIS) { D.memes = D.memes.filter(function (m) { return !m.joueur; }); el.querySelector('.ttm-plus').onclick = function () { FOF.TTM_ENVOIS.ouvrir(); }; FOF.TTM_ENVOIS.brancher({ el: el, D: D, lg: lg, o: o, creer: creer, propre: propre, lien: lien, dire: dire, fermer: fermer, arret: function () { clearTimeout(coupe); taire(.12); }, rendre: function (s, m) { s.ttm = m; s.textContent = ''; remplir(s); }, plan: plan, jouer: jouer, reprendre: function () { if (ici >= 0) jouer(pages[ici]); fil.focus({ preventScroll: true }); } }); }
    var mu = el.querySelector('.ttm-muet');
    function muet() { var c = reg.son === false; mu.setAttribute('aria-label', c ? t.sonNon : t.sonOui); mu.classList.toggle('coupe', c); }
    mu.onclick = function () { reg.son = reg.son === false; ecrisJ(CR, reg); muet(); if (!reg.son) taire(.08); else if (ouvert() && ici >= 0 && pages[ici].ttm.k === 'film') jouer(pages[ici]); }; muet();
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
    clearInterval(veille); var appel = false; veille = setInterval(function () {
      if (!ouvert()) return clearInterval(veille);
      suivre();
      var c = occupe(), b = el.querySelector('.ttm-attend'); b.hidden = c !== 'tour' || !!enVue; el.classList.toggle('ttm-amoi', !b.hidden);
      // son tour arrive : le jeu peut le dire en grand (o.surTour). Le fil se tait, rien n'est perdu, même un texte en cours d'écriture
      var moi = c === 'tour' && !enVue; if (moi !== appel) { appel = moi; if (moi && o.surTour) { if (o.surTour({ jouer: fermer, garder: rejouer })) { clearTimeout(coupe); taire(.12); } } else if (!moi && o.finTour && o.finTour() && !c) rejouer(); }
      if (c === 'tour') { if (enVue) aToi(); } else if (c) ecarter();   // son tour n'interrompt pas le fil ; un combat ou une décision, si
    }, 250);
  }
  function rejouer() { if (ouvert() && ici >= 0 && !el.classList.contains('atelier')) jouer(pages[ici]); }
  // une fenêtre du jeu demande une réponse : TicTocum se retire, puis revient sur le même mème
  var retour = 0;
  function ecarter() {
    var r = !enVue; clearInterval(retour); retour = r ? -1 : 0; fermer(); if (!r) return;   // noté avant de fermer : le jeu sait qu'il revient
    retour = setInterval(function () { if (ouvert() || reg.fil === false) { clearInterval(retour); retour = 0; return; } if (occupe() === 'bataille') return; clearInterval(retour); retour = 0; ouvrir('', true); }, 300);
  }
  function ouvrir(txt, encore) {
    if (reg.fil === false || (occupe() && !(encore && occupe() === 'tour'))) return false; clearInterval(retour); retour = 0;
    if (!el) monter(o);
    clearTimeout(minuteur); if (txt) statut(txt);
    if (!ouvert()) { rendreA = document.activeElement; if (!txt) { el.classList.remove('recu'); enVue = null; } }
    etat('ouvert');
    if (ici < 0) aller(0); else { pages[ici].classList.add('vue'); jouer(pages[ici]); }
    fil.focus({ preventScroll: true }); if (FOF.TTM_ENVOIS) FOF.TTM_ENVOIS.surOuvrir(); garde(); compter(); pousser(); return true;
  }
  function statut(txt) { if (el) el.querySelector('.ttm-statut').textContent = txt || ''; }
  function fermer() {
    if (!el || el.dataset.etat === 'ferme') return;
    clearTimeout(minuteur); clearTimeout(coupe); clearInterval(veille); taire(.12); etat('ferme'); rangerRecu(!!occupe());
    if (pages[ici]) pages[ici].classList.remove('vue');       // tout mouvement s'arrête
    if (rendreA && rendreA.isConnected) rendreA.focus({ preventScroll: true });
    if (o.surFermer) o.surFermer();
  }
  function aToi() {
    if (!ouvert()) return;
    clearTimeout(coupe); taire(.12); if (pages[ici]) pages[ici].classList.remove('vue');
    etat('tour'); el.querySelector('.ttm-tour b').textContent = t.toi;
    minuteur = setTimeout(fermer, 950);
  }
  /* Un mème envoyé par un joueur. Coupé : il est ignoré, sans rien dire à personne. Pendant une bataille ou le tour du
     joueur : il attend (trois au plus, deux minutes). Le contenu vient toujours de la liste du jeu, jamais du réseau. */
  function recevoir(r) {
    if (!el) monter(o);
    if (!r || reg.fil === false || reg.rec === false) return false;
    var m = D.memes.filter(function (x) { return x.id === r.meme; })[0], de = String(r.de || '?').slice(0, 24), d = Date.now();
    if (m && interdit(m, true)) return false;   // rien ici, et ne rien dire à celui qui envoie : on ne doit jamais pouvoir deviner un âge
    if (!m || retires[m.id] || d - (derniers[de] || 0) < 8000) return false;
    derniers[de] = d; attente.push({ de: de, m: m, d: d }); attente = attente.slice(-3); guetter(); return true;
  }
  var enVue = null;   // le meme recu affiche en ce moment
  function annonce() { return ouvert() && el.classList.contains('recu'); }
  function guetter() {
    clearInterval(guet); guet = setInterval(passe, 400); passe();
    function passe() {
      var a = annonce(), c = occupe(); attente = attente.filter(function (x) { return Date.now() - x.d < 600000; });
      if (a) return;
      if (!attente.length) return clearInterval(guet);
      if (!c) afficher(attente[0]);
    }
  }
  function afficher(r) {
    attente = attente.filter(function (x) { return x !== r; }); var fenetre = !ouvert();
    if (fenetre) el.classList.add('recu');
    if (!montrer(r.m, r.de + t.recu)) { el.classList.remove('recu'); return; }
    if (fenetre) { enVue = { r: r, d: Date.now() }; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', propre(r.de + t.recu)); el.querySelector('.ttm-fermer').focus({ preventScroll: true }); }
    else { clearTimeout(finDit); finDit = setTimeout(function () { statut(''); }, 9000); }
  }
  var finDit = 0;
  // la fenetre d'un meme recu se ferme : la mise en page du fil revient ; fermee par une bataille ou son tour a peine ouverte, elle reviendra
  function rangerRecu(force) {
    if (!enVue) return; var v = enVue; enVue = null; statut(''); el.removeAttribute('role'); el.setAttribute('aria-label', NOM);
    setTimeout(function () { if (!enVue && !ouvert()) el.classList.remove('recu'); }, 340);
    if (force && Date.now() - v.d < 3000) { attente.unshift(v.r); } if (attente.length) guetter();
  }
  function montrer(m, txt) {
    if (reg.fil === false || occupe() || interdit(m, !!txt)) return false;
    var n = ici + 1, s = document.createElement('section'); s.className = 'ttm-page'; s.ttm = m; s.recu = !!txt;
    fil.insertBefore(s, pages[n] || null); pages.splice(n, 0, s); recents.push(m);
    if (!ouvrir(txt)) return false;
    fil.scrollTop = n * fil.clientHeight; aller(n); return true;
  }
  /* réglages : reg.fil (TicTocum tout entier) et reg.rec (mèmes des autres), gardés sur l'appareil */
  function regler(k, v) {
    reg[k] = v; ecrisJ(CR, reg);
    if (!v) attente = []; if (!v && (k === 'fil' || enVue)) fermer();
    boutons.forEach(function (b) { b.hidden = reg.fil === false; }); reglages.forEach(function (f) { f(); }); if (o.surRegler) o.surRegler(reg);
  }
  function reglage(z) {
    if (!el) monter(o);
    z.textContent = ''; z.classList.add('ttm-regl');
    var l = [['fil', t.regFil, t.regFilD], ['rec', t.regRec, t.regRecD]].map(function (x) {
      var b = creer('button', '', '', z); b.type = 'button'; b.setAttribute('role', 'switch'); var d = creer('span', '', '', b); creer('b', '', x[1], d); creer('small', '', x[2], d); creer('i', '', '', b);
      b.onclick = function () { regler(x[0], reg[x[0]] === false); }; return [x[0], b];
    });
    function f() { l.forEach(function (x) { x[1].setAttribute('aria-checked', reg[x[0]] !== false && (x[0] === 'fil' || reg.fil !== false)); }); l[1][1].disabled = reg.fil === false; }
    f(); reglages = [f];
    if (serveur()) {
      var e = creer('button', 'oubli', '', z), d = creer('span', '', '', e); e.type = 'button'; creer('b', '', t.oubli, d); var m = creer('small', '', t.oubliD, d); m.setAttribute('role', 'status');
      e.onclick = function () { e.disabled = true; oublier().then(function () { m.textContent = propre(t.oublie); }, function () { m.textContent = propre(t.oubliNon); }).then(function () { e.disabled = false; }); };
    }
  }
  function choix(z, fnMini) {
    z.className = 'ttm-choix'; z.innerHTML = '<button type="button">' + IC.de + '<span>' + t.mini + '</span></button><button type="button" aria-pressed="false">' + IC.logo + '<span>' + NOM + '</span></button>';
    var b = z.querySelectorAll('button'); boutons = [b[1]]; if (!el) reg = lisJ(CR); b[1].hidden = reg.fil === false;
    b[0].onclick = function () { fermer(); if (fnMini) fnMini(); };
    b[1].onclick = function () { if (ouvert()) fermer(); else if (ouvrir() && o.surOuvrir) o.surOuvrir(); };
  }
  document.addEventListener('keydown', touche, true);
  FOF.TicTocum = { retient: function () { return !!el && ((ouvert() && !enVue) || !!retour); }, monter: monter, choix: choix, ouvrir: ouvrir, statut: statut, aToi: aToi, fermer: fermer, ouvert: ouvert, recevoir: recevoir, montrer: function (id) { if (!el) monter(o); var m = D.memes.filter(function (x) { return x.id === id; })[0]; return !!m && montrer(m); }, reglage: reglage, regler: regler, reglages: function () { return { fil: reg.fil !== false, rec: reg.fil !== false && reg.rec !== false }; }, retirer: function (l) { retires = {}; (l || []).forEach(function (x) { retires[x] = 1; }); }, oublier: oublier, votes: function () { return JSON.parse(JSON.stringify(votes)); }, _plan: plan };
})(window.FOF = window.FOF || {});
