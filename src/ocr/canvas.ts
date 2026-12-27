import type { Box } from './types.ts';

export function canvas(w: number, h: number) {
  const c = new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  return { c, g };
}
export function crop(src: CanvasImageSource, [x0, y0, x1, y1]: Box, w = x1 - x0, h = y1 - y0): OffscreenCanvas {
  const { c, g } = canvas(w, h);
  g.drawImage(src, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
  return c;
}
export const pixels = (c: OffscreenCanvas) => c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);

function greyOf(d: Uint8ClampedArray): Float32Array {
  const grey = new Float32Array(d.length / 4);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.299 * d[i * 4]! + 0.587 * d[i * 4 + 1]! + 0.114 * d[i * 4 + 2]!;
  return grey;
}
function draw(grey: Float32Array, w: number, h: number): OffscreenCanvas {
  const { c, g } = canvas(w, h), im = g.createImageData(w, h);
  for (let i = 0; i < grey.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = grey[i]!; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  return c;
}

/** Grey with full contrast. `flip`: light and dark swapped; 'auto' swaps when the text seems to be the light part. */
export function stretch(src: OffscreenCanvas, flip: boolean | 'auto'): OffscreenCanvas {
  const grey = greyOf(pixels(src).data), n = grey.length, sorted = Float32Array.from(grey).sort(), at = (q: number) => sorted[Math.min(n - 1, Math.floor(q * n))]!;
  // In a whole picture a caption can be less than 1% of the area.
  const share = n > 200_000 ? 0.002 : 0.01, lo = at(share), hi = at(1 - share), mid = at(0.5);
  // Text covers less area than its background, so the middle value is background. Light text lies far above it.
  const swap = flip === 'auto' ? hi - mid > mid - lo : flip;
  for (let i = 0; i < n; i++) { const v = Math.max(0, Math.min(255, ((grey[i]! - lo) / Math.max(1, hi - lo)) * 255)); grey[i] = swap ? 255 - v : v; }
  return draw(grey, src.width, src.height);
}

/** Smallest (or largest) value within `r` pixels, along rows and then columns. */
function spread(src: Float32Array, w: number, h: number, r: number, pick: (a: number, b: number) => number): Float32Array {
  let from = src;
  for (const [count, length, step, next] of [[h, w, 1, w], [w, h, w, 1]] as const) {
    const to = new Float32Array(src.length), line = new Float32Array(length + 2 * r), k = 2 * r + 1, left = new Float32Array(line.length), right = new Float32Array(line.length);
    for (let l = 0; l < count; l++) {
      for (let i = 0; i < line.length; i++) line[i] = from[l * next + Math.max(0, Math.min(length - 1, i - r)) * step]!;
      // Van Herk's method: the same few steps for any radius.
      for (let i = 0; i < line.length; i++) left[i] = i % k ? pick(left[i - 1]!, line[i]!) : line[i]!;
      for (let i = line.length - 1; i >= 0; i--) right[i] = (i + 1) % k && i + 1 < line.length ? pick(right[i + 1]!, line[i]!) : line[i]!;
      for (let i = 0; i < length; i++) to[l * next + i * step] = pick(right[i]!, left[i + 2 * r]!);
    }
    from = to;
  }
  return from;
}
/**
 * Keeps only light details thinner than about `2 * r` pixels, such as white or yellow writing on a photo, and draws them dark on white.
 * Of those, only the brightest stay: captions are nearly always brighter than the texture behind them.
 */
export function thinLight(src: OffscreenCanvas, r: number): OffscreenCanvas {
  const { data } = pixels(src), w = src.width, h = src.height, top = new Float32Array(w * h);
  for (let i = 0; i < top.length; i++) top[i] = Math.min(data[i * 4]!, data[i * 4 + 1]!); // yellow is as light as white here
  const opened = spread(spread(top, w, h, r, Math.min), w, h, r, Math.max);
  const thin = top.map((v, i) => v - opened[i]!), bright = top.filter((_, i) => thin[i]! > 30).sort(), peak = bright[Math.floor(bright.length * 0.95)] ?? 255;
  return draw(thin.map((v, i) => 255 * (1 - Math.min(1, v / 60) * Math.max(0, Math.min(1, (top[i]! - 0.6 * peak) / (0.3 * peak))))), w, h);
}
