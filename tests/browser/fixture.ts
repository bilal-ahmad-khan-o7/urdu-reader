// Loads the real, unmodified build. Page access comes from a genuine toolbar click,
// so these tests fail if the extension needs more permission than it declares.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { type BrowserContext, chromium, expect, type Page, test as base, type Worker } from '@playwright/test';

const HOSTILE = `* { color: rgb(255, 0, 0) !important; font-size: 60px !important; display: block !important; direction: ltr !important; }`;
const PAGES: Record<string, string> = {
  '/': `<p id="ur">ہر کہانی کا انجام اچھا نہیں ہوتا</p><p id="en">Only English here</p><textarea id="box">پانی ٹھنڈا</textarea><p id="name">عائشہ خان</p><p id="maybe">نور</p><p id="switch">اس نے کیا کہا؟</p><p id="phrase">كُن فَيا كُن</p>`,
  '/hostile': `<style>${HOSTILE}</style><p id="ur">محبت</p>`,
  '/html': `<p id="ur">&lt;img src=x onerror="window.hacked=1"&gt; محبت &lt;script&gt;window.hacked=1&lt;/script&gt;</p>`,
  '/dialog': `<dialog id="d"><p id="ur">محبت</p></dialog><script nonce="n">d.showModal()</script>`,
  '/english': `<p id="book">یہ ایک کتاب ہے۔</p><p id="mixed">I miss the بارش in my city</p><p id="maybe">نور</p><p id="name">عائشہ خان</p><p id="opens">السلام علیکم، یہ ایک کتاب ہے۔</p><p id="long">${'یہ ایک کتاب ہے۔ وہ گھر جا رہا ہے۔ '.repeat(20)}</p>`,
  '/bottom': `<div style="height:150vh"></div><p id="ur" style="text-align:right">محبت</p>`,
  '/area': `<style>body{margin:0;font-family:'Segoe UI',sans-serif}div{position:absolute;white-space:nowrap}</style><div id="t" dir="rtl" style="right:120px;top:200px;font-size:44px">یہ ایک بہت اچھی کتاب ہے۔</div><div dir="rtl" style="right:120px;top:420px;font-size:44px">وہ گھر جا رہا ہے۔</div>`,
  '/moving': `<style>body{margin:0;background:#222}</style><div id="t" dir="rtl" style="position:absolute;right:120px;top:200px;font:44px 'Segoe UI';color:#fff"></div><script>const s=['یہ ایک کتاب ہے۔','وہ گھر جا رہا ہے۔'];let i=0;const d=()=>{t.textContent=s[Math.floor(i++/1)%2]};d();window.next=d</script>`,
  '/block': `<style>body{margin:0;background:#fff;height:4000px}#t{position:absolute;left:210px;top:130px;width:240px;height:60px;background:rgb(200,30,60);border:4px solid rgb(20,60,220);box-sizing:border-box}</style><div id="t"></div>`,
  '/blank': `<style>body{margin:0;background:linear-gradient(#89a,#345)}</style>`,
  '/image': `<style>body{margin:0;height:3000px}</style><button id="b">x</button><img id="own" src="/caption.png" style="position:absolute;left:60px;top:40px;width:560px">`,
  '/other': `<style>body{margin:0}</style><img id="far" src="FAR/caption.png" style="position:absolute;left:60px;top:40px;width:560px">`,
  '/fit': `<style>body{margin:0}</style><img id="own" src="/caption.png" style="position:absolute;left:60px;top:40px;width:500px;height:400px;object-fit:contain;border:10px solid red;padding:5px">`,
  '/farframe': `<style>body{margin:0}</style><iframe src="FAR/image" style="position:absolute;left:30px;top:30px;width:700px;height:400px;border:0"></iframe>`,
  '/strict': `<style nonce="n">body{margin:0}</style><img id="own" src="/caption.png" width="560">`,
  '/modal': `<dialog id="d"><p>x</p><div dir="rtl" style="font:44px 'Segoe UI';white-space:nowrap">یہ ایک کتاب ہے۔</div></dialog><script>d.showModal()</script>`,
  '/frame': `<p>outer</p><iframe id="f" srcdoc="<p id='ur'>محبت</p>"></iframe>`,
};

