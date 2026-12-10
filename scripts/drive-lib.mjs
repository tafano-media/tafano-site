// Shared helpers for the Google Drive content workflow (docs/google-drive.md).
// Pure functions only, no network and no third-party packages, so the
// importer can run on untrusted Drive content without any secrets around.
import { DIVISION_KEYS, divisions } from '../src/data/divisions.ts';

export { DIVISION_KEYS, divisions };

export const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
export const VIDEO_EXT = new Set(['.mp4', '.mov', '.m4v', '.avi', '.mkv', '.webm', '.wmv', '.mpg', '.mpeg']);
export const TEXT_EXT = new Set(['.md', '.markdown', '.txt']);
export const MEDIA_TYPES = ['article', 'guide', 'review', 'interview', 'book', 'film', 'game', 'video'];
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

// Drive folder name for a division, e.g. "Health & Medical (health)".
// The key in brackets is what the importer reads; the name is for people.
export function divisionFolderName(d) {
  return `${d.shortName} (${d.key})`;
}

// The Drive folder tree, built from src/data/divisions.ts so a new division
// added there appears here automatically. Nothing counts divisions.
export function driveLayout(root = 'Tafano Website') {
  return {
    name: root,
    children: [
      { name: '00 Start here', note: 'How to use this Drive (copy of docs/google-drive.md)' },
      { name: 'Inbox', note: 'Drop anything here; Claude files it into the right place' },
      { name: 'Templates', note: 'Article template and creator template' },
      {
        name: 'Divisions',
        children: divisions.map((d) => ({
          name: divisionFolderName(d),
          children: [
            {
              name: 'Articles',
              children: [
                { name: '1 Drafts', note: 'One folder per article: the article doc plus its images' },
                { name: '2 Ready to publish', note: 'Move an article folder here when it is finished' },
                { name: '3 Published', note: 'Claude moves it here after the pull request merges' },
              ],
            },
            { name: 'Division page', note: 'Banner and gallery photos, page text' },
            { name: 'Videos', note: 'Video masters. Stay on Drive or YouTube, never copied to Git' },
          ],
        })),
      },
      { name: 'Creators', note: 'One folder per creator: profile doc plus photo' },
      { name: 'Brand assets', note: 'Logos, colours, fonts' },
    ],
  };
}

export function renderTree(node, prefix = '', isLast = true, isRoot = true) {
  const line = isRoot ? `${node.name}/` : `${prefix}${isLast ? '└── ' : '├── '}${node.name}/${node.note ? `   ${node.note}` : ''}`;
  const out = [line];
  const kids = node.children ?? [];
  const nextPrefix = isRoot ? '' : prefix + (isLast ? '    ' : '│   ');
  kids.forEach((k, i) => out.push(...renderTree(k, nextPrefix, i === kids.length - 1, false)));
  return out;
}

export function slugify(s) {
  return String(s)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

// Find the division from metadata ("tech", "Tech", "Tafano Tech") or from a
// folder path segment such as "Tech (tech)".
export function resolveDivision(value, pathSegments = []) {
  const tryOne = (v) => {
    if (!v) return undefined;
    const s = String(v).trim();
    const bracket = s.match(/\(([a-z0-9-]+)\)\s*$/);
    const cand = bracket ? bracket[1] : s;
    const low = cand.toLowerCase();
    return divisions.find((d) => d.key === low || d.shortName.toLowerCase() === low || d.name.toLowerCase() === low)?.key;
  };
  return tryOne(value) ?? [...pathSegments].reverse().map(tryOne).find(Boolean);
}

const FIELD_ALIASES = {
  title: 'title',
  summary: 'description',
  description: 'description',
  division: 'division',
  type: 'media_type',
  'media type': 'media_type',
  author: 'author',
  'publish date': 'pubDate',
  date: 'pubDate',
  'updated date': 'updatedDate',
  tags: 'tags',
  'hero image': 'heroImage',
  'hero image description': 'heroAlt',
  'hero alt': 'heroAlt',
  'alt text': 'heroAlt',
  draft: 'draft',
  slug: 'slug',
};

const SEPARATOR = /^\s*(\\?-){3,}\s*$|^\s*(\\?\*\s*){3,}$|^\s*(\\?_){3,}\s*$/;

// Split a Drive article into its metadata header and Markdown body.
// The header is "Key: value" lines (bold keys from Google Docs are fine),
// ended by a line of --- . Without a separator, the leading Key: value
// lines are taken as the header.
export function parseArticle(text) {
  const lines = text.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').split('\n');
  const meta = {};
  const unknown = [];
  let i = 0;
  while (i < lines.length && lines[i].trim() === '') i++;
  // Google Docs sometimes exports a leading "# Title" heading; accept it.
  const h1 = lines[i]?.match(/^#\s+(.+)/);
  if (h1) {
    meta.title = clean(h1[1]);
    i++;
  }
  for (; i < lines.length; i++) {
    const raw = lines[i];
    if (raw.trim() === '') continue;
    if (SEPARATOR.test(raw)) {
      i++;
      break;
    }
    const m = clean(raw).match(/^([A-Za-z][A-Za-z ]{0,30}?)\s*:\s*(.*)$/);
    if (!m) break;
    const key = FIELD_ALIASES[m[1].trim().toLowerCase()];
    if (key) meta[key] = m[2].trim();
    else unknown.push(m[1].trim());
  }
  const body = lines.slice(i).join('\n').replace(/^\n+/, '').replace(/\s+$/, '') + '\n';
  return { meta, body, unknown };
}

function clean(s) {
  return s
    .replace(/\*\*|__/g, '')
    .replace(/\\([\\`*_{}\[\]()#+\-.!:])/g, '$1')
    .trim();
}

export function parseBool(v) {
  return /^(y|yes|true|1)$/i.test(String(v ?? '').trim());
}

export function parseDate(v) {
  if (!v) return undefined;
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) {
    m = s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/); // UK order: 10/12/2026
    if (m) m = [m[0], m[3], m[2], m[1]];
  }
  if (!m) {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10);
  }
  const [, y, mo, d] = m;
  const iso = `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  return Number.isNaN(new Date(iso).getTime()) ? null : iso;
}

// YAML double-quoted scalar.
export function yamlString(s) {
  return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ') + '"';
}
