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
J('m65r','coupes',[[50,50,100],[81,42,360]],{qui:'mes_animaux_et_moi',leg:'il s\'appelait michel',t:['j\'ai adopté un coq','J\'AVAIS UN COQ']},{qui:'pet_diary',leg:'his name was keith',t:['got a pet chicken today','HAD a pet chicken']});
J('m36r','coupes',[[50,50,100],[28,48,330],[18,62,300],[50,50,104]],{qui:'peintre.sur.commande',leg:'satisfait ou tant pis',t:['- dessine un éléphant','- c\'est quoi','- un chien avec un tuyau','dis plus rien']},{qui:'commissions_open',leg:'no refunds',t:['- draw an elephant','- whats that','- dog with a drainpipe','say no more']});
J('m173r','coupes',[[45,50,120],[24,20,430]],{qui:'temoin_genant',leg:'elle achetait des poireaux comme une personne normale',t:['quand tu croises ta prof au marché','MADAME ??']},{qui:'awkward_encounters',leg:'she was buying leeks like a normal person',t:['seeing your teacher outside school','MISS??']});
J('m48r','coupes',[[50,50,112],[22,48,420],[65,13,420],[42,33,520]],{qui:'chien_a_bout',leg:'jour 9',t:['bzz','bzz','je vais manger','LE BZZ']},{qui:'dog_on_the_edge',leg:'day 9',t:['bzz','bzz','i am going to eat','THE BZZ']});
J('c_hawart','coupes',[[30,52,230],[68,48,260]],{qui:'guilde_des_nuls',leg:'combat terminé en 1 seconde',t:['il a pris la classe barde','l\'ours a pris OURS']},{qui:'worst_party_ever',leg:'fight lasted 1 second',t:['he picked bard','BEAR PICKED BEAR']});
J('c_hamle','coupes',[[50,50,104],[69,63,330]],{qui:'service_client_0',leg:'le retour est à ma charge',t:['j\'ai commandé un mec','il est arrivé TIÈDE']},{qui:'customer_disservice',leg:'return postage is on me apparently',t:['ordered a man','ARRIVED LUKEWARM']});
J('m124r','coupes',[[50,50,104],[50,25,330]],{qui:'auto_ecole_1340',leg:'permis obtenu du premier coup',t:['- c\'est par où l\'avant','ON VERRA BIEN']},{qui:'driving_school_1340',leg:'passed first time',t:['- which way is the front','WE\'LL FIND OUT']});
J('c_scharpfenberg','coupes',[[50,70,165],[30,62,330],[50,17,260]],{qui:'fratrie_toxique',leg:'12 blessés. la poubelle est toujours là',t:['moi et mon frère','pour savoir qui descend la poubelle','la poubelle :']},{qui:'sibling_issues',leg:'12 injured. bins still not out',t:['me and my brother','deciding who takes the bins out','the bins:']});
J('c_zweter','coupes',[[50,50,104],[47,24,480]],{qui:'mardi.14h',leg:'on refait un point demain pour parler du point',t:['cette réunion','pouvait être UN PIGEON']},{qui:'tuesday.2pm',leg:'follow up tomorrow to discuss the follow up',t:['this meeting','COULD\'VE BEEN A PIGEON']});
J('dragon','coupes',[[50,62,150],[65,40,400]],{qui:'famous_last_mots',leg:'geoffroy, 1311-1340',t:['- ptdr ton casque','derniers mots de geoffroy']},{qui:'famous.last.words',leg:'geoffrey, 1311-1340',t:['- lol nice hat','geoffrey\'s last words']});
J('m245r','coupes',[[73,45,210],[27,48,330]],{qui:'harpe_et_solitude',leg:'merci jean-chien',t:['personne aime sa musique','SAUF JEAN-CHIEN']},{qui:'harp_and_sadness',leg:'thank u dog keith',t:['nobody likes his music','EXCEPT DOG KEITH']});
J('m134r','coupes',[[50,50,104],[33,28,330],[75,45,400]],{qui:'duo_inseparable',leg:'concert complet (2 places)',t:['répète ce soir','- on joue le même morceau ?','NON']},{qui:'the_inseparables',leg:'sold out (2 seats)',t:['band practice','- are we playing the same song','NO']});
J('m145v','coupes',[[45,50,112],[35,25,360],[62,22,380]],{qui:'luthier_en_colere',leg:'et il joue JUSTE ce con',t:['- t\'as pris ton archet ?','- ouais','C\'EST UN RÂTEAU']},{qui:'angry_violin_maker',leg:'worst part is it sounded fine',t:['- did you bring your bow','- yep','THATS A RAKE']});
J('m166v','coupes',[[50,50,104],[52,15,420]],{qui:'bruno_9_ans',leg:'papa répond plus',t:['ça fait quoi ce bouton','pardon papa']},{qui:'bruno_age_9',leg:'dad is not answering',t:['what does this do','sorry dad']});
J('m76r','coupes',[[50,50,104],[42,33,560]],{qui:'un_cerveau_pour_deux',leg:'on le rend dimanche soir',t:['qui a le cerveau aujourd\'hui','PERSONNE']},{qui:'one_shared_braincell',leg:'custody is every other weekend',t:['who has the brain today','NOBODY']});
J('m132r','coupes',[[47,45,180],[46,42,380],[46,41,900]],{qui:'bernard_pas_complexe',leg:'il dort comme ça aussi',t:['quoi','QUOI','j\'ai un truc sur la tête ?']},{qui:'confident_bernard',leg:'sleeps like this too',t:['what','WHAT','is there something on my head']});
J('m209v','coupes',[[45,50,104],[45,25,480]],{qui:'mamie_securite',leg:'le vase avait 200 ans. toi t\'en avais 8',t:['j\'ai entendu un « oups »','RÉPÈTE']},{qui:'nan_security',leg:'vase was 200 years old. you were 8',t:['i heard an "oops"','SAY IT AGAIN']});
J('m64v','coupes',[[50,50,104],[42,18,480]],{qui:'la_daronne',leg:'elle court plus vite que toi',t:['« j\'ai rangé ma chambre »','COURS']},{qui:'mum.official',leg:'she is faster than you',t:['"yeah i cleaned my room"','RUN']});
J('m82r','coupes',[[50,50,104],[38,55,330]],{qui:'course_partagee',leg:'il a pris par les champs exprès',t:['ah mon chauffeur est là','C\'EST QUOI CETTE MERDE']},{qui:'ride_sharing',leg:'took the scenic route on purpose',t:['oh my ride is here','WHAT THE HELL IS THAT']});
J('lapinchien','coupes',[[50,50,104],[82,44,320]],{qui:'reconversion_pro',leg:'ticket resto et tout',t:['- t\'es pas censé le chasser ?','- il paye bien']},{qui:'career_change',leg:'dental plan and everything',t:['- arent you supposed to hunt him','- he pays well']});
J('c_morungen','coupes',[[45,62,150],[28,48,560]],{qui:'grasse_mat_royale',leg:'on a perdu la guerre vers midi',t:['encore 5 minutes','t\'as raté 4 ROIS']},{qui:'royal_lie_in',leg:'lost the war around lunch',t:['5 more minutes','YOU SLEPT THROUGH 4 KINGS']});
J('c_neidhart','coupes',[[50,60,120],[46,36,480]],{qui:'enquete_de_voisinage',leg:'il a avoué. il était même fier',t:['QUI A PÉTÉ','LUI']},{qui:'neighbourhood_watch',leg:'he confessed. he was proud of it',t:['WHO FARTED','HIM']});
J('kepha','coupes',[[50,42,104],[20,33,380],[80,40,380]],{qui:'sans_contact',leg:'le réseau est nul sans cou',t:['appel vidéo','- tu me vois là ?','- lève-moi un peu']},{qui:'heads_up_hr',leg:'signal is terrible without a neck',t:['video call','- can you see me','- hold me higher']});

