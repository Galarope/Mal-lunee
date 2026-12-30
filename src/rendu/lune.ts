// La vedette. Recto : un visage. Verso : l'envers d'un accessoire de théâtre.
import { type Ctx, poser, rond, rect, polygone, grain, bruit } from './papier';

export interface Humeur { sourcils: number; bouche: number; paupieres: number; regardX: number; regardY: number; etonnee: number; miel: number }
export const RAYON = 47;

const disque = (() => { const r = bruit(77), p = new Path2D(); for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, d = RAYON + (r() - 0.5) * 1.2; p.lineTo(Math.cos(a) * d, Math.sin(a) * d); } p.closePath(); return p; })();

export function dessinerLune(ctx: Ctx, x: number, y: number, tour: number, echelle: number, phase: number, h: Humeur, t: number, penche: number) {
  ctx.save(); ctx.translate(x, y);
  // Le fil, la poulie, et l'inclinaison de ce qui pend.
  ctx.strokeStyle = 'rgba(243,230,205,.75)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-penche * 90, -y); ctx.lineTo(0, -RAYON * echelle - 8); ctx.stroke();
  ctx.rotate(penche); ctx.scale(echelle, echelle);
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, -RAYON - 5, 4, 0, 7); ctx.stroke();
  const l = Math.max(0.04, Math.abs(tour)); ctx.scale(l, 1);
  if (tour >= 0) recto(ctx, phase, h, t); else verso(ctx);
  ctx.restore();
}

