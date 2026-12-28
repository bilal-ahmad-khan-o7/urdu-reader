# Before publishing

Stage 5 prepared everything the store asks for. Nothing has been uploaded. Testing on your own computer is always fine.

## Open: do not upload until these are settled

1. **What was PG-OCR trained on?** The text reader ([pg-ocr-urdu-v1](https://huggingface.co/loay/pg-ocr-urdu-v1)) and its line finder ([pg-ocr-shared-v1](https://huggingface.co/loay/pg-ocr-shared-v1)) are published under Apache-2.0, which allows free distribution. Their pages do not say what they were trained on. If the training material did not allow this use, the licence on the model might not hold.
   - 28 December 2026: the author told the project owner that they may use it. That confirms the licence, but does not say what the training data was. The author's public pages, checked the same day, do not say it either.
   - Still to ask: which data, for both files (the reader and the line finder), and under which licences.
   - A private or unlisted release counts as passing the files on too, so it has to wait as well.
   - If the answer is good, keep it (a link or the message) and add it to the notices. Then run `npm run package` again.
   - If the answer is bad or never comes, swap the reader. Only `src/ocr/pg.ts`, `src/ocr/files.json`, one line in `src/ocr/reader.ts` and the notices are specific to it. The runner-up in the [comparison](stage3a-report.md) was clearly worse, so a swap would probably mean training our own (stage 3b).
2. **A public address for the privacy policy.** The store requires one. Put [privacy-policy.html](store/privacy-policy.html) on a page of your own.
3. **Name and e-mail in the git history.** Only matters if this repository is published. Every commit carries the author's name and e-mail address. Decide first whether that is fine.

## What only the project owner can do

1. [Register as a developer](https://developer.chrome.com/docs/webstore/register). There is a one-time fee. Google advises a new e-mail address just for this, because the address cannot be changed later.
2. Choose a publisher name and verify a contact address. **Both are shown publicly** on the extension's store page.
3. Run `npm run package`, upload the ZIP file from `release/`, and fill in the tabs with the text from [dashboard.md](store/dashboard.md).
4. Submit for review. It usually takes a few days, and up to a few weeks. By default the extension goes public right after the review. To choose the moment yourself, untick that box when submitting.

## Ready

| What | Where |
|---|---|
| Icons, 16 to 128 pixels | `src/icons/` (drawn by `tools/make-icons.mjs`) |
| Privacy policy | [privacy-policy.html](store/privacy-policy.html) |
| Store text, reasons for the permissions, privacy answers, test steps | [dashboard.md](store/dashboard.md) |
| Five screenshots and the small tile | `docs/store/` (made by `tools/store/`) |
| Package | `release/urdu-reader-1.0.0.zip`, 197 MB (limit: 2 GB). Not in git; made by `npm run package` |

For an update, raise the version in `src/manifest.json` and `package.json`. The package check stops if they differ.
