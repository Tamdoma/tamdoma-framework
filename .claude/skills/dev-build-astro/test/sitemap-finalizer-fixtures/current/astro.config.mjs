import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import finalizeSitemapOutput from './sitemap-finalizer.cjs';

export default defineConfig({
  integrations: [
    {
      name: 'sitemap-finalizer',
      hooks: {
        'astro:build:done': ({ dir }) => {
          finalizeSitemapOutput(fileURLToPath(dir));
        },
      },
    },
  ],
});
