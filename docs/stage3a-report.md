# Stage 3a report: reading text in images

**Result: PG-OCR is clearly the best reader. It reads Nastaliq well enough that the Stage 3b training is not needed.** Two things remain open: what it was trained on is not documented, and finding a caption inside a whole picture still fails too often.

OCR means reading text from an image. Three readers were compared: Tesseract, PaddleOCR (PP-OCRv5) and PG-OCR, each with and without cleanup (making the text dark on a light background before reading).

**Added in stage 4:** this report scored only the Urdu letters, so it missed that the reader's words came out in the wrong order in lines that are mostly English. That is fixed; see the [stage 4 report](stage4-report.md).

## How to read the tables

Each cell shows **wrong letters % / wrong words % (images read with no wrong letter)**. Lower is better. It can pass 100% when a reader adds text that is not there.

- "Area": the text was marked first, as with "Select area". "Whole": the reader got the complete picture, as with a right-click. There, unrelated text elsewhere in the picture is not counted as a mistake.
- Only Urdu letters and spaces count. Punctuation, vowel marks and English do not. Arabic and Urdu forms of the same letter count as equal.
- Real images: each video or picture counts equally, so a video with many frames does not decide the result alone.

## Real images: text area marked

| Reader | Cleanup | Nastaliq | Naskh | Handwritten |
|---|---|---|---|---|
| PG-OCR | with | 1.3 / 4.3 (30 of 44) | 4.9 / 20.6 (8 of 17) | 4.5 / 25.0 (0 of 1) |
| PG-OCR | without | 41.2 / 58.8 (2 of 44) | 58.8 / 91.4 (0 of 17) | 63.6 / 100.0 (0 of 1) |
| PaddleOCR | with | 51.7 / 87.4 (0 of 44) | 26.0 / 74.4 (0 of 17) | 9.1 / 50.0 (0 of 1) |
| PaddleOCR | without | 47.2 / 87.0 (0 of 44) | 17.2 / 58.9 (0 of 17) | 13.6 / 75.0 (0 of 1) |
| Tesseract | with | 35.0 / 80.9 (0 of 44) | 91.2 / 136.3 (4 of 17) | 100.0 / 100.0 (0 of 1) |
| Tesseract | without | 42.3 / 81.5 (0 of 44) | 129.7 / 181.4 (1 of 17) | 100.0 / 100.0 (0 of 1) |

## Real images: whole picture

| Reader | Cleanup | Nastaliq | Naskh | Handwritten |
|---|---|---|---|---|
| PG-OCR | with | 12.7 / 15.5 (22 of 44) | 9.7 / 24.6 (6 of 17) | 9.1 / 50.0 (0 of 1) |
| PG-OCR | without | 47.2 / 58.8 (2 of 44) | 61.0 / 96.3 (0 of 17) | 50.0 / 100.0 (0 of 1) |
| PaddleOCR | with | 62.9 / 88.6 (0 of 44) | 37.9 / 64.7 (0 of 17) | 13.6 / 75.0 (0 of 1) |
| PaddleOCR | without | 61.0 / 92.2 (0 of 44) | 29.6 / 77.9 (0 of 17) | 9.1 / 50.0 (0 of 1) |
| Tesseract | with | 46.0 / 76.2 (0 of 44) | 32.7 / 50.5 (0 of 17) | 72.7 / 100.0 (0 of 1) |
| Tesseract | without | 47.9 / 78.9 (0 of 44) | 34.4 / 51.5 (1 of 17) | 68.2 / 100.0 (0 of 1) |

## Generated images: text area marked

