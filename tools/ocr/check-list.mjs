// Writes private/image-text-to-check.md from the labels, one row per different caption.
import { readFileSync, writeFileSync } from 'node:fs';
const rows = readFileSync('private/ocr-labels.tsv', 'utf8').split(/\r?\n/).filter((l) => l && l[0] !== '#').map((l) => l.split('\t'));
const short = (f) => f.replace(/^Screenshot 2026-12-27 |\.png$/g, ''), groups = Map.groupBy(rows, (r) => r[2] + r[5]);
const used = { tune: 'tuning', score: 'scoring', unsure: 'left out' };
writeFileSync('private/image-text-to-check.md', `# Text of the test images, to check

Claude (an AI) read these from the images. Every score in the Stage 3a report depends on them, so please correct any mistake. Spelling is copied as it appears in the image, even where it is unusual (for example مینے, سکھا, سدأ).

Numbers are the time in the screenshot's file name. \`|\` separates lines. "Tuning" images were used to choose settings; "scoring" images were only used for the final scores.

**Please help with ${short(rows.find((r) => r[1] === 'unsure')[0])}:** what is the second line of the calligraphy? It is left out of the scores until then.

| Image | Used for | Text |
|---|---|---|
${[...groups.values()].map((g) => `| ${g.map((r) => short(r[0])).join(', ')} | ${used[g[0][1]]} | ${g[0][5].replaceAll('|', ' \\| ')} |`).join('\n')}
`);
console.log(`${rows.length} images, ${groups.size} different captions`);
