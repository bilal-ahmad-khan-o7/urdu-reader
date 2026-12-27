// The contract every text reader must fulfil. To swap the reader, see reader.ts.

/** Left, top, right, bottom, in pixels of the picture. */
export type Box = [number, number, number, number];

export interface Word {
  text: string;
  /** How certain the reader is of its least certain letter, from 0 to 1. */
  sure: number;
}
export interface Line { words: Word[]; box: Box }

export type ReadFile = (name: string) => Promise<Uint8Array>;
/** `done` runs from 0 to 1. */
export type Progress = (done: number) => void;

export interface TextReader {
  /** `marked`: the user drew a box around the text, so the whole picture should hold little else. Lines come back from top to bottom, in reading order. */
  read(picture: OffscreenCanvas, marked: boolean, progress?: Progress): Promise<Line[]>;
}

export interface ReaderKind {
  /** Files in the extension's ocr/ folder, by name; the build copies them from `from`. */
  load(read: ReadFile, progress?: Progress): Promise<TextReader>;
  /** Words below this certainty are pointed out to the user. */
  unsure: number;
  /** The same for words that are not in the language's word list. */
  unsureUnknown: number;
  /** Lines whose words are on average below this certainty are treated as unreadable and are never shown as text. */
  unreadable: number;
}
