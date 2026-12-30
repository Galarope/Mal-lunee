// Compose l'image : décor, mer, habitants, lumière, puis le bandeau d'informations.
import { DX, HAUTEUR, LARGEUR, N } from '../monde/mer';
import { Monde, REVERBERES, SOL_ILOT, X_ILOT, type Evenement, type Voeu } from '../monde/monde';
import type { Conseil } from '../monde/nuits';
import { type Ctx, figurine, grain, poser, polygone, rect, reglerOmbre, rond } from './papier';
import { REVERBERES_POS, dessinerCloche, etoile, fenetres, peindreCiel, peindreIlot, peindreReverbere, peindreSol } from './decor';
import { type Humeur, dessinerLune, RAYON } from './lune';
import * as M from './marionnettes';

const Y = (h: number) => HAUTEUR - h;
const LIMITE = 34; // hauteur du lambrequin

interface Particule { x: number; y: number; vx: number; vy: number; vie: number; duree: number; genre: 'goutte' | 'coeur' | 'etoile' | 'note' | 'souffle' | 'papier'; c: string; r: number }

export class Scene {
  ctx: Ctx;
  echelle = 1; ox = 0; oy = 0; l = 0; h = 0;
  private ciel!: HTMLCanvasElement; private ilot!: HTMLCanvasElement; private sol!: HTMLCanvasElement;
  private cadre!: HTMLCanvasElement;
  private lum = document.createElement('canvas'); private lctx: Ctx;
  private faisceau = document.createElement('canvas');
  private clef = '';
  particules: Particule[] = [];
  rideau = 1; rideauCible = 1;
  humeur: Humeur = { sourcils: 0.6, bouche: -0.6, paupieres: 0.25, regardX: 0, regardY: 0, etonnee: 0, miel: 0 };
  /** Humeur de fond, qui s'adoucit de nuit en nuit. */
  tendresse = 0;
  miel = 0;
  private emotion = 0; private etonnement = 0; private regard: { x: number; y: number; t: number } = { x: 640, y: 600, t: 0 };
  private secousse = 0;
  private allumage = [[0, 0, 0, 0], [0, 0, 0, 0]];
  private lisse = new Float32Array(N);
  phase = 0.2;
  montrerInfos = true;
  dosPossible = false;
  boutonDos = { x: 1196, y: 664, r: 40, survol: false };

  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.lum.width = 320; this.lum.height = 180; this.lctx = this.lum.getContext('2d')!;
    // Faisceau : une cloche de lumière en largeur, uniforme en hauteur.
    this.faisceau.width = 128; this.faisceau.height = 64; const f = this.faisceau.getContext('2d')!;
    const im = f.createImageData(128, 64);
    for (let x = 0; x < 128; x++) for (let y = 0; y < 64; y++) { const d = (x - 63.5) / 24, i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * Math.exp(-d * d / 2) * Math.min(1, y / 12) * (1 - Math.max(0, y - 54) / 14); }
    f.putImageData(im, 0, 0);
  }

  redimensionner(cloche: boolean, douane: boolean, rampe: boolean) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const l = Math.max(320, Math.round(innerWidth * dpr)), h = Math.max(200, Math.round(innerHeight * dpr));
    const clef = [l, h, cloche, douane, rampe].join();
    if (clef === this.clef) return; this.clef = clef;
    if (this.canvas.width !== l || this.canvas.height !== h) { this.canvas.width = l; this.canvas.height = h; }
    this.l = l; this.h = h;
    this.echelle = Math.min(l / LARGEUR, h / HAUTEUR); this.ox = (l - LARGEUR * this.echelle) / 2; this.oy = (h - HAUTEUR * this.echelle) / 2;
    document.documentElement.style.setProperty('--u', `${(this.echelle / dpr).toFixed(4)}px`);
    reglerOmbre(this.echelle);
    const feuille = (peindre: (c: Ctx) => void) => { const c = document.createElement('canvas'); c.width = Math.ceil(LARGEUR * this.echelle); c.height = Math.ceil(HAUTEUR * this.echelle); const x = c.getContext('2d')!; x.scale(this.echelle, this.echelle); peindre(x); return c; };
    this.ciel = feuille(peindreCiel); this.ilot = feuille(c => peindreIlot(c, cloche, douane)); this.sol = feuille(c => { peindreSol(c, rampe); REVERBERES_POS.forEach((v, i) => v.forEach(([x, hh]) => peindreReverbere(c, x, hh, i as 0 | 1))); });
    this.cadre = document.createElement('canvas'); this.cadre.width = l; this.cadre.height = h; this.peindreCadre(this.cadre.getContext('2d')!);
  }

  versMonde(px: number, py: number): [number, number] {
    const r = this.canvas.getBoundingClientRect(); const k = this.canvas.width / r.width;
    return [((px - r.left) * k - this.ox) / this.echelle, ((py - r.top) * k - this.oy) / this.echelle];
  }

  // ------------------------------------------------------------------ événements

  reagir(e: Evenement, m: Monde) {
    const y = Y(e.h);
    const gerbe = (genre: Particule['genre'], n: number, c: string[], v: number, haut: number) => { for (let i = 0; i < n; i++) this.particules.push({ x: e.x + (Math.random() - 0.5) * 14, y, vx: (Math.random() - 0.5) * v, vy: -haut * (0.5 + Math.random() * 0.7), vie: 0, duree: 0.9 + Math.random() * 0.8, genre, c: c[i % c.length], r: 2 + Math.random() * 3 }); };
    const regarder = () => { this.regard = { x: e.x, y, t: 1.8 }; };
    switch (e.type) {
      case 'plouf': gerbe('goutte', 14, ['#d7eef0', '#8fc4cf'], 130, 170); this.etonnement = 1; regarder(); break;
      case 'gain': gerbe('etoile', 3, ['#ffe9a8'], 60, 90); break;
      case 'voeu': gerbe('etoile', 16, ['#ffe9a8', '#fff8e0', '#f0a86a'], 190, 200); this.emotion = 1; regarder(); break;
      case 'coeur': gerbe('coeur', 2, ['#e0647a'], 40, 50); break;
      case 'coque': case 'prise': gerbe('goutte', 4, ['#d7eef0'], 60, 90); break;
      case 'reverbere': this.emotion = -1; regarder(); this.secousse = 0.5; break;
      case 'ronchon': this.emotion = Math.min(this.emotion, -0.5); break;
      case 'hurle': this.etonnement = 1; regarder(); break;
      case 'souffle': case 'baleine': gerbe('souffle', 12, ['#e8f4f2'], 50, 150); regarder(); break;
      case 'eclair': this.secousse = 0.6; break;
      case 'cloche': gerbe('note', 5, ['#ffe9a8'], 90, 110); regarder(); break;
      case 'victoire': this.emotion = 1.4; for (let i = 0; i < 70; i++) this.particules.push({ x: Math.random() * LARGEUR, y: 40 + Math.random() * 60, vx: (Math.random() - 0.5) * 50, vy: 20 + Math.random() * 60, vie: 0, duree: 3 + Math.random() * 2, genre: 'papier', c: ['#ffe9a8', '#d5503f', '#4d86c4', '#f3e6cd'][i % 4], r: 3 + Math.random() * 3 }); break;
      case 'sifflet': this.etonnement = 0.8; break;
    }
    void m;
  }

  // ------------------------------------------------------------------ image

  dessiner(m: Monde, t: number, dt: number, conseil: Conseil | null, tenue: boolean) {
    const ctx = this.ctx, e = this.echelle;
    const visee = this.rideauCible; this.rideau += (visee - this.rideau) * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(visee - this.rideau) < 0.002) this.rideau = visee;
    this.secousse = Math.max(0, this.secousse - dt * 1.6);
    const sx = this.secousse * Math.sin(t * 47) * 3, sy = this.secousse * Math.cos(t * 39) * 2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1a1526'; ctx.fillRect(0, 0, this.l, this.h);
    ctx.save(); ctx.beginPath(); ctx.rect(this.ox, this.oy, LARGEUR * e, HAUTEUR * e); ctx.clip();
    ctx.setTransform(e, 0, 0, e, this.ox + sx * e, this.oy + sy * e);

    ctx.drawImage(this.ciel, 0, 0, LARGEUR, HAUTEUR);
    this.etoilesFilantes(ctx, t);
    this.dessinerLune(ctx, m, t, dt, tenue);
    for (const n of m.nuages) this.nuage(ctx, n.x, n.y, n.l, m.orage);
    ctx.drawImage(this.ilot, 0, 0, LARGEUR, HAUTEUR);
    this.gensIlot(ctx, m, t);
    this.vagueFond(ctx, m, t);
    ctx.drawImage(this.sol, 0, 0, LARGEUR, HAUTEUR);
    this.volets(ctx, m, t);

    for (const c of m.coques) if (c.pret) M.coque(ctx, c.x, Y(m.mer.solEn(c.x)), t); else { ctx.fillStyle = 'rgba(90,60,60,.35)'; ctx.beginPath(); ctx.ellipse(c.x, Y(m.mer.solEn(c.x)) - 1, 5, 1.8, 0, 0, 7); ctx.fill(); }
    for (const b of m.bancs) this.banc(ctx, b, t);
    for (const b of m.barques) M.barque(ctx, b, t);
    if (m.baleine && m.baleine.h > 60) M.baleine(ctx, m.baleine, t);
    if (m.leon) M.leon(ctx, m.leon, t);
    for (const p of m.personnes) if (p.etat !== 'ilot') M.gens(ctx, p, t, m.cloche);
    if (m.cloche && !(m.cloche.sauvee && m.options.clocheAuClocher)) dessinerCloche(ctx, m.cloche.x, Y(m.cloche.h), 1.25, m.cloche.portee ? Math.sin(t * 5) * 0.08 : m.cloche.sauvee ? 0 : 0.34);
    this.mer(ctx, m, t);
    this.lumiere(ctx, m, t, dt);
    this.jouerParticules(ctx, dt);
    this.eclat(ctx, m, t);
    // Deux bulles qui se rejoignent : la plus ancienne se tait.
    for (const a of m.bulles) for (const b of m.bulles) if (a.vie > b.vie && Math.abs((a.suit?.x ?? a.x) - (b.suit?.x ?? b.x)) < 150) a.duree = Math.min(a.duree, a.vie + 0.12);
    for (const b of m.bulles) this.bulle(ctx, b);
    if (this.montrerInfos) { this.lambrequin(ctx, m, t); if (conseil) this.conseil(ctx, conseil, t, m); if (this.dosPossible) this.dessinerBoutonDos(ctx, m); }
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.cadre, 0, 0);
    this.dessinerRideau(ctx, t);
  }

  private dessinerLune(ctx: Ctx, m: Monde, t: number, dt: number, tenue: boolean) {
    const l = m.lune, h = this.humeur;
    this.emotion *= Math.exp(-dt * 0.45); this.etonnement = Math.max(0, this.etonnement - dt * 1.1); this.regard.t -= dt;
    let rx = 640, ry = 560;
    if (this.regard.t > 0) { rx = this.regard.x; ry = this.regard.y; } else { const b = m.baleine ?? m.barques.find(q => q.etat !== 'quai' && q.etat !== 'sauve' && q.etat !== 'livre') ?? m.personnes.find(p => p.etat !== 'attend' && p.etat !== 'ilot'); if (b) { rx = b.x; ry = Y(b.h); } }
    const d = Math.hypot(rx - l.x, ry - l.y) || 1, k = 1 - Math.exp(-dt * 7);
    h.regardX += ((rx - l.x) / d - h.regardX) * k; h.regardY += ((ry - l.y) / d - h.regardY) * k;
    const fond = this.tendresse * 1.7 - 0.85, joie = Math.max(-1, Math.min(1, fond + this.emotion * 1.3));
    h.bouche += (joie - h.bouche) * k; h.sourcils += (Math.max(-0.4, -joie * 0.9) - h.sourcils) * k;
    h.paupieres += ((tenue ? 0.05 : 0.3 - this.tendresse * 0.16) - h.paupieres) * k; h.etonnee += (this.etonnement - h.etonnee) * k; h.miel = this.miel;
    // Halo de papier calque, qui dit la force de l'attraction.
    if (l.tour > 0) { ctx.save(); const v = m.voile(); for (let i = 3; i > 0; i--) { ctx.globalAlpha = (0.05 + m.proximite * 0.05) * l.tour * v; ctx.fillStyle = this.miel > 0.3 ? '#ffd27a' : '#fff3cf'; ctx.beginPath(); ctx.arc(l.x, l.y, RAYON + 8 + i * (9 + m.proximite * 12) + Math.sin(t * 1.6 + i) * 2, 0, 7); ctx.fill(); } ctx.restore(); }
    else { ctx.save(); ctx.strokeStyle = 'rgba(20,24,60,.35)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const r = RAYON + 10 + ((t * 26 + i * 22) % 66); ctx.globalAlpha = (1 - (r - RAYON - 10) / 66) * -l.tour * (0.35 + m.proximite * 0.6); ctx.beginPath(); ctx.arc(l.x, l.y, r, 0.15, Math.PI - 0.15); ctx.stroke(); } ctx.restore(); }
    dessinerLune(ctx, l.x, l.y + Math.sin(t * 0.9) * 1.5, l.tour, 0.94 + m.proximite * 0.24, this.phase, h, t, Math.max(-0.3, Math.min(0.3, l.vx * 0.00042)));
  }

  private etoilesFilantes(ctx: Ctx, t: number) {
    // Quelques étoiles scintillent, suspendues à leur fil.
    const p: [number, number, number][] = [[210, 96, 7], [372, 142, 5.5], [905, 88, 6.5], [1080, 150, 6], [1180, 78, 5], [560, 82, 4.8]];
    for (const [x, y, r] of p) { const b = Math.sin(t * 0.8 + x) * 2.4; ctx.strokeStyle = 'rgba(243,230,205,.22)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + b, y - r); ctx.stroke(); ctx.fillStyle = `rgba(255,240,196,${0.75 + Math.sin(t * 2.3 + x) * 0.25})`; etoile(ctx, x + b, y, r); }
  }

  private nuage(ctx: Ctx, x: number, y: number, l: number, orage: number) {
    const p = new Path2D(); const k = l / 92;
    p.moveTo(x - 92 * k, y + 26 * k); p.bezierCurveTo(x - 118 * k, y + 2 * k, x - 84 * k, y - 20 * k, x - 62 * k, y - 10 * k); p.bezierCurveTo(x - 54 * k, y - 46 * k, x - 4 * k, y - 50 * k, x + 8 * k, y - 20 * k); p.bezierCurveTo(x + 32 * k, y - 44 * k, x + 72 * k, y - 28 * k, x + 64 * k, y - 4 * k); p.bezierCurveTo(x + 106 * k, y - 10 * k, x + 112 * k, y + 22 * k, x + 88 * k, y + 26 * k); p.closePath();
    ctx.strokeStyle = 'rgba(243,230,205,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 34 * k, 0); ctx.lineTo(x - 34 * k, y - 28 * k); ctx.moveTo(x + 42 * k, 0); ctx.lineTo(x + 42 * k, y - 26 * k); ctx.stroke();
    poser(ctx, p, orage ? '#66718f' : '#a7b2c4', { ombre: 7, matiere: 'washi', lisere: 'rgba(255,246,225,.7)', epais: 1.4 });
  }

  private gensIlot(ctx: Ctx, m: Monde, t: number) {
    const s = Y(SOL_ILOT);
    if (m.options.contrebande || m.barques.some(b => b.genre === 'contrebande')) { const b = m.barques.find(q => q.etat === 'traverse'); M.douanier(ctx, 712, s, b ? b.x : 640 + Math.sin(t * 0.4) * 500, m.douanier.alerte); }
    if (m.amoureux) {
      const b = m.amoureux.eclaires ? Math.sin(t * 1.8) * 0.05 : 0;
      ctx.save(); ctx.translate(695, s); ctx.rotate(b); M.habitant(ctx, { x: -6, y: 0, dir: 1, pas: 0, marche: false, genre: 1 }); M.habitant(ctx, { x: 8, y: 0, dir: -1, pas: 0, marche: false, genre: 2 }); ctx.restore();
    }
    if (m.options.noce) {
      const fete = this.miel > 0.2;
      if (m.autel.mariee) for (const [i, dx] of [0, 11, -10].entries()) M.habitant(ctx, { x: X_ILOT - 14 + dx - (i ? 12 : 0), y: s, dir: 1, pas: t * 5 + i, marche: false, geste: fete ? 'danse' : undefined, genre: i === 0 ? 1 : i === 1 ? 0 : 1, voile: i === 0 });
      for (const p of m.personnes) if (p.etat === 'ilot') M.habitant(ctx, { x: p.x, y: s, dir: -1, pas: t * 5 + p.id, marche: false, geste: fete ? 'danse' : undefined, genre: p.metier === 'marie' ? 2 : 2 + (p.id % 3), couronne: p.metier === 'marie' });
    }
  }

  private banc(ctx: Ctx, b: { x: number; h: number; n: number; phase: number; lumiere: number }, t: number) {
    for (let i = 0; i < b.n; i++) {
      const a = t * 0.9 + i * 1.256 + b.phase * 0.05, dir = Math.cos(a + 1.57) > 0 ? 1 : -1;
      const c = b.lumiere > 0.24 ? '#f0c869' : '#9fb9bf';
      M.poisson(ctx, b.x + Math.cos(a) * 25, Y(b.h) + Math.sin(a * 1.3 + i) * 11, 0.72, Math.sin(a * 2) * 0.12, c, dir);
    }
  }

  // ------------------------------------------------------------------ la mer de papier

  private surfaceLissee(m: Monde) {
    const { sol, eau } = m.mer, s = this.lisse;
    for (let i = 0; i < N; i++) s[i] = sol[i] + eau[i];
    for (let k = 0; k < 2; k++) for (let i = 1; i < N - 1; i++) if (eau[i] > 2 && eau[i - 1] > 2 && eau[i + 1] > 2) s[i] = (s[i - 1] + 2 * s[i] + s[i + 1]) / 4;
  }

  private bande(m: Monde, t: number, dec: number, amp: number, pas: number, vit: number): Path2D {
    // Crêtes en écailles, comme les vagues mécaniques des vieux théâtres.
    const p = new Path2D(), s = this.lisse; let ouvert = false; let x0 = 0;
    const niveau = (x: number) => { const f = Math.min(N - 1.01, Math.max(0, x / DX - 0.5)), i = f | 0; return s[i] + (s[i + 1] - s[i]) * (f - i); };
    for (let x = 0; x <= LARGEUR; x += 4) {
      const prof = m.mer.profondeur(x), mouille = prof > 1.2;
      const u = ((x + t * vit) / pas) % 1, ec = Math.abs(((u + 1) % 1) - 0.5) * 2;
      const y = Y(niveau(x) + dec * Math.min(1, prof / 30)) + (1 - Math.sqrt(1 - ec * ec * 0.98)) * amp * Math.min(1, prof / 26) * -1;
      if (mouille && !ouvert) { p.moveTo(x, Y(m.mer.solEn(x))); p.lineTo(x, y); ouvert = true; x0 = x; }
      else if (mouille) p.lineTo(x, y);
      if (ouvert && (!mouille || x >= LARGEUR)) { for (let q = x; q >= x0; q -= 4) p.lineTo(q, Y(m.mer.solEn(q)) + 1.5); p.closePath(); ouvert = false; }
    }
    return p;
  }

  private vagueFond(ctx: Ctx, m: Monde, t: number) {
    this.surfaceLissee(m);
    const p = this.bande(m, t, 15, 8, 58, -13);
    poser(ctx, p, m.orage ? '#3d5b78' : '#3f7391', { ombre: 6, matiere: 'washi', lisere: 'rgba(240,248,240,.4)' });
    const q = this.bande(m, t, 7, 7, 46, 10);
    poser(ctx, q, m.orage ? '#47708a' : '#4e93a6', { ombre: 4, matiere: 'washi', lisere: 'rgba(240,248,240,.45)' });
  }

  private mer(ctx: Ctx, m: Monde, t: number) {
    const p = this.bande(m, t, 0, 5, 34, 18);
    const g = ctx.createLinearGradient(0, 380, 0, 620);
    if (m.orage) { g.addColorStop(0, 'rgba(82,128,148,.80)'); g.addColorStop(1, 'rgba(34,60,96,.72)'); }
    else { g.addColorStop(0, 'rgba(99,178,180,.74)'); g.addColorStop(0.45, 'rgba(58,136,156,.66)'); g.addColorStop(1, 'rgba(33,78,124,.62)'); }
    ctx.save(); ctx.shadowColor = 'rgba(8,14,40,.4)'; ctx.shadowBlur = 8 * this.echelle; ctx.shadowOffsetY = -3 * this.echelle; ctx.fillStyle = g; ctx.fill(p); ctx.restore();
    grain(ctx, p, 'washi', 0.55);
    ctx.save(); ctx.clip(p);
    // Écume là où ça court, reflets là où la Lune regarde.
    const s = this.lisse; ctx.lineCap = 'round';
    for (let i = 2; i < N - 2; i += 2) {
      if (m.mer.eau[i] < 2) continue; const v = Math.abs(m.mer.courant[i]); const x = (i + 0.5) * DX;
      if (v > 34) { ctx.strokeStyle = `rgba(247,250,240,${Math.min(0.75, (v - 34) / 130)})`; ctx.lineWidth = 2.2; ctx.beginPath(); const y = Y(s[i]) + 4 + Math.sin(i * 1.7 + t * 9) * 2.4; ctx.moveTo(x - 4, y); ctx.lineTo(x + 5, y); ctx.stroke(); }
    }
    const l = m.lune;
    if (l.tour > 0.05) {
      const k = m.eclairage(l.x);
      for (let j = 0; j < 15; j++) {
        const y = Y(m.mer.surface(l.x)) + 7 + j * 9, w = (26 + j * 5) * (0.7 + 0.3 * Math.sin(t * 2.2 + j * 1.9));
        const x = l.x + Math.sin(t * 1.3 + j * 2.3) * (4 + j * 1.6);
        ctx.strokeStyle = `rgba(255,${this.miel > 0.3 ? '206,120' : '244,205'},${k * (0.8 - j * 0.047)})`; ctx.lineWidth = 3.4 - j * 0.12; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(250,250,238,.8)'; ctx.lineWidth = 1.8; ctx.beginPath(); let en = false;
    for (let x = 0; x <= LARGEUR; x += 4) { const prof = m.mer.profondeur(x); if (prof < 1.2) { en = false; continue; } const u = ((x + t * 18) / 34) % 1, ec = Math.abs(u - 0.5) * 2; const i = Math.min(N - 1, (x / DX) | 0); const y = Y(s[i]) - (1 - Math.sqrt(1 - ec * ec * 0.98)) * 5 * Math.min(1, prof / 26); if (en) ctx.lineTo(x, y); else { ctx.moveTo(x, y); en = true; } }
    ctx.stroke();
  }

  // ------------------------------------------------------------------ lumière

  private lumiere(ctx: Ctx, m: Monde, t: number, dt: number) {
    const c = this.lctx, l = m.lune, k = 320 / LARGEUR;
    const reste = Math.max(0, 1 - (m.duree - m.temps) / 22), or = this.miel;
    const mel = (a: number, b: number, q: number) => a + (b - a) * q;
    let r = 112, v = 126, b = 182;
    if (m.orage) { r = 94; v = 108; b = 152; }
    r = mel(mel(r, 176, reste), 190, or * 0.7); v = mel(mel(v, 140, reste), 148, or * 0.7); b = mel(mel(b, 158, reste), 140, or * 0.7);
    const e = m.eclair > 0 ? m.eclair * (0.6 + 0.4 * Math.sin(t * 60)) * 100 : 0;
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = `rgb(${r + e | 0},${v + e | 0},${b + e | 0})`; c.fillRect(0, 0, 320, 180);
    c.globalCompositeOperation = 'lighter';
    const voile = m.voile();
    if (l.tour > 0) {
      const large = (128 + (92 - 128) * m.proximite), force = l.tour * (0.5 + 0.5 * m.proximite) * voile;
      const im = c; im.globalAlpha = Math.min(1, force * 0.95);
      // Le faisceau, teinté : ce qu'il touche est exactement ce qui est éclairé dans la simulation.
      im.drawImage(this.teinte(), (l.x - large * 2.65) * k, (l.y - 6) * k, large * 5.3 * k, (HAUTEUR - l.y + 90) * k);
      const g = c.createRadialGradient(l.x * k, l.y * k, 4, l.x * k, l.y * k, 46); g.addColorStop(0, 'rgba(255,240,205,1)'); g.addColorStop(0.35, 'rgba(255,240,205,.75)'); g.addColorStop(1, 'rgba(255,240,205,0)');
      c.globalAlpha = (0.55 + 0.45 * voile) * Math.min(1, l.tour * 1.4); c.fillStyle = g; c.fillRect(0, 0, 320, 180);
    } else {
      c.globalCompositeOperation = 'multiply'; c.globalAlpha = -l.tour * (0.2 + 0.3 * m.proximite);
      c.drawImage(this.ombreFaisceau(), (l.x - 300) * k, (l.y + 40) * k, 600 * k, (HAUTEUR - l.y) * k); c.globalCompositeOperation = 'lighter';
    }
    // Lanternes : chacun emporte un petit bout de jour. Sauf les contrebandiers.
    for (const [x, h, r2, a] of this.lanternes(m)) { const g = c.createRadialGradient(x * k, Y(h) * k, 0, x * k, Y(h) * k, r2 * k); g.addColorStop(0, 'rgba(255,196,120,1)'); g.addColorStop(1, 'rgba(255,170,90,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect((x - r2) * k, (Y(h) - r2) * k, r2 * 2 * k, r2 * 2 * k); }
    // Réverbères de Monsieur Filament : une lumière blanche, froide, un peu nerveuse.
    for (const v2 of [0, 1] as const) for (let i = 0; i < REVERBERES; i++) {
      const on = m.reverberes[v2] > i ? 1 : 0; this.allumage[v2][i] += (on - this.allumage[v2][i]) * Math.min(1, dt * 5);
      const a = this.allumage[v2][i] * (Math.sin(t * 31 + i * 9) > 0.93 ? 0.6 : 1); if (a < 0.02) continue;
      const [x, h] = REVERBERES_POS[v2][i]; const g = c.createRadialGradient(x * k, (Y(h) - 50) * k, 1, x * k, (Y(h) - 50) * k, 26); g.addColorStop(0, 'rgba(190,235,255,1)'); g.addColorStop(1, 'rgba(150,215,255,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, 320, 180);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true; ctx.drawImage(this.lum, 0, 0, LARGEUR, HAUTEUR); ctx.restore();
  }
  private lanternes(m: Monde): [number, number, number, number][] {
    const l: [number, number, number, number][] = [];
    for (const p of m.personnes) if (p.etat !== 'bouee' && p.etat !== 'ilot') l.push([p.x + p.dir * 9, p.h + 15, 62, 0.5]);
    for (const b of m.barques) if (b.genre !== 'contrebande') l.push([b.x + b.dir * (b.genre === 'noce' ? 38 : 25), b.h + 17, b.genre === 'noce' ? 105 : 74, 0.55]);
    if (m.cloche && !m.cloche.sauvee) l.push([m.cloche.x, m.cloche.h + 18, 46, 0.45]);
    if (m.options.noce && m.autel.invites + +m.autel.mariee > 0) l.push([X_ILOT, SOL_ILOT + 20, 110, 0.6]);
    return l;
  }
  private _teinte?: HTMLCanvasElement; private _miel = -1; private _ombre?: HTMLCanvasElement;
  private teinte() {
    const q = Math.round(this.miel * 10);
    if (!this._teinte || this._miel !== q) { const c = (this._teinte = document.createElement('canvas')); c.width = 128; c.height = 64; const x = c.getContext('2d')!; x.drawImage(this.faisceau, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = q > 2 ? '#ffc46a' : '#fff0c4'; x.fillRect(0, 0, 128, 64); this._miel = q; }
    return this._teinte;
  }
  private ombreFaisceau() { if (!this._ombre) { const c = (this._ombre = document.createElement('canvas')); c.width = 128; c.height = 64; const x = c.getContext('2d')!; x.drawImage(this.faisceau, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#5a5f9a'; x.fillRect(0, 0, 128, 64); } return this._ombre; }

  private volets(ctx: Ctx, m: Monde, t: number) {
    for (const f of fenetres) {
      const reveille = m.eveil[f.village] * 1.15 > f.rang * 0.9 + 0.12 || this.miel > 0.3 + f.rang * 0.6;
      const veille = f.rang > 0.84;
      if (!reveille && !veille) continue;
      ctx.fillStyle = reveille ? '#ffd98a' : '#e8b877'; ctx.beginPath(); if (f.ronde) ctx.arc(f.x, f.y, 5, 0, 7); else ctx.rect(f.x - 4.5, f.y - 6, 9, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,60,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(f.x, f.y - 6); ctx.lineTo(f.x, f.y + 6); ctx.moveTo(f.x - 5, f.y); ctx.lineTo(f.x + 5, f.y); ctx.stroke();
      if (reveille && this.miel < 0.2) { ctx.fillStyle = '#3a2f4a'; const b = Math.sin(t * 9 + f.rang * 20); ctx.beginPath(); ctx.arc(f.x, f.y + 0.5, 2.4, 0, 7); ctx.fill(); ctx.fillRect(f.x + 2, f.y - 3 + b, 4, 1.4); }
    }
  }

  /** Ce qui brille par-dessus la nuit. */
  private eclat(ctx: Ctx, m: Monde, t: number) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const f of fenetres) { if (!(m.eveil[f.village] * 1.15 > f.rang * 0.9 + 0.12 || this.miel > 0.3 + f.rang * 0.6) && f.rang <= 0.84) continue; const g = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, 20); g.addColorStop(0, 'rgba(255,190,90,.6)'); g.addColorStop(1, 'rgba(255,170,70,0)'); ctx.fillStyle = g; ctx.fillRect(f.x - 20, f.y - 20, 40, 40); }
    for (const v of [0, 1] as const) for (let i = 0; i < REVERBERES; i++) { const a = this.allumage[v][i]; if (a < 0.02) continue; const [x, h] = REVERBERES_POS[v][i], y = Y(h) - 51; const g = ctx.createRadialGradient(x, y, 1, x, y, 34); g.addColorStop(0, `rgba(225,248,255,${a})`); g.addColorStop(0.25, `rgba(170,225,255,${a * 0.6})`); g.addColorStop(1, 'rgba(140,210,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - 34, y - 34, 68, 68); }
    for (const [x, h] of this.lanternes(m)) { if (m.cloche && x === m.cloche.x) continue; const y = Y(h), g = ctx.createRadialGradient(x, y, 0, x, y, 11); g.addColorStop(0, 'rgba(255,226,150,.95)'); g.addColorStop(0.25, 'rgba(255,190,90,.55)'); g.addColorStop(1, 'rgba(255,160,60,0)'); ctx.fillStyle = g; ctx.fillRect(x - 11, y - 11, 22, 22); }
    if (m.leon && m.leon.loup > 0) { const x = m.leon.x + m.leon.dir * 22, y = Y(m.leon.h) - 26; const g = ctx.createRadialGradient(x, y, 0, x, y, 12); g.addColorStop(0, 'rgba(255,210,70,.9)'); g.addColorStop(1, 'rgba(255,190,40,0)'); ctx.fillStyle = g; ctx.fillRect(x - 12, y - 12, 24, 24); }
    if (m.orage) { ctx.strokeStyle = 'rgba(190,215,235,.24)'; ctx.lineWidth = 1.3; ctx.beginPath(); for (let i = 0; i < 90; i++) { const x = ((i * 137.5 + t * 210) % 1360) - 40, y = ((i * 89.3 + t * 760) % 640); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 19); } ctx.stroke(); }
    ctx.restore();
    if (m.eclair > 0.5) { ctx.save(); ctx.strokeStyle = 'rgba(255,253,235,.95)'; ctx.lineWidth = 4; ctx.lineJoin = 'miter'; const x = 200 + ((m.duree * 7 + Math.floor(m.temps)) * 97) % 880; ctx.beginPath(); ctx.moveTo(x, 36); ctx.lineTo(x - 26, 130); ctx.lineTo(x + 8, 124); ctx.lineTo(x - 30, 250); ctx.lineTo(x + 26, 108); ctx.lineTo(x - 4, 112); ctx.lineTo(x + 18, 36); ctx.closePath(); ctx.fillStyle = '#fff3b8'; ctx.fill(); ctx.stroke(); ctx.restore(); }
  }

  private jouerParticules(ctx: Ctx, dt: number) {
    for (const p of this.particules) {
      p.vie += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.genre === 'goutte' ? 420 : p.genre === 'papier' ? 14 : p.genre === 'souffle' ? 90 : 60) * dt;
      if (p.genre === 'papier') p.vx += Math.sin(p.vie * 5 + p.r) * 60 * dt;
      const a = Math.max(0, 1 - p.vie / p.duree); ctx.save(); ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = p.c; ctx.translate(p.x, p.y);
      if (p.genre === 'coeur') { ctx.scale(p.r / 4 + 0.6, p.r / 4 + 0.6); ctx.beginPath(); ctx.moveTo(0, 4); ctx.bezierCurveTo(-9, -3, -4, -9, 0, -4); ctx.bezierCurveTo(4, -9, 9, -3, 0, 4); ctx.fill(); }
      else if (p.genre === 'etoile') etoile(ctx, 0, 0, p.r * 1.7);
      else if (p.genre === 'note') { ctx.beginPath(); ctx.ellipse(0, 0, 4, 3, -0.4, 0, 7); ctx.fill(); ctx.fillRect(3, -14, 1.6, 14); ctx.fillRect(3, -14, 6, 2.4); }
      else if (p.genre === 'papier') { ctx.rotate(p.vie * 3 + p.r); ctx.scale(1, Math.cos(p.vie * 6 + p.r)); ctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); }
      else { ctx.beginPath(); ctx.arc(0, 0, p.genre === 'souffle' ? p.r * 1.3 : p.r * 0.8, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    this.particules = this.particules.filter(p => p.vie < p.duree);
  }

  // ------------------------------------------------------------------ textes et informations

  private bulle(ctx: Ctx, b: Monde['bulles'][number]) {
    ctx.font = '17px Federo'; const l = ctx.measureText(b.texte).width + 22;
    const px = b.suit?.x ?? b.x, py = Y(b.suit ? b.suit.h + 42 : b.h);
    const x = Math.max(l / 2 + 8, Math.min(LARGEUR - l / 2 - 8, px)), y = Math.max(LIMITE + 60, py - 14);
    const k = Math.min(1, b.vie * 7) * Math.min(1, (b.duree - b.vie) * 5);
    ctx.save(); ctx.globalAlpha = k; ctx.translate(x, y + (1 - k) * 8);
    const q = Math.max(-l / 2 + 12, Math.min(l / 2 - 12, px - x));
    const p = new Path2D(); p.moveTo(-l / 2, -27); p.lineTo(l / 2, -28); p.lineTo(l / 2 - 1, 0); p.lineTo(q + 6, 0); p.lineTo(q, 10); p.lineTo(q - 5, 0); p.lineTo(-l / 2 + 1, 1); p.closePath();
    poser(ctx, p, b.ton === 'mal' ? '#f6cdb9' : b.ton === 'bien' ? '#f8edc9' : '#efe8dc', { ombre: 3, lisere: '#fffaf0' });
    ctx.fillStyle = b.ton === 'mal' ? '#7c2623' : '#2c2742'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.texte, 0, -13); ctx.restore();
  }

  private lambrequin(ctx: Ctx, m: Monde, t: number) {
    const p = new Path2D(); p.moveTo(0, -4); p.lineTo(LARGEUR, -4); p.lineTo(LARGEUR, 22);
    for (let i = 32; i > 0; i--) { const x = i * 40; p.quadraticCurveTo(x - 20, 46, x - 40, 22); } p.closePath();
    poser(ctx, p, '#8e2f36', { ombre: 7, matiere: 'recycle', lisere: '#d9a441', epais: 1.8 });
    // Le soleil avance sur son fil : quand il touche le coq, c'est l'aube.
    const x0 = 520, x1 = 806, f = Math.min(1, m.temps / m.duree), y = 60, presse = m.duree - m.temps < 20;
    ctx.strokeStyle = 'rgba(28,24,48,.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.strokeStyle = '#f3e6cd'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#f0b34a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (x1 - x0) * f, y); ctx.stroke();
    const sx = x0 + (x1 - x0) * f, r = 9 + (presse ? Math.sin(t * 8) * 1.4 : 0); ctx.fillStyle = '#f0b34a'; ctx.save(); ctx.translate(sx, y); ctx.rotate(t * 0.3); ctx.beginPath(); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, d = i % 2 ? r : r + 5; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
    this.coq(ctx, x1 + 16, y + 8, presse ? 1 + Math.abs(Math.sin(t * 8)) * 0.14 : 1);
    // Une plaque par village.
    this.plaque(ctx, 14, 'Flux', m.reverberes[0], m.colere[0], '#3f6ea5', t, false); this.plaque(ctx, LARGEUR - 14, 'Reflux', m.reverberes[1], m.colere[1], '#c9553f', t, true);
    let g = 0, d = 0, c = 0;
    for (const v of m.voeux) { if (!v.actif) continue; if (v.village === 0) this.billet(ctx, 14, 92 + g++ * 56, v, t, 0); else if (v.village === 1) this.billet(ctx, LARGEUR - 14 - 232, 92 + d++ * 56, v, t, 1); else this.billet(ctx, 262, 38 + c++ * 56, v, t, 2); }
  }

  private coq(ctx: Ctx, x: number, y: number, e: number) {
    ctx.save(); ctx.translate(x, y); ctx.scale(-e, e);
    figurine(ctx, [[new Path2D('M -10 -12 C -20 -20 -16 -28 -8 -22 C -10 -14 -2 -10 4 -16 L 6 -24 C 10 -28 14 -24 13 -20 L 17 -18 L 12 -16 C 12 -4 4 0 -2 0 C -8 0 -12 -6 -10 -12 Z'), '#e9dcc3'], [new Path2D('M 6 -24 C 4 -30 8 -30 9 -27 C 10 -31 14 -29 13 -23 Z'), '#d5503f']], 1.6, '#3a2f4a');
    ctx.fillStyle = '#2a2740'; ctx.beginPath(); ctx.arc(10, -21, 1, 0, 7); ctx.fill(); ctx.restore();
  }

  private plaque(ctx: Ctx, x: number, nom: string, n: number, colere: number, c: string, t: number, droite: boolean) {
    const l = 232, x0 = droite ? x - l : x;
    poser(ctx, polygone([[x0, 42], [x0 + l, 41], [x0 + l - 1, 80], [x0 + 1, 81]]), c, { ombre: 5, matiere: 'recycle', lisere: '#f3e6cd', epais: 1.6 });
    ctx.fillStyle = '#fbf3df'; ctx.font = '25px "Elsie Swash Caps"'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(nom, x0 + 13, 62);
    for (let i = 0; i < REVERBERES; i++) {
      const bx = x0 + l - 100 + i * 25, on = i < n, a = on ? 1 : i === n ? colere : 0;
      if (a > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(bx, 60, 1, bx, 60, 19); g.addColorStop(0, `rgba(190,235,255,${a * (0.8 + 0.2 * Math.sin(t * 30 + i))})`); g.addColorStop(1, 'rgba(150,215,255,0)'); ctx.fillStyle = g; ctx.fillRect(bx - 19, 41, 38, 38); ctx.restore(); }
      ctx.fillStyle = on ? '#e9faff' : a > 0 ? '#9fb8c8' : 'rgba(20,20,44,.45)'; ctx.strokeStyle = '#fbf3df'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(bx, 58, 6.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fbf3df'; ctx.fillRect(bx - 3, 65, 6, 5);
    }
  }

  private billet(ctx: Ctx, x: number, y: number, v: Voeu, t: number, cote: number) {
    const l = 232, fini = v.fait >= v.besoin, e = 1 + Math.min(1, v.joie) * 0.07;
    ctx.save(); ctx.translate(x + l / 2, y + 23); ctx.rotate(Math.sin(t * 0.9 + x) * 0.008); ctx.scale(e, e); ctx.translate(-l / 2, -23);
    ctx.strokeStyle = 'rgba(243,230,205,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(24, -14); ctx.lineTo(24, 4); ctx.moveTo(l - 24, -14); ctx.lineTo(l - 24, 4); ctx.stroke();
    poser(ctx, polygone([[0, 0], [l, 1], [l - 1, 47], [1, 46]]), fini ? '#dfe5b8' : '#f3e6cd', { ombre: 4, matiere: 'recycle', lisere: '#fffaf0' });
    ctx.save(); ctx.translate(25, 25); this.icone(ctx, v.id, t); ctx.restore();
    ctx.fillStyle = '#2c2742'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '15.5px Federo';
    ctx.fillText(v.texte, 48, 16, l - 58);
    if (fini) { ctx.fillStyle = '#4c6b2c'; ctx.font = '15px Federo'; ctx.fillText('Vœu exaucé', 48, 35); }
    else if (v.besoin === 1) { ctx.fillStyle = '#7b6a78'; ctx.font = '14px Federo'; ctx.fillText('en attente', 48, 35); }
    else {
      const w = l - 122; ctx.fillStyle = 'rgba(44,39,66,.18)'; ctx.beginPath(); ctx.roundRect(48, 30, w, 9, 4); ctx.fill(); ctx.fillStyle = ['#3f6ea5', '#c9553f', '#c78a2d'][cote]; ctx.beginPath(); ctx.roundRect(48, 30, Math.max(7, w * v.fait / v.besoin), 9, 4); ctx.fill();
      ctx.fillStyle = '#2c2742'; ctx.textAlign = 'right'; ctx.font = '17px Federo'; ctx.fillText(`${Math.floor(v.fait)} / ${v.besoin}`, l - 12, 35);
    }
    ctx.restore();
  }

  private icone(ctx: Ctx, id: string, t: number) {
    if (id === 'poissons') M.poisson(ctx, 1, 0, 1.15, -0.15, '#4d86c4');
    else if (id === 'coques') { ctx.scale(1.35, 1.35); M.coque(ctx, 0, 7, t); }
    else if (id === 'baleine') { ctx.scale(0.24, 0.24); M.baleine(ctx, { x: 8, h: 720, angle: 0, dir: 1, etat: 'nage' }, 0.6); }
    else if (id === 'chocolat') figurine(ctx, [[rect(-9, -9, 18, 18, 3), '#7a4a34'], [rect(-9, -5, 18, 2), '#c79a62'], [rect(-9, 4, 18, 2), '#c79a62']], 1.4);
    else if (id === 'amoureux') { ctx.scale(2, 2); ctx.fillStyle = '#d6526a'; ctx.beginPath(); ctx.moveTo(0, 5); ctx.bezierCurveTo(-11, -3, -5, -10, 0, -4); ctx.bezierCurveTo(5, -10, 11, -3, 0, 5); ctx.fill(); }
    else if (id === 'cloche') dessinerCloche(ctx, 0, 13, 0.85, 0);
    else if (id === 'sauvetage') { ctx.lineWidth = 6; ctx.strokeStyle = '#f7f0e0'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.stroke(); ctx.strokeStyle = '#cf4b3c'; ctx.setLineDash([7, 7]); ctx.stroke(); ctx.setLineDash([]); }
    else if (id === 'mariee') M.habitant(ctx, { x: 0, y: 15, dir: 1, pas: 0, marche: false, genre: 1, voile: true, echelle: 0.85 });
    else if (id === 'invites') M.habitant(ctx, { x: 0, y: 15, dir: -1, pas: 0, marche: false, genre: 2, couronne: true, echelle: 0.85 });
    else { ctx.fillStyle = '#e0a83c'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill(); ctx.fillStyle = '#fff3cf'; etoile(ctx, 0, 0, 7); }
  }

  private conseil(ctx: Ctx, c: Conseil, t: number, m: Monde) {
    ctx.font = '21px Federo'; const l = Math.min(LARGEUR - 220, ctx.measureText(c.texte).width + 48), y = 676;
    poser(ctx, polygone([[640 - l / 2, y - 21], [640 + l / 2, y - 22], [640 + l / 2 - 8, y], [640 + l / 2, y + 21], [640 - l / 2, y + 22], [640 - l / 2 + 8, y]]), '#f8efdb', { ombre: 5, matiere: 'recycle', lisere: '#fffaf0' });
    ctx.fillStyle = '#2c2742'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.texte, 640, y + 1, l - 26);
    if (c.x !== undefined && c.y !== undefined && Math.hypot(c.x - m.lune.x, c.y - m.lune.y) > 46) {
      // Un patron pointillé : « posez la Lune ici ».
      ctx.save(); ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 2.6; ctx.setLineDash([9, 8]); ctx.lineDashOffset = -t * 18; ctx.globalAlpha = 0.65 + Math.sin(t * 4) * 0.25; ctx.beginPath(); ctx.arc(c.x, c.y, RAYON + 4, 0, 7); ctx.stroke();
      const a = Math.atan2(c.y - m.lune.y, c.x - m.lune.x), d0 = RAYON + 20, d1 = Math.hypot(c.x - m.lune.x, c.y - m.lune.y) - RAYON - 12;
      if (d1 > d0 + 24) { ctx.beginPath(); ctx.moveTo(m.lune.x + Math.cos(a) * d0, m.lune.y + Math.sin(a) * d0); ctx.lineTo(m.lune.x + Math.cos(a) * d1, m.lune.y + Math.sin(a) * d1); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#fff3cf'; ctx.translate(m.lune.x + Math.cos(a) * (d1 + 6), m.lune.y + Math.sin(a) * (d1 + 6)); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-8, -8); ctx.lineTo(-8, 8); ctx.fill(); }
      ctx.restore();
    }
  }

  private dessinerBoutonDos(ctx: Ctx, m: Monde) {
    const b = this.boutonDos, k = b.survol ? 1.07 : 1;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(k, k);
    poser(ctx, rond(0, 0, b.r), '#f3e6cd', { ombre: 5, matiere: 'recycle', lisere: '#fffaf0', epais: 1.6 });
    ctx.save(); ctx.translate(0, -8); ctx.scale(0.42, 0.42); dessinerLune(ctx, 0, 0, m.lune.face ? -1 : 1, 1, 1, { sourcils: 0, bouche: 0.6, paupieres: 0.1, regardX: 0, regardY: 0, etonnee: 0, miel: 0 }, 1, 0); ctx.restore();
    ctx.fillStyle = '#2c2742'; ctx.font = '12.5px Federo'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ESPACE', 0, 25); ctx.restore();
  }

  // ------------------------------------------------------------------ rideau et cadre

  private dessinerRideau(ctx: Ctx, t: number) {
    if (this.rideau <= 0.001) return;
    const f = this.rideau, L = this.l, H = this.h, demi = L / 2, e = this.echelle;
    for (const s of [0, 1]) {
      const larg = demi * f + 6 * e; const x0 = s ? L - larg : 0; const plis = 9;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, larg, H); ctx.shadowColor = 'rgba(5,5,20,.7)'; ctx.shadowBlur = 26 * e; ctx.fillStyle = '#7d2830'; ctx.fill(); ctx.shadowBlur = 0; ctx.clip();
      for (let i = 0; i < plis; i++) { const w = larg / plis, x = x0 + i * w, b = Math.sin(t * 0.7 + i * 1.3 + s) * 2 * e; const g = ctx.createLinearGradient(x + b, 0, x + w + b, 0); g.addColorStop(0, '#5a1a26'); g.addColorStop(0.42, '#a63a3f'); g.addColorStop(0.62, '#8e2f36'); g.addColorStop(1, '#4a1420'); ctx.fillStyle = g; ctx.fillRect(x - 1, 0, w + 2, H); }
      ctx.scale(e, e); grain(ctx, null, 'recycle', 0.9, [x0 / e, 0, larg / e, H / e]); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#d9a441'; ctx.fillRect(x0, H - 30 * e, larg, 4 * e); ctx.fillStyle = 'rgba(217,164,65,.85)'; for (let x = x0; x < x0 + larg; x += 9 * e) ctx.fillRect(x, H - 25 * e, 5 * e, 15 * e);
      ctx.restore();
    }
  }

  private peindreCadre(ctx: Ctx) {
    // Quand la fenêtre n'est pas en 16/9, le théâtre continue autour de la scène.
    const { l, h, ox, oy, echelle: e } = this;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, l, h); ctx.rect(ox, oy, LARGEUR * e, HAUTEUR * e); ctx.clip('evenodd');
    ctx.fillStyle = '#3a1a2a'; ctx.fillRect(0, 0, l, h);
    const pli = 30 * e;
    if (ox > 1) for (let x = 0; x < l; x += pli) { const g = ctx.createLinearGradient(x, 0, x + pli, 0); g.addColorStop(0, '#4a1622'); g.addColorStop(0.5, '#82292f'); g.addColorStop(1, '#3d111c'); ctx.fillStyle = g; ctx.fillRect(x, 0, pli + 1, h); }
    if (oy > 1) { const g = ctx.createLinearGradient(0, h - oy, 0, h); g.addColorStop(0, '#6a4633'); g.addColorStop(1, '#2e1c22'); ctx.fillStyle = '#5d1c28'; ctx.fillRect(0, 0, l, oy); ctx.fillStyle = g; ctx.fillRect(0, h - oy, l, oy); ctx.fillStyle = 'rgba(255,235,200,.09)'; for (let x = 0; x < l; x += 90 * e) ctx.fillRect(x, h - oy, 2, oy); }
    ctx.scale(e, e); grain(ctx, null, 'recycle', 1, [0, 0, l / e, h / e]); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3 * e; ctx.strokeRect(ox - 1.5 * e, oy - 1.5 * e, LARGEUR * e + 3 * e, HAUTEUR * e + 3 * e);
    ctx.restore();
  }
}