/* ---------- seul : gros texte haut et bas ---------- */
J('m71r','seul',[[50,42,150,52]],{qui:'mauvaise_idee',leg:'ça fait 3 heures',haut:'pov : t\'as demandé « ça va ? »',bas:'IL RACONTE'},{qui:'big_mistake',leg:'its been 3 hours',haut:'pov: you asked how hes doing',bas:'HE IS TELLING YOU'});
J('m211r','seul',[[58,45,210,50]],{qui:'levain_et_moi',leg:'son levain s\'appelle thierry',haut:'il a fait UN pain',bas:'il en parle depuis 1322'},{qui:'sourdough_journey',leg:'the starter is called terry',haut:'baked ONE bread',bas:'wont shut up since 1322'});
J('c_hausen','seul',[[50,58,130,50]],{qui:'croisieres_du_fond',leg:'les poissons sont sympas',haut:'- on coule ?',bas:'non on visite le fond'},{qui:'deep_cruises',leg:'fish are friendly',haut:'- are we sinking',bas:'we are exploring downwards'});
J('m151r','seul',[[50,58,150,52]],{qui:'guichet_numero_7',leg:'valable 15 ans',haut:'photo d\'identité',bas:'ils ont dit DE PAS SOURIRE'},{qui:'window_number_7',leg:'valid for 15 years',haut:'passport photo',bas:'they said NO SMILING'});
J('m81v','seul',[[52,48,120,50]],{qui:'chef_de_guerre_inne',leg:'on y est allés quand même',haut:'CHARGEZ ! POUR LA...',bas:'j\'ai oublié'},{qui:'born_leader',leg:'we went anyway',haut:'CHARGE! FOR THE...',bas:'i forgot'});
J('bourreau','seul',[[55,45,135,50]],{qui:'coiffeur_pas_cher',leg:'sans rendez-vous. sans retour',haut:'- juste les pointes svp',bas:'OUPS'},{qui:'budget_barber',leg:'no appointment. no refund. no head',haut:'- just a little off the top',bas:'WHOOPS'},{frit:true});

