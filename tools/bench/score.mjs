// Scores every result file on exactly the same sentences and writes the side-by-side table.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tidyEnglish } from '../../src/translate/tidy.ts';
const set = JSON.parse(readFileSync('.cache/testset.json', 'utf8'));
const models = {};
for (const f of readdirSync('.cache/results')) {
  const name = f.split('.')[0];
  if (/^(it2slim|opus|it2-original|original-opus-beam\d)$/.test(name)) for (const r of JSON.parse(readFileSync(`.cache/results/${f}`, 'utf8'))) (models[name] ??= [])[r.i] = tidyEnglish(r.text);
}
writeFileSync('.cache/results-merged.json', JSON.stringify({ set, models }));
if (models['it2-original'] && models.it2slim) {
  const n = models['it2-original'].length;
  console.log(`slim IndicTrans2 identical to the full one: ${models['it2-original'].filter((t, i) => t === models.it2slim[i]).length} of ${n}`);
}
console.log(execFileSync('.cache/venv/Scripts/python', ['tools/bench/score.py'], { encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } }));
