# What to enter in the Chrome Web Store dashboard

In the order of the dashboard's tabs. Copy the text in the boxes as it is.

What has to be ready first is in [before publishing](../before-publishing.md).

## Package

Upload `release/urdu-reader-1.0.0.zip`. Create it with `npm run package`. The name, the short summary and the icon come from this file.

- Name: Urdu to Roman Urdu and English
- Summary: Turns Urdu text, on pages and in images, into Roman Urdu and English. Works offline on your computer.

## Store listing

**Description**

```text
Understand the Urdu you come across on the web, even if you cannot read the script. Choose a text, an image or a video caption, and see it in Roman letters and in English.

Everything happens on your own computer. There is no account and no server, and it works without internet once it is installed.

HOW TO USE IT
• Text: select it, then press Alt+U, or right-click and choose "Show in Roman Urdu and English".
• Captions in images and videos: press Alt+A or click "Select area" in the toolbar menu. The page is frozen, and you drag a box around the caption.
• A whole image: right-click it and choose "Read the Urdu text in this image".

WHAT YOU GET
• The Roman version first, the English after it, each with a Copy button.
• Text from a picture appears in a box where you can correct it. Press Redo to update the results.
• Words the reader is unsure of are marked.
• English words in a mixed text stay as they are.
• Usernames and small watermarks are left out. One click shows them.

GOOD TO KNOW
• Drawing a box is more reliable than reading a whole image. White captions straight over bright or busy photos are the hardest: they are often missed or marked as unclear.
• The reader does not notice all of its own mistakes, so compare the text with the picture.
• The script does not show short vowels. The Roman spelling of rare words and names is therefore sometimes a guess.
• The English is a machine translation. Idioms and poetry often come out too literally.
• The models are part of the extension. It is a download of about 200 MB and uses up to about 1 GB of memory while it works. The memory is freed after five minutes without use.
• Chrome does not let extensions work inside some pages, such as its settings and the Web Store. There, "Select area" opens in a separate window.

PRIVACY
The extension reads a page only when you ask it to, and only in the tab you are looking at. Nothing is saved and nothing is sent anywhere.

It is free and has no advertising. The open models and data it uses are listed, with their licences, in the extension's files.
```

| Field | Enter |
|---|---|
| Category | Tools |
| Language | English |
| Store icon | `src/icons/128.png` |
| Screenshots (1280 x 800) | the five files in `docs/store/screenshots/`, in the order of their numbers |
| Small promo tile (440 x 280) | `docs/store/tile-440x280.png` |
| Homepage URL (optional) | https://github.com/bilal-ahmad-khan-o7/urdu-reader |
| Support URL (optional) | https://github.com/bilal-ahmad-khan-o7/urdu-reader/issues |
| Marquee tile, video, official URL | leave empty (optional) |
| Mature content | No |

The screenshots show real output of the extension. The sentences were written for them, and the photos are CC0 (free of rights). They show clear captions on calm backgrounds. Two earlier tries with white text over city lights and over waves were not readable for the extension, which is why the description warns about this. In picture 3 one word is misread and marked.

## Privacy

**Single purpose**

```text
Shows Urdu text that the user chooses, as selected text or inside an image, in Roman Urdu and in English.
```

**Reason for activeTab**

```text
Gives access to the current tab only, and only after the user clicks the toolbar button, presses a shortcut or chooses a menu item of this extension. It is used to read the text the user selected, to copy the image the user right-clicked, or to take a picture of the visible part of the tab in which the user then draws a box around the text. The result is shown on the same page. No access to any website is requested in advance.
```

**Reason for scripting**

```text
Used together with activeTab, after the user's action, to run the extension's own bundled scripts in the current tab. They read the selected text or the right-clicked image, let the user draw a box, and show the result card. No other code is ever run.
```

**Reason for contextMenus**

```text
Adds three items to the right-click menu: one for selected text, one for images, and one that starts drawing a box around text on a page or video.
```

**Reason for offscreen**

```text
The text reader and the translation model are WebAssembly files inside the package that need background threads (reason WORKERS). A service worker cannot start these. They run in one hidden extension page, so that the user's page stays responsive. The page closes after five minutes without use, which frees its memory.
```

**Remote code:** choose "No, I am not using remote code". If a reason is asked:

```text
All JavaScript, WebAssembly and model files are in the package. The security policy limits the extension's pages to connections to the package itself ("connect-src 'self'"). "wasm-unsafe-eval" is only there to run the bundled WebAssembly file.
```

**Data usage**

- Tick **Website content**. Nothing leaves the computer, but the store's rules say that data handled only on the computer must be disclosed too ([FAQ, question 3](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)).
- Leave the other kinds of data empty. The extension does not look for them.
- Tick all three statements below the list (no sale to others, no use for other purposes, no use for credit decisions). All three are true.

**Privacy policy:** enter <https://bilal-ahmad-khan-o7.github.io/urdu-reader/store/privacy-policy.html>

## Distribution

- Payment: free
- Visibility: Public. "Private" is good for a first try with a few testers. It has the same rules and the same review, and it also counts as passing the files on.
- Regions: all

## Test instructions (optional)

```text
No account is needed.
1. Open https://ur.wikipedia.org. Select a sentence and press Alt+U. A card shows the sentence in Roman letters, and a few seconds later in English.
2. On the same page press Alt+A. The page is frozen. Drag a box around a line of text. The card shows the text that was read, in Roman letters and in English.
3. Right-click an image that contains Urdu text and choose "Read the Urdu text in this image".
The first use takes a few seconds longer because the models are loaded from the package. The extension makes no network requests.
```
