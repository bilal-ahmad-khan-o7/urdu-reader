// Compares what a reader returned with the correct text. Only Urdu letters and the spaces between words count:
// punctuation, vowel marks and English are left out, and Arabic and Urdu forms of a letter are the same.
import { normalizeLetters, stripMarks } from '../../src/languages/ur/normalize.ts';

export const letters = (s) => stripMarks(normalizeLetters(s)).normalize('NFC').replace(/[\u0640\u200c\u200d]/g, '').replace(/[^\u0621-\u064A\u0671-\u06D3\u06D5]+/g, ' ').trim();
/** Smallest number of letters to add, drop or change. With `inside`, text before and after the best match is free. */
export function distance(want, got, inside = false) {
  let row = got.map((_, j) => (inside ? 0 : j + 1)); row.unshift(0);
  for (let i = 0; i < want.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < got.length; j++) next.push(Math.min(row[j + 1] + 1, next[j] + 1, row[j] + (want[i] === got[j] ? 0 : 1)));
    row = next;
  }
  return inside ? Math.min(...row) : row.at(-1);
}
/** Errors and lengths of one image. `whole`: the caption may stand anywhere in the output; other text is counted as extra. */
export function compare(lines, read, whole) {
  const want = letters(lines.join(' ')), got = letters(read.join(' ')), words = (s) => s.split(' ').filter(Boolean);
  const errors = distance([...want], [...got], whole), wordErrors = distance(words(want), words(got), whole);
  return { errors, length: [...want].length, wordErrors, words: words(want).length, extra: Math.max(0, [...got].length - [...want].length), exact: errors === 0, got };
}
/** Letter errors in percent: each source counts equally, so a video with many frames does not decide alone. */
export function summary(rows) {
  const groups = Map.groupBy(rows, (r) => r.source), pct = (a, b) => (100 * a) / Math.max(1, b), sum = (l, k) => l.reduce((s, r) => s + r[k], 0), mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  const each = [...groups].map(([source, l]) => ({ source, n: l.length, cer: pct(sum(l, 'errors'), sum(l, 'length')), wer: pct(sum(l, 'wordErrors'), sum(l, 'words')) }));
  return { cer: mean(each.map((e) => e.cer)), wer: mean(each.map((e) => e.wer)), exact: rows.filter((r) => r.exact).length, n: rows.length, each };
}
