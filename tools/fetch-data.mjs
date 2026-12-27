// Downloads the small source files used to build the word list.
// Dakshina is one 2 GB archive; we read only the Urdu files inside it (byte ranges).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const OUT = '.cache/data';
mkdirSync(OUT, { recursive: true });
const TAR = 'https://storage.googleapis.com/gresearch/dakshina/dakshina_dataset_v1.0.tar';
const LOCK = 'tools/data.lock.json';
const lock = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, 'utf8')) : {};

const WIKIDATA = `SELECT ?ur ?en WHERE { ?p wdt:P27 wd:Q843; wdt:P31 wd:Q5; rdfs:label ?ur, ?en.
 FILTER(LANG(?ur)="ur") FILTER(LANG(?en)="en") } ORDER BY ?p`;

const files = [
  { name: 'lexicon.train.tsv', url: TAR, at: 1831772672, size: 2185405 },
  { name: 'lexicon.test.tsv', url: TAR, at: 1833958912, size: 216098 },
  { name: 'lexicon.dev.tsv', url: TAR, at: 1834176000, size: 213745 },
  { name: 'sentences.aligned.tsv', url: TAR, at: 1998615040, size: 2430624 },
  { name: 'sentences.dev.native.txt', url: TAR, at: 2001046528, size: 693392 },
  { name: 'sentences.test.native.txt', url: TAR, at: 2001740800, size: 723547 },
  { name: 'dakshina.README.md', url: TAR, at: 2008317440, size: 18929 },
  // Live query: contents change over time, so no checksum is enforced.
  { name: 'people.csv', url: 'https://query.wikidata.org/sparql?query=' + encodeURIComponent(WIKIDATA), live: true, accept: 'text/csv' },
  // Evaluation only, never shipped.
  { name: 'flores200.tar.gz', url: 'https://dl.fbaipublicfiles.com/nllb/flores200_dataset.tar.gz' },
  { name: 'tatoeba.urd.tsv.bz2', url: 'https://downloads.tatoeba.org/exports/per_language/urd/urd_sentences.tsv.bz2', live: true },
  { name: 'tatoeba.eng.bz2', url: 'https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences.tsv.bz2', live: true },
  { name: 'tatoeba.links.bz2', url: 'https://downloads.tatoeba.org/exports/per_language/urd/urd-eng_links.tsv.bz2', live: true },
];

await Promise.all(files.map(async (f) => {
  const path = `${OUT}/${f.name}`;
  if (!existsSync(path)) {
    const headers = { 'User-Agent': 'UrduLexiconBuilder/0.1' };
    if (f.at !== undefined) headers.Range = `bytes=${f.at}-${f.at + f.size - 1}`;
    if (f.accept) headers.Accept = f.accept;
    const res = await fetch(f.url, { headers, signal: AbortSignal.timeout(90_000) });
    if (!res.ok || (f.at !== undefined && res.status !== 206)) throw new Error(`${f.name}: HTTP ${res.status}`);
    writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  }
  const sha = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (!f.live && lock[f.name] && lock[f.name] !== sha) throw new Error(`${f.name}: checksum mismatch`);
  if (!f.live) lock[f.name] = sha;
  console.log('ok', f.name);
}));
writeFileSync(LOCK, JSON.stringify(Object.fromEntries(Object.entries(lock).sort()), null, 2) + '\n');
