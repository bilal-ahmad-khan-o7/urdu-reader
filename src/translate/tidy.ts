// The models write English with spaces around punctuation ("Teacher : " If..."). This puts it back to normal.
export function tidyEnglish(text: string): string {
  let open = false;
  return text
    .replace(/\s+/g, ' ')
    .replace(/(\p{L}) ' (s|t|re|ve|ll|d|m)\b/giu, "$1'$2")
    .replace(/ ('(?:s|t|re|ve|ll|d|m))\b/giu, '$1')
    .replace(/ ?" ?/g, (m, at: number, all: string) => {
      open = !open;
      if (open) return at === 0 ? '"' : /[([{]$/.test(all.slice(0, at)) ? '"' : ' "';
      return at + m.length >= all.length ? '"' : '" ';
    })
    .replace(/ +([,.;:!?)\]}%])/g, '$1')
    .replace(/([([{]) +/g, '$1')
    .replace(/(\d)([.,:]) (?=\d)/g, '$1$2')
    .trim();
}
