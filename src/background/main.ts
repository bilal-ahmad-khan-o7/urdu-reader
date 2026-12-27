import { processText, type View } from '../core/process.ts';

const MENU = 'romanize-selection';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU, title: 'Show in Roman Urdu', contexts: ['selection'] });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU) void run(tab, info.selectionText);
});
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === MENU) void run(tab);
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
  if (tab?.id !== undefined && (await showInPage(tab.id, view))) return;
  await showInWindow(selected.trim() ? view : { kind: 'error', message: 'Chrome does not let extensions read this page. Copy the text to another page, or right-click the selected text instead of using the shortcut.' });
}

async function showInPage(tabId: number, view: View): Promise<boolean> {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['popup.js'] });
    const [shown] = await chrome.scripting.executeScript({
      target: { tabId },
      func: (v: View) => (globalThis as { __urduReader?: { show(v: View): boolean } }).__urduReader?.show(v) ?? false,
      args: [view],
    });
    return shown?.result === true;
  } catch {
    return false;
  }
}

/** For pages where Chrome blocks extensions (settings, Web Store, some PDFs). */
async function showInWindow(view: View): Promise<void> {
  await chrome.storage.session.set({ view });
  await chrome.windows.create({ url: 'result.html', type: 'popup', width: 460, height: 480 });
}
