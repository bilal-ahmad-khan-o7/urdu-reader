// Urdu words inside English text: node mixed.mjs <tuning|scoring> <model...>
import { readFileSync } from 'node:fs';
import { openBench } from './run.mjs';
const [which, ...models] = process.argv.slice(2);
const rows = readFileSync(`tests/fixtures/mixed-${which}.tsv`, 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.split('\t'));
await Promise.all(models.map(async (name) => {
  const b = await openBench(name);
  try {
    await b.load(name);
    const out = await b.whole(rows.map(([t]) => t));
    let right = 0;
    const lines = rows.map(([text, want], i) => {
      const got = out[i].text, ok = want.split('|').some((w) => got.toLowerCase().includes(w));
      const kept = text.split(/\s+/).filter((w) => /[a-z]/i.test(w)).every((w) => got.includes(w));
      right += ok;
      return `  ${ok ? 'ok  ' : 'MISS'}${kept ? '' : ' ENGLISH CHANGED'} ${text}  =>  ${got}`;
    });
    console.log(`${name}: ${right}/${rows.length}\n${lines.join('\n')}`);
  } finally { await b.close(); }
}));
