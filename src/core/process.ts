import { detectLanguage } from './registry.ts';
import type { NameKind, RomanPart } from './types.ts';

export const MAX_CHARS = 20_000;

/** Everything the popup needs to draw itself. Plain data only, and no nulls: Chrome drops them on the way into the page. */
export type View =
  | { kind: 'error'; message: string }
  | { kind: 'result'; id: string; original: string; dir: 'rtl' | 'ltr'; romanLabel: string; roman: string; romanParts: RomanPart[]; name: NameKind; nameRoman?: string; english?: string };

export function processText(raw: string): View {
  const text = raw.trim();
  if (!text) return { kind: 'error', message: 'No text is selected. Select some Urdu text and try again.' };
  if (text.length > MAX_CHARS) return { kind: 'error', message: `That selection is too long (${text.length.toLocaleString('en')} characters). Select up to ${MAX_CHARS.toLocaleString('en')}.` };
  const language = detectLanguage(text);
  if (!language) return { kind: 'error', message: 'No Urdu text was found in the selection.' };
  const { roman, parts, name, nameRoman, english } = language.romanize(text);
  // Text that is mostly English reads left to right, even with a few words of the other script inside.
  const own = text.match(language.translation.word)?.length ?? 0, latin = text.match(/\p{Script=Latin}+/gu)?.length ?? 0;
  return {
    kind: 'result', id: crypto.randomUUID(), original: text, dir: latin > own ? 'ltr' : language.dir, romanLabel: language.romanLabel, roman, romanParts: parts, name,
    ...(nameRoman && { nameRoman }),
    ...(name === 'full' ? { english: roman } : english && { english }), // a name's meaning is not translated
  };
}