/* ---------- post : texte blanc au-dessus, image dessous ---------- */

/* ---------- etiq : des mots collés sur l'image [x %, y %, texte] ---------- */
J('m142v','etiq',[[50,50,124]],{qui:'lundi.encore',leg:'',e:[[20,20,'le boulot'],[43,8,'le loyer'],[60,64,'moi'],[80,22,'mon genou gauche']]},{qui:'monday.again',leg:'',e:[[20,20,'work'],[43,8,'rent'],[60,64,'me'],[80,22,'my left knee']]});
J('renard','etiq',[[50,50,118]],{qui:'rh_du_poulailler',leg:'',e:[[80,10,'stage de 6 mois non payé'],[32,14,'kevin, 19 ans'],[32,86,'kevin aussi']]},{qui:'henhouse_hr',leg:'',e:[[76,10,'unpaid internship'],[30,14,'kevin, 19'],[32,86,'more kevins']]});
J('m48r','etiq',[[50,50,112]],{qui:'insomnie_club',leg:'',e:[[55,62,'moi qui essaie de dormir'],[65,6,'un truc gênant dit en 2014'],[26,54,'aussi en 2016']]},{qui:'3am_thoughts',leg:'',e:[[55,62,'me trying to sleep'],[62,6,'weird thing i said in 2014'],[24,54,'also 2016']]});
J('m209r','etiq',[[50,50,112]],{qui:'vie_d_adulte',leg:'',e:[[55,8,'je gère'],[30,68,'je gère pas'],[68,92,'15 minutes de sommeil']]},{qui:'adulting',leg:'',e:[[55,8,'im fine'],[30,68,'im not fine'],[68,92,'15 minutes of sleep']]});
J('bourreau','etiq',[[50,50,118]],{qui:'fin_du_weekend',leg:'',e:[[28,40,'lundi'],[74,62,'moi'],[82,26,'8h']]},{qui:'weekend_over',leg:'',e:[[28,40,'monday'],[74,62,'me'],[82,26,'8 am']]});
J('m240v','etiq',[[28,50,200]],{qui:'serveur_francais_3',leg:'',e:[[15,10,'niveau 90'],[38,86,'niveau 2 mais bonne connexion']]},{qui:'eu_west_3',leg:'',e:[[20,10,'level 90'],[38,86,'level 2 but good wifi']]});

