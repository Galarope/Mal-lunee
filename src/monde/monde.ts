// Le petit monde : deux villages, une mer, et ce que chacun fait quand l'eau et la lumière bougent.
// Personne n'est piloté directement. Le joueur ne touche que la Lune.

import { Mer, LARGEUR } from './mer';

export const FLUX = 0;
export const REFLUX = 1;
export const TOUS = 2;
export type Village = 0 | 1 | 2;

export const REVERBERES = 4;
export const X_ILOT = 690;
export const SOL_ILOT = 318;
/** Hauteur d'écran de la Lune : en haut elle effleure la mer, en bas elle l'empoigne. */
export const LUNE_HAUT = 100;
export const LUNE_BAS = 322;
export const LUNE_GAUCHE = 64;
export const LUNE_DROITE = 1216;

const FORCE_FACE = [22, 172];
const FORCE_DOS = [30, 235];
const CALE = 3;
const FENETRE_REVEIL = 0.62;

export type Metier =
  | 'cueilleur' | 'sonneur' | 'invite' | 'marie';

export interface Personne {
  id: number; metier: Metier; village: Village;
  x: number; h: number; dir: number; vitesse: number; pas: number;
  etat: string; t: number; panier: number; maison: number;
  cible: number; endormi?: boolean; allure: number;
}

export interface Barque {
  id: number; genre: 'peche' | 'contrebande' | 'perdue' | 'caisse' | 'noce';
  village: Village; port: number; tirant: number;
  x: number; h: number; angle: number; v: number; dir: number;
  etat: string; t: number; cale: number; banc: number; cibleX: number;
  vue: number; aSec: number;
}

export interface Banc { x: number; h: number; n: number; t: number; cap: number; phase: number; lumiere: number }
export interface Coque { x: number; pret: boolean; mouille: number; prise: number; sec: number }
export interface Nuage { x: number; y: number; v: number; l: number }
export interface Voeu {
  id: string; village: Village; texte: string; court: string; besoin: number; fait: number; actif: boolean;
  joie: number;
}
export interface Bulle { x: number; h: number; texte: string; vie: number; duree: number; suit?: { x: number; h: number }; ton: 'bien' | 'mal' | 'neutre' }
export type Evenement = { type: string; x: number; h: number; v?: number };

export interface OptionsNuit {
  duree: number;
  barques?: number;
  cueilleurs?: number;
  baleine?: boolean;
  contrebande?: number;
  leon?: boolean;
  amoureux?: boolean;
  cloche?: boolean;
  tempete?: boolean;
  noce?: boolean;
  nuages?: number;
  /** Le dos de la Lune est-il disponible ? */
  dos: boolean;
  dormeurs?: boolean;
  clocheAuClocher?: boolean;
  libre?: boolean;
  /** Où la Lune se lève. */
  depart?: [number, number];
  voeux: [string, Village, string, string, number][];
}

const borne = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const melange = (a: number, b: number, t: number) => a + (b - a) * t;

export class Monde {
  mer = new Mer();
  temps = 0;
  duree: number;
  fini: '' | 'victoire' | 'aube' | 'electricite' = '';
  villageFache: Village = 0;
  apresVictoire = 0;

  lune = { x: 640, y: 150, vx: 0, vy: 0, cx: 640, cy: 150, face: true, tour: 1, course: 0, retournements: 0 };
  /** 0 en haut du ciel, 1 au ras des vagues. */
  proximite = 0;
  force = 0;

  personnes: Personne[] = [];
  barques: Barque[] = [];
  bancs: Banc[] = [];
  coques: Coque[] = [];
  nuages: Nuage[] = [];
  voeux: Voeu[] = [];
  bulles: Bulle[] = [];
  evenements: Evenement[] = [];

  reverberes = [0, 0];
  colere = [0, 0];
  /** Après chaque réverbère, le village souffle un peu avant de se refâcher. */
  repit = [0, 0];
  eveil = [0, 0];
  inondation = [0, 0];

  baleine: null | { x: number; h: number; angle: number; v: number; dir: number; etat: string; t: number; aSec: number } = null;
  leon: null | { x: number; h: number; dir: number; loup: number; lumiere: number; froid: number; pas: number; cible: number; fois: number } = null;
  amoureux: null | { coeur: number; mouilles: boolean; eclaires: boolean } = null;
  cloche: null | { x: number; h: number; portee: boolean; sauvee: boolean } = null;
  douanier = { x: 716, alerte: 0, regard: 0 };
  orage = 0;
  eclair = 0;
  autel = { mariee: false, invites: 0, benediction: 0 };
  exauces = 0;
  private identifiant = 1;
  private parole = new Map<string, number>();
  private alea: () => number;

  constructor(public options: OptionsNuit, graine = 1) {
    let g = (graine * 2654435761) >>> 0 || 1;
    this.alea = () => { g ^= g << 13; g >>>= 0; g ^= g >>> 17; g ^= g << 5; g >>>= 0; return g / 4294967296; };
    this.duree = options.duree;
    if (options.depart) { [this.lune.x, this.lune.y] = options.depart; this.lune.cx = this.lune.x; this.lune.cy = this.lune.y; }
    for (const [id, village, texte, court, besoin] of options.voeux)
      this.voeux.push({ id, village, texte, court, besoin, fait: 0, actif: id !== 'benediction', joie: 0 });

    for (let i = 0; i < (options.barques ?? 0); i++) this.ajouterPecheur(i);
    for (let i = 0; i < (options.cueilleurs ?? 0); i++) this.ajouterCueilleur(i);
    if (options.cueilleurs) for (const x of [930, 958, 982, 1002, 1019, 1034, 1048, 1061]) this.coques.push({ x, pret: true, mouille: 0, prise: 0, sec: 0 });
    if (options.barques) for (const x of [470, 610, 850]) this.bancs.push({ x, h: 170, n: 5, t: 0, cap: x, phase: x, lumiere: 0 });
    if (options.baleine) this.baleine = { x: 1034, h: 230, angle: 0, v: 0, dir: -1, etat: 'echouee', t: 0, aSec: 0 };
    for (let i = 0; i < (options.contrebande ?? 0); i++) this.ajouterContrebandier(i);
    if (options.leon) this.ajouterLeon();
    if (options.amoureux) this.amoureux = { coeur: 0, mouilles: false, eclaires: false };
    if (options.cloche) {
      this.cloche = { x: 474, h: 120, portee: false, sauvee: false };
      for (let i = 0; i < 4; i++) this.personnes.push(this.personne('sonneur', i % 2 as Village, 60 + i * 15));
    }
    if (options.tempete) {
      this.orage = 1;
      const d: [number, Village, number, 'perdue' | 'caisse'][] = [
        [452, FLUX, 248, 'perdue'], [900, REFLUX, 1088, 'perdue'], [560, REFLUX, 1062, 'perdue'], [822, FLUX, 283, 'perdue'], [640, FLUX, 314, 'caisse'],
      ];
      for (const [x, v, port, genre] of d)
        this.barques.push(this.barque(genre, v, port, x, genre === 'caisse' ? 9 : 14, 'perdue'));
    }
    if (options.noce) {
      this.barques.push(this.barque('noce', FLUX, 252, 252, 17, 'quai'));
      for (let i = 0; i < 6; i++) {
        const p = this.personne(i === 0 ? 'marie' : 'invite', REFLUX, 1138 + i * 13);
        p.t = -i * 1.6;
        // La grand-mère ferme la marche, et rien ne la fera presser.
        if (i === 5) p.allure = 0.62;
        this.personnes.push(p);
      }
    }
    for (let i = 0; i < (options.nuages ?? 0); i++)
      this.nuages.push({ x: 200 + i * 460, y: 150 + (i % 2) * 90, v: 13 + i * 5, l: 92 + (i % 2) * 24 });
  }

