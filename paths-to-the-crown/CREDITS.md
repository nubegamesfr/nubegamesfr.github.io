# Crédits - Paths to the Crown (version web)

## Illustrations des cartes, des dirigeants et icônes de bâtiments

**Toutes les illustrations des cartes d'unités, les portraits de dirigeants et les six icônes de
bâtiments appartiennent à Nube Games.** Elles ont été produites pour le jeu, nous en détenons tous
les droits d'usage, et **personne n'est à créditer**.

**Illustrations provisoires (v1.9.21).** Les illustrations générées par IA sont des images de
remplacement le temps de la beta. Elles ne seront pas reprises dans la version finale, qui aura ses
propres illustrations d'artistes. Mention affichée sur l'accueil du jeu et dans `notes.html`.

Cela vaut pour les 40 illustrations d'unités (`assets/units/`, dont la Garde varègue, v1.9.17, le Chroniqueur, v1.9.20, et le Cartographe, v1.9.24), les 10 portraits de dirigeants (dont Yusuf le Marchand, v1.9.19, et Zaynab la Vagabonde, v1.9.24)
(`assets/heroes/`), les icônes de bâtiments `bld-*`, les quatre icônes de terrain `biome-*`,
l'icône de diplomatie `dip` et l'icône de territoires `terr` (`assets/icons/`), chacune dans ses
deux teintes quand elle apparaît sur fond clair et sur fond sombre.

L'illustration de la garnison (`assets/images/garnison.jpg`, v1.9.15) appartient aussi à Nube Games.

La carte historique « Mer de la Manche » (`assets/cartes/manche-*.png`, `js/cartes.js`, v1.9.17) est
tirée des plans dessinés par Nube Games : découpage, noms et terrains sont les leurs.

La texture de planches de bois du fond (`assets/images/table-bois.jpg`, v1.9.13) a été générée
par calcul pour le jeu : aucune photo ni image extérieure n'a servi à la produire.

Les cartes Corbeau messager, Écumeurs et Boutefeu (v1.9.33) sont mises en scène en 3D puis repeintes par Nube Games.
La torche du Boutefeu part du modèle « Torch » de DJMaesen (CC BY 4.0), mis en scène, éclairé et entièrement repeint :
https://sketchfab.com/3d-models/torch-238cd6056e2940debb4f67fc24c6df35

Les illustrations du domaine public utilisées jusqu'à la version 1.9.8 (peintures et enluminures
reprises sur Wikimedia Commons) ont toutes été remplacées et ne sont plus présentes dans le jeu.

## Points encore à documenter

La couronne (`crown.png`) et le logo Nube Games (`favicon-32`, `favicon.svg`,
`apple-touch-icon`) n'ont pas de source documentée. À confirmer par le créateur avant toute
diffusion commerciale. Toutes les autres images du jeu sont désormais couvertes.

## Formats

| Dossier | Format attendu | Ratio |
|---|---|---|
| `assets/units/<clé>.jpg` | 800 × 488 | 400:244 |
| `assets/heroes/<clé>.jpg` | 576 × 612 | 96:102 |
| `assets/icons/bld-<clé>.png` | hauteur 160, fond transparent | libre |

Les clés sont déclarées dans `js/cards.js` (`HAS_ART`, `HERO_ART`). Déposer un fichier au même nom
suffit, rien d'autre à modifier.

