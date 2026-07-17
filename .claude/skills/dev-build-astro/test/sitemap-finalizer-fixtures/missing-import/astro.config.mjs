import { fileURLToPath } from 'node:url';

export default {
  hooks: {
    'astro:build:done': ({ dir }) => {
      finalizeSitemapOutput(fileURLToPath(dir));
    },
  },
};
