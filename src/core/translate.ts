// Turns a whole selection into English. Knows nothing about any one language or model:
// the language pack says what its words look like, and `translate` runs whichever model is bundled.
import { tidyEnglish } from '../translate/tidy.ts';
import type { LanguagePack } from './types.ts';

export type TranslateSentence = (prepared: string) => Promise<string>;

const LATIN = /\p{Script=Latin}[\p{Script=Latin}\p{M}\p{N}'’-]*/gu;
/** Web addresses, e-mails, @names, #tags and emoji are never given to the model. */
const FIXED = /(?:https?:\/\/|www\.)\S+|\S+@\S+\.\S+|[@#][\p{Script=Latin}\p{N}_.]+|\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{M}\u200D\uFE0F\u{1F3FB}-\u{1F3FF}]*/gu;
const MAX_WORDS = 60; // far below the model's limit, so nothing is cut off
/** After these words a noun needs no article of its own: "my the book". */
const DETERMINER = /\b(?:a|an|the|my|your|his|her|its|our|their|this|that|these|those|every|each|no|any|some)\s*$/i;

/** Words that only have a capital because they began a sentence. Anything else could be a name. */
const ORDINARY = /^(?:The|An?|We|You|He|She|It|They|This|That|These|Those|There|My|Your|His|Her|Its|Our|Their|In|On|At|By|From|With|For|To|All|Every|Everything|Everyone|What|How|When|Where|Who|Why|Now|Today|Tomorrow|Next|Start|Let|Do|If|And|But|So)\b/;
const CLOSING = /["'”’»)\]]+$/;

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

/** Splits text but keeps every character, so that joining the parts gives the text back. */
function splitKeeping(text: string, pattern: RegExp): { text: string; hit: boolean }[] {
  const parts: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (const m of text.matchAll(pattern)) {
    if (m.index > at) parts.push({ text: text.slice(at, m.index), hit: false });
    if (m[0]) parts.push({ text: m[0], hit: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at), hit: false });
  return parts;
}

/** Cuts text into sentences; very long ones are cut again at a pause or, failing that, between words. */
export function sentences(text: string, end: RegExp): string[] {
  const out: string[] = [];
  let current = '';
  for (const part of splitKeeping(text, end)) {
    current += part.text;
    if (part.hit) { out.push(current); current = ''; }
  }
  if (current) out.push(current);
  return out.flatMap((sentence) => {
    const words = sentence.match(/\s*\S+\s*$|\s*\S+/g) ?? [sentence];
    const chunks: string[] = [];
    while (words.length > MAX_WORDS) {
      let cut = MAX_WORDS;
      for (let i = MAX_WORDS; i > MAX_WORDS / 2; i--) if (/[،,؛;:]$/.test(words[i - 1]!)) { cut = i; break; }
      chunks.push(words.splice(0, cut).join(''));
    }
    return [...chunks, words.join('')];
  });
}

/** `onProgress` receives the English so far after each sentence; returning false stops the work. */
export async function translateText(raw: string, language: LanguagePack, translate: TranslateSentence, onProgress?: (soFar: string) => Promise<boolean>): Promise<string> {
  const { word, sentenceEnd, clean, prepare, opening } = language.translation;
  const has = (text: string) => count(text, word) > 0;

  async function plain(text: string): Promise<string> {
    const english = tidyEnglish(await translate(prepare(text)));
    // The model likes to end everything with a mark, even when the original does not.
    return /[\p{L}\p{N}]\s*$/u.test(text) ? english.replace(/[.!]$/, '') : english;
  }

  /** Each run of this language's words inside other text, on its own. */
  async function pieces(text: string): Promise<string> {
    const run = new RegExp(`(?:${word.source})(?:[\\s\\p{M}]+(?:${word.source}))*`, 'gu');
    let out = '';
    for (const part of splitKeeping(text, run)) {
      if (!part.hit) { out += part.text; continue; }
      let english = await plain(part.text);
      if (/\p{Script=Latin}[^.!?]*$/u.test(out)) {
        if (!/^(?:I\b|\p{Lu}\p{Lu})/u.test(english)) english = english.charAt(0).toLowerCase() + english.slice(1);
        // Alone, a word comes back as "the light". The writer's own English already has the articles it needs.
        english = english.replace(DETERMINER.test(out) ? /^(?:the|an?)\s+/i : /^the\s+/i, '');
      }
      out += english;
    }
    return out;
  }

  /** A sentence that begins with a fixed expression: its known meaning, then only the rest is translated. */
  async function withOpening(text: string): Promise<string | undefined> {
    const [, quote = '', body = ''] = /^(["'“‘«([]*)([\s\S]*)$/.exec(text) ?? [];
    const found = opening(body);
    if (!found) return undefined;
    const tail = body.slice(found.length), close = CLOSING.exec(tail)?.[0] ?? '';
    if (!/[\p{L}\p{N}]/u.test(tail)) return quote + (tail.includes('!') ? found.english.replace(/\.$/, '!') : found.english) + close;
    // A quoted phrase inside a longer sentence is being talked about.
    if (!found.joins || /^\s*["'”’»)\]]/.test(tail)) return undefined;
    const rest = tail.replace(/^[^\p{L}\p{N}"'“‘«(]+/u, '');
    const english = await sentence(quote && close ? rest.slice(0, -close.length) : rest);
    const joined = found.joins === '.' ? `${found.english} ${english}`
      : `${found.english.replace(/\.$/, ',')} ${ORDINARY.test(english) ? english.charAt(0).toLowerCase() + english.slice(1) : english}`;
    return quote + joined + (quote && close);
  }

  async function sentence(text: string): Promise<string> {
    if (!has(text)) return text;
    const [, before = '', middle = '', after = ''] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text) ?? [];
    const opened = await withOpening(middle);
    if (opened !== undefined) return before + opened + after;
    const latin = middle.match(LATIN) ?? [];
    if (!latin.length) return before + (await plain(middle)) + after;
    if (latin.length < count(middle, word)) {
      // Mostly this language: translate it whole for a natural word order, if the English words survive.
      const whole = await plain(middle);
      if (latin.every((w) => whole.includes(w))) return before + whole + after;
    }
    return before + (await pieces(middle)) + after;
  }

  let out = '';
  for (const line of splitKeeping(clean(raw), /\n+/g)) {
    if (line.hit || !has(line.text)) { out += line.text; continue; }
    for (const part of splitKeeping(line.text, FIXED)) {
      if (part.hit) { out += part.text; continue; }
      for (const s of sentences(part.text, sentenceEnd)) {
        const english = await sentence(s);
        // Sentence marks without a space after them would otherwise glue two sentences together.
        out += (/[.!?]$/.test(out) && /^["']?\p{L}/u.test(english) ? ' ' : '') + english;
        if (onProgress && has(s) && !(await onProgress(out))) return out;
      }
    }
  }
  return out;
}
