# Stage 2 report: English

**Result: IndicTrans2 is far better than opus, not slightly.** It is the translator in the extension. opus was removed from the project after this comparison; its results are kept here.

## Quality

Both models ran inside a Chrome extension page on the same 540 sentences, choosing the single most likely word at each step. BLEU and chrF are 0-100 scores for closeness to a reference translation; higher is better.

| Sentences | Who wrote and labelled them | IndicTrans2 BLEU / chrF | opus BLEU / chrF |
|---|---|---|---|
| 200 news and encyclopedia (FLORES-200 devtest) | Professional translators, for Meta | 34.9 / 61.4 | 8.6 / 34.4 |
| 300 everyday (Tatoeba) | Volunteers | 44.1 / 62.0 | 17.5 / 38.8 |
| 40 quotes and captions | Claude (an AI), before running either model | 43.7 / 65.8 | 13.0 / 37.5 |
| 20 English sentences with Urdu words | Claude (an AI) | 19 of 20 right | 11 of 20 right |

- Closer to the reference, out of 540: IndicTrans2 460, opus 44, about equal 36.
- The gap is not caused by shrinking opus. The original opus with its best settings (6 candidates) scored BLEU 9.8 on news and 21.6 on everyday sentences.
- The mixed count only checks that an accepted word appears. It counts opus's "Every QUESTIONS has an answer" as right.

### Keeping tuning and scoring apart

- Tuning used only `tests/fixtures/mixed-tuning.tsv` (12 sentences). Neither model was changed or trained.
- Scoring files were written first and each was scored once: `quotes-scoring.tsv`, `mixed-scoring.tsv`. News and everyday sentences were taken at fixed intervals.
- The brief's own sentences were seen during development, so they are examples, not scores.

### Weak points of the comparison

- The quotes were written and labelled by an AI and have not been checked by an Urdu speaker.
- Tatoeba sentences may be in opus's training data, which would favour opus.
- IndicTrans2's authors list FLORES among their datasets, so its news score may be a little flattering.

## Speed, memory and size

Three runs each in the built extension, on an AMD Ryzen 5 3400G, using 4 threads. Middle values.

| | IndicTrans2 | opus |
|---|---|---|
| First English after starting the translator | 2.0 s | 2.2 s |
| Quote or caption afterwards | 0.18 s | 0.09 s |
| Everyday sentence | 0.16 s | 0.07 s |
| News sentence | 0.38 s | 0.21 s |
| Memory after use | 745 MB | 543 MB |
| Highest memory, while loading | 1,033 MB | 868 MB |
| Extension on disk | 204 MB | 159 MB |

- IndicTrans2 zipped for the store: 170 MB.
- The files were probably already in Windows' file cache. An early test with the larger, unslimmed model once took 13 s to load, so the first use after a restart can be slower.
- The translator closes after 5 idle minutes to free its memory; the next use loads it again.

## Making IndicTrans2 smaller

`tools/slim-indictrans.py` cut it from 262 MB to 188 MB by removing vocabulary for scripts not supported yet and one repeated part. On 500 sentences the words were identical to the full model; one line differed by a space. Adding a language in another script means adding that script there and running it again.

## Checks

- Both models loaded and translated "یہ ایک کتاب ہے۔" as "It is a book." in the real extension with the network blocked.
- Roman Urdu was on screen while the translator was still loading, and stayed when a model file was deliberately missing.
- The translator receives the original Urdu, never the Roman spelling (unit test).
- 56 of 56 unit tests, 19 of 19 browser tests and the package check passed.

## Known failures

- A lone Urdu word inside an English sentence has no context, so the model can choose the wrong sense or word form: مذاق gave "funny" where "joke" was meant.
- "بڑے خواب" gave "big dream" instead of "big dreams".
- Idioms are translated literally or wrongly: "غلطی ماننے سے کوئی چھوٹا نہیں ہو جاتا" gave "No one is short of admitting to a mistake".
- "میں ٹھیک ہوں" gave "I'm right" in one sentence.
- Urdu does not mark he or she in many sentences; the model picks one, usually "he".
- Not tested automatically: Chrome's own right-click menu and the physical shortcut.
