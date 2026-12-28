// Bundles everything into dist/, which Chrome loads directly.
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

if (!existsSync('src/languages/ur/data/words.json')) throw new Error('Word list missing. Run: npm run data');
const DIST = 'dist', MODEL = '.cache/models/it2slim';
const modelFiles = ['encoder.onnx', 'bridge.onnx', 'decoder.onnx', 'source.json', 'target.json'];
for (const f of modelFiles) if (!existsSync(`${MODEL}/${f}`)) throw new Error(`Translation model missing (${MODEL}/${f}). Run: npm run models`);
const ocrFiles = Object.keys(JSON.parse(readFileSync('src/ocr/files.json', 'utf8')));
for (const f of ocrFiles) if (!existsSync(`.cache/models/ocr/${f}`)) throw new Error(`Text reader missing (.cache/models/ocr/${f}). Run: npm run models`);
rmSync(DIST, { recursive: true, force: true });
mkdirSync(`${DIST}/model`, { recursive: true });
mkdirSync(`${DIST}/ocr`);
const common = { bundle: true, minify: true, charset: 'utf8', target: 'chrome120', outdir: DIST, loader: { '.css': 'text' }, logLevel: 'warning' };
await Promise.all([
  build({ ...common, format: 'iife', entryPoints: { background: 'src/background/main.ts', popup: 'src/content/popup.ts', area: 'src/content/area.ts' } }),
  build({ ...common, format: 'esm', entryPoints: { result: 'src/content/result.ts', toolbar: 'src/toolbar/toolbar.ts', offscreen: 'src/offscreen/main.ts' } }),
]);
for (const [from, to] of [['src/manifest.json', 'manifest.json'], ['src/content/result.html', 'result.html'], ['src/toolbar/toolbar.html', 'toolbar.html'], ['src/offscreen/offscreen.html', 'offscreen.html'], ['src/toolbar/page.css', 'page.css'], ['THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.md'], ['node_modules/@huggingface/tokenizers/LICENSE', 'LICENSE-APACHE-2.0.txt'], ['licences/onnxruntime-ThirdPartyNotices.txt', 'onnxruntime-ThirdPartyNotices.txt'], ['licences/pg-ocr-NOTICE.txt', 'pg-ocr-NOTICE.txt']]) cpSync(from, `${DIST}/${to}`);
cpSync('src/icons', `${DIST}/icons`, { recursive: true });
for (const f of modelFiles) cpSync(`${MODEL}/${f}`, `${DIST}/model/${f}`);
for (const f of ocrFiles) cpSync(`.cache/models/ocr/${f}`, `${DIST}/ocr/${f}`);
for (const f of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) cpSync(`node_modules/onnxruntime-web/dist/${f}`, `${DIST}/${f}`);
// The runtime mentions a help page in a warning. It is never opened, but keep the package free of web addresses.
const bundle = readFileSync(`${DIST}/offscreen.js`, 'utf8');
writeFileSync(`${DIST}/offscreen.js`, bundle.replaceAll('https://web.dev/cross-origin-isolation-guide/', 'the ONNX Runtime documentation'));
console.log('Built dist/');
