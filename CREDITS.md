# Crédits de « Mal lunée »

Le jeu a aussi son écran « Crédits », accessible depuis le menu.

## Trouvé sur itch.io

Ces packs sont gratuits et étiquetés sans IA générative. Leurs licences ont été lues sur leurs pages avant usage.

| Ressource | Créateur | Page | Licence | Usage dans le jeu |
|---|---|---|---|---|
| 8 Free Paper Textures (6K): Washi, Kraft & Black | BLOOMING UTOPIA | https://bloomingutopia.itch.io/8-free-paper-textures-6k-washi-kraft-black | Conditions de l'auteur : projets personnels et commerciaux, pas de revente ni de redistribution des fichiers tels quels | Grain des papiers. Trois textures sur huit, recadrées, réduites et passées en gris (`src/assets/*.jpg`) |
| Sea Waves Ambience | BROOT | https://brooto.itch.io/gentle-sea-waves | CC0 1.0 | Bruit de la mer (`src/assets/vagues.mp3`, extrait converti en MP3) |
| mp3ONE puppet show | 劉 恵 (Megumi Ryu), YUKARINOTI | https://megumi-ryu.itch.io/mp3onepuppet-show | Conditions de la compositrice : usage gratuit, même commercial, avec mention ; pas de redistribution du morceau seul, pas d'entraînement d'IA | Musique du menu et des entractes (`src/assets/puppet-show.mp3`, fichier non modifié) |

Mention demandée : **Music: YUKARINOTI**. Ce morceau est enregistré dans le Content ID de YouTube : une vidéo du jeu peut recevoir une réclamation.

Deux de ces licences interdisent de redistribuer les fichiers seuls : ne republiez pas `src/assets/` à part du jeu.

## Écritures

Je n'ai pas trouvé, parmi les polices gratuites sans IA d'itch.io que j'ai parcourues, une police d'allure 1900 annonçant les accents français. Celles-ci viennent de Fontsource (https://fontsource.org).

| Police | Auteur | Page | Licence |
|---|---|---|---|
| Elsie Swash Caps | Alejandro Inler | https://fontsource.org/fonts/elsie-swash-caps | SIL Open Font License 1.1 |
| Federo | Olexa Volochay (Cyreal) | https://fontsource.org/fonts/federo | SIL Open Font License 1.1 |

## Air traditionnel

« Au clair de la lune », domaine public. Arrangement pour boîte à musique écrit pour ce jeu et joué en direct par le programme.

## Créé pour le projet

Par Claude (Anthropic), en code, sans image ni son produit par un générateur :

- tous les dessins : villages, îlot, habitants, barques, bêtes, Lune (recto et verso), nuages, rideau, icônes ;
- la simulation de la mer et le comportement des habitants ;
- tous les bruitages sauf la mer, synthétisés pendant la partie ;
- les textes.

## Outils

| Outil | Licence | Rôle |
|---|---|---|
| esbuild | MIT | assemblage en un seul fichier |
| TypeScript | Apache 2.0 | vérification du code |
| Playwright (playwright-core) | Apache 2.0 | essais automatiques |
