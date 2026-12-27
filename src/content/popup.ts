// The result card. Runs in the page's isolated world, or in our own result window.
import type { EnglishState, FromCard, PictureState, Working } from '../core/messages.ts';
import type { PictureText } from '../core/picture.ts';
import type { View } from '../core/process.ts';
import type { RomanPart } from '../core/types.ts';
import { el, isolated, move, onTop } from './dom.ts';
import css from './popup.css';

/** Part of something, in its own pixels. */
export interface Region { x: number; y: number; w: number; h: number }
/** A picture to read, and what to do with it. */
export interface Job {
  picture: HTMLCanvasElement;
  /** The user drew a box around the text. */ marked: boolean;
  inWindow?: boolean;
  /** Where it is on screen; the card is put next to it. */ near?: DOMRect;
  /** The image in the page, for the outlines, and where in it the picture is. */ on?: { img: HTMLImageElement; region: Region };
  note?: string;
  /** Lets the user select an area. */ again(): void;
}
export interface Card { show(view: View, inWindow?: boolean): boolean; english(id: string, state: EnglishState): boolean; picture(id: string, state: PictureState): boolean; read(job: Job): void; close(): boolean }

const TAG = 'urdu-reader-popup';

async function copy(text: string, root: ShadowRoot | HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch { // plain http pages have no clipboard API
    const box = el('textarea', { value: text, className: 'offscreen' });
    root.append(box);
    box.select();
    const done = document.execCommand('copy');
    box.remove();
    return done;
  }
}

/** An ambiguous word. A click, Enter or Space moves to its next reading. */
function switchable(readings: string[]): HTMLElement {
  let at = 0;
  const word = el('span', { className: 'switch', tabIndex: 0 });
  word.setAttribute('role', 'button');
  const draw = () => {
    const others = [...readings.slice(at + 1), ...readings.slice(0, at)];
    word.textContent = readings[at]!;
    word.ariaLabel = `${readings[at]}, switch to ${others[0]}`;
    word.title = `Can also be read: ${others.join(', ')}. Click to switch.`;
  };
  const next = () => { at = (at + 1) % readings.length; draw(); };
  word.addEventListener('click', next);
  word.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); // Space would scroll the card
    if (!e.repeat) next();
  });
  draw();
  return word;
}

function section(label: string, text: string | RomanPart[], root: ShadowRoot, dir: 'rtl' | 'ltr', lang: string): HTMLElement {
  const parts = typeof text === 'string' ? [text] : text.map((p) => (typeof p === 'string' ? p : switchable(p)));
  const body = el('p', { className: `text ${dir}`, dir, lang }, ...parts);
  const button = el('button', { type: 'button', className: 'copy', textContent: 'Copy', ariaLabel: `Copy ${label}` });
  button.addEventListener('click', async () => {
    const copied = await copy(body.textContent, root); // includes the readings chosen by the reader
    button.textContent = copied ? 'Copied' : 'Copy failed';
    setTimeout(() => { button.textContent = 'Copy'; }, 1500);
  });
  return el('section', {}, el('div', { className: 'head' }, el('h2', {}, label), button), body);
}

function selectionRect(): DOMRect | undefined {
  const s = getSelection();
  if (s && s.rangeCount > 0 && !s.isCollapsed) {
    const r = s.getRangeAt(0).getBoundingClientRect();
    if (r.width || r.height) return r;
  }
  const a = document.activeElement;
  return a instanceof HTMLTextAreaElement || a instanceof HTMLInputElement ? a.getBoundingClientRect() : undefined;
}

const GAP = 8;
/** Moves the card back inside the window if it sticks out. */
function keepInside(host: HTMLElement, left: number, top: number): void {
  const fit = (v: number, max: number) => Math.max(GAP, Math.min(v, max - GAP));
  move(host, fit(left, document.documentElement.clientWidth - host.offsetWidth), fit(top, innerHeight - host.offsetHeight));
}
function place(host: HTMLElement, near: DOMRect | undefined): void {
  const { offsetWidth: w, offsetHeight: h } = host;
  if (!near) return keepInside(host, Infinity, GAP);
  const below = near.bottom + GAP, above = near.top - GAP - h, beside = near.right + GAP;
  const middle = near.left + near.width / 2 - w / 2;
  if (below + h <= innerHeight - GAP) return keepInside(host, middle, below);
  if (above >= GAP) return keepInside(host, middle, above);
  // Neither fits. Next to it is better than on top of it.
  if (beside + w <= document.documentElement.clientWidth - GAP) return keepInside(host, beside, near.top);
  if (near.left - GAP - w >= GAP) return keepInside(host, near.left - GAP - w, near.top);
  keepInside(host, middle, Infinity);
}

