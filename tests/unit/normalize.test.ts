import { expect, test } from 'vitest';
import { hasUrdu, normalize } from '../../src/languages/ur/normalize.ts';

test.each([
  ['Arabic yeh, kaf and heh', '\u0643\u064A\u0647', '\u06A9\u06CC\u06C1'],
  ['alef maksura', '\u0639\u0644\u0649', '\u0639\u0644\u06CC'],
  ['short-vowel marks', '\u0627\u064F\u0633', '\u0627\u0633'],
  ['stretch character', '\u0645\u0640\u0640\u062D\u0628\u062A', '\u0645\u062D\u0628\u062A'],
  ['invisible characters', '\u200F\u0645\u062D\u200C\u0628\u062A\u200B\uFEFF', '\u0645\u062D\u0628\u062A'],
  ['ready-joined shapes', '\uFEE3\uFEA4\uFE92\uFE96', '\u0645\u062D\u0628\u062A'],
  ['split alef madda', '\u0627\u0653\u067E', '\u0622\u067E'],
  ['one-character ye with hamza', '\u06C1\u0648\u06D3', '\u06C1\u0648\u0626\u06D2'],
])('%s', (_name, input, expected) => expect(normalize(input)).toBe(expected));

test('does-aspirated he (ھ) stays different from ہ', () => expect(normalize('بھی')).not.toBe(normalize('بہی')));

test('detects Urdu', () => {
  expect(hasUrdu('hello')).toBe(false);
  expect(hasUrdu('۔۔۔ ۱۲۳')).toBe(false);
  expect(hasUrdu('about my زوال')).toBe(true);
});
