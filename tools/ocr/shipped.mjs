// Reads test images with the shipped reader and saves the raw result.
// node tools/ocr/shipped.mjs <tune|score> <real|generated|mixed|captions> <area|whole> [first: without the second look] [label]
import { mkdirSync, writeFileSync } from 'node:fs';
import { captions, generated, mixed, openOcr, real } from './open.mjs';
import { compare, summary } from './score.mjs';
const [split, set, scope, look = 'both'] = process.argv.slice(2);
const items = { real, generated, mixed, captions }[set]().filter((r) => r.split === split).filter((_, i) => set !== 'captions' || i % 2 === Number(process.env.PART ?? i % 2)), b = await openOcr(undefined, 'tools/ocr/shipped-page.ts', 'read'), rows = [];
try {
  await b.page.evaluate(([i]) => globalThis.read(i, false), [[{ url: items[0].url, box: items[0].box }]]);
  for (let i = 0; i < items.length; i += 8) {
    const part = items.slice(i, i + 8), out = await b.page.evaluate(([l, t]) => globalThis.read(l, t), [part.map(({ url, box }) => ({ url, box: scope === 'area' ? box : undefined })), look !== 'first']);
    part.forEach((it, k) => { const read = out[k].lines.map((l) => l.words.map((w) => w.text).join(' ')); rows.push({ ...it, raw: out[k].lines, ms: out[k].ms, size: out[k].size, read, ...compare(it.lines, read, scope === 'whole') }); });
  }
} finally { await b.close(); }
mkdirSync('.cache/ocr/shipped', { recursive: true });
writeFileSync(`.cache/ocr/shipped/${split}-${set}-${scope}-${look}.json`, JSON.stringify(rows));
const s = summary(rows), ms = rows.map((r) => r.ms).sort((x, y) => x - y);
console.log(split, set, scope, look, `| letters ${s.cer.toFixed(1)}% words ${s.wer.toFixed(1)}% exact ${s.exact}/${s.n} | lost half: ${rows.filter((r) => r.errors / r.length >= 0.5).length} | extra ${rows.reduce((a, r) => a + r.extra, 0)} | ${s.each.map((e) => `${e.source} ${e.cer.toFixed(0)}`).join(', ')} | middle ${ms[ms.length >> 1]} ms, slowest ${ms.at(-1)} ms`);
