// Content collections: the "database" for this site.
// Each collection reads one JSON file in src/data/ and checks every entry
// against a schema at build time. A typo (a missing speaker, a bad date,
// an unknown format) stops the build with a clear error instead of
// shipping a broken page.
import { defineCollection, reference } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

const speakers = defineCollection({
  loader: file('src/data/speakers.json'),
  schema: z.object({
    name: z.string(),
    profileUrl: z.string().url(),
    photo: z.string().url(),
    photoAlt: z.string(),
  }),
});

const events = defineCollection({
  loader: file('src/data/events.json'),
  schema: z.object({
    name: z.string(),
    url: z.string().url().optional(),
    location: z.string().optional(),
  }),
});

export const FORMATS = ['Talk', 'Panel', 'Workshop', 'Lightning Talk'] as const;

const talks = defineCollection({
  loader: file('src/data/talks.json'),
  schema: z.object({
    title: z.string(),
    // Each ID must match an entry in speakers.json / events.json.
    speakers: z.array(reference('speakers')).min(1),
    event: reference('events'),
    // Local Lincoln time, written as YYYY-MM-DDTHH:mm.
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Use YYYY-MM-DDTHH:mm (Central time)'),
    format: z.enum(FORMATS),
    topics: z.array(z.string()).default([]),
    description: z.string().default(''),
    slidesUrl: z.string().url().optional(),
    videoUrl: z.string().url().optional(),
    legacyUrl: z.string().url().optional(),
  }),
});

export const collections = { speakers, events, talks };
