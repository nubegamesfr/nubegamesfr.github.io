# Crédits - Paths to the Crown (version web)

## Illustrations des cartes, des dirigeants et icônes de bâtiments

Cartes : scènes 3D réalisées dans Blender, direction artistique ABES Media.

Modèles d'autres auteurs utilisés pour les cartes : voir `credits.html` (Torch, Camel, Human Base Meshes, ICT-FaceKit).
Les icônes sont faites pour le jeu.

Les portraits des dirigeants (`assets/heroes/`) et les icônes (`assets/icons/`) appartiennent à Nube Games.

L'illustration de la garnison (`assets/images/garnison.jpg`, v1.9.15) appartient aussi à Nube Games.

La carte historique « Mer de la Manche » (`assets/cartes/manche-*.png`, `js/cartes.js`, v1.9.17) est
tirée des plans dessinés par Nube Games : découpage, noms et terrains sont les leurs.

La texture de planches de bois du fond (`assets/images/table-bois.jpg`, v1.9.13) a été générée
par calcul pour le jeu : aucune photo ni image extérieure n'a servi à la produire.

Les cartes Corbeau messager, Écumeurs et Boutefeu (v1.9.33) sont mises en scène en 3D puis repeintes par Nube Games.
La torche du Boutefeu part du modèle « Torch » de DJMaesen (CC BY 4.0), mis en scène, éclairé et entièrement repeint :
https://sketchfab.com/3d-models/torch-238cd6056e2940debb4f67fc24c6df35

La carte Caravanier (v1.9.36) est mise en scène en 3D puis repeinte par Nube Games.
Le dromadaire part du modèle « Camel » de E.A. Cornell (eb78) (CC BY 4.0), modifié, mis en scène et repeint :
https://sketchfab.com/3d-models/99af7daa5baf450ea7b809937937e6d5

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

## Musique (v1.9.34)

Treize morceaux choisis par le créateur, servis par notre site (`music/`). Modifications : volume baissé pour les égaliser,
silences raccourcis au début et à la fin. Les morceaux gardent la licence de leur auteur ; les deux Recercadas modifiées
restent donc sous CC BY-SA 4.0. Licences : https://creativecommons.org/licenses/by/4.0/ et https://creativecommons.org/licenses/by-sa/4.0/

- `music/the-great-sea.mp3` : 'The Great Sea' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/the-great-sea/
- `music/path-through-the-mountains.mp3` : 'Path Through The Mountains' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/path-through-the-mountains/
- `music/memories-of-stone.mp3` : 'Memories Of Stone' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/memories-of-stone/
- `music/village-ambiance.mp3` : Village Ambiance by Alexander Nakarada (CreatorChords), https://creatorchords.com, Royalty Free Music by https://www.free-stock-music.com, Creative Commons / Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/. https://www.free-stock-music.com/alexander-nakarada-village-ambiance.html
- `music/recercada-primera.mp3` : Recercada primera sobre tenores italianos (Diego Ortiz, 1553), interprétée par Phillip W. Serna, Wikimedia Commons, CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/. https://commons.wikimedia.org/wiki/File:Diego_Ortiz_(1510-1570)_-_Recercada_primera_sobre_tenores_italianos_from_Trattado_de_Glosas,_Libro_Secundo_(1553).ogg
- `music/song-of-the-forge.mp3` : 'Song Of The Forge' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/song-of-the-forge/
- `music/legionnaire-2022.mp3` : 'Legionnaire (2022 Remaster)' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/legionnaire-2022/
- `music/into-the-wilds.mp3` : 'Into The Wilds' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/into-the-wilds/
- `music/eidolon.mp3` : 'Eidolon' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/eidolon/
- `music/last-and-first-light.mp3` : 'Last And First Light' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/last-and-first-light/
- `music/recercada-segunda.mp3` : Recercada segunda sobre tenores italianos (Diego Ortiz, 1553), interprétée par Phillip W. Serna, Wikimedia Commons, CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/. https://commons.wikimedia.org/wiki/File:Diego_Ortiz_(1510-1570)_-_Recercada_segunda_sobre_tenores_italianos_from_Trattado_de_Glosas_(1553).ogg
- `music/passage-of-time.mp3` : 'Passage Of Time' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/passage-of-time/
- `music/jade.mp3` : 'Jade' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au. https://www.scottbuckley.com.au/library/jade/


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

