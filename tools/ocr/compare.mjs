// Final comparison on the scoring images. The settings below were chosen on the tuning images only and committed first.
// node tools/ocr/compare.mjs <reader> <area|whole>
import { mkdirSync, writeFileSync } from 'node:fs';
import { generated, openOcr, real } from './open.mjs';
import { compare, summary } from './score.mjs';

const none = { mode: 'none' };
const SETTINGS = {
  pg: {
    area: { plain: { engine: 'pg', finder: 'pg', see: 'none', clean: none, padX: 0.35, padY: 0.35, wide: true }, cleaned: { engine: 'pg', finder: 'pg', see: 'dark', clean: none, both: true, padX: 0.35, padY: 0.35, wide: true } },
    whole: { plain: { engine: 'pg', finder: 'pg', see: 'none', clean: none, padX: 0.35, padY: 0.35 }, cleaned: { engine: 'pg', finder: 'pg', see: 'dark', zoom: true, clean: none, both: true, padX: 0.35, padY: 0.35 } },
  },
  paddle: {
    area: { plain: { engine: 'paddle', finder: 'pg', see: 'none', clean: none, wide: true }, cleaned: { engine: 'paddle', finder: 'pg', see: 'dark', clean: none, both: true, wide: true } },
    whole: { plain: { engine: 'paddle', finder: 'pg', see: 'none', clean: none }, cleaned: { engine: 'paddle', finder: 'pg', see: 'dark', zoom: true, clean: none, both: true } },
  },
  tesseract: {
    area: { plain: { engine: 'tess-best', finder: 'own', clean: none, psm: '6' }, cleaned: { engine: 'tess-best', finder: 'own', clean: { mode: 'ink', minHeight: 60 }, psm: '6' } },
    whole: { plain: { engine: 'tess-best', finder: 'own', clean: none, psm: '11' }, cleaned: { engine: 'tess-best', finder: 'own', clean: { mode: 'ink', minHeight: 60 }, psm: '11' } },
  },
};
const [reader, scope] = process.argv.slice(2), whole = scope === 'whole';
const items = [...real(), ...generated()].filter((r) => r.split === 'score'), b = await openOcr(`score-${scope}`), result = {};
try {
  for (const [kind, o] of Object.entries(SETTINGS[reader][scope])) {
    const rows = [];
    for (let i = 0; i < items.length; i += 12) {
      const part = items.slice(i, i + 12), out = await b.run(part.map((r) => ({ url: r.url, box: whole ? undefined : r.box })), o);
      part.forEach((r, k) => rows.push({ file: r.file, source: r.source, style: r.style, real: !r.url.includes('/generated/'), want: r.lines.join(' | '), read: out[k].text, ...compare(r.lines, out[k].text, whole) }));
    }
    result[kind] = rows;
  }
} finally { await b.close(); }
mkdirSync('.cache/ocr/scores', { recursive: true });
writeFileSync(`.cache/ocr/scores/${reader}-${scope}.json`, JSON.stringify(result));
for (const [kind, rows] of Object.entries(result)) {
  const f = (name, g) => { const s = summary(rows.filter(g)); return `${name} ${s.cer.toFixed(1)}% (${s.exact}/${s.n})`; };
  console.log(reader, scope, kind.padEnd(8), '|', f('Nastaliq', (r) => r.real && r.style === 'nastaliq'), f('Naskh', (r) => r.real && r.style === 'naskh'), f('hand', (r) => r.style === 'handwritten'), '| generated', f('Nastaliq photo', (r) => !r.real && r.style === 'nastaliq' && r.source === 'photo'), f('plain', (r) => !r.real && r.style === 'nastaliq' && r.source === 'plain'), f('Naskh photo', (r) => !r.real && r.style === 'naskh' && r.source === 'photo'), f('plain', (r) => !r.real && r.style === 'naskh' && r.source === 'plain'));
}