/* ---------- mp : messages privés (1 = à droite) ---------- */
J('m191r','mp',[[42,25,190,20]],{qui:'berthe (secrets)',leg:'',mp:[[0,'t\'as pas entendu ça de moi'],[1,'vas-y'],[0,'c\'est sur gisèle'],[1,'NON'],[0,'j\'ai encore rien dit'],[1,'pardon j\'étais prête']]},{qui:'bertha (secrets)',leg:'',mp:[[0,'u didnt hear this from me'],[1,'go on'],[0,'its about gwen'],[1,'NO'],[0,'i havent said it yet'],[1,'sorry i was ready']]});
J('m190v','mp',[[45,12,170,14]],{qui:'thibaut (en retard)',leg:'',mp:[[1,'t\'es où'],[0,'j\'arrive'],[1,'tu dis ça depuis l\'été'],[0,'je vois le château'],[1,'lequel'],[0,'un grand'],[1,'y\'en a 400'],[0,'y\'a une porte']]},{qui:'toby (late)',leg:'',mp:[[1,'where r u'],[0,'nearly there'],[1,'you said that in summer'],[0,'i can see the castle'],[1,'which one'],[0,'big one'],[1,'theres 400'],[0,'its got a door']]});
J('echecs','mp',[[50,36,160,16]],{qui:'adversaire du jeudi',leg:'',mp:[[1,'c\'est ton tour'],[0,'je réfléchis'],[1,'ça fait 3 ans'],[0,'je réfléchis bien'],[1,'mon fils est né entre-temps'],[0,'échec et mat'],[1,'on joue aux dames']]},{qui:'thursday opponent',leg:'',mp:[[1,'its ur turn'],[0,'im thinking'],[1,'its been 3 years'],[0,'thinking hard'],[1,'i had a son since'],[0,'checkmate'],[1,'this is draughts']]});
J('c_starkenberg','mp',[[55,48,210,17]],{qui:'forgeron pas cher',leg:'',mp:[[1,'mon casque est prêt ?'],[0,'oui'],[1,'il est comment'],[0,'pointu'],[1,'à l\'extérieur hein ?'],[0,'...'],[1,'À L\'EXTÉRIEUR ?'],[0,'fallait préciser']]},{qui:'cheap blacksmith',leg:'',mp:[[1,'is my helmet ready'],[0,'yes'],[1,'whats it like'],[0,'spiky'],[1,'on the outside right'],[0,'...'],[1,'ON THE OUTSIDE RIGHT'],[0,'you didnt specify']]});

/* ---------- live ---------- */
J('m89v','live',[[22,52,230,32]],{qui:'moulin.en.direct',leg:'jour 212. toujours là',live:'EN DIRECT',vus:'2',chat:[['papy_gérard','il tourne là ?'],['moulin_fan','non'],['papy_gérard','et là ?'],['moulin_fan','non'],['papy_gérard','je reste'],['moulin_fan','IL A TOURNÉ'],['papy_gérard','putain j\'étais aux toilettes']]},{qui:'windmill.cam',leg:'day 212. still there',live:'LIVE',vus:'2',chat:[['grandad_ron','is it turning'],['mill_fan','no'],['grandad_ron','how about now'],['mill_fan','no'],['grandad_ron','ill wait'],['mill_fan','IT TURNED'],['grandad_ron','bollocks i was on the loo']]});

/* ---------- com : commentaires ---------- */

