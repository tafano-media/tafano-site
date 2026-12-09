import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { DIVISION_KEYS } from './data/divisions';

// Markdown only (.md). MDX is deliberately not enabled (Section 13.4).

const publications = defineCollection({
  loader: glob({ base: './src/content/publications', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string().max(200),
      division: z.enum(DIVISION_KEYS),
      media_type: z.enum(['article', 'guide', 'review', 'interview', 'book', 'film', 'game', 'video']).default('article'),
      author: reference('creators').optional(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      heroImage: image().optional(),
      heroAlt: z.string().optional(),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
    }),
});

const creators = defineCollection({
  loader: glob({ base: './src/content/creators', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      bio: z.string().optional(),
      avatar: image().optional(),
      divisions: z.array(z.enum(DIVISION_KEYS)).default([]),
      patreon: z.url().optional(),
    }),
});

// Landing-page copy for each division (editable in the CMS).
const divisionPages = defineCollection({
  loader: glob({ base: './src/content/divisions', pattern: '*.md' }),
  schema: ({ image }) =>
    z.object({
      division: z.enum(DIVISION_KEYS),
      title: z.string(),
      description: z.string().max(200),
      heroHeading: z.string(),
      heroImage: image(),
      heroAlt: z.string().default(''),
      gallery: z.array(z.object({ image: image(), alt: z.string().default('') })).default([]),
    }),
});

export const collections = { publications, creators, divisionPages };
