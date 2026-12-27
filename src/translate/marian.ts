// Runs opus-mt (Marian) with the same one-best decoding as IndicTrans2.
import { Tokenizer } from '@huggingface/tokenizers';
import { ort } from './runtime.ts';
import type { ReadFile, Translator } from './types.ts';

const PAD = 62_024, END = 0, WORDS = 62_025, LAYERS = 6, HEADS = 8, WIDTH = 64;

export async function loadMarian(read: ReadFile): Promise<Translator> {
  const tokenizer = new Tokenizer(JSON.parse(new TextDecoder().decode(await read('tokenizer.json'))), {});
  const encoder = await ort.InferenceSession.create(await read('encoder_model.onnx'));
  const decoder = await ort.InferenceSession.create(await read('decoder_model_merged.onnx'));
  const ints = (v: number[]) => new ort.Tensor('int64', BigInt64Array.from(v, BigInt), [1, v.length]);
  return {
    async translate(sentence) {
      const ids = tokenizer.encode(sentence).ids;
      const mask = ints(ids.map(() => 1));
      const { last_hidden_state: hidden } = await encoder.run({ input_ids: ints(ids), attention_mask: mask });
      const past: Record<string, ort.Tensor> = {};
      for (let l = 0; l < LAYERS; l++) for (const p of ['decoder', 'encoder']) for (const k of ['key', 'value']) past[`past_key_values.${l}.${p}.${k}`] = new ort.Tensor('float32', new Float32Array(0), [1, HEADS, 0, WIDTH]);
      const output: number[] = [];
      let token = PAD;
      while (output.length < Math.min(250, ids.length * 3 + 10)) {
        const r = await decoder.run({ input_ids: ints([token]), encoder_attention_mask: mask, encoder_hidden_states: hidden!, use_cache_branch: new ort.Tensor('bool', [output.length > 0], [1]), ...past });
        const logits = r.logits!.data as Float32Array;
        const from = logits.length - WORDS;
        token = 0;
        for (let i = 1; i < WORDS; i++) if (i !== PAD && logits[from + i]! > logits[from + token]!) token = i;
        if (token === END) break;
        output.push(token);
        for (const name of decoder.outputNames) if (name.startsWith('present') && (output.length === 1 || name.includes('decoder'))) past[name.replace('present', 'past_key_values')] = r[name]!;
      }
      return tokenizer.decode(output, { skip_special_tokens: true });
    },
  };
}
