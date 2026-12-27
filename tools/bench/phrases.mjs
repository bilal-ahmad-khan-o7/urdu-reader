// How phrases inside sentences come out in English: node phrases.mjs <fixture> <name for the result>
import { readFileSync, writeFileSync } from 'node:fs';
import { openBench } from './run.mjs';
const [fixture, name] = process.argv.slice(2);
const rows = readFileSync(`tests/fixtures/${fixture}.tsv`, 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trimEnd().split('\t'));
const b = await openBench(name);
try {
  await b.load('it2slim');
  const out = await b.whole(rows.map((r) => r[1]));
  writeFileSync(`.cache/results-phrases-${name}.json`, JSON.stringify(rows.map((r, i) => [...r, out[i].text])));
} finally { await b.close(); }
