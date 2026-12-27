// Every fixed expression: its exact Roman spelling and meaning, in every way people write it.
import { describe, expect, test } from 'vitest';
import { processText } from '../../src/core/process.ts';
import { translateText } from '../../src/core/translate.ts';
import { urdu } from '../../src/languages/ur/index.ts';
import list from '../../src/languages/ur/phrases.json' with { type: 'json' };
import type { Phrase } from '../../src/languages/ur/phrases.ts';

const phrases = list as Phrase[];
const read = (t: string) => { const v = processText(t); if (v.kind !== 'result') throw new Error(v.message); return v; };

// Written out again here on purpose, so that an accidental change to the list is noticed.
const EXPECTED: [string, string, string][] = [
  ['کن فیا کن', 'Kun faya kun', 'Be, and it is.'],
  ['کن فیکون', 'Kun fayakun', 'Be, and it is.'],
  ['السلام علیکم', 'Assalam o alaikum', 'Peace be upon you.'],
  ['وعلیکم السلام', 'Walaikum assalam', 'And peace be upon you too.'],
  ['بسم اللہ', 'Bismillah', 'In the name of Allah.'],
  ['بسم اللہ الرحمن الرحیم', 'Bismillah ir-Rahman ir-Raheem', 'In the name of Allah, the Most Gracious, the Most Merciful.'],
  ['ان شاء اللہ', 'Inshallah', 'If Allah wills.'],
  ['ما شاء اللہ', 'Mashallah', 'As Allah has willed.'],
  ['الحمد للہ', 'Alhamdulillah', 'All praise is for Allah.'],
  ['سبحان اللہ', 'Subhanallah', 'Glory be to Allah.'],
  ['اللہ اکبر', 'Allahu Akbar', 'Allah is the greatest.'],
  ['جزاک اللہ', 'Jazakallah', 'May Allah reward you.'],
  ['استغفر اللہ', 'Astaghfirullah', 'I seek forgiveness from Allah.'],
  ['لا الہ الا اللہ', 'La ilaha illallah', 'There is no god but Allah.'],
  ['انا للہ وانا الیہ راجعون', 'Inna lillahi wa inna ilaihi rajioon', 'Indeed, we belong to Allah, and indeed, to Him we will return.'],
  ['السلام علیکم ورحمۃ اللہ', 'Assalam o alaikum wa rahmatullah', 'Peace and the mercy of Allah be upon you.'],
  ['السلام علیکم ورحمۃ اللہ وبرکاتہ', 'Assalam o alaikum wa rahmatullahi wa barakatuh', 'Peace, the mercy of Allah and His blessings be upon you.'],
  ['وعلیکم السلام ورحمۃ اللہ وبرکاتہ', 'Walaikum assalam wa rahmatullahi wa barakatuh', 'And peace, the mercy of Allah and His blessings be upon you too.'],
  ['جزاک اللہ خیر', 'Jazakallah khair', 'May Allah reward you with good.'],
  ['لا الہ الا اللہ محمد رسول اللہ', 'La ilaha illallah Muhammadur Rasulullah', 'There is no god but Allah; Muhammad is the Messenger of Allah.'],
  ['لا حول ولا قوۃ الا باللہ', 'La hawla wa la quwwata illa billah', 'There is no power and no strength except through Allah.'],
  ['صلی اللہ علیہ وسلم', 'Sallallahu alaihi wasallam', "May Allah's blessings and peace be upon him."],
  ['صلی اللہ علیہ وآلہ وسلم', 'Sallallahu alaihi wa aalihi wasallam', "May Allah's blessings and peace be upon him and his family."],
  ['علیہ السلام', 'Alaihis salam', 'Peace be upon him.'],
  ['رضی اللہ عنہ', 'Razi Allahu anhu', 'May Allah be pleased with him.'],
  ['رحمۃ اللہ علیہ', 'Rahmatullah alaih', "May Allah's mercy be upon him."],
  ['اللہ حافظ', 'Allah Hafiz', 'May Allah protect you.'],
];
test('the list and these tests cover the same phrases', () => expect(phrases.map((p) => p.urdu[0])).toEqual(EXPECTED.map((e) => e[0])));

/** The same phrase the way different people and keyboards write it. */
const arabic = (s: string) => s.replace(/ی/g, 'ي').replace(/ک/g, 'ك').replace(/[ہ]/g, 'ه').replace(/ۃ/g, 'ة');
const withMarks = (s: string) => s.replace(/(?<=\p{L})(?=\p{L})/gu, '\u064E');
describe.each(EXPECTED)('%s', (urdu, roman, english) => {
  const variants = phrases.find((p) => p.urdu[0] === urdu)!.urdu;
  test.each(variants)('written %s', (text) => {
    const ways = { asIs: text, arabicLetters: arabic(text), withMarks: withMarks(text), joined: text.replace(/ /g, ''), extraSpaces: text.replace(/ /g, '  '), withoutHamza: text.replace(/ء/g, ''), fullStop: `${text}۔` };
    for (const [how, t] of Object.entries(ways)) expect({ how, roman: read(t).roman.replace(/\.$/, ''), english: read(t).english, name: read(t).name }).toEqual({ how, roman, english, name: 'none' });
  });
  test('inside a sentence: Roman spelling fixed, meaning left to the translator', () => {
    const v = read(`وہ ${urdu} کہتا ہے`);
    expect(v.roman.toLowerCase()).toContain(`wo ${roman.toLowerCase()} `);
    expect(v.english).toBeUndefined();
  });
});

