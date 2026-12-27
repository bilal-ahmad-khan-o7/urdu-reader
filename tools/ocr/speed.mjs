// Speed and memory of one reader, alone on the computer: node tools/ocr/speed.mjs <pg|paddle|tesseract>
import { statSync } from 'node:fs';
import { openOcr, real } from './open.mjs';
const reader = process.argv[2], M = '.cache/ocr/models/', mb = (l) => l.reduce((s, f) => s + statSync(M + f).size, 0) / 1e6;
const o = { pg: { engine: 'pg', finder: 'pg', see: 'dark', clean: {}, both: true, padX: 0.35, padY: 0.35 }, paddle: { engine: 'paddle', finder: 'pg', see: 'dark', clean: {}, both: true }, tesseract: { engine: 'tess-best', finder: 'own', clean: { mode: 'ink', minHeight: 60 }, psm: '6' } }[reader];
const size = { pg: ['pg/model_int8.onnx', 'pg/vocab.json', 'pgshared/det_dbnet_v2.onnx'], paddle: ['paddle/rec.onnx', 'pgshared/det_dbnet_v2.onnx'], tesseract: ['tess/best-urd.traineddata'] }[reader];
const items = real().filter((r) => r.split === 'score' && r.lines.length === 1).filter((_, i) => i % 6 === 0).slice(0, 8), mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const b = await openOcr(`speed-${reader}-${process.pid}`);
try {
  const before = await b.memory(), area = items.map(({ url, box }) => ({ url, box })), whole = items.map(({ url }) => ({ url }));
  const first = (await b.run(area.slice(0, 1), { ...o, wide: true }, true))[0].ms;
  const a = (await b.run(area.slice(1), { ...o, wide: true }, true)).map((r) => r.ms), w = (await b.run(whole.slice(0, 6), reader === 'tesseract' ? { ...o, psm: '11' } : { ...o, zoom: true }, true)).map((r) => r.ms);
  console.log(JSON.stringify({ reader, modelMB: +mb(size).toFixed(1), firstMs: Math.round(first), areaMs: Math.round(mid(a)), wholeMs: Math.round(mid(w)), memoryMB: (await b.memory()) - before }));
} finally { await b.close(); }
