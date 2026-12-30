// Tout ce qui s'entend. Deux enregistrements (la mer, la musique d'entracte) ; le reste est synthétisé.
import vagues from './assets/vagues.mp3';
import entracte from './assets/puppet-show.mp3';

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

export class Son {
  private c: AudioContext | null = null;
  private maitre!: GainNode; private musique!: GainNode; private effets!: GainNode; private reverbe!: ConvolverNode; private nuitGain!: GainNode;
  private merGain!: GainNode; private merFiltre!: BiquadFilterNode;
  private tampons: Record<string, AudioBuffer> = {};
  private piste: { src: AudioBufferSourceNode; g: GainNode } | null = null;
  volMusique = 0.7; volEffets = 0.8; muet = false;
  private voulue: 'entracte' | 'nuit' | 'finale' | 'rien' = 'rien';
  private prochain = 0; private mesure = 0;
  dos = false; orage = false; tension = 0;

  async demarrer() {
    if (this.c) { if (this.c.state === 'suspended') await this.c.resume(); return; }
    const c = (this.c = new AudioContext());
    this.maitre = c.createGain(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; this.maitre.connect(comp).connect(c.destination);
    this.musique = c.createGain(); this.effets = c.createGain(); this.nuitGain = c.createGain(); this.nuitGain.connect(this.musique);
    this.reverbe = c.createConvolver(); const n = c.sampleRate * 2.2, b = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    this.reverbe.buffer = b; const rg = c.createGain(); rg.gain.value = 0.28; this.musique.connect(this.maitre); this.effets.connect(this.maitre); this.nuitGain.connect(this.reverbe); this.effets.connect(this.reverbe); this.reverbe.connect(rg).connect(this.maitre);
    this.regler();
    const lire = (u: Uint8Array) => c.decodeAudioData(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer);
    [this.tampons.mer, this.tampons.entracte] = await Promise.all([lire(vagues), lire(entracte)]);
    this.merFiltre = c.createBiquadFilter(); this.merFiltre.type = 'lowpass'; this.merFiltre.frequency.value = 900; this.merGain = c.createGain(); this.merGain.gain.value = 0.0001;
    // Deux lectures décalées et fondues : la boucle ne s'entend pas.
    const d = this.tampons.mer.duration;
    for (const dec of [0, d / 2]) { const s = c.createBufferSource(); s.buffer = this.tampons.mer; s.loop = true; const g = c.createGain(); s.connect(g).connect(this.merFiltre); s.start(0, dec); const pas = d / 32; const courbe = () => { if (!this.c) return; const t = c.currentTime, p = ((t + dec) % d) / d; g.gain.setTargetAtTime(Math.sin(p * Math.PI) ** 2, t, pas / 3); }; courbe(); setInterval(courbe, 500); }
    this.merFiltre.connect(this.merGain).connect(this.effets);
    this.jouer(this.voulue, true);
    setInterval(() => this.composer(), 120);
  }
  regler() { if (!this.c) return; const t = this.c.currentTime; this.maitre.gain.setTargetAtTime(this.muet ? 0 : 1.15, t, 0.05); this.musique.gain.setTargetAtTime(this.volMusique ** 1.6, t, 0.05); this.effets.gain.setTargetAtTime(this.volEffets ** 1.6, t, 0.05); }
  suspendre(oui: boolean) { if (this.c) void (oui ? this.c.suspend() : this.c.resume()); }

  mer(agitation: number, calme: boolean) {
    if (!this.merGain) return; const t = this.c!.currentTime, a = Math.min(1, agitation);
    this.merGain.gain.setTargetAtTime(calme ? 0.22 : 0.26 + a * 0.75 + (this.orage ? 0.35 : 0), t, 0.25); this.merFiltre.frequency.setTargetAtTime((this.dos ? 480 : 850) + a * 3600 + (this.orage ? 900 : 0), t, 0.2);
  }

  jouer(quoi: Son['voulue'], force = false) {
    if (this.voulue === quoi && !force) return; this.voulue = quoi; const c = this.c; if (!c || !this.tampons.entracte) return; const t = c.currentTime;
    if (this.piste && quoi !== 'entracte') { const p = this.piste; p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, 0.5); p.src.stop(t + 3); this.piste = null; }
    if (quoi === 'entracte' && !this.piste) { const src = c.createBufferSource(); src.buffer = this.tampons.entracte; src.loop = true; const g = c.createGain(); g.gain.value = 0; src.connect(g).connect(this.musique); src.start(); g.gain.setTargetAtTime(1.15, t, 0.6); this.piste = { src, g }; }
    this.nuitGain.gain.setTargetAtTime(quoi === 'nuit' ? 2.1 : quoi === 'finale' ? 1.3 : 0, t, 0.4); this.prochain = t + 0.6; this.mesure = 0;
  }

