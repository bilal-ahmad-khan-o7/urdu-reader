# Third-party notices

None of the items below blocks free public distribution.

## Shipped inside the extension

### Dakshina dataset (Urdu word list and romanized sentences)
- Source: https://github.com/google-research-datasets/dakshina, version 1.0, Google LLC
- Paper: Roark et al., "Processing South Asian Languages Written in the Latin Script: the Dakshina Dataset", LREC 2020
- Licence: CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/
- Changes made: Urdu letters were normalized, the most common Roman spelling was chosen for each word, and spelling counts from 80% of the romanized sentences were added.
- The resulting file, `words.json`, is therefore also offered under CC BY-SA 4.0. In the built extension it is included in `background.js`. This "share-alike" condition covers the word list, not the extension's own code.

### Wikidata (names list)
- Source: https://www.wikidata.org, Urdu and English labels of people from Pakistan
- Licence: CC0 1.0 (public domain), https://creativecommons.org/publicdomain/zero/1.0/
- Used for `names.json`.

## Used only for testing, not shipped

| Item | Licence |
|---|---|
| FLORES-200 evaluation sentences, Meta | CC BY-SA 4.0 |
| Tatoeba sentences (`tests/fixtures/context-tatoeba.tsv` holds 119 of them), https://tatoeba.org contributors | CC BY 2.0 FR |

## Development tools, not shipped

| Tool | Licence |
|---|---|
| TypeScript | Apache-2.0 |
| esbuild | MIT |
| Vitest | MIT |
| Playwright | Apache-2.0 |
| @types/chrome | MIT |
