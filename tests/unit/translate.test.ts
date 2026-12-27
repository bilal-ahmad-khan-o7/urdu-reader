// The logic around the model, with a stand-in for the model itself.
import { expect, test } from 'vitest';
import { sentences, translateText } from '../../src/core/translate.ts';
import { urdu } from '../../src/languages/ur/index.ts';
import { prepareForTranslation } from '../../src/languages/ur/prepare.ts';
import { tidyEnglish } from '../../src/translate/tidy.ts';

const run = async (text: string, answers: Record<string, string> = {}) => {
  const asked: string[] = [];
  const english = await translateText(text, urdu, async (s) => { asked.push(s); return answers[s] ?? `<${s}>`; });
  return { english, asked };
};

test('the model is given the original Urdu, never the Roman spelling', async () => {
  const { asked } = await run('محبت پانی ہے۔');
  expect(asked).toEqual(['محبت پانی ہے ۔']);
  expect(asked.join('')).not.toMatch(/[a-z]/i);
});
test('one sentence at a time, keeping lines', async () => {
  const { english, asked } = await run('ایک کتاب۔ دو کتاب؟\n\nتین', { 'ایک کتاب ۔': 'One .', 'دو کتاب ؟': 'Two ?', 'تین': 'Three .' });
  expect(asked).toHaveLength(3);
  expect(english).toBe('One. Two?\n\nThree');
});
test('English words around single Urdu words stay exactly as they are', async () => {
  const { english } = await run("My favourite کتاب about OLD شہری زندگی is a story", { 'کتاب': 'Book', 'شہری زندگی': 'The city life .' });
  expect(english).toBe("My favourite book about OLD city life is a story");
});
test('no extra article or exclamation mark is added inside English text', async () => {
  expect((await run('She has a strong یقین in him', { 'یقین': 'The belief .' })).english).toBe('She has a strong belief in him');
  expect((await run('Some سکون please', { 'سکون': 'Peace !' })).english).toBe('Some peace please');
});
test('mostly Urdu text is translated whole when its English words survive', async () => {
  const text = 'میں نے Facebook پر تصویر دیکھی';
  expect((await run(text, { [text]: 'I saw a picture on Facebook .' })).english).toBe('I saw a picture on Facebook');
  expect((await run(text, { [text]: 'I saw a picture' })).english).toContain('Facebook');
});
test('addresses, tags and emoji never reach the model', async () => {
  const { english, asked } = await run('یہ دیکھو https://a.pk/x?b=1 @ali_99 ❤️');
  expect(asked).toEqual(['یہ دیکھو']);
  expect(english).toContain('https://a.pk/x?b=1 @ali_99 ❤️');
});
test('very long sentences are cut, and nothing is lost', () => {
  const long = Array.from({ length: 200 }, (_, i) => `لفظ${i % 25 === 24 ? '،' : ''}`).join(' ');
  const parts = sentences(long, urdu.translation.sentenceEnd);
  expect(parts.join('')).toBe(long);
  expect(Math.max(...parts.map((p) => p.trim().split(/\s+/).length))).toBeLessThanOrEqual(60);
});
test('work stops when nobody is waiting for it', async () => {
  let calls = 0;
  await translateText('ایک۔ دو۔ تین۔', urdu, async () => { calls++; return 'x'; }, async () => false);
  expect(calls).toBe(1);
});
test('text is put in the form the model expects', () => {
  expect(prepareForTranslation('قیمت ۱۰،۵۰۰ ہے۔')).toBe('قیمت 10 ، 500 ہے ۔');
  expect(prepareForTranslation('عمر ۳.۵')).toBe('عمر 3.5');
});
test.each([
  ['Teacher : " If love is true , the water . "', 'Teacher: "If love is true, the water."'],
  ['It costs 10 , 000 ( about ) 5 % .', 'It costs 10,000 (about) 5%.'],
  ["I don ' t know Ali 's friend", "I don't know Ali's friend"],
])('tidies %s', (raw, want) => expect(tidyEnglish(raw)).toBe(want));
