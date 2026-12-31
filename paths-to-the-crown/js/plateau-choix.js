/* REFONTE - choix du plateau : 3D dès que le navigateur sait la dessiner, sinon l'ancien plateau à plat (toujours jouable).
   Sans carte graphique (accélération coupée), la 3D se lance en version légère et un message l'explique.
   Trois niveaux : FOF.choisirQualite('ultra' | 'normal' | 'potato'). Ultra et Normal sont en 3D, Potato est le plateau à plat et ne télécharge jamais la 3D.
   Le choix du joueur (localStorage fof-qualite : haute, basse, 2d) l'emporte. ?plat=2d ou ?plat=3d force. */
(function(){var F=window.FOF=window.FOF||{},logiciel=false,q=null,vu=null,u=/[?&]plat=(2d|3d)/.exec(location.search);
try{q=localStorage.getItem('fof-qualite');vu=localStorage.getItem('fof-avis3d')}catch(e){}
function essai(strict){try{var c=document.createElement('canvas'),g=c.getContext('webgl2',{failIfMajorPerformanceCaveat:strict});if(g){var i=g.getExtension('WEBGL_debug_renderer_info'),x=g.getExtension('WEBGL_lose_context');if(i&&/Basic Render|SwiftShader|llvmpipe|softpipe|Software/i.test(g.getParameter(i.UNMASKED_RENDERER_WEBGL)))logiciel=true;if(x)x.loseContext()}return !!g}catch(e){return false}}
F.webgl=essai(false);F.lent=F.webgl&&(logiciel||!essai(true));
F.p3d=F.webgl&&(u?u[1]==='3d':q!=='2d');if(F.p3d)document.documentElement.classList.add('p3d');
var REMETTRE=['Dans Chrome ou Edge : Paramètres, Système, activez l’accélération graphique, puis relancez le navigateur.','In Chrome or Edge: Settings, System, turn on graphics acceleration, then restart the browser.'],
A={lent:['La 3D tourne au ralenti','3D is running slowly','Votre navigateur n’utilise pas la carte graphique. '+REMETTRE[0],'Your browser isn’t using your graphics card. '+REMETTRE[1]],
absent:['Le plateau 3D est coupé','The 3D board is off','Votre navigateur n’arrive pas à afficher la 3D. '+REMETTRE[0],'Your browser can’t show 3D. '+REMETTRE[1]],
plat:['Vous êtes sur le plateau à plat','You’re on the flat board','La carte existe aussi en 3D. Vous pourrez changer d’avis dans les réglages.','The map also comes in 3D. You can change your mind in the settings.'],
panne:['La 3D s’est arrêtée','3D has stopped','La partie continue à plat. Rechargez la page pour retrouver la 3D.','The game carries on with the flat board. Reload the page to get 3D back.']};
function avis(k){var en=document.documentElement.lang==='en'?1:0,d=document.querySelector('.avis3d'),b=function(v,fr,an){return '<button type="button" data-avis="'+v+'">'+(en?an:fr)+'</button>'};if(d)d.remove();
d=document.createElement('div');d.className='avis3d';d.setAttribute('role','status');
d.innerHTML='<p><b>'+A[k][en]+'</b> '+A[k][2+en]+'</p><div>'+(k==='plat'?b('3d','Passer en 3D','Switch to 3D')+b('2d','Rester à plat','Keep it flat'):b('ok','Compris','Got it')+(k==='lent'?b('2d','Jouer à plat','Use the flat board'):''))+'</div>';
d.onclick=function(e){var c=e.target.closest&&e.target.closest('[data-avis]');if(!c)return;d.remove();if(k!=='panne')try{localStorage.setItem('fof-avis3d','1')}catch(x){}
if(c.dataset.avis==='2d')F.choisirQualite('2d');if(c.dataset.avis==='3d')F.choisirQualite(F.lent?'basse':'haute')};
document.body.appendChild(d)}
F.NIVEAUX={ultra:'haute',normal:'basse',potato:'2d'};
F.qualiteChoisie=function(){var v=null;try{v=localStorage.getItem('fof-qualite')}catch(e){}for(var n in F.NIVEAUX)if(F.NIVEAUX[n]===v)return n;return null};
F.qualiteConseillee=function(){if(!F.webgl||F.lent)return 'potato';return matchMedia('(pointer: coarse)').matches||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4?'normal':'ultra'};
// la 3D ne se télécharge qu'une fois le niveau choisi, ou au lancement d'une partie si personne n'a choisi
var demande=null;F.charger3D=function(){if(!F.p3d||demande)return;document.documentElement.classList.add('carte-attend');demande=import('./plateau3d.js?v=beta-1.9.35').then(function(){document.documentElement.classList.remove('carte-attend')},function(e){demande=null;document.documentElement.classList.remove('carte-attend');F.repli2D(e)})};
F.repli2D=function(m){if(!F.p3d)return;if(window.console)console.info('Plateau à plat',m||'');F.p3d=false;document.documentElement.classList.remove('p3d');if(F.replateau)F.replateau();if(m!=='choix du joueur')avis('panne')};
if(!vu&&!u){if(!F.webgl)avis('absent');else if(q==='2d')avis('plat');else if(F.lent)avis('lent')}})();
/* Changement de qualité pendant la partie, sans toucher à l'état du jeu */
FOF.choisirQualite = function (q) {
  q = FOF.NIVEAUX[q] || q;
  try { localStorage.setItem('fof-qualite', q); localStorage.setItem('fof-avis3d', '1'); } catch (e) {}
  var av = document.querySelector('.avis3d'); if (av) av.remove();
  if (q === '2d') return FOF.p3d && FOF.repli2D('choix du joueur');
  if (!FOF.webgl) return;
  if (FOF.p3d && FOF.Plateau) return FOF.Plateau.qualite(q);
  FOF.p3d = true; document.documentElement.classList.add('p3d');
  if (FOF.Plateau) { FOF.Plateau.qualite(q); FOF.surPlateauPret(); } else FOF.charger3D();
};
