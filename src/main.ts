import { Monde } from './monde/monde';
import { NUITS, NUIT_BLANCHE, type Nuit } from './monde/nuits';
import { chargerPapiers } from './rendu/papier';
import { Scene } from './rendu/scene';
import { Son } from './son';
import { CREDITS } from './credits';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const ecran = document.getElementById('ecran') as HTMLDivElement;

// ------------------------------------------------------------------ mémoire

interface Memoire { ouverte: number; croissants: number[]; fini: boolean; record: number; musique: number; effets: number; muet: boolean }
const CLEF = 'mal-lunee-1';
const memoire: Memoire = { ouverte: 0, croissants: Array(9).fill(0), fini: false, record: 0, musique: 0.7, effets: 0.8, muet: false };
try { Object.assign(memoire, JSON.parse(localStorage.getItem(CLEF) ?? '{}')); } catch { /* première visite, ou stockage interdit */ }
const retenir = () => { try { localStorage.setItem(CLEF, JSON.stringify(memoire)); } catch { /* on jouera sans mémoire */ } };

// ------------------------------------------------------------------ état

type Etat = 'titre' | 'carton' | 'jeu' | 'pause' | 'bilan' | 'finale' | 'fin';
let etat: Etat = 'titre';
let nuit: Nuit = NUITS[0];
let rang = 0; // 0 à 8, ou -1 pour la nuit blanche
let monde = mondeTitre();
let temps = 0, reste = 0, dernier = 0, tempsFinale = 0, tempsFini = 0;
const scene = new Scene(canvas);
const son = new Son();
Object.assign(son, { volMusique: memoire.musique, volEffets: memoire.effets, muet: memoire.muet });

function mondeTitre() { const m = new Monde({ duree: 1e9, dos: false, barques: 2, cueilleurs: 3, dormeurs: false, voeux: [] }, 5); m.lune.x = m.lune.cx = 640; m.lune.y = m.lune.cy = 318; return m; }

// ------------------------------------------------------------------ petites pièces d'interface

const croissant = (plein: boolean) => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M21 3a13.5 13.5 0 1 0 8 19A15 15 0 0 1 21 3z" fill="${plein ? '#e0a83c' : '#d8cdbb'}" stroke="#2c2742" stroke-width="1.3" stroke-linejoin="round"/></svg>`;
const luneSvg = (p: number) => { const k = 1 - 2 * p, rx = Math.abs(k) * 13; return `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#f2cf82"/>${p > 0.99 ? '' : `<path d="M16 3a13 13 0 0 0 0 26 ${rx} 13 0 0 ${k > 0 ? 0 : 1} 0-26z" fill="#42548a"/>`}<circle cx="16" cy="16" r="13" fill="none" stroke="#2c2742" stroke-width="1.4"/></svg>`; };

function montrer(html: string, brancher?: (e: HTMLElement) => void) {
  ecran.innerHTML = html;
  ecran.querySelectorAll('button').forEach(b => b.addEventListener('pointerenter', () => son.effet('papier')));
  brancher?.(ecran);
  (ecran.querySelector('[data-premier]') as HTMLElement | null)?.focus({ preventScroll: true });
}
const clic = (id: string, f: () => void) => ecran.querySelector<HTMLElement>('#' + id)?.addEventListener('click', () => { void son.demarrer(); f(); });

// ------------------------------------------------------------------ écrans

