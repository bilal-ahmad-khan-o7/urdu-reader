// Loads the real, unmodified build. Page access comes from a genuine toolbar click,
// so these tests fail if the extension needs more permission than it declares.
import { createServer, type Server } from 'node:http';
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
  '/frame': `<p>outer</p><iframe id="f" srcdoc="<p id='ur'>محبت</p>"></iframe>`,
};

export interface Ext {
  context: BrowserContext; page: Page; worker: Worker; id: string; url: string;
  /** Select an element's text, then press the button in our toolbar menu. */
  use(selector: string | null): Promise<void>;
  grant(): Promise<void>;
}

interface Shared { context: BrowserContext; worker: Worker; id: string; url: string }

export const test = base.extend<{ ext: Ext }, { shared: Shared; build: string; translator: 'real' | 'silent' }>({
  build: ['dist', { option: true, scope: 'worker' }],
  // 'silent' never starts the model, so that popup tests stay quick and light.
  translator: ['real', { option: true, scope: 'worker' }],
  // One browser per test worker; every test gets its own tab, and access is granted per tab.
  shared: [async ({ build, translator }, run) => {
    const server: Server = createServer((req, res) => {
      const body = PAGES[req.url ?? ''];
      if (!body) return void res.writeHead(404).end();
      const headers: Record<string, string> = { 'content-type': 'text/html; charset=utf-8' };
      if (req.url === '/dialog') headers['content-security-policy'] = "default-src 'none'; script-src 'nonce-n'";
      res.writeHead(200, headers).end(`<!doctype html><title>t</title>${body}`);
    }).listen(0);
    const dist = path.resolve(build);
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium', headless: true, viewport: { width: 1000, height: 700 },
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, '--enable-unsafe-extension-debugging',
        '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'], // no internet for the whole browser, hidden pages included
    });
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    if (translator === 'silent') await worker.evaluate(() => { chrome.offscreen.createDocument = () => new Promise(() => {}); });
    await run({ context, worker, id: worker.url().split('/')[2]!, url: `http://localhost:${(server.address() as AddressInfo).port}` });
    await context.close();
    server.close();
    server.closeAllConnections();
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

export { expect };
