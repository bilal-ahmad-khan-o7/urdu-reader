"""BLEU and chrF (0-100, higher is better) for each model and set."""
import json
import sacrebleu
d = json.load(open(".cache/results-merged.json", encoding="utf-8"))
sets = ["news", "everyday", "quotes"]

def refs(rows):
    most = max(len(r["refs"]) for r in rows)
    return [[r["refs"][k] if k < len(r["refs"]) else None for r in rows] for k in range(most)]

def bleu(hyp, rows): return sacrebleu.corpus_bleu(hyp, refs(rows)).score
def chrf(hyp, rows): return sacrebleu.corpus_chrf(hyp, refs(rows)).score

out = {}
for s in sets:
    idx = [i for i, r in enumerate(d["set"]) if r["set"] == s]
    rows = [d["set"][i] for i in idx]
    for m, hyps in d["models"].items():
        have = [hyps[i] if i < len(hyps) else None for i in idx]
        if any(h is None for h in have): continue
        out[f"{s}/{m}"] = [round(bleu(have, rows), 1), round(chrf(have, rows), 1)]
        print(f"{s:9}{len(rows):4} sentences  {m:20} BLEU {out[f'{s}/{m}'][0]:5}  chrF {out[f'{s}/{m}'][1]:5}")
json.dump(out, open(".cache/scores.json", "w"), indent=1)
