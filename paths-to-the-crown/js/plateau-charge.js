/* REFONTE - niveau déjà choisi lors d'une visite précédente : la 3D se charge une fois la page affichée. Sinon elle attend le choix ou le lancement ; en cas d'échec, le plateau à plat prend le relais */
if (FOF.p3d && FOF.qualiteChoisie()) { if (document.readyState === 'complete') FOF.charger3D(); else addEventListener('load', FOF.charger3D); }
