// Makes different encodings of the same Urdu text identical.

const LETTERS: Record<string, string> = {
  '\u064A': '\u06CC', // Arabic yeh        -> Urdu yeh
  '\u0649': '\u06CC', // alef maksura      -> Urdu yeh
  '\u0643': '\u06A9', // Arabic kaf        -> Urdu kaf
  '\u0647': '\u06C1', // Arabic heh        -> Urdu heh
  '\u06D5': '\u06C1', // ae                -> Urdu heh
  '\u0629': '\u06C3', // teh marbuta       -> Urdu form
  '\u06C0': '\u06C2', // heh with yeh above-> Urdu form
  '\u0623': '\u0627', // alef with hamza   -> alef
  '\u0625': '\u0627',
  '\u0671': '\u0627',
};
// Short-vowel marks (zabar, zer, pesh...), Quranic marks and the stretch character.
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u0640]/g;
// Invisible direction and joining characters. ZWNJ (200C) separates letter shapes inside one word.
const INVISIBLE = /[\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
// Ready-joined Arabic shapes such as the single-character ligature for Allah.
const PRESENTATION = /[\uFB50-\uFDFF\uFE70-\uFEFE]+/g;

/** Unifies letters and removes invisible characters, but keeps short-vowel marks. */
export function normalizeLetters(text: string): string {
  return text
    .replace(/\uFDFD/g, 'بسم الله الرحمن الرحيم') // the one-character form, which Unicode does not take apart
    .replace(PRESENTATION, (s) => s.normalize('NFKC'))
    .normalize('NFC')
    .replace(INVISIBLE, '')
    .replace(/\u06D3/g, '\u0626\u06D2') // one-character form of "ye with hamza"
    .replace(/\u0626\u0648/g, '\u0624')
    .replace(/[\u064A\u0649\u0643\u0647\u06D5\u0629\u06C0\u0623\u0625\u0671]/g, (c) => LETTERS[c]!);
}

export const stripMarks = (text: string): string => text.replace(MARKS, '');

/** The form used to look words up. */
export const normalize = (text: string): string => stripMarks(normalizeLetters(text));

const LETTER = '\\u0620-\\u063F\\u0641-\\u064A\\u066E-\\u066F\\u0671-\\u06D3\\u06D5\\u06EE\\u06EF\\u06FA-\\u06FC';
const MARK = '\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u0640\\u06D6-\\u06DC\\u06DF-\\u06E8\\u06EA-\\u06ED';
/** Matches one Urdu word in text already passed through normalizeLetters. */
export const WORD = new RegExp(`[${LETTER}][${LETTER}${MARK}]*`, 'g');
export const hasUrdu = (text: string): boolean => normalizeLetters(text).search(WORD) >= 0;
