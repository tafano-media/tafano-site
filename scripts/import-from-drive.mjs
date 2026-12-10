// Import one article folder copied from Google Drive into the site.
//
//   node scripts/import-from-drive.mjs <article-folder> [--division <key>] [--update] [--dry-run]
//
// The folder holds one text file (the article, exported from Google Docs as
// Markdown, or a .md/.txt file) plus its images. Videos in the folder are
// never copied into Git; they are listed so they can be linked from Drive or
// YouTube instead. See docs/google-drive.md for the article format.
//
// Writes only to src/content/publications/: <slug>.md plus <slug>-*.jpg etc.
// next to it, which is the layout the CMS uses, so imported articles stay
// editable in the CMS. Prints a JSON report on stdout.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  IMAGE_EXT,
  MAX_IMAGE_BYTES,
  MEDIA_TYPES,
  TEXT_EXT,
  VIDEO_EXT,
  parseArticle,
  parseBool,
  parseDate,
  resolveDivision,
  slugify,
  yamlString,
} from './drive-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function importArticle(srcDir, opts = {}) {
  const outDir = opts.outDir ?? path.join(ROOT, 'src/content/publications');
  const creatorsDir = opts.creatorsDir ?? path.join(ROOT, 'src/content/creators');
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const errors = [];
  const warnings = [];

  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const e of entries) {
    if (e.isSymbolicLink()) throw new Error(`Refusing symlink in source folder: ${e.name}`);
  }
  const files = entries.filter((e) => e.isFile()).map((e) => e.name);
  const ext = (f) => path.extname(f).toLowerCase();
  const textFiles = files.filter((f) => TEXT_EXT.has(ext(f)));
  const images = files.filter((f) => IMAGE_EXT.has(ext(f)));
  const videos = files.filter((f) => VIDEO_EXT.has(ext(f)));
  const ignored = files.filter((f) => !textFiles.includes(f) && !images.includes(f) && !videos.includes(f));

  if (textFiles.length !== 1) {
    throw new Error(`Expected exactly one article text file (.md/.txt) in ${srcDir}, found ${textFiles.length}`);
  }
  const { meta, body: rawBody, unknown } = parseArticle(fs.readFileSync(path.join(srcDir, textFiles[0]), 'utf8'));
  if (unknown.length) warnings.push(`Ignored unknown header fields: ${unknown.join(', ')}`);

  // Required fields
  if (!meta.title) errors.push('Missing "Title:"');
  if (!meta.description) errors.push('Missing "Summary:"');
  else if (meta.description.length > 200) errors.push(`Summary is ${meta.description.length} characters; the limit is 200`);

  const segments = path.resolve(srcDir).split(path.sep);
  const division = opts.division ? resolveDivision(opts.division) : resolveDivision(meta.division, segments);
  if (!division) errors.push('Division not found: put the article under a division folder or add "Division:"');

  const mediaType = (meta.media_type ?? 'article').toLowerCase();
  if (!MEDIA_TYPES.includes(mediaType)) errors.push(`Type must be one of: ${MEDIA_TYPES.join(', ')}`);

  const pubDate = meta.pubDate ? parseDate(meta.pubDate) : today;
  if (pubDate === null) errors.push(`Could not read publish date "${meta.pubDate}" (use YYYY-MM-DD)`);
  const updatedDate = meta.updatedDate ? parseDate(meta.updatedDate) : undefined;
  if (updatedDate === null) errors.push(`Could not read updated date "${meta.updatedDate}"`);

  const slug = slugify(meta.slug || path.basename(path.resolve(srcDir)).replace(/^\d{4}-\d{2}(-\d{2})?-/, '') || meta.title || '');
  if (!slug) errors.push('Could not make a URL slug from the folder name or title');

  let author;
  if (meta.author) {
    const a = slugify(meta.author);
    if (fs.existsSync(path.join(creatorsDir, `${a}.md`))) author = a;
    else warnings.push(`Author "${meta.author}" has no creator profile yet (src/content/creators/${a}.md); left blank`);
  }

  const tags = (meta.tags ?? '').split(/[,;]/).map((t) => t.trim()).filter(Boolean);
  const draft = parseBool(meta.draft);

  if (errors.length) return { ok: false, errors, warnings };

  const mdPath = path.join(outDir, `${slug}.md`);
  const exists = fs.existsSync(mdPath);
  if (exists && !opts.update) {
    return { ok: false, errors: [`${path.relative(ROOT, mdPath)} already exists; pass --update to replace it`], warnings };
  }

  // Images: copy those referenced in the body (or named as hero) and rename
  // to <slug>-<name>.<ext> so they cannot collide with other articles.
  const toWrite = []; // [destName, Buffer]
  const used = new Map(); // source name (lowercase) -> dest name
  const destFor = (srcName) => {
    const key = srcName.toLowerCase();
    if (!used.has(key)) {
      const base = slugify(path.basename(srcName, path.extname(srcName))) || 'image';
      let dest = `${slug}-${base}${ext(srcName) === '.jpeg' ? '.jpg' : ext(srcName)}`;
      let n = 2;
      while ([...used.values()].includes(dest)) dest = `${slug}-${base}-${n++}${ext(srcName)}`;
      used.set(key, dest);
    }
    return used.get(key);
  };
  const imageByName = new Map(images.map((f) => [f.toLowerCase(), f]));
  const addImageFile = (name) => {
    const real = imageByName.get(path.basename(decodeURI(name)).toLowerCase());
    if (!real) return undefined;
    const buf = fs.readFileSync(path.join(srcDir, real));
    if (buf.length > MAX_IMAGE_BYTES) {
      errors.push(`${real} is ${(buf.length / 1048576).toFixed(1)} MB; keep images under ${MAX_IMAGE_BYTES / 1048576} MB`);
      return undefined;
    }
    const dest = destFor(real);
    if (!toWrite.some(([d]) => d === dest)) toWrite.push([dest, buf]);
    return dest;
  };

  // Google Docs Markdown export embeds images as base64 reference
  // definitions: "[image1]: <data:image/png;base64,....>". Extract them.
  let dataCount = 0;
  const dataRefs = new Map();
  let body = rawBody.replace(/^\[([^\]]+)\]:\s*<?data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=\s]+?)>?\s*$/gim, (_, id, type, b64) => {
    const buf = Buffer.from(b64.replace(/\s+/g, ''), 'base64');
    const dest = `${slug}-embedded-${++dataCount}.${type === 'jpeg' ? 'jpg' : type}`;
    if (buf.length > MAX_IMAGE_BYTES) errors.push(`Embedded image ${id} is over ${MAX_IMAGE_BYTES / 1048576} MB`);
    else toWrite.push([dest, buf]);
    dataRefs.set(id.toLowerCase(), dest);
    return '';
  });
  body = body.replace(/!\[([^\]]*)\]\[([^\]]+)\]/g, (m, alt, id) => {
    const dest = dataRefs.get(id.toLowerCase());
    return dest ? `![${alt}](./${dest})` : m;
  });
  body = body.replace(/!\[([^\]]*)\]\(\s*<?data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)>?\s*\)/g, (_, alt, type, b64) => {
    const dest = `${slug}-embedded-${++dataCount}.${type === 'jpeg' ? 'jpg' : type}`;
    toWrite.push([dest, Buffer.from(b64, 'base64')]);
    return `![${alt}](./${dest})`;
  });
  // Local image references: ![alt](photo.jpg)
  // Drive file names often contain spaces, so accept them inside the brackets.
  body = body.replace(/!\[([^\]]*)\]\(\s*(?:<([^>]+)>|([^)"]+?))(\s+"[^"]*")?\s*\)/g, (m, alt, angled, bare, title = '') => {
    const ref = (angled ?? bare).trim();
    if (/^(https?:|\.\/[^/]+$|data:)/i.test(ref) && !imageByName.has(path.basename(ref).toLowerCase())) {
      if (/^https?:/i.test(ref)) warnings.push(`Remote image left as a link, not imported: ${ref}`);
      return m;
    }
    const dest = addImageFile(ref);
    if (!dest) {
      warnings.push(`Image "${ref}" is not in the folder; reference left unchanged`);
      return m;
    }
    if (!alt) warnings.push(`Image ${ref} has no description (alt text)`);
    return `![${alt}](./${dest}${title})`;
  });
  body = body.replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '') + '\n';

  // Hero image: named in the header, else a file called hero.*
  let heroImage;
  const heroName = meta.heroImage || images.find((f) => /^hero\./i.test(f));
  if (heroName) {
    heroImage = addImageFile(heroName);
    if (!heroImage) warnings.push(`Hero image "${heroName}" not found in the folder`);
    else if (!meta.heroAlt) warnings.push('Hero image has no "Hero image description:" (alt text)');
  }

  const unusedImages = images.filter((f) => !used.has(f.toLowerCase()));
  if (unusedImages.length) warnings.push(`Images in the folder but not used: ${unusedImages.join(', ')}`);
  if (videos.length) warnings.push(`Videos are not copied to Git (link them from Drive/YouTube): ${videos.join(', ')}`);
  if (ignored.length) warnings.push(`Other files ignored: ${ignored.join(', ')}`);

  if (errors.length) return { ok: false, errors, warnings };

  // Keep the original publish date when updating.
  let finalPub = pubDate;
  let finalUpdated = updatedDate;
  if (exists) {
    const old = fs.readFileSync(mdPath, 'utf8').match(/^pubDate:\s*"?(\d{4}-\d{2}-\d{2})/m);
    if (old && !meta.pubDate) finalPub = old[1];
    if (!finalUpdated) finalUpdated = today;
  }

  const fm = [
    '---',
    `title: ${yamlString(meta.title)}`,
    `description: ${yamlString(meta.description)}`,
    `division: ${division}`,
    `media_type: ${mediaType}`,
    author ? `author: ${author}` : null,
    `pubDate: ${finalPub}`,
    finalUpdated ? `updatedDate: ${finalUpdated}` : null,
    heroImage ? `heroImage: ./${heroImage}` : null,
    heroImage && meta.heroAlt ? `heroAlt: ${yamlString(meta.heroAlt)}` : null,
    tags.length ? `tags:\n${tags.map((t) => `  - ${yamlString(t)}`).join('\n')}` : null,
    `draft: ${draft}`,
    '---',
    '',
  ]
    .filter((l) => l !== null)
    .join('\n');

  const written = [path.relative(ROOT, mdPath), ...toWrite.map(([d]) => path.relative(ROOT, path.join(outDir, d)))];
  if (!opts.dryRun) {
    fs.mkdirSync(outDir, { recursive: true });
    for (const [dest, buf] of toWrite) fs.writeFileSync(path.join(outDir, dest), buf);
    fs.writeFileSync(mdPath, fm + body);
  }
  return { ok: true, slug, division, draft, updated: exists, written, videos, warnings };
}

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opts = {};
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--') continue;
    else if (args[i] === '--update') opts.update = true;
    else if (args[i] === '--dry-run') opts.dryRun = true;
    else if (args[i] === '--division') opts.division = args[++i];
    else pos.push(args[i]);
  }
  if (pos.length !== 1) {
    console.error('Usage: node scripts/import-from-drive.mjs <article-folder> [--division <key>] [--update] [--dry-run]');
    process.exit(2);
  }
  try {
    const r = importArticle(pos[0], opts);
    console.log(JSON.stringify(r, null, 2));
    process.exit(r.ok ? 0 : 1);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