## Portrait d'Odon

- « Knight with spear and shield », mykola, CC BY 4.0, modifié, https://sketchfab.com/3d-models/knight-with-spear-and-shield-f38944bdd22b45b5aad63ea553b2d8f2
- ICT-FaceKit, USC Institute for Creative Technologies, licence MIT, modifié, https://github.com/ICT-VGL/ICT-FaceKit (texte : `LICENCE-ICT-FaceKit.txt`)
- Human Base Meshes, Blender Studio, CC0, modifié

Licence CC BY 4.0 : https://creativecommons.org/licenses/by/4.0/

## Animaux de la carte 3D (v1.9.34)

Modèles repris, retaillés, repeints et réanimés pour le jeu. Chacun vient de https://poly.pizza/m/ suivi de son code.

| Animal | Modèle d'origine | Auteur | Licence |
|---|---|---|---|
| Canards et canetons | Mallard duck, frSLi6b6Vid | Poly by Google | CC BY 3.0 |
| Bouquetins | Goat, d7dImmjtF8E | Poly by Google | CC BY 3.0 |
| Héron | Heron, 74guNhJR5Ij | Poly by Google | CC BY 3.0 |
| Mouettes | Flying seagull, 6Tpj_vcWP3f | Poly by Google | CC BY 3.0 |
| Corbeaux | Flying Raven, p4puYPVor6 | Google Data Arts Team | CC BY 3.0 |
| Aigle | Flying Eagle, Ug45M2A4Vv | Google Data Arts Team | CC BY 3.0 |
| Chevaux, cerf et biches, moutons, grenouilles, dauphins | qvTrSG9pZF, T6Cs7tmMHJ, C39AUXUUes, 9Z2V8fpazF, 3LzFgI3GLO | Quaternius | CC0 1.0 |
| Cerf (Ultra) | Old Deer Male, https://opengameart.org/content/old-deer-male | Čestmír Dammer (CDmir) | CC0 |
| Biches (Ultra) | Deer Female, https://opengameart.org/content/deer-female | Čestmír Dammer (CDmir) | CC0 |
| Mouvements du cerf, de la mouette et du corbeau (Ultra) | Mesh2Motion, https://github.com/Mesh2Motion/mesh2motion-app | Scott Petrovic | CC0 |
| Mouvements du mouton et du bouquetin (Ultra) | Cow (26zM1outCr) et Deer (T6Cs7tmMHJ), poly.pizza | Quaternius | CC0 1.0 |

CC BY 3.0 : https://creativecommons.org/licenses/by/3.0/ . Usage commercial permis, auteur à citer.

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

## Bruitages de la partie, liste complète (v1.9.34)

Chaque nom couvre aussi ses variantes -2 et -3. Nos montages seulement, aucun fichier d’origine.

### CC0 (domaine public)

| Sons du jeu | Source |
|---|---|
| de-bois-1 à 8, de-de-1 à 3 (dés) | Joseph SARDIN, https://bigsoundbank.com (sons 0581 et 0582), et Wuzzy, https://opengameart.org |
| canards-a-net, canards-b-net | Archives USC (Sunset Editorial, Red et Gold Library), mises en ligne sur archive.org, https://archive.org/details/Red_Library_Animals_Birds |
| deplacement-c | Archives USC (Sunset Editorial, Red et Gold Library), mises en ligne sur archive.org, https://archive.org/details/Red_Library_Foley_Props_3 |
| camp-c, fort-a | Archives USC (Sunset Editorial, Red et Gold Library), mises en ligne sur archive.org, https://archive.org/details/Red_Library_Tools |
| chevaux-a | Archives USC (Sunset Editorial, Red et Gold Library), mises en ligne sur archive.org, https://archive.org/details/SSE_Library_ANIMALS |
| cite-a | Archives USC (Sunset Editorial, Red et Gold Library), mises en ligne sur archive.org, https://archive.org/details/SSE_Library_METAL |
| renard-a | felix.blume, https://freesound.org/s/832436/ |
| renard-c | gadzooks, https://freesound.org/s/397655/ |
| vache-n | JarredGibb, https://freesound.org/s/233134/ |
| corbeau-b | Joseph SARDIN, https://bigsoundbank.com/crows-s0754.html |
| carte-b | Kenney, https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips |
| renard-b | Setzilla, https://freesound.org/s/173208/ |

