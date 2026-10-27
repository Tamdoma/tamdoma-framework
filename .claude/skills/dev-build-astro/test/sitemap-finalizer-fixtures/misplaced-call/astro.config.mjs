import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');

// eslint-disable-next-line no-undef -- keeps the intentionally misplaced call unbound in this negative fixture
finalizeSitemapOutput(fileURLToPath(dir));

export default {
  hooks: {
    'astro:build:done': ({ dir }) => {
      console.log(fileURLToPath(dir));
    }
  }
};
