// Les figurines : habitants, barques, bêtes. Tout est taillé dans du papier de couleur.
import type { Barque, Personne } from '../monde/monde';
import { type Ctx, figurine, rond, rect, poser, polygone, LISERE } from './papier';
import { dessinerCloche } from './decor';

const PEAU = '#f0c6a0';
const TENUES = [
  ['#3f6ea5', '#f2ead8', '#2f4a74'], ['#5b8fa8', '#e2b23c', '#3a5a7c'],
  ['#c9553f', '#f7ecd6', '#7a3b46'], ['#d88a4a', '#a33d3a', '#6b4152'], ['#b7546c', '#f3dfae', '#61405e'],
];

export interface Pose { x: number; y: number; dir: number; pas: number; marche: boolean; genre: number; geste?: 'creuse' | 'bouee' | 'porte' | 'salut' | 'danse' | 'peur'; panier?: number; voile?: boolean; couronne?: boolean; tremp?: boolean; echelle?: number }

/** Un habitant, haut de 34 unités environ. */
export function habitant(ctx: Ctx, p: Pose) {
  const [haut, coiffe, bas] = TENUES[p.genre % TENUES.length];
  const femme = p.genre % 2 === 1 || !!p.voile;
  ctx.save(); ctx.translate(p.x, p.y); const e = p.echelle ?? 1; ctx.scale(p.dir < 0 ? -e : e, e);
  const b = p.marche ? Math.sin(p.pas) : 0;
  const saut = p.marche ? Math.abs(Math.cos(p.pas)) * 1.6 : 0;
  if (p.geste === 'bouee') {
    const f: [Path2D, string][] = [
      [rect(-5, -9, 10, 12, 3), haut], [rond(0, -14, 5.2), PEAU], [chapeau(femme, 0, -14), coiffe],
      [polygone([[4, -6], [12, -17], [14, -15], [7, -3]]), haut], [polygone([[-4, -6], [-12, -17], [-14, -15], [-7, -3]]), haut],
    ];
    figurine(ctx, f); ctx.lineWidth = 5; ctx.strokeStyle = LISERE; ctx.beginPath(); ctx.ellipse(0, 1, 11, 4.4, 0, 0, 7); ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = '#cf4b3c'; ctx.setLineDash([6, 6]); ctx.stroke(); ctx.restore(); return;
  }
  if (p.geste === 'creuse') { ctx.rotate(0.42 + Math.sin(p.pas * 9) * 0.09); }
  if (p.geste === 'danse') { ctx.rotate(Math.sin(p.pas) * 0.17); ctx.translate(0, -Math.abs(Math.sin(p.pas)) * 5); }
  ctx.translate(0, -saut);
  const jambe = (d: number) => polygone([[-2 + d * 0.4, -10], [2.4 + d * 0.4, -10], [2.8 + d * 4.6, 0], [-1.6 + d * 4.6, 0]]);
  const f: [Path2D, string][] = [];
  if (!femme) { f.push([jambe(b), bas], [jambe(-b), bas]); f.push([polygone([[-5, -23], [5, -23], [5.6, -9], [-5.6, -9]]), haut]); }
  else { f.push([jambe(b * 0.5), bas], [jambe(-b * 0.5), bas]); f.push([polygone([[-4, -23], [4, -23], [8.5, -5], [-8.5, -5]]), p.voile ? '#fbf6ea' : haut]); f.push([polygone([[-1, -20], [5, -20], [6, -7], [0, -7]]), p.voile ? '#efe6d2' : '#f4ecda']); }
  const bras = p.geste === 'porte' || p.geste === 'peur' || p.geste === 'danse' ? polygone([[-1, -22], [2, -22], [8, -33], [5, -34]]) : polygone([[-1, -21], [2, -21], [5 + b * 2.4, -11], [2 + b * 2.4, -10]]);
  f.push([rond(0.6, -27.5, 4.9), PEAU]);
  if (p.voile) { const v = new Path2D('M -4 -32 C 3 -36 6 -31 5 -28 L -2 -30 C -7 -22 -13 -12 -16 -3 C -10 -4 -8 -8 -6 -14 Z'); f.push([v, '#fffdf4']); }
  else f.push([chapeau(femme, 0.6, -27.5), p.couronne ? '#23263d' : coiffe]);
  f.push([bras, p.voile ? '#fbf6ea' : haut]);
  figurine(ctx, f);
  ctx.fillStyle = '#2a2740'; ctx.beginPath(); ctx.arc(3.2, -27.6, 0.85, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(214,92,74,.5)'; ctx.beginPath(); ctx.arc(2.6, -25.4, 1.3, 0, 7); ctx.fill();
  if (p.panier !== undefined) {
    figurine(ctx, [[polygone([[-13, -14], [-4, -14], [-5.4, -7], [-11.6, -7]]), '#a9773f']], 1.6);
    ctx.strokeStyle = '#a9773f'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(-8.5, -14, 4, Math.PI, 0); ctx.stroke();
    for (let i = 0; i < p.panier; i++) figurine(ctx, [[rond(-11 + i * 2.6, -15.4, 2, 1.7), '#f6dfb2']], 0.8, '#8a5b3c');
  }
  if (p.tremp) { ctx.fillStyle = '#bfe3ec'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-6 + i * 6, -4 - ((p.pas * 5 + i * 7) % 18), 1.2, 0, 7); ctx.fill(); } }
  ctx.restore();
}