### Sonniss, GDC Game Audio Bundle

| Sons du jeu | Source |
|---|---|
| effet-e | 344 Audio - Antique Books, Sonniss GDC 2026 |
| ambassade-a | 344 Audio - Antique Luggage, Sonniss GDC 2026 |
| ambassade-b, effet-e | 344 Audio - Christmas Vol. 1, Sonniss GDC 2026 |
| foret-a | 344 Audio - East Coast America Vol. 1, Sonniss GDC 2026 |
| montagne-a | 344 Audio - Extreme Winds Vol. 1, Sonniss GDC 2026 |
| effet-d | 344 Audio - Historical Weapons Vol. 2, Sonniss GDC 2026 |
| montagne-b | Alexander Kopeikin - 100 kHz Designed Ice, Sonniss GDC 2026 |
| conquete-a | Cinematic Sound Design - Cartoon Bloopers, Sonniss GDC 2026 |
| pacte-a | Cinematic Sound Design - Paper Foley, Sonniss GDC 2026 |
| carte-b | Cinematic Sound Design - Ultra Transitions & Impacts, Sonniss GDC 2026 |
| conquete-b, effet-d, effet-f, gagne-a, perdu-c | David Dumais Audio - Melee Weapons Sound Effects Pack 2, Sonniss GDC 2026 |
| deplacement-b, recrue-a | Double Trouble Audio - Medieval Armor and Impacts, GDC 2017 partie 3 |
| refus-a | Double Trouble Audio - Tools and Wood, GDC 2017 partie 3 |
| ambassade-c, cite-c, payer-1, piece-1, piece-3, pieces-2 | Effectsworks - COINAGE, GDC 2018 partie 3 |
| port-c | Effectsworks – CREAKS, SQUEAKS & SQUEALS, GDC 2018 partie 3 |
| temple-c | Eiravaein Sound - Meridian, GDC 2017 partie 3 |
| clic-a, des-b | Epic Stock Media - Board Game - Sound Set Kit for Tabletop and Digital Games, Sonniss GDC 2026 |
| carte-a | Epic Stock Media - Fantasy Game 2 - Sound Kit for Enchanted Realms, Sonniss GDC 2026 |
| effet-e, refus-c | Epic Stock Media - HD Lock And Mechanism Sound Design Kit, Sonniss GDC 2026 |
| port-b | Epic Stock Media - Public Spaces - Storms Lakes Parks and Rural Nature Exteriors, Sonniss GDC 2026 |
| fort-c | FLYSOUND – Ice Fury, GDC 2018 partie 3 |
| vaches-a-net, vaches-b-net | Fox Audio Post-Production - Countryside – Nature & Field, GDC 2018 partie 3 |
| malheur-f | InMotionAudio - Chimney Wind, Sonniss GDC 2026 |
| carte-c | InMotionAudio - Christmas Cracker, Sonniss GDC 2026 |
| effet-f, recrue-b, refus-b | InMotionAudio - Foley T-Shirt, Sonniss GDC 2026 |
| reserve-a | InMotionAudio - Instrument Case, Sonniss GDC 2026 |
| clic-c | InMotionAudio - Saxophone, Sonniss GDC 2026 |
| camp-a | Ivo Vicic - Campfire - Bonfire FX, Sonniss GDC 2026 |
| temple-a, tour-cloche | Ivo Vicic - Church Bells, Sonniss GDC 2026 |
| marais-a | Just Sound Effects - Highlands of Norway, Sonniss GDC 2026 |
| cote-a, cote-b, port-a | Just Sound Effects - Rocky Coast of Norway, Sonniss GDC 2026 |
| etape-d | Sonic Bat - Music Boxes, Sonniss GDC 2026 |
| malheur-d, tyran-a | The Noisery - Moaning Metal, Sonniss GDC 2026 |

Licence Sonniss : https://sonniss.com/gdc-bundle-license/ . Usage commercial permis, sans crédit. Interdit de revendre les sons tels quels ; les autres conditions sont sur cette page.

Bruitages de TicTocum : archives de la USC School of Cinematic Arts, CC0 1.0, via archive.org. Liste par son dans `tictocum/SOURCES-SONS.md`.

## Sons des mini-jeux

