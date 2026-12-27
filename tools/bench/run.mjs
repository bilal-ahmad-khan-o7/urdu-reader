// Runs a translation model inside a real Chrome extension page and reports speed and memory.
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export async function openBench(name) {
  const dir = path.resolve(`.cache/bench-${name}-${process.pid}`);
  mkdirSync(dir, { recursive: true });
  copyFileSync('tools/bench/manifest.json', `${dir}/manifest.json`);
  writeFileSync(`${dir}/sw.js`, '');
  writeFileSync(`${dir}/page.html`, '<!doctype html><title>bench</title><script type="module" src="page.js"></script>');
  for (const f of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) copyFileSync(`node_modules/onnxruntime-web/dist/${f}`, `${dir}/${f}`);
  symlinkSync(path.resolve('.cache/models'), `${dir}/models`, 'junction');
  await build({ entryPoints: ['tools/bench/page.ts'], outdir: dir, bundle: true, format: 'esm', target: 'chrome120', loader: { '.css': 'text' }, logLevel: 'warning' });
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', headless: true, args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`] });
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') console.log('page:', m.text().slice(0, 400)); });
  await page.goto(`${worker.url().replace('sw.js', '')}page.html`);
  /** Memory of the page's own process, in MB. */
  const memory = async () => {
    const s = await context.browser().newBrowserCDPSession();
    const { processInfo } = await s.send('SystemInfo.getProcessInfo');
    const ids = processInfo.filter((p) => p.type === 'renderer').map((p) => p.id);
    const out = execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${ids.join(',')} | Sort-Object PrivateMemorySize64 -Descending | Select-Object -First 1).PrivateMemorySize64`]);
    return Math.round(Number(out) / 1e6);
  };
  const close = async () => { await context.close(); rmSync(`${dir}/models`); rmSync(dir, { recursive: true, force: true }); };
  return { load: (n) => page.evaluate((x) => globalThis.load(x), n), run: (t) => page.evaluate((x) => globalThis.run(x), t), whole: (t) => page.evaluate((x) => globalThis.whole(x), t), memory, close };
}
