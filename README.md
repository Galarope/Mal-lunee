# Mal lunée

**Vous êtes la Lune. En bas, deux villages fâchés se partagent une seule mer, et c'est vous qui la tirez.**

Un petit théâtre de papier où tout bouge tout seul : l'eau, les barques, les poissons, les gens. Vous ne commandez personne. Vous glissez la Lune dans le ciel, la mer la suit, et chacun se débrouille avec ce que vous lui donnez ou lui retirez.

Neuf nuits, une histoire qui a une fin, puis une « Nuit blanche » sans fin. Comptez environ un quart d'heure pour l'histoire (estimation), davantage si vous visez tous les croissants.

## Jouer

Double-cliquez sur **`Jouer.cmd`**. Le jeu s'ouvre dans votre navigateur. Il n'y a rien à installer et il marche sans Internet : tout tient dans `dist/index.html`.

| Action | Souris | Clavier |
|---|---|---|
| Déplacer la Lune | tenir le bouton gauche et glisser | ZQSD ou flèches |
| Tourner le dos (à partir de la cinquième nuit) | clic droit, ou le bouton rond en bas à droite | Espace |
| Pause | bouton en bas à gauche | Échap ou P |
| Couper le son | menu Réglages | M |

La progression est gardée par le navigateur. « Réglages » permet de l'effacer.

## Comment ça marche

- **Une seule mer.** L'eau ne se crée pas : si elle monte à gauche, elle descend à droite. C'est une vraie simulation : une Lune secouée fait des vagues, et l'eau met quelques secondes à arriver.
- **La hauteur compte.** Plus la Lune est basse, plus elle tire et plus elle éclaire. Haute, elle est douce.
- **La lumière compte.** Le faisceau à l'écran montre exactement ce qui est éclairé. Les poissons montent vers la lumière, les pêcheurs ne pêchent que s'ils y voient, les dormeurs voudraient dormir.
- **Flux pêche** : ses barques ont besoin d'eau au port, pour partir et pour rentrer.
- **Reflux ramasse** : ses cueilleurs ont besoin de sable sec, mais les coques ne reviennent que si la mer les recouvre un moment.
- **Le dos de la Lune** n'éclaire pas, et repousse la mer au lieu de l'attirer.
- **Les réverbères** sont vos vies. Un village inondé, réveillé ou trempé en allume. Au quatrième, il n'a plus besoin de vous.

Chaque nuit donne jusqu'à trois croissants : la finir, la finir sans réverbère, la finir bien avant l'aube.

## Ce qui a été essayé, et ce qui ne l'a pas été

Essayé, dans un Chrome invisible et muet :

- la partie entière, des neuf nuits jusqu'au retour au menu, jouée par un robot qui simule la souris et le clavier, sans erreur ;
- chaque nuit plusieurs fois, sans affichage, avec un robot adroit, un robot lent et maladroit, et un joueur qui ne fait rien (il ne gagne jamais) ;
- les menus au clavier, la pause, la défaite, la sauvegarde, la Nuit blanche ;
- plusieurs tailles de fenêtre, du téléphone couché à l'écran très large.

Pas essayé :

- **Personne n'y a encore joué.** La difficulté est réglée sur des robots, pas sur des joueurs.
- **Personne n'a écouté le son.** Le volume a été mesuré et rien ne sature, mais l'équilibre entre musique et bruitages reste à juger à l'oreille.
- L'écran tactile et les lecteurs d'écran.
- Firefox, Edge et Safari.
- `Jouer.cmd` n'a pas été lancé, pour ne rien ouvrir à l'écran. La page qu'il ouvre, elle, a été essayée.

À savoir : la deuxième nuit est celle où un joueur lent mettra le plus de temps. L'aube y vient tard, exprès.

## Recompiler

Il faut Node.js (version 20 ou plus récente).

```
npm install
npm run build
```

- `src/monde/` : la simulation, sans affichage. `mer.ts` (l'eau), `monde.ts` (les habitants et les règles), `nuits.ts` (les neuf nuits et leurs textes).
- `src/rendu/` : le dessin, en Canvas 2D.
- `src/son.ts` : la musique des nuits et les bruitages, synthétisés.
- `src/main.ts` : les menus, les commandes, la boucle de jeu.
- `outils/` : l'assemblage et les essais automatiques. `npm run equilibre` joue chaque nuit sans affichage ; `npm run essai` joue toute la partie dans un Chrome invisible.

