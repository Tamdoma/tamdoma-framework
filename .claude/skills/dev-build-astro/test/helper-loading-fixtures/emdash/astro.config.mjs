import { createRequire } from 'node:module';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

const require = createRequire(import.meta.url);
const buildOrigin = require('./build-origin.cjs');
const resolveSiteUrl = require('./site-url.cjs');

export default defineConfig({
  site: resolveSiteUrl(process.env, loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '')),
  integrations: [buildOrigin],
});
