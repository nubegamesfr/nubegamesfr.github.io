/* REFONTE - charge le plateau 3D après le jeu ; en cas d'échec, le plateau à plat prend le relais */
if (FOF.p3d) import('./plateau3d.js?v=beta-1.9.32').catch(FOF.repli2D);
