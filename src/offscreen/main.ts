// The hidden page that holds the translation model. Everything it reads is inside the extension.
import type { EnglishState, EnglishUpdate, TranslateRequest } from '../core/messages.ts';
import { detectLanguage } from '../core/registry.ts';
import { translateText } from '../core/translate.ts';
import { loadIndicTrans } from '../translate/indictrans.ts';
import { loadMarian } from '../translate/marian.ts';
import { setupRuntime } from '../translate/runtime.ts';
import type { Translator } from '../translate/types.ts';

declare const MODEL: 'indictrans2' | 'opus'; // filled in by tools/build.mjs
const IDLE_MS = 5 * 60_000; // free the memory when unused for this long

setupRuntime(chrome.runtime.getURL('/'));

async function read(name: string): Promise<Uint8Array> {
  const response = await fetch(chrome.runtime.getURL(`model/${name}`));
  if (!response.ok) throw new Error(`Missing model file ${name}`);
  return new Uint8Array(await response.arrayBuffer());
}

const loaded = new Map<string, Promise<Translator>>();
function model(tag: string): Promise<Translator> {
  let m = loaded.get(tag);
  if (!m) {
    m = MODEL === 'opus' ? loadMarian(read) : loadIndicTrans(read, tag);
    loaded.set(tag, m);
    m.catch(() => loaded.delete(tag)); // so that the next request tries again
  }
  return m;
}

async function handle({ id, tabId, text }: TranslateRequest): Promise<void> {
  const send = async (state: EnglishState): Promise<boolean> => {
    const update: EnglishUpdate = { type: 'english', id, state, ...(tabId !== undefined && { tabId }) };
    return (await chrome.runtime.sendMessage(update).catch(() => false)) === true;
  };
  try {
    const language = detectLanguage(text);
    if (!language) throw new Error('No supported language in the text');
    const ready = loaded.has(language.translation.tag);
    if (!(await send({ status: 'working', note: ready ? 'Translating…' : 'Loading the translator. This takes a few seconds the first time…' }))) return;
    const translator = await model(language.translation.tag);
    let open = true;
    const english = await translateText(text, language, (s) => translator.translate(s), async (soFar) => (open = await send({ status: 'working', note: 'Translating…', text: soFar })));
    if (open) await send({ status: 'done', text: english });
  } catch (error) {
    console.error(error);
    await send({ status: 'failed', message: 'The English translation could not be made. The Roman Urdu above is not affected. Select the text again to retry.' });
  }
}

let queue: Promise<void> = Promise.resolve();
let waiting = 0;
let idle: ReturnType<typeof setTimeout> | undefined;
chrome.runtime.onMessage.addListener((message: TranslateRequest, sender) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'translate') return;
  clearTimeout(idle);
  waiting++;
  queue = queue.then(() => handle(message)).finally(() => {
    if (--waiting === 0) idle = setTimeout(() => close(), IDLE_MS);
  });
});
