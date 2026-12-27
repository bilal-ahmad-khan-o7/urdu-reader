// Writes docs/common-words.md: the 300 most common words in normal Urdu text, with our spelling and the runner-up.
// Frequency is averaged over three kinds of text, so that no single one decides.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { spell, urdu } from '../src/languages/ur/index.ts';
import { normalize, normalizeLetters, WORD } from '../src/languages/ur/normalize.ts';
import { READINGS } from '../src/languages/ur/readings.ts';
import { readSentences } from './sentences.mjs';

const D = '.cache/data/', read = (f) => readFileSync(D + f, 'utf8').split('\n');
const texts = {
  wikipedia: ['dev', 'test'].flatMap((x) => read(`sentences.${x}.native.txt`)),
  news: ['dev', 'devtest'].flatMap((x) => read(`flores/${x}/urd_Arab.${x}`)),
  everyday: execFileSync('bzip2', ['-dc'], { input: readFileSync(D + 'tatoeba.urd.tsv.bz2'), encoding: 'utf8' }).split('\n').map((l) => l.split('\t')[2] ?? ''),
};
const share = new Map(); // word -> its share of each kind of text
Object.values(texts).forEach((lines, k, all) => {
  const words = lines.flatMap((l) => (normalizeLetters(l).match(WORD) ?? []).map(normalize));
  for (const w of words) (share.get(w) ?? share.set(w, all.map(() => 0)).get(w))[k] += 1 / words.length;
});
// A word must occur in at least two kinds of text; this drops example names such as ٹام (Tom).
const top = [...share].filter(([, s]) => s.filter((x) => x > 0).length >= 2 && Math.max(...s) < 20 * [...s].sort((a, b) => b - a)[1])
  .map(([w, s]) => [w, s.reduce((a, b) => a + b) / s.length]).sort((a, b) => b[1] - a[1]).slice(0, 300);

// How people spelled each word in the Dakshina data: word list and whole sentences together.
const people = new Map();
const add = (ur, roman, n) => { const w = normalize(ur), r = roman.toLowerCase(); if (!/^[a-z]+$/.test(r)) return; const m = people.get(w) ?? people.set(w, new Map()).get(w); m.set(r, (m.get(r) ?? 0) + n); };
for (const f of ['lexicon.train.tsv', 'lexicon.dev.tsv', 'lexicon.test.tsv']) for (const l of read(f)) { const [u, r, n] = l.split('\t'); if (n) add(u, r, Number(n)); }
for (const s of readSentences()) for (const [u, r] of s) add(u, r, 1);

const REVIEW = JSON.parse(readFileSync('tools/common-words-review.json', 'utf8')); // notes made by eye
const rows = top.map(([w, freq], i) => {
  const readings = Object.hasOwn(READINGS, w) ? READINGS[w] : undefined;
  const shown = readings ?? [spell(w, w).roman];
  const all = [...(people.get(w) ?? [])].sort((a, b) => b[1] - a[1]), total = all.reduce((s, [, n]) => s + n, 0);
  const of = (r) => all.find(([x]) => x === r)?.[1] ?? 0;
  const ours = shown.reduce((s, r) => s + of(r), 0), next = all.find(([r]) => !shown.includes(r));
  const pct = (n) => (total ? `${Math.round((100 * n) / total)}%` : '-');
  const notes = [];
  if (REVIEW[w]) notes.push(REVIEW[w]);
  if (!readings && next && next[1] > ours) notes.push(`more people write "${next[0]}"`);
  else if (!readings && next && next[1] >= 0.8 * ours) notes.push('nearly a tie');
  return { i: i + 1, w, freq, shown, ours: pct(ours), next: next ? `${next[0]} (${pct(next[1])})` : '-', notes, readings };
});
if (process.argv.includes('--list')) console.log(rows.map((r) => `${r.w}=${r.shown.join('/')}|${r.next}${r.notes.length ? '!' : ''}`).join('  '));
const marked = rows.filter((r) => r.notes.length);
writeFileSync('docs/common-words.md', `# The 300 most common Urdu words

Please check the **${marked.length} marked words** first; they are repeated at the top. To change one, add it to \`words\` in \`src/languages/ur/fixes.json\`, or tell me.

- **Order:** average frequency in Wikipedia sentences (Dakshina), news and travel text (FLORES-200) and everyday sentences (Tatoeba). Words found in only one of them, or almost only in one, are left out.
- **Percentages:** how many people in the Dakshina data wrote the word that way. Everything in the "runner-up" column is the most common spelling we do *not* use.
- **Two spellings with "/"** are different readings of one word, which can be switched in the popup.
- **⚠ marks** were set by simple counting ("more people write", "nearly a tie") and by Claude (an AI) reading through the list. Nothing was changed because of them.
- The list is made by \`node tools/common-words.mjs\`. Spellings come from Dakshina, CC BY-SA 4.0, so this table has the same licence.

## Marked for review

| # | Urdu | Ours | Runner-up | Why |
|---|---|---|---|---|
${marked.map((r) => `| ${r.i} | ${r.w} | ${r.shown.join(' / ')} (${r.ours}) | ${r.next} | ${r.notes.join('; ')} |`).join('\n')}

## Full list

| # | Urdu | Ours | Runner-up | |
|---|---|---|---|---|
${rows.map((r) => `| ${r.i} | ${r.w} | ${r.shown.join(' / ')} (${r.ours}) | ${r.next} | ${r.notes.length ? '⚠' : ''} |`).join('\n')}
`);
console.log({ words: rows.length, marked: marked.length, sources: Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, v.length])) });
