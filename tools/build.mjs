// Bundles everything into dist/, which Chrome loads directly.
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';

if (!existsSync('src/languages/ur/data/words.json')) throw new Error('Word list missing. Run: npm run data');
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
const common = { bundle: true, minify: true, charset: 'utf8', target: 'chrome120', outdir: 'dist', loader: { '.css': 'text' }, logLevel: 'warning' };
await Promise.all([
  build({ ...common, format: 'iife', entryPoints: { background: 'src/background/main.ts', popup: 'src/content/popup.ts' } }),
  build({ ...common, format: 'esm', entryPoints: { result: 'src/content/result.ts', toolbar: 'src/toolbar/toolbar.ts' } }),
]);
for (const [from, to] of [['src/manifest.json', 'manifest.json'], ['src/content/result.html', 'result.html'], ['src/toolbar/toolbar.html', 'toolbar.html'], ['src/toolbar/page.css', 'page.css'], ['THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.md']]) cpSync(from, `dist/${to}`);
console.log('Built dist/');
