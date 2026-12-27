// Turns the saved scores into the tables of the Stage 3a report, and writes every reading side by side.
// node tools/ocr/tables.mjs   (prints the tables; writes private/stage3a-readings.md)
import { readFileSync, writeFileSync } from 'node:fs';
import { summary } from './score.mjs';

const READERS = [['pg', 'PG-OCR'], ['paddle', 'PaddleOCR'], ['tesseract', 'Tesseract']];
const KINDS = [['cleaned', 'with'], ['plain', 'without']];
const load = (reader, scope) => JSON.parse(readFileSync(`.cache/ocr/scores/${reader}-${scope}.json`, 'utf8'));
const all = Object.fromEntries(READERS.flatMap(([r]) => ['area', 'whole'].map((s) => [`${r}-${s}`, load(r, s)])));

const GROUPS = {
  real: [
    ['Nastaliq', (r) => r.real && r.style === 'nastaliq'],
    ['Naskh', (r) => r.real && r.style === 'naskh'],
    ['Handwritten', (r) => r.real && r.style === 'handwritten'],
  ],
  generated: [
    ['Nastaliq, plain', (r) => !r.real && r.style === 'nastaliq' && r.source === 'plain'],
    ['Nastaliq, over photos', (r) => !r.real && r.style === 'nastaliq' && r.source === 'photo'],
    ['Naskh, plain', (r) => !r.real && r.style === 'naskh' && r.source === 'plain'],
    ['Naskh, over photos', (r) => !r.real && r.style === 'naskh' && r.source === 'photo'],
  ],
};
const cell = (rows) => { const s = summary(rows); return `${s.cer.toFixed(1)} / ${s.wer.toFixed(1)} (${s.exact} of ${s.n})`; };
for (const [name, groups] of Object.entries(GROUPS)) {
  for (const scope of ['area', 'whole']) {
    console.log(`\n### ${name}, ${scope}\n\n| Reader | Cleanup | ${groups.map(([g]) => g).join(' | ')} |\n|---|---|${groups.map(() => '---').join('|')}|`);
    for (const [r, title] of READERS) for (const [k, word] of KINDS) console.log(`| ${title} | ${word} | ${groups.map(([, g]) => cell(all[`${r}-${scope}`][k].filter(g))).join(' | ')} |`);
  }
}

const pg = { area: all['pg-area'].cleaned.filter((r) => r.real), whole: all['pg-whole'].cleaned.filter((r) => r.real) };
console.log('\n### PG-OCR by source (letters wrong %, area / whole)\n');
for (const e of summary(pg.area).each) console.log(`| ${e.source} | ${e.n} | ${e.cer.toFixed(1)} | ${summary(pg.whole).each.find((x) => x.source === e.source).cer.toFixed(1)} |`);
for (const s of ['area', 'whole']) console.log(s, 'at most 10% wrong:', pg[s].filter((r) => r.errors / r.length <= 0.1).length, 'at least half wrong:', pg[s].filter((r) => r.errors / r.length >= 0.5).length, 'nothing found:', pg[s].filter((r) => !r.got.trim()).length, 'of', pg[s].length);

const short = (f) => f.replace(/^Screenshot 2026-12-27 |\.png$/g, ''), text = (r) => (r.read.filter(Boolean).join(' / ') || '(nothing)').replaceAll('|', '\\|');
const clip = (t) => (t.length > 160 ? `${t.slice(0, 160)}…` : t);
writeFileSync('private/stage3a-readings.md', `# Stage 3a: what each reader read

Scoring images only, text area marked, with cleanup. \`/\` separates lines. Long texts are cut at 160 letters. Whole-image readings are not listed here.

| Image | Correct text | PG-OCR | PaddleOCR | Tesseract |
|---|---|---|---|---|
${pg.area.map((r, i) => `| ${short(r.file)} | ${[r.want.replaceAll(' | ', ' / '), ...READERS.map(([k]) => text(all[`${k}-area`].cleaned.filter((x) => x.real)[i]))].map(clip).join(' | ')} |`).join('\n')}
`);
