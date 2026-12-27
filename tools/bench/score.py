"""BLEU and chrF (0-100, higher is better) for each model and set, with the uncertainty of the difference."""
import json, random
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
    a, b = d["models"].get("it2slim"), d["models"].get("opus")
    if a and b and all(i < len(a) and i < len(b) and a[i] is not None and b[i] is not None for i in idx):
        rng, diffs, wins = random.Random(1), [], [0, 0, 0]
        for i in idx:
            x, y = (sacrebleu.sentence_chrf(h[i], d["set"][i]["refs"]).score for h in (a, b))
            wins[0 if x > y + 1 else 1 if y > x + 1 else 2] += 1
        for _ in range(200):
            pick = [rng.choice(idx) for _ in idx]; r = [d["set"][i] for i in pick]
            diffs.append(chrf([a[i] for i in pick], r) - chrf([b[i] for i in pick], r))
        diffs.sort()
        print(f"          IndicTrans2 minus opus, chrF: between {diffs[5]:.1f} and {diffs[194]:.1f} (95% range); closer to the reference: IndicTrans2 {wins[0]}, opus {wins[1]}, about equal {wins[2]}")
json.dump(out, open("docs/stage2-scores.json", "w"), indent=1)
