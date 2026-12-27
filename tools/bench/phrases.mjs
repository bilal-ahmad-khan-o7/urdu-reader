// How the translator handles fixed religious phrases inside ordinary sentences.
import { readFileSync, writeFileSync } from 'node:fs';
import { openBench } from './run.mjs';
const rows = readFileSync('tests/fixtures/phrase-sentences.tsv', 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trimEnd().split('\t'));
const alone = [...new Set(rows.map((r) => r[0]))];
const b = await openBench('it2slim');
try {
  await b.load('it2slim');
  const inside = await b.whole(rows.map((r) => r[1])), single = await b.whole(alone);
  rows.forEach((r, i) => console.log(`${r[1]}\n   => ${inside[i].text}\n   (${r[2]})`));
  console.log('--- alone, model only'); alone.forEach((p, i) => console.log(`${p} => ${single[i].text}`));
  writeFileSync(`.cache/results-phrases${process.argv[2] ?? ''}.json`, JSON.stringify(rows.map((r, i) => [...r, inside[i].text])));
} finally { await b.close(); }
