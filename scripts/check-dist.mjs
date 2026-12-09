// Post-build checks for the public site (CI "quality" job, and Section 13.6).
// Fails the build if any page breaks the security or accessibility rules.
import fs from 'node:fs';
import path from 'node:path';

const dist = process.argv[2] ?? 'dist';
const problems = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(dist);

for (const f of files) {
  if (f.endsWith('.map')) problems.push(`${f}: source map shipped`);
  if (!f.endsWith('.html')) continue;
  const html = fs.readFileSync(f, 'utf8');
  const rel = path.relative(dist, f);
  for (const m of html.matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = m[1];
    if (!/\bsrc=/.test(attrs) && !/type="application\/ld\+json"/.test(attrs)) problems.push(`${rel}: inline <script>`);
  }
  if (/<style\b/i.test(html)) problems.push(`${rel}: inline <style>`);
  if (/\sstyle="/i.test(html)) problems.push(`${rel}: style="" attribute`);
  if (/\son[a-z]+\s*=/i.test(html.replace(/<script[\s\S]*?<\/script>/gi, ''))) problems.push(`${rel}: inline event handler`);
  if (/(href|src)="javascript:/i.test(html)) problems.push(`${rel}: javascript: URL`);
  if (/<iframe\b|<object\b|<embed\b/i.test(html)) problems.push(`${rel}: embedded frame/object`);
  if (/src="http:\/\//i.test(html)) problems.push(`${rel}: mixed content`);
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) if (!/\salt(=|[\s>\/])/.test(m[0])) problems.push(`${rel}: <img> without alt`);
  if (!/<title>[^<]+<\/title>/.test(html)) problems.push(`${rel}: missing <title>`);
  if (!/<meta name="description" content="[^"]+"/.test(html)) problems.push(`${rel}: missing meta description`);
  const h1s = (html.match(/<h1\b/gi) ?? []).length;
  if (h1s !== 1) problems.push(`${rel}: ${h1s} <h1> elements (expected 1)`);
  if (!/<html lang="/.test(html)) problems.push(`${rel}: missing lang`);
}

const redirects = path.join(dist, '_redirects');
if (fs.existsSync(redirects)) {
  for (const line of fs.readFileSync(redirects, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const dest = t.split(/\s+/)[1] ?? '';
    if (!dest.startsWith('/') || dest.startsWith('//')) problems.push(`_redirects: external or invalid destination "${dest}"`);
  }
}
if (!fs.existsSync(path.join(dist, '_headers'))) problems.push('_headers missing');

if (problems.length) {
  console.error(`check-dist: ${problems.length} problem(s)\n` + problems.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}
console.log(`check-dist: ${files.filter((f) => f.endsWith('.html')).length} pages OK`);
