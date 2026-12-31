/* Paths to the Crown - didacticiel facultatif (3 tours).
   Il montre l'interface puis commente chaque phase ; il ne bloque jamais le joueur,
   qui peut faire autre chose que ce qui est proposé, passer une étape ou tout arrêter. */
(function (FOF) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var on = false, seen = {}, cur = null, timer = null;

  // when : { round, phase } - l'étape apparaît quand la partie arrive là (round 0 = avant tout)
  var STEPS = [
    { id: 'board', sel: '#boardWrap', title: 'La carte', text: 'Chaque case est un territoire ou une zone de mer. Votre capitale porte une couronne, et votre dirigeant y attend vos ordres.', when: { round: 1, phase: 'collect' } },
    { id: 'mat', sel: '#mat', title: 'Votre bannière', text: 'En bas, votre or, vos unités et vos trois chemins vers la victoire. Le bouton rouge fait passer à la phase suivante.', when: { round: 1, phase: 'collect' } },
    { id: 'tools', sel: 'header.bar', title: 'Informations', text: 'Les règles, le glossaire, le deck et le son sont dans le menu, en haut à droite. La chronique raconte tout ce qui se passe.', when: { round: 1, phase: 'collect' } },
    { id: 'collect', sel: '#mat', title: 'La collecte', text: 'Vous recevez 1 or par territoire, et 1 de plus par cité. La solde de vos unités est ensuite retirée. Le détail s’affiche en bas.', when: { round: 1, phase: 'collect' } },
    { id: 'recruit', sel: '#market', title: 'Le recrutement', text: 'À chaque tour, vous pouvez acheter ou réserver une carte, et en défausser une. Il faut assez d’or, et le bâtiment demandé par la carte. Réserver coûte 1 or, puis 1 or par tour : la carte vous attend jusqu’à ce que vous puissiez la recruter.', when: { round: 1, phase: 'recruit' } },
    { id: 'military', sel: '#boardWrap', title: 'La phase militaire', text: 'Touchez un de vos pions, puis la case où l’envoyer. Pour prendre un territoire neutre, amenez-y votre dirigeant : vous pourrez le conquérir au tour suivant.', when: { round: 1, phase: 'military' } },
    { id: 'build', sel: '#boardWrap', title: 'La construction', text: 'Touchez un de vos territoires pour y bâtir. Votre capitale a trois emplacements, les autres territoires en ont deux.', when: { round: 1, phase: 'build' } },
    { id: 'conquer', sel: '#boardWrap', title: 'Prendre un territoire neutre', text: 'Votre dirigeant est resté sur un territoire neutre depuis votre dernier tour ? Touchez-le et choisissez « Conquérir ». Ce sera sa seule action du tour.', when: { round: 2, phase: 'military' } },
    { id: 'sea', sel: '#boardWrap', title: 'Traverser la mer', text: 'Un pion prend la mer depuis un territoire qui a un port. Il débarque ensuite sur n’importe quelle côte de la même zone. Le Corbeau messager n’a pas besoin de port.', when: { round: 2, phase: 'military' } },
    { id: 'attack', sel: '#mat', title: 'Attaquer', text: 'Amenez vos unités sur la case visée, puis touchez cette case. Un assaut coûte 1 de diplomatie. Si vous attaquez sans en avoir, vous devenez Tyran. Si votre dirigeant perd, vous cédez un territoire.', when: { round: 2, phase: 'military' } },
    { id: 'gloss', sel: '#menuBtn', title: 'Un mot inconnu ?', text: 'Pacifier, dévaster, tyran : le glossaire explique chaque mot. Vous le trouvez dans le menu.', when: { round: 2, phase: 'build' } },
    { id: 'victory', sel: '#players', title: 'Gagner la partie', text: 'Prenez assez de territoires, élevez assez de temples, ou gagnez assez de diplomatie. Le premier qui y arrive gagne tout de suite. À vous de jouer !', when: { round: 3, phase: 'collect' } }
  ];

  function box() {
    var el = $('tutoBox');
    if (!el) {
      el = document.createElement('div'); el.id = 'tutoBox'; el.hidden = true;
      document.body.appendChild(el);
    }
    return el;
  }
  function clearHi() { document.querySelectorAll('.tuto-hi').forEach(function (e) { e.classList.remove('tuto-hi'); }); }

  function show(step) {
    cur = step; seen[step.id] = true;
    var el = box(), n = STEPS.indexOf(step) + 1;
    el.innerHTML = '<div class="tuto-head">' + FOF.ic('book', 16) + ' Didacticiel <span class="muted">' + n + '/' + STEPS.length + '</span>' +
      '<button class="btn small ghost tuto-x" data-tutoquit="1" title="Arrêter le didacticiel">' + FOF.ic('close', 14) + '</button></div>' +
      '<h4>' + FOF.esc(step.title) + '</h4><p>' + FOF.esc(step.text) + '</p>' +
      '<div class="tuto-acts"><button class="btn small" data-tutoquit="1">Arrêter le didacticiel</button><button class="btn small primary" data-tutonext="1">J’ai compris</button></div>';
    el.hidden = false;
    clearHi();
    var t = step.sel && document.querySelector(step.sel);
    if (t) { t.classList.add('tuto-hi'); var r = t.getBoundingClientRect(); el.classList.toggle('left', r.left + r.width / 2 > window.innerWidth / 2); }
    if (FOF.sfx) FOF.sfx('page');
  }
  function hide() { cur = null; clearHi(); var el = $('tutoBox'); if (el) el.hidden = true; }

  function tick() {
    if (!on) return;
    var st = FOF.currentState && FOF.currentState();
    if (!st || st.winner) return hide();
    // v1.8 : le didacticiel ne doit jamais disparaître à cause d'une action de l'interface.
    // Si l'encart a été masqué ou retiré du document par un rendu, on le remet tel qu'il était.
    if (cur) {
      var b = $('tutoBox');
      if (!b || !b.isConnected || b.hidden) show(cur);
      return;                              // une étape est déjà affichée
    }
    for (var i = 0; i < STEPS.length; i++) {
      var s = STEPS[i];
      if (seen[s.id]) continue;
      if (s.when.round > st.round) return;  // les suivantes viendront plus tard
      if (s.when.round < st.round) { seen[s.id] = true; continue; }
      if (s.when.phase !== st.phase) continue;
      if (s.sel && !document.querySelector(s.sel)) continue;
      if (st.players[st.cur].bot) return;   // on ne commente pas le tour d'un bot
      return show(s);
    }
    if (STEPS.every(function (x) { return seen[x.id]; })) stop();
  }

  FOF.tutorialStart = function () {
    on = true; seen = {}; cur = null;
    clearInterval(timer); timer = setInterval(tick, 700);
    document.body.classList.add('tuto-on');
    tick();
  };
  function stop() { on = false; clearInterval(timer); timer = null; hide(); document.body.classList.remove('tuto-on'); }
  FOF.tutorialStop = stop;
  FOF.tutorialOn = function () { return on; };

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-tutonext],[data-tutoquit]');
    if (!t) return;
    if (t.dataset.tutoquit) return stop();
    hide(); setTimeout(tick, 200);
  });
})(window.FOF = window.FOF || {});
