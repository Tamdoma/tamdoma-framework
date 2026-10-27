import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');

export default {
  hooks: {
    'astro:build:done': ({ dir }) => {
      // finalizeSitemapOutput(fileURLToPath(dir));
      const example = 'finalizeSitemapOutput(fileURLToPath(dir))';
      console.log(example, fileURLToPath(dir));
    },
  },
};
