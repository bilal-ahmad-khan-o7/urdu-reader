import type { LanguagePack } from './types.ts';
import { urdu } from '../languages/ur/index.ts';

/** To add a language: create languages/<code>/ and add one line here. */
export const languages: LanguagePack[] = [urdu];

export const detectLanguage = (text: string): LanguagePack | undefined => languages.find((l) => l.detects(text));
