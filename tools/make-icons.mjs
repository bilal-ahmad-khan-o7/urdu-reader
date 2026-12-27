// Draws the icons in src/icons/. Only needed when the design changes; the PNG files are kept in git.
// Needs the test browser and the font from tools/ocr (Noto Nastaliq Urdu, OFL 1.1; the font itself is not shipped).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const LETTER = process.env.LETTER ?? 'ٹ', OUT = process.env.OUT ?? 'src/icons';
const font = readFileSync('.cache/ocr/fonts/NotoNastaliqUrdu.ttf').toString('base64');
/** Store rule for 128: a 96-pixel square with 16 empty pixels on every side. Small sizes use the space and drop the detail. */
const design = { 128: { pad: 16, corners: 7, letter: 0.52, bold: 1 }, 48: { pad: 8, corners: 8, letter: 0.54, bold: 2 }, 32: { pad: 4, corners: 9, letter: 0.56, bold: 3 }, 16: { pad: 0, corners: 0, letter: 0.8, bold: 5 } };

const browser = await chromium.launch({ channel: 'chromium' });
const page = await browser.newPage();
await page.setContent(`<style>@font-face{font-family:N;src:url(data:font/ttf;base64,${font})}</style><p style="font-family:N">${LETTER}</p>`);
await page.evaluate(() => document.fonts.ready);
mkdirSync(OUT, { recursive: true });
for (const [size, d] of Object.entries(design)) {
  const png = await page.evaluate(([size, d, letter]) => {
    // Everything is drawn on a 128 grid, four times too large, and then scaled down for smooth edges.
    const big = new OffscreenCanvas(size * 4, size * 4), c = big.getContext('2d'), side = 128 - 2 * d.pad;
    c.scale(size / 32, size / 32);
    c.fillStyle = '#0b6b57';
    c.beginPath(); c.roundRect(d.pad, d.pad, side, side, side * 0.22); c.fill();
    if (d.corners) {
      const a = d.pad + side * 0.15, b = 128 - a, r = side * 0.07, l = side * 0.18;
      c.strokeStyle = '#ffd27a'; c.lineWidth = d.corners; c.lineCap = 'round';
      for (const [x, y, sx, sy] of [[a, a, 1, 1], [b, a, -1, 1], [b, b, -1, -1], [a, b, 1, -1]]) {
        c.beginPath(); c.moveTo(x, y + sy * l); c.lineTo(x, y + sy * r); c.quadraticCurveTo(x, y, x + sx * r, y); c.lineTo(x + sx * l, y); c.stroke();
      }
    }
    // The letter is placed by its real outline, not by the font's line height.
    c.font = '100px N'; c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = 'round';
    const m = c.measureText(letter), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = (side * d.letter) / Math.max(w, h);
    c.translate(64, 64); c.scale(k, k); c.translate(-(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    c.fillText(letter, 0, 0);
    if (d.bold) { c.lineWidth = d.bold / k; c.strokeText(letter, 0, 0); }
    const out = document.createElement('canvas'), o = out.getContext('2d');
    out.width = out.height = size; o.imageSmoothingQuality = 'high'; o.drawImage(big, 0, 0, size, size);
    return out.toDataURL('image/png').split(',')[1];
  }, [Number(size), d, LETTER]);
  writeFileSync(`${OUT}/${size}.png`, Buffer.from(png, 'base64'));
}
await browser.close();
console.log(`Icons written to ${OUT}`);
