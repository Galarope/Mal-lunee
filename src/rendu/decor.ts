// Le décor fixe du petit théâtre : ciel, collines, îlot, villages. Peint une fois, puis réutilisé.
import { LARGEUR, HAUTEUR, hauteurProfil } from '../monde/mer';
import { SOL_ILOT } from '../monde/monde';
import { type Ctx, poser, polygone, rond, rect, bruit, grain } from './papier';

export interface Fenetre { x: number; y: number; l: number; h: number; village: 0 | 1; rang: number; ronde: boolean }
export const fenetres: Fenetre[] = [];

/** Pieds des réverbères, quatre par village. */
export const REVERBERES_POS: [number, number][][] = [
  [[214, 330], [160, 331], [108, 400], [36, 401]],
  [[1138, 330], [1186, 331], [1206, 331], [1256, 401]],
];

const y = (h: number) => HAUTEUR - h;

export function peindreCiel(ctx: Ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, 520);
  g.addColorStop(0, '#33518c'); g.addColorStop(0.55, '#5b7cab'); g.addColorStop(1, '#a9b7c4');
  const fond = rect(-20, -20, LARGEUR + 40, 620);
  poser(ctx, fond, g, { matiere: 'washi', force: 0.75, lisere: null });
  // Bandes de ciel collées les unes sur les autres.
  const r = bruit(5);
  for (let i = 0; i < 3; i++) {
    const base = 300 + i * 48, p = new Path2D();
    p.moveTo(-20, 620);
    for (let x = -20; x <= LARGEUR + 20; x += 40) p.lineTo(x, base + Math.sin(x * 0.006 + i * 2.1) * 20 + Math.sin(x * 0.017 + i) * 6);
    p.lineTo(LARGEUR + 20, 620); p.closePath();
    poser(ctx, p, ['rgba(142,164,190,.35)', 'rgba(176,186,196,.32)', 'rgba(214,205,196,.30)'][i], { ombre: 3, lisere: 'rgba(255,250,235,.16)' });
  }
  // Étoiles : des trous dans la toile, avec une lampe derrière.
  for (let i = 0; i < 120; i++) {
    const x = r() * LARGEUR, h = 40 + r() * r() * 330, t = r();
    ctx.fillStyle = `rgba(255,248,222,${0.45 + t * 0.5})`;
    if (t > 0.86) { etoile(ctx, x, h, 5.2); } else { ctx.beginPath(); ctx.arc(x, h, 0.7 + t * 1.2, 0, 7); ctx.fill(); }
  }
  // Côtes lointaines.
  const loin = (pts: [number, number][], c: string, g: number) => poser(ctx, polygone([[-20, 640], ...pts, [LARGEUR + 20, 640]], 5, g), c, { ombre: 5, matiere: 'recycle', force: 0.8, lisere: 'rgba(255,246,225,.22)' });
  loin([[-20, 398], [60, 380], [150, 392], [240, 418], [330, 446], [400, 470], [470, 480], [820, 480], [900, 466], [980, 436], [1050, 420], [1140, 392], [1230, 378], [1300, 386]], '#7288a5', 3);
  loin([[-20, 420], [90, 412], [180, 440], [260, 470], [330, 484], [960, 484], [1040, 462], [1110, 436], [1200, 424], [1300, 416]], '#5a7192', 8);
}

export function etoile(ctx: Ctx, x: number, h: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, d = i % 2 ? r * 0.32 : r; ctx.lineTo(x + Math.cos(a) * d, h + Math.sin(a) * d); }
  ctx.closePath(); ctx.fill();
}