Les icônes de bâtiments existent en deux teintes : `bld-<clé>.png` en encre sombre (#1E1810) pour
les fonds clairs des cartes, `bld-<clé>-or.png` en or (#806934) pour les panneaux sombres et la
carte. Le trait est détouré sur fond transparent.

## Polices

Alegreya Sans (Juan Pablo del Peral), Cinzel (Natanael Gama), Grenze (Omnibus-Type) et
IBM Plex Mono (IBM, Bold Monday), toutes sous licence SIL Open Font License 1.1, hébergées
sur notre propre serveur.

## Musique

Toutes les pistes sont en CC0 (domaine public) et chargées depuis OpenGameArt.
Le crédit n'est pas exigé par cette licence ; il est donné ici par courtoisie.
Voir `js/music.js` pour les adresses exactes.

### Ambiance

- *A Legend Will Rise* - CodeManu
- *Treasure Hunter* - TAD
- *Minstrel Dance* - RandomMind
- *King's Feast* - RandomMind
- *The Bard's Tale* - RandomMind
- *Harvest Season* - RandomMind
- *Exploration* - RandomMind
- *Market Day* - RandomMind
- *Rejoicing* - RandomMind
- *Victory Theme* - RandomMind
- *Lament for a Warrior's Soul* - RandomMind
- *The Ancient Legend* - vitalezzz
- *Adventurer's Path* - vitalezzz
- *Journey With No Name* - iamoneabe

### Combat

- *Battle Theme A* - cynicmusic
- *Battle* - Wolfgang_
- *Medieval Battle* - RandomMind
- *War Theme* - Spring Spring
- *Orcs Victorious* - bobjt
- *Hope* - MintoDog
- *Prepare Your Swords* - bojidar-bg (v1.9.19)


## Sons de victoire (v1.9.25)

Choisis par le créateur le 24/10/2026 sur Pixabay, sous la **licence de contenu Pixabay**
(https://pixabay.com/service/license-summary/) : usage gratuit, y compris commercial, sans attribution
obligatoire ; il est interdit de les revendre ou redistribuer seuls. Fichiers raccourcis d'un fondu final
et ramenés à environ -16 LUFS.

| Fichier | Source |
|---|---|
| `assets/sons/victoire-militaire.mp3` | « Royal marines drums » (freesound_community), https://pixabay.com/sound-effects/musical-royal-marines-drums-37061/ |
| `assets/sons/victoire-religieuse.mp3` | « Single Church Bell » (Universfield), https://pixabay.com/sound-effects/musical-single-church-bell-156463/ |
| `assets/sons/victoire-diplomatique.mp3` | « Ancient Lyre Sound - Short Arpeggio » (Lesiakower), https://pixabay.com/sound-effects/musical-ancient-lyre-sound-short-arpeggio-sound-effect-430628/ |

Les sons de la v1.9.24 (enregistrements CC0 de Freesound) ne sont plus utilisés.

## Plateau en 3D

| Fichier | Source |
|---|---|
| `assets/batiments/fort.bin` (porte et tourelle) | « Medieval Fortress Kit », Aya Rady, CC BY 4.0, simplifié et repeint, https://sketchfab.com/3d-models/medieval-fortress-kit-f246ce47e15f407b8399c1b270d782bd |
| `assets/animaux/renard.bin` | « Fox », modèle de PixelMannen (CC0), squelette et animation de tomkranis (CC BY 4.0), conversion glTF par AsoboStudio et scurest (CC BY 4.0), repeint, https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox |
| `assets/animaux/vache.bin` | « Cow », Quaternius, CC0, allégé et repeint, poses ajoutées, https://poly.pizza/m/26zM1outCr |
| `assets/batiments/campement.bin` (grande tente et charrette) | « Medieval Tent », rakutin, CC BY 4.0, simplifié et repeint (Sketchfab) |
| `assets/sons/chantier-*.mp3`, `arrivee.mp3` | Montage d'enregistrements CC0 : « 100 CC0 metal and wood SFX » (rubberduck, OpenGameArt) et Freesound n° 812116, 841053, 733143, 658043, 394222, 516610, 675071, 480675, 325268, 429402, 701647, 640542 |

## Bruitages, salon et fond d'ambiance (v1.9.32)

Montages faits pour le jeu, choisis à l'écoute par le créateur. Aucun fichier d'origine n'est distribué, seulement nos montages.
Deux sortes de sources :

- **Sonniss, GDC Game Audio Bundle** (https://sonniss.com/gdc-bundle-license/) : usage commercial permis, crédit non exigé,
  interdit de revendre les sons tels quels. Effectsworks (pièces), Ivo Vicic (cloche, feu), Epic Stock Media (bouton, toile,
  pions en bois), Double Trouble Audio, Cinematic Sound Design, InMotionAudio (clé d'instrument, carton, panier, tissu), Just Sound Effects (vagues, campagne), David Dumais
  (combat) et d'autres bibliothèques du même lot.
- **CC0** : Kenney (kenney.nl), « Casino Audio » (carte posée), archives USC (tonneau, bois traîné) et Freesound n° 640542 (mer), 759918 (vent), 394222 (cordages).

| Fichiers | Moment |
|---|---|
| `assets/sons/piece-*`, `pieces-2`, `payer-1`, `tour-cloche`, `clic-*`, `carte-*`, `des-*`, `deplacement-*`, `gagne-*`, `perdu-*` | pendant la partie |
| `assets/sons/lobby/*` | arrivée en bateau et salon |
| `assets/sons/ambiance-*` | fond permanent de la carte |
