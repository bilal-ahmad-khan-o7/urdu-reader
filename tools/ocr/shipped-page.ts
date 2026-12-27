// Runs the reader exactly as the extension ships it.
import { canvas } from '../../src/ocr/canvas.ts';
import { search } from '../../src/ocr/pg.ts';
import { reader } from '../../src/ocr/reader.ts';
import type { Box } from '../../src/ocr/types.ts';
import { setupRuntime } from '../../src/translate/runtime.ts';

setupRuntime(`${location.origin}/`);
const loaded = reader.load(async (f) => new Uint8Array(await (await fetch(`/ocrfiles/${f}`)).arrayBuffer()));
Object.assign(globalThis, {
  search,
  async read(items: { url: string; box?: Box }[], second: boolean) {
    search.second = second;
    const r = await loaded, out = [];
    for (const { url, box } of items) {
      const bmp = await createImageBitmap(await (await fetch(url)).blob()), [x0, y0, x1, y1] = box ?? [0, 0, bmp.width, bmp.height], { c, g } = canvas(x1 - x0, y1 - y0);
      g.drawImage(bmp, -x0, -y0);
      const t = performance.now(), lines = await r.read(c, !!box);
      out.push({ lines, ms: Math.round(performance.now() - t), size: [c.width, c.height] });
    }
    return out;
  },
});
