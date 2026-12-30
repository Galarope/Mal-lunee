// Assemble tout le jeu dans un seul fichier : dist/index.html (marche en file://).
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const s = f => path.join(racine, f);
const r = await build({
  entryPoints: [s('src/main.ts')], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8',
  loader: { '.jpg': 'dataurl', '.mp3': 'binary' }, legalComments: 'none',
});
const police = (nom, paquet, fichier) => `@font-face{font-family:"${nom}";src:url(data:font/woff2;base64,${fs.readFileSync(s(`node_modules/@fontsource/${paquet}/files/${fichier}`)).toString('base64')}) format("woff2");font-display:block}`;
const css = police('Federo', 'federo', 'federo-latin-400-normal.woff2') + police('Elsie Swash Caps', 'elsie-swash-caps', 'elsie-swash-caps-latin-400-normal.woff2')
  + `:root{--grain:url(data:image/jpeg;base64,${fs.readFileSync(s('src/assets/recycle.jpg')).toString('base64')})}`
  + fs.readFileSync(s('src/style.css'), 'utf8');
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = fs.readFileSync(s('src/index.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
fs.mkdirSync(s('dist'), { recursive: true });
fs.writeFileSync(s('dist/index.html'), html);
console.log(`dist/index.html : ${(html.length / 1048576).toFixed(2)} Mo`);