function chapeau(femme: boolean, x: number, y: number): Path2D {
  // Coiffe à Flux et Reflux pour elles, béret ou suroît pour eux.
  return femme ? new Path2D(`M ${x - 5.4} ${y + 1} C ${x - 6} ${y - 6} ${x - 2} ${y - 9} ${x} ${y - 9} C ${x + 3} ${y - 9} ${x + 5} ${y - 6} ${x + 4.6} ${y - 2.6} L ${x - 1} ${y - 3} L ${x - 3} ${y + 2} Z`)
    : new Path2D(`M ${x - 7} ${y - 2} C ${x - 6} ${y - 8} ${x + 4} ${y - 8} ${x + 6.6} ${y - 2.4} C ${x + 2} ${y - 3.8} ${x - 3} ${y - 3.6} ${x - 7} ${y - 2} Z`);
}

export function barque(ctx: Ctx, b: Barque, t: number) {
  ctx.save(); ctx.translate(b.x, 720 - b.h); ctx.rotate(-b.angle); ctx.scale(b.dir < 0 ? -1 : 1, 1);
  const bercer = Math.sin(t * 2 + b.id * 1.7) * 0.03; ctx.rotate(bercer);
  if (b.genre === 'caisse') {
    figurine(ctx, [[rect(-7, -30, 14, 18, 3), '#2b2d47'], [rond(1, -33, 5.2), PEAU], [rect(-4.6, -48, 11, 11, 1), '#20223a'], [rect(-8, -39, 17, 2.6, 1), '#20223a'], [polygone([[2, -26], [15, -38], [17, -35], [5, -21]]), '#2b2d47']]);
    figurine(ctx, [[rond(18, -40, 4, 5), '#dff3ff']], 1.4); ctx.fillStyle = '#6b7390'; ctx.fillRect(16, -36, 4, 4);
    ctx.strokeStyle = '#2a2740'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(2, -30.4); ctx.quadraticCurveTo(4, -32.6, 6.6, -30.8); ctx.stroke(); ctx.fillStyle = '#2a2740'; ctx.beginPath(); ctx.arc(3.6, -34, 0.9, 0, 7); ctx.fill();
    poser(ctx, rect(-15, -15, 30, 22), '#b98a5e', { matiere: 'kraft', ombre: 3, epais: 1.4 });
    ctx.strokeStyle = 'rgba(80,50,30,.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-15, -4); ctx.lineTo(15, -4); ctx.moveTo(-5, -15); ctx.lineTo(-5, 7); ctx.moveTo(6, -15); ctx.lineTo(6, 7); ctx.stroke();
    ctx.restore(); return;
  }
  const noce = b.genre === 'noce', contre = b.genre === 'contrebande';
  const L = noce ? 40 : 27;
  const coque = new Path2D(`M ${-L} -9 L ${L + 5} -12 C ${L} 4 ${L - 7} 9 ${L - 11} 9 L ${-L + 8} 9 C ${-L + 3} 7 ${-L} 0 ${-L} -9 Z`);
  const couleur = contre ? '#4a4460' : noce ? '#f4ead2' : b.village ? '#c9553f' : '#3f6ea5';
  // Équipage, derrière le bordé.
  const tangage = Math.sin(t * 3 + b.id) * 0.6;
  if (noce) {
    habitant(ctx, { x: 13, y: -5 + tangage, dir: 1, pas: 0, marche: false, genre: 1, voile: true });
    habitant(ctx, { x: -6, y: -5 - tangage, dir: 1, pas: 0, marche: false, genre: 0, couronne: true });
    habitant(ctx, { x: -23, y: -5 + tangage, dir: 1, pas: 0, marche: false, genre: 1 });
  } else if (contre) {
    figurine(ctx, [[polygone([[-13, -9], [-11, -27], [-6, -33], [-1, -27], [1, -9]]), '#3a3654'], [rond(-4.6, -26, 3.4), PEAU]]);
    if (b.etat !== 'livre') for (let i = 0; i < 2; i++) figurine(ctx, [[rect(4 + i * 10, -19, 9, 13, 3), i ? '#7a4a34' : '#8b573c']], 1.6);
    const oeil = Math.sin(t * 1.3 + b.id) > 0.96 ? 0.2 : 0.9; ctx.fillStyle = '#23203a'; ctx.beginPath(); ctx.ellipse(-3, -26, 0.8, oeil, 0, 0, 7); ctx.fill();
  } else {
    // Mât, voile repliée et fanion de la rive.
    ctx.strokeStyle = LISERE; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(4, -8); ctx.lineTo(4, -46); ctx.stroke();
    ctx.strokeStyle = '#7b5a41'; ctx.lineWidth = 2.2; ctx.stroke();
    const v = Math.sin(t * 4 + b.id) * 2.4;
    figurine(ctx, [[polygone([[5, -47], [21, -43 + v], [5, -38]]), b.village ? '#d5503f' : '#4d86c4']], 1.8);
    habitant(ctx, { x: -11, y: -5 + tangage, dir: 1, pas: 0, marche: false, genre: b.village ? 2 + (b.id % 2) : b.id % 2 });
  }
  poser(ctx, coque, couleur, { ombre: 3, matiere: 'recycle', force: 0.8, epais: 1.8, lisere: LISERE });
  ctx.fillStyle = contre ? 'rgba(255,255,255,.12)' : noce ? '#d9738a' : 'rgba(255,246,225,.75)';
  if (noce) for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-L + 9 + i * 13, -6 - i * 0.4, 3.6, 0, Math.PI); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(-L + 1, -5); ctx.lineTo(L + 2, -8); ctx.lineTo(L + 1, -4.6); ctx.lineTo(-L + 2, -2); ctx.fill(); }
  if (b.genre === 'peche') for (let i = 0; i < b.cale; i++) poisson(ctx, 6 + i * 6, -13 - (i % 2) * 2, 0.62, -1.2, '#f0c869');
  ctx.restore();
}