/* ---------- sondage ---------- */
J('c_goeli','sondage',[[50,50,140,34]],{qui:'fair_play_zero',leg:'',q:'est-ce que tu triches ?',r:[['non',24],['non (en transpirant)',75],['oui',1],['regarde derrière toi',0]],apres:'il a bougé un pion pendant que tu votais'},{qui:'zero_fair_play',leg:'',q:'are you cheating',r:[['no',24],['no (sweating)',75],['yes',1],['look behind you',0]],apres:'he moved a piece while you were voting'});
J('hache','sondage',[[50,50,112,32]],{qui:'sondage_important',leg:'',q:'ce lapin est :',r:[['mignon',2],['derrière toi',98]],apres:'bonne chance'},{qui:'important_poll',leg:'',q:'this rabbit is:',r:[['cute',2],['behind you',98]],apres:'good luck'});

/* ---------- annonce ---------- */
J('m124r','annonce',[[50,50,112,26]],{qui:'particulier_presse',leg:'',prix:'30 écus',titre:'Cheval, très peu servi',txt:'Marche avant uniquement. Freins à revoir. Pas de selle, j\'ai mis un type. Le type est compris dans le prix.'},{qui:'motivated_seller',leg:'',prix:'30 crowns',titre:'Horse, barely used',txt:'goes forward only. brakes need a look. no saddle so i put a guy on it. guy is included'});
J('m89v','annonce',[[22,50,210,28]],{qui:'agence_du_vent',leg:'',prix:'800 écus',titre:'Moulin 3 pièces, lumineux',txt:'Le séjour tourne. Cuisine : tourne. Chambre au calme quand y\'a pas de vent. Les anciens locataires ont vomi mais c\'est lavé.'},{qui:'windy_estates',leg:'',prix:'800 crowns',titre:'3 bed windmill, bright',txt:'living room spins. kitchen spins. bedroom is quiet when theres no wind. previous tenants were sick everywhere but we mopped'});
J('jambes','annonce',[[50,50,112,28]],{qui:'bas_de_philippe',leg:'',prix:'récompense',titre:'PERDU : le haut de mon corps',txt:'Vu pour la dernière fois mardi à la taverne. Répond au nom de Philippe. Je peux pas appeler, c\'est lui qui a la bouche.'},{qui:'bottom_half_of_phil',leg:'',prix:'reward',titre:'LOST: my top half',txt:'last seen tuesday at the pub. answers to phil. i cant shout for him, hes got the mouth'});

/* ---------- notif ---------- */
J('grimace','notif',[[52,13,380,66]],{qui:'fin_de_mois',leg:'on est le 3',n:[['Banque','Il vous reste 1 écu'],['Banque','Il vous restait 1 écu'],['Maman','c\'est quoi ce cheval à 40 écus ???'],['Banque','mdr']]},{qui:'end_of_month',leg:'its the 3rd',n:[['Bank','You have 1 crown left'],['Bank','You had 1 crown left'],['Mum','what is this 40 crown horse'],['Bank','lol']]});
J('c_haigerloch','notif',[[50,68,170,68]],{qui:'objectif_forme',leg:'courage !',n:[['Santé','Bravo, 10 000 pas aujourd\'hui !'],['Santé','Tiens, vous courez vite'],['Santé','Fréquence cardiaque : oui'],['Santé','Fréquence cardiaque : non']]},{qui:'fitness_goals',leg:'keep it up!',n:[['Health','Nice! 10,000 steps today'],['Health','Wow you are running fast'],['Health','Heart rate: yes'],['Health','Heart rate: no']]});
J('c_morungen','notif',[[30,55,230,70]],{qui:'discipline_de_fer',leg:'',n:[['Réveil','7h00. Debout'],['Réveil','7h10. Debout ?'],['Réveil','11h40. Bon'],['Réveil','14h02. Réveil a quitté le groupe']]},{qui:'iron_discipline',leg:'',n:[['Alarm','7:00. Wake up'],['Alarm','7:10. Wake up?'],['Alarm','11:40. Right then'],['Alarm','2:02 pm. Alarm has left the group']]});
J('queck','notif',[[43,14,360,68]],{qui:'mode_silencieux',leg:'',n:[['Canard','queck'],['Canard','queck'],['Canard','t\'as vu mon message ?'],['Canard','(312 nouveaux messages)']]},{qui:'silent_mode',leg:'',n:[['Duck','queck'],['Duck','queck'],['Duck','did u see my message'],['Duck','(312 new messages)']]});