export interface Ext {
  context: BrowserContext; page: Page; worker: Worker; id: string; url: string;
  /** Select an element's text, then press the button in our toolbar menu. */
  use(selector: string | null): Promise<void>;
  grant(): Promise<void>;
}

/** A picture with a sentence, a username below it and a small logo in the corner. */
const CAPTION = `<style>body{margin:0;background:#f4efe4;font-family:'Segoe UI',sans-serif}div{position:absolute;white-space:nowrap}</style><div dir="rtl" style="right:60px;top:90px;font-size:52px">یہ ایک بہت اچھی کتاب ہے۔</div><div style="left:330px;top:190px;font-size:24px">@some.reader</div>`;

interface Shared { context: BrowserContext; worker: Worker; id: string; url: string }
export interface Rect { x: number; y: number; w: number; h: number }
/** What our closed picture card shows. The page itself cannot see any of this. */
export interface Seen { text: string | null; marks: string[]; roman: string | null; english: string | null; busy: boolean; english_busy: boolean; all: string; buttons: Record<string, Rect>; outlines: { kind: string; rect: Rect }[]; card: Rect; preview: [number, number]; box: Rect | null; dir: string | null; progress: number | null; /** Colours in the picture: how many pixels of each. */ colours: Record<string, number> }

/** The build to test. BUILD=<folder> picks another copy, such as the unpacked store package. */
export const from = process.env.BUILD ?? 'dist';

