import { prepareForTranslation } from '../../src/languages/ur/prepare.ts';
import { translateText } from '../../src/core/translate.ts';
import { urdu } from '../../src/languages/ur/index.ts';
import { loadIndicTrans } from '../../src/translate/indictrans.ts';
import { loadMarian } from '../../src/translate/marian.ts';
import { ort, setupRuntime } from '../../src/translate/runtime.ts';
import type { Translator } from '../../src/translate/types.ts';

setupRuntime(`${location.origin}/`);
let model: Translator;
Object.assign(globalThis, {
  async load(name: string) {
    const read = async (f: string) => new Uint8Array(await (await fetch(`/models/${name}/${f}`)).arrayBuffer());
    const t = performance.now();
    model = name === 'opus' ? await loadMarian(read) : await loadIndicTrans(read, 'urd_Arab');
    return { ms: Math.round(performance.now() - t), threads: ort.env.wasm.numThreads, isolated: crossOriginIsolated };
  },
  /** The complete path the extension uses: sentence splitting, mixed text and tidying included. */
  async whole(texts: string[]) {
    const out: { text: string; ms: number }[] = [];
    for (const text of texts) { const t = performance.now(); out.push({ text: await translateText(text, urdu, (s) => model.translate(s)), ms: Math.round(performance.now() - t) }); }
    return out;
  },
  async run(texts: string[]) {
    const out: { text: string; ms: number }[] = [];
    for (const text of texts) { const t = performance.now(); out.push({ text: await model.translate(prepareForTranslation(text)), ms: Math.round(performance.now() - t) }); }
    return out;
  },
});
