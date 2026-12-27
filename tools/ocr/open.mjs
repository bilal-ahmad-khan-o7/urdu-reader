// Opens the comparison page inside a Chrome extension, as the real one would run.
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, cpSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export async function openOcr(name = 'main', script = 'tools/ocr/page.ts', ready = 'run') {
  const dir = path.resolve(`.cache/bench-ocr-${process.pid}`);
  mkdirSync(`${dir}/tess/core`, { recursive: true });
  copyFileSync('tools/bench/manifest.json', `${dir}/manifest.json`);
  writeFileSync(`${dir}/sw.js`, '');
  writeFileSync(`${dir}/page.html`, '<!doctype html><title>ocr</title><script type="module" src="page.js"></script>');
  for (const f of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) copyFileSync(`node_modules/onnxruntime-web/dist/${f}`, `${dir}/${f}`);
  copyFileSync('node_modules/tesseract.js/dist/worker.min.js', `${dir}/tess/worker.min.js`);
  for (const f of readdirSync('node_modules/tesseract.js-core')) if (/lstm/.test(f)) copyFileSync(`node_modules/tesseract.js-core/${f}`, `${dir}/tess/core/${f}`);
  for (const k of ['best', 'int', 'fast']) { mkdirSync(`${dir}/tess/${k}`); cpSync(`.cache/ocr/models/tess/${k}-urd.traineddata`, `${dir}/tess/${k}/urd.traineddata`); }
  cpSync('.cache/ocr/models/tess/int-eng.traineddata', `${dir}/tess/int/eng.traineddata`);
  if (!existsSync('.cache/ocr/real') || readdirSync('.cache/ocr/real').length !== readdirSync('test-images').length) cpSync('test-images', '.cache/ocr/real', { recursive: true }); // work on a copy; never link to the originals
  mkdirSync(`${dir}/ocrfiles`);
  for (const [to, from] of [['vocab.json', 'pg/vocab.json'], ['reader.onnx', 'pg/model_int8.onnx'], ['finder.onnx', 'pgshared/det_dbnet_v2.onnx']]) copyFileSync(`.cache/ocr/models/${from}`, `${dir}/ocrfiles/${to}`);
  const links = { ocr: '.cache/ocr', model: '.cache/models/it2slim' };
  for (const [name, to] of Object.entries(links)) symlinkSync(path.resolve(to), `${dir}/${name}`, 'junction');
  await build({ entryPoints: { page: script }, outdir: dir, bundle: true, format: 'esm', target: 'chrome120', logLevel: 'warning' });
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', headless: true, args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`] });
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker')), page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') console.log('page:', m.text().slice(0, 300)); });
  page.on('pageerror', (e) => console.log('page:', String(e).slice(0, 300)));
  await page.goto(`${worker.url().replace('sw.js', '')}page.html`);
  await page.waitForFunction((r) => r in globalThis, ready);
  const memory = async () => {
    const { processInfo } = await (await context.browser().newBrowserCDPSession()).send('SystemInfo.getProcessInfo');
    const ids = processInfo.filter((p) => p.type === 'renderer').map((p) => p.id);
    return Math.round(Number(execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${ids.join(',')} | Sort-Object PrivateMemorySize64 -Descending | Select-Object -First 1).PrivateMemorySize64`])) / 1e6);
  };
  // Remove the link first, so that deleting the folder cannot reach the files it points to.
  const close = async () => { await context.close(); for (const l of Object.keys(links)) rmSync(`${dir}/${l}`); rmSync(dir, { recursive: true, force: true }); };
  // Found lines are kept on disk: finding them is slow, and tuning the cleanup does not change them.
  const store = `.cache/ocr/lines-${name}.json`, known = existsSync(store) ? JSON.parse(readFileSync(store, 'utf8')) : {};
  const run = async (items, options, fresh = false) => {
    const key = (i) => `${options.finder}|${options.see ?? 'none'}${options.zoom ? '+zoom' : ''}|${i.url}|${i.box ?? ''}`;
    const out = await page.evaluate(([i, o]) => globalThis.run(i, o), [items.map(({ url, box }) => ({ url, box, lines: fresh ? undefined : known[key({ url, box })] })), options]);
    if (options.finder === 'pg' || options.finder === 'paddle') { items.forEach((i, n) => { known[key(i)] = out[n].found; }); writeFileSync(store, JSON.stringify(known)); }
    return out;
  };
  return { page, memory, close, run };
}
const table = (file) => readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l && l[0] !== '#').map((l) => l.split('\t'));
export const real = () => table('private/ocr-labels.tsv').map(([file, split, source, style, box, text]) => ({ url: `/ocr/real/${encodeURIComponent(file)}`, file, split, source, style, box: box.split(',').map(Number), lines: text.split('|') }));
export const generated = () => table('.cache/ocr/generated/labels.tsv').map(([file, split, source, style, box, text]) => ({ url: `/ocr/generated/${file}`, file, split, source, style, box: box.split(',').map(Number), lines: [text] }));
const made = (set) => () => table(`.cache/ocr/${set}/labels.tsv`).map(([file, split, source, style, box, text]) => ({ url: `/ocr/${set}/${file}`, file, split, source, style, box: box.split(',').map(Number), lines: [text] }));
export const mixed = made('mixed'), captions = made('captions');
