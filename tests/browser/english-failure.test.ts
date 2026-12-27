// A damaged installation: neither the translator nor the text reader can load.
import { cpSync, linkSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { drag, english, expect, finished, from, openArea, readDone, test, texts } from './fixture.ts';

const broken = '.cache/dist-broken', missing = /^(decoder|reader)/;
test.use({ build: broken });
test.setTimeout(90_000);
test.beforeAll(() => {
  const folders = ['model', 'ocr'];
  rmSync(broken, { recursive: true, force: true });
  for (const d of folders) mkdirSync(`${broken}/${d}`, { recursive: true });
  for (const f of readdirSync(from)) if (!folders.includes(f)) cpSync(`${from}/${f}`, `${broken}/${f}`, { recursive: true });
  for (const d of folders) for (const f of readdirSync(`${from}/${d}`)) if (!missing.test(f)) linkSync(`${from}/${d}/${f}`, `${broken}/${d}/${f}`);
});
test('Roman Urdu stays and a clear message appears', async ({ ext }) => {
  await ext.page.goto(ext.url + '/english');
  await ext.use('#book');
  await finished(ext.page);
  await expect(english(ext.page)).toContainText('The English translation could not be made. The Roman Urdu above is not affected.');
  await expect(texts(ext.page)).toHaveText(['یہ ایک کتاب ہے۔', 'Ye ek kitaab hai.']);
  // The same for a picture.
  await ext.page.goto(ext.url + '/area');
  await ext.grant();
  await openArea(ext);
  await drag(ext.page, 300, 180, 900, 290);
  const seen = await readDone(ext.worker);
  expect(seen.all).toContain('The picture could not be read because of an error.');
  expect([seen.text, seen.roman]).toEqual([null, null]);
});
