// The contract every language must fulfil. Nothing in core/ may know about a specific language.

/** Where a word's Roman spelling came from. */
export type Source = 'phrase' | 'fix' | 'context' | 'name' | 'list' | 'derived' | 'rules' | 'kept';

export interface Token {
  text: string;
  roman: string;
  source: Source;
  /** Other ways to read this word, if it is ambiguous. */
  others?: string[];
}

/** A stretch of Roman text: fixed, or a list of readings with the chosen one first. */
export type RomanPart = string | string[];

/**
 * 'full': the whole text is a name (two or more words), so its meaning must not be translated.
 * 'possible': a single word that may be a name or an ordinary word; show both.
 */
export type NameKind = 'none' | 'possible' | 'full';

export interface RomanizeResult {
  roman: string;
  /** The same text, cut up so that ambiguous words can be switched. */
  parts: RomanPart[];
  tokens: Token[];
  name: NameKind;
  /** The name's spelling; set when `name` is not 'none'. */
  nameRoman?: string;
  /** Set when the whole text is an expression with a fixed meaning, so no translation is needed. */
  english?: string;
}

export interface LanguagePack {
  id: string;
  label: string;
  romanLabel: string;
  dir: 'rtl' | 'ltr';
  /** True if the text has at least one word in this language's script. */
  detects(text: string): boolean;
  romanize(text: string): RomanizeResult;
  translation: TranslationSettings;
}

/** A fixed expression at the start of a sentence, whose meaning is known. */
export interface Opening {
  english: string;
  /** Number of characters it takes up. */
  length: number;
  /** How it joins the rest of the sentence. Not set: only use it when nothing follows. */
  joins?: ',' | '.';
}

export interface TranslationSettings {
  /** The translation model's own name for the language. */
  tag: string;
  /** One word (global). */
  word: RegExp;
  /** The end of a sentence, including closing quotes (global). */
  sentenceEnd: RegExp;
  /** Makes letters uniform without changing the meaning or layout. */
  clean(text: string): string;
  /** The exact form the model was trained on. */
  prepare(text: string): string;
  /** Finds a fixed expression at the very start of a cleaned sentence. */
  opening(sentence: string): Opening | undefined;
}