function progress(state: Working): HTMLElement {
  const node = el('div', { className: 'note working' }, state.note);
  if (state.done !== undefined) node.append(el('progress', { max: 1, value: state.done }));
  return node;
}

/** The English section, which fills in later. */
function englishSection(root: ShadowRoot): { node: HTMLElement; set(state: EnglishState): void } {
  const node = el('section', { className: 'english' });
  const set = (state: EnglishState) => {
    const text = state.status === 'failed' ? undefined : state.text;
    const parts = text !== undefined ? [...section('English', text, root, 'ltr', 'en').childNodes] : [el('h2', {}, 'English')];
    if (state.status === 'working') {
      parts.push(progress(state));
      if (text !== undefined) (parts[0] as HTMLElement).querySelector('.copy')?.remove(); // not finished yet
    }
    if (state.status === 'failed') parts.push(el('p', { className: 'note failed' }, state.message));
    node.replaceChildren(...parts);
    node.ariaBusy = String(state.status === 'working');
  };
  node.setAttribute('aria-live', 'polite');
  return { node, set };
}

let dismiss: (() => void) | undefined;
let waiting: { id: string; host: HTMLElement; set(state: EnglishState): void } | undefined;
let reading: { id: string; host: HTMLElement; set(state: PictureState): void } | undefined;

/** False when there was nothing to close. */
function close(): boolean {
  const open = dismiss !== undefined;
  dismiss?.();
  document.querySelector(TAG)?.remove();
  dismiss = waiting = reading = undefined;
  return open;
}

/** Updates the open card. False means it was closed or replaced, so nobody is waiting any more. */
function english(id: string, state: EnglishState): boolean {
  if (waiting?.id !== id || !waiting.host.isConnected) return false;
  waiting.set(state);
  return true;
}
function picture(id: string, state: PictureState): boolean {
  if (reading?.id !== id || !reading.host.isConnected) return false;
  reading.set(state);
  return true;
}

function alert(message: string): HTMLElement {
  const node = el('p', { className: 'message' }, message);
  node.setAttribute('role', 'alert');
  return node;
}

/** Everything below the original text. The English fills in later. */
function results(view: View, host: HTMLElement, root: ShadowRoot): Node[] {
  waiting = undefined;
  if (view.kind === 'error') return [alert(view.message)];
  const nodes: Node[] = [section(view.romanLabel, view.romanParts, root, 'ltr', 'ur-Latn')];
  if (view.name === 'possible') nodes.push(el('p', { className: 'note' }, `This can also be a name: ${view.nameRoman}`));
  if (view.english !== undefined) return [...nodes, section('English', view.english, root, 'ltr', 'en')];
  const { node, set } = englishSection(root);
  set({ status: 'working', note: 'Starting the translator…' });
  waiting = { id: view.id, host, set };
  return [...nodes, node];
}

/** An empty card. `closed`: the page's own scripts cannot look inside. */
function newCard(mode: 'open' | 'closed', label: string, inWindow: boolean): { host: HTMLElement; root: ShadowRoot; card: HTMLElement } {
  const { host, root } = isolated(TAG, css, mode);
  const card = el('div', { className: inWindow ? 'card window' : 'card', tabIndex: -1 });
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', label);
  if (!inWindow) {
    const button = el('button', { type: 'button', className: 'close', textContent: '×', ariaLabel: 'Close' });
    button.addEventListener('click', close);
    card.append(button);
  }
  root.append(card);
  return { host, root, card };
}

