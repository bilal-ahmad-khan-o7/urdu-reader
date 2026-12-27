import type { AreaTool, Grabbed } from '../content/area.ts';
import type { Card } from '../content/popup.ts';
import type { EnglishState, EnglishUpdate, ForWindow, FromCard, PictureState, PictureUpdate, ReadRequest, ReadUpdate, TranslateRequest } from '../core/messages.ts';
import { chooseLines, plainText } from '../core/picture.ts';
import { directionOf, processText, type View } from '../core/process.ts';
import { detectLanguage } from '../core/registry.ts';

const SELECTION = 'romanize-selection', AREA = 'select-area', IMAGE = 'read-image';
type Tab = chrome.tabs.Tab | undefined;

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: SELECTION, title: 'Show in Roman Urdu and English', contexts: ['selection'] });
    chrome.contextMenus.create({ id: IMAGE, title: 'Read the Urdu text in this image', contexts: ['image'] });
    chrome.contextMenus.create({ id: AREA, title: 'Select an area with Urdu text', contexts: ['page', 'frame', 'video'] });
  });
});
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === SELECTION) void readSelected(tab, info.selectionText);
  if (info.menuItemId === IMAGE) void readImage(tab, info.srcUrl ?? '', info.frameId ?? 0);
  if (info.menuItemId === AREA) void selectArea(tab);
});
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === SELECTION) void readSelected(tab);
  if (command === AREA) void selectArea(tab);
});

/** What our own window should show, until it asks. Pictures are too large for storage. */
let forWindow: ForWindow | undefined;

chrome.runtime.onMessage.addListener((message: FromCard | EnglishUpdate | ReadUpdate | { type: typeof SELECTION }, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  // Our own pages have a tab too, but they listen for themselves.
  const own = sender.url?.startsWith(chrome.runtime.getURL('')) ?? false, tab = own ? undefined : sender.tab;
  const card = { ...(tab?.id !== undefined && { tabId: tab.id }) };
  switch (message?.type) {
    // From the toolbar menu. The click on the toolbar button granted access to the tab.
    case SELECTION: case AREA:
      (tab ? Promise.resolve(tab) : chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => t))
        .then((t) => (message.type === AREA ? selectArea(t) : readSelected(t))).then(() => reply(true), () => reply(false));
      return true;
    case 'read-picture': void readPicture({ type: 'read', id: message.id, picture: message.picture, marked: message.marked, ...card }); return;
    case 'redo': void redo(message.id, message.text, card.tabId); return;
    case 'window-ready': reply(forWindow); forWindow = undefined; return;
    case 'window-shown': void translate(message.view); return;
    // Progress from the hidden page, on its way to the card.
    case 'english':
      if (message.tabId === undefined) return;
      inPage(message.tabId, updateEnglish, [message.id, message.state]).then(reply, () => reply(false));
      return true;
    case 'lines': showLines(message).then(reply, () => reply(false)); return true;
  }
});

/** Runs inside the page. Keeps line breaks, which the menu's own selectionText loses. */
function readSelection(): string {
  const el = document.activeElement;
  if ((el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && /^(text|search|url|tel)$/.test(el.type))) && el.selectionStart !== el.selectionEnd) {
    return el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0);
  }
  return getSelection()?.toString() ?? '';
}

const squash = (s: string) => s.replace(/\s+/g, '');

async function readSelected(tab: Tab, menuText?: string): Promise<void> {
  let selected = menuText ?? '';
  if (tab?.id !== undefined) {
    try {
      const frames = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: readSelection });
      const texts = frames.map((f) => f.result ?? '').filter((t) => t.trim());
      // With the menu, trust its text and use the page's version only for the line breaks.
      selected = menuText ? texts.find((t) => squash(t) === squash(menuText)) ?? menuText : texts[0] ?? '';
    } catch { /* page not accessible; handled below */ }
  }
  const view = processText(selected);
  // Roman Urdu goes on screen first. The translator is only started afterwards, so it can never delay it.
  if (await show(tab, view)) return translate(view, tab!.id);
  await openWindow({ view: selected.trim() ? view : { kind: 'error', message: 'Chrome does not let extensions read this page. Copy the text to another page, or right-click the selected text instead of using the shortcut.' } });
}

