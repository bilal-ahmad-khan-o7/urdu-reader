// Words that are written the same but read in different ways. The popup lets the reader switch between them.
// This only offers a choice; which reading comes first is decided by context.ts, fixes.json and the word list.
// For words beginning with alef, the zer ("i") reading is listed first and the pesh ("u") reading second.
const LIST: Record<string, string> = {
  اس: 'is us', اسے: 'ise usay', اسی: 'isi usi', ان: 'in un', انہیں: 'inhein unhein', انھیں: 'inhein unhein', انہوں: 'inhon unhon', انھوں: 'inhon unhon', انہی: 'inhi unhi', انھی: 'inhi unhi',
  اسکا: 'iska uska', اسکی: 'iski uski', اسکے: 'iskay uskay', انکا: 'inka unka', انکی: 'inki unki', انکے: 'inke unke',
  ادھر: 'idhar udhar', اتنا: 'itna utna', اتنی: 'itni utni', اتنے: 'itne utne',
  کیا: 'kya kiya', // what / did
  میں: 'main mein', // I / in
  کل: 'kal kul', // yesterday or tomorrow / total
  ملک: 'mulk malik', // country / a surname
  دور: 'daur door', // era / far
  بنا: 'bana bina', // made / without
  عالم: 'aalim aalam', // scholar / world
  علم: 'ilm alam', // knowledge / flag
  مہر: 'meher mohar', // a name, kindness / stamp
  کن: 'kin kun', // which ones / "be"
  بن: 'bin ban', // son of, without / become
  سر: 'sar sir sur', // head / sir / melody
  پل: 'pul pal', // bridge / moment
  سو: 'sau so', // hundred / so
  بس: 'bas bus', // enough / the vehicle
};
export const READINGS: Record<string, string[]> = Object.fromEntries(Object.entries(LIST).map(([word, r]) => [word, r.split(' ')]));

/** The reading fixed by a written zer or pesh on the first letter, if there is one. */
export function markedReading(key: string, raw: string): string | undefined {
  if (!key.startsWith('ا') || !Object.hasOwn(READINGS, key)) return undefined;
  return raw[1] === '\u0650' ? READINGS[key]![0] : raw[1] === '\u064F' ? READINGS[key]![1] : undefined;
}
