import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * The curriculum is data, not hardcoded navigation. Every ordering, label and
 * cross-link in the site is derived from these collections, and the Zod
 * schemas below are the contract: if a lesson points at a module that doesn't
 * exist, or two lessons claim the same slot, the build fails rather than
 * silently shipping a broken syllabus.
 */

const modules = defineCollection({
  loader: glob({ base: './src/content/modules', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    /** Short label used in the sidebar and breadcrumbs. */
    shortTitle: z.string(),
    /** 1-based position in the course. Must be unique. */
    order: z.number().int().positive(),
    /** One sentence for cards and meta descriptions. */
    summary: z.string(),
    /** What the learner can do by the end. Rendered as the module contract. */
    outcomes: z.array(z.string()).min(2),
    /** Chapters of DDIA this module runs alongside, for the companion note. */
    readAlongside: z.string().optional(),
  }),
});

const lessons = defineCollection({
  loader: glob({ base: './src/content/lessons', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    module: reference('modules'),
    /** 1-based position within the module. Must be unique per module. */
    order: z.number().int().positive(),
    summary: z.string(),
    /** Honest reading estimate in minutes, excluding labs. */
    minutes: z.number().int().positive(),
    /** 2-4 concrete things this lesson teaches. Shown before the prose. */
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
    /** Minutes of hands-on work, not reading. */
    minutes: z.number().int().positive(),
    /**
     * Basename of the directory under src/labs/ holding starter.js,
     * tests.js and solution.js. Verified to exist at build time.
     */
    code: z.string(),
    /** Lesson the lab follows on from, for "next up" prompts. */
    after: reference('lessons').optional(),
  }),
});

const assignments = defineCollection({
  loader: glob({ base: './src/content/assignments', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    module: reference('modules'),
    order: z.number().int().positive(),
    /** The question, in one line, for the practice index. */
    prompt: z.string(),
    difficulty: z.enum(['warmup', 'core', 'stretch']),
    /** Tags used to group the practice page and power the glossary links. */
    topics: z.array(z.string()).default([]),
  }),
});

const glossary = defineCollection({
  loader: glob({ base: './src/content/glossary', pattern: '**/*.md' }),
  schema: z.object({
    term: z.string(),
    /** Alternate spellings and abbreviations that should resolve here. */
    aka: z.array(z.string()).default([]),
    /** One-sentence definition shown in tooltips and the index. */
    short: z.string(),
    seeAlso: z.array(z.string()).default([]),
  }),
});

export const collections = { modules, lessons, labs, assignments, glossary };
