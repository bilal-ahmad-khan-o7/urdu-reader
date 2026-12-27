/** What the popup's English section shows. `text` may be the part that is ready so far. */
export type EnglishState =
  | { status: 'working'; note: string; text?: string }
  | { status: 'done'; text: string }
  | { status: 'failed'; message: string };

/** Sent to the hidden translator page. `text` is always the original selection, never its Roman spelling. */
export interface TranslateRequest { type: 'translate'; id: string; tabId?: number; text: string }
/** Sent back. The answer to it is `true` while the popup is still open. No tab means our own result window. */
export interface EnglishUpdate { type: 'english'; id: string; tabId?: number; state: EnglishState }
