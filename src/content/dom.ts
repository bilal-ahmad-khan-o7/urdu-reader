// Small helpers shared by the card and the area tool.
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children); // strings become text nodes, never HTML
  return node;
}

/** An element that the page's styles cannot reach. `closed`: the page's scripts cannot look inside either. */
export function isolated(tag: string, css: string, mode: 'open' | 'closed'): { host: HTMLElement; root: ShadowRoot } {
  const host = document.createElement(tag), root = host.attachShadow({ mode });
  // A constructed sheet is not blocked by the page's own security policy.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  root.adoptedStyleSheets = [sheet];
  return { host, root };
}

/** Puts it in the browser's top layer, above everything in the page. */
export function onTop(host: HTMLElement, extra = ''): void {
  // While a page dialog is open, the browser blocks clicks on everything outside it, so join it.
  const dialogs = document.querySelectorAll('dialog:modal');
  (dialogs[dialogs.length - 1] ?? document.documentElement).append(host);
  host.style.cssText = `all: initial !important; position: fixed !important; inset: auto !important; margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; overflow: visible !important; z-index: 2147483647 !important; ${extra}`;
  host.popover = 'manual';
  host.showPopover();
}
export const move = (host: HTMLElement, left: number, top: number): void => {
  host.style.setProperty('left', `${left}px`, 'important');
  host.style.setProperty('top', `${top}px`, 'important');
};
