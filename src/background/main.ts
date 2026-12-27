import type { EnglishState, EnglishUpdate, TranslateRequest } from '../core/messages.ts';
import { processText, type View } from '../core/process.ts';

const MENU = 'romanize-selection';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU, title: 'Show in Roman Urdu and English', contexts: ['selection'] });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU) void run(tab, info.selectionText);
});
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === MENU) void run(tab);
});
chrome.runtime.onMessage.addListener((message: EnglishUpdate, sender, reply) => {
  // Progress from the translator, on its way to the popup in a page. Result windows listen for themselves.
  if (sender.id !== chrome.runtime.id || message?.type !== 'english' || message.tabId === undefined) return;
  inPage(message.tabId, updatePopup, [message.id, message.state]).then(reply, () => reply(false));
  return true;
});
chrome.runtime.onMessage.addListener((message: { type: string; view: View }, sender) => {
  if (sender.id === chrome.runtime.id && message?.type === 'window-ready') void translate(message.view);
});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || message?.type !== MENU) return;
  // Sent by our toolbar menu. The click on the toolbar button granted access to the tab.
  chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([tab]) => run(tab)).then(() => reply(true));
  return true;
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

async function run(tab: chrome.tabs.Tab | undefined, menuText?: string): Promise<void> {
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
  if (tab?.id !== undefined && (await showInPage(tab.id, view))) return translate(view, tab.id);
  await showInWindow(selected.trim() ? view : { kind: 'error', message: 'Chrome does not let extensions read this page. Copy the text to another page, or right-click the selected text instead of using the shortcut.' });
}

// These two run inside the page, next to the popup script.
type Popup = { __urduReader?: { show(v: View): boolean; english(id: string, s: EnglishState): boolean } };
const showPopup = (v: View): boolean => (globalThis as Popup).__urduReader?.show(v) ?? false;
const updatePopup = (id: string, s: EnglishState): boolean => (globalThis as Popup).__urduReader?.english(id, s) ?? false;

async function inPage<A extends unknown[]>(tabId: number, func: (...args: A) => boolean, args: A): Promise<boolean> {
  const [frame] = await chrome.scripting.executeScript({ target: { tabId }, func, args });
  return frame?.result === true;
}

async function showInPage(tabId: number, view: View): Promise<boolean> {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['popup.js'] });
    return await inPage(tabId, showPopup, [view]);
  } catch {
    return false;
  }
}

/** For pages where Chrome blocks extensions (settings, Web Store, some PDFs). */
async function showInWindow(view: View): Promise<void> {
  await chrome.storage.session.set({ view });
  await chrome.windows.create({ url: 'result.html', type: 'popup', width: 460, height: 480 });
}

/** Asks the hidden translator page for the English. Its answers arrive as separate messages. */
async function translate(view: View, tabId?: number): Promise<void> {
  if (view.kind !== 'result' || view.english !== undefined) return;
  const request: TranslateRequest = { type: 'translate', id: view.id, text: view.original, ...(tabId !== undefined && { tabId }) };
  try {
    await startTranslator();
    await chrome.runtime.sendMessage(request);
  } catch (error) {
    console.error(error);
    const state: EnglishState = { status: 'failed', message: 'The translator could not be started. The Roman Urdu above is not affected.' };
    if (tabId !== undefined) await inPage(tabId, updatePopup, [view.id, state]).catch(() => false);
    else await chrome.runtime.sendMessage({ type: 'english', id: view.id, state } satisfies EnglishUpdate).catch(() => false);
  }
}

let starting: Promise<void> | undefined;
async function startTranslator(): Promise<void> {
  if ((await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT' as chrome.runtime.ContextType] })).length) return;
  starting ??= chrome.offscreen.createDocument({
    url: 'offscreen.html', reasons: ['WORKERS' as chrome.offscreen.Reason],
    justification: 'Runs the bundled translation model on this computer, using background threads.',
  }).finally(() => { starting = undefined; });
  await starting;
}
