import { normalize } from './normalize.ts';

/** Text in the form the translation models were trained on: plain letters, Latin digits, spaced punctuation. */
export function prepareForTranslation(text: string): string {
  return normalize(text)
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) & 15))
    .replace(/[‘’`´]/g, "'").replace(/[“”„«»]/g, '"').replace(/[–—]/g, '-')
    .replace(/([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~\u0609\u060A\u060C\u061B\u061E\u061F\u066A-\u066D\u06D4])/g, ' $1 ')
    .replace(/(\d) ([.,:]) (\d)/g, '$1$2$3')
    .replace(/\s+/g, ' ')
    .trim();
}
