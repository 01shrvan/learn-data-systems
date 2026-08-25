/**
 * Generates the brand assets that cannot be authored as plain markup: the
 * favicons, the maskable app icons, and the Open Graph card.
 *
 * Everything derives from one drawing —  the same cluster mark used in the
 * header — so the tab icon, the install icon and the social card cannot drift
 * apart. Run it whenever the mark or the palette changes.
 *
 *   node scripts/build-brand-assets.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
mkdirSync(publicDir, { recursive: true });

/* Taken from the light theme in app.css. Kept literal here because this script
   runs outside the CSS pipeline and cannot resolve custom properties. */
const STOCK = '#f5f6f8';
const INK = '#1b1f26';
const LIVE = '#1668a8';
const RULE = '#d6dae0';
const INK_SOFT = '#5b636e';

/** The mark's geometry, on a 1080 canvas. Single source for every asset. */
const MARK_GEOMETRY = `<circle cx="535.75" cy="396.32" r="42.05"/>
  <path d="M539.9,578.14c-.57.05-1.15,0-1.72-.1l.83-.83.89.94Z"/>
  <path d="M737.19,688.42c.99,27.44-20.46,50.46-47.9,51.39-27.44.99-50.46-20.46-51.39-47.9-.05-1.35-.05-2.71,0-4.06,1.09-49.05-60.61-107.16-98.78-109.56.31,0,.57,0,.89-.05l-.1-.1-.89-.94-.83.83-.21.21c.36,0,.78.05,1.15.05-38.27,1.67-101.33,59.67-100.34,108.98v1.15c0,26.61-21.09,48.63-47.96,49.57-27.39.99-50.4-20.46-51.39-47.9-.94-27.44,20.52-50.46,47.96-51.39,1.35-.05,2.71-.05,4.01,0,49.57,1.09,108.36-61.91,109.66-99.92.05-1.93.26-3.8.68-5.68-7.5-38.53-61.76-94.56-108.2-93.57h-1.09c-26.61,0-48.69-21.09-49.62-47.96-.99-27.44,20.46-50.46,47.9-51.39,27.44-.94,50.46,20.52,51.39,47.96.05,1.35.05,2.66,0,4.01-1.09,49.05,60.61,107.16,98.78,109.56,38.27-1.67,101.33-59.67,100.34-108.98v-1.15c0-26.61,21.09-48.63,47.96-49.57,27.39-.94,50.4,20.52,51.39,47.96.94,27.39-20.52,50.4-47.96,51.39-1.35.05-2.71,0-4.01,0-49.57-1.15-108.36,61.86-109.66,99.92-.05,1.93-.26,3.8-.68,5.68,7.45,38.17,60.82,93.52,107,93.52h2.24c26.66,0,48.74,21.14,49.68,47.96Z"/>
  <circle cx="684.42" cy="534.96" r="42.05"/>
  <circle cx="397.11" cy="545" r="42.05"/>
  <circle cx="545.78" cy="683.64" r="42.05"/>`;

/**
 * The mark, scaled into a `box`-sized square with `inset` padding on each side.
 * The source art is drawn on a 1080 canvas, so everything is a transform.
 */
function mark(colour, box, inset = 0) {
  const usable = box - inset * 2;
  const scale = usable / 1080;
  return `<g transform="translate(${inset} ${inset}) scale(${scale})" fill="${colour}">${MARK_GEOMETRY}</g>`;
}


/**
 * A reduced mark for small sizes.
 *
 * The full drawing's connecting path is a hairline at 1080 units; below about
 * 32px it disappears into grey mush and takes the nodes with it. This keeps the
 * four nodes and adds the centre they orbit, at a weight that survives a
 * 16px tab icon while still reading as the same object.
 */
const MARK_SIMPLE = `
  <circle cx="535.75" cy="396.32" r="74"/>
  <circle cx="684.42" cy="534.96" r="74"/>
  <circle cx="397.11" cy="545" r="74"/>
  <circle cx="545.78" cy="683.64" r="74"/>
  <circle cx="540.5" cy="540" r="52"/>`;

