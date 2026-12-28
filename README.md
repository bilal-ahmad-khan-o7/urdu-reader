# Urdu to Roman Urdu and English

A Chrome extension that works offline. It turns Urdu into Roman Urdu and English: selected text, images, and any area of the screen you draw a box around (also in videos).

Nothing you select is saved or sent anywhere: see the [privacy policy](https://bilal-ahmad-khan-o7.github.io/urdu-reader/store/privacy-policy.html).

| Command | What it does |
|---|---|
| `npm install` | Installs the development tools |
| `npm run data` | Downloads the source data and rebuilds the word lists (optional; they are included) |
| `npm run models` | Downloads the translation model (262 MB) and the text reader (31 MB) and prepares them. Needed once before building; requires [uv](https://docs.astral.sh/uv/) |
| `npm run build` | Creates `dist/`, the folder Chrome loads |
| `npm test` | Unit tests |
| `npm run test:browser` | Tests the built extension in a real browser (see below) |
| `npm run evaluate` | Accuracy and coverage scores (needs `npm run data`) |
| `npm run check:package` | Checks permissions, remote code, icons, stray files and notices |
| `npm run package` | Builds, checks, and writes the ZIP file for the Chrome Web Store to `release/` |

The test browser (about 690 MB) is kept on this drive. In PowerShell, run `$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.cache\browsers"` first, and once `npx playwright install chromium --no-shell`.

To run the browser tests on the unpacked ZIP file instead of `dist/`, set `BUILD` to its folder. To make the store pictures again, run `npx playwright test -c tools/store`.

To add a language, create `src/languages/<code>/` with a `LanguagePack` (see `src/core/types.ts`) and add it to `src/core/registry.ts`.

How the models were chosen is in the reports for [translation](docs/stage2-report.md) and [reading images](docs/stage3a-report.md). The reader is easy to swap: see `src/ocr/reader.ts`. What is left to do before publishing is in [before publishing](docs/before-publishing.md).

The [300 most common words](docs/common-words.md) and the [fixed expressions](docs/phrases.md) are listed for review.

See [known limits](docs/known-limits.md) and the [third-party notices](THIRD_PARTY_NOTICES.md).

## Licence

The code and documents of this project are free to use under the [MIT licence](LICENSE). These parts belong to others or keep their own licence:

| Part | Licence |
|---|---|
| `src/languages/ur/data/words.json` and `docs/common-words.md`, made from the Dakshina dataset | CC BY-SA 4.0 |
| `src/languages/ur/data/names.json`, made from Wikidata | CC0 1.0 |
| Tatoeba sentences in `tests/fixtures/context-tatoeba.tsv` and `docs/stage2-side-by-side.md` | CC BY 2.0 FR |
| The steps and settings in `src/ocr/pg.ts` that follow the PG-OCR program | Apache-2.0 |
| The files in `licences/` | those of their authors |
| The models, which are downloaded and are not in this repository | MIT (IndicTrans2) and Apache-2.0 (PG-OCR) |

Sources and credits are in the [third-party notices](THIRD_PARTY_NOTICES.md). A built extension contains the models and the word list, so whoever passes it on must keep those notices with it.
