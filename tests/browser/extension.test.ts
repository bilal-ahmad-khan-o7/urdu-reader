// The popup itself. The translator is kept silent here; english.test.ts runs the real one.
import { card, expect, hasAccess, test, texts } from './fixture.ts';

test.use({ translator: 'silent' });

test('shows original and Roman Urdu near the selection, right-to-left', async ({ ext }) => {
  await ext.page.goto(ext.url + '/');
  await ext.use('#ur');
  await expect(texts(ext.page)).toHaveText(['ہر کہانی کا انجام اچھا نہیں ہوتا', 'Har kahani ka anjaam achcha nahin hota']);
  await expect(texts(ext.page).first()).toHaveCSS('direction', 'rtl');
  await expect(texts(ext.page).nth(1)).toHaveCSS('direction', 'ltr');
  await expect(card(ext.page)).toContainText('Starting the translator…');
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

test('ambiguous words can be switched by mouse and keyboard, and Copy follows', async ({ ext }) => {
  await ext.context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ext.url });
  await ext.page.goto(ext.url + '/');
  await ext.use('#switch');
  const roman = texts(ext.page).nth(1), words = roman.locator('.switch');
  const read = () => ext.page.evaluate(() => navigator.clipboard.readText());
  await expect(roman).toHaveText('Us ne kya kaha?');
  await expect(words).toHaveCount(2);
  await expect(words.first()).toHaveCSS('text-decoration-line', 'underline');
  await ext.page.screenshot({ path: 'test-results/popup-switch.png' });
  await words.first().click();
  await expect(roman).toHaveText('Is ne kya kaha?');
  await card(ext.page).getByRole('button', { name: 'Copy Roman Urdu' }).click();
  await expect.poll(read).toBe('Is ne kya kaha?');
  // Keyboard only: Tab from the Copy button reaches the words; Enter and Space switch.
  await ext.page.keyboard.press('Tab');
  await ext.page.keyboard.press('Enter');
  await expect(roman).toHaveText('Us ne kya kaha?');
  await ext.page.keyboard.press('Tab');
  await expect(card(ext.page).getByRole('button', { name: 'kya, switch to kiya' })).toBeFocused();
  await ext.page.keyboard.press('Space');
  await expect(roman).toHaveText('Us ne kiya kaha?');
  await card(ext.page).getByRole('button', { name: 'Copy Roman Urdu' }).press('Enter');
  await expect.poll(read).toBe('Us ne kiya kaha?');
  await ext.page.keyboard.press('Escape');
  await expect(card(ext.page)).toHaveCount(0);
});

test('a fixed expression shows its known meaning at once, without the translator', async ({ ext }) => {
  await ext.page.goto(ext.url + '/');
  await ext.use('#phrase');
  await expect(texts(ext.page)).toHaveText(['كُن فَيا كُن', 'Kun faya kun', 'Be, and it is.']);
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

test('the toolbar menu shows the current shortcut and a way to change it', async ({ ext }) => {
  await ext.page.setViewportSize({ width: 332, height: 330 });
  await ext.page.goto(`chrome-extension://${ext.id}/toolbar.html`);
  await expect(ext.page.locator('#key')).toHaveText('Alt+U'); // what Chrome really assigned
  await expect(ext.page.locator('#area-key')).toHaveText('Alt+A');
  await expect(ext.page.getByRole('button').first()).toContainText('Select area'); // the main tool comes first
  await expect(() => ext.page.screenshot({ path: 'test-results/toolbar.png' })).toPass({ timeout: 8_000 }); // can fail in a browser that has only just started
  const opened = ext.context.waitForEvent('page');
  await ext.page.getByRole('button', { name: 'Change shortcuts' }).click();
  expect((await opened).url()).toBe('chrome://extensions/shortcuts');
});
