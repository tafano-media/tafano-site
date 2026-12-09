// The ten Tafano divisions. This is the single source of truth for division
// metadata (name, colour, tone, URL). Division *page copy* lives in
// src/content/divisions/*.md so it can be edited in the CMS, and every
// list of publications is pulled from the `publications` collection by its
// `division` field — never hardcoded (Section 0 golden rule).
//
// Colours: the harmonised palette already live on tafano.co.uk (unified
// around the logo purple, each checked for WCAG AA contrast with white
// text). Section 1's named colours map onto them.
// `path` keeps the existing IONOS URLs so no redirects are needed.

export const DIVISION_KEYS = [
  'health',
  'tech',
  'gaming',
  'film-tv',
  'books-writing',
  'community',
  'travel',
  'cooking',
  'children',
  'arts-crafts',
] as const;

export type DivisionKey = (typeof DIVISION_KEYS)[number];

export interface Division {
  key: DivisionKey;
  name: string;
  shortName: string;
  path: string;
  accent: string;
  accentName: string;
  tone: string;
  tagline: string;
}

export const divisions: Division[] = [
  { key: 'health', name: 'Tafano Health & Medical', shortName: 'Health & Medical', path: 'tafano-health-and-medical', accent: '#1C7870', accentName: 'Teal', tone: 'Authoritative / Academic', tagline: 'Evidence-based longevity, wellness trends, and practitioner interviews.' },
  { key: 'tech', name: 'Tafano Tech', shortName: 'Tech', path: 'tafano-tech', accent: '#1C2A78', accentName: 'Blue', tone: 'Professional / Analytical', tagline: 'Agentic AI and the creator-economy software stack.' },
  { key: 'gaming', name: 'Tafano Gaming', shortName: 'Gaming', path: 'tafano-gaming', accent: '#1C7822', accentName: 'Green', tone: 'Energetic / Engaging', tagline: 'Indie spotlights, eSports commentary, and patch-note analysis.' },
  { key: 'film-tv', name: 'Tafano Film & TV', shortName: 'Film & TV', path: 'tafano-film-and-tv', accent: '#781C1C', accentName: 'Deep Red', tone: 'Insightful / Professional', tagline: 'Independent cinema, screenwriting resources, and festival circuits.' },
  { key: 'books-writing', name: 'Tafano Books & Writing', shortName: 'Books & Writing', path: 'tafano-books-and-writing', accent: '#78421C', accentName: 'Orange', tone: 'Literary / Informative', tagline: 'Author spotlights, self-publishing guides, and literary reviews.' },
  { key: 'community', name: 'Tafano Community', shortName: 'Community', path: 'tafano-community', accent: '#4C1C78', accentName: 'Purple', tone: 'Inspiring / Community-Focused', tagline: 'Creator spotlights, Patreon updates, and events.' },
  { key: 'travel', name: 'Tafano Travel', shortName: 'Travel', path: 'tafano-travel', accent: '#785A1C', accentName: 'Gold', tone: 'Adventurous / Practical', tagline: 'Slow travel, eSIM guides, and pet-friendly routes.' },
  { key: 'cooking', name: 'Tafano Cooking', shortName: 'Cooking', path: 'tafano-cooking', accent: '#5E781C', accentName: 'Olive', tone: 'Warm / Helpful', tagline: 'Budget meal prep and global recipes on a real budget.' },
  { key: 'children', name: 'Tafano Children', shortName: 'Children', path: 'tafano-children', accent: '#78611C', accentName: 'Yellow', tone: 'Friendly / Educational', tagline: 'Educational reviews, safe-streaming guides, and crafts for parents.' },
  { key: 'arts-crafts', name: 'Tafano Arts & Crafts', shortName: 'Arts & Crafts', path: 'tafano-arts-and-crafts', accent: '#78281C', accentName: 'Coral', tone: 'Creative / Inspiring', tagline: 'DIY tutorials, upcycling, and artisan spotlights.' },
];

export function getDivision(key: string): Division {
  const d = divisions.find((x) => x.key === key);
  if (!d) throw new Error(`Unknown division: ${key}`);
  return d;
}
