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

### IndicTrans2 (translation model)
- Source: https://github.com/AI4Bharat/IndicTrans2, model `indictrans2-indic-en-dist-200M`, AI4Bharat
- Paper: Gala et al., "IndicTrans2: Towards High-Quality and Accessible Machine Translation Models for all 22 Scheduled Indian Languages", TMLR 2023
- Licence: MIT, copyright (c) AI4Bharat (text below)
- 8-bit ONNX version by the Hugging Face user hari31416, MIT, https://huggingface.co/hari31416/indictrans2-indic-en-dist-200M-ONNX-int8, revision a7ecdc0ba73148c6e1d051ca372332471d8aff4f
- Changes made: vocabulary for scripts other than Arabic and Latin was removed, and a repeated part of the decoder was dropped (`tools/slim-indictrans.py`).
- Its authors list the training data as CC0 and CC BY 4.0. They also say they do not own the web text that data was collected from, as is usual for such models.
- The original page on Hugging Face asks visitors to log in before downloading. The licence stated there is still MIT.

### ONNX Runtime Web
- Source: https://github.com/microsoft/onnxruntime
- Licence: MIT, copyright (c) Microsoft Corporation (text below). Its own third-party notices: https://github.com/microsoft/onnxruntime/blob/main/ThirdPartyNotices.txt

### Hugging Face tokenizers (JavaScript)
- Source: https://github.com/huggingface/tokenizers.js
- Licence: Apache-2.0, included as `LICENSE-APACHE-2.0.txt`. Not modified.

### opus-mt-ur-en (only in the alternative build, `dist-opus/`)
- Source: https://huggingface.co/Helsinki-NLP/opus-mt-ur-en, revision 1425fec421641ff8b064596e77d42a2450d684c2, Language Technology Research Group, University of Helsinki
- Licence: Apache-2.0
- Changes made: converted to 8-bit ONNX (`tools/convert-opus.py`).

### MIT licence text

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Used only for testing, not shipped

| Item | Licence |
|---|---|
| FLORES-200 evaluation sentences, Meta | CC BY-SA 4.0 |
| Tatoeba sentences and their English translations (`tests/fixtures/context-tatoeba.tsv` holds 119 of them), https://tatoeba.org contributors | CC BY 2.0 FR |

## Development tools, not shipped

| Tool | Licence |
|---|---|
| TypeScript | Apache-2.0 |
| esbuild | MIT |
| Vitest | MIT |
| Playwright | Apache-2.0 |
| @types/chrome | MIT |
| PyTorch (model conversion) | BSD-3-Clause |
| Transformers, Optimum (model conversion) | Apache-2.0 |
| ONNX, SentencePiece, sacreBLEU (conversion and scoring) | Apache-2.0 |
