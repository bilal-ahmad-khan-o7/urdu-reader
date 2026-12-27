# Stage 1 report: selected text to Roman Urdu

Full numbers: `docs/stage1-scores.json`. Recreate with `npm run evaluate`.

## Coverage on normal Urdu text (not from Dakshina)

| Text | Words | Found in word list | Needed letter rules | Rest |
|---|---|---|---|---|
| FLORES-200: news, travel, encyclopedia | 27,378 | 94.5% | 4.7% | 0.8% |
| Tatoeba: everyday sentences | 10,626 | 96.4% | 3.2% | 0.4% |

"Rest" is words spelled by a fix, a neighbour rule or a related listed word although not in the list themselves.

## Accuracy on held-out Dakshina data

| Test | Result |
|---|---|
| Sentence words spelled the way at least one Dakshina writer spells them (21,030 words) | 95.3% |
| Sentence words spelled exactly like that sentence's writer | 70.3% |
| Words missing from our list: guess matches a writer (1,604 words) | 55.4% |
| Same words: wrong letters | 11.3% |

Roman Urdu has no official spelling, so the 70.3% mostly reflects ordinary variation. The 95.3% is lenient: it cannot notice a valid spelling with the wrong meaning ("is" for "us").

## Context words

| Word | Everyday sentences, labelled by hand | Without rules | Dakshina (encyclopedia style) | Without rules |
|---|---|---|---|---|
| اس / اسے | 34 of 42 | 17 of 42 | 69.6% / 55.6% | **78.6%** / 51.1% |
| میں | 42 of 42 | 19 of 42 | not scored | |
| کیا | 40 of 42 | 5 of 42 | 97.2% | 97.2% |

- For اس the rules help everyday text but **hurt encyclopedia-style text**. This was a deliberate choice for quotes and social posts.
- The samples are small, and the labels are Claude's, not a native speaker's. کیا scored 39 on the first run; one rule was added after seeing the mistakes.

## The four sentences from the brief

All match, allowing small spelling differences. These words needed help:
- ایک, خوبصورت: the list's spelling was "aik", "khoobsoorat"; a fix gives "ek", "khoobsurat".
- وضو: missing from the list; letter rules gave "wazo", a fix gives "wuzu".
- اس: "us" comes from the neighbour rule.

## Bugs found by the tests and fixed
- The English section showed the word "undefined".
- Buttons could not be clicked while the page had its own dialog open.
- Spacing cleanup changed an English web address.
- Long selections were slow (785 ms, now 15 ms for 19,600 characters).

## Not tested automatically
The native right-click menu and the physical keyboard shortcut cannot be pressed by the test browser. The code behind them is tested; the clicks need a manual check.
