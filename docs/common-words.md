# The 300 most common Urdu words

Please check the **52 marked words** first; they are repeated at the top. To change one, add it to `words` in `src/languages/ur/fixes.json`, or tell me.

- **Order:** average frequency in Wikipedia sentences (Dakshina), news and travel text (FLORES-200) and everyday sentences (Tatoeba). Words found in only one of them, or almost only in one, are left out.
- **Percentages:** how many people in the Dakshina data wrote the word that way. Everything in the "runner-up" column is the most common spelling we do *not* use.
- **Two spellings with "/"** are different readings of one word, which can be switched in the popup.
- **⚠ marks** were set by simple counting ("more people write", "nearly a tie") and by Claude (an AI) reading through the list. Nothing was changed because of them.
- The list is made by `node tools/common-words.mjs`. Spellings come from Dakshina, CC BY-SA 4.0, so this table has the same licence.

## Marked for review

| # | Urdu | Ours | Runner-up | Why |
|---|---|---|---|---|
| 14 | ایک | ek (36%) | aik (63%) | more people write "aik" |
| 16 | وہ | wo (62%) | woh (35%) | wo or woh: your choice of style |
| 19 | یہ | ye (79%) | yeh (19%) | ye or yeh: your choice of style |
| 24 | ہوں | hoon (25%) | hon (60%) | more people write "hon" |
| 28 | بہت | bahut (89%) | bohat (2%) | bahut, bohat or bohot: your choice of style |
| 37 | زیادہ | zyada (49%) | ziyada (42%) | nearly a tie |
| 41 | کچھ | kuchh (55%) | kuch (42%) | "kuch" is the usual everyday spelling |
| 54 | ہم | hum (53%) | ham (44%) | nearly a tie |
| 58 | ء | ad (50%) | iswi (25%) | the sign after a year: 1947ء becomes "1947ad" |
| 74 | والے | waale (53%) | wale (29%) | does not match والا (wala) |
| 88 | جا | ja (50%) | jaa (50%) | nearly a tie |
| 102 | جائے | jaaye (45%) | jaye (48%) | more people write "jaye" |
| 118 | شروع | shuroo (59%) | shuru (37%) | "shuru" is the usual everyday spelling |
| 122 | والی | waali (43%) | wali (42%) | does not match والا (wala); nearly a tie |
| 132 | تمام | tamaam (55%) | tamam (45%) | nearly a tie |
| 136 | خیال | khayaal (43%) | khayal (47%) | more people write "khayal" |
| 142 | دونوں | donon (54%) | dono (44%) | nearly a tie |
| 144 | بڑا | bada (76%) | bara (20%) | ڑ as d (bada) or r (bara): your choice of style for all such words |
| 152 | بڑی | badi (71%) | bari (23%) | ڑ as d or r, see بڑا |
| 162 | کریں | karen (47%) | karein (40%) | nearly a tie |
| 165 | گاڑی | gaadi (50%) | gari (25%) | ڑ as d or r, see بڑا |
| 167 | پانی | paani (53%) | pani (45%) | nearly a tie |
| 171 | پہلی | pahli (44%) | pehli (51%) | does not match پہلے (pehle); more people write "pehli" |
| 182 | ہمیں | humein (10%) | hamein (58%) | more people write "hamein" |
| 184 | کئی | kai (37%) | kayi (58%) | more people write "kayi" |
| 185 | تقریبا | taqriban (31%) | taqreeban (31%) | nearly a tie |
| 188 | بڑے | bade (87%) | barray (7%) | ڑ as d or r, see بڑا |
| 190 | جانا | jana (45%) | jaana (43%) | does not match جاتا (jaata) and جانے (jaane); nearly a tie |
| 210 | اچھا | achcha (33%) | acha (20%) | "acha" or "accha" is common, and اچھی is written "achi" here |
| 214 | کار | kaar (51%) | car (22%) | "car" when it is the vehicle, "kaar" in words like کار آمد |
| 215 | عمر | umar (66%) | umr (18%) | "umar" is also the name; age is often "umr" |
| 216 | باہر | baahar (50%) | bahar (43%) | nearly a tie |
| 218 | بچے | bachche (58%) | bachay (15%) | "bache" or "bachay" is common |
| 220 | جانب | janib (46%) | jaanib (51%) | more people write "jaanib" |
| 243 | معلوم | maloom (38%) | maaloom (32%) | nearly a tie |
| 251 | دوبارہ | dobarah (37%) | dobara (39%) | more people write "dobara" |
| 253 | اے | a (40%) | aye (23%) | "ae" when calling someone, "a" as the English letter |
| 254 | قابل | qabil (27%) | qaabil (24%) | nearly a tie |
| 255 | چین | china (46%) | cheen (23%) | "china" is the country; "chain" means peace, "cheen" is also used |
| 256 | قائم | qaim (28%) | qaayim (26%) | nearly a tie |
| 259 | تاہم | taham (54%) | taaham (45%) | nearly a tie |
| 261 | امریکی | americi (57%) | amriki (20%) | looks wrong; "amriki" or "american" |
| 263 | رہتا | rahta (56%) | rehta (37%) | "rehta" is common, like kehte for کہتے |
| 265 | اچھی | achi (28%) | achhi (24%) | does not match اچھا (achcha); nearly a tie |
| 267 | بچوں | bachchon (66%) | bachon (22%) | "bachon" is common |
| 271 | تعداد | tadaad (37%) | taadaad (30%) | nearly a tie |
| 273 | ڈاکٹر | dr (60%) | doctor (37%) | an abbreviation; "doctor" may be better |
| 282 | تعلیم | taaleem (32%) | taleem (30%) | your brief wrote "taleemi"; nearly a tie |
| 283 | ابو | abu (76%) | abbu (9%) | "abu" in names, "abbu" for father |
| 285 | جواب | jawaab (41%) | jawab (43%) | more people write "jawab" |
| 291 | اوپر | ooper (33%) | oopar (30%) | nearly a tie |
| 293 | انتظار | intazar (18%) | intezar (21%) | more people write "intezar" |

