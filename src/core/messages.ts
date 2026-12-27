import type { Line } from '../ocr/types.ts';
import type { Limits, PictureText } from './picture.ts';
import type { View } from './process.ts';

/** `done` runs from 0 to 1. */
export interface Working { status: 'working'; note: string; done?: number }
export interface Failed { status: 'failed'; message: string }

/** What the popup's English section shows. `text` may be the part that is ready so far. */
export type EnglishState = (Working & { text?: string }) | { status: 'done'; text: string } | Failed;
/** What the card shows about a picture. No `view`: there is nothing to show, or the user must check the text first. */
export type PictureState = Working | Failed | { status: 'read'; text: PictureText; dir: 'rtl' | 'ltr'; view?: View } | { status: 'redone'; view: View };

/** Every request carries the id of the card that waits for the answer. No tab means our own result window. */
interface ForCard { id: string; tabId?: number }

/** To the hidden page. `text` is always the original, never its Roman spelling. */
export interface TranslateRequest extends ForCard { type: 'translate'; text: string }
/** To the hidden page. `picture` is a data: address. `marked`: the user drew a box around the text. */
export interface ReadRequest extends ForCard { type: 'read'; picture: string; marked: boolean }

/** From the hidden page. The answer to these is `true` while the card is still open. */
export interface EnglishUpdate extends ForCard { type: 'english'; state: EnglishState }
export interface ReadUpdate extends ForCard { type: 'lines'; state: Working | Failed | { status: 'lines'; lines: Line[]; limits: Limits } }
/** The background's version of it, for our own window. */
export interface PictureUpdate extends ForCard { type: 'picture'; state: PictureState }

/** From the card or the area tool, in a page or in our own window. */
export type FromCard = { type: 'select-area' } | { type: 'read-picture'; id: string; picture: string; marked: boolean } | { type: 'redo'; id: string; text: string } | { type: 'window-ready' } | { type: 'window-shown'; view: View };
/** What a new window of ours should show. */
export type ForWindow = { view: View } | { shot: string };