function titre() {
  etat = 'titre'; monde = mondeTitre(); preparer(monde); scene.montrerInfos = false; scene.phase = memoire.fini ? 1 : 0.62; scene.tendresse = memoire.fini ? 1 : 0.15; scene.miel = 0; scene.rideauCible = 0; son.jouer('entracte');
  const neuf = memoire.ouverte === 0 && !memoire.fini;
  const blanche = memoire.fini || memoire.ouverte >= 5;
  montrer(`
    <div class="titre"><h1>Mal lunée</h1><p>Vous êtes la Lune. En bas, on a besoin de la mer.</p></div>
    <div class="menu">
      ${neuf ? '' : '<button class="etiquette" id="nuits">Les neuf nuits</button>'}
      ${blanche ? `<button class="etiquette" id="blanche">Nuit blanche${memoire.record ? `<small>record : ${memoire.record} vœux</small>` : ''}</button>` : ''}
      <button class="etiquette fort" id="jouer" data-premier>${neuf ? 'Lever le rideau' : memoire.fini ? 'Rejouer depuis le début' : `Reprendre : nuit ${memoire.ouverte + 1}`}</button>
      <button class="etiquette" id="reglages">Réglages</button>
      <button class="etiquette" id="credits">Crédits</button>
    </div>`);
  clic('jouer', () => ouvrirCarton(memoire.fini ? 0 : memoire.ouverte)); clic('nuits', choisirNuit); clic('blanche', () => ouvrirCarton(-1));
  clic('reglages', () => reglages(titre)); clic('credits', () => credits(titre));
}

function choisirNuit() {
  montrer(`<div class="carton" style="width:calc(1010 * var(--u))"><h2>Les neuf nuits</h2><div class="nuits">${NUITS.map((n, i) => `<button data-n="${i}" ${i > memoire.ouverte && !memoire.fini ? 'disabled' : ''}>${luneSvg(n.phase)}<span>${i > memoire.ouverte && !memoire.fini ? 'Pas encore levée' : n.titre}</span><span class="note">${memoire.croissants[i] ? [1, 2, 3].map(k => croissant(k <= memoire.croissants[i])).join('') : ''}</span></button>`).join('')}</div><div class="actions"><button class="etiquette" id="retour" data-premier>Retour</button></div></div>`,
    e => e.querySelectorAll<HTMLElement>('[data-n]').forEach(b => b.addEventListener('click', () => { void son.demarrer(); ouvrirCarton(+b.dataset.n!); })));
  clic('retour', titre);
}

function reglages(retour: () => void) {
  montrer(`<div class="carton"><h2>Réglages</h2>
    <div class="reglages"><label for="mus">Musique</label><input id="mus" type="range" min="0" max="1" step="0.05" value="${memoire.musique}"><label for="eff">Mer et bruitages</label><input id="eff" type="range" min="0" max="1" step="0.05" value="${memoire.effets}"><label for="muet">Couper tout le son (M)</label><input id="muet" type="checkbox" ${memoire.muet ? 'checked' : ''} style="justify-self:start;width:calc(26 * var(--u));height:calc(26 * var(--u));accent-color:var(--rouge)"></div>
    <p class="touches">Souris : tenir le bouton et glisser la Lune. Clic droit : tourner le dos.<br>Clavier : ZQSD ou flèches, Espace pour tourner le dos, Échap pour la pause.</p>
    <div class="actions"><button class="etiquette" id="oubli">Tout oublier</button><button class="etiquette fort" id="retour" data-premier>Retour</button></div></div>`);
  const lier = (id: string, f: (e: HTMLInputElement) => void) => { const e = ecran.querySelector<HTMLInputElement>('#' + id)!; e.addEventListener('input', () => { f(e); son.volMusique = memoire.musique; son.volEffets = memoire.effets; son.muet = memoire.muet; son.regler(); retenir(); }); };
  lier('mus', e => (memoire.musique = +e.value)); lier('eff', e => { memoire.effets = +e.value; son.effet('gain'); }); lier('muet', e => (memoire.muet = e.checked));
  clic('retour', retour);
  let sur = false;
  clic('oubli', () => { const b = ecran.querySelector<HTMLElement>('#oubli')!; if (!sur) { sur = true; b.textContent = 'Vraiment tout oublier ?'; return; } Object.assign(memoire, { ouverte: 0, croissants: Array(9).fill(0), fini: false, record: 0 }); retenir(); b.textContent = 'C’est oublié'; if (retour !== titre) quitter(); });
}

