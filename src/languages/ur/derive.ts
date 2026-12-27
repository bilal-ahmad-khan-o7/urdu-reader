// Builds spellings for unlisted forms of listed words: plurals, verb endings, joined words.

/** [written ending, Roman ending] added to a complete listed word. */
const ADDED: [string, string][] = [
  ['یوں', 'iyon'], ['یاں', 'iyan'], ['ئیں', 'ein'], ['ؤں', 'on'], ['وں', 'on'], ['یں', 'ein'],
  ['ی', 'i'], ['ے', 'e'],
];
/** [ending, Roman ending] that replaces a final ا or ہ, as in larka -> larke. */
const REPLACED: [string, string][] = [['وں', 'on'], ['ے', 'e'], ['ی', 'i'], ['یاں', 'iyan'], ['یوں', 'iyon']];

/** Shortest part when splitting joined words; shorter parts match by accident. */
const MIN = 4;

export function derive(word: string, lookup: (w: string) => string | undefined): string | undefined {
  for (const [ending, roman] of REPLACED) {
    if (!word.endsWith(ending)) continue;
    const stem = word.slice(0, -ending.length);
    if (stem.length < 2) continue;
    const base = lookup(stem + 'ا') ?? lookup(stem + 'ہ');
    if (base && /ah?$/.test(base)) return base.replace(/a+h?$/, '') + roman;
  }
  for (const [ending, roman] of ADDED) {
    if (!word.endsWith(ending)) continue;
    const stem = word.slice(0, -ending.length);
    if (stem.length < 3) continue;
    // "iyon"/"iyan" belong to words ending in ی: kamzori -> kamzoriyon.
    const base = ending === 'یوں' || ending === 'یاں' ? lookup(stem + 'ی') ?? lookup(stem) : lookup(stem);
    if (base) return base.replace(roman.startsWith('i') ? /(i|ee)$/ : /$^/, '') + roman;
  }
  // Two listed words written without a space.
  if (word.startsWith('ال')) return undefined; // Arabic phrases split badly
  for (let cut = MIN; cut <= word.length - MIN; cut++) {
    const a = lookup(word.slice(0, cut)), b = lookup(word.slice(cut));
    if (a && b) return a + b;
  }
  return undefined;
}
