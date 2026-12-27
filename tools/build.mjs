// Bundles everything into dist/, which Chrome loads directly.
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

if (!existsSync('src/languages/ur/data/words.json')) throw new Error('Word list missing. Run: npm run data');
// --model=opus builds the alternative translator into dist-opus/.
const MODEL = process.argv.includes('--model=opus') ? 'opus' : 'indictrans2';
const DIST = MODEL === 'opus' ? 'dist-opus' : 'dist';
const MODELS = { indictrans2: ['.cache/models/it2slim', ['encoder.onnx', 'bridge.onnx', 'decoder.onnx', 'source.json', 'target.json']], opus: ['.cache/models/opus', ['encoder_model.onnx', 'decoder_model_merged.onnx', 'tokenizer.json']] };
const [from, modelFiles] = MODELS[MODEL];
for (const f of modelFiles) if (!existsSync(`${from}/${f}`)) throw new Error(`Translation model missing (${from}/${f}). Run: npm run models`);
rmSync(DIST, { recursive: true, force: true });
mkdirSync(`${DIST}/model`, { recursive: true });
const common = { bundle: true, minify: true, charset: 'utf8', target: 'chrome120', outdir: DIST, define: { MODEL: JSON.stringify(MODEL) }, loader: { '.css': 'text' }, logLevel: 'warning' };
await Promise.all([
  build({ ...common, format: 'iife', entryPoints: { background: 'src/background/main.ts', popup: 'src/content/popup.ts' } }),
  build({ ...common, format: 'esm', entryPoints: { result: 'src/content/result.ts', toolbar: 'src/toolbar/toolbar.ts', offscreen: 'src/offscreen/main.ts' } }),
]);
for (const [from, to] of [['src/manifest.json', 'manifest.json'], ['src/content/result.html', 'result.html'], ['src/toolbar/toolbar.html', 'toolbar.html'], ['src/offscreen/offscreen.html', 'offscreen.html'], ['src/toolbar/page.css', 'page.css'], ['THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.md'], ['node_modules/@huggingface/tokenizers/LICENSE', 'LICENSE-APACHE-2.0.txt']]) cpSync(from, `${DIST}/${to}`);
for (const f of modelFiles) cpSync(`${from}/${f}`, `${DIST}/model/${f}`);
for (const f of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) cpSync(`node_modules/onnxruntime-web/dist/${f}`, `${DIST}/${f}`);
// The runtime mentions a help page in a warning. It is never opened, but keep the package free of web addresses.
const bundle = readFileSync(`${DIST}/offscreen.js`, 'utf8');
writeFileSync(`${DIST}/offscreen.js`, bundle.replaceAll('https://web.dev/cross-origin-isolation-guide/', 'the ONNX Runtime documentation'));
console.log(`Built ${DIST}/ with ${MODEL}`);