  /** La nuit de la cloche, une rampe de planches descend du quai de Flux. */
  solMarche(x: number): number {
    const sol = this.mer.solEn(x);
    if (!this.cloche || x < 222 || x > 348) return sol;
    return Math.max(sol, 330 - (x - 226) * 0.98);
  }
  private mouillure(x: number): number { return Math.max(0, this.mer.surface(x) - this.solMarche(x)); }

  // ---------------------------------------------------------------- création

  private personne(metier: Metier, village: Village, x: number): Personne {
    return { id: this.identifiant++, metier, village, x, h: this.mer.solEn(x), dir: village === FLUX ? 1 : -1, vitesse: 0, pas: this.alea() * 6, etat: 'attend', t: this.alea() * 0.8, panier: 0, maison: x, cible: -1, allure: 0.92 + this.alea() * 0.16 };
  }
  private barque(genre: Barque['genre'], village: Village, port: number, x: number, tirant: number, etat: string): Barque {
    return { id: this.identifiant++, genre, village, port, tirant, x, h: this.mer.surface(x), angle: 0, v: 0, dir: village === FLUX ? 1 : -1, etat, t: 0, cale: 0, banc: -1, cibleX: x, vue: 0, aSec: 0 };
  }
  private ajouterPecheur(i: number) { const p = [249, 284, 316][i]; this.barques.push(this.barque('peche', FLUX, p, p, 14, 'quai')); }
  private ajouterCueilleur(i: number) { this.personnes.push(this.personne('cueilleur', REFLUX, 1140 + i * 17)); }
  private ajouterContrebandier(i: number) {
    const b = this.barque('contrebande', REFLUX, [250, 285, 316][i % 3], [1090, 1066, 1044][i % 3], 13, 'cache');
    b.dir = -1; this.barques.push(b);
  }
  private ajouterLeon() { this.leon = { x: 1120, h: 292, dir: -1, loup: 0, lumiere: 0, froid: 0, pas: 0, cible: 1020, fois: 0 }; }

  // ---------------------------------------------------------------- outils

  dire(cle: string, attente: number, x: number, h: number, texte: string, ton: Bulle['ton'] = 'neutre', suit?: { x: number; h: number }) {
    const der = this.parole.get(cle) ?? -99;
    if (this.temps - der < attente) return;
    // Jamais deux bulles au même endroit : la plus grave l'emporte.
    const voisine = this.bulles.findIndex(b => Math.abs((b.suit?.x ?? b.x) - x) < 120 && b.vie > 0.4);
    if (voisine >= 0) { if (ton !== 'mal' || this.bulles[voisine].ton === 'mal') return; this.bulles.splice(voisine, 1); }
    this.parole.set(cle, this.temps);
    this.bulles.push({ x, h, texte, vie: 0, duree: 2.6, suit, ton });
  }
  evenement(type: string, x: number, h: number, v = 1) { this.evenements.push({ type, x, h, v }); }

  /** Lumière reçue en x, de 0 à environ 1. */
  eclairage(x: number): number {
    const l = this.lune;
    if (l.tour <= 0) return 0;
    const large = melange(128, 92, this.proximite);
    const d = (x - l.x) / large;
    return Math.exp(-d * d / 2) * melange(0.5, 1, this.proximite) * l.tour * this.voile();
  }
  /** 1 si le ciel est dégagé devant la Lune, moins si un nuage passe. */
  voile(): number {
    let v = 1;
    for (const n of this.nuages) {
      const d = Math.abs(n.x - this.lune.x) / n.l;
      if (d < 1.15) v = Math.min(v, 0.22 + 0.78 * borne((d - 0.75) / 0.4, 0, 1));
    }
    return v;
  }

  facher(village: Village, combien: number, x: number, h: number) {
    if (this.fini || village === TOUS) return;
    if (this.repit[village] > 0) { this.evenement('ronchon', x, h); return; }
    this.colere[village] += combien;
    while (this.colere[village] >= 1) {
      this.colere[village] -= 1;
      this.reverberes[village]++; this.repit[village] = 5;
      this.evenement('reverbere', x, h, village);
      if (this.reverberes[village] >= REVERBERES) { this.villageFache = village; this.fini = 'electricite'; this.evenement('defaite', x, h); return; }
    }
    if (combien < 1) this.evenement('ronchon', x, h);
  }

  exaucer(id: string, combien: number, x: number, h: number) {
    const v = this.voeux.find(q => q.id === id && q.actif && q.fait < q.besoin);
    if (!v) return;
    v.fait = Math.min(v.besoin, v.fait + combien);
    if (combien >= 0.5) { v.joie = 1; this.evenement('gain', x, h, v.village); }
    if (v.fait >= v.besoin) { v.fait = v.besoin; v.joie = 1.6; this.exauces++; this.evenement('voeu', x, h, v.village); }
  }
  veut(id: string) { return this.voeux.some(v => v.id === id && v.actif && v.fait < v.besoin); }