function putOnScreen(host: HTMLElement, card: HTMLElement, near: DOMRect | undefined, inWindow: boolean): void {
  if (inWindow) { document.documentElement.append(host); dismiss = () => host.remove(); return; }
  onTop(host);
  place(host, near);
  card.focus({ preventScroll: true });
  // The card grows when the English arrives.
  const grown = new ResizeObserver(() => { const r = host.getBoundingClientRect(); keepInside(host, r.left, r.top); });
  grown.observe(card);
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const onDown = (e: Event) => { if (!e.composedPath().includes(host)) close(); };
  // Stop the page's own shortcuts from reacting to keys pressed inside the card.
  for (const type of ['keydown', 'keypress', 'keyup'] as const) host.addEventListener(type, (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  addEventListener('keydown', onKey, true);
  addEventListener('pointerdown', onDown, true);
  dismiss = () => {
    removeEventListener('keydown', onKey, true);
    removeEventListener('pointerdown', onDown, true);
    grown.disconnect();
    host.remove();
  };
}

function show(view: View, inWindow = false): boolean {
  const near = inWindow ? undefined : selectionRect();
  close();
  const { host, root, card } = newCard('open', 'Urdu text result', inWindow);
  if (view.kind === 'result') card.append(section('Original', view.original, root, view.dir, 'ur'));
  card.append(...results(view, host, root));
  putOnScreen(host, card, near, inWindow);
  return true;
}

const percent = (v: number, all: number) => `${(100 * v) / all}%`;
/** Frames around the text that was found. Solid: read. Dashed: partly unsure. Dotted: skipped. */
function outlines(areas: PictureText['areas'], width: number, height: number): HTMLElement[] {
  return areas.map(({ box: [x0, y0, x1, y1], kind }) => {
    const node = el('div', { className: `outline ${kind}` });
    Object.assign(node.style, { left: percent(x0, width), top: percent(y0, height), width: percent(x1 - x0, width), height: percent(y1 - y0, height) });
    return node;
  });
}

/** Draws on the image in the page itself, and follows it when the page scrolls or changes. */
function outlineLayer({ img, region }: NonNullable<Job['on']>): { root: ShadowRoot; layer: HTMLElement; remove(): void } {
  const { host, root } = isolated('urdu-reader-outlines', css, 'closed'), layer = el('div', { className: 'layer' });
  root.append(layer);
  onTop(host, 'pointer-events: none !important;');
  Object.assign(layer.style, { width: `${region.w}px`, height: `${region.h}px` });
  let frame = 0;
  const follow = () => {
    const r = img.getBoundingClientRect();
    move(host, r.left + region.x, r.top + region.y);
    layer.hidden = !img.isConnected || !r.width;
    frame = requestAnimationFrame(follow);
  };
  follow();
  return { root, layer, remove: () => { cancelAnimationFrame(frame); host.remove(); } };
}

const WHY = { username: 'a username', 'web address': 'a web address', 'small mark': 'small text away from the main text, such as a watermark or logo', unreadable: 'too unclear to read' };

/** Opens a card for a picture and asks for its text. */
function read(job: Job): void {
  close();
  const id = crypto.randomUUID(), inWindow = job.inWindow === true, { width, height } = job.picture;
  const { host, root, card } = newCard('closed', 'Text from a picture', inWindow);
  card.classList.add('picture');
  const send = (message: FromCard) => void chrome.runtime.sendMessage(message);

  const preview = el('div', { className: 'preview' }, job.picture);
  Object.assign(preview.style, { width: `min(100%, ${Math.round(Math.min(width, 366, (170 * width) / height))}px)`, aspectRatio: `${width} / ${height}` });
  const body = el('div', { className: 'body' });
  const again = el('button', { type: 'button', className: 'again' }, job.marked ? 'Select the area again' : 'Missed something? Select the area');
  again.addEventListener('click', job.again);
  card.append(preview, body, again);

  const layer = job.on && outlineLayer(job.on);
  putOnScreen(host, card, job.near, inWindow);
  if (layer) { const before = dismiss; dismiss = () => { before?.(); layer.remove(); }; }

  const text = el('div', { className: 'text edit', ariaLabel: 'Text in the picture. You can correct it.', contentEditable: 'plaintext-only', spellcheck: false });
  text.setAttribute('role', 'textbox');
  text.setAttribute('aria-multiline', 'true');
  const redo = el('button', { type: 'button', className: 'redo' }, 'Redo');
  const doubts = el('p', { className: 'note doubts' }), below = el('div', { className: 'below' });
  const current = () => text.innerText.replaceAll('\u00A0', ' ').trim();
  const askAgain = () => { redo.disabled = true; send({ type: 'redo', id, text: current() }); };
  const changed = () => {
    redo.disabled = false;
    redo.textContent = 'Redo';
    redo.classList.add('main');
    below.classList.add('old');
    for (const m of text.querySelectorAll('mark')) if (m.textContent !== m.dataset.read) m.replaceWith(...m.childNodes);
  };
  redo.addEventListener('click', askAgain);
  text.addEventListener('input', changed);
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); askAgain(); } });

  function skippedList(found: PictureText): Node[] {
    if (!found.skipped.length) return [];
    const list = el('ul', { hidden: true }), n = found.skipped.length;
    const label = (open: boolean) => `${open ? 'Hide' : 'Show'} skipped text (${n})`;
    const toggle = el('button', { type: 'button', className: 'link', ariaExpanded: 'false' }, label(false));
    toggle.addEventListener('click', () => { list.hidden = !list.hidden; toggle.ariaExpanded = String(!list.hidden); toggle.textContent = label(!list.hidden); list.scrollIntoView({ block: 'nearest' }); });
    for (const s of found.skipped) {
      const add = el('button', { type: 'button' }, 'Add'), item = el('li', {}, el('span', { dir: 'auto', className: s.why === 'unreadable' ? 'unclear' : '' }, s.text), el('small', {}, `Skipped: ${WHY[s.why]}`), add);
      add.addEventListener('click', () => {
        if (!text.isConnected) body.prepend(...editor('ltr'));
        text.append(`${text.textContent ? '\n' : ''}${s.text}`);
        item.remove();
        changed();
      });
      list.append(item);
    }
    return [el('section', { className: 'leftovers' }, toggle, list)];
  }
  const editor = (dir: 'rtl' | 'ltr'): Node[] => {
    text.dir = dir;
    text.classList.add(dir);
    return [el('section', {}, el('div', { className: 'head' }, el('h2', {}, 'Text in the picture'), redo), text, doubts), below];
  };

  function fill({ text: found, dir, view }: Extract<PictureState, { status: 'read' }>): void {
    preview.append(...outlines(found.areas, width, height));
    layer?.layer.append(...outlines(found.areas, width, height));
    if (found.trust === 'none') {
      body.replaceChildren(alert('No readable text was found.'),
        el('p', { className: 'note' }, job.marked ? 'Try a box just around the text. If the text is small, zoom in on the page first (Ctrl and +) and select again.' : 'Small, blurred or decorated writing can be missed. Drag a box around it to look closer.'), ...skippedList(found));
      again.classList.add('main');
      return;
    }
    text.replaceChildren(...found.lines.flatMap((line, i) => [...(i ? ['\n'] : []), ...line.flatMap((w, j) => {
      const word = w.doubt ? el('mark', { title: 'The reader is not sure about this word' }, w.text) : w.text;
      if (typeof word !== 'string') word.dataset.read = w.text;
      return j ? [' ', word] : [word];
    })]));
    const unsure = found.lines.flat().filter((w) => w.doubt).length;
    doubts.textContent = !unsure ? 'Read from a picture, so check it. You can correct it here.'
      : `The reader is not sure about ${unsure === 1 ? 'the marked word' : `the ${unsure} marked words`}. Check ${unsure === 1 ? 'it' : 'them'} against the picture, correct the text if needed, then press Redo.`;
    if (found.trust === 'unsure') {
      doubts.textContent = '';
      redo.textContent = 'Use this text';
      redo.classList.add('main');
      below.replaceChildren(alert('The reader is not sure about most of this text. Compare it with the picture and correct it. Then press “Use this text”.'));
    } else if (view) {
      below.replaceChildren(...(unsure && view.kind === 'result' ? [el('p', { className: 'note warn' }, 'Made from text with doubtful words, so parts can be wrong:')] : []), ...results(view, host, root));
    }
    body.replaceChildren(...(job.note ? [el('p', { className: 'note' }, job.note)] : []), ...editor(dir), ...skippedList(found));
  }

  reading = { id, host, set(state) {
    if (state.status === 'working') body.replaceChildren(progress(state));
    if (state.status === 'failed') { body.replaceChildren(alert(state.message)); }
    if (state.status === 'read') fill(state);
    if (state.status === 'redone') {
      // The user has seen the text and wants to use it.
      for (const m of text.querySelectorAll('mark')) m.replaceWith(...m.childNodes);
      doubts.textContent = '';
      redo.disabled = false;
      redo.textContent = 'Redo';
      redo.classList.remove('main');
      if (state.view.kind === 'result') { text.classList.remove('rtl', 'ltr'); text.dir = state.view.dir; text.classList.add(state.view.dir); }
      below.classList.remove('old');
      below.replaceChildren(...results(state.view, host, root));
    }
    body.ariaBusy = String(state.status === 'working');
    if (!inWindow && state.status === 'read') place(host, job.near);
  } };
  body.setAttribute('aria-live', 'polite');
  reading.set({ status: 'working', note: 'Getting ready to read the picture…' });
  send({ type: 'read-picture', id, picture: job.picture.toDataURL('image/png'), marked: job.marked });
}

// Injected again on every use; keep the first copy so an open card can still be closed.
const scope = globalThis as { __urduReader?: Card };
scope.__urduReader ??= { show, english, picture, read, close };