function credits(retour: () => void) {
  montrer(`<div class="carton" style="width:calc(900 * var(--u))"><h2>Crédits</h2><div class="credits" tabindex="0">${CREDITS}</div><div class="actions"><button class="etiquette fort" id="retour" data-premier>Retour</button></div></div>`);
  clic('retour', retour);
}

function ouvrirCarton(n: number) {
  rang = n; nuit = n < 0 ? NUIT_BLANCHE : NUITS[n]; etat = 'carton'; ecran.innerHTML = '';
  if (scene.rideauCible < 1) son.effet('rideau');
  scene.rideauCible = 1; son.jouer('entracte');
  setTimeout(() => {
    if (etat !== 'carton') return;
    montrer(`<div class="carton"><p class="rang">${n < 0 ? 'Partie sans fin' : `Nuit ${n + 1} sur 9`}</p><h2>${nuit.titre}</h2>
      <div class="recit">${nuit.recit.map((l, i) => `<p style="animation-delay:${0.35 + i * 0.75}s">${l}</p>`).join('')}</div>
      <p class="consigne">${nuit.consigne}</p>
      <div class="actions"><button class="etiquette" id="menu">Menu</button><button class="etiquette fort" id="go" data-premier>Que la nuit commence</button></div></div>`);
    clic('go', commencer); clic('menu', quitter);
  }, 750);
}

function preparer(m: Monde) {
  const o = m.options;
  scene.redimensionner(!!o.clocheAuClocher, !!o.contrebande || !!o.libre, !!o.cloche);
}

function commencer() {
  for (const g in griefs) delete griefs[g];
  monde = new Monde(nuit.options, 1 + Math.floor(Math.random() * 1e6)); preparer(monde);
  scene.particules.length = 0; scene.phase = nuit.phase; scene.tendresse = rang < 0 ? 1 : rang / 8; scene.miel = 0; scene.montrerInfos = true; scene.dosPossible = nuit.options.dos;
  scene.rideauCible = 0; etat = 'jeu'; tempsFini = 0; reste = 0; tenue = false; touches.clear();
  son.effet('rideau'); son.jouer('nuit');
  boutonPause();
}
function boutonPause() { montrer(`<button class="pausebtn" id="pause" aria-label="Pause" title="Pause (Échap)"><svg viewBox="0 0 20 20"><path d="M3 2h5v16H3zM12 2h5v16h-5z" fill="#2c2742"/></svg></button>`); clic('pause', pause); }

function pause() {
  if (etat !== 'jeu') return; etat = 'pause'; tenue = false; canvas.classList.remove('tenue'); son.mer(0, true);
  montrer(`<div class="carton" style="width:calc(560 * var(--u))"><h2>Entracte</h2><p>${nuit.consigne}</p><div class="actions" style="flex-direction:column;align-items:center">
    <button class="etiquette fort" id="reprise" data-premier>Reprendre</button><button class="etiquette" id="refaire">Recommencer la nuit</button><button class="etiquette" id="reg">Réglages</button><button class="etiquette" id="menu">Retour au menu</button></div></div>`);
  clic('reprise', reprendre); clic('refaire', () => ouvrirCarton(rang)); clic('menu', quitter); clic('reg', () => reglages(() => { etat = 'jeu'; pause(); }));
}
function reprendre() { etat = 'jeu'; boutonPause(); }
function quitter() { titre(); }

