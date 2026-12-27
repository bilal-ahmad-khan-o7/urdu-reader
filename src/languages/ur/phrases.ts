// Fixed expressions, mostly Arabic, that must be read as a whole. The list is phrases.json.
import { normalize } from './normalize.ts';

export interface Phrase {
  /** The phrase and other common ways of writing it. Spaces and letter forms do not matter. */
  urdu: string[];
  roman: string;
  /** Fixed meaning, used when the phrase is the whole selection. */
  english: string;
}

/** Ignores everything that varies between writers: spaces, marks, hamza, and the forms of alef and round te. */
const phraseKey = (text: string): string => normalize(text).replace(/[\s\u0621]/g, '').replace(/\u0622/g, '\u0627').replace(/\u06C3/g, '\u06C1');

export function createPhraseFinder(list: Phrase[]) {
  const byKey = new Map(list.flatMap((p) => p.urdu.map((u) => [phraseKey(u), p] as const)));
  const longest = Math.max(0, ...[...byKey.keys()].map((k) => k.length));

  /** The longest phrase that begins at word `from` and ends at the end of a word. */
  return (text: string, words: { key: string; start: number; end: number }[], from: number): { phrase: Phrase; length: number } | undefined => {
    let key = '', found: { phrase: Phrase; length: number } | undefined;
    for (let i = from; i < words.length; i++) {
      if (i > from && /\S/.test(text.slice(words[i - 1]!.end, words[i]!.start))) break;
      key += phraseKey(words[i]!.key);
      if (key.length > longest) break;
      const phrase = byKey.get(key);
      if (phrase) found = { phrase, length: i - from + 1 };
    }
    return found;
  };
}
