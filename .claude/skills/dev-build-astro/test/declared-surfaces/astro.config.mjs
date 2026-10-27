import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const buildOrigin = require('./build-origin.cjs');
import { emitSurfacesCss } from './src/lib/surfaces-css.mjs';

// Emit src/styles/surfaces.css from the seeded tokens at config load so every
// build (initial and post-fix) regenerates it from current seeded values.
emitSurfacesCss(fileURLToPath(new URL('.', import.meta.url)));

export default defineConfig({
  site: 'http://localhost',
  integrations: [buildOrigin],
  output: 'static',
  outDir: 'dist-declared',
  trailingSlash: 'never',
});
