// Joue la partie entière dans un vrai navigateur invisible, avec de vraies souris et touches.
// node outils/essai.mjs [chemin de index.html] [dossier de captures] [première nuit]
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const racine = path.resolve(import.meta.dirname, '..');
const page0 = path.resolve(process.argv[2] ?? path.join(racine, 'dist/index.html'));
const sortie = process.argv[3]; const premiere = +(process.argv[4] ?? 1);
const robot = (await build({ entryPoints: [path.join(racine, 'outils/robot.ts')], bundle: true, write: false, format: 'iife', globalName: 'Robot' })).outputFiles[0].text;

const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const p = await nav.newPage({ viewport: { width: 1280, height: 720 } });
const erreurs = [];
p.on('console', m => { if (['error', 'warning'].includes(m.type())) erreurs.push(m.text()); });
p.on('pageerror', e => erreurs.push(String(e.stack)));
await p.goto(pathToFileURL(page0).href + '#essai');
await p.addScriptTag({ content: robot });
await p.waitForSelector('#jouer');
const prise = n => (sortie ? p.screenshot({ path: path.join(sortie, n + '.png') }) : null);
if (sortie) fs.mkdirSync(sortie, { recursive: true });
if (premiere > 1) await p.evaluate(n => __jeu.ouvrirCarton(n - 1), premiere); else await p.click('#jouer');

for (let n = premiere; n <= 9; n++) {
  let essais = 0;
  for (;;) {
    await p.waitForSelector('#go, #refaire');
    await p.click((await p.$('#go')) ? '#go' : '#refaire');
    await p.mouse.move(640, 300); await p.mouse.down();
    let i = 0, demi = false;
    for (;;) {
      const e = await p.evaluate(() => { const m = __jeu.monde, o = Robot.jouer(m); return { etat: __jeu.etat, fini: m.fini, t: m.temps, d: m.duree, o, face: m.lune.face, rev: m.reverberes, v: m.voeux.map(v => `${v.id} ${v.fait.toFixed(0)}/${v.besoin}`).join(', ') }; });
      if (e.etat !== 'jeu' || e.fini) { console.log(`nuit ${n} : ${e.fini || e.etat} à ${e.t.toFixed(0)} s sur ${e.d.toFixed(0)}, réverbères ${e.rev}, ${e.v}`); await p.mouse.up(); if (e.fini === 'victoire') { await prise(`n${n}-fin`); essais = -1; } break; }
      // La main glisse vers la cible au lieu de s'y téléporter.
      const s = 1; await p.mouse.move(e.o.x * s, e.o.y * s, { steps: 5 });
      if (e.o.face !== e.face) { if (n % 2) await p.keyboard.press('Space'); else { await p.mouse.down({ button: 'right' }); await p.mouse.up({ button: 'right' }); } }
      if (!demi && e.t > 14) { demi = true; await prise(`n${n}-milieu`); }
      await p.waitForTimeout(170); i++;
    }
    if (essais === -1) break;
    if (++essais >= 3) { console.log(`nuit ${n} : abandon après 3 essais`); break; }
    await p.waitForSelector('#refaire'); await prise(`n${n}-defaite`);
  }
  if (n < 9) { await p.waitForSelector('#go', { timeout: 9000 }); await prise(`n${n}-bilan`); await p.click('#go'); await p.waitForTimeout(300); await p.waitForSelector('#menu'); }
}
await p.waitForTimeout(9000); await prise('finale-1'); await p.waitForTimeout(14500); await prise('finale-2');
await p.waitForSelector('#cr', { timeout: 15000 }); await prise('fin'); await p.click('#menu'); await p.waitForTimeout(2500); await prise('titre-apres');
console.log(erreurs.length ? 'ERREURS\n' + erreurs.join('\n') : 'console propre');
await nav.close();
