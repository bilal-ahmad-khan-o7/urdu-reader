// Makes the store pictures with the real extension: npm run build, then npx playwright test -c tools/store
// The sentences were written for this. Photos: CC0, listed in tools/ocr/photos.lock.json. Never use the personal test images here.
import { mkdirSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { card, drag, type Ext, englishDone, expect, finished, imageMenu, look, openArea, readDone, test } from '../../tests/browser/fixture.ts';

const OUT = 'docs/store/screenshots';
const font = readFileSync('.cache/ocr/fonts/NotoNastaliqUrdu.ttf').toString('base64');
const FONT = `@font-face{font-family:Nastaliq;src:url(data:font/ttf;base64,${font})}`;
const photo = (n: number) => `data:image/jpeg;base64,${readFileSync(`.cache/ocr/photos/0${n}.jpg`).toString('base64')}`;
const STYLE = `${FONT}body{margin:0;background:#f3f1ec;color:#222;font:17px/1.6 'Segoe UI',sans-serif}header{padding:14px 32px;background:#fff;border-bottom:1px solid #ddd;font-weight:600}main{padding:24px 32px}img{display:block;border-radius:6px}`;

/** A photo, or a plain colour, with a caption drawn into it, as people share them. */
async function captioned(ext: Ext, n: number | null, text: string, size: number, top: number, extra = ''): Promise<string> {
  const p = await ext.context.newPage();
  await p.setViewportSize({ width: 960, height: 760 });
  await p.setContent(`<style>${FONT}body{margin:0;width:960px;height:760px;overflow:hidden;background:${n === null ? 'linear-gradient(160deg,#274b6d,#16283f)' : `url(${photo(n)}) center/cover`}}p{position:absolute;margin:0;left:0;right:0;top:${top}px;text-align:center;font:${size}px/2.1 Nastaliq;color:#fff;text-shadow:0 2px 6px #000a}small{position:absolute;right:26px;bottom:18px;font:22px 'Segoe UI';color:#fff}</style><p dir="rtl">${text}</p>${extra}`);
  await p.evaluate(() => document.fonts.ready);
  const png = await p.screenshot({ scale: 'css' });
  await p.close();
  await ext.page.bringToFront();
  return `data:image/png;base64,${png.toString('base64')}`;
}
async function open(ext: Ext, title: string, main: string): Promise<void> {
  await ext.page.goto(ext.url + '/blank');
  await ext.page.setContent(`<style>${STYLE}</style><header>${title}</header><main>${main}</main>`);
  await ext.page.evaluate(() => document.fonts.ready);
  await ext.grant();
}
async function save(page: Page, name: string): Promise<void> {
  const png = await page.screenshot({ path: `${OUT}/${name}.png` });
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1280, 800]);
}
async function result(ext: Ext) {
  const read = await readDone(ext.worker);
  if (!read.all.includes('Roman Urdu')) { await ext.page.screenshot({ path: 'test-results/store-problem.png' }); throw new Error(`No result on the card:\n${read.all}`); }
  return englishDone(ext.worker);
}
const report = (name: string, s: { text: string | null; marks: string[]; roman: string | null; english: string | null } | null) => console.log(name, JSON.stringify([s?.text, s?.roman, s?.english, s?.marks]));

// 1024 x 640 points at 125% are exactly 1280 x 800 pixels, and text stays readable when the store shrinks the picture.
test.use({ windowSize: { width: 1024, height: 640, deviceScaleFactor: 1.25 } });
test.beforeAll(() => { mkdirSync(OUT, { recursive: true }); });

test('select an area', async ({ ext }) => {
  const image = await captioned(ext, 6, 'شام کے وقت آسمان<br>بہت خوبصورت لگتا ہے۔', 58, 470);
  await open(ext, 'Evening walk', `<img src="${image}" width="640" height="507">`);
  await openArea(ext);
  const b = (await ext.page.locator('img').boundingBox())!;
  const box = [b.x + 110, b.y + 318, b.x + 530, b.y + 486] as const;
  await ext.page.mouse.move(box[0], box[1]);
  await ext.page.mouse.down();
  await ext.page.mouse.move(box[2] - 20, box[3] - 20);
  await ext.page.mouse.move(box[2], box[3]);
  await ext.page.waitForTimeout(200);
  await save(ext.page, '1-select-area');
  await ext.page.mouse.up();
  report('area', await result(ext));
  await save(ext.page, '2-result');
});

test('right-clicked image', async ({ ext }) => {
  const image = await captioned(ext, 7, 'ہر لمبا سفر<br>ایک چھوٹے قدم سے شروع ہوتا ہے۔', 54, 230, '<small>@forest.walks</small>');
  await open(ext, 'Pictures of the week', `<img src="${image}" width="560" height="443">`);
  await imageMenu(ext.worker, image);
  await expect.poll(() => look(ext.worker)).not.toBeNull();
  report('image', await result(ext));
  await save(ext.page, '3-image');
});

test('selected text', async ({ ext }) => {
  await open(ext, 'City guide', `<article dir="rtl" style="width:560px;margin-left:auto;font:23px/2.3 Nastaliq"><p id="p" style="margin:0">لاہور اپنے باغات اور پرانی عمارتوں کے لیے مشہور ہے۔ ہر سال ہزاروں لوگ یہاں سیر کرنے آتے ہیں۔</p><p>شام کو لوگ چائے پیتے ہیں اور دیر تک باتیں کرتے ہیں۔</p></article>`);
  await ext.use('#p');
  await expect(card(ext.page)).toHaveCount(1);
  await finished(ext.page);
  console.log('text', await card(ext.page).innerText());
  await save(ext.page, '4-selected-text');
});

test('mixed text', async ({ ext }) => {
  const image = await captioned(ext, null, 'اس بار میرا weekend<br>بہت اچھا گزرا۔', 64, 230);
  await open(ext, 'Holiday notes', `<img src="${image}" width="640" height="507">`);
  await openArea(ext);
  const b = (await ext.page.locator('img').boundingBox())!;
  await drag(ext.page, b.x + 70, b.y + 150, b.x + 570, b.y + 350);
  report('mixed', await result(ext));
  await save(ext.page, '5-mixed-text');
});

test('promo tile', async ({ ext }) => {
  const p = await ext.context.newPage();
  await p.setViewportSize({ width: 440, height: 280 });
  await p.setContent(`<style>${FONT}body{margin:0;width:440px;height:280px;overflow:hidden;background:linear-gradient(135deg,#0f8a70,#084f41);position:relative}svg{position:absolute;inset:0}b{position:absolute;left:0;right:0;text-align:center;font-weight:400;color:#fff}</style><svg viewBox="0 0 440 280" fill="none" stroke="#ffd27a" stroke-width="10" stroke-linecap="round"><path d="M92 82V62a16 16 0 0 1 16-16h20M312 46h20a16 16 0 0 1 16 16v20M348 198v20a16 16 0 0 1-16 16h-20M128 234h-20a16 16 0 0 1-16-16v-20"/></svg><b dir="rtl" style="top:28px;font:76px/1.9 Nastaliq">اردو</b><b style="top:166px;font:700 40px/1 'Segoe UI';color:#ffd27a">Urdu</b>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: 'docs/store/tile-440x280.png', scale: 'css' });
});
