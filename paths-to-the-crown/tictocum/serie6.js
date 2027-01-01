/* TicTocum, série 6 : formats repérés dans les Reels envoyés par la personne (le principe seulement). Mêmes règles que serie5.js.
   filtres : un réglage d'image par plan. cases et reste : voir la forme « grille » dans tictocum.js. */
(function (D) {
'use strict';
function J(id, img, k, plans, fr, en, plus) { var m = { id: 's6-' + id, img: img, k: k, plans: plans, fr: fr, en: en }; for (var c in plus) m[c] = plus[c]; D.memes.push(m); }
function F(id, plans, fr, en, plus) { J(id, plans[0][0], 'film', plans.map(function (p) { return [p[1], p[2], p[3], p[4] || 46, 0, 1, p[0]]; }), fr, en, plus); }

/* ---- le chevalier qui rate, puis réussit ---- */
F('premiere-charge', [['m153v',54,50,112],['c_puller',50,58,150],['c_puller',60,38,330]],
 {qui:'chevalier_motive',leg:'ne lâchez jamais vos rêves',titre:'ma première charge vs 3 ans d\'entraînement',t:['jour 1. j\'ai trouvé le cheval','3 ans plus tard. CHARGE PARFAITE','c\'était les nôtres'],com:[['le_capitaine','techniquement magnifique'],['michel','aïe']]},
 {qui:'knight_grind',leg:'never give up on your dreams',titre:'my first charge vs 3 years of training',t:['day 1. i found the horse','3 years later. PERFECT CHARGE','those were our guys'],com:[['the_captain','technically flawless'],['colin','ow']]});
F('mauvais-chateau', [['douves',55,72,230],['c_luppin',34,56,300],['c_hamle',45,42,118]],
 {qui:'sauveur_de_dames',leg:'14 mois de siège',titre:'je sauve ma princesse, essai 1 à 3',t:['essai 1 : je suis tombé dans les morts','essai 2 : j\'ai attaqué un mur. il a gagné','essai 3 : J\'Y SUIS. bonjour madame vous êtes qui'],com:[['la_dame','moi c\'est l\'auberge'],['la_dame','2 nuits minimum']]},
 {qui:'damsel_saver',leg:'14 months of siege',titre:'rescuing my princess, attempts 1 to 3',t:['attempt 1: fell in the dead people','attempt 2: fought a wall. lost','attempt 3: IM IN. hi who are you'],com:[['the_lady','this is an inn'],['the_lady','2 night minimum']]});

/* ---- 25 indispensables ---- */
J('25-batons', 'massue', 'grille', [[62,20,300]],
 {qui:'la_vie_simple',leg:'tout est lié en bio. tout est le bâton',titre:'mes 25 indispensables de l\'hiver',l:['épée','canne','fourchette','peigne','chien','dîner','médecin','lit','porte','chaise','jouet','cheval','ami','savon','bougie','oreiller','remède','dessert','clé','tonton','livre','manteau','chat','mari','bâton'],bas:'le 20 me doit de l\'argent'},
 {qui:'simple_living',leg:'everything linked in bio. its all the stick',titre:'my 25 winter must haves',l:['sword','cane','fork','comb','dog','dinner','doctor','bed','door','chair','toy','horse','friend','soap','candle','pillow','medicine','pudding','key','uncle','book','coat','cat','husband','stick'],bas:'number 20 owes me money'},
 {cases:[['massue',61,20,400]]});
J('25-guerre', 'm145v', 'grille', [[62,40,300]],
 {qui:'intendant_des_armees',leg:'départ demain matin',titre:'25 indispensables pour partir en guerre',l:['épée','casque','cheval','chien','bouclier','trompette','arbalète','trébuchet','échelle','massue','hache','bateau','violon','étendard','poule','moulin','charrette','marmite','canard','dragon','paon','cerf','château','lapin','jean'],bas:'budget voté ce matin : le violon'},
 {qui:'army_logistics',leg:'we leave at dawn',titre:'25 essentials for going to war',l:['sword','helmet','horse','dog','shield','trumpet','crossbow','trebuchet','ladder','club','axe','boat','fiddle','banner','hen','windmill','cart','pot','duck','dragon','peacock','deer','castle','rabbit','keith'],bas:'budget approved today: the fiddle'},
 {reste:12,cases:[['m41r',17,23,260],['c_starkenberg',33,54,560],['m126r',52,68,150],['m48r',48,62,170],['c_ringgenberg',20,48,420],['m126r',20,26,280],['m166v',48,68,210],['m243v',50,50,110],['m244r',46,62,420],['massue',61,20,400],['hache',74,15,260],['c_hausen',50,72,170],['m145v',58,42,240],['douves',30,28,420],['renard',36,72,330],['m89v',22,42,210],['m198v',74,70,260],['c_warte',86,78,420],['queck',44,18,420],['m155r',42,55,130],['m71r',50,45,120],['m39r',68,45,170],['c_during',50,30,170],['hache',48,55,190],['m200r',12,30,380]]});

/* ---- le même objet, de moche à beau, en cinq étapes ---- */
F('casque-5', [['c_starkenberg',33,55,420],['c_starkenberg',33,55,420],['c_starkenberg',33,55,420],['c_starkenberg',33,55,420],['c_brennenberg',46,47,300]],
 {qui:'forge_satisfaisante',leg:'300 heures de travail. très satisfaisant',titre:'le même casque en 5 étapes',t:['1. moche','2. déjà moins moche','3. beau','4. MAGNIFIQUE','5. il l\'a pas mis'],com:[['le_forgeron','pas une rayure. je suis très fier'],['le_client','hgk']]},
 {qui:'oddly_satisfying_forge',leg:'300 hours of work. so satisfying',titre:'same helmet, 5 stages',t:['1. ugly','2. less ugly','3. nice','4. GORGEOUS','5. he left it at home'],com:[['the_blacksmith','not a scratch on it. so proud'],['the_client','hgk']]},
 {filtres:['grayscale(1) brightness(.55) contrast(.8)','grayscale(.7) brightness(.75)','saturate(.9)','saturate(1.7) brightness(1.12) contrast(1.1)','']});
F('epee-5', [['m41r',21,27,245],['m41r',21,27,245],['m41r',21,27,245],['m41r',21,27,245],['m41r',21,27,245]],
 {qui:'luxe_et_ferraille',leg:'investissez dans vous-même',titre:'une épée à 1, 10, 100, 1 000 et 10 000 écus',t:['1 écu : elle est rouillée','10 écus : on a enlevé la rouille','100 écus : on a soufflé dessus','1 000 écus : elle a un prénom','10 000 écus : on a remis la rouille'],com:[['brigitte_l_epee','m\'appelez pas comme ça'],['client_serieux','j\'en prends deux']]},
 {qui:'luxury_scrap',leg:'invest in yourself',titre:'1, 10, 100, 1,000 and 10,000 crown sword',t:['1 crown: its rusty','10 crowns: we removed the rust','100 crowns: we blew on it','1,000 crowns: it has a first name','10,000 crowns: we put the rust back'],com:[['brenda_the_sword','dont call me that'],['serious_buyer','ill take two']]},
 {filtres:['sepia(1) saturate(2.6) hue-rotate(-22deg) brightness(.62)','grayscale(.6) brightness(.9)','saturate(1.1)','saturate(1.7) brightness(1.12) contrast(1.1)','sepia(1) saturate(2.6) hue-rotate(-22deg) brightness(.62)']});
F('poulet-5', [['m176r',58,50,250],['m176r',58,50,250],['m176r',58,50,250],['m176r',58,50,250],['m200r',50,50,118]],
 {qui:'cuisson_parfaite',leg:'le secret c\'est la patience',titre:'les 5 cuissons du poulet',t:['1. cru','2. rosé','3. parfait','4. un peu trop','5. on cherche la maison'],com:[['les_voisins','nous aussi'],['le_poulet','moi ça va']]},
 {qui:'perfect_roast',leg:'the secret is patience',titre:'5 levels of roast chicken',t:['1. raw','2. pink','3. perfect','4. bit overdone','5. wheres the house'],com:[['the_neighbours','ours too'],['the_chicken','im fine']]},
 {filtres:['grayscale(1) brightness(1.15)','sepia(.5) saturate(1.6) hue-rotate(-25deg)','sepia(.8) saturate(2.4)','sepia(1) saturate(1.5) brightness(.38)','']});

/* ---- j'ai annulé mon abonnement (à la dîme) ---- */
F('dime-annulee', [['c_schreiber',28,42,330],['c_schreiber',50,64,300],['douves',45,64,150]],
 {qui:'libre_et_riche_1340',leg:'faites le tri dans vos dépenses',titre:'j\'ai annulé mon abonnement à la dîme',t:['34 ans que je paye, je m\'en sers jamais','j\'ai écrit « stop » et j\'ai envoyé','ah ils ont un service client'],com:[['service_client','on est tristes de vous voir partir'],['service_client','par la fenêtre']]},
 {qui:'debt_free_1340',leg:'go through your subscriptions people',titre:'i cancelled my tithe subscription',t:['34 years of paying and i never even use it','so i wrote "stop" and sent it','oh they have customer service'],com:[['customer_service','were sorry to see you go'],['customer_service','out the window']]});
J('dime-resilier', 'c_zweter', 'cookies', [[48,30,230,26]],
 {qui:'espace_client_du_seigneur',leg:'résiliation en 1 clic',titre:'Vous voulez résilier la dîme ?',txt:'Vous perdrez : votre champ, votre toit, et l\'option Genoux.',b:['Rester','Rester, mais en pleurant'],apres:'Merci. Vous êtes passé à la Dîme Premium. C\'est pareil avec deux poules de plus.'},
 {qui:'manor_account',leg:'cancel in 1 click',titre:'Cancel your tithe?',txt:'You will lose: your field, your roof, and the Kneecaps add-on.',b:['Stay','Stay, but crying'],apres:'Thanks! You are now on Tithe Premium. Same thing, two more hens.'});
J('abonnements', 'm211r', 'facture', [[30,45,190,20]],
 {qui:'budget_du_serf',leg:'je sais pas où passe mon argent',titre:'Mes abonnements du mois',l:[['le seigneur','3 poules'],['le pont','1 poule'],['le pont (retour)','4 poules'],['Peste+ (essai gratuit)','0'],['garde de mes poules','2 poules']],tot:['IL ME RESTE','-10 poules'],bas:'l\'essai gratuit se termine demain'},
 {qui:'serf_budget',leg:'no idea where my money goes',titre:'My monthly subscriptions',l:[['the lord','3 hens'],['bridge','1 hen'],['bridge (way back)','4 hens'],['Plague+ (free trial)','0'],['hen storage','2 hens']],tot:['LEFT OVER','-10 hens'],bas:'free trial ends tomorrow'});

/* ---- le roi très sérieux et le bruit ridicule (tout se lit, aucun son) ---- */
F('attaque-silence', [['c_zweter',47,24,420],['c_zweter',48,30,230],['c_ringgenberg',48,78,200]],
 {qui:'edouard_le_sage',leg:'effet de surprise',titre:'« cette nuit, nous attaquerons en silence »',t:['« pas un mot. pas un souffle. »','« tout repose sur votre discrétion »','(pouic) (pouic) (pouic) (pouic)'],com:[['l_ennemi','on vous ouvre ?'],['thierry','c\'est les bottes neuves pardon']]},
 {qui:'edouard_the_wise',leg:'element of surprise',titre:'"tonight, we attack in total silence"',t:['"not a word. not a breath."','"everything depends on your stealth"','(squeak) (squeak) (squeak) (squeak)'],com:[['the_enemy','want us to get the door?'],['keith','new boots sorry']]});
F('minute-silence', [['m138r',28,30,420],['m138r',50,42,150],['m138r',80,38,330]],
 {qui:'henri_officiel',leg:'une cérémonie très digne',titre:'minute de silence pour jean-luc, mort de faim',t:['« il nous manquera à tous »','(silence)','(CROUNCH)'],com:[['veuve_de_jean_luc','c\'était SA part'],['henri_officiel','on reprend à zéro. qui a fini les chips']]},
 {qui:'henri_official',leg:'a dignified ceremony',titre:'a minute of silence for colin, who starved',t:['"he will be missed by all of us"','(silence)','(CRUNCH)'],com:[['colins_widow','that was HIS plate'],['henri_official','start again. no eating this time']]});
F('allocution-canard', [['c_zweter',47,24,420],['c_zweter',47,24,560],['queck',43,13,520]],
 {qui:'edouard_le_sage',leg:'17e prise',titre:'le roi annonce la fin du monde',t:['« mes chers sujets, l\'heure est grave »','« il ne nous reste plus que... »','QUECK'],com:[['edouard_le_sage','on la refait'],['edouard_le_sage','QUI L\'A LAISSÉ RENTRER'],['le_canard','queck']]},
 {qui:'edouard_the_wise',leg:'take 17',titre:'the king announces the end of the world',t:['"my people, these are dark times"','"all we have left is..."','QUECK'],com:[['edouard_the_wise','ok again from the top'],['edouard_the_wise','WHO KEEPS LETTING HIM IN'],['the_duck','queck']]});
})(window.FOF.TTM_MEMES);
