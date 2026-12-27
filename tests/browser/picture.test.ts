// Pictures in the real extension, with the real bundled reader and the network blocked.
import { areaOpen, drag, englishDone, expect, imageMenu, look, lookInWindow, openArea, press, readDone, shortcut, test } from './fixture.ts';

test.describe.configure({ mode: 'default' }); // in one browser, so the models are loaded once
test.setTimeout(90_000);

test('Select area: from a drawn box to Roman Urdu and English, offline', async ({ ext }) => {
  const requests: string[] = [];
  await ext.page.goto(ext.url + '/area');
  ext.context.on('request', (r) => { if (!r.url().startsWith('chrome-extension://')) requests.push(r.url()); });
  await ext.context.setOffline(true);
  try {
    await ext.grant();
    await openArea(ext);
    await ext.page.screenshot({ path: 'test-results/area.png' });
    const t = (await ext.page.locator('#t').boundingBox())!;
    await drag(ext.page, t.x - 12, t.y - 4, t.x + t.width + 12, t.y + t.height + 4);
    await expect(areaOpen(ext.page)).toHaveCount(0);
    const first = (await look(ext.worker))!;
    expect(first.busy).toBe(true);
    // First use: the card says that the reader is loading, with a progress bar.
    const notes = new Set<string>(), bars = new Set<number>();
    for (let s = first; s.busy; s = (await look(ext.worker))!) { notes.add(/Loading the text reader|Reading the picture/.exec(s.all)?.[0] ?? ''); if (s.progress !== null) bars.add(s.progress); }
    expect([...notes]).toContain('Loading the text reader');
    expect(bars.size).toBeGreaterThan(1);
    const read = await readDone(ext.worker);
    expect(read.text).toBe('یہ ایک بہت اچھی کتاب ہے۔');
    expect(read.roman).toBe('Ye ek bahut achi kitaab hai.');
    expect(read.dir).toBe('rtl');
    expect(read.buttons).toHaveProperty('Select the area again');
    const done = await englishDone(ext.worker);
    expect(done.english).toMatch(/good book\.$/);
    await ext.page.screenshot({ path: 'test-results/area-card.png' });
    expect(requests).toEqual([]);
  } finally {
    await ext.context.setOffline(false);
  }
});

test('Redo uses the corrected text; the old results are marked as old until then', async ({ ext }) => {
  await ext.page.goto(ext.url + '/area');
  await ext.grant();
  await openArea(ext);
  const t = (await ext.page.locator('#t').boundingBox())!;
  await drag(ext.page, t.x - 12, t.y - 4, t.x + t.width + 12, t.y + t.height + 4);
  const { box } = await readDone(ext.worker);
  await ext.page.mouse.click(box!.x + 30, box!.y + box!.h / 2);
  await ext.page.keyboard.press('Control+A');
  await ext.page.keyboard.type('وہ گھر گیا <b>');
  await ext.page.screenshot({ path: 'test-results/area-edited.png' });
  await press(ext.page, ext.worker, 'Redo');
  await expect.poll(async () => (await look(ext.worker))!.roman).toBe('Wo ghar gaya <b>');
  expect((await englishDone(ext.worker)).english).toMatch(/^He (went|has gone) home/);
  // An emptied box gives a clear message, and Ctrl+Enter works too.
  await ext.page.mouse.click(box!.x + 30, box!.y + box!.h / 2);
  await ext.page.keyboard.press('Control+A');
  await ext.page.keyboard.press('Delete');
  await ext.page.keyboard.press('Control+Enter');
  await expect.poll(async () => (await look(ext.worker))!.all).toContain('The box is empty.');
});

test('a moving picture stays as it was when the shortcut was pressed', async ({ ext }) => {
  await ext.page.goto(ext.url + '/moving');
  await ext.grant();
  await openArea(ext);
  await ext.page.evaluate(() => (window as any).next()); // the video goes on underneath
  const t = (await ext.page.locator('#t').boundingBox())!;
  await drag(ext.page, 400, t.y - 6, 900, t.y + t.height + 6);
  expect((await readDone(ext.worker)).text).toBe('یہ ایک کتاب ہے۔');
  // A wide preview must not cover the close button.
  await press(ext.page, ext.worker, 'Close');
  await expect.poll(() => look(ext.worker)).toBeNull();
});