export function peindreIlot(ctx: Ctx, cloche: boolean, douane: boolean) {
  const s = y(SOL_ILOT);
  poser(ctx, polygone([[566, 600], [586, 545], [600, 505], [612, 470], [628, 447], [640, 424], [648, s], [738, s], [746, 414], [762, 422], [764, 446], [778, 452], [782, 486], [800, 540], [818, 600]], 6, 12), '#8d8397', { ombre: 7, matiere: 'recycle', force: 1 });
  poser(ctx, polygone([[590, 600], [606, 545], [626, 500], [644, 462], [660, 436], [700, 430], [730, 448], [748, 480], [770, 540], [790, 600]], 7, 31), '#786e88', { ombre: 4, matiere: 'recycle', force: 1, lisere: 'rgba(255,246,225,.25)' });
  // Marches, à droite, pour ceux qui viendraient à pied ; ponton, à gauche, pour les autres.
  for (let i = 0; i < 6; i++) poser(ctx, rect(738 + i * 5, s + i * 22, 22, 24), i % 2 ? '#a79cab' : '#988da0', { lisere: 'rgba(255,246,225,.4)' });
  poser(ctx, rect(606, 440, 40, 6), '#a97c55', { ombre: 3, matiere: 'kraft' });
  for (const x of [610, 624, 638]) poser(ctx, rect(x, 444, 4, 60), '#8a6344', { lisere: null });
  // Chapelle.
  poser(ctx, polygone([[650, s], [650, s - 34], [668, s - 52], [686, s - 34], [686, s]], 1.5, 4), '#e7dcc8', { ombre: 5, matiere: 'recycle' });
  poser(ctx, polygone([[646, s - 32], [668, s - 56], [690, s - 32], [684, s - 30], [668, s - 47], [652, s - 30]], 1, 5), '#4c6b8e', { ombre: 2 });
  poser(ctx, rect(659, s - 20, 13, 20, 6), '#5c4a52', { lisere: null });
  // Clocher à jour.
  poser(ctx, polygone([[653, s - 50], [653, s - 84], [668, s - 104], [683, s - 84], [683, s - 50], [678, s - 50], [678, s - 78], [658, s - 78], [658, s - 50]], 1, 6), '#e7dcc8', { ombre: 4, matiere: 'recycle' });
  poser(ctx, polygone([[650, s - 82], [668, s - 108], [686, s - 82]], 1, 7), '#4c6b8e', { ombre: 2 });
  if (cloche) dessinerCloche(ctx, 668, s - 54, 0.72, 0);
  if (douane) {
    poser(ctx, rect(722, s - 26, 18, 26), '#a9b7a0', { ombre: 4, matiere: 'recycle' });
    poser(ctx, polygone([[718, s - 25], [731, s - 38], [744, s - 25]], 1, 9), '#4f6a57', { ombre: 2 });
  }
}

export function dessinerCloche(ctx: Ctx, x: number, bas: number, e: number, a: number) {
  ctx.save(); ctx.translate(x, bas - 26 * e); ctx.rotate(a); ctx.scale(e, e);
  const p = new Path2D('M0 -2 C 9 -2 10 6 11 14 C 12 21 15 24 17 27 L -17 27 C -15 24 -12 21 -11 14 C -10 6 -9 -2 0 -2 Z');
  poser(ctx, rond(0, 28, 4), '#7a5a2e', { lisere: null });
  poser(ctx, p, '#d9a441', { ombre: 3, matiere: 'kraft', epais: 1.4 });
  ctx.fillStyle = 'rgba(120,70,20,.35)'; ctx.fillRect(-13, 18, 26, 2.4);
  ctx.restore();
}