function recto(ctx: Ctx, phase: number, h: Humeur, t: number) {
  const R = RAYON;
  const g = ctx.createRadialGradient(-12, -14, 6, 0, 0, R);
  const m = h.miel;
  const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * m)).join(',')})`;
  g.addColorStop(0, mix([255, 251, 236], [255, 226, 138])); g.addColorStop(0.75, mix([250, 236, 201], [247, 184, 72])); g.addColorStop(1, mix([232, 208, 162], [214, 134, 42]));
  poser(ctx, disque, g, { ombre: 8, matiere: 'washi', force: 0.9, lisere: '#fffaf0', epais: 1.6 });
  ctx.save(); ctx.clip(disque);
  ctx.fillStyle = m > 0.3 ? 'rgba(190,110,30,.16)' : 'rgba(176,150,120,.22)';
  for (const [cx, cy, r] of [[-27, -26, 8], [26, -30, 6], [31, 12, 9], [-32, 17, 6], [8, 34, 7], [-10, -38, 5]] as const) { ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.8, 0.4, 0, 7); ctx.fill(); }
  // Part d'ombre : un second papier, bleu nuit, taillé en croissant.
  if (phase < 0.995) {
    const p = new Path2D(); const k = 1 - 2 * phase;
    p.arc(0, 0, R + 1, -Math.PI / 2, Math.PI / 2, true);
    p.ellipse(0, 0, Math.abs(k) * (R + 1), R + 1, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    p.closePath();
    ctx.shadowColor = 'rgba(10,14,40,.4)'; ctx.shadowBlur = 5; ctx.fillStyle = 'rgba(66,84,134,.66)'; ctx.fill(p); ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,246,225,.35)'; ctx.lineWidth = 1; ctx.stroke(p);
  }
  ctx.restore();
  // Visage.
  const encre = '#3a2f4a';
  ctx.fillStyle = 'rgba(226,122,104,.38)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 26, 10, 8, 5.6, 0, 0, 7); ctx.fill(); }
  const cligne = (t % 5.3) < 0.13 ? 1 : 0;
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 15.5, -7); const e = 1 + h.etonnee * 0.25; ctx.scale(e, e);
    const oeil = rond(0, 0, 8.2, 9.2);
    ctx.fillStyle = '#fffdf6'; ctx.fill(oeil); ctx.strokeStyle = encre; ctx.lineWidth = 1.5; ctx.stroke(oeil);
    ctx.save(); ctx.clip(oeil);
    ctx.fillStyle = encre; ctx.beginPath(); ctx.arc(h.regardX * 3.6, h.regardY * 4 + 0.6, 4.1, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(h.regardX * 3.6 + 1.4, h.regardY * 4 - 1, 1.3, 0, 7); ctx.fill();
    const f = Math.max(cligne, h.paupieres);
    ctx.fillStyle = m > 0.3 ? '#e9a640' : '#e3cda2'; ctx.save(); ctx.rotate(s * h.sourcils * 0.32); ctx.fillRect(-14, -14, 28, 4 + f * 19); ctx.strokeStyle = encre; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-14, -10 + f * 19); ctx.lineTo(14, -10 + f * 19); ctx.stroke(); ctx.restore();
    ctx.restore();
    ctx.strokeStyle = encre; ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * 6.5, -13.5 + h.sourcils * 4.6 - h.etonnee * 3); ctx.quadraticCurveTo(0, -17 - h.etonnee * 3, s * 8, -13 - h.sourcils * 2.4 - h.etonnee * 3); ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = encre; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(-1.5, -5); ctx.quadraticCurveTo(-8, 9, -5, 11.5); ctx.quadraticCurveTo(0, 14, 4, 11); ctx.stroke();
  const by = 22; ctx.lineWidth = 2.6; ctx.beginPath();
  if (h.etonnee > 0.5) { ctx.ellipse(0, by + 2, 4.6, 6, 0, 0, 7); ctx.fillStyle = '#a8453f'; ctx.fill(); ctx.stroke(); }
  else {
    ctx.moveTo(-11, by - h.bouche * 4); ctx.quadraticCurveTo(0, by + h.bouche * 9, 11, by - h.bouche * 4); ctx.stroke();
    ctx.lineWidth = 1.6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 11 - s * 2, by - h.bouche * 4 - 2.4); ctx.lineTo(s * 12.5, by - h.bouche * 4 + 1.4); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(168,69,63,.7)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-4, by + 6 + h.bouche * 2.4); ctx.quadraticCurveTo(0, by + 7.6 + h.bouche * 2.4, 4, by + 6 + h.bouche * 2.4); ctx.stroke();
  }
}

function verso(ctx: Ctx) {
  const R = RAYON;
  poser(ctx, disque, '#c69864', { ombre: 8, matiere: 'kraft', force: 1, lisere: '#e8cfa4', epais: 1.6 });
  grain(ctx, disque, 'kraft', 0.6);
  // Deux tasseaux, quatre clous, une étiquette : personne n'était censé voir ça.
  poser(ctx, polygone([[-7, -R + 5], [6, -R + 4], [7, R - 4], [-6, R - 5]], 1, 3), '#a5734a', { ombre: 4, matiere: 'kraft' });
  poser(ctx, polygone([[-R + 5, -3], [R - 4, -5], [R - 5, 8], [-R + 4, 9]], 1, 4), '#b27f53', { ombre: 4, matiere: 'kraft' });
  ctx.fillStyle = '#5b4a55'; for (const [a, b] of [[-3, -1], [4, 5], [-4, 6], [3, -2]]) { ctx.beginPath(); ctx.arc(a, b, 1.5, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(-19, -20); ctx.rotate(-0.12); poser(ctx, rect(-19, -9, 38, 17), '#f3e6cd', { ombre: 2, matiere: 'recycle' }); ctx.fillStyle = '#5b3b45'; ctx.font = '10px Federo'; ctx.textAlign = 'center'; ctx.fillText('LUNE', 0, 0); ctx.font = '5.6px Federo'; ctx.fillText('ne pas froisser', 0, 5.4); ctx.restore();
  ctx.save(); ctx.translate(21, 25); ctx.rotate(-0.2); ctx.strokeStyle = 'rgba(91,59,69,.7)'; ctx.lineWidth = 1.4; ctx.strokeRect(-12, -7, 24, 13); ctx.fillStyle = 'rgba(91,59,69,.8)'; ctx.font = '8.5px Federo'; ctx.textAlign = 'center'; ctx.fillText('N° 1', 0, 3); ctx.restore();
}
