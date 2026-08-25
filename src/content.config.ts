import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

const modules = defineCollection({
  loader: glob({ base: './src/content/modules', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),

    shortTitle: z.string(),

    order: z.number().int().positive(),

    summary: z.string(),

    outcomes: z.array(z.string()).min(2),

    readAlongside: z.string().optional(),
  }),
});

const lessons = defineCollection({
  loader: glob({ base: './src/content/lessons', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    module: reference('modules'),

    order: z.number().int().positive(),
    summary: z.string(),

    minutes: z.number().int().positive(),

    objectives: z.array(z.string()).min(1),
    furtherReading: z
      .array(z.object({ label: z.string(), href: z.string().url() }))
      .default([]),
    draft: z.boolean().default(false),
  }),
});

const labs = defineCollection({
  loader: glob({ base: './src/content/labs', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    module: reference('modules'),
    order: z.number().int().positive(),
    summary: z.string(),
    difficulty: z.enum(['warmup', 'core', 'stretch']),

    minutes: z.number().int().positive(),

    code: z.string(),

    after: reference('lessons').optional(),
  }),
});

const assignments = defineCollection({
  loader: glob({ base: './src/content/assignments', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    module: reference('modules'),
    order: z.number().int().positive(),

    prompt: z.string(),
    difficulty: z.enum(['warmup', 'core', 'stretch']),

    topics: z.array(z.string()).default([]),
  }),
});

const glossary = defineCollection({
  loader: glob({ base: './src/content/glossary', pattern: '**/*.md' }),
  schema: z.object({
    term: z.string(),

    aka: z.array(z.string()).default([]),

    short: z.string(),
    seeAlso: z.array(z.string()).default([]),
  }),
});

export const collections = { modules, lessons, labs, assignments, glossary };
