import { fileURLToPath } from 'node:url';

export default {
  hooks: {
    'astro:build:done': ({ dir }) => {
      // eslint-disable-next-line no-undef -- keeps the intentionally missing import unbound in this negative fixture
      finalizeSitemapOutput(fileURLToPath(dir));
    }
  }
};
