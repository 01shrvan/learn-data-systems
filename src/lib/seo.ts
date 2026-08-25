/**
 * Structured data builders.
 *
 * Search engines and answer engines both read schema.org JSON-LD, and a course
 * is one of the few things with a genuinely useful vocabulary — Course,
 * LearningResource and BreadcrumbList all describe exactly what these pages
 * are. Everything here is derived from the content collections, so the markup
 * cannot drift away from the syllabus.
 */

export const SITE = {
  name: 'Learn Data Systems',
  tagline: 'Everything above the database is easy. This is the hard part.',
  description:
    'An original, hands-on course on how data systems actually work — reliability and scale, data models, storage engines, and schema evolution. Short lessons, interactive simulators, and labs you write in the browser.',
  author: 'Shrvan Benke',
  repo: 'https://github.com/01shrvan/learn-data-systems',
  locale: 'en_GB',
  /** Language of the content, for hreflang and the html lang attribute. */
  lang: 'en',
} as const;

type Json = Record<string, unknown>;

const abs = (path: string, site: URL) => new URL(path, site).href;

/** Identity of the course itself, referenced by every lesson page. */
export function courseSchema(
  site: URL,
  opts: { moduleCount: number; lessonCount: number; totalMinutes: number },
): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    '@id': abs('/#course', site),
    name: SITE.name,
    description: SITE.description,
    url: abs('/', site),
    inLanguage: SITE.lang,
    isAccessibleForFree: true,
    learningResourceType: 'Course',
    educationalLevel: 'Intermediate',
    teaches: [
      'Reliability, scalability and maintainability',
      'Data models and query languages',
      'Storage engines and indexing',
      'Data encoding and schema evolution',
    ],
    provider: {
      '@type': 'Person',
      name: SITE.author,
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      courseWorkload: `PT${Math.round(opts.totalMinutes)}M`,
    },
    numberOfLessons: opts.lessonCount,
    syllabusSections: opts.moduleCount,
  };
}

/** A single lesson or lab, tied back to the course. */
export function lessonSchema(
  site: URL,
  opts: {
    title: string;
    description: string;
    path: string;
    minutes: number;
    position: number;
    kind: 'lesson' | 'lab' | 'practice';
  },
): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: opts.title,
    description: opts.description,
    url: abs(opts.path, site),
    inLanguage: SITE.lang,
    isAccessibleForFree: true,
    learningResourceType:
      opts.kind === 'lab' ? 'Exercise' : opts.kind === 'practice' ? 'Problem set' : 'Lesson',
    timeRequired: `PT${opts.minutes}M`,
    position: opts.position,
    isPartOf: { '@id': abs('/#course', site) },
    author: { '@type': 'Person', name: SITE.author },
  };
}

export interface Crumb {
  label: string;
  href: string;
}

export function breadcrumbSchema(site: URL, crumbs: Crumb[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.label,
      item: abs(crumb.href, site),
    })),
  };
}

/** Site-level identity, emitted once on the home page. */
export function websiteSchema(site: URL): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': abs('/#website', site),
    name: SITE.name,
    url: abs('/', site),
    description: SITE.description,
    inLanguage: SITE.lang,
    author: { '@type': 'Person', name: SITE.author },
  };
}

/** A glossary, which answer engines are unusually happy to cite from. */
export function glossarySchema(
  site: URL,
  terms: { term: string; short: string; slug: string }[],
): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    '@id': abs('/glossary#set', site),
    name: `${SITE.name} glossary`,
    url: abs('/glossary', site),
    inLanguage: SITE.lang,
    hasDefinedTerm: terms.map((entry) => ({
      '@type': 'DefinedTerm',
      name: entry.term,
      description: entry.short,
      url: abs(`/glossary#${entry.slug}`, site),
      inDefinedTermSet: { '@id': abs('/glossary#set', site) },
    })),
  };
}
