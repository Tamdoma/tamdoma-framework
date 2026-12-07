import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

const require = createRequire(import.meta.url);
const buildOrigin = require('./build-origin.cjs');
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');
const writePageMap = require('./page-map-writer.cjs');
const resolveSiteUrl = require('./site-url.cjs');

export default defineConfig({
  site: resolveSiteUrl(process.env, loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '')),
  integrations: [
    buildOrigin,
    {
      name: 'sitemap-finalizer',
      hooks: {
        'astro:build:done': ({ dir }) => {
          finalizeSitemapOutput(fileURLToPath(dir));
        },
      },
    },
    {
      name: 'page-map',
      hooks: {
        'astro:build:done': () => {
          writePageMap(fileURLToPath(new URL('.', import.meta.url)));
        },
      },
    },
  ],
});
