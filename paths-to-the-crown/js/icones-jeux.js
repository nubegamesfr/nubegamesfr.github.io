/* Les deux jeux de l'attente, TicTocum et les mini-jeux : deux icônes de la même famille, un aplat découpé d'une seule couleur. */
(function (F) {
  'use strict';
  var D = {
    luth: ['M45 46L46 17C46 12 48 9 52 9L80 21C84 23 84 27 82 30L78 38L56 28L55 46C60 54 80 62 80 80C80 94 66 101 50 101C34 101 20 94 20 80C20 62 40 54 45 46ZM50 66C45 66 41 69 41 74C41 79 45 82 50 82C55 82 59 79 59 74C59 69 55 66 50 66ZM38 90L62 90L63 94L37 94ZM60 12L63 3L68 5L65 14ZM72 17L76 8L81 10L77 19ZM62 29L59 38L64 40L67 31Z', 'rotate(20 50 55) translate(-1 -3) scale(.97)'],
    jeux: ['M25 68C26 56 21 50 10 53C7 32 27 21 40 35C39 23 44 15 55 10C62 18 63 27 61 36C74 23 94 33 90 54C79 50 74 56 75 68ZM3.8 63.0C3.8 59.4 6.7 56.9 10.2 56.8C13.7 56.8 16.2 59.8 16.2 63.2C16.1 66.6 13.1 69.2 9.8 69.1C6.3 69.2 3.8 66.4 3.8 63.0ZM83.8 64.0C83.8 60.4 86.7 57.9 90.2 57.8C93.7 57.8 96.2 60.8 96.2 64.2C96.1 67.6 93.1 70.2 89.8 70.1C86.3 70.2 83.8 67.4 83.8 64.0ZM50.6 4.5C50.6 1.4 53.1 -0.8 56.2 -0.9C59.2 -0.9 61.4 1.7 61.4 4.7C61.3 7.6 58.7 9.9 55.8 9.8C52.8 9.9 50.6 7.5 50.6 4.5ZM21 74L79 73 81 88 72 82 66 93 58 83 50 95 42 83 33 93 28 83 18 88Z', '']
  };
  F.icJeu = function (n, t) {
    var d = D[n];
    return '<svg class="ic-jeu" viewBox="-4 -2 108 104" width="' + t + '" height="' + t + '" aria-hidden="true" focusable="false"><g fill-rule="evenodd"' + (d[1] ? ' transform="' + d[1] + '"' : '') + '>' + '<path class="encre" d="' + d[0] + '"/>' + '</g></svg>';
  };
  F.icJeu.dessins = D;
})(window.FOF = window.FOF || {});
