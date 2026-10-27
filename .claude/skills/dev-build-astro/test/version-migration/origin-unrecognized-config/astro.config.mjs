import sitemap from '@astrojs/sitemap';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');

export default defineConfig({
  site: 'https://example.com',
  integrations: [
    sitemap(),
    {
      name: 'sitemap-finalizer',
      hooks: {
        'astro:build:done': ({ dir }) => {
          finalizeSitemapOutput(fileURLToPath(dir));
        },
      },
    },
  ],
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'file',
    assets: '_assets',
    inlineStylesheets: 'auto',
  },
  compressHTML: true,
  server: {
    port: 4321,
    host: true,
  },
});
