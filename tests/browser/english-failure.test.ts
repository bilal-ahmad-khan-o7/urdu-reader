// A damaged installation: the translator cannot load, and Roman Urdu must not suffer.
import { cpSync, linkSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { english, expect, finished, test, texts } from './fixture.ts';

const broken = '.cache/dist-broken';
test.use({ build: broken });
test.setTimeout(90_000);
test.beforeAll(() => {
  const from = process.env.DIST ?? 'dist';
  rmSync(broken, { recursive: true, force: true });
  mkdirSync(`${broken}/model`, { recursive: true });
  for (const f of readdirSync(from)) if (f !== 'model') cpSync(`${from}/${f}`, `${broken}/${f}`);
  for (const f of readdirSync(`${from}/model`)) if (!f.startsWith('decoder')) linkSync(`${from}/model/${f}`, `${broken}/model/${f}`);
});
test('Roman Urdu stays and a clear message appears', async ({ ext }) => {
  await ext.page.goto(ext.url + '/english');
  await ext.use('#book');
  await finished(ext.page);
  await expect(english(ext.page)).toContainText('The English translation could not be made. The Roman Urdu above is not affected.');
  await expect(texts(ext.page)).toHaveText(['یہ ایک کتاب ہے۔', 'Ye ek kitaab hai.']);
});
