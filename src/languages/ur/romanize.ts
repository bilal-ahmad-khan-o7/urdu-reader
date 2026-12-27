import type { RomanizeResult, RomanPart, Source, Token } from '../../core/types.ts';
import { applyContext, isContextWord, PERSON } from './context.ts';
import { derive } from './derive.ts';
import { letterRules } from './letters.ts';
import { normalizeLetters, stripMarks, WORD } from './normalize.ts';
import { createPhraseFinder, type Phrase } from './phrases.ts';
import { markedReading, READINGS } from './readings.ts';

export interface UrduData {
  words: Record<string, string>;
  names: Record<string, string>;
  /** Hand-written; overrides everything else. */
  fixes: { words: Record<string, string>; names: Record<string, string> };
  phrases: Phrase[];
}

const PUNCTUATION: Record<string, string> = { '۔': '.', '؟': '?', '؛': ';', '،': ',', '٪': '%', '٬': ',', '٫': '.', '٭': '*' };
const digits = (s: string) => s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) & 15));
const punctuate = (s: string) => digits(s).replace(/[۔؟؛،٪٬٫٭]/g, (c) => PUNCTUATION[c]!);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const own = <T>(o: Record<string, T>, k: string): T | undefined => (Object.hasOwn(o, k) ? o[k] : undefined);

interface Word { raw: string; key: string; start: number; end: number }

export function createRomanizer({ words, names: listedNames, fixes, phrases }: UrduData) {
  const names = { ...listedNames, ...fixes.names };
  const phraseAt = createPhraseFinder(phrases);
  const lookup = (w: string) => own(fixes.words, w) ?? own(words, w);
  const isNameWord = (w: string | undefined) => w !== undefined && Object.hasOwn(names, w);

  /** Spelling of one word without looking at its neighbours. */
  function spell(key: string, marked: string): { roman: string; source: Source } {
    const fix = own(fixes.words, key);
    if (fix) return { roman: fix, source: 'fix' };
    const listed = own(words, key);
    if (listed) return { roman: listed, source: 'list' };
    const name = own(names, key);
    if (name) return { roman: name, source: 'name' };
    const derived = derive(key, lookup);
    if (derived) return { roman: derived, source: 'derived' };
    return { roman: letterRules(marked), source: 'rules' };
  }

  function romanize(input: string): RomanizeResult {
    const text = normalizeLetters(input);
    const found: Word[] = [...text.matchAll(WORD)].map((m) => ({ raw: m[0], key: stripMarks(m[0]), start: m.index, end: m.index + m[0].length }));
    const onlyUrdu = found.length > 0 && !/[\p{L}\p{N}]/u.test(text.replace(WORD, ''));

    // Whole phrases come before everything else, or اللہ اکبر would be taken for a person's name.
    if (onlyUrdu && !phraseAt(text, found, 0) && found.length > 1 && found.every((w) => isNameWord(w.key))) {
      const tokens: Token[] = found.map((w) => ({ text: w.raw, roman: names[w.key]!, source: 'name' }));
      const parts = render(text, found, tokens, true), roman = join(parts);
      return { roman, parts, tokens, name: 'full', nameRoman: roman };
    }

    const tokens: Token[] = [];
    const meanings: string[] = [];
    let person = false;
    for (let i = 0; i < found.length; i++) {
      const match = phraseAt(text, found, i);
      if (match) {
        found[i]!.end = found[i + match.length - 1]!.end;
        found.splice(i + 1, match.length - 1);
        tokens.push({ text: text.slice(found[i]!.start, found[i]!.end), roman: match.phrase.roman, source: 'phrase' });
        meanings.push((i > 0 ? (/\n/.test(text.slice(found[i - 1]!.end, found[i]!.start)) ? '\n' : ' ') : '') + match.phrase.english);
        continue;
      }
      const w = found[i]!;
      const startsClause = i === 0 || /[^\s\p{L}]|\n/u.test(text.slice(found[i - 1]!.end, w.start));
      // Hand-written fixes win over everything, including context rules.
      const byContext = own(fixes.words, w.key) || !isContextWord(w.key) ? undefined : applyContext(w.key, {
        ...sentenceAround(text, found, i), startsClause, wordsBefore: i, marked: w.raw, personBefore: person, isNameWord });
      const marked = markedReading(w.key, w.raw);
      const spelled = marked ? { roman: marked, source: 'context' as const } : byContext ? { roman: byContext, source: 'context' as const } : spell(w.key, w.raw);
      const others = marked ? [] : (own(READINGS, w.key) ?? []).filter((r) => r !== spelled.roman);
      // A written zer on the last letter links two words: "shab-e gham".
      const link = w.raw.length > 2 && w.raw.endsWith('\u0650') && !byContext ? '-e' : '';
      tokens.push({ text: w.raw, roman: spelled.roman + link, source: spelled.source, ...(others.length > 0 && { others: others.map((r) => r + link) }) });
      if (PERSON.has(w.key)) person = true;
    }
    // Nothing but fixed phrases: their meanings are known, so the translator is not needed.
    const english = onlyUrdu && meanings.length === tokens.length ? meanings.join('') : undefined;
    const single = onlyUrdu && !english && found.length === 1 ? own(names, found[0]!.key) : undefined;
    const parts = render(text, found, tokens, false);
    return { roman: join(parts), parts, tokens, name: single ? 'possible' : 'none', ...(single && { nameRoman: single }), ...(english && { english }) };
  }

  return { romanize, spell };
}

