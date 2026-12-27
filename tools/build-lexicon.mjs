// Builds the shipped word list (Dakshina, CC BY-SA 4.0) and names list (Wikidata, CC0).
// Every fifth Dakshina sentence is held out and never used here; tools/evaluate.mjs scores on it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { normalize, WORD } from '../src/languages/ur/normalize.ts';
import { isHeldOut, readSentences } from './sentences.mjs';

const D = '.cache/data/';
const OUT = 'src/languages/ur/data/';
mkdirSync(OUT, { recursive: true });
const isWord = (w) => (w.match(WORD) ?? [])[0] === w;
const add = (map, w, r, n) => { const x = map.get(w) ?? map.set(w, new Map()).get(w); x.set(r, (x.get(r) ?? 0) + n); };

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/** Most common spelling. Ties go to the spelling closest to all the others. */
function best(variants) {
  const all = [...variants], top = Math.max(...all.map((v) => v[1]));
  const cost = (r) => all.reduce((s, [o, n]) => s + (n * distance(r, o)) / Math.max(r.length, o.length), 0);
  return all.filter((v) => v[1] === top).map(([r]) => [r, cost(r)]).sort((a, b) => a[1] - b[1] || a[0].length - b[0].length || (a[0] < b[0] ? -1 : 1))[0][0];
}

const words = new Map();
for (const line of readFileSync(D + 'lexicon.train.tsv', 'utf8').split('\n')) {
  const [ur, roman, n] = line.split('\t');
  if (!roman) continue;
  const w = normalize(ur), r = roman.toLowerCase().replace(/[^a-z]/g, '');
  if (r && isWord(w)) add(words, w, r, Number(n));
}
const listOnly = words.size;
const frequency = new Map();
readSentences().forEach((s, i) => {
  if (isHeldOut(i)) return;
  for (const [ur, roman] of s) {
    const w = normalize(ur);
    if (!isWord(w)) continue;
    frequency.set(w, (frequency.get(w) ?? 0) + 1);
    if (/^[a-z]+$/.test(roman)) add(words, w, roman, 1);
  }
});

const names = new Map();
for (const line of readFileSync(D + 'people.csv', 'utf8').split(/\r?\n/).slice(1)) {
  const m = /^([^",]+),([^",]+)$/.exec(line);
  if (!m) continue;
  const ur = normalize(m[1]).trim().split(/\s+/), en = m[2].normalize('NFD').replace(/\p{M}/gu, '').trim().split(/\s+/);
  if (ur.length !== en.length) continue;
  ur.forEach((w, i) => { if (isWord(w) && w.length > 1 && /^[A-Z][a-z]+(-[A-Za-z]+)?$/.test(en[i])) add(names, w, en[i], 1); });
}
const total = (v) => [...v.values()].reduce((a, b) => a + b, 0);
// Keep words seen in at least 3 people's names, and drop everyday words that rarely are names.
const keptNames = [...names].filter(([w, v]) => total(v) >= 3 && total(v) * 8 >= (frequency.get(w) ?? 0));

const save = (file, entries) => writeFileSync(OUT + file, '{\n' + entries.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n') + '\n}\n');
save('words.json', [...words].map(([w, v]) => [w, best(v)]));
save('names.json', keptNames.map(([w, v]) => [w, best(v)]));
console.log({ words: words.size, fromWordList: listOnly, names: keptNames.length });
console.log('dropped as everyday words:', [...names].filter(([w, v]) => total(v) >= 3 && total(v) * 8 < (frequency.get(w) ?? 0)).map(([w]) => w).join(' '));