export function poisson(ctx: Ctx, x: number, y: number, e: number, a: number, c: string, dir = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(dir * e, e);
  figurine(ctx, [[new Path2D('M -7 0 L -13 -5 L -12 0 L -13 5 Z'), c], [new Path2D('M -9 0 C -4 -7 5 -6 10 0 C 5 6 -4 7 -9 0 Z'), c]], 1.6);
  ctx.fillStyle = '#23203a'; ctx.beginPath(); ctx.arc(5.4, -1.2, 1, 0, 7); ctx.fill(); ctx.restore();
}

export function coque(ctx: Ctx, x: number, y: number, t: number) {
  ctx.save(); ctx.translate(x, y - 1); ctx.rotate(Math.sin(t * 2 + x) * 0.08);
  figurine(ctx, [[new Path2D('M 0 1 C -9 -1 -9 -10 0 -11 C 9 -10 9 -1 0 1 Z'), '#fbe3b4']], 1.8, '#a8674a');
  ctx.strokeStyle = 'rgba(170,96,66,.75)'; ctx.lineWidth = 1; for (const d of [-4, -1.4, 1.4, 4]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(d * 1.2, -9.4); ctx.stroke(); }
  ctx.restore();
}

export function baleine(ctx: Ctx, b: { x: number; h: number; angle: number; dir: number; etat: string }, t: number) {
  ctx.save(); ctx.translate(b.x, 720 - b.h - 2); ctx.rotate(-b.angle + Math.sin(t * 1.4) * 0.02); ctx.scale(b.dir < 0 ? -1 : 1, 1);
  const q = Math.sin(t * (b.etat === 'echouee' ? 0.8 : 2.4)) * (b.etat === 'echouee' ? 2 : 6);
  const queue = new Path2D(`M -44 2 C -58 0 -66 ${-8 + q} -72 ${-20 + q} C -80 ${-16 + q} -86 ${-22 + q} -90 ${-28 + q} C -80 ${-34 + q} -72 ${-30 + q} -69 ${-26 + q} C -66 ${-32 + q} -58 ${-38 + q} -50 ${-34 + q} C -52 ${-26 + q} -56 ${-20 + q} -62 ${-18 + q} C -58 -8 -50 -8 -40 -8 Z`);
  poser(ctx, queue, '#4f6f9c', { ombre: 5, matiere: 'recycle', lisere: LISERE, epais: 1.8 });
  const corps = new Path2D('M -52 0 C -44 -24 -14 -34 18 -31 C 46 -28 62 -12 62 4 C 62 20 44 27 14 27 C -18 27 -42 16 -52 0 Z');
  poser(ctx, corps, '#5d80b0', { ombre: 5, matiere: 'washi', lisere: LISERE, epais: 1.8 });
  const ventre = new Path2D('M 60 9 C 52 24 32 27 10 26 C -10 26 -26 22 -36 15 C -10 18 26 16 60 9 Z');
  poser(ctx, ventre, '#dfe4df', { matiere: 'washi', lisere: null });
  ctx.strokeStyle = 'rgba(90,110,150,.5)'; ctx.lineWidth = 1.2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 12, 18 - i * 0.6); ctx.lineTo(-10 + i * 11, 25 - i); ctx.stroke(); }
  ctx.save(); ctx.translate(2, 14); ctx.rotate(0.5 + q * 0.03); poser(ctx, new Path2D('M 0 0 C -4 12 -14 20 -24 20 C -22 10 -14 2 0 0 Z'), '#4f6f9c', { ombre: 3, lisere: LISERE, epais: 1.4 }); ctx.restore();
  ctx.strokeStyle = '#23203a'; ctx.lineWidth = 1.8; ctx.beginPath();
  if (b.etat === 'echouee') ctx.arc(40, -3, 4, 0.2, Math.PI - 0.2); else { ctx.arc(40, -2, 2.6, 0, 7); ctx.fillStyle = '#23203a'; ctx.fill(); }
  ctx.stroke(); ctx.beginPath(); ctx.moveTo(61, 6); ctx.quadraticCurveTo(48, 12, 34, 8); ctx.stroke();
  ctx.fillStyle = 'rgba(224,120,110,.45)'; ctx.beginPath(); ctx.arc(34, 5, 4, 0, 7); ctx.fill();
  ctx.restore();
}