export const test = base.extend<{ ext: Ext }, { shared: Shared; build: string; translator: 'real' | 'silent'; scale: number; windowSize: { width: number; height: number; deviceScaleFactor: number } }>({
  /** Window size of the test browser. */
  windowSize: [{ width: 1000, height: 700, deviceScaleFactor: 1 }, { option: true, scope: 'worker' }],
  /** Windows display scaling: 1.5 is 150%. 0: leave it to the test browser. */
  scale: [0, { option: true, scope: 'worker' }],
  build: [from, { option: true, scope: 'worker' }],
  // 'silent' never starts the model, so that popup tests stay quick and light.
  translator: ['real', { option: true, scope: 'worker' }],
  // One browser per test worker; every test gets its own tab, and access is granted per tab.
  shared: [async ({ build, translator, scale, windowSize }, run) => {
    let caption: Buffer | undefined, far = '';
    const answer = (req: IncomingMessage, res: ServerResponse) => {
      if (req.url === '/caption.png' && caption) return void res.writeHead(200, { 'content-type': 'image/png' }).end(caption);
      const body = PAGES[req.url ?? '']?.replaceAll('FAR', far);
      if (!body) return void res.writeHead(404).end();
      const headers: Record<string, string> = { 'content-type': 'text/html; charset=utf-8' };
      if (req.url === '/dialog') headers['content-security-policy'] = "default-src 'none'; script-src 'nonce-n'";
      if (req.url === '/strict') headers['content-security-policy'] = "default-src 'none'; img-src 'self'; style-src 'nonce-n'";
      res.writeHead(200, headers).end(`<!doctype html><title>t</title>${body}`);
    };
    const server: Server = createServer(answer).listen(0), other: Server = createServer(answer).listen(0, '127.0.0.1');
    await Promise.all([server, other].map((s) => s.listening || new Promise((done) => s.once('listening', done))));
    far = `http://127.0.0.1:${(other.address() as AddressInfo).port}`; // another website, as far as the browser knows
    const dist = path.resolve(build);
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium', headless: true, ...(scale ? { viewport: null } : { viewport: { width: windowSize.width, height: windowSize.height }, deviceScaleFactor: windowSize.deviceScaleFactor }),
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, '--enable-unsafe-extension-debugging',
        '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1', ...(scale ? [`--force-device-scale-factor=${scale}`, '--window-size=1300,900'] : [])], // no internet for the whole browser, hidden pages included
    });
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    if (translator === 'silent') await worker.evaluate(() => { chrome.offscreen.createDocument = () => new Promise(() => {}); });
    const studio = await context.newPage();
    await studio.setViewportSize({ width: 800, height: 300 });
    await studio.setContent(CAPTION);
    caption = await studio.screenshot();
    await studio.close();
    await run({ context, worker, id: worker.url().split('/')[2]!, url: `http://localhost:${(server.address() as AddressInfo).port}` });
    await context.close();
    for (const s of [server, other]) { s.close(); s.closeAllConnections(); }
  }, { scope: 'worker', timeout: 40_000 }],
  ext: async ({ shared }, run) => {
    const { context, worker, id } = shared;
    const page = await context.newPage();
    const grant = async () => {
      const session = await context.browser()!.newBrowserCDPSession();
      const send = session.send.bind(session) as (m: string, p: object) => Promise<any>;
      const { targetInfos } = await send('Target.getTargets', { filter: [{ type: 'tab' }] });
      const target = targetInfos.find((t: { url: string }) => t.url === page.url());
      // A freshly started browser can ignore the first click, so click again until access is granted.
      await expect(async () => {
        await send('Extensions.triggerAction', { id, targetId: target.targetId });
        if (!page.url().startsWith('chrome:')) await expect.poll(() => hasAccess(worker), { timeout: 1_500 }).toBe(true);
      }).toPass({ timeout: 15_000 });
      await session.detach();
    };
    const use = async (selector: string | null) => {
      if (selector) await page.locator(selector).selectText();
      await grant();
      const menu = await context.newPage();
      await menu.goto(`chrome-extension://${id}/toolbar.html`);
      await page.bringToFront();
      await menu.evaluate(() => (document.getElementById('run') as HTMLButtonElement).click());
    };
    await page.bringToFront();
    await run({ ...shared, page, use, grant });
    for (const p of context.pages()) if (p !== context.pages()[0]) await p.close();
  },
});

export const hasAccess = (worker: Worker) => worker.evaluate(async () => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return chrome.scripting.executeScript({ target: { tabId: tab!.id! }, func: () => 1 }).then(() => true, () => false);
});

export const card = (page: Page) => page.locator('urdu-reader-popup .card');
export const texts = (page: Page) => page.locator('urdu-reader-popup .text');
export const english = (page: Page) => page.locator('urdu-reader-popup .english');
export const finished = (page: Page) => expect(english(page)).toHaveAttribute('aria-busy', 'false', { timeout: 60_000 });

