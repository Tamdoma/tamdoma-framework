import { defineConfig } from 'astro/config';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// Build origin record: the leak gate's --dist-root acceptance needs
// dist/.build-origin.json plus .build-published.json from the same build.
const buildOrigin = require('../../../kit/pattern-build-origin.cjs');

export default defineConfig({
  site: 'http://localhost',
  output: 'static',
  integrations: [buildOrigin],
});
