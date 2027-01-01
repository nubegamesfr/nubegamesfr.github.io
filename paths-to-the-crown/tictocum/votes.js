/* TicTocum : le pont vers le serveur du jeu pour compter les j'aime de tous. À charger après js/net.js (FOF.sbReq) et avant ou après tictocum.js.
   Sans ce fichier, ou si le serveur ne répond pas, les votes restent sur l'appareil et rien ne change pour le joueur.
   Ce qui part : un numéro tiré au hasard par l'appareil au premier vote, le meme, 1 / -1 / 0. Rien d'autre. */
(function (FOF) {
  'use strict';
  function rpc(f, a) {
    if (!FOF.sbReq || (FOF.onlineEnabled && !FOF.onlineEnabled())) return Promise.reject(new Error('pas de serveur'));
    return FOF.sbReq('POST', 'rpc/' + f, a || {});
  }
  FOF.TTM_VOTES = {
    voter: function (votant, id, v) { return rpc('fof_ttm_vote', { p_votant: votant, p_meme: id, p_v: v }); },
    totaux: function () { return rpc('fof_ttm_totaux'); },
    oublier: function (votant) { return rpc('fof_ttm_oublier', { p_votant: votant }); }
  };
})(window.FOF = window.FOF || {});
