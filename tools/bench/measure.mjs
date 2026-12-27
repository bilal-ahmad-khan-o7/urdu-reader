// Load time, time per sentence and memory of the built extension itself, using its own hidden translator page.
// node measure.mjs <dist folder...>
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { cpus } from 'node:os';
import path from 'node:path';
const set = JSON.parse(readFileSync('.cache/testset.json', 'utf8'));
const pick = (name, n) => { const a = set.filter((x) => x.set === name); return Array.from({ length: n }, (_, i) => a[Math.floor((i * a.length) / n)].ur); };
const texts = { quotes: pick('quotes', 12), everyday: pick('everyday', 12), news: pick('news', 8) };
const middle = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log(cpus()[0].model.trim());

async function once(dist) {
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', headless: true, args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, '--host-resolver-rules=MAP * ~NOTFOUND'] });
  try {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    const memory = async () => {
      const s = await context.browser().newBrowserCDPSession();
      const { processInfo } = await s.send('SystemInfo.getProcessInfo');
      const ids = processInfo.filter((p) => p.type === 'renderer').map((p) => p.id).join(',');
      const [now, peak] = execFileSync('powershell', ['-NoProfile', '-Command', `$p = Get-Process -Id ${ids} | Sort-Object PrivateMemorySize64 -Descending | Select-Object -First 1; $p.PrivateMemorySize64; $p.PeakPagedMemorySize64`], { encoding: 'utf8' }).trim().split(/\s+/).map((n) => Math.round(Number(n) / 1e6));
      return { now, peak };
    };
    await worker.evaluate(() => {
      const waiting = {};
      chrome.runtime.onMessage.addListener((m, _s, reply) => {
        if (m.type !== 'english') return;
        if (m.state.status !== 'working') waiting[m.id]?.(m.state);
        reply(true);
      });
      globalThis.ask = async (text) => {
        const t = performance.now(), id = crypto.randomUUID();
        const state = await new Promise((done) => { waiting[id] = done; chrome.runtime.sendMessage({ type: 'translate', id, text }); });
        return { ms: performance.now() - t, state };
      };
    });
    const before = await memory();
    const first = await worker.evaluate(async () => {
      const t = performance.now();
      await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['WORKERS'], justification: 'measure' });
      const { state } = await globalThis.ask('یہ ایک کتاب ہے۔');
      return { ms: performance.now() - t, state };
    });
    const loaded = await memory();
    const times = {};
    for (const [name, list] of Object.entries(texts)) times[name] = middle(await worker.evaluate(async (l) => { const o = []; for (const t of l) o.push((await globalThis.ask(t)).ms); return o; }, list));
    return { first: first.ms, answer: first.state.text, before: before.now, loaded: loaded.now, ...times, used: (await memory()).now, peak: (await memory()).peak };
  } finally { await context.close(); }
}
for (const name of process.argv.slice(2)) {
  const dist = path.resolve(name), runs = [];
  for (let i = 0; i < 3; i++) runs.push(await once(dist));
  const m = (k) => Math.round(middle(runs.map((r) => r[k])));
  const files = readdirSync(dist, { recursive: true }).map((f) => path.join(dist, String(f))).filter((f) => statSync(f).isFile());
  console.log(name, JSON.stringify({ firstEnglishMs: runs.map((r) => Math.round(r.first)), quoteMs: m('quotes'), everydayMs: m('everyday'), newsMs: m('news'), memoryBeforeMB: m('before'), memoryLoadedMB: m('loaded'), memoryAfterUseMB: m('used'), memoryPeakMB: m('peak'), sizeMB: Math.round(files.reduce((s, f) => s + statSync(f).size, 0) / 1e5) / 10, answer: runs[0].answer }));
}