  retourner(): boolean {
    if (!this.options.dos || this.fini) return false;
    this.lune.face = !this.lune.face;
    this.lune.retournements++;
    this.evenement(this.lune.face ? 'face' : 'dos', this.lune.x, 720 - this.lune.y);
    return true;
  }

  // ---------------------------------------------------------------- une image

  pas(dt: number) {
    this.temps += dt;
    this.bougerLune(dt);
    const houle: [number, number] | undefined = this.orage ? [15 * this.orage, this.temps * 1.9] : undefined;
    this.mer.pas(dt, this.lune.x, this.force, houle);

    for (const n of this.nuages) { n.x += n.v * dt; if (n.x > LARGEUR + 180) n.x = -180; }
    if (this.orage) {
      this.eclair = Math.max(0, this.eclair - dt * 2.2);
      if (this.alea() < dt / 11) { this.eclair = 1; this.evenement('eclair', this.alea() * LARGEUR, 600); }
    }
    this.vivrePoissons(dt);
    for (const c of this.coques) this.vivreCoque(c, dt);
    for (const b of this.barques) this.vivreBarque(b, dt);
    for (const p of this.personnes) this.vivrePersonne(p, dt);
    if (this.baleine) this.vivreBaleine(dt);
    if (this.leon) this.vivreLeon(dt);
    if (this.amoureux) this.vivreAmoureux(dt);
    if (this.cloche) this.vivreCloche(dt);
    if (this.options.noce) this.vivreNoce(dt);
    this.vivreVillages(dt);

    this.douanier.alerte = Math.max(0, this.douanier.alerte - dt * 0.4);
    for (const b of this.bulles) b.vie += dt;
    this.bulles = this.bulles.filter(b => b.vie < b.duree);
    for (const v of this.voeux) v.joie = Math.max(0, v.joie - dt * 1.4);

    if (this.options.libre) this.nuitBlanche(dt);
    if (!this.fini) {
      if (this.voeux.length && !this.options.libre && this.voeux.every(v => v.fait >= v.besoin)) {
        this.apresVictoire += dt;
        if (this.apresVictoire > 2.2) { this.fini = 'victoire'; this.evenement('victoire', 640, 400); }
      } else if (this.temps >= this.duree) { this.fini = 'aube'; this.evenement('coq', 640, 400); }
    }
  }

  private bougerLune(dt: number) {
    const l = this.lune;
    l.cx = borne(l.cx, LUNE_GAUCHE, LUNE_DROITE); l.cy = borne(l.cy, LUNE_HAUT, LUNE_BAS);
    // Un ressort amorti : la Lune a du poids, elle balance au bout de son fil.
    l.vx += ((l.cx - l.x) * 34 - l.vx * 10.5) * dt;
    l.vy += ((l.cy - l.y) * 34 - l.vy * 10.5) * dt;
    const max = 900;
    l.vx = borne(l.vx, -max, max); l.vy = borne(l.vy, -max, max);
    l.x += l.vx * dt; l.y += l.vy * dt;
    l.course += Math.abs(l.vx * dt);
    l.tour += borne((l.face ? 1 : -1) - l.tour, -dt * 4.2, dt * 4.2);
    this.proximite = borne((l.y - LUNE_HAUT) / (LUNE_BAS - LUNE_HAUT), 0, 1);
    const p = this.proximite;
    this.force = l.tour >= 0 ? l.tour * melange(FORCE_FACE[0], FORCE_FACE[1], p) : l.tour * melange(FORCE_DOS[0], FORCE_DOS[1], p);
  }

  // ---------------------------------------------------------------- poissons

  private vivrePoissons(dt: number) {
    const mer = this.mer;
    for (const b of this.bancs) {
      b.lumiere += (this.eclairage(b.x) - b.lumiere) * Math.min(1, dt * 3);
      b.phase += dt;
      if (b.n <= 0) {
        b.t += dt;
        if (b.t > 3.5) {
          b.t = 0; b.n = 5;
          // Le banc suivant arrive par un autre coin du détroit.
          b.x = [440, 560, 700, 830, 915][Math.floor(this.alea() * 5)]; b.h = mer.solEn(b.x) + 12;
          this.evenement('banc', b.x, b.h);
        }
        continue;
      }
      b.t += dt;
      const l = this.lune;
      const attire = l.tour > 0.3 && Math.abs(l.x - b.x) < 210;
      if (attire) b.cap = l.x; else if (b.t > 4) { b.t = 0; b.cap = 420 + this.alea() * 520; }
      let v = borne((b.cap - b.x) * 0.6, -1, 1) * (attire ? 34 : 13);
      // Les poissons gardent toujours assez d'eau au-dessus des nageoires.
      if (mer.profondeur(b.x) < 46) v = mer.profondeur(b.x - 30) > mer.profondeur(b.x + 30) ? -60 : 60;
      b.x = borne(b.x + (v + mer.courantEn(b.x) * 0.3) * dt, 395, 990);
      const sol = mer.solEn(b.x), prof = mer.profondeur(b.x);
      const voulu = sol + prof * melange(0.3, 0.72, borne(b.lumiere * 1.8, 0, 1));
      b.h += (voulu - b.h) * Math.min(1, dt * 2);
    }
  }

  // ---------------------------------------------------------------- coques

  private vivreCoque(c: Coque, dt: number) {
    // On ne descend pas vers un coin qui vient à peine de se découvrir.
    c.sec = this.mer.profondeur(c.x) < 2.5 ? c.sec + dt : 0;
    if (c.pret) return;
    if (this.mer.profondeur(c.x) > 8) { c.mouille += dt; if (c.mouille > 4.5) { c.pret = true; c.mouille = 0; c.prise = 0; } }
  }

  // ---------------------------------------------------------------- barques

  /** Fait avancer une coque ; renvoie faux si elle est posée sur le fond. */
  private naviguer(b: { x: number; h: number; angle: number; v: number; aSec: number }, tirant: number, voulu: number, porte: number, dt: number, min = 240, max = 1112): boolean {
    const mer = this.mer;
    const prof = mer.profondeur(b.x);
    const flotte = prof >= tirant;
    if (flotte) {
      b.v += (voulu - b.v) * Math.min(1, dt * 1.8);
      const nx = borne(b.x + (b.v + mer.courantEn(b.x) * porte) * dt, min, max);
      b.x = nx;
      b.aSec = 0;
    } else { b.v *= Math.exp(-6 * dt); b.aSec += dt; }
    const h = mer.solEn(b.x) + Math.max(tirant * 0.62, mer.profondeur(b.x));
    b.h += (h - b.h) * Math.min(1, dt * 11);
    const pente = flotte ? borne(mer.pente(b.x), -0.5, 0.5) : borne((mer.solEn(b.x + 9) - mer.solEn(b.x - 9)) / 18, -0.3, 0.3) + 0.1;
    b.angle += (Math.atan(pente) - b.angle) * Math.min(1, dt * 7);
    return flotte;
  }

