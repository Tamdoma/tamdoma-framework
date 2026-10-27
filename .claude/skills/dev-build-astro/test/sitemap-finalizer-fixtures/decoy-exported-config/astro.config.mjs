import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');

const decoy = {
  hooks: {
    'astro:build:done': ({ dir }) => {
      finalizeSitemapOutput(fileURLToPath(dir));
    },
  },
};

export default {
  hooks: {},
  decoy,
};