test('the longest phrase wins', () => {
  expect(read('بسم اللہ الرحمن الرحیم').roman).toBe('Bismillah ir-Rahman ir-Raheem');
  expect(read('لا الہ الا اللہ محمد رسول اللہ').roman).toBe('La ilaha illallah Muhammadur Rasulullah');
});
test('real Arabic text, with all marks, and the one-character forms', () => {
  expect(read('كُنْ فَيَكُونُ')).toMatchObject({ roman: 'Kun fayakun', english: 'Be, and it is.' });
  expect(read('بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ').roman).toBe('Bismillah ir-Rahman ir-Raheem');
  expect(read('إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ').roman).toBe('Inna lillahi wa inna ilaihi rajioon');
  expect(read('إن شاء الله').roman).toBe('Inshallah');
  expect(read('ما شآء اللہ').roman).toBe('Mashallah');
  expect(read('﷽').roman).toBe('Bismillah ir-Rahman ir-Raheem');
  expect(read('ﷺ').roman).toBe('Sallallahu alaihi wasallam');
});
test('emoji and quotes do not stop the fixed meaning; other words do', () => {
  expect(read('"کن فیا کن" ❤️')).toMatchObject({ roman: '"Kun faya kun" ❤️', english: 'Be, and it is.' });
  expect(read('Kun faya kun: کن فیا کن').english).toBeUndefined();
});
test('several phrases in a row, also on separate lines', () => {
  expect(read('بسم اللہ۔ الحمدللہ')).toMatchObject({ roman: 'Bismillah. Alhamdulillah', english: 'In the name of Allah. All praise is for Allah.' });
  expect(read('سبحان اللہ\nالحمد للہ').english).toBe('Glory be to Allah.\nAll praise is for Allah.');
  expect(read('بسم اللہ\nالرحمن الرحیم').english).toBe('In the name of Allah, the Most Gracious, the Most Merciful.');
});
describe('a phrase at the start of a sentence', () => {
  /** Runs the real path with a stand-in translator that answers from a list. */
  const english = async (text: string, answers: Record<string, string> = {}) => {
    const asked: string[] = [];
    const out = await translateText(text, urdu, async (s) => { asked.push(s); return answers[s] ?? '?'; });
    return { out, asked };
  };
  test('its fixed meaning is used and only the rest is translated', async () => {
    expect(await english('السلام علیکم، آپ کیسے ہیں؟', { 'آپ کیسے ہیں ؟': 'How are you ?' })).toEqual({ out: 'Peace be upon you. How are you?', asked: ['آپ کیسے ہیں ؟'] });
    expect((await english('ان شاء اللہ ہم کل ملیں گے۔', { 'ہم کل ملیں گے ۔': 'We will meet tomorrow .' })).out).toBe('If Allah wills, we will meet tomorrow.');
    expect((await english('إن شاء الله احمد آئے گا', { 'احمد آئے گا': 'Ahmed will come .' })).out).toBe('If Allah wills, Ahmed will come'); // a name keeps its capital
  });
  test('it works in later sentences, on new lines and inside quotes', async () => {
    expect((await english('ایک کتاب۔ الحمد للہ میں ٹھیک ہوں۔\nسبحان اللہ!', { 'ایک کتاب ۔': 'A book .', 'میں ٹھیک ہوں ۔': 'I am fine .' })).out).toBe('A book. All praise is for Allah. I am fine.\nGlory be to Allah!');
    expect((await english('"السلام علیکم، آپ کیسے ہیں؟"', { 'آپ کیسے ہیں ؟': 'How are you ?' })).out).toBe('"Peace be upon you. How are you?"');
  });
  test.each(['اللہ اکبر کے نعرے لگے', 'بسم اللہ پڑھو', 'کن فیکون کا مطلب', '"ان شاء اللہ" ایک جملہ ہے', 'علیہ السلام آئے'])('left to the translator when only mentioned: %s', async (text) => {
    const { asked } = await english(text);
    expect(asked).toHaveLength(1);
    expect(asked[0]!.replace(/[" ]/g, '')).toBe(text.replace(/[" ]/g, ''));
  });
  test('"where" and "story" are not forms of "say"', async () => expect((await english('السلام علیکم کہاں ہو؟')).asked).toEqual(['کہاں ہو ؟']));
  test('in the middle of a sentence nothing changes', async () => expect((await english('میں کل انشاءاللہ جاؤں گا')).asked).toEqual(['میں کل انشاءاللہ جاؤں گا']));
});
test('part of a phrase is not a phrase', () => {
  expect(read('اللہ').roman).toBe('Allah');
  expect(read('کن لوگوں نے').roman).not.toContain('faya');
  expect(read('محمد اکبر').name).toBe('full');
});
