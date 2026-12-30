// Joue chaque nuit sans affichage, avec le robot (réflexes lents et main imprécise).
import { Monde } from '../src/monde/monde';
import { NUITS, NUIT_BLANCHE } from '../src/monde/nuits';
import { jouer } from './robot';

const lent = process.argv.includes('lent'); // joueur distrait : une décision toutes les 1,5 s, 35 unités d'erreur
const choix = ['passif', 'lent'].includes(process.argv[2]) ? undefined : process.argv[2];
const passif = process.argv.includes('passif');
for (const n of [...NUITS, NUIT_BLANCHE]) {
  if (choix && !n.titre.includes(choix)) continue;
  const res: string[] = [];
  for (let g = 1; g <= 4; g++) {
    const m = new Monde(n.options, g * 77);
    let ordre = { x: m.lune.x, y: m.lune.y, face: true };
    let i = 0;
    const evts: Record<string, number> = {};
    while (!m.fini && i < 60 * 900) {
      if (!passif && i % (lent ? 90 : 24) === 0) { ordre = jouer(m); if (lent) { ordre.x += Math.sin(i * 7.3 + g) * 35; ordre.y += Math.cos(i * 3.1 + g) * 28; } }
      m.lune.cx = ordre.x + Math.sin(i * 0.013 * g) * 6; m.lune.cy = ordre.y + Math.cos(i * 0.017 * g) * 5;
      if (ordre.face !== m.lune.face) m.retourner();
      m.pas(1 / 60); i++;
      if (process.argv.includes('trace') && g === 1) for (const e of m.evenements) if (e.type !== 'coeur') console.log(m.temps.toFixed(1), e.type, e.x.toFixed(0), e.v ?? '');
      for (const e of m.evenements) evts[e.type] = (evts[e.type] ?? 0) + 1;
      m.evenements.length = 0;
      if (process.argv.includes('etat') && g === 2 && i % 300 === 0) console.log(m.temps.toFixed(0), JSON.stringify(ordre), m.personnes.map(p => p.etat + '@' + p.x.toFixed(0) + '/' + p.t.toFixed(1)).join(' '), m.coques.map(c => (c.pret ? 1 : 0) + ':' + m.mer.profondeur(c.x).toFixed(0)).join(' '), m.cloche ? 'cloche ' + m.cloche.x.toFixed(0) + ' prof ' + m.mer.profondeur(m.cloche.x).toFixed(0) : '');
    }
    res.push(`${m.fini}@${m.temps.toFixed(0)}/${m.duree.toFixed(0)} rev${m.reverberes} [${m.voeux.map(v => v.id + ':' + v.fait.toFixed(0) + '/' + v.besoin)}] ${n.options.libre ? 'voeux=' + m.exauces : ''} plouf${evts.plouf ?? 0}`);
  }
  console.log('# ' + n.titre + '\n  ' + res.join('\n  '));
}
