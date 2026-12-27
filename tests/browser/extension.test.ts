// Runs the real, unmodified dist/ build. Page access comes from a genuine toolbar click,
// so these tests fail if the extension needs more permission than it declares.
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { type BrowserContext, chromium, expect, type Page, test as base, type Worker } from '@playwright/test';

const HOSTILE = `* { color: rgb(255, 0, 0) !important; font-size: 60px !important; display: block !important; direction: ltr !important; }`;
const PAGES: Record<string, string> = {
  '/': `<p id="ur">ہر کہانی کا انجام اچھا نہیں ہوتا</p><p id="en">Only English here</p><textarea id="box">پانی ٹھنڈا</textarea><p id="name">عائشہ خان</p><p id="maybe">نور</p>`,
  '/hostile': `<style>${HOSTILE}</style><p id="ur">محبت</p>`,
  '/html': `<p id="ur">&lt;img src=x onerror="window.hacked=1"&gt; محبت &lt;script&gt;window.hacked=1&lt;/script&gt;</p>`,
  '/dialog': `<dialog id="d"><p id="ur">محبت</p></dialog><script nonce="n">d.showModal()</script>`,
  '/bottom': `<div style="height:150vh"></div><p id="ur" style="text-align:right">محبت</p>`,
  '/frame': `<p>outer</p><iframe id="f" srcdoc="<p id='ur'>محبت</p>"></iframe>`,
};

interface Ext {
  context: BrowserContext; page: Page; worker: Worker; id: string; url: string;
  /** Select an element's text, then press the button in our toolbar menu. */
  use(selector: string | null): Promise<void>;
  grant(): Promise<void>;
}

interface Shared { context: BrowserContext; worker: Worker; id: string; url: string }

const test = base.extend<{ ext: Ext }, { shared: Shared }>({
  // One browser per test worker; every test gets its own tab, and access is granted per tab.
  shared: [async ({}, run) => {
    const server: Server = createServer((req, res) => {
      const body = PAGES[req.url ?? ''];
      if (!body) return void res.writeHead(404).end();
      const headers: Record<string, string> = { 'content-type': 'text/html; charset=utf-8' };
      if (req.url === '/dialog') headers['content-security-policy'] = "default-src 'none'; script-src 'nonce-n'";
      res.writeHead(200, headers).end(`<!doctype html><title>t</title>${body}`);
    }).listen(0);
    const dist = path.resolve('dist');
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium', headless: true, viewport: { width: 1000, height: 700 },
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, '--enable-unsafe-extension-debugging'],
    });
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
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

const hasAccess = (worker: Worker) => worker.evaluate(async () => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return chrome.scripting.executeScript({ target: { tabId: tab!.id! }, func: () => 1 }).then(() => true, () => false);
});

const card = (page: Page) => page.locator('urdu-reader-popup .card');
const texts = (page: Page) => page.locator('urdu-reader-popup .text');

test('shows original and Roman Urdu near the selection, right-to-left', async ({ ext }) => {
  await ext.page.goto(ext.url + '/');
  await ext.use('#ur');
  await expect(texts(ext.page)).toHaveText(['ہر کہانی کا انجام اچھا نہیں ہوتا', 'Har kahani ka anjaam achcha nahin hota']);
  await expect(texts(ext.page).first()).toHaveCSS('direction', 'rtl');
  await expect(texts(ext.page).nth(1)).toHaveCSS('direction', 'ltr');
  await expect(card(ext.page)).toContainText('English translation is not in this version yet.');
  const [popup, selected] = [await card(ext.page).boundingBox(), await ext.page.locator('#ur').boundingBox()];
  expect(Math.abs(popup!.y - (selected!.y + selected!.height))).toBeLessThan(40);
  await ext.page.screenshot({ path: 'test-results/popup-light.png' });
  await ext.page.emulateMedia({ colorScheme: 'dark' });
  await ext.page.screenshot({ path: 'test-results/popup-dark.png' });
});

test('full names repeat as English; single name words are flagged', async ({ ext }) => {
  await ext.page.goto(ext.url + '/');
  await ext.use('#name');
  await expect(texts(ext.page)).toHaveText(['عائشہ خان', 'Ayesha Khan', 'Ayesha Khan']);
  await ext.use('#maybe');
  await expect(card(ext.page)).toContainText('This can also be a name: Noor');
  await expect(ext.page.locator('urdu-reader-popup')).toHaveCount(1); // the old card was replaced
});

test('copy buttons copy the exact text', async ({ ext }) => {
  await ext.context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ext.url });
  await ext.page.goto(ext.url + '/');
  await ext.use('#ur');
  const read = () => ext.page.evaluate(() => navigator.clipboard.readText());
  await card(ext.page).getByRole('button', { name: 'Copy Roman Urdu' }).click();
  await expect(card(ext.page).getByText('Copied')).toBeVisible();
  expect(await read()).toBe('Har kahani ka anjaam achcha nahin hota');
  await card(ext.page).getByRole('button', { name: 'Copy Original' }).click();
  await expect.poll(read).toBe('ہر کہانی کا انجام اچھا نہیں ہوتا');
});

