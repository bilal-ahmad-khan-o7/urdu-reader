// The contract every language must fulfil. Nothing in core/ may know about a specific language.

/** Where a word's Roman spelling came from. */
export type Source = 'fix' | 'context' | 'name' | 'list' | 'derived' | 'rules' | 'kept';

export interface Token {
  text: string;
  roman: string;
  source: Source;
}

/**
 * 'full': the whole text is a name (two or more words), so its meaning must not be translated.
 * 'possible': a single word that may be a name or an ordinary word; show both.
 */
export type NameKind = 'none' | 'possible' | 'full';

export interface RomanizeResult {
  roman: string;
  tokens: Token[];
  name: NameKind;
  /** The name's spelling; set when `name` is not 'none'. */
  nameRoman?: string;
}

export interface LanguagePack {
  id: string;
  label: string;
  romanLabel: string;
  dir: 'rtl' | 'ltr';
  /** True if the text has at least one word in this language's script. */
  detects(text: string): boolean;
  romanize(text: string): RomanizeResult;
}
