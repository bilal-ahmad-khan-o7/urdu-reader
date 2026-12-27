import './popup.ts';
import type { View } from '../core/process.ts';

const { view } = await chrome.storage.session.get('view');
await chrome.storage.session.remove('view');
(globalThis as unknown as { __urduReader: { show(v: View, inWindow: boolean): boolean } }).__urduReader.show(
  (view as View | undefined) ?? { kind: 'error', message: 'This result is no longer available. Select the text again.' }, true);
