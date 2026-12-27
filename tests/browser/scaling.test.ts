// The box must cut out exactly what is under it, at every page zoom and Windows display scaling.
// Runs once per display scaling (see playwright.config.ts). No model is needed for this.
import { drag, expect, look, openArea, test } from './fixture.ts';

test.use({ translator: 'silent' });
test.describe.configure({ mode: 'default' });
test.setTimeout(40_000);

for (const zoom of [0.5, 0.8, 1, 1.1, 1.5, 2]) {
  test(`page zoom ${Math.round(zoom * 100)}%`, async ({ ext, scale }) => {
    await ext.page.goto(ext.url + '/block');
    await ext.grant();
    await ext.worker.evaluate(async (z) => { const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); await chrome.tabs.setZoom(tab!.id!, z); }, zoom);
    await expect.poll(() => ext.page.evaluate(() => devicePixelRatio)).toBeCloseTo(zoom * scale, 2);
    await ext.page.evaluate(() => scrollTo(0, 60));
    await ext.page.waitForTimeout(300); // until the new zoom is really on screen
    const r = await ext.page.evaluate(() => { const b = document.getElementById('t')!.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
    await openArea(ext);
    await drag(ext.page, r.x, r.y, r.x + r.w, r.y + r.h); // the test mouse follows the page zoom by itself
    await expect.poll(() => look(ext.worker)).not.toBeNull();
    const { preview: [w, h], colours } = (await look(ext.worker))!, all = w * h, k = zoom * scale;
    // In the screen's own pixels, so nothing is lost on a sharp display. At most 2 pixels off at each edge.
    expect(Math.abs(w - 240 * k)).toBeLessThanOrEqual(2);
    expect(Math.abs(h - 60 * k)).toBeLessThanOrEqual(2);
    expect((colours.white ?? 0) / all).toBeLessThan((2 * 2 * (w + h)) / all);
    expect(colours.red! / all).toBeGreaterThan(0.7);
    expect(colours.blue! / all).toBeGreaterThan(0.08); // the thin frame is there on all sides
    await ext.worker.evaluate(async () => { const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); await chrome.tabs.setZoom(tab!.id!, 1); });
  });
}

test('zoomed in with two fingers', async ({ ext, scale }) => {
  await ext.page.goto(ext.url + '/block');
  await ext.grant();
  const session = await ext.context.newCDPSession(ext.page);
  await session.send('Input.synthesizePinchGesture' as any, { x: 200, y: 120, scaleFactor: 2, relativeSpeed: 4000 } as any);
  const v = await ext.page.evaluate(() => ({ s: visualViewport!.scale, x: visualViewport!.offsetLeft, y: visualViewport!.offsetTop }));
  expect(v.s).toBeGreaterThan(1.5);
  await openArea(ext);
  await ext.page.waitForTimeout(300);
  const at = (x: number, y: number) => [x - v.x, y - v.y] as const; // the test mouse follows the zoom, but not where the zoomed view starts
  await drag(ext.page, ...at(210, 130), ...at(450, 190));
  await expect.poll(() => look(ext.worker)).not.toBeNull();
  const { preview: [w, h], colours } = (await look(ext.worker))!;
  expect(Math.abs(w - 240 * v.s * scale)).toBeLessThanOrEqual(3);
  expect(colours.red! / (w * h)).toBeGreaterThan(0.7);
  expect((colours.white ?? 0) / (w * h)).toBeLessThan(0.03);
});
