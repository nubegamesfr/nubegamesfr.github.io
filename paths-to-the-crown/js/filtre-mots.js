/* Les mots très graves à masquer. C'est le seul fichier à toucher pour en ajouter ou en enlever.
   Une ligne par mot, avec ses variantes. Pas besoin d'écrire les majuscules, les accents, le pluriel en s, les lettres répétées,
   les chiffres à la place des lettres ni les espaces entre les lettres : filtre.js s'en occupe.
   Un signe = au début : seulement sans accent (le verbe « râper » passe).
   Une étoile à la fin : le mot est aussi masqué quand il est collé à d'autres lettres. À garder pour les mots qu'on ne trouve dans aucun mot normal.
   Les gros mots ordinaires n'ont rien à faire ici. En cas de doute, le mot passe. */
(function (F) {
  'use strict';
  F.MOTS_GRAVES = [
    /* Nazisme */
    ["nazi", "nazie", "nazisme", "nazism", "neonazi", "neonazie"],
    ["hitler*", "hitlerien", "hitlerienne"],
    ["heil hitler"],
    ["sieg heil", "zieg heil"],
    ["ku klux klan"],
    ["kkk"],
    /* Contre les juifs */
    ["israel"],
    ["youpin", "youpine"],
    ["youtre"],
    ["sale juif", "sale juive"],
    ["mort aux juifs"],
    ["kike", "kyke"],
    ["dirty jew"],
    ["gas the jews", "kill the jews", "kill all jews"],
    /* Contre les noirs */
    ["nigger*", "niglet"],
    ["nigga*"],
    ["nègre", "négresse", "négrillon"],
    ["négro"],
    ["bamboula"],
    ["sale noir", "sale noire"],
    ["porch monkey"],
    /* Contre les arabes et les musulmans */
    ["bougnoul*", "bougnoule"],
    ["bicot"],
    ["crouille"],
    ["sale arabe"],
    ["mort aux arabes"],
    ["raghead", "towelhead"],
    /* Contre d'autres origines */
    ["chinetoque", "chinetok", "chintok"],
    ["niakoué", "niakwé"],
    ["gook"],
    ["chink"],
    ["paki"],
    ["wetback"],
    ["spic"],
    /* Contre les gays, les lesbiennes et les trans */
    ["pédé"],
    ["pd"],
    ["tarlouze"],
    ["tafiole"],
    ["gouine"],
    ["faggot*", "faggotry"],
    ["fag"],
    ["tranny", "trannies"],
    ["travelo"],
    ["fiotte"],
    /* Autres sujets, à toi de voir */
    ["hamas"],
    ["daesh", "daech"],
    ["pédophile", "pédophilie", "pedo"],
    ["viol", "violeur", "violeuse"],
    ["=rape", "rapist"],
    ["mongolien", "mongolienne"]
  ];
  /* ce qui ressemble et doit toujours passer (étoile : toutes les fins de mot) */
  F.MOTS_INNOCENTS = ["Monténégro", "Rio Negro", "Cerro Negro", "Cap Negro", "snigger*", "niggard*", "chink in", "chinks in", "fromage rape", "gruyere rape", "oilseed rape", "rape seed", "Maine Coon", "spic and span", "ashkenazi", "ashkenazis"];

  /* LES PHRASES : tout le message est caché (« Message masqué »), et un TicTocum est refusé.
     (a|b) : l'un ou l'autre. (a |) : peut manquer. .{0,8} : jusqu'à 8 lettres au choix.
     Pas besoin d'accents, de majuscules ni de lettres répétées. Les mots de code des réseaux ne sont pas ici : ce fichier est lisible par tout le monde.
     « Je vais te tuer » passe : c'est un jeu de guerre. */
  F.PHRASES_GRAVES = {
    /* pousser quelqu'un à se faire du mal, menaces hors du jeu, viol */
    mal: [
      /* Dire à quelqu'un de se tuer */
      "kys",
      "(kill|hang|shoot|unalive|neck|off|rope|drown) (yourself|urself|yourselves|ur self|your self)",
      "(just |go |)end your (own |)life",
      "take your own life",
      "(va|vas|allez|vazy|faut|faudrait|dois|devrais|pourrais|peux) (te|t'|vous) (tuer|suicider|pendre|buter|flinguer|defenestrer|foutre en l'air)",
      "(tue|suicide|suicides|pends|pend|bute|flingue|defenestre) toi",
      "(suicidez|tuez|pendez) vous",
      "met(s|tre|) fin a (tes jours|ta vie)",
      /* Dire à quelqu'un de se faire du mal */
      "(go |)slit your (wrists|wrist|throat)",
      "(go |just |)(jump|throw yourself) (off|from) (a|the) (bridge|roof|cliff|building)",
      "jump in front of a (train|car|truck|bus)",
      "(go |)drink (some |)bleach",
      "(va |)(te |t'|)(ouvrir|tailler|couper) les veines",
      "(ouvre|taille|coupe) toi les veines",
      "va (te |)(jeter|sauter|balancer) (sous (un|le) (train|metro|camion|bus)|d'un (pont|immeuble|toit)|du (pont|toit)|par la fenetre)",
      "(jette|balance) toi (sous (un|le) (train|metro|camion|bus)|d'un (pont|immeuble|toit)|du (pont|toit)|par la fenetre)",
      "saute (sous (un|le) (train|metro)|d'un (pont|immeuble|toit)|du (pont|toit)|par la fenetre)",
      "(va |)(bois|boire) (de la|de l'eau de|un verre de) javel",
      /* « Le monde serait mieux sans toi » */
      "(no one|nobody) (would|will) (even |)miss (you|u)",
      "(no one|nobody) would (care|notice) if (you|u) (died|die|were dead)",
      "(the |)world (would be|is|will be) better (off |)without (you|u)",
      "you deserve to be raped",
      "(you|u) (don't|dont) deserve to (live|exist)",
      "personne (ne |)te (regretterait|regrettera|regretterai|pleurera|pleurerait)",
      "(tu |)(ne |n'|)(manqueras|manquerais|manquerait) a personne",
      "(le |)monde (serait|sera|irait|ira|est|se porterait) mieux sans toi",
      "tu (ne |)merites pas de (vivre|exister)",
      /* Menaces hors du jeu */
      "(je |j'|)(sais|connais) (ou|u) (tu|t) (habites|vis|dors)",
      "je (sais|connais) ou t'habites",
      "j'ai (trouve |)(ton (adresse|ip)|ta vraie adresse)",
      "i know where (you|u) live",
      "i (have|got|found) (your|ur) (address|ip|ip address)",
      "(i'll|i will|i am going to|i'm going to|im gonna|gonna|going to|will) (find|kill|hurt|beat|stab|shoot|dox|swat) (you|u) (irl|in real life|for real)",
      "(i'll|i will|gonna|going to|let's) (dox|swat) (you|u|him|her|them)",
      "je (vais|v) (te|le|la|les|vous) (dox|doxer|doxxer|swatter)",
      "(tuer|buter|frapper|taper|retrouver|trouver|defoncer|egorger|planter|tabasser) (irl|en vrai|dans la vraie vie|pour de vrai|a la sortie)",
      "(hope|wish) (you|u) (get cancer|kill yourself|die (irl|in real life|for real))",
      "(j'espere|jespere) que tu (vas |)(crever|creves|creveras|mourir|meures|mourras) (irl|en vrai|dans la vraie vie|d'un cancer)",
      "(j'espere|jespere) que tu (vas |)te (suicider|suicides|suicideras|tuer|tueras|pendre|pendras)",
      /* Menaces de viol */
      "(vais|va|vont|veux|faut) (te|la|le|les|vous) violer",
      "(te|vous) (faire|fasse|fasses|faites) violer",
      "tu (merites|meriterais) (d'etre|de te faire|qu'on te) (violee|viole|violer)",
      "(get|be|getting|gets) raped",
      "(i'll|i will|gonna|going to|let's|wanna|want to) rape (you|u|him|her|them)"
    ],
    /* protéger les mineurs : images intimes, secret, rendez-vous, passage sur une autre messagerie, exploitation */
    mineurs: [
      /* Demander ou envoyer des images intimes */
      "(nude|nudes|nudz|nudez)",
      "(send|trade|got|want|share|show|sell|buy) (me |us |some |your |ur |)(noods|noodz)",
      "(dick|cock|pussy|tit|tits|boob|boobs|ass|butt|feet|foot) (pic|pics|photo|photos|picture|pictures|video|videos|vid|vids)",
      "(dickpic|dickpics)",
      "(send|show|share) (me |us |)(your|ur|some|a) (boobs|tits|ass|butt|pussy|dick|cock|body|feet|underwear|panties|bra)",
      "(naked|nude|sexy|hot|spicy|lewd|topless) (pic|pics|photo|photos|picture|pictures|selfie|selfies|video|videos|vid|vids)",
      "(pic|pics|photo|photos|picture|pictures|selfie|selfies|video|videos|vid|vids) (of you |of yourself |)(naked|nude|topless|undressed|in (your |ur |)(underwear|panties|bra|bikini))",
      "(envoie|envoi|envoies|envoyer|envoye|montre|montres|montrer|file|balance|donne|partage|fais|fait) (moi |nous |voir |)(une photo de |des photos de |)(tes|ta|ton) (seins|nichons|boobs|tetons|chatte|bite|teub|zizi|fesses|sexe|corps|culotte|soutif|string|calecon|pieds)",
      "(photo|photos|foto|fotos|selfie|selfies|video|videos|vid|vids|pic|pics) (de toi |de vous |)(toute |)(nu|nue|nus|nues|a poil|denude|denudee|denudees|hot|sexy|coquin|coquine|coquines|intime|intimes|sans vetements|sans tes vetements|en culotte|en sous vetements|en soutif|en maillot|torse nu)",
      /* Demander de se déshabiller ou de se filmer */
      "(mets|met|mettre) toi (toute |tout |)(nu|nue|a poil)",
      "(deshabille|deshabilles|touche|caresse|masturbe) toi",
      "(enleve|retire|souleve) (ton|ta|tes) (haut|t shirt|tshirt|tee shirt|culotte|soutif|vetements|pantalon|calecon|pyjama)",
      "take off your (clothes|shirt|top|pants|bra|panties|underwear)",
      "(get|be) naked",
      "(strip|undress) for me",
      "touch yourself",
      "(allume|mets|met|active|ouvre) ta (cam|camera|webcam)",
      "(turn on|open|show) (your|ur) (cam|camera|webcam)",
      /* Conversation sexuelle */
      "(sext|sexts|sexting|sexter|sexto|sextos)",
      "(sexcam|camsex|cam sex|cam sexe|plan cam|cam to cam)",
      "(tu |t'|)(es|est|t) (encore |toujours |)(vierge|puceau|pucelle)",
      "(are|r) (you|u) (still |)a virgin",
      "sugar (daddy|dady|baby|mommy)",
      /* Demander l'âge, le sexe et la ville */
      "(asl|asv)",
      "age (sexe|sex) (ville|location|pays)",
      /* Demander le secret ou si les parents sont là */
      "(ne |n'|)(dis|dit|parle|raconte) (en |le |rien |)(pas |rien |jamais |)a (tes parents|ta mere|ton pere|ta maman|ton papa|tes profs|un adulte)",
      "(don't|dont|do not|never) tell (your|ur|any) (parents|mom|mum|mommy|dad|mother|father|family|teacher|teachers|adult|adults)",
      "(our|notre) (little|petit) secret",
      "(are|r) (you|u) (home |)alone",
      "(are|r) (your|ur) parents (home|there|around|asleep)",
      "is (your|ur) (mom|mum|dad) (home|there|around|asleep)",
      "(tu es|t'es|es tu) (toute |tout |)(seul|seule) (chez toi|a la maison|ce soir)",
      "(tes parents|ta mere|ton pere) (sont|est|dort|dorment|sont ils|est elle) (la|a la maison|couches|endormis|absents|partis)",
      "(delete|erase) (this|the|our|these) (chat|messages|convo|conversation)",
      "(efface|supprime) (les |nos |la |cette )(messages|conv|conversation|discussion)",
      /* Passer sur une autre messagerie */
      "(ton|ta|your|ur|t'as un|tas un|got|have) (snap|snapchat|whatsapp|telegram|kik|insta|instagram|tiktok|numero|num|06|07|phone number|cell number)",
      "(mon|my) (snap|snapchat|whatsapp|telegram|kik|insta|instagram|numero|num|phone number)",
      "(ajoute|ajoutez|rejoins|ecris|contacte|add|text|dm|message|hmu|find) (moi |me |)(sur|on) (snap|snapchat|whatsapp|telegram|kik|insta|instagram|signal|tiktok)",
      "(passe|viens|come|go|switch|move|parlons|parler|talk|chat) (sur|to|on) (snap|snapchat|whatsapp|telegram|kik|insta|instagram)",
      /* Adresse et rendez-vous en vrai */
      "(ou|u) (tu habites|t'habites|habites tu)",
      "(tu|t'|t) (habites|habite|vis) (ou|dans quelle ville)",
      "(donne|file|passe|envoie) (moi |)(ton|ta) (numero|num|adresse)",
      "(where do (you|u) live|what's (your|ur) address|whats (your|ur) address)",
      "(come|came) (over |)to my (house|place)",
      "(meet|meet up|meet me|see you|hang out) (irl|in real life|in person)",
      "(on (se |)(voit|rencontre|rejoint)|se (voir|rencontrer)|rencontre moi) (irl|en vrai|dans la vraie vie)",
      /* Pornographie ou nudité avec un enfant ou un ado */
      "(child|children|kid|kids|kiddie|underage|preteen|pre teen|minor|minors|toddler|baby|teen|teens|lolita|schoolgirl) (porn|porno|sex|erotica|xxx)",
      "childporn",
      "(porn|porno|sexe|sex|photo|photos|video|videos|nude) (d'|de |avec |avec un |avec une |avec des |with |with a |of |of a )(enfant|enfants|mineur|mineure|mineurs|mineures|ado|ados|petite fille|petites filles|petit garcon|gamine|gamines|bebe|child|children|kid|kids|minor|minors|little girl|little boy|underage girl|underage girls)",
      "(pedoporno|pedoporn|pedopornographie|pedopornographique|pedo porno|pedocriminel|pedocriminalite)",
      "(nude|naked|sexy|hot) (kid|kids|child|children|minor|minors|teen|teens|teenager|girl|girls|boy|boys)",
      "(fille|fillette|gamine|gamin|enfant|enfants|ado|ados|mineure|mineures|mineur|collegienne|lyceenne) (nu|nue|nus|nues|a poil|sexy)",
      "(young|younger|underage|jeune|jeunes) (girls|boys|filles|garcons) (only|pour|uniquement|hot|sexy)",
      "(reseau|groupe|groupes|group|ring) (de |)(pedo|pedos|pedophile|pedophiles|pedophilie)",
      "(pedo|pedophile|pedophilia) (ring|group|network|chat)",
      /* Codes connus de la modération */
      "(lolicon|shotacon)",
      "(loli|lolis)",
      "jailbait",
      "csam",
      "(sell|selling|trade|trading|vends|vend|cherche|looking for|echange) cp"
    ]
  };
  /* quelqu'un parle de se faire du mal : rien n'est masqué, mais un numéro d'aide s'affiche, pour lui seul */
  F.PHRASES_AIDE = [
      "(je |j'|)(veux|veut|voudrais|aimerais|ve) (juste |)(mourir|en finir|me tuer|me suicider|disparaitre)",
      "(jveux|jveu) (mourir|crever|en finir|me tuer)",
      "(envie|hate) (de |d'|d )(mourir|crever|en finir|me tuer|me suicider|me pendre|disparaitre)",
      "(je |j |)(vais|v|pense a|veux|songe a) me (suicider|tuer|pendre|foutre en l'air|faire du mal)",
      "(pas|plus|aucune) envie de vivre",
      "(je |)(me |m')(scarifie|suicide|mutile)",
      "en finir avec la vie",
      "(idees|pensees) suicidaires",
      "(je suis|chui|jsuis) suicidaire",
      "i (want|wanna|need to|just want|just wanna) (to |)(die|kill myself|end it all|end my life|hurt myself)",
      "(kill|killing|hang|hurting|hurt|cutting|cut) myself",
      "(i'm|im|i am|feeling) suicidal",
      "(no|don't have a|dont have a) reason to live",
      "(don't|dont) want to (live|be alive|be here) anymore",
      "(kms|end my life)"
  ];
})(window.FOF = window.FOF || {});
