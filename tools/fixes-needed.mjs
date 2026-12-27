// Shows which words in four example sentences are only right because of a hand-written fix or rule.
import { readFileSync } from 'node:fs';
import { createRomanizer } from '../src/languages/ur/romanize.ts';
const j = (f) => JSON.parse(readFileSync(f, 'utf8'));
const words = j('src/languages/ur/data/words.json'), names = j('src/languages/ur/data/names.json'), fixes = j('src/languages/ur/fixes.json'), phrases = [];
const withFixes = createRomanizer({ words, names, fixes, phrases }), without = createRomanizer({ words, names, fixes: { words: {}, names: {} }, phrases });
for (const t of ['ہر کہانی کا انجام اچھا نہیں ہوتا؛ بعض کہانیاں صرف سننے والوں کو ایک پرانا سبق یاد دلا دیتی ہیں۔', 'عائشہ خان', 'دادی: "چائے اگر گرم ہو تو سردی کا موسم برا نہیں لگتا"', "My favourite کتاب about old شہری زندگی is a story that needs no تعارف"]) {
  const a = withFixes.romanize(t), b = without.romanize(t);
  console.log(a.roman);
  a.tokens.forEach((x, i) => { const y = b.tokens[i]; if (x.roman !== y.roman || x.source === 'context') console.log(`   ${x.text}: ${x.roman} (${x.source}); without fixes: ${y.roman} (${y.source})`); });
}
