/** Reads one bundled model file. */
export type ReadFile = (name: string) => Promise<Uint8Array>;

export interface Translator {
  /** Translates one sentence. */
  translate(sentence: string): Promise<string>;
}
