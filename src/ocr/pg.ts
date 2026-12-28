// PG-OCR Urdu v1 (https://huggingface.co/loay/pg-ocr-urdu-v1) and its line finder. Everything specific to it is in this file.
// How pictures are prepared for the two models, and the settings for finding lines, follow the author's program (pg_ocr/ in pg-ocr-shared-v1, Apache-2.0, copyright 2026 loay).
import { ort } from '../translate/runtime.ts';
import { bands, boxesFrom, merge } from './boxes.ts';
import { crop, pixels, stretch, thinLight } from './canvas.ts';
import { mainDirection, mirrored, readingOrder } from './order.ts';
import type { Box, Line, Progress, ReadFile, ReaderKind, TextReader, Word } from './types.ts';

interface Letter { char: string; sure: number }
const average = (l: Letter[]) => (l.length ? l.reduce((s, x) => s + x.sure, 0) / l.length : 0);
const HEIGHT = 80, PAD = 0.35, CERTAIN = 0.9;

/** Size of the strokes the second look keeps, as a share of the picture's longer side. */
const THIN = 0.004;
/** Lets the bench switch parts off. */
export const search = { second: true };

async function load(read: ReadFile, progress?: Progress): Promise<TextReader> {
  const options = { executionProviders: ['wasm'], logSeverityLevel: 3 } as const;
  const chars = (JSON.parse(new TextDecoder().decode(await read('vocab.json'))) as { chars: string[] }).chars;
  const finder = await ort.InferenceSession.create(await read('finder.onnx'), options);
  progress?.(0.4);
  const reader = await ort.InferenceSession.create(await read('reader.onnx'), options);
  progress?.(1);

  async function find(img: OffscreenCanvas): Promise<Box[]> {
    let s = Math.min(1280 / Math.max(img.width, img.height), 1);
    const short = Math.min(img.width, img.height) * s;
    if (short < 160) s *= Math.min(3, 180 / short);
    const W = Math.max(32, Math.round((img.width * s) / 32) * 32), H = Math.max(32, Math.round((img.height * s) / 32) * 32), n = W * H;
    const { data } = pixels(crop(img, [0, 0, img.width, img.height], W, H)), x = new Float32Array(3 * n);
    const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
    for (let i = 0; i < n; i++) {
      const grey = 0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!;
      for (let c = 0; c < 3; c++) x[c * n + i] = (grey / 255 - mean[c]!) / std[c]!;
    }
    const out = await finder.run({ [finder.inputNames[0]!]: new ort.Tensor('float32', x, [1, 3, H, W]) });
    const prob = out.prob!.data as Float32Array, sep = out.sep!.data as Float32Array;
    return boxesFrom(prob, W, H, { on: (i) => prob[i]! * (1 - 0.65 * sep[i]!) > 0.34, keep: 0.44, grow: (w, h) => [0.06 * w, 0.425 * h] }, img.width, img.height);
  }

  /** Looks again, closer, around every rough find. Neighbouring finds are searched together. */
  async function closer(img: OffscreenCanvas, rough: Box[]): Promise<Box[]> {
    const areas: Box[] = [];
    for (const [x0, y0, x1, y1] of rough) {
      const h = y1 - y0;
      let area: Box = [x0 - 3 * h, y0 - 0.7 * h, x1 + 3 * h, y1 + 0.7 * h];
      for (let i = areas.length - 1; i >= 0; i--) {
        const o = areas[i]!;
        if (Math.min(o[2], area[2]) > Math.max(o[0], area[0]) && Math.min(o[3], area[3]) > Math.max(o[1], area[1])) { area = [Math.min(o[0], area[0]), Math.min(o[1], area[1]), Math.max(o[2], area[2]), Math.max(o[3], area[3])]; areas.splice(i, 1); }
      }
      areas.push(area);
    }
    const out: Box[] = [];
    for (const area of areas) {
      for (let tries = 0; ; tries++) {
        const [ax, ay, bx, by] = [Math.max(0, area[0]), Math.max(0, area[1]), Math.min(img.width, area[2]), Math.min(img.height, area[3])];
        const near = (await find(stretch(crop(img, [ax, ay, bx, by]), 'auto'))).map(([p, q, r, t]): Box => [p + ax, q + ay, r + ax, t + ay]);
        // A line that runs into the edge probably goes on behind it.
        const cut = (side: 0 | 2) => near.some((n) => Math.abs(n[side] - (side ? bx : ax)) < 0.5 * (n[3] - n[1])) && (side ? bx < img.width : ax > 0);
        const [left, right] = [cut(0), cut(2)];
        if (tries < 2 && (left || right)) { const more = 0.5 * (bx - ax); if (left) area[0] = ax - more; if (right) area[2] = bx + more; continue; }
        out.push(...(near.length ? near : rough.filter((r) => r[0] >= ax && r[2] <= bx && r[1] >= ay && r[3] <= by)));
        break;
      }
    }
    return merge(out);
  }

  async function letters(line: OffscreenCanvas): Promise<Letter[]> {
    const w = Math.ceil(Math.max(16, Math.min(2048, Math.round((line.width * HEIGHT) / line.height))) / 4) * 4;
    const { data } = pixels(crop(line, [0, 0, line.width, line.height], w, HEIGHT)), x = new Float32Array(w * HEIGHT);
    for (let i = 0; i < x.length; i++) x[i] = (0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!) / 127.5 - 1;
    const r = (await reader.run({ image: new ort.Tensor('float32', x, [1, 1, HEIGHT, w]) })).logits!, scores = r.data as Float32Array, classes = r.dims[2]!;
    // The best class at each step, without repeats. Class 0 means "nothing here".
    const out: Letter[] = [];
    for (let t = 0, prev = 0; t < r.dims[1]!; t++) {
      let best = 0;
      for (let k = 1; k < classes; k++) if (scores[t * classes + k]! > scores[t * classes + best]!) best = k;
      if (best) {
        let z = 0;
        for (let k = 0; k < classes; k++) z += Math.exp(scores[t * classes + k]! - scores[t * classes + best]!);
        if (best === prev) { const last = out[out.length - 1]!; last.sure = Math.max(last.sure, 1 / z); } else out.push({ char: chars[best - 1] ?? '', sure: 1 / z });
      }
      prev = best;
    }
    return out;
  }

  interface Seen { box: Box; line: Letter[] }
  async function readBoxes(picture: OffscreenCanvas, boxes: Box[], progress: Progress): Promise<Seen[]> {
    const seen: Seen[] = [];
    for (const [i, box] of boxes.entries()) {
        progress((i + 1) / (boxes.length + 1));
        const [x0, y0, x1, y1] = box, pad = PAD * (y1 - y0);
        const line = crop(picture, [Math.max(0, x0 - pad), Math.max(0, y0 - pad), Math.min(picture.width, x1 + pad), Math.min(picture.height, y1 + pad)]);
        // It was made for dark text on a light page. Read both ways round and keep the more certain one.
        const a = await letters(stretch(line, false)), b = await letters(stretch(line, true));
        seen.push({ box, line: average(a) >= average(b) ? a : b });
    }
    return seen;
  }

  return {
    async read(picture, marked, progress = () => {}) {
      let seen: Seen[];
      if (marked) {
        const boxes = bands(await find(stretch(picture, 'auto')), picture.width);
        seen = await readBoxes(picture, boxes.length ? boxes : [[0, 0, picture.width, picture.height]], progress);
      } else {
        seen = await readBoxes(picture, await closer(picture, await find(picture)), (p) => progress(0.7 * p));
        const certain = seen.some((s) => average(s.line) >= CERTAIN && s.line.filter((l) => /[\u0620-\u06D3]/.test(l.char)).length >= 3);
        if (!certain && search.second) {
          // Nothing convincing. Look again for thin, light writing over a photo.
          const thin = thinLight(picture, Math.max(2, Math.round(THIN * Math.max(picture.width, picture.height))));
          const more = await readBoxes(picture, await closer(picture, await find(thin)), (p) => progress(0.7 + 0.3 * p));
          seen = [...seen.filter((s) => !more.some((m) => Math.min(m.box[3], s.box[3]) - Math.max(m.box[1], s.box[1]) > 0.3 * (s.box[3] - s.box[1]) && Math.min(m.box[2], s.box[2]) > Math.max(m.box[0], s.box[0]) && average(m.line) >= average(s.line))), ...more].sort((p, q) => p.box[1] - q.box[1]);
        }
      }
      const main = mainDirection(seen.filter((s) => average(s.line) >= pgOcr.unreadable).map((s) => s.line.map((l) => l.char).join('')));
      return seen.map(({ box, line }): Line => {
        const text = line.map((l) => l.char), arabic = /[\u0600-\u06FF]/.test(text.join(''));
        const words: Word[] = [];
        let word: Letter[] = [];
        const end = () => { if (word.length) words.push({ text: word.map((l) => l.char).join(''), sure: Math.min(...word.map((l) => l.sure)) }); word = []; };
        for (const i of readingOrder(text, main)) if (/\s/.test(text[i]!)) end(); else word.push({ char: arabic && main === 'rtl' ? mirrored(text[i]!) : text[i]!, sure: line[i]!.sure });
        end();
        return { words, box };
      }).filter((l) => l.words.length);
    },
  };
}

// Limits chosen on the tuning images: there they flag 37 of 44 misread words and 25 of 499 correct ones.
export const pgOcr: ReaderKind = { load, unsure: 0.85, unsureUnknown: 0.99, unreadable: 0.7 };
