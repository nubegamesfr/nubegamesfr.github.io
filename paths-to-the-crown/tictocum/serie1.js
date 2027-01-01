/* TicTocum, série 1. Une ligne par meme : J(image, forme, plans, français, anglais, options).
   L'anglais est écrit à part, ce n'est pas une traduction. Les formes sont dans tictocum.js (FORME).
   plans : [x %, y %, largeur, hauteur à l'écran, durée, étirement], voir memes.js. */
(function (D) {
'use strict';
var n = {};
function J(img, k, plans, fr, en, opt) {
  var b = img + '-' + k; n[b] = (n[b] || 0) + 1;
  var m = { id: b + (n[b] > 1 ? n[b] : ''), img: img, k: k, plans: plans, fr: fr, en: en };
  for (var x in opt || {}) m[x] = opt[x];
  D.memes.push(m);
}

/* ---------- coupes : plans secs ---------- */
J('m36r','coupes',[[28,50,185],[28,48,330],[18,62,300],[28,50,185]],{qui:'peintre.sur.commande',leg:'satisfait ou tant pis',t:['- dessine un éléphant','- c\'est quoi','- un chien avec un tuyau','- ok facile']},{qui:'commissions_open',leg:'no refunds',t:['- draw an elephant','- whats that','- dog with a drainpipe','- oh easy']});
J('c_hawart','coupes',[[30,52,230],[68,48,260]],{qui:'guilde_des_nuls',leg:'combat terminé en 1 seconde',t:['il a pris la classe barde','l\'ours a pris OURS']},{qui:'worst_party_ever',leg:'fight lasted 1 second',t:['he picked bard','BEAR PICKED BEAR']});
J('m142r','coupes',[[65,45,250],[39,45,300]],{qui:'strategie_et_coussins',leg:'on a perdu',t:['ma défense : 1 coussin','son armée : ROBERT']},{qui:'pillow_tactics',leg:'we lost',t:['my defence: 1 pillow','his army: GARY']});
J('c_puller','coupes',[[50,55,110],[68,40,330]],{qui:'tenue_correcte_exigee',leg:'c\'était un enterrement',t:['on avait dit PAS de chapeau','KEVIN.']},{qui:'dress_code_smart',leg:'it was a funeral',t:['we said no hats','KEVIN.']});
J('m145v','coupes',[[45,50,112],[35,25,360],[62,22,380]],{qui:'luthier_en_colere',leg:'et il joue JUSTE ce con',t:['- t\'as pris ton archet ?','- ouais','C\'EST UN RÂTEAU']},{qui:'angry_violin_maker',leg:'worst part is it sounded fine',t:['- did you bring your bow','- yep','THATS A RAKE']});
J('m166v','coupes',[[50,50,104],[52,15,420]],{qui:'bruno_bricole',leg:'papa répond plus',t:['ça fait quoi ce bouton','pardon papa']},{qui:'bruno_diy',leg:'dad is not answering',t:['what does this do','sorry dad']});
J('m82r','coupes',[[50,50,104],[38,55,330]],{qui:'course_partagee',leg:'il a pris par les champs exprès',t:['ah mon chauffeur est là','il a pas mis la photo du bon cochon']},{qui:'ride_sharing',leg:'took the scenic route on purpose',t:['oh my ride is here','thats not the pig in the photo']});
J('grylle','coupes',[[22,50,230],[32,39,560]],{qui:'anatomie_pour_tous',leg:'elle a fait des études',t:['il a deux têtes','CELLE DU CUL EST PLUS MALIGNE']},{qui:'anatomy_101',leg:'it went to university',t:['he has two heads','THE ARSE ONE IS SMARTER']});
J('c_morungen','coupes',[[45,62,150],[28,48,560]],{qui:'grasse_mat_royale',leg:'le château est parti sans moi',t:['- encore 5 minutes','- sire on a perdu la guerre']},{qui:'royal_lie_in',leg:'the castle left without me',t:['- 5 more minutes','- sire we lost the war']});
J('c_neidhart','coupes',[[50,60,120],[46,36,480]],{qui:'enquete_de_voisinage',leg:'il a avoué. il était même fier',t:['QUI A PÉTÉ','LUI']},{qui:'neighbourhood_watch',leg:'he confessed. he was proud of it',t:['WHO FARTED','HIM']});

/* ---------- seul : gros texte haut et bas ---------- */
J('bourreau','seul',[[55,45,135,50]],{qui:'coiffeur_pas_cher',leg:'sans rendez-vous. sans retour',haut:'- juste les pointes svp',bas:'OUPS'},{qui:'budget_barber',leg:'no appointment. no refund. no head',haut:'- just a little off the top',bas:'WHOOPS'},{frit:true});

/* ---------- post : texte blanc au-dessus, image dessous ---------- */
J('m130r','post',[[50,50,104]],{qui:'chasseur_patient',leg:'',txt:'12 heures dans un buisson pour attraper ce canard. il est dans le filet depuis ce matin. il me regarde'},{qui:'patient_hunter',leg:'',txt:'12 hours in a bush to catch this duck. hes been in the net since sunrise. we made eye contact'});
J('m112v','post',[[50,50,104]],{qui:'sci_du_pigeon',leg:'',txt:'on a construit une maison au pigeon. il nous a chié dessus depuis SON balcon'},{qui:'pigeon_landlords',leg:'',txt:'built a house for the pigeon. he went up to HIS balcony and shat on us'});
J('m117v','post',[[50,62,125]],{qui:'archer_debutant',leg:'',txt:'ils m\'ont dit vise la pomme. y\'avait pas de pomme. j\'ai visé quand même'},{qui:'beginner_archer',leg:'',txt:'they said aim for the apple. there was no apple. i did my best'});
J('raisin','post',[[38,50,140]],{qui:'mange_tes_fruits',leg:'',txt:'il mange le raisin par le bas en me fixant. c\'est lui qui négocie la paix'},{qui:'eat_your_fruit',leg:'',txt:'he eats grapes from the bottom and he wont break eye contact. he is our peace negotiator'});

/* ---------- etiq : des mots collés sur l'image [x %, y %, texte] ---------- */
J('renard','etiq',[[50,50,118]],{qui:'rh_du_poulailler',leg:'',e:[[80,10,'les RH'],[32,14,'kevin, en stage'],[32,86,'kevin, en sauce']]},{qui:'henhouse_hr',leg:'',e:[[76,10,'HR'],[30,14,'kevin, intern'],[32,86,'kevin, gravy']]});

/* ---------- mp : messages privés (1 = à droite) ---------- */
J('m190v','mp',[[45,12,170,14]],{qui:'thibaut (en retard)',leg:'',mp:[[1,'t\'es où'],[0,'j\'arrive'],[1,'tu dis ça depuis l\'été'],[0,'je vois le château'],[1,'lequel'],[0,'un grand'],[1,'y\'en a 400'],[0,'y\'a une porte']]},{qui:'toby (late)',leg:'',mp:[[1,'where r u'],[0,'nearly there'],[1,'you said that in summer'],[0,'i can see the castle'],[1,'which one'],[0,'big one'],[1,'theres 400'],[0,'its got a door']]});
J('c_rubin','mp',[[70,55,230,17]],{qui:'cheval',leg:'',mp:[[0,'pourquoi tu m\'as attaché'],[1,'t\'es un cheval'],[0,'et alors j\'ai un métier'],[1,'lequel'],[0,'cheval']]},{qui:'horse',leg:'',mp:[[0,'why am i tied up'],[1,'ur a horse'],[0,'so? i have a job'],[1,'what job'],[0,'horse']]});
J('c_starkenberg','mp',[[55,48,210,17]],{qui:'forgeron pas cher',leg:'',mp:[[1,'mon casque est prêt ?'],[0,'oui'],[1,'il est comment'],[0,'pointu'],[1,'à l\'extérieur hein ?'],[0,'...'],[1,'À L\'EXTÉRIEUR ?'],[0,'fallait préciser']]},{qui:'cheap blacksmith',leg:'',mp:[[1,'is my helmet ready'],[0,'yes'],[1,'whats it like'],[0,'spiky'],[1,'on the outside right'],[0,'...'],[1,'ON THE OUTSIDE RIGHT'],[0,'you didnt specify']]});
J('c_brennenberg','mp',[[50,50,170,17]],{qui:'surprise reinmar',leg:'',mp:[[0,'surprise pour reinmar ce soir'],[1,'on amène les épées ?'],[0,'pourquoi'],[1,'pour le gâteau'],[0,'y\'a pas de gâteau'],[1,'ok'],[1,'on amène les épées ?'],[0,'oui']]},{qui:'reinmars surprise party',leg:'',mp:[[0,'surprise party for reinmar tonight'],[1,'do we bring swords'],[0,'why'],[1,'for the cake'],[0,'there is no cake'],[1,'ok'],[1,'do we bring swords'],[0,'yes']]});

/* ---------- live ---------- */
J('m176r','live',[[50,50,190,26]],{qui:'chef_ouistiti',leg:'recette facile pour débutants',live:'EN DIRECT',vus:'212',chat:[['kevin1348','première'],['tata_josiane','combien de temps à four chaud ?'],['chef_ouistiti','c\'est quoi un four'],['le_poulet','aidez-moi'],['tata_josiane','ah il a l\'air tendre'],['le_poulet','MADAME']]},{qui:'chef_marmoset',leg:'easy recipe for beginners',live:'LIVE',vus:'212',chat:[['kevin1348','first'],['aunt_maud','how long in a hot oven'],['chef_marmoset','whats an oven'],['the_chicken','help me'],['aunt_maud','ooh looks tender'],['the_chicken','MAUD']]});
J('m89v','live',[[22,52,230,32]],{qui:'moulin.en.direct',leg:'jour 212. toujours là',live:'EN DIRECT',vus:'2',chat:[['papy_gérard','il tourne là ?'],['moulin_fan','non'],['papy_gérard','et là ?'],['moulin_fan','non'],['papy_gérard','je reste'],['moulin_fan','IL A TOURNÉ'],['papy_gérard','putain j\'étais aux toilettes']]},{qui:'windmill.cam',leg:'day 212. still there',live:'LIVE',vus:'2',chat:[['grandad_ron','is it turning'],['mill_fan','no'],['grandad_ron','how about now'],['mill_fan','no'],['grandad_ron','ill wait'],['mill_fan','IT TURNED'],['grandad_ron','bollocks i was on the loo']]});

/* ---------- com : commentaires ---------- */
J('m173r','com',[[45,50,120,52],[24,20,420,30,9000]],{qui:'nouvelle_moi',leg:'',t:['nouvelle coupe ! des avis ?',''],titre:'3 commentaires',com:[['coiffeur_du_roi','qui t\'a fait ça. donne un nom'],['maman','tu es très belle'],['papa','c\'est un chien']]},{qui:'new_hair_new_me',leg:'',t:['new haircut! thoughts?',''],titre:'3 comments',com:[['the_kings_barber','who did this. i want a name'],['mum','you look beautiful'],['dad','thats a dog']]});


/* ---------- annonce ---------- */
J('m155r','annonce',[[38,50,140,28]],{qui:'jean.le.brule',leg:'',prix:'à débattre vite',titre:'Chauffage d\'appoint',txt:'Consomme 2 chèvres par jour. Vendu avec la maison (en poudre).'},{qui:'burnt_john',leg:'',prix:'open to offers, quickly',titre:'Space heater',txt:'runs on 2 goats a day. comes with the house (powdered)'});
J('jambes','annonce',[[50,50,112,28]],{qui:'bas_de_philippe',leg:'',prix:'récompense',titre:'PERDU : le haut de mon corps',txt:'Il répond au nom de Philippe. Moi je réponds pas, c\'est lui qui a la bouche.'},{qui:'bottom_half_of_phil',leg:'',prix:'reward',titre:'LOST: my top half',txt:'answers to phil. i dont answer to anything, he took the mouth'});
J('m142r','annonce',[[34,45,220,28]],{qui:'eleveur_epuise',leg:'',prix:'gratuit',titre:'Donne mouton',txt:'Je ne répondrai à aucune question sur le mouton. Venez avec un casque. Ne le regardez pas. Je suis sérieux, prenez-le.'},{qui:'exhausted_farmer',leg:'',prix:'free',titre:'Free sheep',txt:'i will not be answering questions about the sheep. bring a helmet. dont look at him. im serious just take him'});

/* ---------- notif ---------- */
J('grimace','notif',[[52,13,380,66]],{qui:'fin_de_mois',leg:'on est le 3',n:[['Banque','Il vous reste 1 écu'],['Banque','Il vous restait 1 écu'],['Maman','c\'est quoi ce cheval à 40 écus ???'],['Banque','mdr']]},{qui:'end_of_month',leg:'its the 3rd',n:[['Bank','You have 1 crown left'],['Bank','You had 1 crown left'],['Mum','what is this 40 crown horse'],['Bank','lol']]});
J('c_haigerloch','notif',[[50,68,170,68]],{qui:'objectif_forme',leg:'courage !',n:[['Santé','Bravo, 10 000 pas aujourd\'hui !'],['Santé','Tiens, vous courez vite'],['Santé','Fréquence cardiaque : oui'],['Santé','Fréquence cardiaque : non']]},{qui:'fitness_goals',leg:'keep it up!',n:[['Health','Nice! 10,000 steps today'],['Health','Wow you are running fast'],['Health','Heart rate: yes'],['Health','Heart rate: no']]});

/* ---------- quiz ---------- */
J('m148r','quiz',[[78,55,210,26]],{qui:'gestes_qui_sauvent',leg:'',q:'des abeilles t\'attaquent. tu fais quoi ?',r:['courir','crier','pousser jo','être une abeille'],ok:2,apres:'jo a voté pour courir'},{qui:'survival_tips',leg:'',q:'bees are attacking you. what do you do',r:['run','scream','push joe','be a bee'],ok:2,apres:'joe voted run'});

/* ---------- captcha ---------- */
J('c_haigerloch','captcha',[[50,62,100]],{qui:'verification',leg:'',q:'Cochez toutes les cases avec un chevalier vivant',b:'Valider',apres:'Faux. Il y en avait 0.'},{qui:'verification',leg:'',q:'Select all squares with a living knight',b:'Verify',apres:'Wrong. There were 0.'});


/* ---------- erreur ---------- */
J('rose','erreur',[[50,40,150,32]],{qui:'support_technique',leg:'',titre:'cheval.exe',txt:'Une erreur est survenue pendant le dessin du cheval. Continuer quand même ?',b:['Oui','Oui mais en rose'],apres:'merci. c\'est pire'},{qui:'tech_support',leg:'',titre:'horse.exe',txt:'Something went wrong while drawing the horse. Continue anyway?',b:['Yes','Yes but pink'],apres:'thanks. its worse now'});



/* ---------- recherche ---------- */
J('bourreau','recherche',[[55,48,135,68]],{qui:'historique_prive',leg:'',q:'comment recoller',s:['comment recoller tête','comment recoller tête à l\'envers oups','lapin prison combien d\'années','lapin déménagement urgent']},{qui:'private_history',leg:'',q:'how to reattach',s:['how to reattach head','how to reattach head backwards oops','can rabbits go to prison','emergency moving van rabbit']});
J('m153v','recherche',[[45,50,118,68]],{qui:'historique_prive',leg:'',q:'mon cheval fait',s:['mon cheval fait de la musique','mon cheval fait la gueule','mon cheval fait mieux mon travail que moi','mon cheval fait prout en do majeur']},{qui:'private_history',leg:'',q:'why does my horse',s:['why does my horse have a guy on it','why does my horse hate me','why does my horse sound like jazz','why does my horse know my password']});

/* ---------- facture ---------- */
J('c_during','facture',[[50,68,140,20]],{qui:'guerre_et_compta',leg:'',titre:'Siège du château',l:[['échelle (trop courte)','12'],['caillou','1'],['caillou renvoyé par eux','-1'],['même caillou','1'],['pansements','340']],tot:['TOTAL','353 écus'],bas:'on a pas eu le château'},{qui:'war_accounting',leg:'',titre:'Castle siege',l:[['ladder (too short)','12'],['rock','1'],['rock, returned by enemy','-1'],['same rock','1'],['bandages','340']],tot:['TOTAL','353 crowns'],bas:'we did not get the castle'});

/* ---------- meteo ---------- */
J('c_hausen','meteo',[[50,55,130,24]],{qui:'meteo_marine',leg:'présenté par un mec sur un toit',titre:'Météo de la semaine',l:[['lundi','pluie'],['mardi','pluie de flèches'],['mercredi','grenouilles'],['jeudi','le monsieur de la météo est mort'],['vendredi','grand soleil']]},{qui:'shipping_forecast',leg:'presented by a man on a roof',titre:'This week\'s weather',l:[['mon','rain'],['tue','arrows'],['wed','frogs'],['thu','weather man has died'],['fri','sunny spells']]});

/* ---------- profil ---------- */
J('renard','profil',[[80,35,260,32]],{qui:'rencontres_1340',leg:'',nom:'Renard, 34 ans',km:'déjà dans le jardin',bio:'J\'adore les poules. En ami. Je cuisine beaucoup.',non:'non',oui:'cot',apres:'il apporte la sauce'},{qui:'dating_1340',leg:'',nom:'Fox, 34',km:'already in your garden',bio:'love chickens. as friends. i cook a lot',non:'no',oui:'cluck',apres:'he is bringing the sauce'});



/* ---------- gps ---------- */
J('m190v','gps',[[50,35,135,55]],{qui:'guidage_vocal',leg:'',haut:'Le monsieur est mort.',bas:'Recalcul de l\'itinéraire'},{qui:'sat_nav',leg:'',haut:'That guy has died.',bas:'Recalculating'});

/* ---------- avis ---------- */
J('m138r','avis',[[50,45,150,25]],{qui:'gastronome_63',leg:'',lieu:'Auberge du Roi',note:2,avis:'Il y avait un doigt dans ma soupe. Je l\'ai signalé au serveur, il m\'a dit « ah, il était là ».',rep:['Réponse du propriétaire','merci, on l\'a recousu']},{qui:'foodie_63',leg:'',lieu:'The King\'s Arms',note:2,avis:'found a finger in my soup. told the waiter and he said "oh THERE it is"',rep:['Response from the owner','thanks we sewed it back on']});
J('c_warte','avis',[[45,68,170,26]],{qui:'curiste_decu',leg:'',lieu:'Bains municipaux',note:1,avis:'Eau tiède et déjà utilisée. Par qui, je ne sais pas, mais il était encore dedans.',rep:['Réponse du propriétaire','c\'est mon père. il fait partie du bain']},{qui:'spa_critic',leg:'',lieu:'Public baths',note:1,avis:'water was warm and already used. not sure by who but he was still in it',rep:['Response from the owner','thats my dad. he comes with the bath']});


/* ---------- morts ---------- */
J('c_brennenberg','morts',[[50,55,190,60]],{qui:'gunther_pro',leg:'',gros:'AH',morts:[['gunther','épée','reinmar'],['gunther','épée','reinmar (encore)'],['gunther','épée','le chapeau de reinmar'],['gunther','escalier','gunther']],dit:['reinmar','PTDRRRR']},{qui:'gunther_pro',leg:'',gros:'AH',morts:[['gunther','sword','reinmar'],['gunther','sword','reinmar (again)'],['gunther','sword','reinmars hat'],['gunther','stairs','gunther']],dit:['reinmar','LMAOOOO']});
J('m48r','morts',[[45,45,150,58]],{qui:'la_mouche',leg:'moi j\'ai rien fait',gros:'GG',morts:[['le chien','bouche','la mouche'],['la mouche','maladie','le chien'],['la mouche 2','maladie','le village'],['la mouche 2','ennui','la mouche 2']],dit:['le village','c\'est abusé les mouches']},{qui:'the_fly',leg:'wasnt me',gros:'GG',morts:[['dog','mouth','the fly'],['the fly','disease','dog'],['fly 2','disease','the village'],['fly 2','boredom','fly 2']],dit:['the village','nerf flies']});

/* ---------- mosaique ---------- */
J('grimace','mosaique',[[52.5,13,300]],{qui:'histoire_vraie',leg:'',haut:'t\'éternues. quelqu\'un dit « à tes souhaits »',bas:'T\'HABITES SEUL'},{qui:'true_story',leg:'',haut:'you sneeze. someone says "bless you"',bas:'YOU LIVE ALONE'});


/* ---------- chaine ---------- */
J('m200r','chaine',[[40,45,190,50]],{qui:'transfere_37_fois',leg:'',txt:'ENVOIE CE SQUELETTE À 10 PERSONNES ou il vient dormir chez toi. Jeanne a rigolé. Ça fait 6 ans. Ils ont un crédit.'},{qui:'forwarded_37_times',leg:'',txt:'SEND THIS SKELETON TO 10 PEOPLE or he will sleep at your house. Joan laughed. That was 6 years ago. They have a mortgage.'});
})(window.FOF.TTM_MEMES);
