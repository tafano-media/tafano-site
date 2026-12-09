// Fails if any workflow uses an Action that is not pinned to a full
// 40-character commit SHA (Section 13.4).
import fs from 'node:fs';
const dir = '.github/workflows';
const bad = [];
for (const f of fs.readdirSync(dir)) {
  fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n').forEach((line, i) => {
    const m = line.match(/uses:\s*([^\s#]+)/);
    if (m && !m[1].startsWith('./') && !/@[0-9a-f]{40}$/.test(m[1])) bad.push(`${f}:${i + 1} ${m[1]}`);
  });
}
if (bad.length) { console.error('Unpinned actions:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('check-actions-pinned: all actions pinned to SHAs');
