// Translates the shared test set in the browser: node quality.mjs <model> <first> <end>
import { readFileSync, writeFileSync } from 'node:fs';
import { openBench } from './run.mjs';
const [name, first, end] = process.argv.slice(2);
const set = JSON.parse(readFileSync('.cache/testset.json', 'utf8')).map((x, i) => ({ i, ur: x.ur })).slice(Number(first), Number(end));
const b = await openBench(name);
try {
  await b.load(name);
  const out = await b.run(set.map((x) => x.ur));
  writeFileSync(`.cache/results/${name}.${first}.json`, JSON.stringify(set.map((x, k) => ({ i: x.i, ...out[k] }))));
  console.log(name, first, 'done', out.length);
} finally { await b.close(); }