export function leon(ctx: Ctx, l: { x: number; h: number; dir: number; loup: number; lumiere: number; froid: number; pas: number }, t: number) {
  const tremble = l.lumiere > 0.35 && l.loup <= 0 ? Math.sin(t * 40) * l.lumiere * 1.6 : l.froid > 0 ? Math.sin(t * 34) * 0.9 : 0;
  ctx.save(); ctx.translate(l.x + tremble, 720 - l.h); ctx.scale(l.dir < 0 ? -1 : 1, 1);
  if (l.loup > 0) {
    ctx.translate(0, -Math.abs(Math.sin(l.pas)) * 5);
    const g = '#6e5b63', s = Math.sin(l.pas) * 6;
    figurine(ctx, [
      [polygone([[-16, -14], [-30, -26], [-27, -15], [-15, -8]]), g],
      [polygone([[-14, -12], [-8, -12], [-10 - s, 0], [-14 - s, 0]]), g], [polygone([[9, -12], [14, -12], [16 + s, 0], [12 + s, 0]]), g],
      [new Path2D('M -18 -12 C -16 -26 8 -28 16 -22 C 20 -14 14 -8 2 -8 C -10 -8 -18 -8 -18 -12 Z'), '#efe9dc'],
      [new Path2D('M 10 -22 L 12 -36 L 17 -30 L 23 -35 L 25 -26 L 36 -20 L 34 -16 L 22 -14 C 16 -14 11 -16 10 -22 Z'), g],
      [new Path2D('M 10 -30 C 4 -36 0 -40 -8 -38 L 1 -32 L 11 -26 Z'), '#e9e2d2'],
    ]);
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(22, -25, 2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(27, -16.5); ctx.lineTo(29, -12.5); ctx.lineTo(31, -17); ctx.fill();
  } else {
    const b = Math.sin(l.pas) * 3;
    figurine(ctx, [
      [rect(-5 + b, -6, 4, 6), PEAU], [rect(1 - b, -6, 4, 6), PEAU],
      [polygone([[-7, -26], [6, -26], [9, -5], [-9, -5]]), '#f3eee2'],
      [polygone([[2, -25], [17, -23], [17, -19.6], [2, -20]]), '#f3eee2'], [rond(18, -21.4, 2.4), PEAU],
      [rond(1, -31, 5.8), PEAU], [new Path2D('M -5 -32 C -5 -40 5 -40 7 -33 L -4 -31 C -12 -30 -14 -24 -15 -20 C -18 -26 -14 -34 -5 -34 Z'), '#c9d6df'], [rond(-15, -19, 2.4), '#d5503f'],
    ]);
    ctx.strokeStyle = '#2a2740'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(4, -31, 1.7, 0.2, 2.9); ctx.stroke();
    if (l.lumiere > 0.3) { ctx.strokeStyle = '#6e5b63'; ctx.lineWidth = 1.3; for (let i = 0; i < 9; i++) { const a = i * 0.7; ctx.beginPath(); ctx.moveTo(1 + Math.cos(a) * 6, -31 + Math.sin(a) * 6); ctx.lineTo(1 + Math.cos(a) * (6 + 5 * l.lumiere), -31 + Math.sin(a) * (6 + 5 * l.lumiere)); ctx.stroke(); } }
  }
  ctx.restore();
}

export function douanier(ctx: Ctx, x: number, y: number, cible: number, alerte: number) {
  ctx.save(); ctx.translate(x, y); const d = cible < x ? -1 : 1; ctx.scale(d, 1);
  figurine(ctx, [[rect(-5, -24, 10, 24, 2), '#3f6b56'], [rond(0, -28, 4.8), PEAU], [new Path2D('M -6 -30 L -5 -36 L 5 -36 L 8 -30 Z'), '#2f4a3e'], [polygone([[4, -29], [19, -32], [19, -27], [4, -26]]), '#d9a441']]);
  if (alerte > 0.3) { ctx.scale(d, 1); ctx.fillStyle = '#ff6a4d'; ctx.font = '26px Federo'; ctx.textAlign = 'center'; ctx.fillText('!', 0, -44); }
  ctx.restore();
}

export function gens(ctx: Ctx, p: Personne, t: number, cloche: { x: number; h: number } | null) {
  const genre = p.metier === 'marie' ? 2 : p.village === 0 ? p.id % 2 : 2 + (p.id % 3);
  const pose: Pose = { x: p.x, y: 720 - p.h, dir: p.dir, pas: p.pas * 1.6, marche: p.vitesse > 0, genre, couronne: p.metier === 'marie' };
  if (p.etat === 'bouee') { pose.geste = 'bouee'; pose.y = 720 - p.h - 14; }
  else if (p.etat === 'creuse' || p.etat === 'pres') { pose.geste = 'creuse'; pose.pas = t; pose.y -= 1; }
  else if (p.etat === 'porte') pose.geste = 'porte';
  else if (p.etat === 'fuit') pose.geste = 'peur';
  if (p.etat === 'trempe') { pose.tremp = true; pose.pas = t * 6; }
  if (p.metier === 'cueilleur') pose.panier = p.panier;
  habitant(ctx, pose);
  void cloche;
}
export { dessinerCloche };
