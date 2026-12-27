# To settle before publishing

Nothing here stops testing on your own computer.

## Open

1. **What was PG-OCR trained on?** The text reader ([pg-ocr-urdu-v1](https://huggingface.co/loay/pg-ocr-urdu-v1)) and its line finder ([pg-ocr-shared-v1](https://huggingface.co/loay/pg-ocr-shared-v1)) are published under Apache-2.0, which allows free distribution. Their pages do not say what they were trained on. If the training material did not allow this use, the licence on the model might not hold.
   - The project owner is asking the author.
   - Do not publish with this reader until there is an answer that is good enough.
   - If the answer is bad or never comes, swap the reader. Only `src/ocr/pg.ts`, `src/ocr/files.json`, one line in `src/ocr/reader.ts` and the notices are specific to it. The runner-up in the [comparison](stage3a-report.md) was clearly worse, so a swap would probably mean training our own (stage 3b).
2. **Name and e-mail in the git history.** Every commit carries the author's name and e-mail address. They become public if this repository is ever published. Decide first whether that is fine.

## For stage 5

- Icons, privacy policy, store text and the reason for each permission.
- Check the store's name rules and the final package size.
