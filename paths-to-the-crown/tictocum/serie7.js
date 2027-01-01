/* TicTocum, série 7 : memes très connus, refaits avec nos enluminures et notre texte. Le nom du meme d'origine est dans « vrai », jamais affiché.
   Le français et l'anglais ne sont PAS des traductions. Formes « lignes » et « legende » : voir tictocum.js. */
(function (D) {
'use strict';
function J(id, vrai, img, k, plans, fr, en, plus) { var m = { id: 's7-' + id, vrai: vrai, img: img, k: k, plans: plans, fr: fr, en: en }; for (var c in plus) m[c] = plus[c]; D.memes.push(m); }

J('saignee-voisine', 'Distracted boyfriend', 'saignee', 'legende', [[47,46,122,50]],
 {qui:'patient_infidele',leg:'elle dit que c\'est l\'oignon le secret',e:[[17,44,'mon médecin'],[47,62,'moi'],[79,13,'la voisine et son oignon']]},
 {qui:'unfaithful_patient',leg:'she says the secret is onions',e:[[17,44,'my doctor'],[47,62,'me'],[79,13,'neighbour with an onion']]});

J('impot-mort', 'Drake', 'm209v', 'lignes', [[54,45,100]],
 {qui:'contribuable_discret',leg:'année 3. ça se passe bien',l:['payer l\'impôt','faire le mort jusqu\'en 1352']},
 {qui:'tax_tips_1348',leg:'year 3. going great',l:['paying tax','playing dead until 1352']},
 {gauche:1,cases:[['m209v',54,45,200],['m38r',72,38,230]]});

J('tout-va-bien', 'This is fine', 'c_haigerloch', 'legende', [[50,52,112,50]],
 {qui:'zen_attitude',leg:'on a mis une bougie',e:[[40,66,'le royaume'],[72,31,'tout va bien']]},
 {qui:'good_vibes_tower',leg:'we lit a candle',e:[[40,66,'the kingdom'],[72,31,'this is fine']]});

J('chat-poisson', 'Woman yelling at a cat', 'm190v', 'duo', [[62,22,210,42],[50,34,106,50,0,-1]],
 {qui:'repas_de_famille',leg:'il a pas dit pardon',a:'C\'ÉTAIT LE POISSON DU ROI',b:'il était sec'},
 {qui:'family_dinner',leg:'no apology so far',a:'THAT WAS THE KING\'S FISH',b:'bit dry'},
 {img2:'m34r'});

J('amputation', 'Is this a pigeon?', 'm148r', 'legende', [[78,42,220,44]],
 {qui:'faculte_de_medecine',leg:'il a eu son diplôme ce matin',e:[[72,62,'mon médecin'],[88,17,'un petit rhume'],[78,98,'c\'est une amputation ?','gros']]},
 {qui:'medical_school_1320',leg:'he graduated this morning',e:[[72,62,'my doctor'],[88,17,'a slight cold'],[78,98,'is this an amputation?','gros']]});

J('etre-le-pont', 'Expanding brain', 'kepha', 'lignes', [[18,38,170]],
 {qui:'genie_du_peage',leg:'2 écus par personne. merci',l:['payer le péage du pont','traverser à la nage','voler le pont','ÊTRE le pont']},
 {qui:'toll_genius',leg:'2 coins each. thank you',l:['paying the bridge toll','swimming across','stealing the bridge','BEING the bridge']},
 {cases:[['kepha',18,38,340],['m151r',50,46,190],['m39r',50,48,118],['m71r',50,40,150]]});

J('pas-de-cou', 'Roll Safe', 'm189r', 'seul', [[50,62,190,50]],
 {qui:'conseil_juridique',leg:'mon avocat est pareil',haut:'on peut pas te couper le cou',bas:'si t\'en as pas'},
 {qui:'legal_advice_1310',leg:'my lawyer has the same build',haut:'they can\'t cut your neck',bas:'if you don\'t have one'});

J('belle-mere', 'One does not simply', 'c_during', 'seul', [[70,20,210,42]],
 {qui:'repas_du_dimanche',leg:'elle a dit « fallait prévenir ». et l\'huile',haut:'ON NE RENTRE PAS COMME ÇA',bas:'CHEZ MA BELLE-MÈRE'},
 {qui:'sunday_lunch',leg:'she said you should have called. then the oil',haut:'ONE DOES NOT SIMPLY',bas:'POP ROUND TO MY MOTHER IN LAW\'S'});

J('echange-raisin', 'Trade offer', 'raisin', 'legende', [[39,50,190,52]],
 {qui:'diplomatie_directe',leg:'il a déjà mangé la moitié',titre:'⚠ OFFRE D\'ÉCHANGE ⚠',e:[[56,92,'je reçois : ton château'],[18,92,'tu reçois : du raisin']]},
 {qui:'direct_diplomacy',leg:'he already ate half',titre:'⚠ TRADE OFFER ⚠',e:[[56,92,'i receive: your castle'],[18,92,'you receive: grapes']]});

J('cest-lui', 'Spider-Man pointing', 'm73r', 'legende', [[49,55,138,52]],
 {qui:'enquete_royale',leg:'la tête dit que c\'est elle',titre:'qui a perdu la tête ?',e:[[22,20,'lui'],[66,18,'lui']]},
 {qui:'royal_inquiry',leg:'the head says it was her',titre:'so who lost his head?',e:[[22,20,'him'],[66,18,'him']]});

J('depuis-toujours', 'Always has been', 'm80v', 'legende', [[50,55,118,54]],
 {qui:'ministere_des_finances',leg:'une bonne poule quand même',e:[[72,23,'attends. le trésor du roi, c\'est UNE POULE ?'],[28,89,'depuis toujours']]},
 {qui:'ministry_of_finance',leg:'good hen though',e:[[72,23,'wait. the royal treasure is ONE HEN?'],[28,89,'always has been']]});

J('feur', 'Quoi ? Feur (EN : What\'s updog)', 'bourreau', 'coupes', [[50,50,118],[70,44,330],[45,30,250,50,2600]],
 {qui:'lapin_officiel_3',leg:'il l\'attendait depuis 14 ans',t:['- une dernière parole ?','- quoi ?','FEUR']},
 {qui:'official_rabbit_3',leg:'14 years of training for this',t:['- smells like updog in here','- what\'s updog?','NOT MUCH. CHIN DOWN']});

J('brainrot', 'Italian brainrot', 'm209r', 'film', [[50,50,125,50],[50,50,118,50,0,1,'m39r'],[50,45,135,50,0,1,'jambes']],
 {titre:'brainrot, édition 1320',qui:'le_petit_dernier',leg:'il parle plus que comme ça',t:['POULETTINO VIOLONINO','CERVO BROCOLINO','PHILIPPO PERDUTO IL TORSO']},
 {titre:'brainrot, 1320 edition',qui:'my_youngest',leg:'he only speaks like this now',t:['CHICKENINO VIOLININO','DEERO BROCCOLINO','PHILIPPO LOSTO IL TORSO']});

/* ---- célébrités des manuscrits ---- */
J('escargot', 'Chevalier contre escargot', 'escargot', 'legende', [[50,48,102,52]],
 {qui:'sport_medieval',leg:'victoire de l\'escargot. match retour dans 4 jours, il arrive',titre:'le combat le plus attendu de 1320',e:[[38,76,'12 ans d\'entraînement'],[84,50,'un escargot']]},
 {qui:'medieval_sports',leg:'snail wins. rematch in 4 days, he\'s on his way',titre:'most anticipated fight of 1320',e:[[38,76,'12 years of training'],[84,50,'a snail']]});

D.oeuvres.bl = { fr: 'Brunetto Latini, Livre du Trésor, v. 1315-1325', en: 'Brunetto Latini, Livres dou Trésor, c. 1315-1325' };
D.images.escargot = { w: 900, h: 1111, c: '#dcc59a', o: 'bl', u: 'https://commons.wikimedia.org/wiki/File:L3706_-_Chevalier_chargeant_un_escargot.jpg' };
D.images.m34r = { w: 330, h: 320, c: '#d9cba6', o: 'ma', u: 'https://commons.wikimedia.org/wiki/File:Maastricht_Book_of_Hours,_BL_Stowe_MS17_f034r_(detail).png' };
D.images.m38r = { w: 636, h: 605, c: '#d6c7a2', o: 'ma', u: 'https://commons.wikimedia.org/wiki/File:Maastricht_Book_of_Hours,_BL_Stowe_MS17_f038r_(detail).png' };
})(window.FOF.TTM_MEMES);
