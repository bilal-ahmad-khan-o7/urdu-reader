# Known limits

Words with a dotted underline in the popup have another reading; click them, or press Tab and then Enter, to switch. The choice is not remembered, and does not change the English. The words are listed in `src/languages/ur/readings.ts`.

## Words that depend on context

| Word | Readings | What the extension does | Still wrong when |
|---|---|---|---|
| اس, اسے | is / us, ise / usay | "us" before نے, or when a person was mentioned earlier. In short text, "us" before کا, کی, کو and similar words. Otherwise "is". | A short text is about a thing: "اس کا سائز" gives "us ka size". A written zer or pesh always decides. |
| ان | in / un | "un", except before a few words such as دنوں | "in" is meant without such a word |
| کیا | kya / kiya | Uses neighbours, نے and the question mark | "تم کیا کرتے ہو؟" gives "kiya" |
| میں | main / mein | "main" at the start of a clause or after words like کہ | "I" comes later in the clause |
| کل | kal / kul | "kul" before words like آبادی and تعداد | Other uses of "total" |
| ملک | mulk / malik | "malik" next to a name | The surname stands alone |
| دور | daur / door | "door" near verbs of moving or keeping away | Less common phrases |

Not handled, so the most common spelling is always used: عالم (aalim / aalam), بنا (bana / bina), علم (ilm / alam), مہر (meher / mohar), بس (bas / bus), سر (sar / sir / sur), پل (pul / pal), سو (sau / so), کن (kun / kin), بن (bin / ban), and "و" between words (always "wa", never the poetic "o").

## English

- Idioms and poetry are often translated too literally.
- A single Urdu word inside English is translated without its context: مذاق becomes "funny" where "joke" is meant.
- Urdu often does not say whether a person is he or she. The model guesses.
- If a sentence that is mostly Urdu loses one of its English words in translation, only its Urdu parts are translated, and the word order can be unnatural.
- Sentences over 60 words are cut into parts.
- The translator uses about 0.6 GB of memory, and about 1 GB while loading. It closes after 5 idle minutes.

## Text in images

Measured in the [stage 4 report](stage4-report.md).

- Reading is much more reliable when you select the area than when the whole image is read. On whole pictures the caption was half or fully missed in 9 of 62 test images, mostly thin white or yellow text straight over a photo. Thick white letters over bright or busy parts (city lights, waves) can fail too, even with a selected area. The card then says that the text is unclear or not readable.
- The reader marks words it is unsure of, but not every mistake: on test images about 4 in 10 misread words in a selected area had no mark. Always compare the text with the picture.
- Lost spaces are the most common mistake that goes unmarked (two words become one).
- In lines that are half Urdu and half English, the word order is sometimes wrong.
- Handwriting has only been tested on one image.
- A faint watermark can be missed completely. Then it is not in the text, but it is not listed under "Show skipped text" either.
- A short lowercase name with a dot, an underscore or a number is taken for a username and skipped. "Show skipped text" brings it back.
- An image from another website is read from the picture of the page, so only its visible part, and as large as it is on screen.
- Images inside a frame from another website cannot be read by right-clicking. The area tool opens instead.
- Some paid video services show black in any screenshot. The area tool sees the same black.
- In the first seconds after Chrome starts, the frozen picture can take a few seconds to appear. It still shows the moment you pressed the shortcut.
- With the reader and the translator loaded, the hidden page uses about 0.6 GB of memory, and up to 1.05 GB while loading.

## Other limits

- Words missing from the list are spelled by letter rules. Urdu does not write short vowels, so roughly half of these guesses differ from how people write them. Foreign names and English loanwords suffer most (پرنٹرز, کیٹالن).
- Fixed Arabic expressions are read as a whole ([list](phrases.md)). At the start of a sentence their fixed English meaning is used. In the middle or at the end the English comes from the translator and can be wrong: کن فیکون becomes "kin phakon". If a sentence begins with a phrase but only talks about it, with other words in between (الحمدللہ ہر حال میں کہنا چاہیے), it is misread as someone saying it. A person named انشاء اللہ خان is read as "Inshallah Khan".
- Names inside a sentence are not capitalized.
- A full name is recognised only if every word is among about 1,000 listed names.
- With the keyboard shortcut, text in an embedded frame from another website cannot be read. Right-clicking the selection works.
- Add corrections to `src/languages/ur/fixes.json`. They override everything else.
