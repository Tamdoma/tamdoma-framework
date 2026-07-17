import { fileURLToPath } from 'node:url';
import finalizeSitemapOutput from './sitemap-finalizer.cjs';

export default {
  hooks: {
    'astro:build:done': ({ dir }) => {
      finalizeSitemapOutput(fileURLToPath(dir));
    },
  },
};
