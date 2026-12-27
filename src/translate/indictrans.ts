// Runs AI4Bharat's IndicTrans2 (Indic to English) model, slimmed by tools/slim-indictrans.py.
import { Tokenizer } from '@huggingface/tokenizers';
import { ort } from './runtime.ts';
import type { ReadFile, Translator } from './types.ts';

const START = 2, END = 2, UNKNOWN = 3;
const LAYERS = 18, HEADS = 8, WIDTH = 64;
const MAX_INPUT = 250; // the model was trained on at most 256 pieces

type Tensors = Record<string, ort.Tensor>;

/** `sourceTag` is the model's own name for the language, such as "urd_Arab". */
export async function loadIndicTrans(read: ReadFile, sourceTag: string, progress: (done: number) => void = () => {}): Promise<Translator> {
  const json = async (name: string) => JSON.parse(new TextDecoder().decode(await read(name)));
  const tokenizer = new Tokenizer(await json('source.json'), {});
  const { sourceRows, pieces } = (await json('target.json')) as { sourceRows: number; pieces: string[] };
  progress(0.15);
  // One after the other, so that only one file's temporary copy is in memory at a time.
  const encoder = await ort.InferenceSession.create(await read('encoder.onnx'));
  progress(0.5);
  const bridge = await ort.InferenceSession.create(await read('bridge.onnx'));
  const decoder = await ort.InferenceSession.create(await read('decoder.onnx'));
  progress(1);
  const ints = (values: number[]) => new ort.Tensor('int64', BigInt64Array.from(values, BigInt), [1, values.length]);
  const asPast = (name: string) => name.replace('present', 'past_key_values');

  return {
    async translate(sentence) {
      let ids = tokenizer.encode(`${sourceTag} eng_Latn ${sentence}`).ids.map((id) => (id < sourceRows ? id : UNKNOWN));
      if (ids.length > MAX_INPUT) ids = [...ids.slice(0, MAX_INPUT - 1), END];
      const mask = ints(ids.map(() => 1));
      const { last_hidden_state: hidden } = await encoder.run({ input_ids: ints(ids), attention_mask: mask });

      // What the decoder remembers: the source sentence (fixed) and the words written so far (growing).
      const memory: Tensors = {};
      for (const [name, tensor] of Object.entries(await bridge.run({ encoder_hidden_states: hidden! }))) memory[asPast(name)] = tensor;
      for (let l = 0; l < LAYERS; l++) for (const part of ['key', 'value']) memory[`past_key_values.${l}.decoder.${part}`] = new ort.Tensor('float32', new Float32Array(0), [1, HEADS, 0, WIDTH]);

      const output: number[] = [];
      const limit = Math.min(MAX_INPUT, ids.length * 3 + 10);
      let token = START;
      while (output.length < limit) {
        const result = await decoder.run({ input_ids: ints([token]), encoder_attention_mask: mask, ...memory });
        const logits = result.logits!.data as Float32Array;
        const from = logits.length - pieces.length;
        token = 0;
        for (let i = 1; i < pieces.length; i++) if (logits[from + i]! > logits[from + token]!) token = i;
        if (token === END) break;
        output.push(token);
        for (const [name, tensor] of Object.entries(result)) if (name.includes('.decoder.')) memory[asPast(name)] = tensor;
      }
      return output.filter((id) => id > UNKNOWN).map((id) => pieces[id]).join('').replaceAll('\u2581', ' ').trim();
    },
  };
}
