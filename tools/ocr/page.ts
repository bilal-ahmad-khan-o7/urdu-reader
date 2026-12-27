// Stage 3a: runs three text readers in a real browser page. Not part of the extension.
import { createWorker, OEM, PSM, type Worker } from 'tesseract.js';
import { ort, setupRuntime } from '../../src/translate/runtime.ts';
import { loadIndicTrans } from '../../src/translate/indictrans.ts';
import { cleanLine, type Clean } from './clean.ts';

type Box = [number, number, number, number];
export interface Options { engine: 'pg' | 'paddle' | 'tess-best' | 'tess-int' | 'tess-fast' | 'tess-int+eng'; finder: 'none' | 'pg' | 'paddle' | 'own'; clean: Clean; /** Read as it is and with light and dark swapped; keep the more certain one. */ both?: boolean; padX?: number; padY?: number; psm?: string;
  /** Cleanup applied before looking for lines. */ see?: Clean['mode'];
  /** In a marked area, read every line across the full width. */ wide?: boolean;
  /** In a whole picture: look again, closer, around every line found. */ zoom?: boolean;
  /** Drop lines read with less certainty than this (0 to 1). */ minSure?: number }
setupRuntime(`${location.origin}/`);
const sessions = new Map<string, Promise<ort.InferenceSession>>();
const session = (f: string) => sessions.get(f) ?? sessions.set(f, ort.InferenceSession.create(`/ocr/models/${f}.onnx`, { executionProviders: ['wasm'], logSeverityLevel: 3 })).get(f)!;
const pgChars: string[] = (await (await fetch('/ocr/models/pg/vocab.json')).json()).chars;
const yml = await (await fetch('/ocr/models/paddle/rec.yml')).text();
const paddleChars = [...yml.slice(yml.indexOf('character_dict:')).matchAll(/^\s*- (.*)$/gm)].map((m) => { const s = m[1]!; return s === "''''" ? "'" : /^'.*'$/.test(s) ? s.slice(1, -1) : /^".*"$/.test(s) ? JSON.parse(s) as string : s; });
paddleChars.push(' ');

function canvas(w: number, h: number) {
  const c = new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  return { c, g };
}
function crop(src: CanvasImageSource, [x0, y0, x1, y1]: Box, w = x1 - x0, h = y1 - y0) {
  const { c, g } = canvas(w, h);
  // Halve in steps first: one big reduction would skip pixels.
  g.drawImage(src, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
  return c;
}
const pixels = (c: OffscreenCanvas) => c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);

