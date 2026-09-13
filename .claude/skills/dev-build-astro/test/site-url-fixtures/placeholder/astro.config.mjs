import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

const { SITE } = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

export default defineConfig({
  site: process.env.SITE || process.env.CF_PAGES_URL || SITE || 'https://[your-domain].com',
});
