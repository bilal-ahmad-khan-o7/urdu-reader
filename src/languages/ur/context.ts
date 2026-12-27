// Words whose spelling depends on their neighbours. Known gaps are listed in docs/known-limits.md.

export interface Context {
  /** Normalized words of the current sentence. */
  words: string[];
  index: number;
  /** The word as written, with any short-vowel marks. */
  marked: string;
  isQuestion: boolean;
  /** First word after punctuation or at the start. */
  startsClause: boolean;
  /** Number of words before this one in the whole text. */
  wordsBefore: number;
  /** A person was mentioned earlier in the text. */
  personBefore: boolean;
  isNameWord(word: string | undefined): boolean;
}

const set = (s: string) => new Set(s.split(' '));

/** Nouns and pronouns that refer to a person. */
export const PERSON = set(
  'انسان آدمی شخص عورت مرد لڑکا لڑکی لڑکے بچہ بچی ماں باپ والد والدہ بھائی بہن بیٹا بیٹی دوست شوہر بیوی استاد شاعر بادشاہ محبوب عاشق وہ کسی کوئی',
);
const POINTS_NEAR = set('لیے لئے طرح قدر دوران بات بارے مقصد قسم فلم کتاب مضمون صفحے باب شہر علاقے ملک سال مہینے ہفتے');
const CASE = set('کا کی کے کو سے پر پہ میں');
// "is ke baad", "is ki wajah se": fixed expressions about a thing, not a person.
const LINKING = set('علاوہ باوجود وجہ مطابق برعکس ذریعے نتیجے تحت بجائے بارے لیے لئے بعد');

const near = (word: string, a: string, b: string) => ({ marked }: Context) =>
  marked.includes(word[0] + '\u0650') ? a : marked.includes(word[0] + '\u064F') ? b : undefined;

const isOrUs = (thisForm: string, thatForm: string) => (c: Context): string => {
  const byMark = near('ا', thisForm, thatForm)(c);
  if (byMark) return byMark;
  const next = c.words[c.index + 1] ?? '', after = c.words[c.index + 2] ?? '';
  if (POINTS_NEAR.has(next)) return thisForm;
  if (next === 'نے' || next === 'وقت') return thatForm;
  if ((next === 'کے' || next === 'کی') && LINKING.has(after)) return thisForm;
  // Before a case word ("us ki") or as اسے it stands for someone or something already mentioned.
  // With no earlier context to look at, everyday text nearly always means a person.
  const standsAlone = c.words[c.index] === 'اسے' || CASE.has(next);
  return standsAlone && (c.personBefore || c.wordsBefore < 12) ? thatForm : thisForm;
};

const AFTER_KIYA = set('گیا گئے گئی جاتا جاتی جاتے جائے جا جانا جانے جاسکتا جاسکے کرتے کرتا کرتی');
const AFTER_KYA = set('تم آپ یہ وہ ہم میں مجھے تمہیں آپکو کوئی کر کروں کریں کرنا کرے کرو کہوں کہا کہنا چاہیے چاہتے چاہتا چاہتی حال بات چیز کچھ ہوگا واقعی کبھی سوچ سوچا سوچتے دیکھ دیکھا بول لکھا');

const kyaOrKiya = (c: Context): string => {
  const next = c.words[c.index + 1] ?? '', prev = c.words[c.index - 1];
  if (AFTER_KIYA.has(next)) return 'kiya';
  if (prev === undefined || AFTER_KYA.has(next) || prev === 'تم' || prev === 'آپ' || prev === 'کہ') return 'kya';
  const ne = c.words.lastIndexOf('نے', c.index);
  if (ne >= 0 && ne < c.index - 1) return 'kiya'; // "us ne kaam kiya"
  return c.isQuestion ? 'kya' : 'kiya';
};

const BEFORE_MAIN = set('کہ اور تو کیا لیکن مگر اگر جب کیونکہ پھر چونکہ ورنہ بلکہ اب ہاں نہیں کاش');
/** "main" = I, "mein" = in. */
const mainOrMein = (c: Context): string => {
  const next = c.words[c.index + 1];
  if (next === 'نے') return 'main';
  return next !== undefined && (c.startsClause || BEFORE_MAIN.has(c.words[c.index - 1] ?? '')) ? 'main' : 'mein';
};

const RULES: Record<string, (c: Context) => string | undefined> = {
  اس: isOrUs('is', 'us'),
  اسے: isOrUs('ise', 'usay'),
  ان: (c) => near('ا', 'in', 'un')(c) ?? (set('دنوں تینوں حالات واقعات جیسے').has(c.words[c.index + 1] ?? '') ? 'in' : 'un'),
  کیا: kyaOrKiya,
  میں: mainOrMein,
  // Total ("kul") before amounts, otherwise yesterday/tomorrow ("kal").
  کل: (c) => (set('آبادی تعداد رقبہ ملا رقم وقتی لمبائی آمدنی پیداوار').has(c.words[c.index + 1] ?? '') ? 'kul' : 'kal'),
  // A surname ("Malik") next to another name, otherwise country ("mulk").
  ملک: (c) => (c.isNameWord(c.words[c.index + 1]) || c.isNameWord(c.words[c.index - 1]) ? 'malik' : 'mulk'),
  // Far ("door") or era ("daur").
  دور: (c) => (set('دراز رس رہ رہا رہنا رہو رہیں رکھ رکھا رکھنا کر کرنا کرنے کرتا کریں جا جانا لے').has(c.words[c.index + 1] ?? '') || set('بہت سے کتنا کتنی').has(c.words[c.index - 1] ?? '') ? 'door' : 'daur'),
};

export const isContextWord = (word: string): boolean => Object.hasOwn(RULES, word);
export const applyContext = (word: string, c: Context): string | undefined => (isContextWord(word) ? RULES[word]!(c) : undefined);
