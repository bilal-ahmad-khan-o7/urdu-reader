# Stage 4: images

The extension can now read Urdu in images and videos. "Select area" is the main tool; right-clicking an image also works. The text of the test images is private and is not in this report.

## What stage 3a left out

| Question | Answer |
|---|---|
| How well are English words in mixed images read? | See the next table. Stage 3a scored only Urdu letters and missed a real fault: in lines that are mostly English, the words came out in the wrong order. This is fixed. |
| Memory with reader and translator loaded | 0.59 GB, at most 1.05 GB while loading. The translator alone needs almost the same (it peaks at about 1 GB), so both stay loaded. Both are freed after 5 idle minutes. |
| Time per whole picture | 1.3 s in the middle case, 3.2 s for the slowest of 21 real pictures, with nothing else running. The first use adds 1 to 2 s for loading. |

English words, after the fix, on 20 generated images and one real image that were not used for tuning:

| Images | English words wrong, area selected | Whole picture |
|---|---|---|
| Generated, plain background | 2 of 34 | 2 of 34 |
| Generated, over photos | 7 of 38 | 8 of 38 |
| Real | 1 of 10 | 0 of 10 |

In 3 of the 20 generated images (area selected) the Urdu word also stood in the wrong place in the line.

## Finding text in whole pictures

What changed: a closer second look around every find, wider when a line seems cut off, and a search for thin, light writing when nothing convincing was found. Everything was adjusted on 11 real tuning images, 25 generated ones, 12 mixed ones and 40 new generated captions over photos. The settings were committed before the scoring images were read.

The 62 real scoring images, wrong letters % / wrong words % (images with no wrong letter):

| | Stage 3a | Now |
|---|---|---|
| Nastaliq, whole picture | 12.7 / 15.5 (22 of 44) | 9.0 / 12.0 (24 of 44) |
| Naskh, whole picture | 9.7 / 24.6 (6 of 17) | 8.2 / 23.4 (7 of 17) |
| Pictures where at least half the caption was lost | 11 of 62 | 9 of 62 |
| Nastaliq, area selected | 1.3 / 4.3 (30 of 44) | the same |
| Naskh, area selected | 4.9 / 20.6 (8 of 17) | the same |

This is a small improvement, much smaller than on the 11 real tuning images, where wrong letters went from 6.3% to 0.3%. While writing the stage 3a report I had seen which scoring pictures failed and that they were light text over photos, so the idea for the second look is not fully independent of them. The settings are.

The 80 generated scoring images, whole picture: Naskh over photos went from 17.9 / 23.7 to 12.7 / 18.4, Nastaliq over photos from 1.9 / 9.0 to 1.7 / 8.0. Plain backgrounds did not change.

## Does it know when it is unsure?

Partly. A word is marked when the reader is not certain of a letter; words that are not in the word list need more certainty.

| | Misread words that get a mark | Correct words that get a mark |
|---|---|---|
| Tuning images (used to choose the limits) | 37 of 44 | 25 of 499 |
| Scoring images, area selected | 27 of 46 | 25 of 1161 |
| Scoring images, whole picture | 65 of 84 | 39 of 1093 |

So some mistakes look certain to the reader: 13 of the 162 pictures with a selected area had a mistake and no mark at all. For that reason the card always says that the text was read from a picture and should be checked.

- Lines that are too unclear are never shown as text, only under "Show skipped text", labelled as unclear.
- If more than 40% of the text is doubtful, no Roman Urdu or English appears until the user has confirmed the text.
- If nothing is found, the card says so and offers the area tool.

## The four original images

Run in the finished extension with the network blocked, both ways. The side-by-side with the full text was given to the project owner directly.

| Image | Right-click | Area selected |
|---|---|---|
| mountain.png | Text exact. Two correct words marked as doubtful. | One mistake without a mark: two words joined and misread. |
| name.png | Name right (Urdu letter forms instead of Arabic ones), username skipped | the same |
| ustaad.png | Text exact except one space before a colon | the same |
| van.png | Text exact | One English word misread, and marked |

The English is understandable but more literal than the wanted one. In van.png the single word for "joke" is still translated as "funny", as reported in stage 2.

The faint watermark in mountain.png was not found at all. It is not in the results, but it is not listed as skipped text either.

## Tests

- 28 combinations of page zoom (50% to 200%, and two-finger zoom) and Windows display scaling (100% to 200%): the cut-out matches the drawn box to within 2 screen pixels.
- The picture is requested within 4 ms of the shortcut, and Chrome delivers it 20 to 190 ms later. The tool then opens after about 60 ms in total, or up to a few seconds in a browser that has only just started.
- Moving pictures, strict security policies, page dialogs, images and frames from other websites, protected pages, a damaged installation, editing with Redo, skipped text, idle freeing, and a swapped-in stand-in reader.
- All browser tests run with every internet address blocked. The extension makes no requests.
- Not tested automatically: the real right-click menu and real shortcut keys (automation cannot press them, so the tests raise the same events), real videos on real websites, and the Mac.

## Permissions

None added. `storage` was removed because nothing uses it any more. Left: `activeTab`, `scripting`, `contextMenus`, `offscreen`.

## Training data of the text reader

Open when this report was written. What was decided later is in [before publishing](before-publishing.md).
