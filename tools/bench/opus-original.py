"""The original, uncompressed opus model with its official settings: its best possible result."""
import json, sys, torch
from transformers import MarianMTModel, MarianTokenizer
torch.set_num_threads(3)
src = ".cache/models/opus-src"
tok, model = MarianTokenizer.from_pretrained(src), MarianMTModel.from_pretrained(src).eval()
texts = [x["ur"] for x in json.load(open(".cache/testset.json", encoding="utf-8"))]
order = sorted(range(len(texts)), key=lambda i: len(texts[i]))
for beams in (1, 6):
    out = [""] * len(texts)
    with torch.no_grad():
        for k in range(0, len(order), 25):
            idx = order[k:k + 25]
            ids = model.generate(**tok([texts[i] for i in idx], return_tensors="pt", padding=True, truncation=True), num_beams=beams, max_length=250)
            for i, t in zip(idx, tok.batch_decode(ids, skip_special_tokens=True)): out[i] = t
    json.dump([dict(i=i, text=t) for i, t in enumerate(out)], open(f".cache/results/original-opus-beam{beams}.0.json", "w", encoding="utf-8"), ensure_ascii=False)
    print("beams", beams, "done", flush=True)
probe = ["کیا آپ کل لاہور جا رہے ہیں؟", "مذاق", "تعلیمی زوال", "وضاحت"]
print(tok.batch_decode(model.generate(**tok(probe, return_tensors="pt", padding=True), num_beams=6), skip_special_tokens=True))