test('page styles cannot leak in, and ours cannot leak out', async ({ ext }) => {
  await ext.page.goto(ext.url + '/hostile');
  await ext.use('#ur');
  await expect(texts(ext.page).first()).toHaveCSS('font-size', '19px');
  await expect(texts(ext.page).first()).toHaveCSS('direction', 'rtl');
  await expect(texts(ext.page).first()).not.toHaveCSS('color', 'rgb(255, 0, 0)');
  await expect(ext.page.locator('#ur')).toHaveCSS('font-size', '60px');
});

test('HTML in the selected text stays plain text', async ({ ext }) => {
  await ext.page.goto(ext.url + '/html');
  await ext.use('#ur');
  await expect(texts(ext.page).nth(1)).toHaveText('<img src=x onerror="window.hacked=1"> mohabbat <script>window.hacked=1</script>');
  await expect(ext.page.locator('urdu-reader-popup img, urdu-reader-popup script')).toHaveCount(0);
  expect(await ext.page.evaluate(() => (window as any).hacked)).toBeUndefined();
});

test('works above an open page dialog and under a strict security policy', async ({ ext }) => {
  await ext.page.goto(ext.url + '/dialog');
  await ext.use('#ur');
  await expect(texts(ext.page).nth(1)).toHaveText('Mohabbat');
  await expect(texts(ext.page).first()).toHaveCSS('font-size', '19px');
  const box = (await card(ext.page).boundingBox())!;
  const top = await ext.page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.localName, [box.x + 40, box.y + 60]);
  expect(top).toBe('urdu-reader-popup');
  await card(ext.page).getByRole('button', { name: 'Close' }).click(); // must be clickable
  await expect(card(ext.page)).toHaveCount(0);
});

test('stays inside the window for text at the bottom edge', async ({ ext }) => {
  await ext.page.goto(ext.url + '/bottom');
  await ext.page.locator('#ur').scrollIntoViewIfNeeded();
  await ext.use('#ur');
  await expect(card(ext.page)).toBeVisible();
  const box = (await card(ext.page).boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(700);
  expect(box.x + box.width).toBeLessThanOrEqual(1000);
});

test('Escape, the close button and an outside click all close it', async ({ ext }) => {
  await ext.page.goto(ext.url + '/');
  for (const how of ['escape', 'button', 'outside']) {
    await ext.use('#ur');
    await expect(card(ext.page)).toBeVisible();
    if (how === 'escape') await ext.page.keyboard.press('Escape');
    if (how === 'button') await card(ext.page).getByRole('button', { name: 'Close' }).click();
    if (how === 'outside') await ext.page.mouse.click(5, 690);
    await expect(ext.page.locator('urdu-reader-popup')).toHaveCount(0);
  }
});

test('text boxes and embedded frames work', async ({ ext }) => {
  await ext.page.goto(ext.url + '/');
  await ext.page.locator('#box').focus();
  await ext.use('#box');
  await expect(texts(ext.page).nth(1)).toHaveText('Paani thanda');
  await ext.page.goto(ext.url + '/frame');
  await ext.page.frameLocator('#f').locator('#ur').selectText();
  await ext.use(null);
  await expect(texts(ext.page).nth(1)).toHaveText('Mohabbat');
});

test('clear messages when there is nothing to read', async ({ ext }) => {
  await ext.page.goto(ext.url + '/');
  await ext.use('#en');
  await expect(card(ext.page).getByRole('alert')).toHaveText('No Urdu text was found in the selection.');
  await ext.page.keyboard.press('Escape');
  await ext.page.evaluate(() => getSelection()!.removeAllRanges());
  await ext.use(null);
  await expect(card(ext.page).getByRole('alert')).toContainText('No text is selected');
});

test('pages closed to extensions open a result window instead', async ({ ext }) => {
  await ext.page.goto('chrome://version');
  const opened = ext.context.waitForEvent('page', (p) => p.url().endsWith('result.html'));
  await ext.use(null);
  await expect((await opened).locator('urdu-reader-popup .message')).toContainText('does not let extensions read this page');
});

test('right-click menu and keyboard command handlers', async ({ ext }) => {
  // The browser's native menu and shortcuts cannot be pressed by automation, so the events are raised directly.
  await ext.page.goto(ext.url + '/');
  await ext.page.locator('#ur').selectText();
  await ext.grant();
  await ext.worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true });
    (chrome.contextMenus.onClicked as any).dispatch({ menuItemId: 'romanize-selection', selectionText: 'محبت پانی' }, tab);
  });
  await expect(texts(ext.page).nth(1)).toHaveText('Mohabbat paani');
  await ext.worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true });
    (chrome.commands.onCommand as any).dispatch('romanize-selection', tab);
  });
  await expect(texts(ext.page).nth(1)).toHaveText('Har kahani ka anjaam achcha nahin hota');
});

test('works offline, makes no network requests, and has no access without a click', async ({ ext }) => {
  await ext.page.goto(ext.url + '/');
  expect(await hasAccess(ext.worker)).toBe(false);
  const requests: string[] = [];
  ext.context.on('request', (r) => { if (!r.url().startsWith('chrome-extension://')) requests.push(r.url()); });
  await ext.context.setOffline(true);
  await ext.use('#ur');
  await expect(texts(ext.page)).toHaveCount(2);
  await ext.context.setOffline(false);
  expect(requests).toEqual([]);
  expect(await ext.worker.evaluate(() => fetch('https://example.com').then(() => 'reached', () => 'blocked'))).toBe('blocked');
});
