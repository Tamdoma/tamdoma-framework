import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

const require = createRequire(import.meta.url);
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');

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