/* ---------- quiz ---------- */
J('m148r','quiz',[[78,55,210,26]],{qui:'gestes_qui_sauvent',leg:'',q:'des abeilles t\'attaquent. tu fais quoi ?',r:['courir','crier','leur expliquer calmement','être une abeille'],ok:3,apres:'bzz (bravo)'},{qui:'survival_tips',leg:'',q:'bees are attacking you. what do you do',r:['run','scream','explain yourself calmly','be a bee'],ok:3,apres:'bzz (well done)'});

/* ---------- captcha ---------- */
J('c_haigerloch','captcha',[[50,62,100]],{qui:'verification',leg:'',q:'Cochez toutes les cases avec un chevalier vivant',b:'Valider',apres:'Faux. Il y en avait 0.'},{qui:'verification',leg:'',q:'Select all squares with a living knight',b:'Verify',apres:'Wrong. There were 0.'});

/* ---------- appel ---------- */
J('m200r','appel',[[39,28,330,48]],{qui:'famille',leg:'',nom:'Mamie (1212-1298)',sous:'appel vidéo',oui:'« t\'as mangé ? »',non:'elle rappelle. elle a tout son temps'},{qui:'family',leg:'',nom:'Nan (1212-1298)',sous:'video call',oui:'"have you eaten"',non:'shes calling back. shes got all day'});
J('m65r','appel',[[81,42,330,46]],{qui:'mauvais_reseau',leg:'',nom:'Le coq',sous:'appelle depuis le renard',oui:'« ça capte mal ici »',non:'bon bah salut michel'},{qui:'bad_signal',leg:'',nom:'The chicken',sous:'calling from inside the fox',oui:'"signal is awful in here"',non:'ok bye keith'});
J('m151r','appel',[[50,48,380,46]],{qui:'inconnu',leg:'',nom:'Numéro masqué',sous:'il est dans ta cuisine',oui:'« elle est où la moutarde »',non:'il a trouvé la moutarde'},{qui:'unknown',leg:'',nom:'No caller ID',sous:'he is in your kitchen',oui:'"where do you keep the mustard"',non:'he found the mustard'});

/* ---------- erreur ---------- */

/* ---------- maj : journal d'installation ---------- */
J('m132r','maj',[[47,45,190,32]],{qui:'creation_en_cours',leg:'',titre:'Installation de homme.zip',l:['tête ... ok','cou ... ok, un peu trop','bras ... introuvables','bras ... remplacés par des pattes','dignité ... ignorée','terminé avec 14 erreurs']},{qui:'work_in_progress',leg:'',titre:'Installing man.zip',l:['head ... ok','neck ... ok, slightly too much','arms ... not found','arms ... replaced with paws','dignity ... skipped','finished with 14 errors']});

/* ---------- duo : deux images, une vérité ---------- */
J('m155r','duo',[[30,45,220],[47,48,220]],{qui:'histoires_du_soir',leg:'',a:'le dragon que papa a tué',b:'le dragon'},{qui:'bedtime_stories',leg:'',a:'the dragon dad fought',b:'the dragon'},{img2:'m132r'});
J('c_haigerloch','duo',[[50,66,150],[45,48,125]],{qui:'veteran_modeste',leg:'',a:'la bataille, racontée par tonton',b:'la bataille'},{qui:'humble_veteran',leg:'',a:'the battle according to my uncle',b:'the battle'},{img2:'m142r'});

/* ---------- recherche ---------- */

