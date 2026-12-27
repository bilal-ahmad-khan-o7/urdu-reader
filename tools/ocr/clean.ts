// Cleanup tried before reading. Every step works on any image; nothing here knows the test images.
export interface Clean {
  /** Smallest line height in pixels; smaller images are enlarged. */ minHeight?: number;
  /** stretch: more contrast. flip: the same, light and dark swapped. dark: swap only if the text seems light. ink: keep only what has the colour of the text. */
  mode?: 'none' | 'stretch' | 'flip' | 'dark' | 'ink';
}
export function cleanLine(src: OffscreenCanvas, { mode = 'none', minHeight = 0 }: Clean): OffscreenCanvas {
  if (mode === 'none' && src.height >= minHeight) return src;
  const z = Math.max(1, minHeight / src.height), c = new OffscreenCanvas(Math.round(src.width * z), Math.round(src.height * z)), g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
  if (mode === 'none') return c;
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, n = d.length / 4, grey = new Float32Array(n);
  for (let i = 0; i < n; i++) grey[i] = 0.299 * d[i * 4]! + 0.587 * d[i * 4 + 1]! + 0.114 * d[i * 4 + 2]!;
  const sorted = Float32Array.from(grey).sort(), at = (q: number) => sorted[Math.min(n - 1, Math.floor(q * n))]!;
  // In a whole picture a caption can be less than 1% of the area.
  const share = n > 200_000 ? 0.002 : 0.01, lo = at(share), hi = at(1 - share), mid = at(0.5);
  // Text covers less area than its background, so the middle value is background. Light text lies far above it.
  const light = hi - mid > mid - lo;
  if (mode === 'ink') {
    // The text's colour: average of the most extreme pixels on the text's side. Then: how close is each pixel to it?
    const cut = light ? at(0.96) : at(0.04), ink = [0, 0, 0], bg = [0, 0, 0]; let m = 0;
    for (let i = 0; i < n; i++) { if (light ? grey[i]! >= cut : grey[i]! <= cut) { m++; for (let k = 0; k < 3; k++) ink[k]! += d[i * 4 + k]!; } for (let k = 0; k < 3; k++) bg[k]! += d[i * 4 + k]! / n; }
    for (let k = 0; k < 3; k++) ink[k]! /= m;
    const reach = Math.max(40, 0.75 * Math.hypot(ink[0]! - bg[0]!, ink[1]! - bg[1]!, ink[2]! - bg[2]!));
    for (let i = 0; i < n; i++) grey[i] = 255 * Math.min(1, Math.hypot(d[i * 4]! - ink[0]!, d[i * 4 + 1]! - ink[1]!, d[i * 4 + 2]! - ink[2]!) / reach);
  } else for (let i = 0; i < n; i++) { const v = Math.max(0, Math.min(255, ((grey[i]! - lo) / Math.max(1, hi - lo)) * 255)); grey[i] = (mode === 'dark' && light) || mode === 'flip' ? 255 - v : v; }
  for (let i = 0; i < n; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = grey[i]!;
  g.putImageData(im, 0, 0);
  return c;
}
