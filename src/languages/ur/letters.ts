// Fallback spelling for words found nowhere else. Urdu does not write short vowels,
// so this can only guess where an "a" belongs. Single vowels (a, o, i) match how people
// write unknown words clearly more often than doubled ones (aa, oo, ee).
import { stripMarks } from './normalize.ts';

const CONSONANT: Record<string, string> = {
  ب: 'b', پ: 'p', ت: 't', ٹ: 't', ث: 's', ج: 'j', چ: 'ch', ح: 'h', خ: 'kh', د: 'd', ڈ: 'd', ذ: 'z',
  ر: 'r', ڑ: 'r', ز: 'z', ژ: 'zh', س: 's', ش: 'sh', ص: 's', ض: 'z', ط: 't', ظ: 'z', غ: 'gh', ف: 'f',
  ق: 'q', ک: 'k', گ: 'g', ل: 'l', م: 'm', ن: 'n', ہ: 'h', ۃ: 't',
};
const SHORT: Record<string, string> = { '\u064E': 'a', '\u0650': 'i', '\u064F': 'u' };
const SHADDA = '\u0651', JAZM = '\u0652', TANWEEN = '\u064B';

interface Unit { kind: 'C' | 'V'; out: string; vowel?: string }

/** `word` may still carry short-vowel marks; when present they are used instead of guessing. */
export function letterRules(word: string): string {
  const chars = [...word];
  const bare = [...stripMarks(word)];
  const units: Unit[] = [];
  const last = () => units[units.length - 1];
  let i = -1; // position in `bare`
  for (const [at, c] of chars.entries()) {
    const prev = last();
    if (SHORT[c] || c === JAZM) { if (prev?.kind === 'C') prev.vowel = SHORT[c] ?? ''; continue; }
    if (c === SHADDA) { if (prev?.kind === 'C') prev.out = prev.out[0] + prev.out; continue; }
    if (c === TANWEEN) { if (prev?.kind === 'V') prev.out = 'an'; else units.push({ kind: 'V', out: 'an' }); continue; }
    if (stripMarks(c) === '') continue;
    i++;
    const first = i === 0, final = i === bare.length - 1;
    const next = bare[i + 1];
    const nextIsVowel = next !== undefined && 'اآویےئؤ'.includes(next);
    const vowel = (out: string) => units.push({ kind: 'V', out });
    const cons = (out: string) => units.push({ kind: 'C', out });
    switch (c) {
      case 'آ': vowel('aa'); break;
      case 'ا': if (first) { if (next !== 'ی' && next !== 'و') vowel(SHORT[chars[at + 1] ?? ''] ?? 'a'); } else vowel('a'); break;
      case 'و':
        if (first || prev?.kind === 'V' || next === 'ا' || next === 'ی' || next === 'ے') cons('w');
        else vowel('o');
        break;
      case 'ی':
        if (first && bare.length > 1) cons('y');
        else if (next === 'ا' || next === 'و') { if (prev?.kind === 'C') prev.vowel ??= 'i'; cons('y'); }
        else vowel('i');
        break;
      case 'ے': vowel('e'); break;
      case 'ئ':
        if (next === 'ے') { if (prev?.kind === 'C') prev.vowel ??= 'i'; cons('y'); }
        else if (next !== 'ی') vowel('i');
        break;
      case 'ؤ': vowel('o'); break;
      case 'ۂ': vowel('a'); break;
      case 'ء': break;
      case 'ع': if (first) vowel(nextIsVowel ? '' : 'a'); else if (prev?.kind === 'C') vowel(nextIsVowel ? '' : 'a'); break;
      case 'ں': cons('n'); last()!.vowel = ''; break;
      case 'ھ': if (prev?.kind === 'C') prev.out += 'h'; else cons('h'); break;
      case 'ہ':
        if (final && prev?.kind === 'C') vowel('a');
        else cons('h');
        break;
      default: cons(CONSONANT[c] ?? '');
    }
  }
  // Loanwords ending in "-ing".
  const [before, n, g] = units.slice(-3);
  if (units.length > 3 && n?.out === 'n' && g?.out === 'g') {
    if (before!.kind === 'C') before!.vowel ??= 'i';
    n.vowel = '';
  }
  // Put an "a" between neighbouring consonants so that no syllable starts with a cluster.
  let out = '';
  for (let k = 0; k < units.length; k++) {
    const u = units[k]!;
    out += u.out;
    if (u.kind !== 'C') continue;
    if (u.vowel !== undefined) { out += u.vowel; continue; }
    const next = units[k + 1];
    if (next?.kind !== 'C') continue;
    const openedByVowel = k > 0 && (units[k - 1]!.kind === 'V' || /[aeiou]$/.test(out.slice(0, -u.out.length)));
    const nextEnds = units[k + 2] === undefined;
    if (!openedByVowel || (nextEnds && next.out !== 'n')) out += 'a';
  }
  return out.replace(/aaa+/g, 'aa').replace(/([aeiou])\1{2,}/g, '$1$1');
}
