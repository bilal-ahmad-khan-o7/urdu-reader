// Picks the sentences both translation models are scored on. Fixed spacing, no hand-picking.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const D = '.cache/data/';
const bz = (f) => execFileSync('bzip2', ['-dc'], { input: readFileSync(D + f), encoding: 'utf8', maxBuffer: 1e9 }).split('\n').map((l) => l.split('\t'));
const spread = (list, n) => Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]);
const ur = readFileSync(D + 'flores/devtest/urd_Arab.devtest', 'utf8').trim().split('\n'), en = readFileSync(D + 'flores/devtest/eng_Latn.devtest', 'utf8').trim().split('\n');
const flores = ur.map((u, i) => ({ set: 'news', ur: u.trim(), refs: [en[i].trim()] }));
const english = new Map(bz('tatoeba.eng.bz2').map(([id, , t]) => [id, t]));
const refs = new Map();
for (const [u, e] of bz('tatoeba.links.bz2')) if (english.has(e)) (refs.get(u) ?? refs.set(u, []).get(u)).push(english.get(e));
const everyday = bz('tatoeba.urd.tsv.bz2').filter(([id]) => refs.has(id)).map(([id, , t]) => ({ set: 'everyday', ur: t, refs: refs.get(id) }));
const quotes = readFileSync('tests/fixtures/quotes-scoring.tsv', 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.split('\t')).map(([u, e]) => ({ set: 'quotes', ur: u, refs: [e] }));
// Quotes go last so that earlier results keep their numbering.
const out = [...spread(flores, 200), ...spread(everyday, 300), ...quotes];
writeFileSync('.cache/testset.json', JSON.stringify(out, null, 1));
console.log({ flores: flores.length, everyday: everyday.length, chosen: out.length });
console.log(out.slice(0, 1), out.slice(-2));
