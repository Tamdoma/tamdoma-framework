import { fileURLToPath } from 'node:url';
import finalizeSitemapOutput from './sitemap-finalizer.cjs';

finalizeSitemapOutput(fileURLToPath(dir));

export default {
  hooks: {
    'astro:build:done': ({ dir }) => {
      console.log(fileURLToPath(dir));
    },
  },
};
