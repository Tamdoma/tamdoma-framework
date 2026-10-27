import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import buildOrigin from './build-origin.cjs';
import finalizeSitemapOutput from './sitemap-finalizer.cjs';
import writePageMap from './page-map-writer.cjs';
import resolveSiteUrl from './site-url.cjs';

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
