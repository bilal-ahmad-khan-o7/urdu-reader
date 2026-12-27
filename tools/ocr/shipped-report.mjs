// Sums up the results of shipped.mjs. Prints numbers only, never the text: node tools/ocr/shipped-report.mjs <tune|score>
import { readdirSync, readFileSync } from 'node:fs';
import { urdu } from '../../src/languages/ur/index.ts';
import { distance, letters, summary } from './score.mjs';
const pgOcr = Object.fromEntries([...readFileSync('src/ocr/pg.ts', 'utf8').matchAll(/(unsure|unsureUnknown|unreadable): ([\d.]+)/g)].map((m) => [m[1], Number(m[2])]));
const split = process.argv[2] ?? 'score', DIR = '.cache/ocr/shipped';
const rows = (set, scope) => readdirSync(DIR).filter((f) => f.startsWith(`${split}-${set}-${scope}-both`)).flatMap((f) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')));
const show = (name, r) => { if (!r.length) return; const s = summary(r); console.log(name.padEnd(34), `letters ${s.cer.toFixed(1)}%  words ${s.wer.toFixed(1)}%  no mistake ${s.exact}/${s.n}  lost at least half ${r.filter((x) => x.errors / x.length >= 0.5).length}`); };
for (const scope of ['area', 'whole']) {
  for (const style of ['nastaliq', 'naskh', 'handwritten']) show(`real ${style}, ${scope}`, rows('real', scope).filter((r) => r.style === style));
  for (const style of ['nastaliq', 'naskh']) for (const source of ['plain', 'photo']) show(`generated ${style} ${source}, ${scope}`, rows('generated', scope).filter((r) => r.style === style && r.source === source));
  // English words, in their place among the other words.
  for (const [name, list] of [['mixed, plain', rows('mixed', scope).filter((r) => r.source === 'plain')], ['mixed, photo', rows('mixed', scope).filter((r) => r.source === 'photo')], ['real, mostly English', rows('real', scope).filter((r) => /kun|van/.test(r.source))]]) {
    let n = 0, wrong = 0, both = 0, order = 0;
    for (const r of list) {
      const words = (l) => l.join(' ').split(/\s+/).filter(Boolean), english = (w) => /[A-Za-z]/.test(w), clean = (w) => (english(w) ? w.replace(/[^A-Za-z0-9’']/g, '').replace('’', "'") : 'U');
      const want = words(r.lines).map(clean), got = words(r.read).map(clean), a = want.filter((w) => w !== 'U'), b = got.filter((w) => w !== 'U');
      n += a.length; wrong += Math.min(a.length, distance(a, b));
      both++; if (distance(want, got) === distance(a, b) || want.join() === got.join()) order++;
    }
    if (n) console.log(`${name}, ${scope}`.padEnd(34), `English words wrong ${wrong}/${n} (${(100 * wrong / n).toFixed(0)}%)  pictures with the Urdu in its right place ${order}/${both}`);
  }
}
// Do the marks point at the right words?
for (const scope of ['area', 'whole']) {
  let bad = 0, caught = 0, good = 0, flagged = 0, silent = 0, junk = 0, shown = 0;
  for (const r of [...rows('real', scope), ...rows('generated', scope), ...rows('mixed', scope)]) {
    const norm = (s) => letters(s) || s.replace(/[^A-Za-z0-9']/g, ''), want = new Set(r.lines.join(' ').split(/\s+/).map(norm).filter(Boolean));
    let mistakes = 0, marks = 0;
    for (const l of r.raw) {
      const size = l.words.reduce((a, w) => a + w.text.length, 0), sure = l.words.reduce((a, w) => a + w.sure * w.text.length, 0) / size, found = l.words.filter((w) => want.has(norm(w.text))).length;
      if (!found) { junk++; if (sure >= pgOcr.unreadable) shown++; continue; }
      for (const w of l.words) if (norm(w.text)) {
        const ok = want.has(norm(w.text)), unknown = letters(w.text) && urdu.romanize(w.text).tokens.some((t) => t.source === 'rules'), mark = w.sure < pgOcr.unsure || (unknown && w.sure < pgOcr.unsureUnknown);
        if (ok) { good++; if (mark) flagged++; } else { bad++; mistakes++; if (mark) { caught++; marks++; } }
      }
    }
    if (mistakes && !marks) silent++;
  }
  if (good) console.log(`marks, ${scope}`.padEnd(34), `misread words marked ${caught}/${bad} (${(100 * caught / bad).toFixed(0)}%)  correct words marked ${flagged}/${good} (${(100 * flagged / good).toFixed(0)}%)  pictures with a mistake and no mark ${silent}  lines that are not the caption ${junk}, readable ${shown}`);
}
