// The hidden page that holds the text reader and the translation model. Everything it reads is inside the extension.
import { bitmapOf } from '../core/bytes.ts';
import type { EnglishState, EnglishUpdate, ReadRequest, ReadUpdate, TranslateRequest } from '../core/messages.ts';
import { detectLanguage } from '../core/registry.ts';
import { translateText } from '../core/translate.ts';
import { reader } from '../ocr/reader.ts';
import type { TextReader } from '../ocr/types.ts';
import { loadIndicTrans } from '../translate/indictrans.ts';
import { setupRuntime } from '../translate/runtime.ts';
import type { Translator } from '../translate/types.ts';

const IDLE_MS = 5 * 60_000; // free the memory when unused for this long

setupRuntime(chrome.runtime.getURL('/'));

const files = (folder: string) => async (name: string): Promise<Uint8Array> => {
  const response = await fetch(chrome.runtime.getURL(`${folder}/${name}`));
  if (!response.ok) throw new Error(`Missing file ${folder}/${name}`);
  return new Uint8Array(await response.arrayBuffer());
};

/** Something that is loaded once, on first use. A failed load is tried again next time. */
function once<T>(load: (progress: (done: number) => void) => Promise<T>) {
  let result: Promise<T> | undefined;
  return {
    get ready() { return result !== undefined; },
    get(progress: (done: number) => void): Promise<T> {
      result ??= load(progress).catch((error) => { result = undefined; throw error; });
      return result;
    },
  };
}
const textReader = once<TextReader>((progress) => reader.load(files('ocr'), progress));
const translators = new Map<string, ReturnType<typeof once<Translator>>>();
function translatorFor(tag: string) {
  let t = translators.get(tag);
  if (!t) translators.set(tag, (t = once((progress) => loadIndicTrans(files('model'), tag, progress))));
  return t;
}

/** Sends one state after the other. Remembers when the card has been closed. */
function line<S>(wrap: (state: S) => EnglishUpdate | ReadUpdate) {
  let open = true, last: Promise<unknown> = Promise.resolve();
  const send = (state: S): Promise<boolean> => {
    const sent = last.then(async () => (open &&= (await chrome.runtime.sendMessage(wrap(state)).catch(() => false)) === true));
    last = sent;
    return sent;
  };
  return { send, get open() { return open; } };
}

async function read({ id, tabId, picture, marked }: ReadRequest): Promise<void> {
  const card = line<ReadUpdate['state']>((state) => ({ type: 'lines', id, state, ...(tabId !== undefined && { tabId }) }));
  try {
    const loading = 'Loading the text reader. This takes a moment the first time…', working = 'Reading the picture…';
    if (!(await card.send(textReader.ready ? { status: 'working', note: working, done: 0 } : { status: 'working', note: loading, done: 0 }))) return;
    const model = await textReader.get((done) => void card.send({ status: 'working', note: loading, done }));
    const bitmap = await bitmapOf(picture), canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    canvas.getContext('2d', { willReadFrequently: true })!.drawImage(bitmap, 0, 0);
    bitmap.close();
    const lines = await model.read(canvas, marked, (done) => void card.send({ status: 'working', note: working, done }));
    const { unsure, unsureUnknown, unreadable } = reader;
    await card.send({ status: 'lines', lines, limits: { unsure, unsureUnknown, unreadable } });
  } catch (error) {
    console.error(error);
    await card.send({ status: 'failed', message: 'The picture could not be read because of an error. Try again, or select a smaller area.' });
  }
}

async function translate({ id, tabId, text }: TranslateRequest): Promise<void> {
  const card = line<EnglishState>((state) => ({ type: 'english', id, state, ...(tabId !== undefined && { tabId }) }));
  try {
    const language = detectLanguage(text);
    if (!language) throw new Error('No supported language in the text');
    const model = translatorFor(language.translation.tag), loading = 'Loading the translator. This takes a few seconds the first time…';
    if (!(await card.send(model.ready ? { status: 'working', note: 'Translating…' } : { status: 'working', note: loading, done: 0 }))) return;
    const translator = await model.get((done) => void card.send({ status: 'working', note: loading, done }));
    const english = await translateText(text, language, (s) => translator.translate(s), (soFar) => card.send({ status: 'working', note: 'Translating…', text: soFar }));
    if (card.open) await card.send({ status: 'done', text: english });
  } catch (error) {
    console.error(error);
    await card.send({ status: 'failed', message: 'The English translation could not be made. The Roman Urdu above is not affected. Select the text again, or press Redo, to retry.' });
  }
}

let queue: Promise<void> = Promise.resolve();
let waiting = 0;
let idle: ReturnType<typeof setTimeout> | undefined;
chrome.runtime.onMessage.addListener((message: TranslateRequest | ReadRequest, sender) => {
  if (sender.id !== chrome.runtime.id || (message?.type !== 'translate' && message?.type !== 'read')) return;
  clearTimeout(idle);
  waiting++;
  queue = queue.then(() => (message.type === 'read' ? read(message) : translate(message))).finally(() => {
    if (--waiting === 0) idle = setTimeout(() => close(), IDLE_MS);
  });
});
