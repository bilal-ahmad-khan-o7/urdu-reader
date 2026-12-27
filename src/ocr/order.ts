// Some readers return a line as it looks from left to right. This puts it in the order it is read.
const LATIN = 'A-Za-z0-9\\u00C0-\\u024F\\u06F0-\\u06F9\\u0660-\\u0669', ARABIC = '\\u0610-\\u061A\\u0620-\\u065F\\u066E-\\u06D3\\u06D5-\\u06DC\\u06DF-\\u06E8\\u06EA-\\u06EF\\u06FA-\\u06FF';
const LATIN_RUN = new RegExp(`[${LATIN}]+(?:[ .,:/'’_@-]+[${LATIN}]+)*`, 'g');
const ARABIC_RUN = new RegExp(`[${ARABIC}]+(?:[^A-Za-z\\u00C0-\\u024F]*[${ARABIC}]+)*`, 'g');
const OPEN = '()[]{}<>«»', CLOSE = ')(][}{><»«';

const latinWords = (s: string) => s.match(/\b[AaI]\b|[A-Za-z\u00C0-\u024F]{2,}/g)?.length ?? 0;
const arabicWords = (s: string) => s.match(new RegExp(`[${ARABIC}]+`, 'g'))?.length ?? 0;

/** The direction of a text as a whole: the one most of its words have. */
export const mainDirection = (lines: string[]): 'rtl' | 'ltr' => (lines.reduce((n, l) => n + latinWords(l) - arabicWords(l), 0) > 0 ? 'ltr' : 'rtl');

/** For each character of the line in reading order: where it stood, seen from the left. `main` decides lines that mix both scripts. */
export function readingOrder(seen: string[], main: 'rtl' | 'ltr'): number[] {
  const text = seen.map((c) => (c.length === 1 ? c : ' ')).join(''), order = seen.map((_, i) => i);
  if (!arabicWords(text)) return order;
  const flip = (list: number[], from: number, to: number) => list.splice(from, to - from, ...list.slice(from, to).reverse());
  const flipLatin = (from: number, to: number) => {
    for (const m of order.slice(from, to).map((i) => text[i]).join('').matchAll(LATIN_RUN)) flip(order, from + m.index, from + m.index + m[0].length);
  };
  if (main === 'rtl' || !/[A-Za-z\u00C0-\u024F]/.test(text)) {
    order.reverse();
    flipLatin(0, order.length);
  } else for (const m of text.matchAll(ARABIC_RUN)) {
    flip(order, m.index, m.index + m[0].length);
    flipLatin(m.index, m.index + m[0].length); // numbers inside the run
  }
  return order;
}
/** Brackets are drawn mirrored in right-to-left text. */
export const mirrored = (c: string): string => CLOSE[OPEN.indexOf(c)] ?? c;
