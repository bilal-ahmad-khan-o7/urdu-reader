// Uses the text of the personal test images. It stays in private/, outside git; without that folder these tests are skipped.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { processText } from '../../src/core/process.ts';

const here = existsSync('private/examples.json') && existsSync('private/ocr-labels.tsv');
const note = here ? '' : 'SKIPPED, private/ is missing: ';
const skeleton = (s: string) => s.toLowerCase().replace(/v/g, 'w').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([a-z])\1+/g, '$1');

test.skipIf(!here)(`${note}the four sentences of the brief`, () => {
  for (const { urdu, roman } of JSON.parse(readFileSync('private/examples.json', 'utf8')) as { urdu: string; roman: string }[]) {
    const view = processText(urdu);
    if (view.kind !== 'result') throw new Error(view.message);
    expect(skeleton(view.roman)).toBe(skeleton(roman));
  }
});

test.skipIf(!here)(`${note}no committed file holds text from the images`, () => {
  const plain = (s: string) => ` ${s.normalize('NFC').replace(/[\u064B-\u065F\u0670\u0654\u0655]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
  const parts = new Set<string>();
  for (const l of readFileSync('private/ocr-labels.tsv', 'utf8').split(/\r?\n/)) {
    if (!l || l[0] === '#') continue;
    const w = plain(l.split('\t')[5]!.replaceAll('|', ' ')).trim().split(' ');
    for (let i = 0; i + 3 <= w.length; i++) parts.add(` ${w.slice(i, i + 3).join(' ')} `);
  }
  // Microsoft's unmodified licence text shares three everyday English words with one of the images.
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).trim().split('\n').filter((f) => existsSync(f) && !/package-lock|data\/(words|names)\.json|\.png$|^licences\/onnxruntime-ThirdPartyNotices\.txt$/.test(f));
  const found = files.flatMap((f) => { const t = plain(readFileSync(f, 'utf8')); return [...parts].filter((p) => t.includes(p)).map(() => f); });
  expect([...new Set(found)]).toEqual([]);
});