/* ---------- facture ---------- */
J('c_during','facture',[[50,68,140,20]],{qui:'guerre_et_compta',leg:'',titre:'Siège du château',l:[['échelle (trop courte)','12'],['caillou','1'],['caillou renvoyé par eux','-1'],['même caillou','1'],['pansements','340']],tot:['TOTAL','353 écus'],bas:'on a pas eu le château'},{qui:'war_accounting',leg:'',titre:'Castle siege',l:[['ladder (too short)','12'],['rock','1'],['rock, returned by enemy','-1'],['same rock','1'],['bandages','340']],tot:['TOTAL','353 crowns'],bas:'we did not get the castle'});

/* ---------- meteo ---------- */

/* ---------- profil ---------- */
J('m101v','profil',[[68,35,210,32]],{qui:'rencontres_1340',leg:'',nom:'Les Cédric, 31 ans',km:'à 4 km. tous',bio:'On est plusieurs mais on est simples. La chèvre décide pour le resto.',non:'fuir',oui:'hm',apres:'les Cédric vous aiment aussi. ils sont déjà en route'},{qui:'dating_1340',leg:'',nom:'The Garys, 31',km:'4 km away. all of them',bio:'theres a few of us but were easy going. the goat picks the restaurant',non:'run',oui:'hm',apres:'its a match. they are already on their way'});
J('renard','profil',[[80,35,260,32]],{qui:'rencontres_1340',leg:'',nom:'Renard, 34 ans',km:'déjà dans le jardin',bio:'J\'adore les poules. En ami. Je cuisine beaucoup.',non:'non',oui:'cot',apres:'il apporte la sauce'},{qui:'dating_1340',leg:'',nom:'Fox, 34',km:'already in your garden',bio:'love chickens. as friends. i cook a lot',non:'no',oui:'cluck',apres:'he is bringing the sauce'});

/* ---------- vocal ---------- */
J('m36r','vocal',[[50,50,112,38]],{qui:'tonton_trompe',leg:'',dur:'4:37',txt:'« ouais salut... attends... non... si si... c\'était pour te dire... non j\'ai oublié... attends je te rappelle pas »'},{qui:'uncle_trunk',leg:'',dur:'4:37',txt:'"yeah hi... hang on... no... yes... i was calling to say... no its gone... anyway dont call me back"'});

/* ---------- tier : classement ---------- */

/* ---------- gps ---------- */
J('c_niune','gps',[[50,55,130,55]],{qui:'guidage_vocal',leg:'',haut:'Vous êtes arrivé',bas:'au milieu du lac'},{qui:'sat_nav',leg:'',haut:'You have arrived',bas:'in the middle of the lake'});

/* ---------- avis ---------- */
J('m138r','avis',[[50,45,150,25]],{qui:'gastronome_63',leg:'',lieu:'Auberge du Roi',note:2,avis:'Il y avait un doigt dans ma soupe. Je l\'ai signalé au serveur, il m\'a dit « ah, il était là ».',rep:['Réponse du propriétaire','merci, on l\'a recousu']},{qui:'foodie_63',leg:'',lieu:'The King\'s Arms',note:2,avis:'found a finger in my soup. told the waiter and he said "oh THERE it is"',rep:['Response from the owner','thanks we sewed it back on']});
J('c_warte','avis',[[45,68,170,26]],{qui:'curiste_decu',leg:'',lieu:'Bains municipaux',note:1,avis:'Eau tiède et déjà utilisée. Par qui, je ne sais pas, mais il était encore dedans.',rep:['Réponse du propriétaire','c\'est mon père. il fait partie du bain']},{qui:'spa_critic',leg:'',lieu:'Public baths',note:1,avis:'water was warm and already used. not sure by who but he was still in it',rep:['Response from the owner','thats my dad. he comes with the bath']});
J('m211r','avis',[[70,50,190,26]],{qui:'amateur_de_pain',leg:'',lieu:'Boulangerie du bourg',note:1,avis:'J\'ai demandé une baguette bien cuite. Il n\'y a plus de bourg.',rep:['Réponse du boulanger','vous aviez dit bien cuite']},{qui:'bread_lover',leg:'',lieu:'Village bakery',note:1,avis:'asked for my loaf well done. there is no village anymore',rep:['Response from the baker','you said well done']});

