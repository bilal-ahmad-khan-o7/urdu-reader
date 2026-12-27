// Draws Urdu sentences in five free fonts, on plain backgrounds and on photos, so that the correct text is known exactly.
// Sentences: Tatoeba (CC BY). Tuning and scoring images share no sentence and no photo.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const OUT = '.cache/ocr/generated/';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
let seed = 20261227;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648), pick = (a) => a[Math.floor(rand() * a.length)], between = (a, b) => a + rand() * (b - a);
const all = execFileSync('bzip2', ['-dc'], { input: readFileSync('.cache/data/tatoeba.urd.tsv.bz2'), encoding: 'utf8' }).split('\n').map((l) => (l.split('\t')[2] ?? '').trim())
  .filter((s) => /^[\u0600-\u06FF\s،۔؟!]+$/.test(s) && s.split(/\s+/).length >= 3 && s.split(/\s+/).length <= 9);
const sentences = [...new Set(all)].sort(() => rand() - 0.5);
const FONTS = [['NotoNastaliqUrdu', 'nastaliq'], ['Gulzar', 'nastaliq'], ['NotoNaskhArabic', 'naskh'], ['Amiri', 'naskh'], ['ScheherazadeNew', 'naskh']];
const plan = [];
for (const [split, plain, photo, photos] of [['tune', 2, 3, [0, 1, 2]], ['score', 8, 8, [3, 4, 5, 6, 7, 8, 9]]])
  for (const [font, style] of FONTS) for (let i = 0; i < plain + photo; i++) plan.push({ split, font, style, photo: i < plain ? null : pick(photos) });

const css = FONTS.map(([f]) => `@font-face{font-family:${f};src:url(data:font/ttf;base64,${readFileSync(`.cache/ocr/fonts/${f}.ttf`).toString('base64')})}`).join('');
const photos = Object.fromEntries([...Array(10).keys()].map((i) => [i, `data:image/jpeg;base64,${readFileSync(`.cache/ocr/photos/${String(i).padStart(2, '0')}.jpg`).toString('base64')}`]));
const browser = await chromium.launch({ channel: 'chromium' });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.setContent(`<style>${css}body{margin:0;background:#888}#bg{position:absolute;inset:0;background-size:cover;background-position:center}#t{position:absolute;direction:rtl;white-space:nowrap;padding:4px 10px}</style><div id="bg"></div><div id="t"></div>`);
await page.evaluate((fs) => Promise.all(fs.map((f) => document.fonts.load(`40px ${f}`, 'اردو'))), FONTS.map(([f]) => f));
const rows = [];
for (const [i, p] of plan.entries()) {
  const text = sentences[i], size = Math.round(between(24, 50));
  const [bg, ink] = p.photo === null ? pick([['#ffffff', '#111111'], ['#f3e6cf', '#2b1a0e'], ['#16181d', '#f2f2f2'], ['#fdeadd', '#000000']]) : ['', pick(['#ffffff', '#ffffff', '#ffe11a', '#fffbe8'])];
  const box = await page.evaluate(([text, font, size, bg, ink, url, dim, sx, sy]) => {
    const b = document.getElementById('bg'), t = document.getElementById('t');
    b.style.backgroundColor = bg; b.style.backgroundImage = url ? `url(${url})` : ''; b.style.filter = url ? `brightness(${dim})` : '';
    t.textContent = text; t.style.cssText = `font:${size}px ${font};color:${ink};line-height:${/Nastaliq|Gulzar/.test(font) ? 2.2 : 1.6};left:0;top:0`;
    while (t.offsetWidth > 900) t.style.fontSize = `${(size -= 2)}px`;
    t.style.left = `${Math.round((960 - t.offsetWidth) * sx)}px`; t.style.top = `${Math.round((540 - t.offsetHeight) * sy)}px`;
    const r = t.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round);
  }, [text, p.font, size, bg, ink, p.photo === null ? '' : photos[p.photo], between(0.45, 0.85), rand(), rand()]);
  const file = `${p.split}-${p.photo === null ? 'plain' : 'photo'}-${p.font}-${String(i).padStart(3, '0')}.png`;
  await page.screenshot({ path: path.join(OUT, file) });
  rows.push([file, p.split, p.photo === null ? 'plain' : 'photo', p.style, box.join(','), text].join('\t'));
}
await browser.close();
writeFileSync(`${OUT}labels.tsv`, `# file\tsplit\tbackground\tstyle\tbox\ttext\n${rows.join('\n')}\n`);
console.log(`${rows.length} images from ${sentences.length} sentences`);
