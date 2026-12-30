// Outils de découpage : matières, ombres portées, formes à liseré clair.
import washi from '../assets/washi.jpg';
import kraft from '../assets/kraft.jpg';
import recycle from '../assets/recycle.jpg';

export type Ctx = CanvasRenderingContext2D;
export const LISERE = '#f3e6cd';

const images: Record<string, HTMLImageElement> = {};
export type Matiere = 'washi' | 'kraft' | 'recycle';

export async function chargerPapiers() {
  await Promise.all(Object.entries({ washi, kraft, recycle }).map(async ([nom, src]) => {
    const i = new Image(); i.src = src as string; await i.decode(); images[nom] = i;
  }));
}

const motifs = new WeakMap<Ctx, Record<string, CanvasPattern>>();
/** Applique le grain d'un papier sur la forme courante (Path2D). */
export function grain(ctx: Ctx, forme: Path2D | null, matiere: Matiere, force = 1, rect?: [number, number, number, number]) {
  let m = motifs.get(ctx); if (!m) motifs.set(ctx, (m = {}));
  const p = (m[matiere] ??= ctx.createPattern(images[matiere], 'repeat')!);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = force; ctx.fillStyle = p;
  if (forme) ctx.fill(forme); else if (rect) ctx.fillRect(...rect);
  ctx.restore();
}

export function bruit(graine: number) {
  let g = (graine * 2654435761) >>> 0 || 7;
  return () => { g ^= g << 13; g >>>= 0; g ^= g >>> 17; g ^= g << 5; g >>>= 0; return g / 4294967296; };
}

/** Polygone coupé aux ciseaux : bords droits, coins un rien imprécis. */
export function polygone(points: [number, number][], tremble = 0, graine = 1): Path2D {
  const r = bruit(graine), p = new Path2D();
  points.forEach(([x, y], i) => { const a = x + (r() - 0.5) * tremble, b = y + (r() - 0.5) * tremble; if (i) p.lineTo(a, b); else p.moveTo(a, b); });
  p.closePath(); return p;
}

export interface OptionsCoupe { ombre?: number; matiere?: Matiere; force?: number; lisere?: string | null; epais?: number }
/** Pose une feuille découpée : ombre, couleur, grain, tranche claire. */
export function poser(ctx: Ctx, forme: Path2D, couleur: string | CanvasGradient, o: OptionsCoupe = {}) {
  ctx.save();
  if (o.ombre) { ctx.shadowColor = 'rgba(8,12,34,.55)'; ctx.shadowBlur = o.ombre * 1.6 * echelleOmbre; ctx.shadowOffsetX = -o.ombre * 0.5 * echelleOmbre; ctx.shadowOffsetY = -o.ombre * 0.35 * echelleOmbre; }
  ctx.fillStyle = couleur; ctx.fill(forme);
  ctx.restore();
  if (o.matiere) grain(ctx, forme, o.matiere, o.force ?? 1);
  if (o.lisere !== null) { ctx.save(); ctx.strokeStyle = o.lisere ?? 'rgba(255,246,225,.5)'; ctx.lineWidth = o.epais ?? 1; ctx.lineJoin = 'round'; ctx.stroke(forme); ctx.restore(); }
}
/** Les ombres de canvas ignorent la transformation : on leur donne l'échelle du dessin. */
export let echelleOmbre = 1;
export function reglerOmbre(e: number) { echelleOmbre = e; }

/** Petite figurine : toutes les tranches d'abord, puis toutes les couleurs. */
export function figurine(ctx: Ctx, morceaux: [Path2D, string][], tranche = 2.2, liser = LISERE) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = liser; ctx.lineWidth = tranche;
  for (const [p] of morceaux) ctx.stroke(p);
  for (const [p, c] of morceaux) { ctx.fillStyle = c; ctx.fill(p); }
}

export const rond = (x: number, y: number, rx: number, ry = rx, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); return p; };
export const rect = (x: number, y: number, l: number, h: number, r = 0) => { const p = new Path2D(); if (r) p.roundRect(x, y, l, h, r); else p.rect(x, y, l, h); return p; };
