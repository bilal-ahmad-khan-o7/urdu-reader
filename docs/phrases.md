# Fixed Arabic and Islamic expressions

The list is `src/languages/ur/phrases.json`. Spaces, short-vowel marks, hamza, and Arabic or Urdu letter forms do not matter when matching. The longest phrase wins. Roman spellings and meanings were written by Claude (an AI) and need your check.

| # | Phrase | Roman Urdu | English | Requested |
|---|---|---|---|---|
| 1 | کن فیا کن | Kun faya kun | Be, and it is. | yes |
| 2 | کن فیکون | Kun fayakun | Be, and it is. | yes |
| 3 | السلام علیکم | Assalam o alaikum | Peace be upon you. | yes |
| 4 | وعلیکم السلام | Walaikum assalam | And peace be upon you too. | yes |
| 5 | بسم اللہ | Bismillah | In the name of Allah. | yes |
| 6 | بسم اللہ الرحمن الرحیم | Bismillah ir-Rahman ir-Raheem | In the name of Allah, the Most Gracious, the Most Merciful. | yes |
| 7 | ان شاء اللہ | Inshallah | If Allah wills. | yes |
| 8 | ما شاء اللہ | Mashallah | As Allah has willed. | yes |
| 9 | الحمد للہ | Alhamdulillah | All praise is for Allah. | yes |
| 10 | سبحان اللہ | Subhanallah | Glory be to Allah. | yes |
| 11 | اللہ اکبر | Allahu Akbar | Allah is the greatest. | yes |
| 12 | جزاک اللہ | Jazakallah | May Allah reward you. | yes |
| 13 | استغفر اللہ | Astaghfirullah | I seek forgiveness from Allah. | yes |
| 14 | لا الہ الا اللہ | La ilaha illallah | There is no god but Allah. | yes |
| 15 | انا للہ وانا الیہ راجعون | Inna lillahi wa inna ilaihi rajioon | Indeed, we belong to Allah, and indeed, to Him we will return. | yes |
| 16 | السلام علیکم ورحمۃ اللہ | Assalam o alaikum wa rahmatullah | Peace and the mercy of Allah be upon you. | added |
| 17 | السلام علیکم ورحمۃ اللہ وبرکاتہ | Assalam o alaikum wa rahmatullahi wa barakatuh | Peace, the mercy of Allah and His blessings be upon you. | added |
| 18 | وعلیکم السلام ورحمۃ اللہ وبرکاتہ | Walaikum assalam wa rahmatullahi wa barakatuh | And peace, the mercy of Allah and His blessings be upon you too. | added |
| 19 | جزاک اللہ خیر | Jazakallah khair | May Allah reward you with good. | added |
| 20 | لا الہ الا اللہ محمد رسول اللہ | La ilaha illallah Muhammadur Rasulullah | There is no god but Allah; Muhammad is the Messenger of Allah. | added |
| 21 | لا حول ولا قوۃ الا باللہ | La hawla wa la quwwata illa billah | There is no power and no strength except through Allah. | added |
| 22 | صلی اللہ علیہ وسلم | sallallahu alaihi wasallam | May Allah's blessings and peace be upon him. | added |
| 23 | صلی اللہ علیہ وآلہ وسلم | sallallahu alaihi wa aalihi wasallam | May Allah's blessings and peace be upon him and his family. | added |
| 24 | علیہ السلام | alaihis salam | Peace be upon him. | added |
| 25 | رضی اللہ عنہ | razi Allahu anhu | May Allah be pleased with him. | added |
| 26 | رحمۃ اللہ علیہ | rahmatullah alaih | May Allah's mercy be upon him. | added |
| 27 | اللہ حافظ | Allah Hafiz | May Allah protect you. | added |

Also matched as misspellings or variants: اسلام علیکم، السلام و علیکم، اسلام و علیکم، وعلیکم اسلام، بسم اللہ الرحمان الرحیم، الحمد اللہ، السلام علیکم ورحمت اللہ، السلام علیکم ورحمت اللہ وبرکاتہ، وعلیکم السلام ورحمت اللہ وبرکاتہ، جزاک اللہ خیرا، رحمت اللہ علیہ.

## Inside a longer sentence