// These run inside the page, next to our own scripts.
type Page = { __urduReader?: Card; __urduArea?: AreaTool };
const showCard = (v: View): boolean => (globalThis as Page).__urduReader?.show(v) ?? false;
const updateEnglish = (id: string, s: EnglishState): boolean => (globalThis as Page).__urduReader?.english(id, s) ?? false;
const updatePicture = (id: string, s: PictureState): boolean => (globalThis as Page).__urduReader?.picture(id, s) ?? false;
const startSelecting = (shot: string, why: string): Promise<boolean> | false => (globalThis as Page).__urduArea?.select(shot, false, why) ?? false;
const grabImage = (address: string): Grabbed | false => (globalThis as Page).__urduArea?.grab(address) ?? false;
const openImage = (address: string, grabbed: Grabbed, shot: string | null, inTop: boolean): Promise<boolean> | false => (globalThis as Page).__urduArea?.open(address, grabbed, shot ?? undefined, inTop) ?? false;
/** Our own open card must not be in the picture; true if there was one. Waits until it is really off the screen. */
const clearScreen = (): Promise<boolean> | boolean => (globalThis as Page).__urduReader?.close() ? new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))) : false;

async function inPage<A extends unknown[]>(tabId: number, func: (...args: A) => boolean | Promise<boolean>, args: A): Promise<boolean> {
  const [frame] = await chrome.scripting.executeScript({ target: { tabId }, func, args, injectImmediately: true });
  return frame?.result === true;
}
async function load(tabId: number, ...files: string[]): Promise<void> {
  await chrome.scripting.executeScript({ target: { tabId }, files, injectImmediately: true });
}

async function show(tab: Tab, view: View): Promise<boolean> {
  if (tab?.id === undefined) return false;
  try {
    await load(tab.id, 'popup.js');
    return await inPage(tab.id, showCard, [view]);
  } catch {
    return false;
  }
}

/** For pages where Chrome blocks extensions (settings, Web Store, some PDFs). */
async function openWindow(content: ForWindow): Promise<void> {
  forWindow = content;
  await chrome.windows.create({ url: 'result.html', type: 'popup', ...('shot' in content ? { width: 1100, height: 760 } : { width: 460, height: 480 }) });
}

/** A picture of the visible part of the tab. Taken before anything else, because a caption in a video can be gone a moment later. */
async function capture(tab: NonNullable<Tab>): Promise<string> {
  const take = () => chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  // Right after the browser starts, or when asked twice in a moment, Chrome can refuse. Then once more.
  const first = await take().catch(() => new Promise((done) => setTimeout(done, 400)).then(take));
  // Only if our own card was in the way: once more without it.
  const cleared = await inPage(tab.id!, clearScreen, []).catch(() => false);
  return cleared ? take().catch(() => first) : first;
}
const NO_PICTURE = 'Chrome did not allow a picture of this page. Reload the page and try again.';

/** First the picture, then the box. */
async function selectArea(tab: Tab): Promise<void> {
  if (tab?.id === undefined || tab.url?.startsWith(chrome.runtime.getURL(''))) return;
  let shot: string;
  try {
    shot = await capture(tab);
  } catch (error) {
    console.error(error);
    if (!(await show(tab, { kind: 'error', message: NO_PICTURE }))) await openWindow({ view: { kind: 'error', message: NO_PICTURE } });
    return;
  }
  await selectOn(tab.id, shot);
}
async function selectOn(tabId: number, shot: string, why = ''): Promise<void> {
  try {
    await load(tabId, 'popup.js', 'area.js');
    if (await inPage(tabId, startSelecting, [shot, why])) return;
  } catch { /* page not accessible */ }
  await openWindow({ shot });
}

