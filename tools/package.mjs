// Packs dist/ into the ZIP file for the Chrome Web Store. The same input always gives the same file.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';

execFileSync(process.execPath, ['tools/check-package.mjs'], { stdio: 'inherit' }); // stops here if a rule is broken
const { version } = JSON.parse(readFileSync('dist/manifest.json', 'utf8')), name = `release/urdu-reader-${version}.zip`;
const files = readdirSync('dist', { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => statSync(`dist/${f}`).isFile()).sort();
const DATE = (2026 - 1980) << 9 | 1 << 5 | 1, parts = [], list = [];
let at = 0;
for (const f of files) {
  const data = readFileSync(`dist/${f}`), small = deflateRawSync(data, { level: 9 }), path = Buffer.from(f);
  const common = Buffer.alloc(26); // the fields that the entry and the list at the end have in common
  common.writeUInt16LE(20, 0); common.writeUInt16LE(0x800, 2); common.writeUInt16LE(8, 4); common.writeUInt16LE(0, 6); common.writeUInt16LE(DATE, 8);
  common.writeUInt32LE(crc32(data), 10); common.writeUInt32LE(small.length, 14); common.writeUInt32LE(data.length, 18); common.writeUInt16LE(path.length, 22);
  const end = Buffer.alloc(14); end.writeUInt32LE(at, 10);
  list.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), common, end, path);
  parts.push(Buffer.from('PK\x03\x04', 'latin1'), common, path, small);
  at += 30 + path.length + small.length;
}
const index = Buffer.concat(list), tail = Buffer.alloc(22);
tail.write('PK\x05\x06', 'latin1'); tail.writeUInt16LE(files.length, 8); tail.writeUInt16LE(files.length, 10); tail.writeUInt32LE(index.length, 12); tail.writeUInt32LE(at, 16);
const zip = Buffer.concat([...parts, index, tail]);
if (zip.length > 2e9) throw new Error('Over the store limit of 2 GB');
mkdirSync('release', { recursive: true });
writeFileSync(name, zip);
console.log(`${name}: ${files.length} files, ${(zip.length / 1e6).toFixed(1)} MB\nSHA-256 ${createHash('sha256').update(zip).digest('hex')}`);
