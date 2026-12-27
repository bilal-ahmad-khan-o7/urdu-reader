// Our own window, for pages that Chrome closes to extensions.
import './popup.ts';
import './area.ts';
import type { EnglishUpdate, ForWindow, FromCard, PictureUpdate } from '../core/messages.ts';
import type { AreaTool } from './area.ts';
import type { Card } from './popup.ts';

const { __urduReader: card, __urduArea: area } = globalThis as unknown as { __urduReader: Card; __urduArea: AreaTool };
chrome.runtime.onMessage.addListener((message: EnglishUpdate | PictureUpdate, sender, reply) => {
  if (sender.id !== chrome.runtime.id || message?.tabId !== undefined) return;
  if (message.type === 'english') reply(card.english(message.id, message.state));
  if (message.type === 'picture') reply(card.picture(message.id, message.state));
});

const content = await chrome.runtime.sendMessage<FromCard, ForWindow | undefined>({ type: 'window-ready' });
if (content && 'shot' in content) await area.select(content.shot, true);
else {
  card.show(content?.view ?? { kind: 'error', message: 'This result is no longer available. Select the text again.' }, true);
  // The window is on screen; only now ask for the English.
  if (content?.view.kind === 'result') void chrome.runtime.sendMessage<FromCard>({ type: 'window-shown', view: content.view });
}
