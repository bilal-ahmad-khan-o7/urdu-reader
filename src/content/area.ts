// The "Select area" tool, and copying a right-clicked image. Runs in the page's isolated world, or in our own window.
import { bitmapOf } from '../core/bytes.ts';
import css from './area.css';
import { el, isolated, move, onTop } from './dom.ts';
import type { Card, Region } from './popup.ts';

const card = () => (globalThis as unknown as { __urduReader: Card }).__urduReader;
const SMALLEST = 8; // a shorter drag was probably just a click

let stop: (() => void) | undefined;

/** Shows the frozen picture of the page and lets the user draw a box on it. */
async function select(shot: string, inWindow = false, why = ''): Promise<boolean> {
  stop?.();
  card().close();
  const picture = await bitmapOf(shot);
  const { host, root } = isolated('urdu-reader-area', css, 'closed');
  const frozen = el('canvas', { width: picture.width, height: picture.height });
  frozen.getContext('2d')!.drawImage(picture, 0, 0);
  const dim = el('div', { className: 'dim' }), pick = el('div', { className: 'pick', hidden: true });
  const hint = el('div', { className: 'hint' }, ...(why ? [`${why} `] : []), 'This picture of the page is frozen. Drag a box around the text. ', el('kbd', {}, 'Esc'), ' cancels, ', el('kbd', {}, 'Enter'), ' reads everything.');
  hint.setAttribute('role', 'status');
  const stage = el('div', { className: 'stage', tabIndex: 0 }, frozen, dim, pick, hint);
  stage.setAttribute('role', 'application');
  stage.setAttribute('aria-label', 'Select the text to read');
  root.append(stage);
  onTop(host);

  // The picture covers exactly what it was taken of, whatever the zoom level and display scaling.
  const view = visualViewport, zoomed = view?.scale ?? 1;
  const width = inWindow ? Math.min(innerWidth, (innerHeight * picture.width) / picture.height) : innerWidth / zoomed;
  stage.style.width = `${width}px`;
  stage.style.height = `${(width * picture.height) / picture.width}px`;
  move(host, view && !inWindow ? view.offsetLeft : 0, view && !inWindow ? view.offsetTop : 0);
  stage.focus({ preventScroll: true });

  let from: { x: number; y: number } | undefined;
  /** Where the pointer is, in the stage's own pixels. */
  const at = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    return { x: Math.max(0, Math.min(r.width, e.clientX - r.left)), y: Math.max(0, Math.min(r.height, e.clientY - r.top)) };
  };
  const box = (e: PointerEvent) => { const p = at(e); return { x: Math.min(p.x, from!.x), y: Math.min(p.y, from!.y), w: Math.abs(p.x - from!.x), h: Math.abs(p.y - from!.y) }; };
  const finish = (part: { x: number; y: number; w: number; h: number }, marked: boolean) => {
    const r = stage.getBoundingClientRect(), k = picture.width / r.width;
    const x = Math.floor(part.x * k), y = Math.floor(part.y * k), w = Math.min(picture.width - x, Math.ceil(part.w * k)), h = Math.min(picture.height - y, Math.ceil(part.h * k));
    const cut = el('canvas', { width: Math.max(1, w), height: Math.max(1, h) });
    cut.getContext('2d')!.drawImage(picture, -x, -y);
    stop?.();
    card().read({ picture: cut, marked, inWindow, near: new DOMRect(r.left + part.x, r.top + part.y, part.w, part.h), again: inWindow ? () => void select(shot, true) : askAgain });
  };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    stage.setPointerCapture(e.pointerId);
    from = at(e);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!from) return;
    const b = box(e);
    Object.assign(pick.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
    pick.hidden = false;
    dim.hidden = hint.hidden = true;
  });
  stage.addEventListener('pointerup', (e) => {
    if (!from) return;
    const b = box(e);
    from = undefined;
    if (b.w >= SMALLEST && b.h >= SMALLEST) return finish(b, true);
    pick.hidden = true;
    dim.hidden = hint.hidden = false;
  });
  stage.addEventListener('pointercancel', () => { from = undefined; pick.hidden = true; dim.hidden = hint.hidden = false; });
  stage.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  const onKey = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); if (inWindow) window.close(); else stop?.(); }
    if (e.key === 'Enter' && !from) { e.preventDefault(); const r = stage.getBoundingClientRect(); finish({ x: 0, y: 0, w: r.width, h: r.height }, false); }
  };
  addEventListener('keydown', onKey, true);
  stop = () => { removeEventListener('keydown', onKey, true); host.remove(); stop = undefined; };
  return true;
}

/** The page has moved on since, so a new picture is needed. Our own card must be off the screen first. */
function askAgain(): void {
  card().close();
  requestAnimationFrame(() => requestAnimationFrame(() => void chrome.runtime.sendMessage({ type: 'select-area' })));
}

