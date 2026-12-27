// Downloads the translation model and the text reader at fixed versions, checks them, and prepares them for the extension.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const URL = 'https://huggingface.co/hari31416/indictrans2-indic-en-dist-200M-ONNX-int8/resolve/a7ecdc0ba73148c6e1d051ca372332471d8aff4f/';
const DIR = '.cache/models/it2';
const FILES = ['encoder_model.onnx', 'encoder_model.onnx.data', 'decoder_model.onnx', 'decoder_with_past_model.onnx', 'decoder_shared.onnx.data', 'tokenizer_src.json', 'tokenizer_tgt.json'];
const LOCK = 'tools/models.lock.json';
async function download(url, file) {
  if (existsSync(file)) return;
  const res = await fetch(url, { headers: { 'User-Agent': 'UrduLexiconBuilder/0.1' } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(`${file}.part`));
  renameSync(`${file}.part`, file);
}
async function sha256(file) {
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  return hash.digest('hex');
}

mkdirSync('.cache/models/ocr', { recursive: true });
await Promise.all(Object.entries(JSON.parse(readFileSync('src/ocr/files.json', 'utf8'))).map(async ([name, { url, sha256: expected }]) => {
  const file = `.cache/models/ocr/${name}`;
  await download(url, file);
  if ((await sha256(file)) !== expected) throw new Error(`${name}: checksum mismatch; delete ${file} and try again`);
}));
console.log('text reader files checked');

const lock = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, 'utf8')) : {};
mkdirSync(DIR, { recursive: true });
await Promise.all(FILES.map(async (f) => {
  const file = `${DIR}/${f}`;
  await download(URL + f, file);
  const sha = await sha256(file), key = `indictrans2/${f}`;
  if (lock[key] && lock[key] !== sha) throw new Error(`${f}: checksum mismatch; delete ${file} and try again`);
  lock[key] = sha;
}));
writeFileSync(LOCK, JSON.stringify(Object.fromEntries(Object.entries(lock).sort()), null, 2) + '\n');
console.log('model files checked');
execFileSync('uv', ['run', '--no-project', '--python', '3.12', '--with', 'onnx==1.24.0', '--with', 'numpy', 'tools/slim-indictrans.py', DIR, '.cache/models/it2slim'], {
  stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1', UV_CACHE_DIR: '.cache/uv', UV_PYTHON_INSTALL_DIR: '.cache/python', HF_HOME: '.cache/hf' },
});
