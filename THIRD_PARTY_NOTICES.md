# Third-party notices

The licences below all allow free public distribution.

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

### IndicTrans2 (translation model)
- Source: https://github.com/AI4Bharat/IndicTrans2, model `indictrans2-indic-en-dist-200M`, AI4Bharat
- Paper: Gala et al., "IndicTrans2: Towards High-Quality and Accessible Machine Translation Models for all 22 Scheduled Indian Languages", TMLR 2023
- Licence: MIT, copyright (c) AI4Bharat (text below)
- 8-bit ONNX version by the Hugging Face user hari31416, MIT, https://huggingface.co/hari31416/indictrans2-indic-en-dist-200M-ONNX-int8, revision a7ecdc0ba73148c6e1d051ca372332471d8aff4f
- Changes made: vocabulary for scripts other than Arabic and Latin was removed, and a repeated part of the decoder was dropped (`tools/slim-indictrans.py`).
- Its authors list the training data as CC0 and CC BY 4.0. They also say they do not own the web text that data was collected from, as is usual for such models.
- The original page on Hugging Face asks visitors to log in before downloading. The licence stated there is still MIT.

### PG-OCR Urdu v1 and its shared line finder (text in images)
- Source: https://huggingface.co/loay/pg-ocr-urdu-v1, revision 375e323777f24ea68a5d2b34d09d40b7fdcd8318, and https://huggingface.co/loay/pg-ocr-shared-v1, revision c426844914311563b95d18ebf27262caaa5ffdb0
- Licence: Apache-2.0, copyright 2026 loay, included as `LICENSE-APACHE-2.0.txt`. The files are not modified; `model_int8.onnx` and `det_dbnet_v2.onnx` were renamed to `reader.onnx` and `finder.onnx`.
- The credits file that comes with the line finder is included as `pg-ocr-NOTICE.txt`, as the licence asks.
- Their pages do not describe the training data.

### ONNX Runtime Web
- Source: https://github.com/microsoft/onnxruntime
- Licence: MIT, copyright (c) Microsoft Corporation (text below). The licences of the parts it is made of are included as `onnxruntime-ThirdPartyNotices.txt` (from release 1.32.0).

### Hugging Face tokenizers (JavaScript)
- Source: https://github.com/huggingface/tokenizers.js
- Licence: Apache-2.0, included as `LICENSE-APACHE-2.0.txt`. Not modified.

### Icon
- The letter ٹ was drawn with the font Noto Nastaliq Urdu (OFL 1.1). The font itself is not included.

### MIT licence text

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Used only for testing, not shipped

| Item | Licence |
|---|---|
| FLORES-200 evaluation sentences, Meta | CC BY-SA 4.0 |
| Tatoeba sentences and their English translations (`tests/fixtures/context-tatoeba.tsv` holds 119 of them), https://tatoeba.org contributors | CC BY 2.0 FR |
| PaddleOCR PP-OCRv5 Arabic reader and line finder, PaddlePaddle (Stage 3a comparison) | Apache-2.0 |
| Tesseract Urdu and English data; tesseract.js and its core (Stage 3a comparison) | Apache-2.0 (repackaged data: MIT) |
| Fonts Noto Nastaliq Urdu, Gulzar, Noto Naskh Arabic, Amiri, Scheherazade New (generated test images) | OFL 1.1 |
| 10 background photos (generated test images, store screenshots), listed in `tools/ocr/photos.lock.json` | CC0 1.0 |

## Development tools, not shipped

| Tool | Licence |
|---|---|
| TypeScript | Apache-2.0 |
| esbuild | MIT |
| Vitest | MIT |
| Playwright | Apache-2.0 |
| @types/chrome | MIT |
| ONNX, sacreBLEU (model preparation and scoring) | Apache-2.0 |
| NumPy (model preparation) | BSD-3-Clause |
