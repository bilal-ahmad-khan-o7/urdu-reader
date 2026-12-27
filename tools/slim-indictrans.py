"""Slims the 8-bit IndicTrans2 model without changing its output for the scripts we keep.

1. Drops vocabulary rows that only occur in scripts we do not support yet.
2. Replaces the separate first-step decoder (a near copy) with the small part that is really needed.
To add a language, add its script to SCRIPTS and its tag to TAGS, then run this again.
"""
import json, sys
from pathlib import Path
import numpy as np
import onnx
from onnx import numpy_helper
from onnx.utils import Extractor

SCRIPTS = [(0x20, 0x24F), (0x600, 0x6FF), (0x750, 0x77F), (0x2000, 0x20CF), (0x2581, 0x2581)]  # Latin, Arabic script, punctuation
TAGS = {"urd_Arab", "eng_Latn"}
SOURCE_ROWS = 122_706

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)

# --- source vocabulary
tok = json.loads((src / "tokenizer_src.json").read_text(encoding="utf-8"))
special = {t["content"] for t in tok["added_tokens"]}
other_tags = {w for w, i in tok["model"]["vocab"].items() if len(w) == 8 and w[3] == "_" and w[:3].islower() and w[4].isupper()} - TAGS
keep = lambda w: w in special or (w not in other_tags and all(any(a <= ord(c) <= b for a, b in SCRIPTS) for c in w))
vocab = sorted(((i, w) for w, i in tok["model"]["vocab"].items() if keep(w)))
rows = [i for i, _ in vocab if i < SOURCE_ROWS]
new_id = {w: k for k, (_, w) in enumerate(vocab)}  # pieces without a row keep ids past the end and become "unknown"
assert [i for i, _ in vocab[:4]] == [0, 1, 2, 3]
pair = lambda m: m if isinstance(m, list) else m.split(" ")
tok["model"]["vocab"] = new_id
tok["model"]["merges"] = [m for m in tok["model"]["merges"] if all(p in new_id for p in (*pair(m), "".join(pair(m))))]
tok["added_tokens"] = [{**t, "id": new_id[t["content"]]} for t in tok["added_tokens"]]
(out / "source.json").write_text(json.dumps(tok, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

# --- target pieces: decoding only needs a list
tgt = json.loads((src / "tokenizer_tgt.json").read_text(encoding="utf-8"))["model"]["vocab"]
pieces = [""] * 32_296
for w, i in tgt.items():
    if i < len(pieces): pieces[i] = w
(out / "target.json").write_text(json.dumps({"sourceRows": len(rows), "pieces": pieces}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

# --- encoder
enc = onnx.load(src / "encoder_model.onnx")
for t in enc.graph.initializer:
    if list(t.dims)[:1] == [SOURCE_ROWS]:
        t.CopyFrom(numpy_helper.from_array(numpy_helper.to_array(t)[np.array(rows)], t.name))
onnx.save(enc, out / "encoder.onnx")

# --- decoder: one main part, plus the projections of the encoder result it needs once per sentence
dec = onnx.load(src / "decoder_model.onnx")
names = [o.name for o in dec.graph.output if ".encoder." in o.name]
# The projections only use the rest of the decoder to look up the batch size; copy that from the input instead (0 = same).
dec.graph.initializer.append(numpy_helper.from_array(np.array([0, -1, 8, 64], dtype=np.int64), "bridge_shape"))
made_by = {o: n for n in dec.graph.node for o in n.output}
for name in names:
    reshape = made_by[made_by[name].input[0]]
    assert reshape.op_type == "Reshape"
    reshape.input[1] = "bridge_shape"
onnx.save(Extractor(dec).extract_model(["encoder_hidden_states"], names), out / "bridge.onnx")
onnx.save(onnx.load(src / "decoder_with_past_model.onnx"), out / "decoder.onnx")
print("vocabulary rows", SOURCE_ROWS, "->", len(rows), "| outputs", len(names), names[:2])
print({f.name: round(f.stat().st_size / 1e6, 1) for f in sorted(out.iterdir())}, "total MB", round(sum(f.stat().st_size for f in out.iterdir()) / 1e6, 1))
