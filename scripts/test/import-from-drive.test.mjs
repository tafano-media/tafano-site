// node --test scripts/test/
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { DIVISION_KEYS, driveLayout, parseArticle, parseDate, resolveDivision, slugify } from '../drive-lib.mjs';
import { importArticle } from '../import-from-drive.mjs';

// 1x1 transparent PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'drive-'));
}

function articleDir(root, division, name, text, files = {}) {
  const dir = path.join(root, 'Divisions', division, 'Articles', '2 Ready to publish', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'article.md'), text);
  for (const [f, buf] of Object.entries(files)) fs.writeFileSync(path.join(dir, f), buf);
  return dir;
}

test('layout has one folder per division, from divisions.ts', () => {
  const divs = driveLayout().children.find((c) => c.name === 'Divisions').children;
  assert.equal(divs.length, DIVISION_KEYS.length);
  assert.ok(divs.some((d) => d.name === 'Tech (tech)'));
});

test('parseArticle reads a Google Docs style header', () => {
  const { meta, body } = parseArticle('**Title:** Hello\\-World\n**Summary:** Short\n\n\\---\n\nBody text\n');
  assert.equal(meta.title, 'Hello-World');
  assert.equal(meta.description, 'Short');
  assert.equal(body, 'Body text\n');
});

test('helpers', () => {
  assert.equal(slugify('Café & Crêpes: A Guide!'), 'cafe-and-crepes-a-guide');
  assert.equal(parseDate('10/12/2026'), '2026-12-10');
  assert.equal(parseDate('2026-1-5'), '2026-01-05');
  assert.equal(resolveDivision(undefined, ['x', 'Film & TV (film-tv)', 'Articles']), 'film-tv');
  assert.equal(resolveDivision('Tafano Tech'), 'tech');
});

test('imports an article with images, skips videos', () => {
  const root = tmp();
  const out = path.join(root, 'out');
  const text = [
    'Title: Best budget mics',
    'Summary: Five microphones under £100, tested.',
    'Type: review',
    'Tags: audio, kit',
    'Hero image: hero.png',
    'Hero image description: A microphone on a desk',
    '---',
    '',
    'Intro paragraph.',
    '',
    '![A close-up](Close Up.png)',
    '',
    '![][image1]',
    '',
    `[image1]: <data:image/png;base64,${PNG.toString('base64')}>`,
  ].join('\n');
  const dir = articleDir(root, 'Tech (tech)', '2026-12-10-best-budget-mics', text, {
    'hero.png': PNG,
    'Close Up.png': PNG,
    'clip.mp4': Buffer.from('x'),
  });
  const r = importArticle(dir, { outDir: out, creatorsDir: out, today: '2026-12-10' });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.slug, 'best-budget-mics');
  assert.equal(r.division, 'tech');
  assert.deepEqual(r.videos, ['clip.mp4']);
  const md = fs.readFileSync(path.join(out, 'best-budget-mics.md'), 'utf8');
  assert.match(md, /^division: tech$/m);
  assert.match(md, /^media_type: review$/m);
  assert.match(md, /^heroImage: \.\/best-budget-mics-hero\.png$/m);
  assert.match(md, /!\[A close-up\]\(\.\/best-budget-mics-close-up\.png\)/);
  assert.match(md, /!\[\]\(\.\/best-budget-mics-embedded-1\.png\)/);
  assert.doesNotMatch(md, /base64/);
  assert.ok(fs.existsSync(path.join(out, 'best-budget-mics-embedded-1.png')));
  assert.ok(!fs.existsSync(path.join(out, 'clip.mp4')));

  // Second import needs --update and keeps the original publish date.
  assert.equal(importArticle(dir, { outDir: out, creatorsDir: out }).ok, false);
  const r2 = importArticle(dir, { outDir: out, creatorsDir: out, update: true, today: '2027-01-01' });
  assert.equal(r2.ok, true);
  const md2 = fs.readFileSync(path.join(out, 'best-budget-mics.md'), 'utf8');
  assert.match(md2, /^pubDate: 2026-12-10$/m);
  assert.match(md2, /^updatedDate: 2027-01-01$/m);
});

test('reports missing fields and unknown divisions', () => {
  const root = tmp();
  const dir = path.join(root, 'loose');
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'a.md'), 'Title: X\n---\nBody\n');
  const r = importArticle(dir, { outDir: path.join(root, 'out'), creatorsDir: root, dryRun: true });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes('Summary')));
  assert.ok(r.errors.some((e) => e.includes('Division')));
});
