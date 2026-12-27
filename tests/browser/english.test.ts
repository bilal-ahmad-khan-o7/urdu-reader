// English in the real extension, with the real bundled model and the network blocked.
import { card, english, expect, finished, test, texts } from './fixture.ts';

test.describe.configure({ mode: 'serial' });
test.setTimeout(90_000);

test('with the network blocked: Roman Urdu at once, then English from the bundled model', async ({ ext }) => {
  const requests: string[] = [];
  ext.context.on('request', (r) => { if (!r.url().startsWith('chrome-extension://')) requests.push(r.url()); });
  await ext.page.goto(ext.url + '/english');
  requests.length = 0;
  await ext.context.setOffline(true);
  try {
    await ext.use('#book');
    await expect(texts(ext.page).nth(1)).toHaveText('Ye ek kitaab hai.');
    // The Roman spelling is on screen while the translator is still loading.
    await expect(english(ext.page)).toHaveAttribute('aria-busy', 'true');
    await expect(texts(ext.page)).toHaveCount(2);
    await expect(english(ext.page)).toContainText('Loading the translator');
    const start = Date.now();
    await finished(ext.page);
    console.log(`English after ${Date.now() - start} ms, first use: ${await texts(ext.page).nth(2).textContent()}`);
    await expect(texts(ext.page).nth(2)).toHaveText(/^(It|This) is a book\.$/);
    expect(await ext.worker.evaluate(() => fetch('https://example.com').then(() => 'reached', () => 'blocked'))).toBe('blocked');
    expect(requests).toEqual([]);
  } finally {
    await ext.context.setOffline(false);
  }
});

test('copying English, mixed text, names and possible names', async ({ ext }) => {
  await ext.context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ext.url });
  await ext.page.goto(ext.url + '/english');
  await ext.use('#mixed');
  await finished(ext.page);
  await expect(texts(ext.page).nth(2)).toHaveText('I miss the rain in my city');
  await expect(texts(ext.page).first()).toHaveCSS('direction', 'ltr'); // mostly English
  await ext.page.screenshot({ path: 'test-results/popup-english.png' });
  await card(ext.page).getByRole('button', { name: 'Copy English' }).click();
  await expect.poll(() => ext.page.evaluate(() => navigator.clipboard.readText())).toBe('I miss the rain in my city');
  await ext.use('#maybe'); // one word that may be a name: both the name and the meaning
  await finished(ext.page);
  await expect(card(ext.page)).toContainText('This can also be a name: Noor');
  await expect(texts(ext.page).nth(2)).toHaveText(/light/i);
  await ext.use('#name');
  await expect(texts(ext.page).nth(2)).toHaveText('Ayesha Khan');
});

test('a fixed expression at the start of a sentence keeps its known meaning', async ({ ext }) => {
  await ext.page.goto(ext.url + '/english');
  await ext.use('#opens');
  await finished(ext.page);
  await expect(texts(ext.page).nth(1)).toHaveText('Assalam o alaikum, ye ek kitaab hai.');
  await expect(texts(ext.page).nth(2)).toHaveText(/^Peace be upon you\. (It|This) is a book\.$/);
});

test('long text fills in sentence by sentence; closing the popup stops the work', async ({ ext }) => {
  await ext.page.goto(ext.url + '/english');
  await ext.use('#long');
  await expect(texts(ext.page)).toHaveCount(3, { timeout: 60_000 });
  await expect(english(ext.page)).toHaveAttribute('aria-busy', 'true'); // part of the text, still working
  await expect(card(ext.page).getByRole('button', { name: 'Copy English' })).toHaveCount(0);
  await ext.page.keyboard.press('Escape');
  const start = Date.now();
  await ext.use('#book');
  await finished(ext.page);
  expect(Date.now() - start).toBeLessThan(8_000); // did not wait for the other 40 sentences
  await expect(texts(ext.page).nth(2)).toHaveText(/is a book\.$/);
});

test('the separate result window gets English too', async ({ ext }) => {
  await ext.page.goto('chrome://version');
  const opened = ext.context.waitForEvent('page', (p) => p.url().endsWith('result.html'));
  await ext.worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    (chrome.contextMenus.onClicked as any).dispatch({ menuItemId: 'romanize-selection', selectionText: 'یہ ایک کتاب ہے۔' }, tab);
  });
  const window = await opened;
  await expect(texts(window).nth(1)).toHaveText('Ye ek kitaab hai.');
  await finished(window);
  await expect(texts(window).nth(2)).toHaveText(/is a book\.$/);
});

test('the translator can free its memory and start again', async ({ ext }) => {
  const running = () => ext.worker.evaluate(async () => (await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT' as chrome.runtime.ContextType] })).length);
  expect(await running()).toBe(1);
  // After five idle minutes the hidden page calls close(); do the same now instead of waiting.
  const session = await ext.context.browser()!.newBrowserCDPSession();
  const send = session.send.bind(session) as (m: string, p?: object) => Promise<any>;
  const { targetInfos } = await send('Target.getTargets', { filter: [{}] });
  const hidden = targetInfos.find((t: { url: string }) => t.url.endsWith('/offscreen.html'));
  const { sessionId } = await send('Target.attachToTarget', { targetId: hidden.targetId, flatten: false });
  await send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'close()' } }) });
  await expect.poll(running).toBe(0);
  await ext.page.goto(ext.url + '/english');
  await ext.use('#book');
  await finished(ext.page);
  await expect(texts(ext.page).nth(2)).toHaveText(/is a book\.$/);
});
