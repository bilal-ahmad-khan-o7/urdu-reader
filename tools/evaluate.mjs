// Scores the romanizer. `--dev` uses tuning data only; without it, the untouched test data.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { normalize, WORD } from '../src/languages/ur/normalize.ts';
import { spell, urdu } from '../src/languages/ur/index.ts';
import { letterRules } from '../src/languages/ur/letters.ts';
import { isHeldOut, readSentences } from './sentences.mjs';

const DEV = process.argv.includes('--dev'), VERBOSE = process.argv.includes('-v');
const D = '.cache/data/', pct = (a, b) => ((100 * a) / b).toFixed(1) + '%';
const distance = (a, b) => { let r = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n; } return r[b.length]; };
const attested = (files) => { const m = new Map(); for (const f of files) for (const l of readFileSync(D + f, 'utf8').split('\n')) { const [u, r, n] = l.split('\t'); if (!r) continue; const w = normalize(u); (m.get(w) ?? m.set(w, new Map()).get(w)).set(r.toLowerCase(), Number(n)); } return m; };
const report = {};
const wordList = JSON.parse(readFileSync('src/languages/ur/data/words.json', 'utf8'));

// 1. Words absent from the shipped list: how good are guesses?
{
  const words = [...attested([DEV ? 'lexicon.dev.tsv' : 'lexicon.test.tsv'])].filter(([w]) => (w.match(WORD) ?? [])[0] === w).filter(([w]) => !['list', 'fix'].includes(spell(w, w).source)); // some also occur in the shipped sentences
  const score = (f) => { let exact = 0, edits = 0, length = 0; const misses = []; for (const [w, v] of words) { const got = f(w).toLowerCase(); if (v.has(got)) { exact++; continue; } const near = [...v.keys()].map((r) => [distance(got, r), r]).sort((a, b) => a[0] - b[0])[0]; edits += near[0]; length += near[1].length; misses.push(`${w} ${got} (${near[1]})`); } for (const [w, v] of words) if (v.has(f(w).toLowerCase())) length += f(w).length; return { matchesAWriter: pct(exact, words.length), letterErrors: pct(edits, length), misses }; };
  const full = score((w) => spell(w, w).roman), rules = score((w) => letterRules(w));
  if (VERBOSE) console.log(full.misses.filter((_, i) => i % 9 === 0).slice(0, 110).join(' | '));
  delete full.misses; delete rules.misses;
  const by = {}; for (const [w] of words) { const s = spell(w, w).source; by[s] = (by[s] ?? 0) + 1; }
  report.unseenWords = { words: words.length, full, letterRulesAlone: rules, spelledBy: by };
}

// 2. Whole sentences. A word counts as right if any Dakshina writer spelled it that way for that Urdu word.
{
  const all = attested(['lexicon.train.tsv', 'lexicon.dev.tsv', 'lexicon.test.tsv']);
  const S = readSentences();
  for (const s of S) for (const [u, r] of s) { const w = normalize(u); (all.get(w) ?? all.set(w, new Map()).get(w)).set(r, 1); }
  let n = 0, same = 0, ok = 0; const amb = {};
  const cls = { اس: [/^(is|es)/, /^us/, 'is'], ان: [/^in/, /^un/, 'un'], کیا: [/^kya/, /^k[ie]+y?a/, 'kiya'], اسے: [/^is/, /^us/, 'ise'], دور: [/^da/, /^doo/, 'daur'], ملک: [/^mul/, /^mal/, 'mulk'], کل: [/^kal/, /^kul/, 'kal'] };
  S.forEach((s, i) => {
    if (isHeldOut(i) === DEV) return;
    const { tokens } = urdu.romanize(s.map((p) => p[0]).join(' '));
    if (tokens.length !== s.length) return;
    tokens.forEach((t, k) => {
      const w = normalize(s[k][0]), ref = s[k][1], got = t.roman.toLowerCase();
      n++; if (got === ref) same++; if (got === ref || all.get(w)?.has(got)) ok++;
      const c = cls[w]; if (!c) return;
      const side = (r) => (c[0].test(r) ? 0 : c[1].test(r) ? 1 : -1);
      if (side(ref) < 0) return;
      const a = (amb[w] ??= { seen: 0, rules: 0, alwaysDefault: 0 }); a.seen++; if (side(got) === side(ref)) a.rules++; if (side(c[2]) === side(ref)) a.alwaysDefault++;
    });
  });
  report.sentences = { words: n, sameAsThisWriter: pct(same, n), spelledLikeSomeWriter: pct(ok, n), contextWords: Object.fromEntries(Object.entries(amb).map(([w, a]) => [w, { seen: a.seen, withRules: pct(a.rules, a.seen), withoutRules: pct(a.alwaysDefault, a.seen) }])) };
}