  // ---- boîte à musique : « Au clair de la lune », effeuillée puis variée à chaque reprise
  private lame(note: number, quand: number, force: number, longue = 1.9) {
    const c = this.c!; const f = midi(note + (this.tension ? (Math.random() - 0.5) * this.tension * 0.35 : 0)); const g = c.createGain(); g.connect(this.nuitGain);
    g.gain.setValueAtTime(0, quand); g.gain.linearRampToValueAtTime(force, quand + 0.004); g.gain.exponentialRampToValueAtTime(0.0004, quand + longue);
    for (const [m, a, d] of [[1, 1, longue], [2.99, 0.3, longue * 0.45], [6.1, 0.13, 0.18]] as const) { const o = c.createOscillator(), h = c.createGain(); o.frequency.value = f * m; h.gain.setValueAtTime(a, quand); h.gain.exponentialRampToValueAtTime(0.001, quand + d); o.connect(h).connect(g); o.start(quand); o.stop(quand + longue + 0.05); }
  }
  private nappe(notes: number[], quand: number, duree: number, force: number) {
    const c = this.c!; for (const n of notes) for (const k of [-4, 4]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = midi(n); o.detune.value = k; f.type = 'lowpass'; f.frequency.value = 700; g.gain.setValueAtTime(0, quand); g.gain.linearRampToValueAtTime(force, quand + duree * 0.35); g.gain.linearRampToValueAtTime(0, quand + duree * 1.15); o.connect(f).connect(g).connect(this.nuitGain); o.start(quand); o.stop(quand + duree * 1.2); }
  }
  private composer() {
    const c = this.c; if (!c || c.state !== 'running' || (this.voulue !== 'nuit' && this.voulue !== 'finale')) return;
    if (this.prochain < c.currentTime - 1) this.prochain = c.currentTime + 0.1;
    while (this.prochain < c.currentTime + 0.5) this.ecrireMesure();
  }
  private ecrireMesure() {
    // Chant en demi-tons au-dessus de sol ; -99 : silence. Huit croches... ou huit noires, selon l'allure.
    const A = [[0, 0, 0, 2, 4, -99, 2, -99], [0, 4, 2, 2, 0, -99, -99, -99]], B = [[2, 2, 2, 2, -3, -99, -3, -99], [2, 0, -1, -3, -5, -99, -99, -99]];
    const plan = [...A, ...A, ...B, ...A]; const fin = this.voulue === 'finale'; const n = this.mesure % (fin ? 8 : 10), chant = plan[n]; const reprise = Math.floor(this.mesure / (fin ? 8 : 10));
    const mineur = (v: number) => (v === 4 ? 3 : v === -3 ? -4 : v === -1 ? -2 : v);
    const sombre = this.dos || this.orage; const tempo = fin ? 0.29 : sombre ? 0.46 : 0.4; const t0 = this.prochain; const base = 67 + (sombre ? 0 : 12) + (fin ? 0 : reprise % 3 === 2 ? -5 : 0);
    const accords = [[0, 4, 7], [-5, -1, 2], [0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-5, -1, 2], [0, 4, 7], [-5, 0, 4]]; const ac = accords[n % 8].map(v => (sombre ? mineur(v) : v));
    if (chant) chant.forEach((v, i) => { if (v === -99 || (!fin && Math.random() < 0.14 && i % 4)) return; const q = t0 + i * tempo + (Math.random() - 0.5) * (fin ? 0.006 : 0.022); this.lame(base + (sombre ? mineur(v) : v), q, fin ? 0.17 : 0.1); if (fin) { this.lame(base + v - 12, q, 0.08); if (i % 2 === 0) this.lame(base + v + 12, q + tempo / 2, 0.05, 1); } else if (reprise % 2 && i % 2 === 0) this.lame(base + (sombre ? mineur(v) : v) + 12, q + tempo * 1.5, 0.03, 1.2); });
    if (fin) for (let i = 0; i < 8; i++) this.lame(43 + ac[i % 3] + (i % 4 === 0 ? 0 : 12), t0 + i * tempo, i % 4 === 0 ? 0.13 : 0.06, 0.9);
    else if (Math.random() < 0.75) for (let i = 0; i < 4; i++) if (Math.random() < 0.6) this.lame(55 + ac[i % 3] + 12 * (i % 2), t0 + i * 2 * tempo + tempo, 0.035, 1.4);
    this.nappe(ac.map(v => v + (sombre ? 43 : 55)), t0, tempo * 8, fin ? 0.022 : 0.017);
    this.prochain += tempo * 8; this.mesure++;
  }