| Reader | Cleanup | Nastaliq, plain | Nastaliq, over photos | Naskh, plain | Naskh, over photos |
|---|---|---|---|---|---|
| PG-OCR | with | 0.2 / 1.7 (15 of 16) | 1.4 / 7.0 (12 of 16) | 0.0 / 0.0 (24 of 24) | 0.9 / 4.6 (20 of 24) |
| PG-OCR | without | 1.3 / 5.2 (14 of 16) | 71.1 / 98.0 (0 of 16) | 4.4 / 9.0 (20 of 24) | 60.1 / 90.8 (0 of 24) |
| PaddleOCR | with | 62.7 / 93.1 (0 of 16) | 59.5 / 93.0 (0 of 16) | 15.9 / 50.3 (1 of 24) | 24.7 / 69.7 (0 of 24) |
| PaddleOCR | without | 55.5 / 91.4 (0 of 16) | 55.2 / 90.0 (0 of 16) | 13.7 / 42.6 (2 of 24) | 23.4 / 68.4 (0 of 24) |
| Tesseract | with | 37.7 / 69.0 (0 of 16) | 32.7 / 78.0 (0 of 16) | 11.5 / 14.2 (15 of 24) | 21.0 / 30.3 (13 of 24) |
| Tesseract | without | 22.3 / 62.1 (1 of 16) | 53.6 / 92.0 (0 of 16) | 12.6 / 14.2 (17 of 24) | 47.5 / 74.3 (4 of 24) |

## Generated images: whole picture

| Reader | Cleanup | Nastaliq, plain | Nastaliq, over photos | Naskh, plain | Naskh, over photos |
|---|---|---|---|---|---|
| PG-OCR | with | 0.9 / 4.3 (14 of 16) | 1.9 / 9.0 (12 of 16) | 0.2 / 0.6 (23 of 24) | 17.9 / 23.7 (16 of 24) |
| PG-OCR | without | 3.3 / 10.3 (10 of 16) | 79.6 / 99.0 (0 of 16) | 5.0 / 11.6 (20 of 24) | 74.2 / 94.7 (0 of 24) |
| PaddleOCR | with | 67.5 / 96.6 (0 of 16) | 60.9 / 92.0 (0 of 16) | 16.0 / 50.3 (1 of 24) | 40.0 / 71.1 (0 of 24) |
| PaddleOCR | without | 61.6 / 95.7 (0 of 16) | 67.1 / 96.0 (0 of 16) | 17.6 / 47.1 (2 of 24) | 38.0 / 67.8 (0 of 24) |
| Tesseract | with | 36.9 / 69.0 (0 of 16) | 64.5 / 93.0 (0 of 16) | 0.9 / 3.2 (20 of 24) | 67.7 / 92.8 (0 of 24) |
| Tesseract | without | 21.9 / 61.2 (0 of 16) | 62.8 / 91.0 (0 of 16) | 9.6 / 11.0 (18 of 24) | 62.2 / 86.8 (1 of 24) |

## What the numbers mean

- **Cleanup decides everything for PG-OCR.** It was made for dark text on light pages. Without cleanup it fails on light captions over photos.
- **Cleanup makes PaddleOCR slightly worse**, and it is poor at Nastaliq either way.
- **Tesseract is good on clean Naskh** (no mistakes on the 27-line screen text) but not on Nastaliq. Its real Naskh number is inflated by one mostly English image, where it invents Urdu. Without that image it is about 18% with cleanup.
- PaddleOCR often writes ه for ھ, which counts as a mistake. Forgiving that does not change the order of the readers.
- Counting every image equally instead of every video, PG-OCR has 2.8% wrong letters on marked Nastaliq and 17.4% on whole pictures.

### PG-OCR with cleanup, by source (wrong letters %)

| Source | Images | Area | Whole |
|---|---|---|---|
| English with one Arabic phrase | 1 | 12.5 | 12.5 |
| Clean screen text, 27 lines (Naskh) | 1 | 0.0 | 0.1 |
| Quote card (Nastaliq) | 1 | 0.0 | 0.0 |
| Train video captions (Nastaliq) | 24 | 4.4 | 19.5 |
| Garden video captions (Naskh) | 8 | 5.6 | 24.4 |
| Evening video captions, thin Naskh | 7 | 1.4 | 1.9 |
| Yellow video captions (Nastaliq) | 12 | 1.5 | 41.5 |
| Parking video captions (Nastaliq) | 6 | 0.6 | 2.5 |
| Quote card (Nastaliq) | 1 | 0.0 | 0.0 |
| Hand-drawn sign | 1 | 4.5 | 9.1 |

