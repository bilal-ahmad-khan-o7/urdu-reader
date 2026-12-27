import { describe, expect, test } from 'vitest';
import { urdu } from '../../src/languages/ur/index.ts';
import { READINGS } from '../../src/languages/ur/readings.ts';

const roman = (t: string) => urdu.romanize(t).roman;

describe('context words', () => {
  test.each([
    ['کیا آپ ٹھیک ہیں؟', 'Kya aap theek hain?'],
    ['آپ کا نام کیا ہے؟', 'Aap ka naam kya hai?'],
    ['اس نے کام کیا۔', 'Us ne kaam kiya.'],
    ['یہ کام کل کیا گیا', 'Ye kaam kal kiya gaya'],
    ['اس شہر میں', 'Is shahar mein'],
    ['اس کی ماں', 'Us ki maan'],
    ['اس کے بعد', 'Is ke baad'],
    ['اِس نے', 'Is ne'],
    ['اُس شہر', 'Us shahar'],
    ['میں گھر میں ہوں', 'Main ghar mein hoon'],
    ['میں نے کہا', 'Main ne kaha'],
  ])('%s', (ur, want) => expect(roman(ur)).toBe(want));
});

describe('switchable readings', () => {
  const readings = (t: string) => urdu.romanize(t).parts.filter((p) => typeof p !== 'string');
  test('ambiguous words offer their other reading, the likely one first', () => {
    expect(readings('اس نے کام کیا۔')).toEqual([['Us', 'Is'], ['kiya', 'kya']]);
    expect(readings('میں گھر میں ہوں')).toEqual([['Main', 'Mein'], ['mein', 'main']]);
    expect(readings('اسے')).toEqual([['Usay', 'Ise']]);
  });
  test('the parts always add up to the Roman text', () => {
    const r = urdu.romanize('کیا اس نے "کل" کہا؟ Yes، اسی نے۔\nمیں!');
    expect(r.parts.map((p) => (typeof p === 'string' ? p : p[0])).join('')).toBe(r.roman);
  });
  test('ordinary words, names and fixed phrases have no choice', () => {
    for (const t of ['پانی ٹھنڈا ہے', 'عائشہ خان', 'کن فیا کن', 'ان شاء اللہ']) expect(readings(t)).toEqual([]);
  });
  test('a written zer or pesh settles it', () => {
    expect(urdu.romanize('اُدھر').parts).toEqual(['Udhar']);
    expect(urdu.romanize('اِس نے').parts.every((p) => typeof p === 'string')).toBe(true);
  });
  test.each(Object.entries(READINGS))('%s: the spelling we show is one of its readings', (word, options) => {
    const [shown] = readings(`${word} پانی`);
    expect([...shown!].map((s) => s.toLowerCase()).sort()).toEqual([...options].sort());
  });
});

describe('names', () => {
  test('two or more names in a row are a full name', () => {
    expect(urdu.romanize('عائشہ خان')).toMatchObject({ name: 'full', nameRoman: 'Ayesha Khan' });
    expect(urdu.romanize('محمد علی جناح').name).toBe('full');
  });
  test('Arabic letter forms work in names', () => expect(urdu.romanize('علي احمد').roman).toMatch(/^Ali Ahm[ae]d$/));
  test.each(['نور', 'امید'])('%s alone is only a possible name', (w) => {
    const r = urdu.romanize(w);
    expect(r.name).toBe('possible');
    expect(r.nameRoman).toBeTruthy();
  });
  test('a name word inside a sentence is not a name', () => expect(urdu.romanize('مجھے امید ہے').name).toBe('none'));
  test('two ordinary words are not a name', () => expect(urdu.romanize('ٹھنڈا پانی').name).toBe('none'));
  test('names mixed with English are not treated as only a name', () => expect(urdu.romanize('علی خان said').name).toBe('none'));
});

describe('mixed text, punctuation and layout', () => {
  test('English words, links and handles are unchanged', () => {
    expect(roman('Watch this ویڈیو on https://a.co/x?y=1, @Some_One!')).toMatch(/^Watch this \w+ on https:\/\/a\.co\/x\?y=1, @Some_One!$/);
  });
  test('Urdu punctuation and digits become Latin', () => expect(roman('ہاں، ۲۵ یا ٣؟')).toBe('Haan, 25 ya 3?'));
  test('line breaks are kept', () => expect(roman('پانی\nپانی').split('\n')).toHaveLength(2));
  test('text that looks like HTML is just text', () => expect(roman('<b>پانی</b>')).toBe('<b>paani</b>'));
  test('no Urdu letters are left behind', () => expect(roman('ڈیلوکرٹ ژالہ غضنفر ؤ ئ ء ۓ ہٰذا لئے')).not.toMatch(/[\u0600-\u06FF]/));
});

test('hand-written fixes win over list and rules', () => expect(roman('ایک خوبصورت')).toBe('Ek khoobsurat'));
test('words that match built-in object properties are safe', () => expect(roman('constructor پانی')).toBe('constructor paani'));
test('empty and huge input', () => {
  expect(urdu.romanize('').roman).toBe('');
  const started = performance.now();
  urdu.romanize('کہانی کا انجام '.repeat(1400));
  expect(performance.now() - started).toBeLessThan(1500);
});
