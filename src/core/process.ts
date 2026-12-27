import { detectLanguage } from './registry.ts';
import type { NameKind, RomanPart } from './types.ts';

export const MAX_CHARS = 20_000;

/** Everything the popup needs to draw itself. Plain data only, and no nulls: Chrome drops them on the way into the page. */
export type View =
  | { kind: 'error'; message: string }
  | { kind: 'result'; id: string; original: string; dir: 'rtl' | 'ltr'; romanLabel: string; roman: string; romanParts: RomanPart[]; name: NameKind; nameRoman?: string; english?: string };

/** Text that is mostly English reads left to right, even with a few words of the other script inside. */
export function directionOf(text: string): 'rtl' | 'ltr' {
  const language = detectLanguage(text);
  const own = language ? text.match(language.translation.word)?.length ?? 0 : 0, latin = text.match(/\p{Script=Latin}+/gu)?.length ?? 0;
  return language && latin <= own ? language.dir : 'ltr';
}

/** `place` is only used in messages. */
export function processText(raw: string, place: 'selection' | 'text' = 'selection'): View {
  const text = raw.trim();
  if (!text) return { kind: 'error', message: place === 'text' ? 'The box is empty. Type or paste the Urdu text, then press Redo.' : 'No text is selected. Select some Urdu text and try again.' };
  if (text.length > MAX_CHARS) return { kind: 'error', message: `That ${place} is too long (${text.length.toLocaleString('en')} characters). Select up to ${MAX_CHARS.toLocaleString('en')}.` };
  const language = detectLanguage(text);
  if (!language) return { kind: 'error', message: place === 'text' ? 'There is no Urdu in this text.' : 'No Urdu text was found in the selection.' };
  const { roman, parts, name, nameRoman, english } = language.romanize(text);
  return {
    kind: 'result', id: crypto.randomUUID(), original: text, dir: directionOf(text), romanLabel: language.romanLabel, roman, romanParts: parts, name,
    ...(nameRoman && { nameRoman }),
    ...(name === 'full' ? { english: roman } : english && { english }), // a name's meaning is not translated
  };
}
