# Urdu to Roman Urdu and English

A Chrome extension that works offline. So far: selected Urdu text to Roman Urdu and English.

| Command | What it does |
|---|---|
| `npm install` | Installs the development tools |
| `npm run data` | Downloads the source data and rebuilds the word lists (optional; they are included) |
| `npm run models` | Downloads the translation model (262 MB) and prepares it. Needed once before building; requires [uv](https://docs.astral.sh/uv/) |
| `npm run build` | Creates `dist/`, the folder Chrome loads |
| `npm test` | Unit tests |
| `npm run test:browser` | Tests the built extension in a real browser (see below) |
| `npm run evaluate` | Accuracy and coverage scores (needs `npm run data`) |
| `npm run check:package` | Checks permissions, remote code, stray files and notices |

The test browser (about 690 MB) is kept on this drive. In PowerShell, run `$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.cache\browsers"` first, and once `npx playwright install chromium --no-shell`.

To add a language, create `src/languages/<code>/` with a `LanguagePack` (see `src/core/types.ts`) and add it to `src/core/registry.ts`.

How the translation model was chosen is in the [stage 2 report](docs/stage2-report.md).

The [300 most common words](docs/common-words.md) and the [fixed expressions](docs/phrases.md) are listed for review.

See [known limits](docs/known-limits.md) and the [third-party notices](THIRD_PARTY_NOTICES.md).
