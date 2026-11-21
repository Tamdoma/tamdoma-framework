import { defineConfig } from 'astro/config';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const buildOrigin = require('./build-origin.cjs');

export default defineConfig({
  site: 'http://localhost',
  output: 'static',
  integrations: [buildOrigin],
});