/* ---------- perso ---------- */
J('queck','perso',[[46,32,150,36]],{qui:'maj_1.350',leg:'trop fort, à affaiblir',titre:'PERSONNAGE LÉGENDAIRE',nom:'CANARD',stats:[['vie',1],['dégâts',0],['queck',100],['queck',100]],bas:'passif : queck'},{qui:'patch_1.350',leg:'op, needs a nerf',titre:'LEGENDARY CHARACTER',nom:'DUCK',stats:[['health',1],['damage',0],['queck',100],['queck',100]],bas:'passive: queck'});
J('m151r','perso',[[50,55,210,36]],{qui:'maj_1.351',leg:'boss du jeudi',titre:'BOSS FINAL',nom:'TON PROPRIO',stats:[['pitié',0],['réparations',0],['moisissure',88],['te rendre la caution',0]],bas:'ultime : il passe sans prévenir'},{qui:'patch_1.351',leg:'thursday boss',titre:'FINAL BOSS',nom:'LANDLORD',stats:[['mercy',0],['repairs',0],['mould',88],['your deposit',0]],bas:'ultimate: lets himself in'});
J('c_hawart','perso',[[66,50,190,38]],{qui:'maj_1.352',leg:'il a pas lu les règles',titre:'NOUVEL ENNEMI',nom:'OURS',stats:[['ours',100],['ours',100],['diplomatie',1]],bas:'ultime : ours'},{qui:'patch_1.352',leg:'did not read the rules',titre:'NEW ENEMY',nom:'BEAR',stats:[['bear',100],['bear',100],['diplomacy',1]],bas:'ultimate: bear'});

/* ---------- morts ---------- */
J('m48r','morts',[[45,45,150,58]],{qui:'la_mouche',leg:'moi j\'ai rien fait',gros:'GG',morts:[['le chien','bouche','la mouche'],['la mouche','maladie','le chien'],['la mouche 2','maladie','le village'],['la mouche 2','ennui','la mouche 2']],dit:['le village','c\'est abusé les mouches']},{qui:'the_fly',leg:'wasnt me',gros:'GG',morts:[['dog','mouth','the fly'],['the fly','disease','dog'],['fly 2','disease','the village'],['fly 2','boredom','fly 2']],dit:['the village','nerf flies']});

/* ---------- mosaique ---------- */
J('queck','mosaique',[[43,13,330]],{qui:'canard_canard',leg:'',haut:'réunion de famille',bas:'QUECK'},{qui:'duck_duck',leg:'',haut:'family reunion',bas:'QUECK'});

/* ---------- panneau ---------- */
J('hache','panneau',[[45,50,118,66]],{qui:'securite_au_travail',leg:'',haut:'JOURS SANS LAPIN',nb:'0',bas:'record : 1'},{qui:'workplace_safety',leg:'',haut:'DAYS SINCE LAST RABBIT INCIDENT',nb:'0',bas:'record: 1'});

/* ---------- chaine ---------- */
J('m200r','chaine',[[40,45,190,50]],{qui:'transfere_37_fois',leg:'',txt:'ENVOIE CE SQUELETTE À 10 PERSONNES ou il vient dormir chez toi. Jeanne a rigolé. Jeanne dort avec un squelette. Il ronfle. Il prend toute la couverture. Jeanne rigole plus.'},{qui:'forwarded_37_times',leg:'',txt:'SEND THIS SKELETON TO 10 PEOPLE or he will sleep at your house. Joan laughed. Joan now shares a bed with a skeleton. He snores. He steals the blanket. Joan is not laughing.'});
})(window.FOF.TTM_MEMES);