test('Escape cancels, a click does nothing, Enter reads everything', async ({ ext }) => {
  await ext.page.goto(ext.url + '/area');
  await ext.grant();
  await openArea(ext);
  await ext.page.mouse.click(300, 300);
  await expect(areaOpen(ext.page)).toHaveCount(1);
  await ext.page.keyboard.press('Escape');
  await expect(areaOpen(ext.page)).toHaveCount(0);
  expect(await look(ext.worker)).toBeNull();
  await openArea(ext);
  await ext.page.keyboard.press('Enter');
  expect((await readDone(ext.worker)).text).toBe('یہ ایک بہت اچھی کتاب ہے۔\nوہ گھر جا رہا ہے۔');
});

test('no text: says so, shows no results, and offers the area tool with a new picture', async ({ ext }) => {
  await ext.page.goto(ext.url + '/blank');
  await ext.grant();
  await openArea(ext);
  await drag(ext.page, 200, 200, 600, 400);
  const seen = await readDone(ext.worker);
  expect(seen.all).toContain('No readable text was found.');
  expect([seen.text, seen.roman, seen.english]).toEqual([null, null, null]);
  await press(ext.page, ext.worker, 'Select the area again');
  await expect(areaOpen(ext.page)).toHaveCount(1);
  expect(await look(ext.worker)).toBeNull();
});

test('right-clicked image: outlines on the image, username skipped but available', async ({ ext }) => {
  await ext.page.goto(ext.url + '/image');
  await ext.grant();
  await imageMenu(ext.worker, ext.url + '/caption.png');
  await expect.poll(() => look(ext.worker)).not.toBeNull();
  let seen = await readDone(ext.worker);
  expect(seen.preview).toEqual([800, 300]); // the image's own pixels, not the smaller copy on screen
  expect(seen.text).toBe('یہ ایک بہت اچھی کتاب ہے۔');
  expect(seen.outlines.map((o) => o.kind).sort()).toEqual(['skipped', 'text']);
  // The text is at 90 to 160 of 300 pixels; the image is shown at 70% and starts at (60, 40).
  const o = seen.outlines.find((x) => x.kind === 'text')!.rect;
  expect(o.y).toBeGreaterThan(40 + 60 * 0.7); expect(o.y + o.h).toBeLessThan(40 + 190 * 0.7);
  expect(o.x + o.w).toBeGreaterThan(60 + 720 * 0.7); expect(o.x + o.w).toBeLessThan(60 + 790 * 0.7);
  expect(seen.buttons).toHaveProperty('Missed something? Select the area');
  await ext.page.screenshot({ path: 'test-results/image.png' });
  // The outlines stay on the image when the page scrolls.
  await ext.page.evaluate(() => scrollTo(0, 30));
  await expect.poll(async () => Math.round((await look(ext.worker))!.outlines.find((x) => x.kind === 'text')!.rect.y)).toBe(Math.round(o.y - 30));
  await press(ext.page, ext.worker, 'Show skipped text (1)');
  seen = (await look(ext.worker))!;
  expect(seen.all).toContain('some.reader');
  expect(seen.all).toContain('Skipped: a username');
  await ext.page.screenshot({ path: 'test-results/image-skipped.png' });
  await press(ext.page, ext.worker, 'Add');
  expect((await look(ext.worker))!.text).toContain('some.reader');
  await ext.page.keyboard.press('Escape');
  await expect(ext.page.locator('urdu-reader-outlines')).toHaveCount(0);
});

