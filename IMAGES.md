# Images du jeu

Toutes les images du jeu sont dans `assets/images/jeu/`. Pour en changer une, déposez la nouvelle **sous le même nom**, au format WebP. Rien d'autre à modifier.

| Fichier | Où on la voit | Taille conseillée |
|---|---|---|
| `bandeau-dirigeants.webp` | peinture derrière « Dix dirigeants » (accueil), et en tête des écrans Dirigeants et Avis sur téléphone | 1920 x 900, sujet au tiers gauche, bas sombre |
| `bandeau-regles.webp` | peinture en tête des règles et des pages légales | 1920 x 840, bas sombre |
| `ecumeurs.webp` | peinture du drakkar, derrière « Jouer ensemble » (accueil), en tête de l'écran Jouer sur téléphone, et dans les règles | 1920 x 1171 |
| `partie.webp`, `partie-en.webp` | partie en cours, règles | 1600 x 950 |
| `marche.webp`, `marche-en.webp` | les cartes du marché, règles | 1600 x 560 |
| `dirigeants/<nom>.webp` | les dix portraits, accueil (sur téléphone, recadrés en carré) | 480 x 510, visage au centre |
| `essai/<unité>.webp` | cartes du tour à essayer et de la carte des terrains | 264 x 161 |

Trois images ne se remplacent pas seules : `terrains.webp`, `essai/ile.webp` et `essai/bld-*.webp`. Les zones à toucher sont calées dessus (fichiers `js/essai-fr.js` et `js/essai-en.js`).

Les versions `-en` servent la page anglaise. La peinture d'accueil, le corbeau et le ruban vont ensemble : ils sont dans `assets/images/site/` et ne se remplacent pas un par un.
