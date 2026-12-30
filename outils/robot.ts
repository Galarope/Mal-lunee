// Un joueur automatique : il regarde le monde et déplace la Lune, comme une main sur la souris.
// Sert à vérifier que chaque nuit est faisable, et avec quelle marge.
import { Monde } from '../src/monde/monde';

export interface Ordre { x: number; y: number; face: boolean }

let remplir = false;
/** Alterne marée basse et marée haute sur la plage, sans noyer personne. */
function maree(m: Monde): boolean {
  const dehors = m.personnes.some(p => p.metier === 'cueilleur' && p.etat !== 'attend');
  if (remplir) { if (m.coques.every(c => c.pret)) remplir = false; }
  else if (!dehors && m.coques.filter(c => c.pret && c.x > 995).length === 0) remplir = true;
  return remplir;
}

export function jouer(m: Monde): Ordre {
  const o: Ordre = { x: 640, y: 130, face: true };
  const veut = (id: string) => m.veut(id);
  const cloche = m.cloche;
  if (cloche && !cloche.sauvee) return { x: Math.max(300, (cloche.portee ? cloche.x - 22 : 440)), y: 316, face: false };
  if (m.options.noce) {
    if (veut('benediction')) return { x: 690, y: 190, face: true };
    const p = m.personnes.filter(q => q.etat !== 'ilot');
    if (p.length) { const x = Math.min(...p.map(q => q.x)); return { x: Math.max(850, Math.min(1010, x - 40)), y: 285, face: false }; }
    return { x: 420, y: 200, face: true };
  }
  if (m.options.tempete) {
    const b = m.barques.filter(q => q.etat !== 'sauve');
    const c = b.sort((a, d) => Math.abs(a.x - a.port) - Math.abs(d.x - d.port))[0];
    if (!c) return o;
    const pres = Math.abs(c.x - c.port) < 120;
    return { x: c.x + (c.village ? 25 : -25), y: pres ? 235 : 175, face: true };
  }
  if (m.baleine && m.baleine.etat !== 'partie') {
    const b = m.baleine;
    return b.etat === 'echouee' ? { x: Math.min(1020, b.x + 10), y: 225, face: true } : { x: b.x - 75, y: 235, face: true };
  }
  const contre = m.barques.filter(b => b.genre === 'contrebande');
  if (veut('chocolat')) {
    if (contre.some(b => b.etat === 'cache')) return { x: 480, y: 262, face: false };
    const x = Math.max(...contre.filter(b => b.etat === 'traverse').map(b => b.x));
    return x > 900 ? { x: 560, y: 180, face: false } : { x: Math.max(820, Math.min(1100, x + 190)), y: 225, face: false };
  }
  if (m.leon) {
    if (veut('amoureux')) return { x: 670, y: 165, face: true };
    return maree(m) ? { x: 640, y: 215, face: false } : { x: 1000, y: 225, face: false };
  }
  // Pêche et cueillette ensemble.
  const peche = veut('poissons');
  const cueille = veut('coques');
  const p = m.barques.filter(b => b.genre === 'peche');
  if (peche) {
    if (p.some(b => b.etat === 'rentre' && b.x < 430) || p.some(b => b.etat === 'decharge') || p.every(b => b.etat === 'quai')) return { x: 335, y: 225, face: true };
    const s = p.filter(b => b.etat === 'sort' && b.banc >= 0);
    if (s.length) return { x: m.bancs[s[0].banc].x - 10, y: 200, face: true };
    return { x: 335, y: 225, face: true };
  }
  if (cueille) {
    return maree(m) ? { x: 1000, y: 200, face: true } : { x: 440, y: 295, face: true };
  }
  if (veut('amoureux')) return { x: 670, y: 165, face: true };
  return o;
}
