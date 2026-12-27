// Four example sentences. Small spelling differences are allowed, so each
// word may differ slightly, but the number of words and the punctuation must match.
import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { processText } from '../../src/core/process.ts';

const skeleton = (s: string) => s.toLowerCase().replace(/v/g, 'w').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([a-z])\1+/g, '$1');

test.each([
  ['mountain', 'ہر کہانی کا انجام اچھا نہیں ہوتا؛ بعض کہانیاں صرف سننے والوں کو ایک پرانا سبق یاد دلا دیتی ہیں۔',
    'Har kahani ka anjaam achcha nahin hota; baaz kahaniyan sirf sunne walon ko ek purana sabaq yaad dila deti hain.'],
  ['name', 'عائشہ خان', 'Ayesha Khan'],
  ['ustaad', 'دادی: "چائے اگر گرم ہو تو سردی کا موسم برا نہیں لگتا"', 'Daadi: "Chai agar garam ho to sardi ka mausam bura nahin lagta"'],
  ['van', "My favourite کتاب about old شہری زندگی is a story that needs no تعارف",
    "My favourite kitaab about old shehri zindagi is a story that needs no taaruf"],
])('%s', (_name, urdu, want) => {
  const view = processText(urdu);
  if (view.kind !== 'result') throw new Error(view.message);
  expect(skeleton(view.roman)).toBe(skeleton(want));
});

test('a full name repeats its spelling as English', () => expect(processText('عائشہ خان')).toMatchObject({ english: 'Ayesha Khan' }));
test('mostly English text is laid out left to right, Urdu text right to left', () => {
  expect(processText('I miss the بارش in my city')).toMatchObject({ dir: 'ltr' });
  expect(processText('میں نے Facebook پر تصویر دیکھی')).toMatchObject({ dir: 'rtl' });
});
test('errors are plain messages', () => {
  expect(processText('  ')).toMatchObject({ kind: 'error' });
  expect(processText('hello')).toMatchObject({ kind: 'error', message: expect.stringContaining('No Urdu') });
  expect(processText('پ'.repeat(20_001))).toMatchObject({ kind: 'error', message: expect.stringContaining('too long') });
});

const images = existsSync('test-images');
test.skipIf(!images)(images ? 'test images are present' : 'SKIPPED: test-images/ is missing, so image tests cannot run', () => {
  for (const f of ['mountain', 'name', 'ustaad', 'van']) expect(existsSync(`test-images/${f}.png`)).toBe(true);
});
