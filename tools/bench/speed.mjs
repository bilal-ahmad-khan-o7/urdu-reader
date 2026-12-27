// Speed and memory on 12 shared sentences plus the sentences from the brief.
import { readFileSync } from 'node:fs';
import { openBench } from './run.mjs';
const set = JSON.parse(readFileSync('.cache/testset.json', 'utf8'));
const news = set.filter((x) => x.set === 'news').filter((_, i) => i % 34 === 0).map((x) => x.ur), day = set.filter((x) => x.set === 'everyday').filter((_, i) => i % 50 === 0).map((x) => x.ur);
const brief = ['ہر کہانی کا انجام اچھا نہیں ہوتا؛ بعض کہانیاں صرف سننے والوں کو ایک پرانا سبق یاد دلا دیتی ہیں۔', 'دادی: "چائے اگر گرم ہو تو سردی کا موسم برا نہیں لگتا"', 'مذاق', 'شہری زندگی', 'تعارف', 'نور', 'امید', 'کیا آپ کل لاہور جا رہے ہیں؟'];
const mid = (a) => a.map((r) => r.ms).sort((x, y) => x - y)[a.length >> 1];
for (const name of process.argv.slice(2)) {
  const b = await openBench(name);
  try {
    const loaded = await b.load(name), idle = await b.memory();
    const [n, d, w] = [await b.run(news), await b.run(day), await b.run(brief)];
    console.log(name, { loadMs: loaded.ms, threads: loaded.threads, memoryAfterLoad: idle, memoryAfterUse: await b.memory(), typicalNewsMs: mid(n), typicalEverydayMs: mid(d) });
    w.forEach((r, i) => console.log(`   ${brief[i].slice(0, 30)} => ${r.text}`));
  } finally { await b.close(); }
}