### Where PG-OCR fails

- **Whole pictures:** in 11 of 62 at least half the caption was missing, and in 7 of those nothing was found. All 11 are white or yellow captions straight over a photo; 5 come from the yellow-caption video and 3 are a single word. Size alone does not explain it: the missed captions are not smaller than the ones it found. With the area marked, no image lost half its caption.
- It joins or splits words (چار سو as چارسو) and mixes similar letters (گلہ as کلہ, مینے as بینے, جہالت as جمالت).
- Sometimes it adds a line of nonsense when a marked area holds more than the caption.
- Weakest reading, apart from added nonsense: a seven-word garden caption with 5 wrong letters.
- It read the English in the mixed image almost perfectly (one apostrophe lost), but that is one image.

All readings side by side: `private/stage3a-readings.md` (kept out of git, because it holds text from personal images).

## Speed, memory and size

Three runs each in a Chrome extension page, one reader at a time, using 4 threads. Middle values.

| | PG-OCR | PaddleOCR | Tesseract |
|---|---|---|---|
| First marked area, including loading | 1.5 s | 1.1 s | 0.53 s |
| Marked area afterwards | 0.43 s | 0.28 s | 0.11 s |
| Whole picture | 1.4 s | 1.2 s | 0.65 s |
| Extra memory after use | 386 MB | 358 MB | 102 MB |
| Model files | 31 MB | 16 MB | 8 MB |

PG-OCR and PaddleOCR use ONNX Runtime, which the extension already contains. With PG-OCR the extension would grow from 204 MB to about 235 MB.

## Right-to-left order

PaddleOCR and PG-OCR both return Urdu reversed (اخبار came out as رابخا). This was checked against known lines and corrected before scoring, keeping English and numbers the right way round. Tesseract returns the normal order.

## Licences

| Item | Licence | Note |
|---|---|---|
| PG-OCR reader and line finder | Apache-2.0 | **Training data not described** |
| PaddleOCR models | Apache-2.0 | |
| Tesseract, tesseract.js, Urdu data | Apache-2.0 | |
| Fonts for generated images | OFL 1.1 | Testing only |
| 10 background photos | CC0 | Testing only |
| Sentences for generated images (Tatoeba) | CC BY 2.0 FR | Testing only |

**PG-OCR's training data:** its model page, shared files, notice and discussion pages do not say what it was trained on. The licence allows free use and distribution, so nothing found blocks publishing. The risk is that the author trained on material they had no right to use, which cannot be ruled out from public information. Asking the author would be the way to settle it.

## Keeping tuning and scoring apart

- The split was committed before any reader ran: 11 real images for tuning, 62 for scoring (44 Nastaliq, 17 Naskh, 1 handwritten). Frames of one video are never on both sides, and no caption is.
- Two images were added by the user during the work, before any reader had run on a scoring image. They went to the scoring side.
- Settings were committed before scoring, and were not changed afterwards.
- 105 generated images: 25 for tuning, 80 for scoring, with different sentences and photos.
- One image is left out: the second line of the calligraphy could not be read with certainty.

## Weak points of this comparison

- **The correct text was typed by Claude (an AI) and has not been checked.** Please check it: `private/image-text-to-check.md` (kept out of git).
- The 62 images come from only 10 sources, and the Nastaliq ones from only 5. Many are frames of the same video, and 47 captions are different. One poem appears in both a video and the screen text.
- More settings were tried for PG-OCR than for the other two, because it was ahead from the start. The gap is too large for that to explain it.
- PG-OCR's line finder is used for PaddleOCR too, because PaddleOCR scored better with it on the tuning images.
- PG-OCR's author also uses a word list to correct readings. That was not tested here.

## Recommendation

1. Use PG-OCR with cleanup and its own line finder.
2. Skip Stage 3b (training).
3. In Stage 4, make "Select area" easy to reach, and offer it when a right-click finds little or no text.
