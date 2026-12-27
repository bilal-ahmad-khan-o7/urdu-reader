import './popup.ts';
import type { EnglishState, EnglishUpdate } from '../core/messages.ts';
import type { View } from '../core/process.ts';

const popup = (globalThis as unknown as { __urduReader: { show(v: View, inWindow: boolean): boolean; english(id: string, s: EnglishState): boolean } }).__urduReader;
chrome.runtime.onMessage.addListener((message: EnglishUpdate, sender, reply) => {
  if (sender.id === chrome.runtime.id && message?.type === 'english' && message.tabId === undefined) reply(popup.english(message.id, message.state));
});

const { view } = (await chrome.storage.session.get('view')) as { view?: View };
await chrome.storage.session.remove('view');
popup.show(view ?? { kind: 'error', message: 'This result is no longer available. Select the text again.' }, true);
// The window is on screen; only now ask for the English.
if (view?.kind === 'result') await chrome.runtime.sendMessage({ type: 'window-ready', view });
