// Decides what to show from the lines a reader found in a picture. Knows nothing about the reader or the language.
import type { Box, Line } from '../ocr/types.ts';

export type Why = 'username' | 'web address' | 'small mark' | 'unreadable';
export interface ShownWord { text: string; doubt: boolean }
export interface PictureText {
  /** 'none': nothing readable. 'unsure': too doubtful to use before the user has checked it. */
  trust: 'good' | 'unsure' | 'none';
  /** Paragraphs. Lines that only wrap have been joined, so that sentences stay whole. */
  lines: ShownWord[][];
  skipped: { text: string; why: Why }[];
  /** For the outlines. */
  areas: { box: Box; kind: 'text' | 'doubt' | 'skipped' }[];
}
export interface Limits { unsure: number; unsureUnknown: number; unreadable: number }
export interface Knowledge { /** Is any of this in the language we read? */ own(text: string): boolean; /** Is this word in the word list? */ known(word: string): boolean }

const ADDRESS = /(?:https?:|www\.)\S*|\b[A-Za-z0-9-]+\.(?:com|net|org|pk|in|co|io|tv|me|info)\b/i;
// @name, or one Latin "word" held together by dots, underscores or digits: some.name, some_name, name99.
// Readers often take the @ for a letter with an accent, such as Ö.
const HANDLE = /^@\s?[\w.]+$|^(?:@|[^\x00-\x7F])?(?=.*[a-z])[a-z0-9]+(?:[._]+[a-z0-9]*)+$|^[a-z]+\d{2,}$/i;
// Dots and underscores are often misread as a comma or a dash. Only trusted when nothing else is written in Latin letters.
const LOOSE_HANDLE = /^(?=.*[._,\d–—-])[a-z0-9]+(?:[._,\s–—-]+[a-z0-9]+)?[._,\s–—-]*$/;

const text = (l: Line) => l.words.map((w) => w.text).join(' ');
const average = (l: Line) => l.words.reduce((s, w) => s + w.sure * w.text.length, 0) / Math.max(1, l.words.reduce((s, w) => s + w.text.length, 0));
const height = (l: Line) => l.box[3] - l.box[1];
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;

export function chooseLines(lines: Line[], { unsure, unsureUnknown, unreadable }: Limits, { own, known }: Knowledge): PictureText {
  const readable = lines.filter((l) => average(l) >= unreadable), main = readable.filter((l) => own(text(l))), latin = readable.filter((l) => !own(text(l)) && /\p{L}{2}/u.test(text(l)));
  const size = middle(main.map(height));
  const why = (l: Line): Why | undefined => {
    const t = text(l).trim();
    if (!own(t) && ADDRESS.test(t) && l.words.length <= 2) return 'web address';
    if (!own(t) && HANDLE.test(t)) return 'username';
    if (average(l) < unreadable) return 'unreadable';
    if ((t.match(/[\p{L}\p{N}]/gu)?.length ?? 0) < 2) return 'small mark';
    if (own(t)) return undefined;
    if (latin.length === 1 && main.length && LOOSE_HANDLE.test(t)) return 'username';
    // Much smaller than the main text and not right next to it: a logo, a watermark or a shop sign.
    const near = main.some((m) => Math.max(m.box[1], l.box[1]) - Math.min(m.box[3], l.box[3]) < 0.8 * size && Math.max(m.box[0], l.box[0]) - Math.min(m.box[2], l.box[2]) < size);
    return size && height(l) < 0.6 * size && !near ? 'small mark' : undefined;
  };
  const out: PictureText = { trust: 'none', lines: [], skipped: [], areas: [] };
  let doubtful = 0, all = 0, last: Line | undefined;
  for (const l of lines) {
    const reason = why(l);
    if (reason) { out.skipped.push({ text: text(l), why: reason }); out.areas.push({ box: l.box, kind: 'skipped' }); continue; }
    // An empty stretch of the picture is sometimes read as one more full stop.
    const extra = (i: number) => i > 0 && l.words[i]!.text.length === 1 && !/[\p{L}\p{N}]/u.test(l.words[i]!.text) && l.words[i - 1]!.text.endsWith(l.words[i]!.text);
    const words = l.words.filter((_, i) => !extra(i)).map((w) => ({ text: w.text, doubt: w.sure < unsure || (w.sure < unsureUnknown && own(w.text) && !known(w.text)) }));
    const wraps = last && l.box[1] - last.box[3] < 0.8 * size && Math.max(height(l), height(last)) < 1.8 * Math.min(height(l), height(last)) && !/[۔؟!?.:]["'”’»)]*$/.test(text(last));
    if (wraps) out.lines.at(-1)!.push(...words); else out.lines.push(words);
    last = l;
    out.areas.push({ box: l.box, kind: words.some((w) => w.doubt) ? 'doubt' : 'text' });
    for (const w of words) { all += w.text.length; if (w.doubt) doubtful += w.text.length; }
  }
  if (out.lines.length) out.trust = doubtful > 0.4 * all ? 'unsure' : 'good';
  return out;
}
export const plainText = (p: PictureText): string => p.lines.map((l) => l.map((w) => w.text).join(' ')).join('\n');