function bilan() {
  etat = 'bilan'; scene.rideauCible = 1; son.effet('rideau'); son.jouer('entracte');
  const m = monde, gagne = m.fini === 'victoire', total = m.reverberes[0] + m.reverberes[1];
  let html = '';
  if (rang < 0) {
    const neuf = m.exauces > memoire.record; if (neuf) { memoire.record = m.exauces; retenir(); }
    html = `<p class="rang">Nuit blanche</p><h2>${m.exauces} ${m.exauces > 1 ? 'vœux exaucés' : 'vœu exaucé'}</h2><p>${m.fini === 'electricite' ? `${['Flux', 'Reflux'][m.villageFache]} a choisi l’électricité.` : 'Le coq a chanté. Vous avez pâli, puis disparu.'}</p><p>${neuf ? 'Votre meilleure nuit.' : `Votre meilleure nuit : ${memoire.record} vœux.`}</p>`;
  } else if (gagne) {
    const c = [true, total === 0, m.temps <= m.duree * 0.6]; const n = c.filter(Boolean).length;
    memoire.croissants[rang] = Math.max(memoire.croissants[rang], n); memoire.ouverte = Math.max(memoire.ouverte, Math.min(8, rang + 1)); retenir();
    html = `<p class="rang">Nuit ${rang + 1} sur 9</p><h2>Vœux exaucés</h2><div class="croissants">${['La nuit est sauvée', 'Aucun réverbère allumé', 'Bien avant l’aube'].map((x, i) => `<figure class="${c[i] ? '' : 'non'}">${croissant(c[i])}${x}</figure>`).join('')}</div><p>${nuit.apres}</p>`;
  } else {
    html = m.fini === 'electricite'
      ? `<p class="rang">Nuit ${rang + 1} sur 9</p><h2>${['Flux', 'Reflux'][m.villageFache]} vous éteint</h2><p>Quatre réverbères. On y voit comme en plein jour, et plus personne ne lève la tête.</p><p>${total > 0 ? aide(m) : ''}</p>`
      : `<p class="rang">Nuit ${rang + 1} sur 9</p><h2>Déjà l’aube</h2><p>Le coq a chanté avant la fin de vos rondes. Il manquait : ${m.voeux.filter(v => v.fait < v.besoin).map(v => v.texte.charAt(0).toLowerCase() + v.texte.slice(1)).join(' ; ')}.</p>`;
  }
  setTimeout(() => {
    if (etat !== 'bilan') return;
    const suite = gagne && rang >= 0;
    montrer(`<div class="carton">${html}<div class="actions"><button class="etiquette" id="menu">Menu</button>${suite ? '<button class="etiquette" id="refaire">Rejouer</button><button class="etiquette fort" id="go" data-premier>Nuit suivante</button>' : '<button class="etiquette fort" id="refaire" data-premier>Recommencer la nuit</button>'}</div></div>`);
    clic('menu', quitter); clic('refaire', () => { if (rang >= 0 && suite) ouvrirCarton(rang); else commencer(); }); clic('go', () => ouvrirCarton(rang + 1));
  }, 1000);
}
/** Dit ce qui a le plus fâché le village, pour que l'échec apprenne quelque chose. */
function aide(m: Monde) {
  const x = Object.entries(griefs).sort((a, b) => b[1] - a[1])[0]?.[0];
  void m;
  return ({ bain: 'Trop de gens à l’eau. Attendez qu’ils soient rentrés avant de ramener la mer.', crue: 'Les quais ont trop pris l’eau. Plus haut dans le ciel, vous tirez moins fort.', reveil: 'Les dormeurs n’ont pas dormi. Ne restez pas basse au-dessus des toits.', loup: 'Léon a trop couru. Gardez votre lumière loin de lui, ou tournez le dos.', douane: 'Les barques ont été vues. Pendant qu’elles traversent, tournez le dos.' } as Record<string, string>)[x ?? 'bain'];
}
const griefs: Record<string, number> = {};

