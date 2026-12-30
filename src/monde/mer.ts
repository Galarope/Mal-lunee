// La mer : une coupe verticale du détroit, découpée en colonnes d'eau.
// Chaque colonne échange de l'eau avec ses voisines (méthode des tuyaux virtuels).
// La Lune n'ajoute pas d'eau : elle en attire. Ce qui monte ici descend ailleurs.

export const LARGEUR = 1280;
export const HAUTEUR = 720;
export const DX = 4;
export const N = LARGEUR / DX;
export const NIVEAU_REPOS = 250;

/** Profil du sol, en hauteur depuis le bas de l'image. */
const PROFIL: [number, number][] = [
  [0, 402], [122, 400], [128, 366], [134, 366], [140, 332], [226, 330], [232, 262],
  [292, 252], [330, 226], [380, 172], [430, 130], [500, 116], [560, 126], [610, 160], [650, 178],
  [760, 178], [860, 172], [930, 180], [1000, 206], [1060, 240], [1100, 270], [1122, 292],
  [1130, 330], [1214, 332], [1220, 366], [1226, 366], [1232, 400], [1280, 402],
];

export function hauteurProfil(x: number): number {
  if (x <= 0) return PROFIL[0][1];
  for (let i = 1; i < PROFIL.length; i++) {
    const [x1, h1] = PROFIL[i];
    if (x <= x1) {
      const [x0, h0] = PROFIL[i - 1];
      const t = (x - x0) / (x1 - x0);
      // Raccord doux sous l'eau, droit pour les marches des quais.
      const lisse = Math.abs(h1 - h0) / (x1 - x0) > 1.2 ? t : t * t * (3 - 2 * t) * 0.5 + t * 0.5;
      return h0 + (h1 - h0) * lisse;
    }
  }
  return PROFIL[PROFIL.length - 1][1];
}

const G = 900;
const SOUS_PAS = 3;
const SIGMA = 170;

export class Mer {
  sol = new Float32Array(N);
  eau = new Float32Array(N);
  /** Débit entre la colonne i-1 et la colonne i. */
  debit = new Float32Array(N + 1);
  /** Vitesse horizontale de l'eau, pour porter les barques et les nageurs. */
  courant = new Float32Array(N);
  potentiel = new Float32Array(N);
  volume = 0;
  agitation = 0;

  constructor() {
    for (let i = 0; i < N; i++) {
      this.sol[i] = hauteurProfil((i + 0.5) * DX);
      this.eau[i] = Math.max(0, NIVEAU_REPOS - this.sol[i]);
      this.volume += this.eau[i];
    }
  }

  /** force > 0 : la Lune attire. force < 0 : elle repousse. houle : [amplitude, phase]. */
  pas(dt: number, luneX: number, force: number, houle?: [number, number]) {
    const { sol, eau, debit, potentiel, courant } = this;
    for (let i = 0; i < N; i++) {
      const d = ((i + 0.5) * DX - luneX) / SIGMA;
      potentiel[i] = force * Math.exp(-d * d / 2);
      if (houle) potentiel[i] += houle[0] * Math.sin(i * DX * 0.021 - houle[1]);
    }
    const h = dt / SOUS_PAS;
    const frein = Math.exp(-0.75 * h);
    for (let s = 0; s < SOUS_PAS; s++) {
      for (let i = 1; i < N; i++) {
        const a = sol[i - 1] + eau[i - 1];
        const b = sol[i] + eau[i];
        const pente = (a - potentiel[i - 1]) - (b - potentiel[i]);
        const passage = Math.max(0, Math.max(a, b) - Math.max(sol[i - 1], sol[i]));
        if (passage <= 0.01) { debit[i] = 0; continue; }
        let q = (debit[i] + (G * pente / DX) * passage * h) * frein;
        // Le débit ne dépasse ni la vitesse d'un cheval au galop, ni l'eau disponible.
        const max = passage * 620;
        if (q > max) q = max; else if (q < -max) q = -max;
        debit[i] = q;
      }
      // Lissage léger : évite l'effet de peigne sans éteindre la houle.
      for (let i = 2; i < N - 1; i++) debit[i] += (debit[i - 1] + debit[i + 1] - 2 * debit[i]) * 0.045;
      for (let i = 0; i < N; i++) {
        const sortie = Math.max(0, debit[i + 1]) + Math.max(0, -debit[i]);
        const dispo = eau[i] * DX / h;
        if (sortie > dispo && sortie > 0) {
          const k = dispo / sortie;
          if (debit[i + 1] > 0) debit[i + 1] *= k;
          if (debit[i] < 0) debit[i] *= k;
        }
      }
      for (let i = 0; i < N; i++) eau[i] = Math.max(0, eau[i] + (debit[i] - debit[i + 1]) * h / DX);
    }
    // Les quais ont des caniveaux : l'eau qui les couvre retourne à la mer.
    const rigole = Math.exp(-0.9 * dt);
    for (let i = 0; i < N; i++) if (sol[i] > 320 && eau[i] > 0) eau[i] *= eau[i] < 30 ? rigole : 1;
    // On corrige les arrondis pour que la mer reste la même mer toute la nuit.
    let total = 0, mouille = 0, agit = 0;
    for (let i = 0; i < N; i++) { total += eau[i]; if (eau[i] > 20) mouille++; }
    const correction = mouille ? (this.volume - total) / mouille : 0;
    for (let i = 0; i < N; i++) {
      if (eau[i] > 20) eau[i] += correction;
      const v = eau[i] > 1.5 ? (debit[i] + debit[i + 1]) * 0.5 / eau[i] : 0;
      courant[i] += (v - courant[i]) * 0.35;
      agit += Math.abs(debit[i]);
    }
    this.agitation += (agit / N / 9000 - this.agitation) * 0.05;
  }

  private lire(t: Float32Array, x: number): number {
    const f = Math.min(N - 1.001, Math.max(0, x / DX - 0.5));
    const i = f | 0;
    return t[i] + (t[i + 1] - t[i]) * (f - i);
  }
  solEn(x: number) { return this.lire(this.sol, x); }
  profondeur(x: number) { return this.lire(this.eau, x); }
  courantEn(x: number) { return this.lire(this.courant, x); }
  surface(x: number) { return this.solEn(x) + this.profondeur(x); }
  pente(x: number) { return (this.surface(x + 8) - this.surface(x - 8)) / 16; }
}
