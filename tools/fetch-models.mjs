// Downloads the translation model at a fixed version, checks it, and prepares it for the extension.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const URL = 'https://huggingface.co/hari31416/indictrans2-indic-en-dist-200M-ONNX-int8/resolve/a7ecdc0ba73148c6e1d051ca372332471d8aff4f/';
const DIR = '.cache/models/it2';
const FILES = ['encoder_model.onnx', 'encoder_model.onnx.data', 'decoder_model.onnx', 'decoder_with_past_model.onnx', 'decoder_shared.onnx.data', 'tokenizer_src.json', 'tokenizer_tgt.json'];
const LOCK = 'tools/models.lock.json';
const lock = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, 'utf8')) : {};
mkdirSync(DIR, { recursive: true });
await Promise.all(FILES.map(async (f) => {
  const file = `${DIR}/${f}`;
  if (!existsSync(file)) {
    const res = await fetch(URL + f, { headers: { 'User-Agent': 'UrduLexiconBuilder/0.1' } });
    if (!res.ok) throw new Error(`${f}: HTTP ${res.status}`);
    await pipeline(Readable.fromWeb(res.body), createWriteStream(`${file}.part`));
    renameSync(`${file}.part`, file);
  }
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  const sha = hash.digest('hex'), key = `indictrans2/${f}`;
  if (lock[key] && lock[key] !== sha) throw new Error(`${f}: checksum mismatch; delete ${file} and try again`);
  lock[key] = sha;
}));
writeFileSync(LOCK, JSON.stringify(Object.fromEntries(Object.entries(lock).sort()), null, 2) + '\n');
console.log('model files checked');
execFileSync('uv', ['run', '--no-project', '--python', '3.12', '--with', 'onnx==1.24.0', '--with', 'numpy', 'tools/slim-indictrans.py', DIR, '.cache/models/it2slim'], {
  stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1', UV_CACHE_DIR: '.cache/uv', UV_PYTHON_INSTALL_DIR: '.cache/python', HF_HOME: '.cache/hf' },
});