interface Maison { x: number; l: number; h: number; mur: string; toit: string; pignon?: boolean; porte?: boolean }
function maison(ctx: Ctx, m: Maison, base: number, village: 0 | 1, g: number) {
  const r = bruit(g), b = y(base), haut = b - m.h;
  poser(ctx, polygone([[m.x, b], [m.x, haut], [m.x + m.l, haut], [m.x + m.l, b]], 2, g), m.mur, { ombre: 5, matiere: 'recycle' });
  if (village === 0) {
    // Flux : toits d'ardoise très pointus.
    poser(ctx, polygone([[m.x - 4, haut + 3], [m.x + m.l / 2, haut - m.l * 0.95], [m.x + m.l + 4, haut + 3]], 2, g + 1), m.toit, { ombre: 4, matiere: 'recycle' });
    for (let i = 1; i < 4; i++) { ctx.strokeStyle = 'rgba(255,246,225,.16)'; ctx.beginPath(); const yy = haut + 3 - i * m.l * 0.2, d = (m.l / 2 + 4) * (1 - i * 0.21); ctx.moveTo(m.x + m.l / 2 - d, yy); ctx.lineTo(m.x + m.l / 2 + d, yy); ctx.stroke(); }
  } else {
    // Reflux : toits bas, ronds, en tuile.
    const t = new Path2D(); t.moveTo(m.x - 5, haut + 4); t.quadraticCurveTo(m.x + m.l / 2, haut - m.l * 0.62, m.x + m.l + 5, haut + 4); t.closePath();
    poser(ctx, rect(m.x + m.l * 0.68, haut - m.l * 0.42, 7, 20), '#b56b57', { ombre: 2 });
    poser(ctx, t, m.toit, { ombre: 4, matiere: 'kraft', force: 0.8 });
    ctx.save(); ctx.clip(t); ctx.strokeStyle = 'rgba(255,240,215,.22)';
    for (let i = 0; i < 4; i++) for (let x = m.x - 6 + (i % 2) * 4; x < m.x + m.l + 6; x += 8) { ctx.beginPath(); ctx.arc(x, haut + 1 - i * 6, 4, 0, Math.PI); ctx.stroke(); }
    ctx.restore();
  }
  const cols = Math.max(1, Math.floor(m.l / 19)), rangs = Math.max(1, Math.floor((m.h - 16) / 24));
  for (let j = 0; j < rangs; j++) for (let i = 0; i < cols; i++) {
    const fx = m.x + (m.l / cols) * (i + 0.5), fy = haut + 14 + j * 24;
    if (j === rangs - 1 && i === 0 && m.porte !== false) { poser(ctx, rect(fx - 5, b - 19, 10, 19, village ? 5 : 0), village ? '#7d4a3e' : '#3f5877', { lisere: 'rgba(255,246,225,.35)' }); if (cols === 1) continue; else continue; }
    const f: Fenetre = { x: fx, y: fy, l: 9, h: village ? 9 : 12, village, rang: r(), ronde: village === 1 };
    fenetres.push(f);
    ctx.fillStyle = 'rgba(28,34,66,.86)';
    if (f.ronde) { ctx.beginPath(); ctx.arc(f.x, f.y, 5, 0, 7); ctx.fill(); } else ctx.fillRect(f.x - 4.5, f.y - 6, 9, 12);
    ctx.strokeStyle = 'rgba(255,246,225,.55)'; ctx.lineWidth = 1;
    if (f.ronde) { ctx.beginPath(); ctx.arc(f.x, f.y, 5, 0, 7); ctx.stroke(); } else ctx.strokeRect(f.x - 4.5, f.y - 6, 9, 12);
  }
}