## Full list

| # | Urdu | Ours | Runner-up | |
|---|---|---|---|---|
| 1 | ہے | hai (75%) | he (25%) |  |
| 2 | میں | main / mein (99%) | men (0%) |  |
| 3 | کے | ke (99%) | ki (0%) |  |
| 4 | کی | ki (64%) | kee (35%) |  |
| 5 | سے | se (100%) | e (0%) |  |
| 6 | اور | aur (100%) | awr (0%) |  |
| 7 | کو | ko (99%) | kw (0%) |  |
| 8 | اس | is / us (99%) | iss (0%) |  |
| 9 | کا | ka (99%) | kaa (0%) |  |
| 10 | ہیں | hain (74%) | hen (25%) |  |
| 11 | نے | ne (85%) | ney (12%) |  |
| 12 | پر | par (75%) | per (23%) |  |
| 13 | نہیں | nahin (56%) | nahi (42%) |  |
| 14 | ایک | ek (36%) | aik (63%) | ⚠ |
| 15 | کہ | ke (64%) | ki (33%) |  |
| 16 | وہ | wo (62%) | woh (35%) | ⚠ |
| 17 | کیا | kya / kiya (97%) | kaya (1%) |  |
| 18 | ہو | ho (99%) | hu (0%) |  |
| 19 | یہ | ye (79%) | yeh (19%) | ⚠ |
| 20 | آپ | aap (100%) | ap (0%) |  |
| 21 | تھا | tha (99%) | the (0%) |  |
| 22 | کر | kar (99%) | ker (0%) |  |
| 23 | بھی | bhi (99%) | bahi (0%) |  |
| 24 | ہوں | hoon (25%) | hon (60%) | ⚠ |
| 25 | ان | in / un (97%) | an (1%) |  |
| 26 | جو | jo (99%) | ju (1%) |  |
| 27 | گیا | gaya (98%) | gayaa (0%) |  |
| 28 | بہت | bahut (89%) | bohat (2%) | ⚠ |
| 29 | تم | tum (94%) | tam (3%) |  |
| 30 | کرنے | karne (99%) | karnay (1%) |  |
| 31 | یا | ya (98%) | yaa (1%) |  |
| 32 | تھے | the (82%) | they (17%) |  |
| 33 | اپنے | apne (97%) | apnay (1%) |  |
| 34 | رہا | raha (94%) | riha (5%) |  |
| 35 | تو | to (95%) | tu (3%) |  |
| 36 | لیے | liye (99%) | liay (0%) |  |
| 37 | زیادہ | zyada (49%) | ziyada (42%) | ⚠ |
| 38 | اپنی | apni (98%) | apnee (1%) |  |
| 39 | تھی | thi (95%) | thee (4%) |  |
| 40 | بعد | baad (98%) | bad (0%) |  |
| 41 | کچھ | kuchh (55%) | kuch (42%) | ⚠ |
| 42 | ساتھ | saath (74%) | sath (26%) |  |
| 43 | تک | tak (97%) | tuk (1%) |  |
| 44 | ہی | hi (97%) | he (1%) |  |
| 45 | جس | jis (98%) | jas (1%) |  |
| 46 | کسی | kisi (96%) | kasi (1%) |  |
| 47 | دیا | diya (95%) | dia (1%) |  |
| 48 | طور | taur (94%) | tor (3%) |  |
| 49 | کرتے | karte (97%) | kartay (1%) |  |
| 50 | اسے | ise / usay (58%) | use (33%) |  |
| 51 | رہے | rahe (88%) | rahay (10%) |  |
| 52 | جاتا | jaata (60%) | jata (40%) |  |
| 53 | کرنا | karna (94%) | karnaa (4%) |  |
| 54 | ہم | hum (53%) | ham (44%) | ⚠ |
| 55 | ہوئے | huye (59%) | huwe (22%) |  |
| 56 | نہ | na (80%) | nah (18%) |  |
| 57 | سب | sab (94%) | sub (4%) |  |
| 58 | ء | ad (50%) | iswi (25%) | ⚠ |
| 59 | ہوا | hua (53%) | huwa (40%) |  |
| 60 | گا | ga (96%) | gaa (3%) |  |
| 61 | دو | do (99%) | du (1%) |  |
| 62 | و | wa (76%) | o (21%) |  |
| 63 | وقت | waqt (98%) | waqat (1%) |  |
| 64 | کوئی | koi (97%) | koe (1%) |  |
| 65 | ہوتا | hota (98%) | hotaa (1%) |  |
| 66 | گئی | gayi (80%) | gai (12%) |  |
| 67 | جب | jab (99%) | jub (1%) |  |
| 68 | گئے | gaye (92%) | gay (5%) |  |
| 69 | کام | kaam (82%) | kam (14%) |  |
| 70 | سال | saal (91%) | sal (5%) |  |
| 71 | سکتے | sakte (78%) | satke (9%) |  |
| 72 | پہلے | pehle (48%) | pahle (28%) |  |
| 73 | لئے | liye (71%) | laye (7%) |  |
| 74 | والے | waale (53%) | wale (29%) | ⚠ |
| 75 | ہونے | hone (81%) | honay (18%) |  |
| 76 | سکتا | sakta (97%) | saktaa (1%) |  |
| 77 | کم | kam (91%) | kum (4%) |  |
| 78 | رہی | rahi (95%) | rahee (2%) |  |
| 79 | لیکن | lekin (69%) | laikin (25%) |  |
| 80 | طرح | tarah (95%) | terah (2%) |  |
| 81 | بن | bin / ban (97%) | bun (2%) |  |
| 82 | کرتا | karta (97%) | kartaa (3%) |  |
| 83 | گے | ge (89%) | gay (5%) |  |
| 84 | نام | naam (94%) | nam (6%) |  |
| 85 | کہا | kaha (95%) | kahaa (2%) |  |
| 86 | بات | baat (91%) | bat (8%) |  |
| 87 | ہوتی | hoti (96%) | hui (2%) |  |
| 88 | جا | ja (50%) | jaa (50%) | ⚠ |
| 89 | پاس | paas (72%) | pas (18%) |  |
| 90 | ہوئی | hui (86%) | huyi (8%) |  |
| 91 | استعمال | istemaal (68%) | istemal (21%) |  |
| 92 | کافی | kaafi (71%) | kafi (18%) |  |
| 93 | زبان | zabaan (70%) | zaban (24%) |  |
| 94 | ہر | har (92%) | her (6%) |  |
| 95 | کبھی | kabhi (95%) | kabi (3%) |  |
| 96 | دی | di (58%) | dee (26%) |  |
| 97 | یہاں | yahan (65%) | yahaan (28%) |  |
| 98 | حاصل | haasil (71%) | hasil (22%) |  |
| 99 | آج | aaj (96%) | aj (3%) |  |
| 100 | اگر | agar (97%) | ager (1%) |  |
| 101 | انہوں | inhon / unhon (66%) | unho (25%) |  |
| 102 | جائے | jaaye (45%) | jaye (48%) | ⚠ |
| 103 | پسند | pasand (96%) | pasadn (2%) |  |
| 104 | ہوتے | hote (81%) | hotay (16%) |  |
| 105 | لوگ | log (98%) | loag (1%) |  |
| 106 | اب | ab (97%) | aab (2%) |  |
| 107 | گی | gi (86%) | gee (8%) |  |
| 108 | لے | le (93%) | lay (3%) |  |
| 109 | گھر | ghar (99%) | ghir (1%) |  |
| 110 | جن | jin (96%) | jinn (2%) |  |
| 111 | بارے | baare (56%) | bare (29%) |  |
| 112 | ملک | mulk / malik (86%) | milk (3%) |  |
| 113 | وجہ | wajah (85%) | waja (11%) |  |
| 114 | سو | sau / so (96%) | su (1%) |  |
| 115 | صرف | sirf (89%) | sarf (5%) |  |
| 116 | لوگوں | logon (97%) | logo (1%) |  |
| 117 | دنیا | duniya (64%) | dunya (28%) |  |
| 118 | شروع | shuroo (59%) | shuru (37%) | ⚠ |
| 119 | جاتی | jaati (56%) | jati (38%) |  |
| 120 | ابھی | abhi (90%) | abee (3%) |  |
| 121 | تین | teen (98%) | tin (2%) |  |
| 122 | والی | waali (43%) | wali (42%) | ⚠ |
| 123 | مدد | madad (98%) | madadd (1%) |  |
| 124 | اسی | isi / usi (87%) | assi (5%) |  |
| 125 | جانے | jaane (47%) | jane (36%) |  |
| 126 | پاکستان | pakistan (98%) | pakstan (1%) |  |
| 127 | لیا | liya (92%) | lia (4%) |  |
| 128 | شامل | shaamil (63%) | shamil (35%) |  |
| 129 | عام | aam (98%) | am (1%) |  |
| 130 | طرف | taraf (98%) | taraff (1%) |  |
| 131 | ضرورت | zaroorat (63%) | zarurat (21%) |  |
| 132 | تمام | tamaam (55%) | tamam (45%) | ⚠ |
| 133 | آ | aa (100%) | - |  |
| 134 | شہر | shahar (59%) | sheher (22%) |  |
| 135 | کرو | karo (58%) | karu (13%) |  |
| 136 | خیال | khayaal (43%) | khayal (47%) | ⚠ |
| 137 | دن | din (94%) | dan (4%) |  |
| 138 | مختلف | mukhtalif (95%) | moqtalif (1%) |  |
| 139 | کتاب | kitaab (68%) | kitab (25%) |  |
| 140 | کوشش | koshish (93%) | coshish (5%) |  |
| 141 | دور | daur / door (81%) | daure (4%) |  |
| 142 | دونوں | donon (54%) | dono (44%) | ⚠ |
| 143 | زندگی | zindagi (89%) | zindagee (5%) |  |
| 144 | بڑا | bada (76%) | bara (20%) | ⚠ |
| 145 | جیسے | jaise (75%) | jaisay (14%) |  |
| 146 | موجود | maujood (66%) | maujud (16%) |  |
| 147 | کیوں | kyun (41%) | kyon (21%) |  |
| 148 | جہاں | jahan (68%) | jahaan (28%) |  |
| 149 | دے | de (85%) | day (11%) |  |
| 150 | مگر | magar (99%) | magur (1%) |  |
| 151 | آیا | aaya (91%) | aya (5%) |  |
| 152 | بڑی | badi (71%) | bari (23%) | ⚠ |
| 153 | لگا | laga (93%) | lagaa (7%) |  |
| 154 | کرتی | karti (92%) | kartee (3%) |  |
| 155 | کل | kal / kul (91%) | kil (3%) |  |
| 156 | کیے | kiye (93%) | kie (1%) |  |
| 157 | پیدا | paida (92%) | peda (4%) |  |
| 158 | پھر | phir (96%) | fir (1%) |  |
| 159 | رات | raat (85%) | rat (15%) |  |
| 160 | پیش | pesh (58%) | paish (28%) |  |
| 161 | خود | khud (97%) | khood (3%) |  |
| 162 | کریں | karen (47%) | karein (40%) | ⚠ |
| 163 | دوسرے | doosre (56%) | dusre (21%) |  |
| 164 | والا | wala (51%) | waala (37%) |  |
| 165 | گاڑی | gaadi (50%) | gari (25%) | ⚠ |
| 166 | اپنا | apna (96%) | apnaa (4%) |  |
| 167 | پانی | paani (53%) | pani (45%) | ⚠ |
| 168 | انہیں | inhein / unhein (34%) | unhen (21%) |  |
| 169 | دیگر | deegar (76%) | digar (20%) |  |
| 170 | واپس | waapas (41%) | wapas (31%) |  |
| 171 | پہلی | pahli (44%) | pehli (51%) | ⚠ |
| 172 | ایسے | aise (81%) | aisay (12%) |  |
| 173 | ہوگا | hoga (90%) | hogaa (6%) |  |
| 174 | سفر | safar (91%) | safer (2%) |  |
| 175 | غیر | ghair (74%) | gher (14%) |  |
| 176 | سکتی | sakti (88%) | sakte (4%) |  |
| 177 | جاتے | jaate (56%) | jate (28%) |  |
| 178 | وہاں | wahan (63%) | wahaan (33%) |  |
| 179 | نظر | nazar (89%) | najar (1%) |  |
| 180 | تر | tar (91%) | ter (5%) |  |
| 181 | جنگ | jung (48%) | jang (33%) |  |
| 182 | ہمیں | humein (10%) | hamein (58%) | ⚠ |
| 183 | پتہ | pata (59%) | patah (15%) |  |
| 184 | کئی | kai (37%) | kayi (58%) | ⚠ |
| 185 | تقریبا | taqriban (31%) | taqreeban (31%) | ⚠ |
| 186 | مطابق | mutabiq (57%) | mutaabiq (39%) |  |
| 187 | مت | mat (87%) | math (3%) |  |
| 188 | بڑے | bade (87%) | barray (7%) | ⚠ |
| 189 | اہم | aham (65%) | ehem (20%) |  |
| 190 | جانا | jana (45%) | jaana (43%) | ⚠ |
| 191 | انگریزی | angrezi (89%) | angrezy (4%) |  |
| 192 | ہمیشہ | hamesha (74%) | hameshah (10%) |  |
| 193 | واقع | waaqe (47%) | waqe (33%) |  |
| 194 | سی | si (43%) | c (28%) |  |
| 195 | آئے | aaye (67%) | aeye (17%) |  |
| 196 | افراد | afraad (57%) | afrad (38%) |  |
| 197 | دوران | dauraan (45%) | dauran (32%) |  |
| 198 | لگ | lag (83%) | lagg (9%) |  |
| 199 | حصہ | hissa (83%) | hissah (7%) |  |
| 200 | موسم | mausam (65%) | mosam (12%) |  |
| 201 | ہزار | hazaar (70%) | hazar (29%) |  |
| 202 | بس | bas / bus (96%) | buss (4%) |  |
| 203 | بارش | barish (50%) | baarish (36%) |  |
| 204 | زمین | zameen (60%) | zamin (28%) |  |
| 205 | علاوہ | alawa (36%) | ilawa (27%) |  |
| 206 | جگہ | jagah (90%) | jaga (8%) |  |
| 207 | فلم | film (97%) | felm (1%) |  |
| 208 | حکومت | hukoomat (49%) | hukumat (37%) |  |
| 209 | شخص | shakhs (94%) | shaksh (3%) |  |
| 210 | اچھا | achcha (33%) | acha (20%) | ⚠ |
| 211 | کرے | kare (67%) | kere (14%) |  |
| 212 | ممالک | mamaalik (52%) | mamalik (35%) |  |
| 213 | کیسے | kaise (44%) | kese (15%) |  |
| 214 | کار | kaar (51%) | car (22%) | ⚠ |
| 215 | عمر | umar (66%) | umr (18%) | ⚠ |
| 216 | باہر | baahar (50%) | bahar (43%) | ⚠ |
| 217 | اکثر | aksar (93%) | aksur (4%) |  |
| 218 | بچے | bachche (58%) | bachay (15%) | ⚠ |
| 219 | بے | be (97%) | bay (3%) |  |
| 220 | جانب | janib (46%) | jaanib (51%) | ⚠ |
| 221 | دوسری | doosri (59%) | dusri (27%) |  |
| 222 | کھانا | khana (46%) | khaana (31%) |  |
| 223 | بغیر | baghair (55%) | bagher (36%) |  |
| 224 | بند | band (86%) | bund (6%) |  |
| 225 | مشہور | mashhoor (84%) | mashhur (6%) |  |
| 226 | ٹی | t (47%) | tea (16%) |  |
| 227 | ختم | khatam (53%) | khatm (40%) |  |
| 228 | عمل | amal (93%) | amale (2%) |  |
| 229 | دوست | dost (83%) | doost (8%) |  |
| 230 | ٹھیک | theek (57%) | thik (21%) |  |
| 231 | اردو | urdu (99%) | ardu (1%) |  |
| 232 | آئی | aayi (59%) | i (14%) |  |
| 233 | لگتا | lagta (79%) | lagata (5%) |  |
| 234 | اسکول | school (96%) | iskool (3%) |  |
| 235 | جلدی | jaldi (60%) | jildi (20%) |  |
| 236 | دیکھا | dekha (91%) | deekha (2%) |  |
| 237 | صبح | subah (79%) | sbh (7%) |  |
| 238 | بار | baar (68%) | bar (22%) |  |
| 239 | قریب | qareeb (79%) | qarib (12%) |  |
| 240 | خاص | khaas (62%) | khas (38%) |  |
| 241 | فہرست | fehrist (87%) | fehriste (9%) |  |
| 242 | میل | meel (34%) | mail (15%) |  |
| 243 | معلوم | maloom (38%) | maaloom (32%) | ⚠ |
| 244 | شادی | shadi (74%) | shaadi (23%) |  |
| 245 | ایسی | aisi (83%) | aesi (4%) |  |
| 246 | صدی | sadi (93%) | sadee (5%) |  |
| 247 | سارے | saare (55%) | saaray (18%) |  |
| 248 | چاہتے | chahte (38%) | chaahte (19%) |  |
| 249 | تاریخ | tareekh (35%) | tarikh (22%) |  |
| 250 | خوش | khush (85%) | khoosh (5%) |  |
| 251 | دوبارہ | dobarah (37%) | dobara (39%) | ⚠ |
| 252 | کس | kis (59%) | kiss (14%) |  |
| 253 | اے | a (40%) | aye (23%) | ⚠ |
| 254 | قابل | qabil (27%) | qaabil (24%) | ⚠ |
| 255 | چین | china (46%) | cheen (23%) | ⚠ |
| 256 | قائم | qaim (28%) | qaayim (26%) | ⚠ |
| 257 | چار | chaar (79%) | char (21%) |  |
| 258 | بہتر | behtar (78%) | bahattar (9%) |  |
| 259 | تاہم | taham (54%) | taaham (45%) | ⚠ |
| 260 | درمیان | darmiyan (44%) | darmiyaan (35%) |  |
| 261 | امریکی | americi (57%) | amriki (20%) | ⚠ |
| 262 | جان | jaan (50%) | john (23%) |  |
| 263 | رہتا | rahta (56%) | rehta (37%) | ⚠ |
| 264 | سر | sar / sir / sur (83%) | sare (5%) |  |
| 265 | اچھی | achi (28%) | achhi (24%) | ⚠ |
| 266 | خاندان | khandan (49%) | khaandaan (36%) |  |
| 267 | بچوں | bachchon (66%) | bachon (22%) | ⚠ |
| 268 | نظام | nizaam (35%) | nazaam (20%) |  |
| 269 | علاقے | ilaaqe (41%) | ilaqe (23%) |  |
| 270 | کہتے | kehte (59%) | kahte (30%) |  |
| 271 | تعداد | tadaad (37%) | taadaad (30%) | ⚠ |
| 272 | ذریعہ | zariya (34%) | zareya (16%) |  |
| 273 | ڈاکٹر | dr (60%) | doctor (37%) | ⚠ |
| 274 | بتایا | bataya (75%) | bataayaa (13%) |  |
| 275 | جسے | jise (76%) | jisay (16%) |  |
| 276 | اتنے | itne / utne (41%) | itnay (18%) |  |
| 277 | علم | ilm / alam (67%) | ilme (17%) |  |
| 278 | پیسے | paise (50%) | paisey (10%) |  |
| 279 | ملا | mila (61%) | mulla (14%) |  |
| 280 | قبل | qabl (87%) | qabal (5%) |  |
| 281 | لینڈ | land (93%) | laind (3%) |  |
| 282 | تعلیم | taaleem (32%) | taleem (30%) | ⚠ |
| 283 | ابو | abu (76%) | abbu (9%) | ⚠ |
| 284 | جنوبی | junoobi (49%) | junubi (26%) |  |
| 285 | جواب | jawaab (41%) | jawab (43%) | ⚠ |
| 286 | شمالی | shumali (50%) | shumaali (39%) |  |
| 287 | پی | pi (48%) | p (26%) |  |
| 288 | ہاتھ | haath (75%) | hath (25%) |  |
| 289 | تعمیر | taameer (34%) | taamir (17%) |  |
| 290 | چاہئے | chahiye (40%) | chaahiye (10%) |  |
| 291 | اوپر | ooper (33%) | oopar (30%) | ⚠ |
| 292 | پتا | pata (59%) | pataa (12%) |  |
| 293 | انتظار | intazar (18%) | intezar (21%) | ⚠ |
| 294 | لی | li (58%) | lee (33%) |  |
| 295 | خلاف | khilaaf (63%) | khilaf (21%) |  |
| 296 | اتنی | itni / utni (78%) | atni (3%) |  |
| 297 | دیر | der (58%) | dair (15%) |  |
| 298 | ایسا | aisa (90%) | aisaa (4%) |  |
| 299 | دینے | dene (80%) | dainay (9%) |  |
| 300 | اسلام | islam (89%) | islaam (5%) |  |
