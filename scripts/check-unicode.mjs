// Fails if any tracked text file contains invisible or bidirectional Unicode
// control characters, which can hide malicious code from reviewers
// ("Trojan Source"). Run in the CI "security" job.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const BAD = new RegExp('[' + ['200B-200F', '202A-202E', '2060-2064', '2066-2069', 'FEFF', '00AD'].map((r) => r.split('-').map((h) => '\\u' + h).join('-')).join('') + ']');
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const textExt = /\.(m?[jt]s|astro|md|ya?ml|json|css|html|txt|toml)$|^_headers$|_redirects$|CODEOWNERS$/;
const hits = [];
for (const f of files) {
  if (!textExt.test(f) || !fs.existsSync(f)) continue;
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (BAD.test(line)) hits.push(`${f}:${i + 1}`);
  });
}
if (hits.length) {
  console.error('Invisible/bidi Unicode characters found:\n  ' + hits.join('\n  '));
  process.exit(1);
}
console.log(`check-unicode: ${files.length} files clean`);
