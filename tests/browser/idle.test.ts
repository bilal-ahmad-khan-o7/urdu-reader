// The hidden page with both models closes itself when nothing has been asked for a while. Same code, shorter wait.
import { build } from 'esbuild';
import { cpSync, linkSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { drag, englishDone, expect, from, openArea, test } from './fixture.ts';

const quick = '.cache/dist-idle', WAIT = 4_000;
test.use({ build: quick });
test.setTimeout(90_000);
test.beforeAll(async () => {
  rmSync(quick, { recursive: true, force: true });
  for (const d of ['model', 'ocr']) { mkdirSync(`${quick}/${d}`, { recursive: true }); for (const f of readdirSync(`${from}/${d}`)) linkSync(`${from}/${d}/${f}`, `${quick}/${d}/${f}`); }
  for (const f of readdirSync(from)) if (f !== 'model' && f !== 'ocr') cpSync(`${from}/${f}`, `${quick}/${f}`, { recursive: true });
  await build({
    entryPoints: { offscreen: 'src/offscreen/main.ts' }, outdir: quick, bundle: true, minify: true, format: 'esm', target: 'chrome120', logLevel: 'warning', allowOverwrite: true,
    plugins: [{ name: 'shorter', setup: (b) => { b.onLoad({ filter: /offscreen[\\/]main\.ts$/ }, ({ path }) => {
      const code = readFileSync(path, 'utf8');
      if (!code.includes('5 * 60_000')) throw new Error('The waiting time has moved');
      return { contents: code.replace('5 * 60_000', String(WAIT)), loader: 'ts' };
    }); } }],
  });
});

test('memory is freed when idle, and the next picture still works', async ({ ext }) => {
  const running = () => ext.worker.evaluate(async () => (await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT' as chrome.runtime.ContextType] })).length);
  const once = async () => {
    await ext.page.goto(ext.url + '/area');
    await ext.grant();
    await openArea(ext);
    const t = (await ext.page.locator('#t').boundingBox())!;
    await drag(ext.page, t.x - 12, t.y - 4, t.x + t.width + 12, t.y + t.height + 4);
    return englishDone(ext.worker);
  };
  expect((await once()).english).toMatch(/book/);
  expect(await running()).toBe(1);
  await ext.page.waitForTimeout(WAIT / 2);
  expect(await running()).toBe(1); // not too early
  await expect.poll(running, { timeout: WAIT + 2_000 }).toBe(0);
  expect((await once()).english).toMatch(/book/);
});
