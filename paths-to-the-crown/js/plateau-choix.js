/* REFONTE - choix du plateau : 3D si le navigateur le permet, sinon l'ancien plateau à plat (toujours jouable).
   Le choix du joueur (localStorage fof-qualite : haute, basse, 2d) l'emporte sur la détection. ?plat=2d ou ?plat=3d force. */
(function(){var F=window.FOF=window.FOF||{},q=null,u=/[?&]plat=(2d|3d)/.exec(location.search);
try{q=localStorage.getItem('fof-qualite')}catch(e){}
var ok=false;try{var c=document.createElement('canvas'),g=c.getContext('webgl2',{failIfMajorPerformanceCaveat:!(q&&q!=='2d')&&!u});ok=!!g;if(g){var x=g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}}catch(e){}
F.webgl=ok;F.p3d=ok&&(u?u[1]==='3d':q!=='2d');if(F.p3d)document.documentElement.classList.add('p3d');
F.repli2D=function(m){if(!F.p3d)return;if(window.console)console.info('Plateau à plat',m||'');F.p3d=false;document.documentElement.classList.remove('p3d');if(F.replateau)F.replateau()}})();
/* Changement de qualité pendant la partie, sans toucher à l'état du jeu */
FOF.choisirQualite = function (q) {
  try { localStorage.setItem('fof-qualite', q); } catch (e) {}
  if (q === '2d') return FOF.p3d && FOF.repli2D('choix du joueur');
  if (!FOF.webgl) return;
  if (FOF.p3d && FOF.Plateau) return FOF.Plateau.qualite(q);
  FOF.p3d = true; document.documentElement.classList.add('p3d');
  if (FOF.Plateau) { FOF.Plateau.qualite(q); FOF.surPlateauPret(); } else import('./plateau3d.js?v=beta-1.9.30').catch(FOF.repli2D);
};