const LEGENDES: [number, string][] = [
  [0.5, 'Margot a dit oui. Colin a dit oui. La cloche a dit le reste.'],
  [6.5, 'Monsieur Filament a éteint lui-même son dernier réverbère. Pour mieux voir.'],
  [13, 'Les deux villages ont voulu vous remercier. Ils ont cherché longtemps le mot juste.'],
  [20, 'Depuis, quand deux personnes s’aiment, on appelle ça une lune de miel.'],
];
let legende = -1;
function finale() {
  etat = 'finale'; tempsFinale = 0; legende = -1; monde.duree = 1e9; monde.voeux = []; scene.montrerInfos = false; ecran.innerHTML = '';
  if (!monde.lune.face) monde.retourner();
  memoire.fini = true; memoire.ouverte = 8; const c = 1 + +(monde.reverberes[0] + monde.reverberes[1] === 0) + +(monde.temps <= NUITS[8].options.duree * 0.6); memoire.croissants[8] = Math.max(memoire.croissants[8], c); retenir();
  son.jouer('finale'); son.effet('cloche', 1);
}
function fin() {
  etat = 'fin'; const total = memoire.croissants.reduce((a, b) => a + b, 0);
  montrer(`<div class="carton" style="top:46%"><h2>Fin</h2><div class="croissants">${croissant(true)}</div><p>${total} croissants sur 27.${total === 27 ? ' Une pleine lune, donc.' : ' Les nuits restent ouvertes, si vous voulez les autres.'}</p><p>Une <b>nuit blanche</b> vous attend au menu : sans fin, celle-là.</p><div class="actions"><button class="etiquette" id="cr">Crédits</button><button class="etiquette fort" id="menu" data-premier>Retour au menu</button></div></div>`);
  clic('menu', quitter); clic('cr', () => credits(fin));
}

// ------------------------------------------------------------------ commandes

let tenue = false;
const touches = new Set<string>();
const DIR: Record<string, [number, number]> = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1] };
const jouable = () => etat === 'jeu' || etat === 'finale' || etat === 'titre' || etat === 'fin';
const tourner = () => { if (etat === 'jeu') monde.retourner(); };

canvas.addEventListener('pointerdown', e => {
  void son.demarrer(); if (!jouable()) return;
  const [x, y] = scene.versMonde(e.clientX, e.clientY);
  if (e.button !== 0) return;
  const b = scene.boutonDos; if (scene.dosPossible && etat === 'jeu' && Math.hypot(x - b.x, y - b.y) < b.r + 4) { tourner(); return; }
  if (etat === 'titre') return;
  tenue = true; canvas.classList.add('tenue'); canvas.setPointerCapture(e.pointerId); monde.lune.cx = x; monde.lune.cy = y;
});
// Le clic droit passe par « mousedown » : bouton gauche déjà tenu, « pointerdown » ne se déclenche pas une seconde fois.
canvas.addEventListener('mousedown', e => { if (e.button === 2) { e.preventDefault(); tourner(); } });
canvas.addEventListener('pointermove', e => { const [x, y] = scene.versMonde(e.clientX, e.clientY); const b = scene.boutonDos; b.survol = scene.dosPossible && Math.hypot(x - b.x, y - b.y) < b.r; if (tenue) { monde.lune.cx = x; monde.lune.cy = y; } });
const lacher = () => { tenue = false; canvas.classList.remove('tenue'); };
canvas.addEventListener('pointerup', e => { if (e.button === 0) lacher(); }); canvas.addEventListener('pointercancel', lacher);
addEventListener('contextmenu', e => e.preventDefault());

addEventListener('keydown', e => {
  void son.demarrer();
  if (e.key.toLowerCase() === 'm' && !(e.target instanceof HTMLInputElement)) { memoire.muet = son.muet = !son.muet; son.regler(); retenir(); const c = ecran.querySelector<HTMLInputElement>('#muet'); if (c) c.checked = son.muet; return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (etat === 'jeu') pause(); else if (etat === 'pause' && ecran.querySelector('#reprise')) reprendre(); else ecran.querySelector<HTMLElement>('#retour')?.click(); return; }
  if (etat === 'jeu' || etat === 'finale') {
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) tourner(); return; }
    if (DIR[e.code]) { e.preventDefault(); touches.add(e.code); }
  }
});
addEventListener('keyup', e => touches.delete(e.code));
addEventListener('blur', () => { touches.clear(); if (etat === 'jeu' && !essai) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && etat === 'jeu') pause(); son.suspendre(document.hidden); });