The Roman spelling is always fixed. The English depends on where the phrase stands:

- **At the start of a sentence** its fixed meaning is used, and only the rest is translated. Most phrases become a sentence of their own; بسم اللہ, ان شاء اللہ and ما شاء اللہ are joined with a comma. Blessings on a person (numbers 22 to 26) never do this.
- **When the sentence is about the phrase**, as in "اللہ اکبر کے نعرے" (chants of Allahu Akbar) or "بسم اللہ پڑھو" (say Bismillah), the whole sentence goes to the translator. This is decided by the next word: کا, کی, کے, سے, کہنا, پڑھنا, لکھنا and similar.
- **In the middle or at the end** the whole sentence goes to the translator.

Sentences and verdicts below are by Claude (an AI).

### New sentences, for scoring only

Written before the rule existed, and not used to adjust it. Before: 8 good, 4 partly right, 8 wrong. After: 16 good, 2 partly right, 2 wrong.

The phrase opens the sentence:

| Sentence | Before | After |
|---|---|---|
| السلام علیکم! کیا حال ہے؟ | Hello! How's the situation? (good) | Peace be upon you! How's the situation? (good) |
| وعلیکم السلام بھائی، سب خیریت ہے۔ | Ulaikum Aslam Bhai, all is well. (wrong) | And peace be upon you too. Brother, all is well. (good) |
| انشاءاللہ اگلے سال ہم حج پر جائیں گے۔ | Inshallah, next year we will go for Hajj. (good) | If Allah wills, next year we will go for Hajj. (good) |
| ان شاء اللہ سب ٹھیک ہو جائے گا | Allah will be all right (wrong) | If Allah wills, everything will be alright (good) |
| ماشاءاللہ، کتنا پیارا بچہ ہے! | Oh my god, what a lovely baby! (partly) | As Allah has willed, what a lovely child! (good) |
| ما شاء اللہ احمد نے پہلی پوزیشن حاصل کی ہے۔ | Ma 'shallah Ahmed has secured the first position. (partly) | As Allah has willed, Ahmed has secured the first position. (good) |
| الحمد للہ ہمارا نیا گھر مکمل ہو گیا ہے۔ | Alhamdulillah, our new house is complete. (good) | All praise is for Allah. Our new home is complete. (good) |
| سبحان اللہ! آج کی صبح بہت حسین ہے۔ | Oh, my God! It is very beautiful this morning. (partly) | Glory be to Allah! It is very beautiful this morning. (good) |
| جزاک اللہ خیر، آپ کا تحفہ بہت پسند آیا۔ | Good luck, I really liked your gift. (wrong) | May Allah reward you with good. I really liked your gift. (good) |
| استغفر اللہ لوگ کتنا جھوٹ بولتے ہیں۔ | Thank God people lie so much. (wrong) | I seek forgiveness from Allah. How many lies people tell. (good) |
| انا للہ وانا الیہ راجعون۔ ہمارے استاد کا انتقال ہو گیا۔ | Annallah Wana Elijah Rajoon. Our teacher is dead. (wrong) | Indeed, we belong to Allah, and indeed, to Him we will return. Our teacher is dead. (good) |
| بسم اللہ، کھانا شروع کریں۔ | Bismillah, start eating. (good) | In the name of Allah, start with the food. (partly) |
| اللہ حافظ، اپنا خیال رکھنا۔ | By Allah, take care of yourself. (wrong) | May Allah protect you. Take care of yourself. (good) |

The phrase is only talked about, so nothing should change:

| Sentence | Before | After |
|---|---|---|
| اللہ اکبر کے نعروں سے مسجد گونج اٹھی۔ | The mosque reverberated with the slogans of Allahu Akbar. (good) | the same (good) |
| السلام علیکم کہنا اچھی عادت ہے۔ | Saying ' As-Salām ' is a good habit. (partly) | the same (partly) |
| بسم اللہ پڑھ کر کھانا شروع کرو۔ | Start eating by reading Bismillah. (good) | the same (good) |
| کن فیکون کا مطلب کیا ہے؟ | What does the word phakon mean? (wrong) | the same (wrong) |
| سبحان اللہ لکھنے کا صحیح طریقہ یہ ہے۔ | This is the correct way to write Subhan Allah. (good) | the same (good) |
| "ان شاء اللہ" ایک عربی جملہ ہے۔ | "In Sha 'Allah" is an Arabic phrase. (good) | the same (good) |
| الحمدللہ ہر حال میں کہنا چاہیے۔ | Allah should say in every case. (wrong) | All praise is for Allah. It should be said in every case. (wrong) |

