/**
 * Loads the three files that make up each lab's code, as raw text.
 *
 * Lab source lives in `src/labs/<slug>/` rather than in the content collection
 * so it stays real, lintable JavaScript that can be opened and edited (and, if
 * we ever want to, unit-tested) instead of a string escaped inside frontmatter.
 */
const files = import.meta.glob('../labs/**/*.js', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export interface LabSource {
  starter: string;
  tests: string;
  solution: string;
}

function pick(slug: string, name: string): string {
  const key = `../labs/${slug}/${name}.js`;
  const source = files[key];
  if (source === undefined) {
    throw new Error(
      `Lab "${slug}" is missing ${name}.js. Expected it at src/labs/${slug}/${name}.js. ` +
        `Found: ${Object.keys(files).join(', ') || 'nothing'}`,
    );
  }
  return source.replace(/\s+$/, '');
}

export function getLabSource(slug: string): LabSource {
  return {
    starter: pick(slug, 'starter'),
    tests: pick(slug, 'tests'),
    solution: pick(slug, 'solution'),
  };
}
