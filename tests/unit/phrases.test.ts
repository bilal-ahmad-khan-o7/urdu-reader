// Every fixed expression: its exact Roman spelling and meaning, in every way people write it.
import { describe, expect, test } from 'vitest';
import { processText } from '../../src/core/process.ts';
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
test('part of a phrase is not a phrase', () => {
  expect(read('اللہ').roman).toBe('Allah');
  expect(read('کن لوگوں نے').roman).not.toContain('faya');
  expect(read('محمد اکبر').name).toBe('full');
});
