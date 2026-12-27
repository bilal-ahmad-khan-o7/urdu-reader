import { describe, expect, test } from 'vitest';
import { chooseLines, plainText } from '../../src/core/picture.ts';
import { mainDirection, readingOrder } from '../../src/ocr/order.ts';
import type { Box, Line } from '../../src/ocr/types.ts';

const limits = { unsure: 0.85, unsureUnknown: 0.99, unreadable: 0.7 };
const urdu = { own: (t: string) => /[\u0600-\u06FF]/.test(t), known: (w: string) => !w.includes('ژژ') };
const line = (text: string, box: Box = [0, 0, 100, 40], sure = 1): Line => ({ words: text.split(' ').map((t) => ({ text: t, sure })), box });
const choose = (...l: Line[]) => chooseLines(l, limits, urdu);
const read = (seen: string, main: 'rtl' | 'ltr' = mainDirection([seen])) => { const c = [...seen]; return readingOrder(c, main).map((i) => c[i]).join(''); };
const flip = (s: string) => [...s].reverse().join('');

describe('reading order', () => {
  test('Urdu lines are turned round, with their numbers and English words kept', () => {
    expect(read(flip('یہ کتاب ہے'))).toBe('یہ کتاب ہے');
    expect(read(`${flip('روپے دو')} 250 ${flip('مجھے')}`)).toBe('مجھے 250 روپے دو');
    expect(read(`${flip('پر تصویر دیکھی ہے')} Facebook ${flip('میں نے')}`)).toBe('میں نے Facebook پر تصویر دیکھی ہے');
  });
  test('English lines keep their order, and only the Urdu inside is turned', () => {
    expect(read(`My ${flip('پرانی تصویر')} from school`)).toBe('My پرانی تصویر from school');
    expect(read('Only English here')).toBe('Only English here');
  });
  test('the whole picture decides lines that are half and half', () => {
    const lines = ['Every day', `needs ${flip('کتاب')}`, 'and some rest'];
    expect(mainDirection(lines)).toBe('ltr');
    expect(read(lines[1]!, 'ltr')).toBe('needs کتاب');
    expect(read(`${flip('کتاب ہے۔')}`, 'ltr')).toBe('کتاب ہے۔'); // a pure Urdu line, with its full stop
  });
});

describe('skipped text', () => {
  const urduLine = line('یہ ایک کتاب ہے', [100, 100, 500, 150]);
  test.each(['@some.one', 'some_one', 'some.one', 'name99', 'some, one', 'Ösome.one'])('username: %s', (t) => {
    const p = choose(urduLine, line(t, [200, 160, 330, 180]));
    expect(plainText(p)).toBe('یہ ایک کتاب ہے');
    expect(p.skipped).toEqual([{ text: t, why: 'username' }]);
    expect(p.areas.map((a) => a.kind)).toEqual(['text', 'skipped']);
  });
  test('a sentence in English is not taken for a username, and a stray full stop goes', () => {
    for (const t of ['Read. it. now', 'Wait. What', 'facebook']) expect(choose(urduLine, line(t, [100, 160, 500, 210])).skipped).toEqual([]);
    expect(plainText(choose(line('یہ کتاب ہے۔ ۔')))).toBe('یہ کتاب ہے۔');
  });
  test('web address and a small logo in the corner', () => {
    expect(choose(urduLine, line('www.example.pk', [0, 0, 90, 20])).skipped[0]!.why).toBe('web address');
    expect(choose(urduLine, line('PLATFORM', [800, 600, 880, 620])).skipped[0]!.why).toBe('small mark');
  });
  test('English that belongs to the text stays', () => {
    const p = choose(line('Every', [0, 0, 90, 40]), line('day needs کتاب', [0, 50, 200, 95]), line('quiet, please', [0, 100, 200, 140]));
    expect(plainText(p)).toBe('Every day needs کتاب quiet, please');
    expect(p.skipped).toEqual([]);
  });
  test('wrapped lines are joined; finished sentences, gaps and headings are not', () => {
    const p = choose(line('یہ ایک بہت', [0, 0, 200, 40]), line('اچھی کتاب ہے۔', [0, 45, 200, 85]), line('وہ گھر گیا', [0, 90, 200, 130]), line('کل کی بات', [0, 300, 200, 340]));
    expect(plainText(p)).toBe('یہ ایک بہت اچھی کتاب ہے۔\nوہ گھر گیا\nکل کی بات');
  });
  test('a picture with only a username has no text', () => {
    expect(choose(line('@some.one'))).toMatchObject({ trust: 'none', lines: [], skipped: [{ why: 'username' }] });
  });
});

describe('doubt', () => {
  test('unreadable lines are never shown as text', () => {
    const p = choose(line('کتاب گھر', undefined, 0.5));
    expect(p).toMatchObject({ trust: 'none', lines: [], skipped: [{ why: 'unreadable' }] });
  });
  test('single doubtful words are marked; words outside the list need more certainty', () => {
    const p = choose({ box: [0, 0, 1, 1], words: [{ text: 'یہ', sure: 0.99 }, { text: 'ایک', sure: 0.99 }, { text: 'اچھی', sure: 0.99 }, { text: 'کتاب', sure: 0.8 }, { text: 'ہے', sure: 0.99 }] });
    expect(p.lines[0]!.map((w) => w.doubt)).toEqual([false, false, false, true, false]);
    expect(p).toMatchObject({ trust: 'good', areas: [{ kind: 'doubt' }] });
    expect(choose(line('یہ ایک بہت ژژا ہے', undefined, 0.95)).lines[0]!.map((w) => w.doubt)).toEqual([false, false, false, true, false]);
  });
  test('a mostly doubtful text must be checked first', () => expect(choose(line('کتاب گھر', undefined, 0.8)).trust).toBe('unsure'));
  test('nothing found', () => expect(choose()).toEqual({ trust: 'none', lines: [], skipped: [], areas: [] }));
});