// ------------------------------------------------------------------ boucle

const PAS = 1 / 60;
function avancer(dt: number) {
  const l = monde.lune;
  if (etat === 'titre') { l.cx = 640 - Math.sin(monde.temps * 0.21) * 410; l.cy = 318 + Math.sin(temps * 0.33) * 4; }
  else if (touches.size) { let x = 0, y = 0; for (const t of touches) { x += DIR[t][0]; y += DIR[t][1]; } l.cx = Math.max(64, Math.min(1216, l.cx + x * 460 * dt)); l.cy = Math.max(100, Math.min(322, l.cy + y * 330 * dt)); }
  if (etat === 'finale' || etat === 'fin') { l.cx = Math.max(560, Math.min(820, l.cx)); l.cy = Math.max(120, Math.min(185, l.cy)); }
  monde.pas(dt);
  for (const e of monde.evenements) {
    if (etat !== 'titre') { son.effet(e.type, e.v); if (etat === 'jeu') { const g = ({ plouf: 'bain', hurle: 'loup', sifflet: 'douane', insomnie: 'reveil', crue: 'crue' } as Record<string, string>)[e.type]; if (g) griefs[g] = (griefs[g] ?? 0) + (g === 'bain' ? 1 : 2); } }
    scene.reagir(e, monde);
  }
  monde.evenements.length = 0;
}

function image(t: number) {
  requestAnimationFrame(image);
  const dt = Math.min(0.1, (t - dernier) / 1000 || 0); dernier = t;
  preparer(monde);
  const marche = etat === 'titre' || etat === 'finale' || etat === 'fin' || (etat === 'jeu' && scene.rideau < 0.35);
  if (etat !== 'pause') temps += dt;
  if (marche) { reste += dt; let n = 0; while (reste >= PAS && n++ < 6) { avancer(PAS); reste -= PAS; } if (n > 6) reste = 0; }
  if (etat === 'jeu' && monde.fini) { tempsFini += dt; const attente = monde.fini === 'victoire' ? 2.4 : 1.8; if (rang === 8 && monde.fini === 'victoire') { if (tempsFini > 0.6) finale(); } else if (tempsFini > attente) bilan(); }
  if (etat === 'finale') {
    tempsFinale += dt; scene.miel = Math.min(1, scene.miel + dt / 7);
    const i = LEGENDES.findLastIndex(([q]) => tempsFinale > q); if (i !== legende) { legende = i; ecran.innerHTML = i < 0 ? '' : `<div class="legende">${LEGENDES[i][1]}</div>`; if (i > 0) son.effet('cloche', 0.7); scene.reagir({ type: 'victoire', x: 640, h: 400 }, monde); }
    if (tempsFinale > 28) fin();
  }
  son.dos = !monde.lune.face; son.orage = etat === 'jeu' && monde.orage > 0; son.tension = Math.max(...monde.reverberes) / 4; son.mer(monde.mer.agitation, etat !== 'jeu');
  const conseil = etat === 'jeu' && !monde.fini && scene.rideau < 0.2 ? nuit.guide(monde) : null;
  scene.dessiner(monde, temps, dt, conseil, tenue);
}

// Pour les essais automatiques seulement : ouvrir le jeu avec #essai à la fin de l'adresse.
const essai = location.hash === '#essai';
if (essai) Object.assign(window, { __jeu: { get etat() { return etat; }, get monde() { return monde; }, get rang() { return rang; }, scene, son, avancer, ouvrirCarton, get rideau() { return scene.rideau; } } });

Promise.all([chargerPapiers(), document.fonts.load('20px Federo'), document.fonts.load('20px "Elsie Swash Caps"')]).then(() => { titre(); scene.rideau = 1; requestAnimationFrame(image); });