// 3. Where spellings come from in normal Urdu text that is not from Dakshina.
{
  const texts = {
    'FLORES-200 (news, travel, encyclopedia)': readFileSync(D + `flores/${DEV ? 'dev' : 'devtest'}/urd_Arab.${DEV ? 'dev' : 'devtest'}`, 'utf8').split('\n'),
    'Tatoeba (everyday sentences)': execFileSync('bzip2', ['-dc'], { input: readFileSync(D + 'tatoeba.urd.tsv.bz2'), encoding: 'utf8' }).split('\n').map((l) => l.split('\t')[2] ?? '').filter((_, i) => (i % 2 === 0) === DEV),
  };
  report.coverage = {};
  for (const [name, lines] of Object.entries(texts)) {
    const by = { phrase: 0, fix: 0, context: 0, list: 0, name: 0, derived: 0, rules: 0 }, rare = new Map(); let n = 0, inList = 0, nameLines = [];
    for (const line of lines) { const r = urdu.romanize(line); if (r.name === 'full') nameLines.push(line); for (const t of r.tokens) { n++; by[t.source]++; if (Object.hasOwn(wordList, normalize(t.text))) inList++; if (t.source === 'rules') rare.set(t.text, t.roman); } }
    report.coverage[name] = { words: n, foundInWordList: pct(inList, n), spelledBy: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, pct(v, n)])), wronglyTreatedAsName: nameLines.length };
    if (VERBOSE) console.log(name, [...rare].slice(0, 60).map((x) => x.join('=')).join(' '), nameLines);
  }
}
// 4. Ambiguous words in everyday sentences, against readings labelled by hand.
{
  const groups = { us: { keys: ['اس', 'اسے'], side: (r) => (/^us/.test(r) ? 'us' : 'is'), usual: 'is' }, mein: { keys: ['میں'], side: (r) => r, usual: 'mein' }, kya: { keys: ['کیا'], side: (r) => r, usual: 'kiya' } };
  report.everydayContext = {};
  for (const line of readFileSync('tests/fixtures/context-tatoeba.tsv', 'utf8').split('\n')) {
    if (!line || line[0] === '#') continue;
    const [, group, readings, text] = line.split('\t'), g = groups[group];
    const got = urdu.romanize(text).tokens.filter((t) => g.keys.includes(normalize(t.text))).map((t) => g.side(t.roman.toLowerCase()));
    const r = (report.everydayContext[g.keys.join(' / ')] ??= { seen: 0, withRules: 0, alwaysUsualForm: 0, mistakes: [] });
    readings.split(' ').forEach((want, i) => { r.seen++; if (want === g.usual) r.alwaysUsualForm++; if (got[i] === want) r.withRules++; else r.mistakes.push(`${text} (${got[i]}, should be ${want})`); });
  }
}
console.log(JSON.stringify(report, null, 1));
if (!DEV) writeFileSync('docs/stage1-scores.json', JSON.stringify(report, null, 2) + '\n');
