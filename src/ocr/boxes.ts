// Turns a map of "how likely is text here" into boxes around lines. Not tied to one model.
import type { Box } from './types.ts';

export interface BlobRules { /** Is this pixel text? */ on(i: number): boolean; /** Least average likelihood of a blob. */ keep: number; /** The map draws text smaller than it is; how far to grow the box back. */ grow(w: number, h: number): [number, number] }

export function boxesFrom(prob: Float32Array, W: number, H: number, { on, keep, grow }: BlobRules, width: number, height: number): Box[] {
  const seen = new Uint8Array(W * H), boxes: Box[] = [];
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
    const [gx, gy] = grow(x1 - x0, y1 - y0);
    boxes.push([(x0 - gx) * width / W, (y0 - gy) * height / H, (x1 + gx) * width / W, (y1 + gy) * height / H]);
  }
  return joinRows(boxes).map(([a, b, c, d]) => [Math.max(0, a), Math.max(0, b), Math.min(width, c), Math.min(height, d)]);
}

const union = (a: Box, b: Box) => { a[0] = Math.min(a[0], b[0]); a[1] = Math.min(a[1], b[1]); a[2] = Math.max(a[2], b[2]); a[3] = Math.max(a[3], b[3]); };
const down = (p: Box, q: Box) => p[1] + p[3] - q[1] - q[3];

/** Boxes side by side at the same height belong to one line of text. */
function joinRows(boxes: Box[]): Box[] {
  const lines: Box[] = [];
  for (const b of boxes.sort((p, q) => p[1] - q[1])) {
    const h = b[3] - b[1], l = lines.find((o) => Math.min(o[3], b[3]) - Math.max(o[1], b[1]) > 0.6 * Math.min(h, o[3] - o[1]) && Math.max(o[0], b[0]) - Math.min(o[2], b[2]) < 1.2 * Math.max(h, o[3] - o[1]) && Math.max(h, o[3] - o[1]) < 2 * Math.min(h, o[3] - o[1]));
    if (l) union(l, b); else lines.push([...b]);
  }
  return lines.sort(down);
}
/** Full-width strips for the found lines. Small leftovers beside a line belong to it. */
export function bands(boxes: Box[], width: number): Box[] {
  const out: Box[] = [];
  for (const [, y0, , y1] of [...boxes].sort((a, b) => (b[3] - b[1]) - (a[3] - a[1]))) {
    const near = out.find((o) => Math.min(o[3], y1) - Math.max(o[1], y0) > 0.4 * (y1 - y0));
    if (near) { near[1] = Math.min(near[1], y0); near[3] = Math.max(near[3], y1); } else out.push([0, y0, width, y1]);
  }
  return out.sort(down);
}
/** Joins boxes of the same line that were found more than once. */
export function merge(boxes: Box[]): Box[] {
  const out: Box[] = [];
  for (const n of boxes) {
    const o = out.find((b) => Math.min(b[3], n[3]) - Math.max(b[1], n[1]) > 0.5 * Math.min(n[3] - n[1], b[3] - b[1]) && Math.min(b[2], n[2]) - Math.max(b[0], n[0]) > 0);
    if (o) union(o, n); else out.push([...n]);
  }
  return out.sort(down);
}
