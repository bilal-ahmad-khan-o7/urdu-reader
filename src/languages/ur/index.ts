import type { LanguagePack } from '../../core/types.ts';
import fixes from './fixes.json' with { type: 'json' };
import names from './data/names.json' with { type: 'json' };
import words from './data/words.json' with { type: 'json' };
import { hasUrdu } from './normalize.ts';
import { createRomanizer, type UrduData } from './romanize.ts';

const { romanize, spell } = createRomanizer({ words, names, fixes } as UrduData);
export { spell };

export const urdu: LanguagePack = { id: 'ur', label: 'Urdu', romanLabel: 'Roman Urdu', dir: 'rtl', detects: hasUrdu, romanize };