  private vivreBarque(b: Barque, dt: number) {
    b.t += dt;
    if (b.genre === 'peche') this.vivrePecheur(b, dt);
    else if (b.genre === 'contrebande') this.vivreContrebande(b, dt);
    else if (b.genre === 'noce') this.vivreBarqueNoce(b, dt);
    else this.vivrePerdue(b, dt);
  }

  private vivrePecheur(b: Barque, dt: number) {
    const mer = this.mer;
    const prof = mer.profondeur(b.x);
    let voulu = 0;
    if (b.etat === 'quai') {
      if (b.t > 1 && prof > b.tirant + 3 && this.bancs.some(k => k.n > 0)) { b.etat = 'sort'; b.t = 0; b.banc = -1; this.evenement('largue', b.x, b.h); this.dire('largue', 9, b.x, b.h + 40, 'Larguez les amarres !', 'bien', b); }
      else if (b.t > 5 && prof < b.tirant) this.dire('sec', 16, b.x, b.h + 40, 'Pas d’eau, pas de poisson.', 'neutre', b);
    } else if (b.etat === 'sort') {
      if (b.banc < 0 || this.bancs[b.banc].n <= 0) {
        // Deux barques préfèrent deux bancs différents, et un banc éclairé à un banc caché.
        let mieux = 1e9; b.banc = -1;
        this.bancs.forEach((k, i) => {
          if (k.n <= 0) return;
          const pris = this.barques.some(o => o !== b && o.genre === 'peche' && o.banc === i && o.etat === 'sort');
          const c = Math.abs(k.x - b.x) + (pris ? 160 : 0) - k.lumiere * 220;
          if (c < mieux) { mieux = c; b.banc = i; }
        });
      }
      if (b.banc >= 0) {
        const k = this.bancs[b.banc];
        const d = k.x - b.x;
        voulu = borne(d * 1.6, -58, 58);
        if (Math.abs(d) < 42) {
          if (k.lumiere > 0.24) {
            b.vue += dt;
            if (b.vue > 1.15) {
              b.vue = 0; k.n--; b.cale++;
              this.evenement('prise', b.x, b.h);
              if (b.cale >= CALE) { b.etat = 'rentre'; b.t = 0; b.banc = -1; this.dire('plein', 8, b.x, b.h + 40, 'Cale pleine ! Au port !', 'bien', b); }
            }
          } else { b.vue = 0; this.dire('noir', 14, b.x, b.h + 40, 'On n’y voit goutte. Un peu de lune ?', 'neutre', b); }
        }
      }
    } else if (b.etat === 'rentre') {
      voulu = borne((b.port - b.x) * 1.6, -62, 62);
      if (Math.abs(b.port - b.x) < 9 || (b.x < b.port + 48 && prof < b.tirant && b.aSec > 0.6)) { b.etat = 'decharge'; b.t = 0; }
      else if (Math.abs(b.v) < 8 && b.t > 6 && mer.profondeur(b.x - 14) < b.tirant) this.dire('attendeau', 11, b.x, b.h + 40, 'De l’eau au port, par pitié !', 'neutre', b);
    } else if (b.etat === 'decharge') {
      if (b.t > 0.55 && b.cale > 0) { b.t = 0; b.cale--; this.evenement('caisse', b.x, b.h); this.exaucer('poissons', 1, b.x, b.h + 24); }
      if (b.cale <= 0) { b.etat = 'quai'; b.t = 0; }
    }
    if (Math.abs(voulu) > 4) b.dir = Math.sign(voulu);
    // Une barque prudente ne s'engage pas sur un fond qui la poserait.
    if (Math.abs(voulu) > 1 && mer.profondeur(b.x + Math.sign(voulu) * 16) < b.tirant * 0.9) voulu = 0;
    const flotte = this.naviguer(b, b.tirant, voulu, b.etat === 'quai' || b.etat === 'decharge' ? 0 : 0.42, dt);
    if (b.etat === 'quai' && flotte) b.x += (b.port - b.x) * Math.min(1, dt);
    if (!flotte && b.aSec > 3 && (b.etat === 'sort' || (b.etat === 'rentre' && b.x > b.port + 30))) this.dire('echoue' + b.id, 13, b.x, b.h + 40, 'Nous voilà plantés comme un poireau.', 'mal', b);
  }

  private vivreContrebande(b: Barque, dt: number) {
    const depart = b.cibleX;
    let voulu = 0;
    if (b.etat === 'cache') {
      const prete = !this.barques.some(o => o !== b && o.genre === 'contrebande' && o.etat === 'traverse' && Math.abs(o.x - b.x) < 60);
      if (b.t > 1.5 && prete && this.mer.profondeur(b.x) > b.tirant + 3) { b.etat = 'traverse'; b.t = 0; b.vue = 0; this.evenement('largue', b.x, b.h, 0.5); this.dire('chut', 7, b.x, b.h + 40, 'Chuuut… on y va.', 'neutre', b); }
      else if (b.t > 7) this.dire('cachesec', 17, b.x, b.h + 40, 'Il faudrait de l’eau. Et du noir.', 'neutre', b);
    } else if (b.etat === 'traverse') {
      voulu = -46;
      if (b.x < b.port + 40) voulu = borne((b.port - b.x) * 1.4, -46, 46);
      const vu = this.eclairage(b.x);
      if (vu > 0.26 && b.x > 330) {
        b.vue += dt * (0.6 + vu); this.douanier.alerte = Math.max(this.douanier.alerte, 0.4 + b.vue * 0.5);
        if (b.vue > 1.1) {
          b.etat = 'pince'; b.t = 0; b.vue = 0; this.douanier.alerte = 1.6;
          this.evenement('sifflet', this.douanier.x, 380);
          this.dire('sifflet', 1, this.douanier.x, 392, 'Halte ! Je vous vois !', 'mal');
          this.facher(REFLUX, 1, b.x, b.h);
        }
      } else b.vue = Math.max(0, b.vue - dt * 0.7);
      if (Math.abs(b.x - b.port) < 12 || (b.x < b.port + 48 && b.aSec > 0.6)) { b.etat = 'livre'; b.t = 0; this.exaucer('chocolat', 1, b.x, b.h + 24); this.evenement('caisse', b.x, b.h); this.dire('livre', 4, b.x, b.h + 40, 'Chocolat livré. Vous n’avez rien vu.', 'bien', b); }
    } else if (b.etat === 'pince') {
      voulu = 74;
      if (b.x > depart - 14 || b.t > 14) { b.etat = 'cache'; b.t = 0; }
    }
    if (Math.abs(voulu) > 1 && this.mer.profondeur(b.x + Math.sign(voulu) * 14) < b.tirant * 0.9) voulu = 0;
    if (Math.abs(voulu) > 4) b.dir = Math.sign(voulu);
    this.naviguer(b, b.tirant, voulu, b.etat === 'cache' || b.etat === 'livre' ? 0 : 0.42, dt);
  }

