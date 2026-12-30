import { Monde, FLUX, REFLUX, TOUS, X_ILOT, type OptionsNuit } from './monde';

export interface Conseil { texte: string; x?: number; y?: number; dos?: boolean }
export interface Nuit {
  titre: string;
  /** Carton lu avant la nuit, une phrase par ligne. */
  recit: string[];
  /** Consigne écrite au bas du carton. */
  consigne: string;
  options: OptionsNuit;
  guide: (m: Monde) => Conseil | null;
  /** Mot de la fin, sur le carton de réussite. */
  apres: string;
  /** Part éclairée de la Lune, de 0 à 1. */
  phase: number;
}

const barque = (m: Monde, etat: string) => m.barques.some(b => b.etat === etat);

export const NUITS: Nuit[] = [
  {
    titre: 'Premier croissant', phase: 0.2,
    recit: [
      'Deux villages se regardent par-dessus le même bras de mer : Flux et Reflux.',
      'Ils ne se parlent plus depuis cent ans.',
      'Ils ne lèvent plus les yeux non plus. Et vous, la Lune, ça vous vexe.',
    ],
    consigne: 'À Flux, les barques dorment sur le sable. Attirez-leur la mer.',
    options: { duree: 120, dos: false, barques: 2, dormeurs: false, voeux: [['poissons', FLUX, 'Des poissons pour Flux', 'poissons', 9]] },
    guide: m => {
      if (m.lune.course < 90) return { texte: 'Attrapez la Lune et faites-la glisser : la mer la suit.', x: 420, y: 210 };
      if (barque(m, 'quai') && !m.voeux[0].fait) return { texte: 'Amenez-la vers le port de Flux, et plus bas : plus elle est basse, plus elle tire.', x: 330, y: 240 };
      if (barque(m, 'rentre') || barque(m, 'decharge')) return { texte: 'Cale pleine ! Ramenez la mer au port pour qu’ils accostent.', x: 330, y: 240 };
      if (barque(m, 'sort')) { const k = m.bancs.reduce((a, b) => (b.n > 0 && Math.abs(b.x - 520) < Math.abs(a.x - 520) ? b : a)); return { texte: 'Les poissons montent vers votre lumière. Éclairez un banc près des barques.', x: k.x, y: 200 }; }
      return null;
    },
    apres: 'Quelqu’un, à Flux, a levé les yeux. Une seconde. C’est un début.',
  },
  {
    titre: 'À pied sec', phase: 0.35,
    recit: [
      'À Reflux, on ne pêche pas : on ramasse.',
      'Les coques sortent quand la mer s’en va. Elles reviennent quand la mer revient.',
      'Les cueilleurs, eux, n’ont pas de branchies.',
    ],
    consigne: 'Une seule mer pour deux rives. Si elle monte ici, elle descend là-bas.',
    options: { duree: 175, dos: false, cueilleurs: 3, voeux: [['coques', REFLUX, 'Des coques pour Reflux', 'coques', 12]] },
    guide: m => {
      const v = m.voeux[0];
      if (!v.fait && !m.personnes.some(p => p.etat !== 'attend') && m.temps < 40) return { texte: 'Tirez la mer vers Flux : la plage de Reflux se découvrira.', x: 380, y: 220 };
      if (m.coques.filter(c => c.pret).length <= 2) return { texte: 'Le sable est vide. Recouvrez-le quelques secondes, puis repartez. Gare aux cueilleurs !', x: 860, y: 200 };
      if (m.personnes.some(p => p.etat === 'creuse' || p.etat === 'va') && v.fait < 6) return { texte: 'Ils ramassent. Ne ramenez pas la mer sur eux.' };
      return null;
    },
    apres: 'Reflux a mangé des coques. Flux a senti l’odeur. Personne n’a rien dit, mais fort.',
  },
  {
    titre: 'Deux rives, un seul drap', phase: 0.5,
    recit: [
      'Chacun tire la mer à soi. Vous connaissez ces couples-là.',
      'Monsieur Filament, électricien ambulant, a posé sa valise entre les deux.',
      'Chaque fois que vous fâchez un village, il y allume un réverbère.',
    ],
    consigne: 'Quatre réverbères dans un village, et l’on n’y regardera plus jamais le ciel.',
    options: { duree: 175, dos: false, barques: 2, cueilleurs: 3, voeux: [['poissons', FLUX, 'Des poissons pour Flux', 'poissons', 9], ['coques', REFLUX, 'Des coques pour Reflux', 'coques', 10]] },
    guide: m => {
      if (m.temps < 9) return { texte: 'Trop basse au-dessus des toits, vous réveillez les dormeurs. Trop basse au-dessus d’un port, vous l’inondez.' };
      if (m.temps < 24) return { texte: 'Quand Flux a de l’eau, Reflux a du sable. Servez les deux d’un même geste.', x: 350, y: 215 };
      return null;
    },
    apres: 'Égalité. Les deux villages se plaignent exactement autant l’un que l’autre.',
  },
  {
    titre: 'La visiteuse', phase: 0.62,
    recit: [
      'Une baleine s’est endormie sur la plage de Reflux.',
      'Elle pèse trente tonnes et elle a confiance en vous.',
      'Quand elle flotte, elle suit votre lumière. Pas trop vite : elle est rêveuse.',
    ],
    consigne: 'Portez la mer jusqu’à elle, puis menez-la à la fosse, devant Flux.',
    options: { duree: 125, dos: false, barques: 2, baleine: true, depart: [800, 130], voeux: [['baleine', TOUS, 'Rendre la baleine au large', 'baleine', 1], ['poissons', FLUX, 'Des poissons pour Flux', 'poissons', 6]] },
    guide: m => {
      const b = m.baleine!;
      if (b.etat === 'partie') return null;
      if (b.etat === 'echouee' && b.x > 990) return { texte: 'Amenez l’eau sous la baleine. Juste assez : le quai de Reflux est bas.', x: 1010, y: 235 };
      if (b.etat === 'echouee') return { texte: 'Elle touche le fond. Revenez au-dessus d’elle.', x: b.x, y: 260 };
      return { texte: 'Elle flotte ! Emmenez-la doucement vers la gauche, sans la distancer.', x: Math.max(440, b.x - 90), y: 250 };
    },
    apres: 'Les deux villages l’ont applaudie. En même temps. Ils ont été très gênés.',
  },
  {
    titre: 'Dos tourné', phase: 0.75,
    recit: [
      'Flux raffole du chocolat. Reflux en a. La douane, sur l’îlot, s’y oppose.',
      'On vous demande d’être ailleurs. Ou, mieux : de regarder ailleurs.',
      'Une Lune qui tourne le dos n’éclaire plus. Et la mer, froissée, s’écarte d’elle.',
    ],
    consigne: 'ESPACE ou clic droit : tourner le dos. Votre dos repousse la mer.',
    options: { duree: 140, dos: true, barques: 2, contrebande: 3, voeux: [['chocolat', REFLUX, 'Passer le chocolat, dans le noir', 'livraisons', 3], ['poissons', FLUX, 'Des poissons pour Flux', 'poissons', 6]] },
    guide: m => {
      if (!m.lune.retournements) return { texte: 'Tournez le dos : ESPACE ou clic droit.', dos: true };
      if (m.lune.face && barque(m, 'traverse')) return { texte: 'Ils sont en mer ! Tournez le dos, ou tenez-vous loin d’eux.', dos: true };
      if (barque(m, 'cache') && !m.lune.face) return { texte: 'De dos, poussez la mer vers Reflux pour faire flotter leurs barques.', x: 460, y: 235 };
      if (barque(m, 'traverse') && m.temps < 70) return { texte: 'Passez derrière eux : vous les poussez, et Flux se remplit.', x: 960, y: 215 };
      return null;
    },
    apres: 'Le douanier a noté dans son carnet : « Nuit noire. Odeur de cacao. »',
  },
  {
    titre: 'Léon', phase: 0.86,
    recit: [
      'Léon, boulanger à Reflux, est somnambule. Ce n’est pas le plus gênant.',
      'Sous la pleine lumière, Léon devient poilu et très joueur.',
      'Sur l’îlot, Margot de Flux et Colin de Reflux se voient en cachette. Eux, ils veulent de la lumière.',
    ],
    consigne: 'Éclairez les amoureux, pas le boulanger.',
    options: { duree: 140, dos: true, depart: [960, 112], cueilleurs: 3, leon: true, amoureux: true, voeux: [['amoureux', TOUS, 'Un clair de lune pour deux', 'secondes', 16], ['coques', REFLUX, 'Des coques pour Reflux', 'coques', 10]] },
    guide: m => {
      if (m.temps < 10) return { texte: 'Restez haute au-dessus de l’îlot : la lumière sans la vague.', x: X_ILOT, y: 165 };
      if (m.leon!.loup > 0) return { texte: 'Léon est sorti de ses gonds. Un bain le calmerait.' };
      if (m.temps < 32) return { texte: 'De dos au-dessus de la plage, vous l’asséchez sans éclairer Léon.', x: 1000, y: 230, dos: m.lune.face };
      return null;
    },
    apres: 'Margot et Colin ont parlé de vous toute la nuit. Enfin, presque toute.',
  },
  {
    titre: 'Ce qui dort au fond', phase: 0.93,
    recit: [
      'Voici donc la brouille : une cloche, pour l’îlot, que chacun voulait de son côté.',
      'Ils ont tiré. La corde a cédé. Elle est là, dans la fosse, depuis cent ans.',
      'Margot et Colin ont réuni quatre volontaires. Deux de chaque rive.',
    ],
    consigne: 'Ouvrez la mer au-dessus de la cloche, et tenez-la ouverte jusqu’au port de Flux.',
    options: { duree: 130, dos: true, cloche: true, depart: [430, 104], voeux: [['cloche', TOUS, 'Remonter la cloche', 'cloche', 1]] },
    guide: m => {
      const c = m.cloche!;
      if (c.sauvee) return null;
      if (c.portee) return { texte: 'Ils la portent ! Reculez avec eux, vers le port, sans les noyer.', x: Math.max(300, c.x - 24), y: 300 };
      if (m.lune.face) return { texte: 'De dos, tout en bas, vous ouvrez la mer.', dos: true, x: 430, y: 310 };
      return { texte: 'Ouvrez-leur le chemin, du port jusqu’à la fosse.', x: 450, y: 315 };
    },
    apres: 'Elle a sonné toute seule en touchant le quai. Personne n’a tiré la corde.',
  },
  {
    titre: 'Gros temps', phase: 0.97,
    recit: [
      'Tempête. Cinq embarcations n’ont pas retrouvé leur port.',
      'Dans la cinquième, une caisse à vrai dire, rame Monsieur Filament.',
      'Ses réverbères ont sauté. Tous. Il ne reste que vous.',
    ],
    consigne: 'Ils n’avancent que s’ils vous voient. Chacun rentre chez soi, sur sa rive.',
    options: { duree: 125, dos: true, tempete: true, nuages: 2, clocheAuClocher: true, dormeurs: false, voeux: [['sauvetage', TOUS, 'Ramener tout le monde', 'rescapés', 5]] },
    guide: m => {
      if (m.temps < 9) return { texte: 'Éclairez une embarcation : elle rame vers son port. Suivez-la, puis montez l’eau au port.' };
      if (m.temps < 24) return { texte: 'Les fanions disent la rive : bleu pour Flux, rouge pour Reflux. Les nuages vous cachent.' };
      return null;
    },
    apres: 'Monsieur Filament a dormi à l’auberge. Il a demandé une chambre avec vue sur vous.',
  },
  {
    titre: 'Pleine Lune', phase: 1,
    recit: [
      'Margot embarque à Flux, avec les siens. Il lui faut la mer.',
      'Colin vient de Reflux, à pied, avec les siens. Il lui faut le sable.',
      'L’îlot est au milieu. La cloche est à sa place. Tout le monde vous regarde.',
    ],
    consigne: 'De l’eau d’un côté, du sable de l’autre. Puis votre plus belle lumière, sans vague.',
    options: { duree: 150, dos: true, noce: true, clocheAuClocher: true, dormeurs: false, voeux: [['mariee', FLUX, 'Margot, par la mer', 'barque', 1], ['invites', REFLUX, 'Colin et les siens, par le sable', 'arrivés', 6], ['benediction', TOUS, 'Bénir la noce', 'secondes', 10]] },
    guide: m => {
      const v = m.voeux[2];
      if (v.actif) return m.lune.face ? { texte: 'Tout le monde est là. Éclairez l’îlot, sans l’inonder.', x: X_ILOT, y: 185 } : { texte: 'Montrez-leur votre visage.', dos: true, x: X_ILOT, y: 185 };
      if (m.temps < 12) return { texte: 'De dos, à droite : le sable se découvre devant Colin et la mer porte Margot.', x: 950, y: 270, dos: m.lune.face };
      const p = m.personnes.filter(q => q.etat !== 'ilot');
      if (p.length && m.temps < 60) return { texte: 'Marchez devant eux et ouvrez la mer.', x: Math.max(800, Math.min(...p.map(q => q.x)) - 70), y: 290 };
      return null;
    },
    apres: '',
  },
];

export const NUIT_BLANCHE: Nuit = {
  titre: 'Nuit blanche', phase: 1,
  recit: ['Une nuit qui ne finit pas, tant qu’on a besoin de vous.', 'Chaque vœu exaucé repousse l’aube, et éteint un réverbère.'],
  consigne: 'Tenez le plus longtemps possible.',
  options: { duree: 75, dos: true, barques: 2, cueilleurs: 3, libre: true, clocheAuClocher: true, voeux: [] },
  guide: () => null,
  apres: '',
};