async function readImage(tab: Tab, address: string, frameId: number): Promise<void> {
  if (tab?.id === undefined) return;
  // Taken at once, in case the image itself is out of reach.
  const shot = await capture(tab).catch(() => null);
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id, frameIds: [frameId] }, files: ['area.js'], injectImmediately: true });
    const [frame] = await chrome.scripting.executeScript({ target: { tabId: tab.id, frameIds: [frameId] }, func: grabImage, args: [address], injectImmediately: true });
    if (frame?.result) {
      await load(tab.id, 'popup.js', 'area.js');
      if (await inPage(tab.id, openImage, [address, frame.result, shot, frameId === 0])) return;
    }
  } catch { /* The image is in a frame from another website. */ }
  if (shot) await selectOn(tab.id, shot, 'Chrome does not let extensions read this image directly.');
  else if (!(await show(tab, { kind: 'error', message: NO_PICTURE }))) await openWindow({ view: { kind: 'error', message: NO_PICTURE } });
}

/** Gives a card its news. False: the card is gone. */
async function tellCard(id: string, state: PictureState, tabId?: number): Promise<boolean> {
  if (tabId !== undefined) return inPage(tabId, updatePicture, [id, state]).catch(() => false);
  return (await chrome.runtime.sendMessage({ type: 'picture', id, state } satisfies PictureUpdate).catch(() => false)) === true;
}

async function readPicture(request: ReadRequest): Promise<void> {
  try {
    await startModels();
    await chrome.runtime.sendMessage(request);
  } catch (error) {
    console.error(error);
    await tellCard(request.id, { status: 'failed', message: 'The text reader could not be started. Try again.' }, request.tabId);
  }
}

const knowledge = {
  own: (text: string) => detectLanguage(text) !== undefined,
  known: (word: string) => !detectLanguage(word)?.romanize(word).tokens.some((t) => t.source === 'rules'),
};
async function showLines({ id, state, tabId }: ReadUpdate): Promise<boolean> {
  if (state.status !== 'lines') return tellCard(id, state, tabId);
  const text = chooseLines(state.lines, state.limits, knowledge), plain = plainText(text);
  // Mostly doubtful text gets no Roman Urdu or English until the user has checked it.
  const view = text.trust === 'good' ? processText(plain, 'text') : undefined;
  const open = await tellCard(id, { status: 'read', text, dir: directionOf(plain), ...(view && { view }) }, tabId);
  if (open && view) void translate(view, tabId);
  return open;
}
async function redo(id: string, text: string, tabId?: number): Promise<void> {
  const view = processText(text, 'text');
  if (await tellCard(id, { status: 'redone', view }, tabId)) await translate(view, tabId);
}

/** Asks the hidden page for the English. Its answers arrive as separate messages. */
async function translate(view: View, tabId?: number): Promise<void> {
  if (view.kind !== 'result' || view.english !== undefined) return;
  const request: TranslateRequest = { type: 'translate', id: view.id, text: view.original, ...(tabId !== undefined && { tabId }) };
  try {
    await startModels();
    await chrome.runtime.sendMessage(request);
  } catch (error) {
    console.error(error);
    const state: EnglishState = { status: 'failed', message: 'The translator could not be started. The Roman Urdu above is not affected.' };
    if (tabId !== undefined) await inPage(tabId, updateEnglish, [view.id, state]).catch(() => false);
    else await chrome.runtime.sendMessage({ type: 'english', id: view.id, state } satisfies EnglishUpdate).catch(() => false);
  }
}

let starting: Promise<void> | undefined;
async function startModels(): Promise<void> {
  if ((await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT' as chrome.runtime.ContextType] })).length) return;
  starting ??= chrome.offscreen.createDocument({
    url: 'offscreen.html', reasons: ['WORKERS' as chrome.offscreen.Reason],
    justification: 'Runs the bundled text reader and translation model on this computer, using background threads.',
  }).finally(() => { starting = undefined; });
  await starting;
}
