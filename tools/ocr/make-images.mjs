// Draws Urdu sentences in five free fonts, on plain backgrounds and on photos, so that the correct text is known exactly.
// Sentences: Tatoeba (CC BY). Tuning and scoring images share no sentence and no photo.
// node tools/ocr/make-images.mjs [mixed|captions]   "captions": small light text over the three tuning photos, for tuning only.
// "mixed": English sentences with Urdu words in them, from tests/fixtures/mixed-*.tsv
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const kind = process.argv[2] ?? 'generated', MIXED = kind === 'mixed', CAPTIONS = kind === 'captions', OUT = `.cache/ocr/${kind}/`;
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
let seed = CAPTIONS ? 20261228 : 20261227;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648), pick = (a) => a[Math.floor(rand() * a.length)], between = (a, b) => a + rand() * (b - a);
const all = execFileSync('bzip2', ['-dc'], { input: readFileSync('.cache/data/tatoeba.urd.tsv.bz2'), encoding: 'utf8' }).split('\n').map((l) => (l.split('\t')[2] ?? '').trim())
  .filter((s) => /^[\u0600-\u06FF\s،۔؟!]+$/.test(s) && s.split(/\s+/).length >= 3 && s.split(/\s+/).length <= 9);
let sentences = [...new Set(all)].sort(() => rand() - 0.5);
if (CAPTIONS) { const used = readFileSync('.cache/ocr/generated/labels.tsv', 'utf8'); sentences = sentences.filter((s) => !used.includes(s)); }
const FONTS = [['NotoNastaliqUrdu', 'nastaliq'], ['Gulzar', 'nastaliq'], ['NotoNaskhArabic', 'naskh'], ['Amiri', 'naskh'], ['ScheherazadeNew', 'naskh']];
const mixed = (f) => readFileSync(`tests/fixtures/mixed-${f}.tsv`, 'utf8').split(/\r?\n/).filter((l) => l && l[0] !== '#').map((l) => l.split('\t')[0]);
const plan = [];
if (MIXED) for (const [split, list, photos] of [['tune', mixed('tuning'), [0, 1, 2]], ['score', mixed('scoring'), [3, 4, 5, 6, 7, 8, 9]]]) for (const [i, text] of list.entries()) { const [font, style] = FONTS[i % 5]; plan.push({ split, font, style, text, photo: i % 2 ? pick(photos) : null }); }
else if (CAPTIONS) for (let i = 0; i < 40; i++) plan.push({ split: 'tune', font: FONTS[i % 5][0], style: FONTS[i % 5][1], photo: i % 3, zoom: between(100, 280), at: [between(0, 100), between(0, 100)] });
else for (const [split, plain, photo, photos] of [['tune', 2, 3, [0, 1, 2]], ['score', 8, 8, [3, 4, 5, 6, 7, 8, 9]]])
  for (const [font, style] of FONTS) for (let i = 0; i < plain + photo; i++) plan.push({ split, font, style, photo: i < plain ? null : pick(photos) });

const css = FONTS.map(([f]) => `@font-face{font-family:${f};src:url(data:font/ttf;base64,${readFileSync(`.cache/ocr/fonts/${f}.ttf`).toString('base64')})}`).join('');
const photos = Object.fromEntries([...Array(10).keys()].map((i) => [i, `data:image/jpeg;base64,${readFileSync(`.cache/ocr/photos/${String(i).padStart(2, '0')}.jpg`).toString('base64')}`]));
const browser = await chromium.launch({ channel: 'chromium' });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.setContent(`<style>${css}body{margin:0;background:#888}#bg{position:absolute;inset:0;background-size:cover;background-position:center}#t{position:absolute;direction:rtl;white-space:nowrap;padding:4px 10px}</style><div id="bg"></div><div id="t"></div>`);
await page.evaluate((fs) => Promise.all(fs.map((f) => document.fonts.load(`40px ${f}`, 'اردو'))), FONTS.map(([f]) => f));
const rows = [];
for (const [i, p] of plan.entries()) {
  const text = p.text ?? sentences[i], size = Math.round(CAPTIONS ? between(17, 36) : between(24, 50)), latin = pick(['Arial', 'Georgia', 'Verdana', 'Segoe UI']);
  const [bg, ink] = p.photo === null ? pick([['#ffffff', '#111111'], ['#f3e6cf', '#2b1a0e'], ['#16181d', '#f2f2f2'], ['#fdeadd', '#000000']]) : ['', pick(['#ffffff', '#ffffff', '#ffe11a', '#fffbe8'])];
  const box = await page.evaluate(([text, font, size, bg, ink, url, dim, sx, sy, latin, mixed, zoom, at]) => {
    const b = document.getElementById('bg'), t = document.getElementById('t');
    b.style.backgroundColor = bg; b.style.backgroundImage = url ? `url(${url})` : ''; if (zoom) { b.style.backgroundSize = `${zoom}%`; b.style.backgroundPosition = `${at[0]}% ${at[1]}%`; }
    b.style.filter = url ? `brightness(${dim})` : '';
    t.textContent = text; t.style.cssText = `font:${size}px ${mixed ? `'${latin}',` : ''}${font};color:${ink};line-height:${/Nastaliq|Gulzar/.test(font) ? 2.2 : 1.6};left:0;top:0${mixed ? ';direction:ltr' : ''}`;
    while (t.offsetWidth > 900) t.style.fontSize = `${(size -= 2)}px`;
    t.style.left = `${Math.round((960 - t.offsetWidth) * sx)}px`; t.style.top = `${Math.round((540 - t.offsetHeight) * sy)}px`;
    const r = t.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round);
  }, [text, p.font, size, bg, ink, p.photo === null ? '' : photos[p.photo], between(0.45, 0.85), rand(), rand(), latin, MIXED, p.zoom, p.at]);
  const file = `${p.split}-${p.photo === null ? 'plain' : 'photo'}-${p.font}-${String(i).padStart(3, '0')}.png`;
  await page.screenshot({ path: path.join(OUT, file) });
  rows.push([file, p.split, p.photo === null ? 'plain' : 'photo', p.style, box.join(','), text].join('\t'));
}
await browser.close();
writeFileSync(`${OUT}labels.tsv`, `# file\tsplit\tbackground\tstyle\tbox\ttext\n${rows.join('\n')}\n`);
console.log(`${rows.length} images from ${sentences.length} sentences`);
