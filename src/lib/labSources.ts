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