  // ---- bruitages
  private bip(type: OscillatorType, f0: number, f1: number, d: number, v: number, dec = 0) { const c = this.c!; const t = c.currentTime + dec, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.012, d / 4)); g.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(g).connect(this.effets); o.start(t); o.stop(t + d + 0.03); }
  private souffle(f: number, q: number, d: number, v: number, dec = 0, f1 = f) { const c = this.c!; const t = c.currentTime + dec, n = Math.ceil(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; fl.type = 'bandpass'; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * 0.15); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(fl).connect(g).connect(this.effets); s.start(t); }
  /** Voix de papier : trois syllabes sans paroles. */
  private voix(base: number, n: number, v: number, monte: number) { for (let i = 0; i < n; i++) { const f = base * (1 + (Math.random() - 0.5) * 0.24) * monte ** i; this.bip('sawtooth', f, f * (0.82 + Math.random() * 0.3), 0.1, v * 0.35, i * 0.11); this.souffle(700 + Math.random() * 900, 4, 0.09, v, i * 0.11); } }
  private cloche(v: number, dec = 0) { for (const [m, a, d] of [[1, 1, 4.5], [2, 0.6, 3.4], [2.4, 0.5, 2.8], [3, 0.3, 2.2], [4.5, 0.25, 1.2], [0.5, 0.5, 5]] as const) this.bip('sine', 294 * m, 293.4 * m, d, v * a * 0.22, dec); }
  private g = 0;

  effet(type: string, v = 1) {
    if (!this.c || this.c.state !== 'running' || this.muet) return;
    switch (type) {
      case 'largue': this.souffle(420, 6, 0.3, 0.35, 0, 260); this.bip('triangle', 190, 120, 0.16, 0.14); this.voix(210, 2, 0.13, 1.15); break;
      case 'prise': this.souffle(1500, 3, 0.12, 0.3, 0, 800); this.bip('sine', 420, 900, 0.09, 0.12); break;
      case 'caisse': this.bip('triangle', 170, 80, 0.13, 0.32); this.souffle(500, 1.5, 0.08, 0.3); break;
      case 'coque': this.souffle(2600, 5, 0.05, 0.4); this.souffle(3400, 6, 0.04, 0.25, 0.06); break;
      case 'panier': for (let i = 0; i < 4; i++) this.souffle(2400 + Math.random() * 1500, 5, 0.05, 0.28, i * 0.05); break;
      case 'gain': { const s = [79, 81, 83, 86, 88, 91]; const f = midi(s[this.g++ % 6]); this.bip('sine', f, f, 0.5, 0.13); this.bip('sine', f * 3, f * 3, 0.16, 0.035); break; }
      case 'voeu': [79, 83, 86, 91, 95].forEach((n, i) => { this.bip('sine', midi(n), midi(n), 0.9, 0.15, i * 0.09); this.bip('sine', midi(n) * 3, midi(n) * 3, 0.25, 0.04, i * 0.09); }); break;
      case 'demande': this.bip('triangle', 660, 660, 0.14, 0.12); this.bip('triangle', 880, 880, 0.2, 0.12, 0.13); break;
      case 'temps': this.bip('sine', 520, 1040, 0.35, 0.12); break;
      case 'reverbere': this.bip('square', 100, 100, 0.55, 0.06); this.bip('sawtooth', 200, 200, 0.55, 0.045); this.souffle(3800, 2, 0.1, 0.5); this.souffle(5200, 3, 0.06, 0.4, 0.16); this.bip('triangle', 120, 52, 0.3, 0.35); break;
      case 'ronchon': this.voix(150, 3, 0.2, 0.93); break;
      case 'alerte': this.voix(330, 2, 0.17, 1.3); break;
      case 'plouf': this.souffle(900, 0.8, 0.5, 0.8, 0, 260); this.bip('sine', 260, 70, 0.22, 0.3); break;
      case 'renverse': for (let i = 0; i < 5; i++) this.souffle(2000 + Math.random() * 2000, 5, 0.05, 0.3, i * 0.06); break;
      case 'volet': this.souffle(900, 2, 0.05, 0.6); this.souffle(700, 2, 0.06, 0.6, 0.12); this.voix(180, 2, 0.12, 0.9); break;
      case 'sifflet': for (let i = 0; i < 9; i++) this.bip('square', 2300 + (i % 2) * 160, 2300 + (i % 2) * 160, 0.06, 0.05, i * 0.05); break;
      case 'hurle': this.bip('sawtooth', 210, 470, 0.5, 0.09); this.bip('triangle', 215, 480, 0.5, 0.25); this.bip('triangle', 480, 300, 1.2, 0.25, 0.48); this.bip('sawtooth', 474, 296, 1.1, 0.06, 0.48); break;
      case 'baleine': this.bip('sine', 120, 260, 1.4, 0.32); this.bip('triangle', 240, 150, 1.8, 0.14, 1.1); this.bip('sine', 155, 88, 1.8, 0.28, 1.2); break;
      case 'souffle': this.souffle(1100, 0.7, 1, 0.5, 0, 500); break;
      case 'echoue': this.bip('sine', 90, 45, 0.5, 0.4); this.souffle(300, 1, 0.5, 0.4); break;
      case 'cloche': this.cloche(v); break;
      case 'eclair': this.souffle(180, 0.5, 2.6, 1.3, 0.25, 60); this.souffle(1800, 0.7, 0.3, 0.45, 0.2, 400); break;
      case 'face': this.souffle(500, 1, 0.24, 0.45, 0, 1800); this.bip('sine', 392, 784, 0.25, 0.1); break;
      case 'dos': this.souffle(1700, 1, 0.26, 0.45, 0, 400); this.bip('sine', 520, 196, 0.3, 0.12); break;
      case 'coeur': this.bip('sine', 1175, 1175, 0.3, 0.05); break;
      case 'victoire': [67, 71, 74, 79, 83, 86, 91].forEach((n, i) => this.bip('sine', midi(n), midi(n), 1.4, 0.14, i * 0.1)); break;
      case 'defaite': this.bip('triangle', 196, 185, 0.6, 0.2); this.bip('triangle', 156, 147, 0.7, 0.2, 0.45); this.bip('triangle', 131, 98, 1.6, 0.24, 0.95); break;
      case 'coq': this.bip('sawtooth', 520, 700, 0.16, 0.09); this.bip('sawtooth', 700, 640, 0.12, 0.09, 0.2); this.bip('sawtooth', 760, 980, 0.22, 0.1, 0.36); this.bip('sawtooth', 980, 520, 0.75, 0.1, 0.58); break;
      case 'papier': this.souffle(2200, 0.8, 0.13, 0.22, 0, 3400); break;
      case 'rideau': this.souffle(500, 0.6, 1.1, 0.4, 0, 1300); break;
    }
  }
}