/** Reads our closed card from inside the extension's own world. */
function inspect(): Seen | null {
  const host = document.querySelector('urdu-reader-popup') as HTMLElement | null;
  if (!host) return null;
  const root = chrome.dom.openOrClosedShadowRoot(host) as ShadowRoot, q = (s: string) => root.querySelector<HTMLElement>(s);
  const rect = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const layer = document.querySelector('urdu-reader-outlines') as HTMLElement | null, texts = [...root.querySelectorAll<HTMLElement>('.below .text')];
  const canvas = q('.preview canvas') as HTMLCanvasElement | null, edit = q('.edit'), colours: Record<string, number> = {};
  if (canvas && canvas.width * canvas.height < 400_000) {
    const d = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 0; i < d.length; i += 4) { const k = d[i]! > 235 && d[i + 1]! > 235 ? 'white' : d[i]! > 180 && d[i + 1]! < 60 ? 'red' : d[i + 2]! > 190 && d[i]! < 60 ? 'blue' : 'mixed'; colours[k] = (colours[k] ?? 0) + 1; }
  }
  return {
    text: edit?.innerText ?? null, marks: [...root.querySelectorAll('mark')].map((m) => m.textContent!), roman: texts[0]?.innerText ?? null, english: texts[1]?.innerText ?? null,
    busy: q('.body')?.ariaBusy === 'true', english_busy: q('.english')?.ariaBusy === 'true', all: q('.card')!.innerText,
    buttons: Object.fromEntries([...root.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => [b.ariaLabel ?? b.innerText, rect(b)])),
    outlines: layer ? [...(chrome.dom.openOrClosedShadowRoot(layer) as ShadowRoot).querySelectorAll('.outline')].map((o) => ({ kind: o.className.replace('outline ', ''), rect: rect(o) })) : [],
    card: rect(q('.card')!), preview: [canvas?.width ?? 0, canvas?.height ?? 0], box: edit && rect(edit), dir: edit?.dir ?? null, progress: (q('progress') as HTMLProgressElement | null)?.value ?? null, colours,
  };
}
// The function travels as source text: first into the extension's worker, from there into the page.
const LOOK = `(async () => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: ${inspect.toString()} });
  return r?.result ?? null;
})()`;
export const look = (worker: Worker): Promise<Seen | null> => worker.evaluate(LOOK);
export const lookInWindow = (page: Page): Promise<Seen | null> => page.evaluate(`(${inspect.toString()})()`);
/** Waits until the picture has been read. */
export async function readDone(worker: Worker, timeout = 40_000): Promise<Seen> {
  await expect.poll(async () => { const s = await look(worker); return s !== null && !s.busy; }, { timeout, intervals: [100] }).toBe(true);
  return (await look(worker))!;
}
export async function englishDone(worker: Worker, timeout = 60_000): Promise<Seen> {
  await expect.poll(async () => { const s = await look(worker); return s !== null && s.english !== null && !s.english_busy; }, { timeout, intervals: [150] }).toBe(true);
  return (await look(worker))!;
}
export async function press(page: Page, worker: Worker, name: string | RegExp, zoom = 1): Promise<void> {
  await worker.evaluate(`(async (name) => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, args: [name], func: (n) => {
      const root = chrome.dom.openOrClosedShadowRoot(document.querySelector('urdu-reader-popup'));
      [...root.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.innerText) === n)?.scrollIntoView({ block: 'nearest' });
    } });
  })(${JSON.stringify(String(name))})`);
  const buttons = Object.entries((await look(worker))!.buttons), found = buttons.find(([label]) => (typeof name === 'string' ? label === name : name.test(label)));
  if (!found) throw new Error(`No button ${name} among: ${buttons.map(([l]) => l).join(' | ')}`);
  await page.mouse.click((found[1].x + found[1].w / 2) * zoom, (found[1].y + found[1].h / 2) * zoom);
}
export const areaOpen = (page: Page) => page.locator('urdu-reader-area');
/** The first use in a browser that has only just started can take a few seconds. */
export async function openArea({ page, worker }: { page: Page; worker: Worker }): Promise<void> {
  await shortcut(worker);
  await expect(areaOpen(page)).toHaveCount(1, { timeout: 12_000 });
}
/** Raises the event that the shortcut or the right-click menu would raise; automation cannot press those itself. */
export const shortcut = (worker: Worker, name = 'select-area') => worker.evaluate(async (n) => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  (chrome.commands.onCommand as any).dispatch(n, tab);
}, name);
export const imageMenu = (worker: Worker, srcUrl: string, frameId = 0) => worker.evaluate(async ([u, f]) => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  (chrome.contextMenus.onClicked as any).dispatch({ menuItemId: 'read-image', srcUrl: u, frameId: f }, tab);
}, [srcUrl, frameId] as const);
export async function drag(page: Page, x0: number, y0: number, x1: number, y1: number): Promise<void> {
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2);
  await page.mouse.move(x1, y1);
  await page.mouse.up();
}

export { expect };
