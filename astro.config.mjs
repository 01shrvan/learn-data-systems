// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://learn-data-systems.vercel.app',
  output: 'static',
  integrations: [mdx(), preact({ compat: false }), sitemap()],
  markdown: {
    shikiConfig: { theme: 'vesper', wrap: true },
  },
  build: { inlineStylesheets: 'auto' },
  vite: {
    plugins: [tailwindcss()],
    worker: { format: 'es' },
  },
});
