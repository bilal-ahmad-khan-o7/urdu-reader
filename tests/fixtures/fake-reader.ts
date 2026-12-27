// A stand-in text reader. It shows that the reader can be swapped, and gives the tests full control over doubt.
// The colour of the picture decides what it "reads".
import type { ReaderKind, Word } from '../../src/ocr/types.ts';

const words = (text: string, sure: number, doubtful = ''): Word[] => text.split(' ').map((t) => ({ text: t, sure: t === doubtful ? 0.3 : sure }));
export const reader: ReaderKind = {
  unsure: 0.5, unsureUnknown: 0.5, unreadable: 0.2,
  load: async (_read, progress) => {
    progress?.(1);
    return {
      async read(picture, marked) {
        const [r, g, b] = picture.getContext('2d')!.getImageData(5, 5, 1, 1).data as unknown as [number, number, number];
        if (r > 200) return [{ words: words('یہ ایک کتاب ہے۔', 0.9, 'کتاب'), box: [0, 0, 100, 40] }];
        if (g > 200) return [{ words: words('یہ ایک کتاب ہے۔', 0.4), box: [0, 0, 100, 40] }];
        if (b > 200) return [{ words: words('قلفث ژڑڈ', 0.1), box: [0, 0, 100, 40] }];
        return [{ words: words(marked ? 'My پرانی کتاب is here' : 'whole', 0.9), box: [0, 0, 100, 40] }];
      },
    };
  },
};