interface Reading { text: string; sure: number }
/** Best class per time step, repeats and blanks dropped. Class 0 is the blank for both models. `sure`: average certainty per letter. */
function ctc(data: Float32Array, steps: number, classes: number, chars: string[], logits: boolean): Reading {
  let out = '', prev = 0, sum = 0, n = 0;
  for (let t = 0; t < steps; t++) {
    let best = 0;
    for (let k = 1, o = t * classes; k < classes; k++) if (data[o + k]! > data[o + best]!) best = k;
    if (best && best !== prev) {
      out += chars[best - 1] ?? ''; n++;
      if (logits) { let z = 0; for (let k = 0; k < classes; k++) z += Math.exp(data[t * classes + k]! - data[t * classes + best]!); sum += 1 / z; } else sum += data[t * classes + best]!;
    }
    prev = best;
  }
  return { text: out, sure: n ? sum / n : 0 };
}
/** Text as seen from left to right -> reading order. English words and numbers inside keep their direction. */
export function toReadingOrder(seen: string): string {
  if (!/[\u0600-\u06FF]/.test(seen)) return seen;
  const flipped = [...seen].reverse().join('').replace(/[()[\]{}<>«»]/g, (c) => ')(][}{><»«'['()[]{}<>«»'.indexOf(c)]!);
  return flipped.replace(/[A-Za-z0-9\u00C0-\u024F\u06F0-\u06F9\u0660-\u0669]+(?:[ .,:/'_-]+[A-Za-z0-9\u00C0-\u024F\u06F0-\u06F9\u0660-\u0669]+)*/g, (s) => [...s].reverse().join(''));
}
async function readLine(engine: 'pg' | 'paddle', line: OffscreenCanvas): Promise<Reading> {
  if (engine === 'pg') {
    const w = Math.ceil(Math.max(16, Math.min(2048, Math.round((line.width * 80) / line.height))) / 4) * 4;
    const { data } = pixels(crop(line, [0, 0, line.width, line.height], w, 80)), x = new Float32Array(w * 80);
    for (let i = 0; i < x.length; i++) x[i] = (0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!) / 127.5 - 1;
    const r = (await (await session('pg/model_int8')).run({ image: new ort.Tensor('float32', x, [1, 1, 80, w]) })).logits!;
    return ctc(r.data as Float32Array, r.dims[1]!, r.dims[2]!, pgChars, true);
  }
  const w = Math.max(16, Math.min(3200, Math.ceil((line.width * 48) / line.height))), W = Math.max(320, w);
  const { data } = pixels(crop(line, [0, 0, line.width, line.height], w, 48)), x = new Float32Array(3 * 48 * W);
  for (let y = 0; y < 48; y++) for (let k = 0; k < w; k++) for (let ch = 0; ch < 3; ch++) x[ch * 48 * W + y * W + k] = data[(y * w + k) * 4 + (2 - ch)]! / 127.5 - 1;
  const out = await (await session('paddle/rec')).run({ x: new ort.Tensor('float32', x, [1, 3, 48, W]) }), r = Object.values(out)[0]!;
  return ctc(r.data as Float32Array, r.dims[1]!, r.dims[2]!, paddleChars, false);
}

/** Finds text lines. Both models give a map of how likely each pixel is text; each blob becomes a box. */
async function findLines(kind: 'pg' | 'paddle', img: OffscreenCanvas): Promise<Box[]> {
  const long = kind === 'pg' ? 1280 : 960, thresh = kind === 'pg' ? 0.34 : 0.3, keep = kind === 'pg' ? 0.44 : 0.6;
  let s = Math.min(long / Math.max(img.width, img.height), 1);
  if (Math.min(img.width, img.height) * s < 160) s *= Math.min(3, 180 / (Math.min(img.width, img.height) * s));
  const W = Math.max(32, Math.round((img.width * s) / 32) * 32), H = Math.max(32, Math.round((img.height * s) / 32) * 32);
  const { data } = pixels(crop(img, [0, 0, img.width, img.height], W, H)), x = new Float32Array(3 * W * H);
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let i = 0; i < W * H; i++) {
    const p = [data[i * 4 + 2]!, data[i * 4 + 1]!, data[i * 4]!], grey = 0.114 * p[0]! + 0.587 * p[1]! + 0.299 * p[2]!;
    for (let c = 0; c < 3; c++) x[c * W * H + i] = ((kind === 'pg' ? grey : p[c]!) / 255 - mean[c]!) / std[c]!;
  }
  const net = await session(kind === 'pg' ? 'pgshared/det_dbnet_v2' : 'paddle/det'), out = await net.run({ [net.inputNames[0]!]: new ort.Tensor('float32', x, [1, 3, H, W]) });
  const prob = (kind === 'pg' ? out.prob! : Object.values(out)[0]!).data as Float32Array, sep = kind === 'pg' ? out.sep!.data as Float32Array : undefined;
  const on = (i: number) => prob[i]! * (sep ? 1 - 0.65 * sep[i]! : 1) > thresh, seen = new Uint8Array(W * H), boxes: Box[] = [];
  for (let i = 0; i < W * H; i++) {
    if (seen[i] || !on(i)) continue;
    const todo = [i]; seen[i] = 1;
    let n = 0, sum = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
    while (todo.length) {
      const j = todo.pop()!, a = j % W, b = (j - a) / W;
      n++; sum += prob[j]!; x0 = Math.min(x0, a); x1 = Math.max(x1, a + 1); y0 = Math.min(y0, b); y1 = Math.max(y1, b + 1);
      for (const [k, ok] of [[j - 1, a > 0], [j + 1, a < W - 1], [j - W, b > 0], [j + W, b < H - 1]] as const) if (ok && !seen[k] && on(k)) { seen[k] = 1; todo.push(k); }
    }
    if (sum / n < keep || x1 - x0 < 6 || y1 - y0 < 3) continue;
    // The blobs are drawn smaller than the text on purpose; grow them back.
    const w = x1 - x0, h = y1 - y0, area = n, grow = kind === 'pg' ? [0.06 * w, 0.425 * h] : [(area * 1.5) / (2 * (w + h)), (area * 1.5) / (2 * (w + h))];
    boxes.push([(x0 - grow[0]!) * img.width / W, (y0 - grow[1]!) * img.height / H, (x1 + grow[0]!) * img.width / W, (y1 + grow[1]!) * img.height / H]);
  }
  // Boxes side by side at the same height belong to one line of text.
  const lines: Box[] = [];
  for (const b of boxes.sort((p, q) => p[1] - q[1])) {
    const h = b[3] - b[1], l = lines.find((o) => Math.min(o[3], b[3]) - Math.max(o[1], b[1]) > 0.6 * Math.min(h, o[3] - o[1]) && Math.max(o[0], b[0]) - Math.min(o[2], b[2]) < 1.2 * Math.max(h, o[3] - o[1]) && Math.max(h, o[3] - o[1]) < 2 * Math.min(h, o[3] - o[1]));
    if (l) { l[0] = Math.min(l[0], b[0]); l[1] = Math.min(l[1], b[1]); l[2] = Math.max(l[2], b[2]); l[3] = Math.max(l[3], b[3]); } else lines.push([...b]);
  }
  return lines.sort((p, q) => (p[1] + p[3]) - (q[1] + q[3])).map(([a, b, c, d]) => [Math.max(0, a), Math.max(0, b), Math.min(img.width, c), Math.min(img.height, d)]);
}

/** Full-width strips for the found lines. Small leftovers beside a line belong to it. */
function bands(boxes: Box[], width: number): Box[] {
  const out: Box[] = [];
  for (const [, y0, , y1] of [...boxes].sort((a, b) => (b[3] - b[1]) - (a[3] - a[1]))) {
    const near = out.find((o) => Math.min(o[3], y1) - Math.max(o[1], y0) > 0.4 * (y1 - y0));
    if (near) { near[1] = Math.min(near[1], y0); near[3] = Math.max(near[3], y1); } else out.push([0, y0, width, y1]);
  }
  return out.sort((a, b) => a[1] - b[1]);
}
/** Rough search over the whole picture, then a closer look around every find. Overlapping finds are joined. */
async function zoomed(kind: 'pg' | 'paddle', img: OffscreenCanvas, see: Clean['mode']): Promise<Box[]> {
  const out: Box[] = [];
  for (const [x0, y0, x1, y1] of await findLines(kind, img)) {
    const h = y1 - y0, a: Box = [Math.max(0, x0 - 3 * h), Math.max(0, y0 - 0.7 * h), Math.min(img.width, x1 + 3 * h), Math.min(img.height, y1 + 0.7 * h)];
    const near = await findLines(kind, cleanLine(crop(img, a), { mode: see ?? 'none' }));
    for (const n of near.length ? near.map(([p, q, r, s]): Box => [p + a[0], q + a[1], r + a[0], s + a[1]]) : [[x0, y0, x1, y1] as Box]) {
      const o = out.find((b) => Math.min(b[3], n[3]) - Math.max(b[1], n[1]) > 0.5 * Math.min(n[3] - n[1], b[3] - b[1]) && Math.min(b[2], n[2]) - Math.max(b[0], n[0]) > 0);
      if (o) { o[0] = Math.min(o[0], n[0]); o[1] = Math.min(o[1], n[1]); o[2] = Math.max(o[2], n[2]); o[3] = Math.max(o[3], n[3]); } else out.push(n);
    }
  }
  return out.sort((p, q) => p[1] + p[3] - q[1] - q[3]);
}
const found = new Map<string, Promise<Box[]>>(); // finding lines is slow and does not depend on the cleanup
const workers = new Map<string, Promise<Worker>>();
const tesseract = (kind: string) => workers.get(kind) ?? workers.set(kind, createWorker(kind.endsWith('+eng') ? ['urd', 'eng'] : 'urd', OEM.LSTM_ONLY, { workerPath: '/tess/worker.min.js', // The full-precision data needs the plain build; the faster one lacks a function for it.
  corePath: kind === 'best' ? '/tess/core/tesseract-core-lstm.wasm.js' : '/tess/core', langPath: `/tess/${kind.replace('+eng', '')}`, gzip: false, workerBlobURL: false, cacheMethod: 'none' })).get(kind)!;
async function tessRead(kind: string, img: OffscreenCanvas, psm: string): Promise<Reading> {
  const w = await tesseract(kind);
  await w.setParameters({ tessedit_pageseg_mode: psm as PSM });
  const { data } = await w.recognize(await img.convertToBlob({ type: 'image/png' }) as Blob);
  return { text: data.text, sure: data.text.trim() ? data.confidence / 100 : 0 };
}

async function best(o: Options, img: OffscreenCanvas, read: (c: OffscreenCanvas) => Promise<Reading>): Promise<string> {
  const keep = (r: Reading) => (r.sure >= (o.minSure ?? 0) ? r.text : '');
  if (!o.both) return keep(await read(cleanLine(img, o.clean)));
  const a = await read(cleanLine(img, { ...o.clean, mode: 'stretch' })), b = await read(cleanLine(img, { ...o.clean, mode: 'flip' }));
  return keep(a.sure >= b.sure ? a : b);
}

Object.assign(globalThis, {
  toReadingOrder,
  /** Loads the extension's translator next to the reader, to see what both need together. */
  async translator(text: string) {
    const t = await loadIndicTrans(async (f) => new Uint8Array(await (await fetch(`/model/${f}`)).arrayBuffer()), 'urd_Arab');
    return t.translate(text);
  },
  async run(items: { url: string; box?: Box; lines?: Box[] }[], o: Options) {
    const out: { raw: string[]; text: string[]; boxes: Box[]; found: Box[]; ms: number }[] = [];
    for (const { url, box, lines } of items) {
      const bmp = await createImageBitmap(await (await fetch(url)).blob()), t = performance.now();
      const whole = crop(bmp, [0, 0, bmp.width, bmp.height]), img = box ? crop(bmp, box) : whole;
      let boxes: Box[] = [], seenLines: Box[] = [], raw: string[] = [];
      if (o.finder === 'own') raw = (await best(o, img, (c) => tessRead(o.engine.slice(5), c, o.psm ?? '3'))).split('\n').filter((l) => l.trim());
      else {
        if (o.finder !== 'none') {
          boxes = lines ?? [];
          const key = `${o.finder} ${o.see} ${o.zoom} ${url} ${box}`, kind = o.finder;
          if (!lines) boxes = await (found.get(key) ?? found.set(key, (o.zoom && !box ? zoomed(kind, img, o.see) : findLines(kind, cleanLine(img, { mode: o.see ?? 'none' })))).get(key)!);
        }
        seenLines = boxes;
        if (box && o.wide) boxes = bands(boxes, img.width);
        if (!boxes.length && (box || o.finder === 'none')) boxes = [[0, 0, img.width, img.height]];
        for (const [x0, y0, x1, y1] of boxes) {
          const h = y1 - y0, px = (o.padX ?? 0) * h, py = (o.padY ?? 0) * h;
          const line = crop(img, [Math.max(0, x0 - px), Math.max(0, y0 - py), Math.min(img.width, x1 + px), Math.min(img.height, y1 + py)]), engine = o.engine;
          raw.push((await best(o, line, (c) => (engine === 'pg' || engine === 'paddle' ? readLine(engine, c) : tessRead(engine.slice(5), c, o.psm ?? '7')))).trim());
        }
      }
      out.push({ raw, text: o.engine === 'pg' || o.engine === 'paddle' ? raw.map(toReadingOrder) : raw, boxes, found: seenLines, ms: performance.now() - t });
    }
    return out;
  },
});