export function peindreSol(ctx: Ctx, rampe: boolean) {
  fenetres.length = 0;
  // Maisons de l'arrière-plan, plantées derrière les quais.
  const flux: [Maison, number][] = [
    [{ x: 4, l: 30, h: 74, mur: '#cfd6d9', toit: '#48638a' }, 400],
    [{ x: 44, l: 26, h: 98, mur: '#e3dccb', toit: '#3c5478' }, 400],
    [{ x: 78, l: 32, h: 66, mur: '#b9cad3', toit: '#55719a' }, 400],
    [{ x: 140, l: 27, h: 56, mur: '#e6dfcf', toit: '#48638a' }, 331],
    [{ x: 172, l: 24, h: 78, mur: '#bccdd6', toit: '#38507a' }, 331],
  ];
  const reflux: [Maison, number][] = [
    [{ x: 1144, l: 34, h: 44, mur: '#edc9a6', toit: '#b9503f' }, 331],
    [{ x: 1182, l: 26, h: 60, mur: '#f0ddc0', toit: '#a3433b' }, 331],
    [{ x: 1236, l: 42, h: 58, mur: '#e8b99b', toit: '#c05c45' }, 400],
  ];
  flux.forEach(([m, b], i) => maison(ctx, m, b, 0, 40 + i * 3));
  reflux.forEach(([m, b], i) => maison(ctx, m, b, 1, 90 + i * 3));

  // Le sol : trois feuilles superposées, la plus claire devant l'eau.
  const profil = (dec: number, ond: number, g: number) => {
    const p = new Path2D(), r = bruit(g); p.moveTo(-10, HAUTEUR + 10);
    for (let x = -10; x <= LARGEUR + 10; x += 2) p.lineTo(x, y(hauteurProfil(x)) + dec + (dec ? Math.sin(x * 0.02 + g) * ond + (r() - 0.5) * 0.4 : 0));
    p.lineTo(LARGEUR + 10, HAUTEUR + 10); p.closePath(); return p;
  };
  const g1 = ctx.createLinearGradient(0, 0, LARGEUR, 0);
  g1.addColorStop(0, '#a9a3a6'); g1.addColorStop(0.17, '#b3a698'); g1.addColorStop(0.3, '#a99a8f'); g1.addColorStop(0.6, '#c3a184'); g1.addColorStop(0.8, '#e3bd8d'); g1.addColorStop(0.88, '#dcae80'); g1.addColorStop(1, '#c69a7c');
  poser(ctx, profil(0, 0, 1), g1, { ombre: 6, matiere: 'kraft', force: 0.9, epais: 1.6, lisere: 'rgba(255,246,225,.7)' });
  poser(ctx, profil(16, 4, 2), 'rgba(140,105,92,.55)', { ombre: 3, matiere: 'kraft', lisere: 'rgba(255,240,215,.3)' });
  poser(ctx, profil(40, 7, 3), 'rgba(104,78,86,.6)', { ombre: 3, matiere: 'recycle', lisere: 'rgba(255,240,215,.22)' });
  poser(ctx, profil(72, 9, 4), 'rgba(70,56,78,.65)', { ombre: 3, matiere: 'recycle', lisere: 'rgba(255,240,215,.16)' });
  // Souvenirs enfouis : on tient bien une réserve d'histoires sous une plage.
  ctx.save(); ctx.strokeStyle = 'rgba(243,230,205,.32)'; ctx.fillStyle = 'rgba(243,230,205,.26)'; ctx.lineWidth = 1.6;
  const r = bruit(21);
  for (let i = 0; i < 26; i++) { const x = 340 + r() * 760, h = y(hauteurProfil(x)) + 34 + r() * 60; if (h > 700) continue; ctx.beginPath(); if (r() > 0.5) { ctx.arc(x, h, 2 + r() * 4, 0, 7); ctx.fill(); } else { ctx.arc(x, h, 4 + r() * 3, 0, 4.6); ctx.stroke(); } }
  // Une ancre et une arête, collées dans la tranche.
  ctx.lineWidth = 2.4; ctx.translate(596, 640); ctx.rotate(0.5); ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 16); ctx.moveTo(-9, -11); ctx.lineTo(9, -11); ctx.moveTo(-15, 6); ctx.quadraticCurveTo(0, 26, 15, 6); ctx.stroke();
  ctx.restore();
  // Pierres des quais.
  pierres(ctx, 140, 228, 331, 9); pierres(ctx, 1131, 1214, 331, 5); pierres(ctx, 0, 122, 400, 13); pierres(ctx, 1233, 1290, 400, 13);
  if (rampe) {
    for (const [x, h] of [[262, 286], [300, 252]] as const) poser(ctx, rect(x, y(h), 5, h - hauteurProfil(x) + 6), '#8a6344', { lisere: 'rgba(255,246,225,.4)' });
    poser(ctx, polygone([[222, y(331)], [348, y(212)], [344, y(205)], [220, y(323)]], 1, 3), '#b98a5e', { ombre: 4, matiere: 'kraft' });
  }
}

function pierres(ctx: Ctx, x0: number, x1: number, h: number, rangs: number) {
  const r = bruit(x0 + 3); ctx.save();
  for (let j = 0; j < Math.min(rangs, 6); j++) for (let x = x0 + (j % 2) * 7 + 2; x < x1 - 8; x += 15) {
    ctx.fillStyle = `rgba(${r() > 0.5 ? '255,246,225' : '60,48,70'},${0.07 + r() * 0.1})`;
    ctx.beginPath(); ctx.roundRect(x, y(h) + 5 + j * 10, 13, 8, 2); ctx.fill();
  }
  ctx.restore();
}

export function peindreReverbere(ctx: Ctx, x: number, h: number, village: 0 | 1) {
  const b = y(h);
  poser(ctx, rect(x - 1.6, b - 44, 3.2, 44), '#3d4256', { ombre: 2, lisere: 'rgba(255,246,225,.45)' });
  poser(ctx, polygone([[x - 6, b - 58], [x + 6, b - 58], [x + 4, b - 44], [x - 4, b - 44]]), '#8fa0b4', { lisere: 'rgba(255,246,225,.6)' });
  poser(ctx, polygone([[x - 8, b - 58], [x, b - 65], [x + 8, b - 58]]), village ? '#8f3b35' : '#334a70', { lisere: null });
}
export { grain };