  private vivrePerdue(b: Barque, dt: number) {
    if (b.etat === 'sauve') { this.naviguer(b, b.tirant, 0, 0, dt); return; }
    const lumiere = this.eclairage(b.x);
    b.vue += ((lumiere > 0.2 ? 1 : 0) - b.vue) * Math.min(1, dt * 3);
    const vite = b.genre === 'caisse' ? 34 : 44;
    let voulu = b.vue > 0.5 ? borne((b.port - b.x) * 1.4, -vite, vite) : 0;
    if (b.vue < 0.4 && b.t > 3) this.dire('perdu' + (b.genre === 'caisse' ? 'F' : ''), 9, b.x, b.h + 40, b.genre === 'caisse' ? 'Un réverbère ! Mon royaume pour un réverbère !' : 'De la lumière ! Où est la côte ?', 'neutre', b);
    if (Math.abs(voulu) > 1 && this.mer.profondeur(b.x + Math.sign(voulu) * 14) < b.tirant * 0.9) { voulu = 0; this.dire('fond', 9, b.x, b.h + 40, 'Il manque un pied d’eau !', 'neutre', b); }
    if (Math.abs(voulu) > 4) b.dir = Math.sign(voulu);
    this.naviguer(b, b.tirant, voulu, 0.3, dt);
    if (Math.abs(b.x - b.port) < 12 || (Math.abs(b.x - b.port) < 40 && b.aSec > 0.8)) {
      b.etat = 'sauve'; this.exaucer('sauvetage', 1, b.x, b.h + 24);
      this.dire('sauve' + b.id, 0, b.x, b.h + 40, b.genre === 'caisse' ? 'Madame, je retire tout ce que j’ai dit de vous.' : 'Merci, là-haut !', 'bien', b);
    }
  }

  // ---------------------------------------------------------------- gens à pied

  private marcher(p: Personne, cible: number, vitesse: number, dt: number): boolean {
    const d = cible - p.x;
    if (Math.abs(d) < 2.5) { p.vitesse = 0; return true; }
    const prof = this.mer.profondeur(p.x);
    const v = vitesse * p.allure * (prof > 5 ? 0.62 : 1);
    p.dir = Math.sign(d);
    p.x += p.dir * Math.min(Math.abs(d), v * dt);
    p.vitesse = v; p.pas += v * dt * 0.16;
    return false;
  }

  private vivrePersonne(p: Personne, dt: number) {
    const mer = this.mer;
    p.t += dt;
    const prof = this.mouillure(p.x);
    if (p.etat === 'bouee') {
      const cote = p.village === FLUX && p.metier !== 'sonneur' ? -1 : p.metier === 'sonneur' ? -1 : 1;
      p.x = borne(p.x + (mer.courantEn(p.x) * 0.55 + cote * 26) * dt, 150, 1200);
      p.h += (mer.surface(p.x) - 13 - p.h) * Math.min(1, dt * 8);
      p.vitesse = 0;
      if (prof < 9) { p.etat = 'trempe'; p.t = 0; }
      return;
    }
    if (p.etat === 'ilot') { p.vitesse = 0; return; }
    p.h += (this.solMarche(p.x) - p.h) * Math.min(1, dt * 16);
    if (prof > 19) {
      p.etat = 'bouee'; p.t = 0;
      if (p.panier) p.panier = 0;
      this.evenement('plouf', p.x, mer.surface(p.x));
      const mots = p.metier === 'cueilleur' ? ['Glou !', 'Mon panier !', 'Merci bien, la Lune !', 'J’avais mes souliers neufs !'] : ['Glou !', 'Vous pouviez prévenir !'];
      this.dire('glou', 0.5, p.x, mer.surface(p.x) + 30, mots[Math.floor(this.alea() * mots.length)], 'mal', p);
      this.facher(p.village, 0.5, p.x, p.h + 30);
      return;
    }
    if (p.etat === 'trempe') { if (this.marcher(p, p.maison, 46, dt)) { p.etat = 'attend'; p.t = -1.5; } return; }
    // Quand le quai prend l'eau, on attend sur la terrasse, au sec.
    if (p.etat === 'attend' && (prof > 3 || (p.t < 0 && Math.abs(p.x - p.maison) > 4))) {
      const haut = p.x < 640 ? 100 - (p.id % 4) * 13 : 1240 + (p.id % 3) * 11;
      if (prof > 3) p.t = -2.2;
      this.marcher(p, prof > 3 || mer.profondeur(p.maison) > 2 ? haut : p.maison, 80, dt);
      return;
    }
    if (p.metier === 'cueilleur') this.vivreCueilleur(p, dt);
    else if (p.metier === 'sonneur') this.vivreSonneur(p, dt);
    else this.vivreInvite(p, dt);
  }

  private danger(p: Personne): boolean {
    const mer = this.mer;
    if (mer.profondeur(p.x) > 6) return true;
    for (let d = 14; d <= 84; d += 14) if (mer.profondeur(p.x - d) > 9 && mer.courantEn(p.x - d) > 14 + d * 0.35) return true;
    return false;
  }