142 fichiers, 38 enregistrements d'origine, découpés et réglés en niveau et en hauteur. Dossier `assets/sons/minijeux/`. Chaque nom couvre ses variantes.

### CC0 (domaine public)

| Sons du jeu | Source |
|---|---|
| bouffon-foin, bouffon-sol | Archives USC (Sunset Editorial, Red et Gold Library), mises en ligne sur archive.org, https://archive.org/details/GOLD_TAPE_38_Horses |
| macon-palier, macon-parfait, macon-pose | Archives USC (Sunset Editorial, Red et Gold Library), mises en ligne sur archive.org, https://archive.org/details/Red_Library_Tools |
| bouffon-tonneau | Archives USC (Sunset Editorial, Red et Gold Library), mises en ligne sur archive.org, https://archive.org/details/SSE_Library_WOOD |
| bouffon-vache | JarredGibb, https://freesound.org/s/233134/ |
| bouffon-corbeaux | Joseph SARDIN, https://bigsoundbank.com/crows-s0754.html |
| fin-gagne, moulin-choisir, moulin-poser, moulin-prendre | Joseph SARDIN, https://bigsoundbank.com/two-dice-on-wooden-table-s0581.html |
| tour-carte, tour-serie | Kenney, https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips |

### Sonniss, GDC Game Audio Bundle

| Sons du jeu | Source |
|---|---|
| tresor-bloque | 344 Audio - Antique Luggage, Sonniss GDC 2026 |
| chausse-piege, tresor-couronne | 344 Audio - Antique Small Metals, Sonniss GDC 2026 |
| tour-pioche | 344 Audio - Casino Cards Vol. 1, Sonniss GDC 2026 |
| bouffon-cochon, bouffon-vent, chausse-faucher | 344 Audio - Cinema Experience Vol. 1, Sonniss GDC 2026 |
| arc-cible | Cinematic Sound Design - Cartoon Bloopers, Sonniss GDC 2026 |
| arc-coeur | Cinematic Sound Design - Hybrid Game & UI Elements, Sonniss GDC 2026 |
| arc-tir, bouffon-lance | David Dumais Audio - Melee Weapons Sound Effects Pack 2, Sonniss GDC 2026 |
| tour-reserve | Double Trouble Audio - Medieval Armor and Impacts, GDC 2017 partie 3 |
| bouffon-lance | Double Trouble Audio - Wood Impacts and Debris, GDC 2017 partie 3 |
| bouffon-fin, fin-gagne, tresor-couronne, tresor-fondre, tresor-glisser, tresor-gros | Effectsworks - COINAGE, GDC 2018 partie 3 |
| arc-bander, bouffon-force, macon-lacher | Effectsworks – CREAKS, SQUEAKS & SQUEALS, GDC 2018 partie 3 |
| fin-perdu, moulin-prendre | Epic Stock Media - Board Game - Sound Set Kit for Tabletop and Digital Games, Sonniss GDC 2026 |
| bouffon-tente, chausse-oter | Epic Stock Media - Fantasy Game 2 - Sound Kit for Enchanted Realms, Sonniss GDC 2026 |
| chausse-piege | Epic Stock Media - HD Lock And Mechanism Sound Design Kit, Sonniss GDC 2026 |
| bouffon-boue | Epic Stock Media - Tower Defense Game, Sonniss GDC 2026 |
| macon-casse, macon-parfait, macon-pose, macon-rate | FLYSOUND – Ice Fury, GDC 2018 partie 3 |
| arc-cible, chausse-banniere | Gibson and Ansell - Got Wood, GDC 2018 partie 3 |
| arc-tir, bouffon-fin, bouffon-sol | InMotionAudio - Foley T-Shirt, Sonniss GDC 2026 |
| macon-lacher | InMotionAudio - Instrument Case, Sonniss GDC 2026 |
| fin-neutre | InMotionAudio - Saxophone, Sonniss GDC 2026 |
| tour-carte, tour-choisir, tour-reserve, tour-serie, tresor-annuler | InMotionAudio - Scratch Card, Sonniss GDC 2026 |
| bouffon-tente | InMotionAudio - Washing Basket Foley, Sonniss GDC 2026 |

Licence Sonniss : https://sonniss.com/gdc-bundle-license/ . Usage commercial permis, sans crédit. Interdit de revendre les sons tels quels.
