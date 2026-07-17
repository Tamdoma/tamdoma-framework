import { fileURLToPath } from 'node:url';
import finalizeSitemapOutput from './sitemap-finalizer.cjs';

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
