// The full path on the project owner's own images: picture, text, Roman Urdu, English. The images and texts are private,
// so results go to private/stage4-originals.json and nothing about them is checked or printed here except times and memory.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { drag, englishDone, expect, imageMenu, look, openArea, readDone, test } from './fixture.ts';

const LIST = 'private/examples.json', LABELS = 'private/ocr-labels.tsv';
test.skip(!existsSync(LIST) || !existsSync('test-images'), 'private images are not here');
test.setTimeout(100_000);

test('the four original images, offline, both ways', async ({ ext }) => {
  const examples = JSON.parse(readFileSync(LIST, 'utf8')) as { image: string; urdu: string; roman: string; english: string }[];
  const boxes = new Map(readFileSync(LABELS, 'utf8').split(/\r?\n/).map((l) => l.split('\t')).map((c) => [c[0]!, (c[4] ?? '').split(',').map(Number)] as const));
  let working = false; // while false, requests are this test opening its own page
  const requests: string[] = [], results: object[] = [], times: string[] = [];
  await ext.page.setViewportSize({ width: 1280, height: 1000 });
  await ext.page.route('**/private/*', (r) => r.fulfill({ path: `test-images/${decodeURIComponent(r.request().url().split('/').pop()!)}` }));
  const wait = async (start: number) => {
    await expect.poll(() => look(ext.worker), { timeout: 15_000, intervals: [30] }).not.toBeNull();
    const read = await readDone(ext.worker), readMs = Date.now() - start;
    const done = read.roman ? await englishDone(ext.worker) : read;
    return { text: done.text, marks: done.marks, roman: done.roman, english: done.english, all: done.all, buttons: Object.keys(done.buttons), readMs, allMs: Date.now() - start };
  };
  ext.context.on('request', (r) => { if (working && !/^(chrome-extension|data|blob):/.test(r.url())) requests.push(r.url()); });
  for (const e of examples) {
    await ext.page.goto(ext.url + '/blank');
    await ext.page.evaluate((src) => new Promise((done) => { document.body.style.cssText = 'margin:20px;background:#fff'; const i = new Image(); i.id = 'i'; i.onload = done; i.src = src; document.body.append(i); }), `/private/${e.image}`);
    await ext.grant();
    working = true;
    await ext.context.setOffline(true);
    let start = Date.now();
    await imageMenu(ext.worker, await ext.page.evaluate(() => (document.getElementById('i') as HTMLImageElement).src));
    const whole = await wait(start);
    await ext.page.screenshot({ path: `private/shot-${e.image}` });
    await ext.page.keyboard.press('Escape');
    await openArea(ext);
    const at = (await ext.page.locator('#i').boundingBox())!, [x0, y0, x1, y1] = boxes.get(e.image)! as [number, number, number, number];
    start = Date.now();
    await drag(ext.page, at.x + x0, at.y + y0, at.x + x1, at.y + y1);
    const area = await wait(start);
    await ext.page.screenshot({ path: `private/shot-area-${e.image}` });
    working = false;
    await ext.context.setOffline(false);
    results.push({ ...e, whole, area });
    times.push(`right-click: text ${whole.readMs} ms, all ${whole.allMs} ms; area: text ${area.readMs} ms, all ${area.allMs} ms`);
  }
  expect(requests).toEqual([]);
  writeFileSync('private/stage4-originals.json', JSON.stringify(results, null, 1));
  const { processInfo } = await (await ext.context.browser()!.newBrowserCDPSession()).send('SystemInfo.getProcessInfo');
  const ids = processInfo.filter((p) => p.type === 'renderer').map((p) => p.id);
  const memory = execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${ids.join(',')} | Sort-Object PrivateMemorySize64 -Descending | Select-Object -First 1 | ForEach-Object { '{0} {1}' -f [int]($_.PrivateMemorySize64/1e6), [int]($_.PeakPagedMemorySize64/1e6) })`]).toString().trim().split(' ');
  console.log(times.join('\n') + `\nhidden page with both models: ${memory[0]} MB now, ${memory[1]} MB at most`);
});
