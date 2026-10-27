import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const resolveSiteUrl = require('./site-url.cjs');

export default defineConfig({
  site: resolveSiteUrl(process.env, loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '')),
});