test('an image from another website is read from the picture of the page', async ({ ext }) => {
  await ext.page.goto(ext.url + '/other');
  await ext.grant();
  await imageMenu(ext.worker, (await ext.page.locator('#far').getAttribute('src'))!);
  await expect.poll(() => look(ext.worker)).not.toBeNull();
  const seen = await readDone(ext.worker);
  expect(seen.preview[0]).toBeLessThan(800); // as large as on screen
  expect(seen.text).toBe('یہ ایک بہت اچھی کتاب ہے۔');
  expect(seen.outlines.map((o) => o.kind)).toContain('text');
  // The page's own scripts cannot look into the card.
  expect(await ext.page.evaluate(() => document.querySelector('urdu-reader-popup')!.shadowRoot)).toBeNull();
});

test('an image in a frame of another website: opens the area tool and says why', async ({ ext }) => {
  await ext.page.goto(ext.url + '/farframe');
  await ext.grant();
  const frameId = await ext.worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    return chrome.scripting.executeScript({ target: { tabId: tab!.id!, allFrames: true }, func: () => location.host }).then((r) => r.length);
  });
  expect(frameId).toBe(1); // Chrome gives access to the page only, not to the frame
  await imageMenu(ext.worker, 'http://127.0.0.1/caption.png', 99_999);
  await expect(areaOpen(ext.page)).toHaveCount(1);
  await drag(ext.page, 100, 80, 660, 180);
  expect((await readDone(ext.worker)).text).toContain('کتاب');
});

test('outlines fit an image with borders and empty sides', async ({ ext }) => {
  await ext.page.goto(ext.url + '/fit');
  await ext.grant();
  await imageMenu(ext.worker, ext.url + '/caption.png');
  await expect.poll(() => look(ext.worker)).not.toBeNull();
  const seen = await readDone(ext.worker), o = seen.outlines.find((x) => x.kind === 'text')!.rect;
  await ext.page.screenshot({ path: 'test-results/image-fit.png' });
  // 800x300 inside 500x400 is drawn 500x187.5, starting (400 - 187.5) / 2 from the top, inside border and padding.
  const top = 40 + 15 + 106.25, k = 500 / 800;
  expect(o.y).toBeGreaterThan(top + 60 * k); expect(o.y + o.h).toBeLessThan(top + 190 * k);
});

test('works under a strict security policy and inside a page dialog', async ({ ext }) => {
  await ext.page.goto(ext.url + '/strict');
  await ext.grant();
  await openArea(ext);
  await drag(ext.page, 100, 40, 545, 125);
  expect((await readDone(ext.worker)).text).toBe('یہ ایک بہت اچھی کتاب ہے۔');
  await ext.page.goto(ext.url + '/modal');
  await ext.grant();
  await openArea(ext);
  const d = (await ext.page.locator('dialog div').boundingBox())!;
  await drag(ext.page, d.x - 5, d.y - 3, d.x + d.width + 8, d.y + d.height + 3);
  expect((await readDone(ext.worker)).text).toBe('یہ ایک کتاب ہے۔');
  await press(ext.page, ext.worker, 'Close');
  await expect.poll(() => look(ext.worker)).toBeNull();
});

test('a page that Chrome protects: the frozen picture opens in our own window', async ({ ext }) => {
  await ext.page.goto('chrome://version');
  await ext.grant();
  const opened = ext.context.waitForEvent('page', (p) => p.url().endsWith('result.html'));
  await shortcut(ext.worker);
  const window = await opened;
  await expect(areaOpen(window)).toHaveCount(1);
  await window.waitForTimeout(200);
  await window.screenshot({ path: 'test-results/window-area.png' });
  await drag(window, 20, 20, 400, 120);
  await expect.poll(async () => (await lookInWindow(window))?.busy, { timeout: 30_000 }).toBe(false);
  const seen = (await lookInWindow(window))!;
  await window.screenshot({ path: 'test-results/window-card.png' });
  expect(seen.preview[0]).toBeGreaterThan(100);
  expect(seen.all).toMatch(/Text in the picture|No readable text was found/);
  await window.keyboard.press('Escape');
});
