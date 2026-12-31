/* Paths to the Crown - didacticiel facultatif (3 tours).
   Il montre l'interface puis commente chaque phase ; il ne bloque jamais le joueur,
   qui peut faire autre chose que ce qui est proposé, passer une étape ou tout arrêter. */
(function (FOF) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var on = false, seen = {}, cur = null, timer = null;

  // when : { round, phase } - l'étape apparaît quand la partie arrive là (round 0 = avant tout)
  var STEPS = [
    { id: 'board', sel: '#boardWrap', title: 'The Map', text: 'Every space is a territory or a sea zone. Your capital has a crown on it, and your leader is waiting there for your orders.', when: { round: 1, phase: 'collect' } },
    { id: 'mat', sel: '#mat', title: 'Your Banner', text: 'At the bottom: your gold, your units and your three paths to victory. The red button moves on to the next phase.', when: { round: 1, phase: 'collect' } },
    { id: 'tools', sel: 'header.bar', title: 'Information', text: 'The rules, the glossary, the deck and the sound are in the menu, at the top right. The Chronicle tells you everything that happens.', when: { round: 1, phase: 'collect' } },
    { id: 'collect', sel: '#mat', title: 'Income', text: 'You get 1 gold per territory, and 1 more per city. Your units’ upkeep is then taken off. The breakdown is shown at the bottom.', when: { round: 1, phase: 'collect' } },
    { id: 'recruit', sel: '#market', title: 'Recruit', text: 'Each turn you can buy or reserve one card, and discard one. You need enough gold and the building the card asks for. Reserving costs 1 gold, then 1 gold per turn: the card waits for you until you can recruit it.', when: { round: 1, phase: 'recruit' } },
    { id: 'military', sel: '#boardWrap', title: 'Military Phase', text: 'Tap one of your pieces, then the space to send it to. To take a neutral territory, bring your leader there: you can conquer it next turn.', when: { round: 1, phase: 'military' } },
    { id: 'build', sel: '#boardWrap', title: 'Build', text: 'Tap one of your territories to build there. Your capital has three slots, other territories have two.', when: { round: 1, phase: 'build' } },
    { id: 'conquer', sel: '#boardWrap', title: 'Taking a Neutral Territory', text: 'Has your leader stayed on a neutral territory since your last turn? Tap it and choose “Conquer”. That will be their only action this turn.', when: { round: 2, phase: 'military' } },
    { id: 'sea', sel: '#boardWrap', title: 'Crossing the Sea', text: 'A piece puts to sea from a territory with a port. It can then land on any coast of the same zone. The Messenger Raven doesn’t need a port.', when: { round: 2, phase: 'military' } },
    { id: 'attack', sel: '#mat', title: 'Attacking', text: 'Bring your units onto the target space, then tap it. An assault costs 1 Diplomacy. If you attack with none left, you become a Tyrant. If your leader loses, you give up a territory.', when: { round: 2, phase: 'military' } },
    { id: 'gloss', sel: '#menuBtn', title: 'Don’t know a word?', text: 'Pacify, pillage, Tyrant: the glossary explains every word. You’ll find it in the menu.', when: { round: 2, phase: 'build' } },
    { id: 'victory', sel: '#players', title: 'Winning the Game', text: 'Take enough territories, raise enough temples, or earn enough Diplomacy. The first to get there wins on the spot. Your move!', when: { round: 3, phase: 'collect' } }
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
    el.innerHTML = '<div class="tuto-head">' + FOF.ic('book', 16) + ' Tutorial <span class="muted">' + n + '/' + STEPS.length + '</span>' +
      '<button class="btn small ghost tuto-x" data-tutoquit="1" title="Stop the tutorial">' + FOF.ic('close', 14) + '</button></div>' +
      '<h4>' + FOF.esc(step.title) + '</h4><p>' + FOF.esc(step.text) + '</p>' +
      '<div class="tuto-acts"><button class="btn small" data-tutoquit="1">Stop the tutorial</button><button class="btn small primary" data-tutonext="1">Got it</button></div>';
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