The last one is a miss: words stand between the phrase and کہنا, so the rule takes it for someone saying Alhamdulillah. It was wrong before too.

### The first 20 sentences

These gave the idea for the rule, so they are not a fair score. Before: 7 good, 6 partly right, 7 wrong. After: 15 good, 3 partly right, 2 wrong.

| Sentence | Before | After |
|---|---|---|
| جب وہ کن فیا کن کہتا ہے تو سب کچھ ہو جاتا ہے۔ | When he says something, everything is done. (wrong) | the same (wrong) |
| میں کن فیکون پر یقین رکھتا ہوں۔ | I believe in kin phakon. (wrong) | the same (wrong) |
| السلام علیکم، آپ کیسے ہیں؟ | Hello, how are you? (good) | Peace be upon you. How are you? (good) |
| اس نے سب کو السلام علیکم کہا۔ | He said ' As-Salam ' to everyone. (partly) | the same (partly) |
| وعلیکم السلام، میں ٹھیک ہوں۔ | Hello, I'm all right. (partly) | And peace be upon you too. I'm alright. (good) |
| کھانے سے پہلے بسم اللہ پڑھو۔ | Read Bismillah before eating. (good) | the same (good) |
| ہر کام بسم اللہ الرحمن الرحیم سے شروع کرو۔ | Start everything with Bismillah-ur-Rehman. (partly) | the same (partly) |
| ان شاء اللہ ہم کل ملیں گے۔ | By God, we will meet tomorrow. (wrong) | If Allah wills, we will meet tomorrow. (good) |
| میں کل انشاءاللہ لاہور جاؤں گا۔ | I will go to Lahore tomorrow, Inshallah. (good) | the same (good) |
| ماشاءاللہ آپ کی بیٹی بہت پیاری ہے۔ | Ma 'am, your daughter is so cute. (wrong) | As Allah has willed, your daughter is very sweet. (good) |
| الحمدللہ میں اب بالکل ٹھیک ہوں۔ | By God, I am perfectly fine now. (wrong) | All praise is for Allah. I am now perfectly fine. (good) |
| سبحان اللہ، کیا خوبصورت منظر ہے! | Oh my goodness, what a beautiful sight! (partly) | Glory be to Allah. And what a beautiful sight! (good) |
| لوگ اللہ اکبر کے نعرے لگا رہے تھے۔ | People were chanting Allahu Akbar. (good) | the same (good) |
| جزاک اللہ، آپ نے میری بہت مدد کی۔ | Thank God, you helped me a lot. (wrong) | May Allah reward you. You have helped me a lot. (good) |
| استغفراللہ، یہ کتنی بری بات ہے۔ | O my God, how bad is this. (partly) | I seek forgiveness from Allah. How bad is that. (good) |
| اس کی زبان پر لا الہ الا اللہ تھا۔ | There was a la ilaha illa Allah on his tongue. (good) | the same (good) |
| انا للہ وانا الیہ راجعون، میرے دادا انتقال کر گئے۔ | Annallah Wana Elijah Rajoon, my grandfather passed away. (wrong) | Indeed, we belong to Allah, and indeed, to Him we will return. My grandfather died. (good) |
| اچھا بھائی، اللہ حافظ، کل ملتے ہیں۔ | Good brother, Allahu Hafiz, see you tomorrow. (good) | the same (good) |
| نبی کریم صلی اللہ علیہ وسلم نے فرمایا کہ مسکرانا صدقہ ہے۔ | The Prophet (peace be upon him) said: "Smiling is charity." (good) | the same (good) |
| حضرت عمر رضی اللہ عنہ دوسرے خلیفہ تھے۔ | Hazrat Umar was the second caliph. (partly) | the same (partly) |

In 14,624 lines of ordinary text the rule applied four times, always to a real greeting.
