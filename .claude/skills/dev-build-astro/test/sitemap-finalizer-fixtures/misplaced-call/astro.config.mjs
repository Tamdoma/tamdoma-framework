import { fileURLToPath } from 'node:url';
import finalizeSitemapOutput from './sitemap-finalizer.cjs';

// eslint-disable-next-line no-undef -- keeps the intentionally misplaced call unbound in this negative fixture
finalizeSitemapOutput(fileURLToPath(dir));

export default {
  hooks: {
    'astro:build:done': ({ dir }) => {
      console.log(fileURLToPath(dir));
    }
  }
};
