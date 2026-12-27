// Refuses to pass a dist/ folder that breaks the project's rules.
import { readdirSync, readFileSync, statSync } from 'node:fs';
const ALLOWED = ['activeTab', 'scripting', 'contextMenus', 'offscreen', 'storage'];
const files = readdirSync('dist', { recursive: true }).map(String).filter((f) => statSync(`dist/${f}`).isFile());
const problems = [];
const manifest = JSON.parse(readFileSync('dist/manifest.json', 'utf8'));
for (const p of manifest.permissions) if (!ALLOWED.includes(p)) problems.push(`permission not allowed: ${p}`);
for (const k of ['host_permissions', 'optional_host_permissions', 'content_scripts', 'externally_connectable', 'web_accessible_resources']) if (manifest[k]) problems.push(`manifest has ${k}`);
if (!manifest.content_security_policy.extension_pages.includes("connect-src 'self'")) problems.push('network is not blocked by the security policy');
for (const f of files) {
  if (/test-images|\.(png|jpe?g)$/i.test(f) && !/^icons[\\/]/.test(f)) problems.push(`unexpected image: ${f}`);
  if (/\.(map|ts|test\..*)$/.test(f)) problems.push(`development file: ${f}`);
  if (!/\.(js|html|css)$/.test(f)) continue;
  const text = readFileSync(`dist/${f}`, 'utf8');
  for (const m of text.matchAll(/https?:\/\/[^\s"'`)]+/g)) problems.push(`${f}: web address ${m[0]}`);
  if (/\beval\(|new Function\(|importScripts\(|\.innerHTML|insertAdjacentHTML|document\.write/.test(text)) problems.push(`${f}: unsafe code pattern`);
}
const notices = readFileSync('dist/THIRD_PARTY_NOTICES.md', 'utf8');
for (const name of ['Dakshina', 'CC BY-SA 4.0', 'Wikidata']) if (!notices.includes(name)) problems.push(`notices do not mention ${name}`);
const size = files.reduce((s, f) => s + statSync(`dist/${f}`).size, 0);
console.log(`${files.length} files, ${(size / 1e6).toFixed(2)} MB`);
if (problems.length) { console.error('PROBLEMS:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('Package check passed');