  private vivreCueilleur(p: Personne, dt: number) {
    const lacher = () => { if (p.cible >= 0 && this.coques[p.cible].prise === p.id) this.coques[p.cible].prise = 0; p.cible = -1; };
    if (p.etat === 'fuit') { lacher(); if (this.marcher(p, p.maison, 88, dt)) { p.etat = 'attend'; p.t = -2; } return; }
    if ((p.etat === 'va' || p.etat === 'creuse') && this.danger(p)) {
      lacher(); p.etat = 'rentre'; p.t = 0;
      this.evenement('alerte', p.x, p.h + 40);
      this.dire('monte', 8, p.x, p.h + 46, 'Elle monte ! Filons !', 'neutre', p);
    }
    if (p.etat === 'attend') {
      p.vitesse = 0;
      if (p.t < 0.5) return;
      if (this.leon && this.leon.loup > 0) return;
      const c = this.choisirCoque(p);
      if (c >= 0) { p.cible = c; this.coques[c].prise = p.id; p.etat = 'va'; p.t = 0; }
      else { p.t = 0; if (this.coques.every(k => !k.pret)) this.dire('vide', 20, p.x, p.h + 46, 'Plus une coque. Il faut recouvrir le sable.', 'neutre', p); else if (this.temps > 6) this.dire('mouille', 24, p.x, p.h + 46, 'Trop d’eau pour descendre.', 'neutre', p); }
    } else if (p.etat === 'va') {
      if (this.marcher(p, this.coques[p.cible].x, 58, dt)) { p.etat = 'creuse'; p.t = 0; }
    } else if (p.etat === 'creuse') {
      p.vitesse = 0;
      if (p.t > 0.95) {
        const c = this.coques[p.cible]; c.pret = false; c.mouille = 0; c.prise = 0; p.cible = -1; p.panier++;
        this.evenement('coque', p.x, p.h + 8);
        const suite = p.panier < 3 ? this.choisirCoque(p) : -1;
        if (suite >= 0) { p.cible = suite; this.coques[suite].prise = p.id; p.etat = 'va'; } else p.etat = 'rentre';
        p.t = 0;
      }
    } else if (p.etat === 'rentre') {
      if (this.marcher(p, p.maison, this.danger(p) ? 84 : 52, dt)) {
        if (p.panier) { this.exaucer('coques', p.panier, p.x, p.h + 40); this.evenement('panier', p.x, p.h); }
        p.panier = 0; p.etat = 'attend'; p.t = 0;
      }
    }
  }

  private choisirCoque(p: Personne): number {
    let mieux = 1e9, qui = -1;
    this.coques.forEach((c, i) => {
      if (!c.pret || c.prise || c.sec < 1.2) return;
      // Le chemin doit être sec lui aussi, avec un peu de marge côté large.
      if (this.mer.profondeur(c.x - 10) > 12) return;
      const d = Math.abs(c.x - p.x);
      if (d < mieux) { mieux = d; qui = i; }
    });
    return qui;
  }

  private vivreSonneur(p: Personne, dt: number) {
    const c = this.cloche!;
    if (this.temps < 3.5) return;
    if (c.sauvee) { this.marcher(p, p.maison, 46, dt); return; }
    const rang = [-35, -23, -11, 11][p.id % 4];
    const cible = c.x + rang;
    const mer = this.mer;
    // Ils avancent au sec, s'arrêtent au bord de l'eau, reculent quand elle revient.
    const versCloche = Math.sign(cible - p.x);
    let vague = this.mouillure(p.x) > 7;
    for (let d = 14; d <= 98; d += 14) if (this.mouillure(p.x + d) > 9 && mer.courantEn(p.x + d) < -16 - d * 0.35) vague = true;
    if (vague && !c.portee) { p.etat = 'recule'; p.t = -0.8; this.marcher(p, Math.max(p.maison, p.x - 60), 86, dt); return; }
    if (p.etat === 'recule' && p.t < 0) { p.vitesse = 0; return; }
    if (c.portee) {
      p.etat = 'porte'; p.x += borne(cible - p.x, -60 * dt, 60 * dt); p.dir = -1; p.vitesse = 20; p.pas += dt * 4; return;
    }
    if (Math.abs(cible - p.x) < 4) { p.etat = 'pres'; p.vitesse = 0; p.dir = c.x > p.x ? 1 : -1; return; }
    let bloque = false;
    for (let d = 8; d <= Math.min(30, Math.abs(cible - p.x) + 6); d += 11) if (this.mouillure(p.x + versCloche * d) > 5) bloque = true;
    if (bloque) { p.etat = 'bord'; p.vitesse = 0; return; }
    p.etat = 'va'; this.marcher(p, cible, 60, dt);
  }

  private vivreCloche(dt: number) {
    const c = this.cloche!;
    if (c.sauvee) return;
    const autour = this.personnes.filter(p => p.metier === 'sonneur' && p.etat !== 'bouee' && p.etat !== 'trempe' && Math.abs(p.x - c.x) < 46);
    const eau = this.mouillure(c.x);
    if (!c.portee) {
      c.h += (this.solMarche(c.x) - c.h) * Math.min(1, dt * 8);
      if (autour.filter(p => p.etat === 'pres').length >= 3 && eau < 6) { c.portee = true; this.evenement('cloche', c.x, c.h, 0.5); this.dire('hisse', 4, c.x, c.h + 60, 'Ho ! Hisse !', 'bien', c); }
    } else {
      if (autour.length < 3 || eau > 11) { c.portee = false; this.evenement('cloche', c.x, c.h, 0.25); this.dire('lache', 3, c.x, c.h + 60, 'On la lâche !', 'mal', c); return; }
      c.x -= 21 * dt;
      c.h += (this.solMarche(c.x) + 15 - c.h) * Math.min(1, dt * 8);
      if (c.x < 214) { c.sauvee = true; c.portee = false; c.h = this.solMarche(c.x); this.exaucer('cloche', 1, c.x, c.h + 40); this.evenement('cloche', c.x, c.h, 1); }
    }
  }

  private vivreInvite(p: Personne, dt: number) {
    const mer = this.mer;
    const but = 752;
    if (mer.profondeur(p.x) > 6) { p.etat = 'recule'; this.marcher(p, Math.min(p.maison, p.x + 60), 78, dt); return; }
    if (p.etat === 'attend' && p.t < 2) return;
    let bloque = false;
    for (let d = 8; d <= 34; d += 13) if (p.x - d > but - 6 && mer.profondeur(p.x - d) > 4) bloque = true;
    if (bloque) { p.etat = 'bord'; p.vitesse = 0; if (p.metier === 'marie') this.dire('bord', 14, p.x, p.h + 46, 'Colin ne sait pas nager…', 'neutre', p); return; }
    p.etat = 'va';
    if (this.marcher(p, but, 56, dt)) {
      p.etat = 'ilot'; this.autel.invites++;
      this.exaucer('invites', 1, p.x, p.h + 40);
      p.x = X_ILOT + 6 + this.autel.invites * 10; p.h = SOL_ILOT;
    }
  }

