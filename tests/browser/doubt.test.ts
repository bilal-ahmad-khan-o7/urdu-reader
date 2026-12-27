// What the user sees when the reader is unsure. Uses a stand-in reader, which also proves that the reader can be swapped.
import { build } from 'esbuild';
import { cpSync, linkSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { drag, englishDone, expect, type Ext, from, look, openArea, press, readDone, test } from './fixture.ts';

const fake = '.cache/dist-fake';
test.use({ build: fake });
test.describe.configure({ mode: 'default' });
test.setTimeout(60_000);
test.beforeAll(async () => {
  rmSync(fake, { recursive: true, force: true });
  mkdirSync(`${fake}/model`, { recursive: true });
  for (const f of readdirSync(from)) if (f !== 'model' && f !== 'ocr') cpSync(`${from}/${f}`, `${fake}/${f}`, { recursive: true });
  for (const f of readdirSync(`${from}/model`)) linkSync(`${from}/model/${f}`, `${fake}/model/${f}`);
  await build({
    entryPoints: { offscreen: 'src/offscreen/main.ts' }, outdir: fake, bundle: true, minify: true, format: 'esm', target: 'chrome120', logLevel: 'warning', allowOverwrite: true,
    plugins: [{ name: 'swap', setup: (b) => { b.onResolve({ filter: /ocr\/reader\.ts$/ }, () => ({ path: path.resolve('tests/fixtures/fake-reader.ts') })); } }],
  });
});

async function readColour(ext: Ext, colour: string) {
  await ext.page.goto(ext.url + '/blank');
  await ext.page.evaluate((c) => { document.body.style.cssText = `margin:0;height:100vh;background:${c}`; }, colour);
  await ext.grant();
  await openArea(ext);
  await drag(ext.page, 200, 100, 500, 200);
  return readDone(ext.worker);
}

test('single doubtful words are marked, and the results say so', async ({ ext }) => {
  let seen = await readColour(ext, 'red');
  expect(seen.text).toBe('یہ ایک کتاب ہے۔');
  expect(seen.marks).toEqual(['کتاب']);
  expect(seen.all).toContain('The reader is not sure about the marked word.');
  expect(seen.all).toContain('Made from text with doubtful words, so parts can be wrong:');
  expect(seen.roman).toBe('Ye ek kitaab hai.');
  await ext.page.screenshot({ path: 'test-results/doubt-word.png' });
  // Redo means that the user has checked it.
  await press(ext.page, ext.worker, 'Redo');
  await expect.poll(async () => (await look(ext.worker))!.marks).toEqual([]);
  seen = (await look(ext.worker))!;
  expect(seen.all).not.toContain('doubtful');
});

test('mostly doubtful text gives no Roman Urdu or English until the user agrees', async ({ ext }) => {
  const seen = await readColour(ext, 'lime');
  expect(seen.all).toContain('The reader is not sure about most of this text.');
  expect(seen.marks).toHaveLength(4);
  expect([seen.roman, seen.english]).toEqual([null, null]);
  await ext.page.waitForTimeout(700);
  expect((await look(ext.worker))!.roman).toBeNull();
  await ext.page.screenshot({ path: 'test-results/doubt-most.png' });
  await press(ext.page, ext.worker, 'Use this text');
  expect((await englishDone(ext.worker)).roman).toBe('Ye ek kitaab hai.');
});

test('unreadable text is reported, never shown as text', async ({ ext }) => {
  const seen = await readColour(ext, 'blue');
  expect(seen.all).toContain('No readable text was found.');
  expect(seen.text).toBeNull();
  expect(seen.all).not.toContain('قلفث');
  await press(ext.page, ext.worker, 'Show skipped text (1)');
  expect((await look(ext.worker))!.all).toContain('Skipped: too unclear to read');
});

test('English words around the Urdu stay exactly as they are', async ({ ext }) => {
  const seen = await readColour(ext, 'black');
  expect(seen.roman).toMatch(/^My \S+ kitaab is here$/);
  expect(seen.dir).toBe('ltr');
  expect((await englishDone(ext.worker)).english).toMatch(/^My .*book.* is here$/);
});
