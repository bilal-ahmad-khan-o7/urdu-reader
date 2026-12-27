"""Converts Helsinki-NLP/opus-mt-ur-en to 8-bit ONNX for the browser. Used for the Stage 2 comparison."""
import json, shutil, sys
from pathlib import Path
import sentencepiece
from onnxruntime.quantization import QuantType, quantize_dynamic
from optimum.exporters.onnx import main_export

src, out = Path(sys.argv[1]), Path(sys.argv[2])
full = out.parent / (out.name + "-fp32")
if not (full / "decoder_model_merged.onnx").exists():
    main_export(str(src), output=full, task="text2text-generation-with-past", no_post_process=False)
out.mkdir(exist_ok=True)
for name in ("encoder_model", "decoder_model_merged"):
    quantize_dynamic(full / f"{name}.onnx", out / f"{name}.onnx", weight_type=QuantType.QInt8, per_channel=False,
                     extra_options={"EnableSubgraph": True, "MatMulConstBOnly": True})

# Tokenizer in the format the browser library reads: pieces from both languages in one table.
vocab = json.loads((src / "vocab.json").read_text(encoding="utf-8"))
score = {}
for f in ("source.spm", "target.spm"):
    sp = sentencepiece.SentencePieceProcessor(model_file=str(src / f))
    for i in range(sp.get_piece_size()):
        score[sp.id_to_piece(i)] = max(score.get(sp.id_to_piece(i), -100), sp.get_score(i))
special = ["</s>", "<unk>", "<pad>"]
(out / "tokenizer.json").write_text(json.dumps({
    "version": "1.0", "truncation": None, "padding": None,
    "added_tokens": [dict(id=vocab[x], special=True, content=x, single_word=False, lstrip=False, rstrip=False, normalized=False) for x in special],
    "normalizer": {"type": "NFKC"},
    "pre_tokenizer": {"type": "Sequence", "pretokenizers": [{"type": "WhitespaceSplit"}, {"type": "Metaspace", "replacement": "\u2581", "add_prefix_space": True, "prepend_scheme": "always"}]},
    "post_processor": {"type": "TemplateProcessing", "single": [{"Sequence": {"id": "A", "type_id": 0}}, {"SpecialToken": {"id": "</s>", "type_id": 0}}], "pair": [],
                       "special_tokens": {"</s>": {"id": "</s>", "ids": [vocab["</s>"]], "tokens": ["</s>"]}}},
    "decoder": {"type": "Metaspace", "replacement": "\u2581", "add_prefix_space": True, "prepend_scheme": "always"},
    "model": {"type": "Unigram", "unk_id": vocab["<unk>"], "vocab": [[k, 0.0 if k in special else score.get(k, -100)] for k in sorted(vocab, key=vocab.get)]},
}, ensure_ascii=False), encoding="utf-8")
print({f.name: round(f.stat().st_size / 1e6, 1) for f in out.iterdir()})
