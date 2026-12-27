// The result card. Runs in the page's isolated world, or in our own result window.
import type { View } from '../core/process.ts';
import css from './popup.css';

const TAG = 'urdu-reader-popup';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children); // strings become text nodes, never HTML
  return node;
}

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

function section(label: string, text: string, root: ShadowRoot, dir: 'rtl' | 'ltr', lang: string): HTMLElement {
  const button = el('button', { type: 'button', className: 'copy', textContent: 'Copy', ariaLabel: `Copy ${label}` });
  button.addEventListener('click', async () => {
    button.textContent = (await copy(text, root)) ? 'Copied' : 'Copy failed';
    setTimeout(() => { button.textContent = 'Copy'; }, 1500);
  });
  const body = el('p', { className: `text ${dir}`, dir, lang }, text);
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

function place(host: HTMLElement, near: DOMRect | undefined): void {
  const gap = 8, { offsetWidth: w, offsetHeight: h } = host;
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const clamp = (v: number, max: number) => Math.max(gap, Math.min(v, max - gap));
  let left = vw - w - gap, top = gap;
  if (near) {
    left = near.left + near.width / 2 - w / 2;
    const below = near.bottom + gap, above = near.top - gap - h;
    top = below + h <= vh - gap ? below : above >= gap ? above : vh - h - gap;
  }
  host.style.setProperty('left', `${clamp(left, vw - w)}px`, 'important');
  host.style.setProperty('top', `${clamp(top, vh - h)}px`, 'important');
}

let close: (() => void) | undefined;

function show(view: View, inWindow = false): boolean {
  const near = inWindow ? undefined : selectionRect();
  close?.();
  document.querySelector(TAG)?.remove();

  const host = document.createElement(TAG);
  const root = host.attachShadow({ mode: 'open' });
  // A constructed sheet is not blocked by the page's own security policy.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  root.adoptedStyleSheets = [sheet];

  const closeButton = el('button', { type: 'button', className: 'close', textContent: '×', ariaLabel: 'Close' });
  const card = el('div', { className: inWindow ? 'card window' : 'card', tabIndex: -1 });
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Urdu text result');
  if (!inWindow) card.append(closeButton);

  if (view.kind === 'error') {
    const message = el('p', { className: 'message' }, view.message);
    message.setAttribute('role', 'alert');
    card.append(message);
  } else {
    card.append(section('Original', view.original, root, view.dir, 'ur'), section(view.romanLabel, view.roman, root, 'ltr', 'ur-Latn'));
    if (view.name === 'possible') card.append(el('p', { className: 'note' }, `This can also be a name: ${view.nameRoman}`));
    if (view.english !== undefined) card.append(section('English', view.english, root, 'ltr', 'en'));
    else card.append(el('section', {}, el('h2', {}, 'English'), el('p', { className: 'note' }, 'English translation is not in this version yet.')));
  }
  root.append(card);
  // While a page dialog is open, the browser blocks clicks on everything outside it, so join it.
  const dialogs = document.querySelectorAll('dialog:modal');
  (dialogs[dialogs.length - 1] ?? document.documentElement).append(host);
  if (inWindow) return true;

  host.style.cssText = 'all: initial !important; position: fixed !important; inset: auto !important; margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; overflow: visible !important; z-index: 2147483647 !important;';
  // The browser's top layer keeps the card above the page's own dialogs.
  host.popover = 'manual';
  host.showPopover();
  place(host, near);
  card.focus({ preventScroll: true });

  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close?.(); } };
  const onDown = (e: Event) => { if (!e.composedPath().includes(host)) close?.(); };
  // Stop the page's own shortcuts from reacting to keys pressed inside the card.
  host.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  addEventListener('keydown', onKey, true);
  addEventListener('pointerdown', onDown, true);
  close = () => {
    removeEventListener('keydown', onKey, true);
    removeEventListener('pointerdown', onDown, true);
    host.remove();
    close = undefined;
  };
  closeButton.addEventListener('click', () => close?.());
  return true;
}

// Injected again on every use; keep the first copy so an open card can still be closed.
const scope = globalThis as { __urduReader?: { show: typeof show } };
scope.__urduReader ??= { show };
