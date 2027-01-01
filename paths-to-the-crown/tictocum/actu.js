/* TicTocum, l'actu de 2026 racontée en 1300. Parodie, jamais écrit à l'écran (demande du 1er janvier) : le nom déformé et les détails médiévaux doivent suffire à le voir. Fichier à part : l'enlever de la page suffit à tout couper.
   fin : dernier jour d'affichage (date de l'appareil) ; passé ce jour, le meme ne se charge plus. Faits, sources et dates : SOURCES.md.
   Règle : le fait de départ est public, réel et sourcé ; l'exagération doit être impossible à croire. Autant de blagues par bord politique.
   Le français et l'anglais ne parlent pas toujours du même sujet. */
(function (D) {
'use strict';
var n = new Date(), auj = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
function J(id, fin, img, k, plans, fr, en, plus) {
  if (auj > fin) return;
  var m = { id: 'actu-' + id, fin: fin, img: img, k: k, plans: plans, fr: fr, en: en }; for (var c in plus) m[c] = plus[c];
  fr.qui = 'gazette_du_royaume_1342'; en.qui = 'kingdom_gazette_1342'; D.memes.push(m);
}

J('deux-siciles', '2027-02-28', 'c_niune', 'film', [[50,42,165,50],[68,44,300,48],[50,50,112,50]],
 {leg:'source : ma cousine sur le port',titre:'oh DINGUERIE les gars, le sire Bardellum est avec la princesse des DEUX-SICILES',t:['','DEUX. Siciles.','moi j\'ai même pas UNE ferme'],com:[['jo_du_moulin','y a une promo sur les siciles ?']]},
 {leg:'source: my cousin at the docks',titre:'HUGE. Sire Bardellum of France is dating the princess of the TWO Sicilies',t:['','TWO. Sicilies.','i don\'t even have ONE farm'],com:[['joe_of_the_mill','is there a sale on sicilies?']]});

J('quatrieme-siege', '2027-02-28', 'm244r', 'film', [[62,60,150,58],[42,55,330,50],[56,60,120,60]],
 {leg:'les gens du château ont gardé son pot de chambre',titre:'Jehan-Luc de Meslenchon attaque le château pour la 4e fois',t:['','cette fois il a une échelle','ceux d\'en haut le tutoient'],com:[['un_garde','salut jehan-luc. comme d\'hab ?']]},
 {leg:'they kept his chamber pot from last time',titre:'Jehan-Luc de Meslenchon attacks the castle for the 4th time',t:['','this time he has a ladder','the guards know him by name'],com:[['a_guard','morning jehan-luc. the usual?']]});

J('tournoi-gauche', '2027-02-28', 'c_scharpfenberg', 'film', [[50,60,112,50],[72,68,230,50],[50,20,230,50]],
 {leg:'66 % au premier tour. le 2e tour c\'est contre tout le monde',titre:'Raphaëlus de la Place Publique gagne le grand tournoi',t:['','contre ses propres copains','ok. qui lui dit que la guerre c\'est demain'],com:[['le_copain','bien joué. tu m\'as cassé le bras']]},
 {leg:'10 days. nobody brought a souvenir',titre:'four people just went all the way around the MOON',t:['','and didn\'t get out of the cart','my wife does that at the market'],com:[['the_driver','there was nowhere to park']]});

J('attalus-village', '2027-02-28', 'm142r', 'film', [[50,50,112,50],[74,42,260,50],[24,50,260,50]],
 {leg:'il a demandé à quelle heure ça ferme, la campagne',titre:'le jeune sire Attalus veut le trône. il est venu le dire au village',t:['','pour montrer qu\'il est pas que de Paris','le mouton attend le programme'],com:[['le_mouton','bêêê (sans commentaire)']]},
 {leg:'he asked what time the countryside closes',titre:'young Sire Attalus wants the throne. he announced it in a tiny village',t:['','to prove he\'s not just a Paris guy','the sheep remains undecided'],com:[['the_sheep','baa (no comment)']]});

J('cousins-retaillon', '2027-02-28', 'c_neidhart', 'film', [[50,58,118,56],[50,36,300,58],[18,52,270,66]],
 {leg:'les 26 % restants font la vaisselle',titre:'sire Retaillon élu chef par sa propre maison à 74 %',t:['','discours très digne','lui il a voté pour le cheval'],com:[['le_cheval','je suis prêt']]},
 {leg:'three kings died waiting',titre:'the Knights of New York won the big tournament after 53 YEARS',t:['','their captain, very dignified','this guy has been holding it since 1973'],com:[['grandpa','i can finally die. actually no. one more']]});

J('budget-493', '2027-02-28', 'c_schreiber', 'sondage', [[50,50,112,50]],
 {leg:'maistre Cornutus vous remercie de votre participation',q:'Êtes-vous d\'accord avec le budget du royaume ?',r:[['oui',0],['non',0],['je peux le lire ?',0]],apres:'49.3. C\'était déjà passé. Bonne journée'},
 {leg:'chancellor Cornutus of France thanks you for taking part',q:'Do you approve the kingdom\'s budget?',r:[['yes',0],['no',0],['can i read it?',0]],apres:'It passed before you clicked. Have a nice day'});

J('ni-droite', '2027-02-28', 'm121r', 'film', [[50,50,112,58],[38,28,250,60],[50,50,112,60]],
 {leg:'les autres candidats ont demandé un tapis',titre:'Teddius Rinérus veut être roi. il est « ni de droite, ni de gauche »',t:['','normal','tu tombes des deux côtés'],com:[['son_adversaire','il m\'a serré la main. je suis au plafond']]},
 {leg:'the other candidates asked for a mat',titre:'judo champion Teddius Rinerus wants to be king of France. "neither left nor right"',t:['','fair enough','you hit the floor either way'],com:[['his_opponent','he shook my hand. i\'m on the roof']]});

J('anglois-6-4', '2027-06-30', 'c_puller', 'notif', [[50,50,112,62]],
 {leg:'on est encore 4es. c\'est presque une médaille',n:[['Mondial','Les Anglois 6 - 4 Nous'],['Crécy, 1346','bienvenue au club'],['Kylianus','j\'ai battu le record de buts de l\'histoire'],['Tout le royaume','OUI MAIS LES ANGLOIS']]},
 {leg:'it was for third place. we made a statue',n:[['World Cup','England 6 - 4 France'],['England','IT\'S COMING HOME'],['Everyone','that was for third place'],['England','A BIT OF IT IS COMING HOME']]});

J('corbeau-167', '2027-03-31', 'm179r', 'facture', [[70,45,210,26]],
 {leg:'s\'il pleut il rentre chez lui',titre:'Envoyer un corbeau (tarif 2027)',l:[['corbeau vert','1,67'],['corbeau qui arrive','6,47'],['le même sans la lettre mangée','nous consulter']],tot:['HAUSSE','+ 10 %'],bas:'Pareil qu\'avant mais plus cher.'},
 {leg:'if it rains he goes home',titre:'Send a raven (new prices)',l:[['green raven','1.67'],['raven that arrives','6.47'],['same, letter not eaten','ask us']],tot:['INCREASE','+ 10%'],bas:'Same raven. More money.'});

J('jacques-bond', '2027-12-31', 'm166v', 'film', [[50,46,112,60],[50,18,300,56],[50,46,135,62]],
 {leg:'au secret du roi. tout le village est au courant',titre:'le nouvel espion du roi d\'Angleterre : Robertus de Patinsonne',t:['bond. jacques bond.','avant il faisait vampire','et chauve-souris. le mec dort jamais'],com:[['le_tavernier','hydromel. au shaker. pas à la cuillère']]},
 {leg:'top secret. the whole village knows',titre:'England\'s new royal spy: Robertus of Pattinstone',t:['bond. jacob bond.','he used to be a vampire','then a bat. the man does not sleep'],com:[['innkeeper','mead. shaken. he made a mess']]});

J('menestrelle', '2027-06-30', 'm209r', 'film', [[50,50,125,50],[72,68,230,50,0,1,'c_scharpfenberg'],[50,50,112,62,0,1,'m71r']],
 {leg:'si ça finit mal on a 14 chansons',titre:'la ménestrelle Tayloria a épousé son chevalier dans une ARÈNE',t:['la mariée','le marié (il joue à la balle)','marié par le BOUFFON DU ROI'],com:[['son_ex','je suis dans quel couplet']]},
 {leg:'if it ends badly we get 14 songs',titre:'Tayloria the minstrel married her knight in an ARENA',t:['the bride','the groom (ball games)','the guy who married them: a JESTER'],com:[['her_ex','which verse am i']]});

J('salle-de-bal', '2027-03-31', 'm122v', 'film', [[50,50,112,60],[30,62,230,58],[50,50,112,60]],
 {leg:'les toilettes sont après la caisse',titre:'le roi Donaldus se fait une salle de bal. avec une BOUTIQUE dedans',t:['','la sortie passe par la boutique','l\'entrée aussi'],com:[['un_invité','j\'ai acheté une casquette pour aller faire pipi']]},
 {leg:'the toilets are after the till',titre:'King Donaldus is building a ballroom. with a GIFT SHOP in it',t:['','exit through the gift shop','the entrance too'],com:[['a_guest','had to buy a hat to use the loo']]});
})(window.FOF.TTM_MEMES);
