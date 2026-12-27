// Downloads the translation model at a fixed version, checks it, and prepares it for the extension.
// `npm run models` for IndicTrans2; add `-- opus` for the alternative.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const MODELS = {
  indictrans2: {
    url: 'https://huggingface.co/hari31416/indictrans2-indic-en-dist-200M-ONNX-int8/resolve/a7ecdc0ba73148c6e1d051ca372332471d8aff4f/', dir: '.cache/models/it2',
    files: ['encoder_model.onnx', 'encoder_model.onnx.data', 'decoder_model.onnx', 'decoder_with_past_model.onnx', 'decoder_shared.onnx.data', 'tokenizer_src.json', 'tokenizer_tgt.json'],
    prepare: ['--with', 'onnx==1.24.0', '--with', 'numpy', 'tools/slim-indictrans.py', '.cache/models/it2', '.cache/models/it2slim'],
  },
  opus: {
    url: 'https://huggingface.co/Helsinki-NLP/opus-mt-ur-en/resolve/1425fec421641ff8b064596e77d42a2450d684c2/', dir: '.cache/models/opus-src',
    files: ['config.json', 'generation_config.json', 'pytorch_model.bin', 'source.spm', 'target.spm', 'tokenizer_config.json', 'vocab.json'],
    prepare: ['--with', 'torch==2.9.*', '--with', 'optimum-onnx[onnxruntime]', '--with', 'sentencepiece', 'tools/convert-opus.py', '.cache/models/opus-src', '.cache/models/opus'],
  },
};
const LOCK = 'tools/models.lock.json';
const lock = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, 'utf8')) : {};
const name = process.argv[2] ?? 'indictrans2';
const { url, dir, files, prepare } = MODELS[name];
mkdirSync(dir, { recursive: true });
await Promise.all(files.map(async (f) => {
  const file = `${dir}/${f}`;
  if (!existsSync(file)) {
    const res = await fetch(url + f, { headers: { 'User-Agent': 'UrduLexiconBuilder/0.1' } });
    if (!res.ok) throw new Error(`${f}: HTTP ${res.status}`);
    await pipeline(Readable.fromWeb(res.body), createWriteStream(`${file}.part`));
    renameSync(`${file}.part`, file);
  }
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  const sha = hash.digest('hex'), key = `${name}/${f}`;
  if (lock[key] && lock[key] !== sha) throw new Error(`${f}: checksum mismatch; delete ${file} and try again`);
  lock[key] = sha;
}));
writeFileSync(LOCK, JSON.stringify(Object.fromEntries(Object.entries(lock).sort()), null, 2) + '\n');
console.log('model files checked');
execFileSync('uv', ['run', '--no-project', '--python', '3.12', ...prepare], {
  stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1', UV_CACHE_DIR: '.cache/uv', UV_PYTHON_INSTALL_DIR: '.cache/python', HF_HOME: '.cache/hf' },
});