/** Longest stretch looked at on each side; text without punctuation could otherwise be one huge sentence. */
const REACH = 40;

function sentenceAround(text: string, found: Word[], i: number) {
  const ends = (a: number, b: number) => /[۔؟?!.\n]/.test(text.slice(a, b));
  let from = i, to = i;
  while (from > Math.max(0, i - REACH) && !ends(found[from - 1]!.end, found[from]!.start)) from--;
  while (to < Math.min(found.length - 1, i + REACH) && !ends(found[to]!.end, found[to + 1]!.start)) to++;
  const tail = text.slice(found[to]!.end, found[to + 1]?.start ?? text.length);
  return { words: found.slice(from, to + 1).map((w) => w.key), index: i - from, isQuestion: /^[^۔!.\n]*[؟?]/.test(tail) };
}

/** Puts Roman words back between the original punctuation, spaces and non-Urdu text. */
function render(text: string, found: Word[], tokens: Token[], keepCase: boolean): RomanPart[] {
  const parts: RomanPart[] = [];
  let out = '', at = 0;
  const add = (part: RomanPart) => {
    out += typeof part === 'string' ? part : part[0]!;
    if (typeof part === 'string' && typeof parts.at(-1) === 'string') parts.push(parts.pop() + part);
    else parts.push(part);
  };
  found.forEach((w, i) => {
    add(tidyGap(punctuate(text.slice(at, w.start)), i > 0, true));
    const { roman, others } = tokens[i]!;
    const startsSentence = /(^|[.?!]["'”’)\]]*\s+|:\s*["'“‘«]\s*)["'“‘«(\[]*\s*$/.test(out.slice(-12));
    const cased = !keepCase && startsSentence ? capital : (s: string) => s;
    add(others ? [roman, ...others].map(cased) : cased(roman));
    at = w.end;
  });
  add(tidyGap(punctuate(text.slice(at)), found.length > 0, false));
  return parts;
}

const join = (parts: RomanPart[]): string => parts.map((p) => (typeof p === 'string' ? p : p[0]!)).join('');

/** Fixes spacing around punctuation, but only where it touches an Urdu word, so English text and links stay untouched. */
function tidyGap(gap: string, afterUrdu: boolean, beforeUrdu: boolean): string {
  if (!afterUrdu) return gap;
  const g = gap.replace(/^[^\S\n]+(?=[,.;:?!%]+(?:[\s"'“”’»)]|$))/, '');
  return beforeUrdu ? g.replace(/^([,.;:?!]+)(?=["“]?$)/, '$1 ') : g;
}