function simpleMark(colour, box, inset = 0) {
  const scale = (box - inset * 2) / 1080;
  return `<g transform="translate(${inset} ${inset}) scale(${scale})" fill="${colour}">${MARK_SIMPLE}</g>`;
}

/* ---------- favicon: theme-aware, drawn at 32px ---------- */
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <style>
    .plate { fill: ${STOCK}; }
    .mark { color: ${LIVE}; }
    @media (prefers-color-scheme: dark) {
      .plate { fill: #12161c; }
      .mark { color: #57c9e8; }
    }
  </style>
  <rect class="plate" width="32" height="32" rx="4" />
  <g class="mark">${simpleMark('currentColor', 32, 4)}</g>
</svg>`;

writeFileSync(join(publicDir, 'favicon.svg'), favicon, 'utf8');

/* ---------- raster icons ---------- */
const smallRaster = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="4" fill="${STOCK}" />
  ${simpleMark(LIVE, 32, 4)}
</svg>`;

const largeRaster = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="4" fill="${STOCK}" />
  ${mark(LIVE, 32, 3)}
</svg>`;

/* Maskable icons get padding, because launchers crop to a circle. */
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" fill="${LIVE}" />
  ${mark(STOCK, 32, 7)}
</svg>`;

const rasters = [
  { name: 'favicon-32.png', size: 32, svg: smallRaster },
  { name: 'apple-touch-icon.png', size: 180, svg: maskable },
  { name: 'icon-192.png', size: 192, svg: largeRaster },
  { name: 'icon-512.png', size: 512, svg: largeRaster },
  { name: 'icon-maskable-512.png', size: 512, svg: maskable },
];

/* ---------- Open Graph card ---------- */
const escapeXml = (text) =>
  text.replace(/[<>&'"]/g, (char) =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char],
  );

const gridLines = () => {
  const lines = [];
  for (let x = 0; x <= 1200; x += 40) {
    lines.push(`<path d="M${x} 0 L${x} 630" stroke="${RULE}" stroke-width="1" opacity="0.5"/>`);
  }
  for (let y = 0; y <= 630; y += 40) {
    lines.push(`<path d="M0 ${y} L1200 ${y}" stroke="${RULE}" stroke-width="1" opacity="0.5"/>`);
  }
  return lines.join('');
};

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${STOCK}"/>
  ${gridLines()}

  <g transform="translate(80, 66)">
    ${mark(LIVE, 54, 0)}
  </g>

  <text x="150" y="104" font-family="Geist, Inter, Helvetica, Arial, sans-serif"
        font-size="24" font-weight="500" fill="${INK}" letter-spacing="0.5">
    Learn Data Systems
  </text>

  <text x="80" y="286" font-family="Geist, Inter, Helvetica, Arial, sans-serif"
        font-size="76" font-weight="600" fill="${INK}" letter-spacing="-2">
    ${escapeXml('Everything above the')}
  </text>
  <text x="80" y="372" font-family="Geist, Inter, Helvetica, Arial, sans-serif"
        font-size="76" font-weight="600" fill="${INK}" letter-spacing="-2">
    ${escapeXml('database is easy.')}
  </text>
  <text x="80" y="458" font-family="Geist, Inter, Helvetica, Arial, sans-serif"
        font-size="76" font-weight="600" fill="${LIVE}" letter-spacing="-2">
    ${escapeXml('This is the hard part.')}
  </text>

  <path d="M80 528 L1120 528" stroke="${RULE}" stroke-width="2"/>

  <text x="80" y="576" font-family="Geist Mono, ui-monospace, Menlo, monospace"
        font-size="21" fill="${INK_SOFT}" letter-spacing="2">
    ${escapeXml('4 MODULES  /  19 LESSONS  /  5 BROWSER LABS  /  NO ACCOUNTS')}
  </text>
</svg>`;

const jobs = [
  ...rasters.map(({ name, size, svg }) =>
    sharp(Buffer.from(svg))
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(join(publicDir, name))
      .then(() => name),
  ),
  sharp(Buffer.from(og))
    .png({ compressionLevel: 9 })
    .toFile(join(publicDir, 'og.png'))
    .then(() => 'og.png'),
];

const written = await Promise.all(jobs);
console.log(`wrote favicon.svg, ${written.join(', ')}`);
