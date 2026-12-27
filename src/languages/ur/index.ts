import type { LanguagePack } from '../../core/types.ts';
import fixes from './fixes.json' with { type: 'json' };
import names from './data/names.json' with { type: 'json' };
import words from './data/words.json' with { type: 'json' };
import { hasUrdu, normalizeLetters, WORD } from './normalize.ts';
import { prepareForTranslation } from './prepare.ts';
import phrases from './phrases.json' with { type: 'json' };
import { createOpeningFinder, type Phrase } from './phrases.ts';
import { createRomanizer, type UrduData } from './romanize.ts';

const { romanize, spell } = createRomanizer({ words, names, fixes, phrases } as UrduData);
export { spell };

export const urdu: LanguagePack = {
  id: 'ur', label: 'Urdu', romanLabel: 'Roman Urdu', dir: 'rtl', detects: hasUrdu, romanize,
  translation: { tag: 'urd_Arab', word: WORD, sentenceEnd: /[۔؟!?.]+["'”’»)]*(?=\s|$|[\u0600-\u06FF])/g, clean: normalizeLetters, prepare: prepareForTranslation, opening: createOpeningFinder(phrases as Phrase[]) },
};
