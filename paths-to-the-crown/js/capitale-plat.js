/* Le même repère sur la carte à plat : remplace FOF.etendardPlat de aide-jeu.js. Mêmes arguments, même pied au sol. */
(function (F) {
  F.etendardPlat = function (x, y, K, hex, pid) {
    var b = F.Blasons && F.Blasons.image ? F.Blasons.image(F.Blasons.pour(pid), '#ffe9d2', 60) : '', T = 'M-11.2 -35.6Q-7.5 -34.2 -3.8 -35.6T3.8 -35.6T11.2 -35.6Q12.2 -24 11.4 -9.6Q8 -12.6 .2 -14.2Q-7.6 -12.6 -11 -9Q-12 -22 -11.2 -35.6Z';
    return '<g class="aj-etend" pointer-events="none" transform="translate(' + x + ' ' + y + ') scale(' + K + ')"><path d="M-4.6 1.4L-3.4 -2.2H3.4L4.6 1.4Z" fill="#8c7f86" stroke="#17102b" stroke-width="1.2" stroke-linejoin="round"/><path d="M0 -1V-40" stroke="#17102b" stroke-width="4"/><path d="M0 -1V-40" stroke="#6b3a22" stroke-width="2"/><path d="M-13 -36.6H13" stroke="#17102b" stroke-width="3.8" stroke-linecap="round"/><path d="M-13 -36.6H13" stroke="#6b3a22" stroke-width="1.9" stroke-linecap="round"/>'
      + '<path d="' + T + '" fill="' + hex + '" stroke="#17102b" stroke-width="1.5" stroke-linejoin="round"/><path d="M-6.4 -34.6Q-5.4 -22 -6.8 -12.4L-9.6 -10.6Q-8.4 -22 -9 -34.6ZM5 -34.8Q6.4 -22 5.4 -13.2L8 -11.6Q9 -23 7.4 -34.6Z" fill="#17102b" opacity=".16"/><path d="M-10.2 -11.6Q-7 -14.6 .2 -16Q7.6 -14.6 10.6 -12" fill="none" stroke="#e0ac50" stroke-width=".8" stroke-linecap="round"/>'
      + (b ? '<image href="' + b + '" x="-7.6" y="-34" width="15.2" height="17.2"/>' : '') + '<path d="M-4 -40L-5 -45.6L-2.3 -43.2L0 -47.4L2.3 -43.2L5 -45.6L4 -40Z" fill="#e0ac50" stroke="#17102b" stroke-width="1.2" stroke-linejoin="round"/></g>';
  };
})(window.FOF = window.FOF || {});