  private vivreBarqueNoce(b: Barque, dt: number) {
    const but = 618;
    let voulu = 0;
    if (b.etat === 'quai') {
      if (b.t > 1.5 && this.mer.profondeur(b.x) > b.tirant + 3) { b.etat = 'vogue'; b.t = 0; this.evenement('largue', b.x, b.h); this.dire('vogue', 3, b.x, b.h + 46, 'Vogue la mariée !', 'bien', b); }
      else if (b.t > 6) this.dire('noceSec', 14, b.x, b.h + 46, 'Ma barque est à sec. Comme ma patience.', 'neutre', b);
    } else if (b.etat === 'vogue') {
      voulu = borne((but - b.x) * 1.2, -40, 40);
      if (Math.abs(b.x - but) < 12) { b.etat = 'amarre'; this.autel.mariee = true; this.exaucer('mariee', 1, b.x, b.h + 40); }
      if (b.aSec > 3) this.dire('noceBloc', 9, b.x, b.h + 46, 'Ma robe est dans la vase !', 'mal', b);
    }
    if (Math.abs(voulu) > 1 && this.mer.profondeur(b.x + Math.sign(voulu) * 16) < b.tirant * 0.9) voulu = 0;
    this.naviguer(b, b.tirant, voulu, b.etat === 'vogue' ? 0.25 : 0, dt);
    if (b.etat === 'amarre') b.x += (but - b.x) * Math.min(1, dt * 2);
  }

  private vivreNoce(dt: number) {
    const v = this.voeux.find(q => q.id === 'benediction');
    if (!v) return;
    if (!v.actif && this.voeux.every(q => q === v || q.fait >= q.besoin)) { v.actif = true; v.joie = 1.6; this.evenement('cloche', X_ILOT, 400, 1); this.dire('oui', 0, X_ILOT, 420, 'Il ne manque plus que vous, là-haut.', 'bien'); }
    if (v.actif && v.fait < v.besoin) {
      const noye = this.mer.surface(X_ILOT) > SOL_ILOT + 3;
      if (noye) this.dire('noye', 6, X_ILOT, 420, 'Plus haut ! On prend l’eau !', 'mal');
      else if (this.eclairage(X_ILOT) > 0.42) { this.autel.benediction += dt; this.exaucer('benediction', dt, X_ILOT, 420); }
      else this.dire('sombre', 9, X_ILOT, 420, 'Un peu de lumière, Madame ?', 'neutre');
    }
  }

  // ---------------------------------------------------------------- bêtes et amours

  private vivreBaleine(dt: number) {
    const b = this.baleine!, mer = this.mer, l = this.lune;
    b.t += dt;
    let voulu = 0;
    const prof = mer.profondeur(b.x);
    if (b.etat === 'partie') { b.x -= 40 * dt; b.h += (70 - b.h) * dt * 0.7; return; }
    if (prof >= 44) {
      if (b.etat === 'echouee') { b.etat = 'nage'; this.evenement('baleine', b.x, b.h); this.dire('flotte', 5, b.x, b.h + 60, 'Mmmmmouuuh !', 'bien', b); }
      if (l.tour > 0.4) { const d = l.x - b.x; voulu = Math.abs(d) < 16 || this.eclairage(b.x) < 0.1 ? 0 : borne(d * 0.8, -40, 40); }
      if (Math.abs(voulu) > 4) b.dir = Math.sign(voulu);
    } else if (b.etat === 'nage') { b.etat = 'echouee'; b.t = 0; this.evenement('echoue', b.x, b.h); }
    if (Math.abs(voulu) > 1 && mer.profondeur(b.x + Math.sign(voulu) * 30) < 38) voulu = 0;
    this.naviguer(b, 44, voulu, 0.34, dt, 330, 1090);
    if (b.etat === 'echouee' && b.t > 7) { b.t = 0; this.evenement('souffle', b.x, b.h + 26); this.dire('baleine', 12, b.x, b.h + 60, 'Pfffff…', 'neutre', b); }
    if (b.x < 500 && prof > 80) { b.etat = 'partie'; this.exaucer('baleine', 1, b.x, b.h + 50); this.evenement('baleine', b.x, b.h); }
  }

  private vivreLeon(dt: number) {
    const l = this.leon!, mer = this.mer;
    const lum = this.eclairage(l.x);
    const prof = mer.profondeur(l.x);
    l.h += (mer.solEn(l.x) - l.h) * Math.min(1, dt * 14);
    if (l.froid > 0) {
      l.froid -= dt; const d = 1186 - l.x;
      if (Math.abs(d) > 3) { l.dir = Math.sign(d); l.x += l.dir * 60 * dt; l.pas += dt * 9; }
      return;
    }
    if (l.loup > 0) {
      l.loup -= dt;
      // Un loup trempé redevient boulanger sur-le-champ.
      if (prof > 9) { l.loup = 0; l.froid = 9; this.evenement('plouf', l.x, mer.surface(l.x)); this.dire('bain', 2, l.x, l.h + 46, 'Brrr ! Hein ? Où est mon fournil ?', 'neutre', l); return; }
      const proies = this.personnes.filter(p => p.metier === 'cueilleur' && p.x < 1132 && p.etat !== 'bouee');
      let cible = l.cible;
      if (proies.length) cible = proies.reduce((a, b) => (Math.abs(a.x - l.x) < Math.abs(b.x - l.x) ? a : b)).x;
      const d = cible - l.x;
      if (Math.abs(d) > 4) { l.dir = Math.sign(d); if (mer.profondeur(l.x + l.dir * 12) < 7) l.x += l.dir * 78 * dt; l.pas += dt * 13; }
      for (const p of proies) if (Math.abs(p.x - l.x) < 120 && p.etat !== 'fuit') { p.etat = 'fuit'; if (p.panier) { p.panier = 0; this.evenement('renverse', p.x, p.h); } this.dire('loup', 5, p.x, p.h + 46, 'Léon ! Couché !', 'mal', p); this.facher(REFLUX, 0.34, p.x, p.h + 40); }
      if (l.loup <= 0) { l.lumiere = 0; this.dire('fin', 3, l.x, l.h + 46, 'J’ai encore rêvé que j’étais velu.', 'neutre', l); }
      return;
    }
    l.lumiere = borne(l.lumiere + (lum > 0.3 ? dt * lum * 1.1 : -dt * 0.35), 0, 1);
    if (l.lumiere > 0.35 && lum > 0.3) this.dire('gratte', 6, l.x, l.h + 46, 'Ça me démange…', 'mal', l);
    if (l.lumiere >= 1) { l.loup = 7.5; l.fois++; this.evenement('hurle', l.x, l.h + 40); this.facher(REFLUX, 0.5, l.x, l.h + 40); this.dire('hurle', 0, l.x, l.h + 50, 'Aouuuuuh !', 'mal', l); return; }
    const d = l.cible - l.x;
    const devant = mer.profondeur(l.x + Math.sign(d) * 18) > 3;
    if (Math.abs(d) < 3 || devant) l.cible = l.dir < 0 ? 1186 : 990 + this.alea() * 60;
    else { l.dir = Math.sign(d); l.x += l.dir * 24 * dt; l.pas += dt * 3.6; }
  }