/** Every image in the page, also inside open shadow roots. */
function images(root: Document | ShadowRoot): HTMLImageElement[] {
  return [...root.querySelectorAll('*')].flatMap((e) => [...(e instanceof HTMLImageElement ? [e] : []), ...(e.shadowRoot ? images(e.shadowRoot) : [])]);
}
function visible(e: Element): DOMRect {
  const r = e.getBoundingClientRect(), x = Math.max(0, r.left), y = Math.max(0, r.top);
  return new DOMRect(x, y, Math.max(0, Math.min(innerWidth, r.right) - x), Math.max(0, Math.min(innerHeight, r.bottom) - y));
}
const findImage = (address: string) => images(document).filter((i) => i.currentSrc === address || i.src === address)
  .sort((a, b) => { const [p, q] = [visible(a), visible(b)]; return q.width * q.height - p.width * p.height; })[0];

/** Where the image's own pixels are drawn, following CSS object-fit. */
function drawn(img: HTMLImageElement): Region {
  const s = getComputedStyle(img), px = (v: string) => parseFloat(v) || 0, r = img.getBoundingClientRect();
  const k = img.offsetWidth ? r.width / img.offsetWidth : 1; // scaled by a CSS transform
  const left = (px(s.borderLeftWidth) + px(s.paddingLeft)) * k, top = (px(s.borderTopWidth) + px(s.paddingTop)) * k;
  const w = r.width - left - (px(s.borderRightWidth) + px(s.paddingRight)) * k, h = r.height - top - (px(s.borderBottomWidth) + px(s.paddingBottom)) * k;
  const nw = img.naturalWidth, nh = img.naturalHeight, fit = s.objectFit, contain = Math.min(w / nw, h / nh);
  const scale = fit === 'contain' ? contain : fit === 'cover' ? Math.max(w / nw, h / nh) : fit === 'none' ? k : fit === 'scale-down' ? Math.min(k, contain) : 0;
  const dw = scale ? nw * scale : w, dh = scale ? nh * scale : h, [ox = '50%', oy = '50%'] = s.objectPosition.split(' ');
  const shift = (v: string, room: number) => (v.endsWith('%') ? (px(v) / 100) * room : px(v) * k);
  return { x: left + shift(ox, w - dw), y: top + shift(oy, h - dh), w: dw, h: dh };
}

const MOST = 8_000_000; // pixels; more does not help the reader
export interface Grabbed {
  /** The image itself, if the browser lets us have it. */ picture?: string;
  /** What is visible of it, in this frame. */ part: { x: number; y: number; w: number; h: number };
  whole: boolean;
}
/** Copies a right-clicked image out of the page. Nothing is downloaded. */
function grab(address: string): Grabbed | false {
  const img = findImage(address);
  if (!img?.naturalWidth) return false;
  const v = visible(img), r = img.getBoundingClientRect(), out: Grabbed = { part: { x: v.x, y: v.y, w: v.width, h: v.height }, whole: v.width * v.height > 0.98 * r.width * r.height };
  const k = Math.min(1, Math.sqrt(MOST / (img.naturalWidth * img.naturalHeight)));
  const copy = el('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
  copy.getContext('2d')!.drawImage(img, 0, 0, copy.width, copy.height);
  try { out.picture = copy.toDataURL('image/png'); } catch { /* The image comes from another site, so the browser keeps its pixels to itself. */ }
  // The same through same-site frames; the picture of the page covers the outermost one.
  for (let w: Window = window; w !== w.parent; w = w.parent) {
    let frame: Element | null = null;
    try { frame = w.frameElement; } catch { /* another site */ }
    if (!frame) return out.picture ? { ...out, part: { x: 0, y: 0, w: 0, h: 0 } } : false;
    const f = frame.getBoundingClientRect();
    out.part.x += f.left + frame.clientLeft; out.part.y += f.top + frame.clientTop;
  }
  return out;
}

/** Opens the card for a right-clicked image. Without the image itself, cuts it out of the picture of the page. */
async function open(address: string, { picture, part, whole }: Grabbed, shot: string | undefined, inTop: boolean): Promise<boolean> {
  stop?.();
  const near = part.w ? new DOMRect(part.x, part.y, part.w, part.h) : undefined, img = inTop ? findImage(address) : undefined;
  let copy: HTMLCanvasElement, region: Region | undefined;
  if (picture) {
    const b = await bitmapOf(picture);
    copy = el('canvas', { width: b.width, height: b.height });
    copy.getContext('2d')!.drawImage(b, 0, 0);
    region = img && drawn(img);
  } else {
    if (!shot || part.w < SMALLEST || part.h < SMALLEST) return false;
    const b = await bitmapOf(shot), k = b.width / (innerWidth / (visualViewport?.scale ?? 1));
    copy = el('canvas', { width: Math.round(part.w * k), height: Math.round(part.h * k) });
    copy.getContext('2d')!.drawImage(b, -Math.round((part.x - (visualViewport?.offsetLeft ?? 0)) * k), -Math.round((part.y - (visualViewport?.offsetTop ?? 0)) * k));
    const r = img?.getBoundingClientRect();
    region = r && { x: part.x - r.left, y: part.y - r.top, w: part.w, h: part.h };
  }
  card().read({ picture: copy, marked: false, again: askAgain, ...(near && { near }), ...(img && region && { on: { img, region } }), ...(!picture && !whole && { note: 'Only the visible part of the image was read.' }) });
  return true;
}

const scope = globalThis as { __urduArea?: { select: typeof select; grab: typeof grab; open: typeof open } };
scope.__urduArea ??= { select, grab, open };
export type AreaTool = NonNullable<typeof scope.__urduArea>;
