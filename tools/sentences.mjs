import { readFileSync } from 'node:fs';
/** Dakshina's romanized sentences as lists of [Urdu word, Roman word]. */
export function readSentences() {
  const out = []; let cur = [];
  for (const line of readFileSync('.cache/data/sentences.aligned.tsv', 'utf8').split('\n')) {
    const [ur, roman] = line.split('\t');
    if (ur === '</s>') { out.push(cur); cur = []; } else if (roman) cur.push([ur, roman]);
  }
  return out;
}
export const isHeldOut = (index) => index % 5 === 0;