  private vivreAmoureux(dt: number) {
    const a = this.amoureux!;
    if (!this.veut('amoureux')) { a.eclaires = false; return; }
    a.mouilles = this.mer.surface(X_ILOT) > SOL_ILOT + 3;
    a.eclaires = !a.mouilles && this.eclairage(X_ILOT) > 0.34;
    if (a.mouilles) this.dire('pieds', 7, X_ILOT, 372, 'On a les pieds dans l’eau !', 'mal');
    else if (a.eclaires) { a.coeur += dt; this.exaucer('amoureux', dt, X_ILOT, 380); if (a.coeur > 1.3) { a.coeur = 0; this.evenement('coeur', X_ILOT, 368); } }
    else this.dire('romance', 15, X_ILOT, 372, 'Vous nous éclairez un peu ?', 'neutre');
  }

  // ---------------------------------------------------------------- humeur des villages

  private vivreVillages(dt: number) {
    const quais = [180, 1172], maisons = [88, 1210];
    for (const v of [FLUX, REFLUX] as const) {
      this.repit[v] = Math.max(0, this.repit[v] - dt);
      const eau = this.mer.profondeur(quais[v]);
      this.inondation[v] = borne(this.inondation[v] + (eau > 7 ? dt / 4.4 : -dt / 5), 0, 1);
      if (eau > 7) this.dire('cave' + v, 9, quais[v], 382, ['Mes tapis !', 'La cave ! Les confitures !'][v], 'mal');
      if (this.inondation[v] >= 1) { this.inondation[v] = 0; this.evenement('crue', quais[v], 360); this.facher(v, 1, quais[v], 380); }
      if (this.options.dormeurs === false) continue;
      const lum = this.eclairage(maisons[v]);
      const avant = this.eveil[v];
      this.eveil[v] = borne(avant + (lum > FENETRE_REVEIL ? dt / 4.2 : -dt / 7), 0, 1);
      if (avant < 0.3 && this.eveil[v] >= 0.3) this.evenement('volet', maisons[v], 450, v);
      if (this.eveil[v] > 0.3 && lum > FENETRE_REVEIL) this.dire('dodo' + v, 8, maisons[v], 500, ['Il y en a qui dorment !', 'Éteignez-moi ça !'][v], 'mal');
      if (this.eveil[v] >= 1) { this.eveil[v] = 0.25; this.evenement('insomnie', maisons[v], 480); this.facher(v, 1, maisons[v], 480); }
    }
  }

  // ---------------------------------------------------------------- nuit blanche (partie sans fin)

  private attenteVoeu = 0;
  private nuitBlanche(dt: number) {
    for (const v of this.voeux) if (v.fait >= v.besoin && v.joie <= 0) {
      // Un vœu exaucé repousse l'aube, et un réverbère s'éteint chez ceux qui l'ont fait.
      v.id = 'ok'; this.duree += Math.max(6, 13 - this.exauces * 0.25); this.evenement('temps', 640, 640);
      for (const q of [FLUX, REFLUX]) if (v.village === q || v.village === TOUS) this.reverberes[q] = Math.max(0, this.reverberes[q] - 1);
    }
    this.voeux = this.voeux.filter(v => v.id !== 'ok');
    this.attenteVoeu -= dt;
    const max = this.exauces < 3 ? 2 : 3;
    if (this.voeux.length >= max || this.attenteVoeu > 0) return;
    this.attenteVoeu = 5;
    const choix: [string, Village, string, string, number][] = [
      ['poissons', FLUX, 'Des poissons pour Flux', 'poissons', 4 + Math.min(4, this.exauces >> 2)],
      ['coques', REFLUX, 'Des coques pour Reflux', 'coques', 6 + Math.min(6, this.exauces >> 2)],
      ['amoureux', TOUS, 'Un clair de lune sur l’îlot', 'secondes', 8],
      ['chocolat', REFLUX, 'Passer du chocolat, dans le noir', 'livraisons', 2],
    ];
    const libres = choix.filter(c => !this.voeux.some(v => v.id === c[0]));
    const [id, village, texte, court, besoin] = libres[Math.floor(this.alea() * libres.length)];
    if (id === 'amoureux') this.amoureux ??= { coeur: 0, mouilles: false, eclaires: false };
    if (id === 'chocolat') { this.barques = this.barques.filter(b => b.genre !== 'contrebande' || b.etat !== 'livre'); for (let i = 0; i < 2; i++) { this.ajouterContrebandier(i); const b = this.barques[this.barques.length - 1]; b.port = 336 + i * 24; } }
    if (this.exauces >= 3 && !this.leon) this.ajouterLeon();
    if (this.exauces >= 5 && !this.nuages.length) for (let i = 0; i < 2; i++) this.nuages.push({ x: -150 - i * 500, y: 150 + i * 80, v: 15 + i * 5, l: 100 });
    this.voeux.push({ id, village, texte, court, besoin, fait: 0, actif: true, joie: 1 });
    this.evenement('demande', village === FLUX ? 180 : village === REFLUX ? 1170 : 690, 420);
  }
}
