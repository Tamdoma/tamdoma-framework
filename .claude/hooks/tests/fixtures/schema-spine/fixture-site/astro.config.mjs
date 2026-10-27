// Minimal schema-spine fixture site: static output, directory format so every
// route lands at dist/<route>/index.html, and the build-origin integration
// (kit pattern-build-origin.cjs, byte-identical) writes the .build-*.json
// records assertDistRoot consumes.
import { defineConfig } from 'astro/config';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const buildOrigin = require('./build-origin.cjs');

export default defineConfig({
  site: 'https://spine.example.com',
  output: 'static',
  trailingSlash: 'always',
  integrations: [buildOrigin],
});
