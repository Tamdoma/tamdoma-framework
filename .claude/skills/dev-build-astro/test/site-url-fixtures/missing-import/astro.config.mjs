import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

export default defineConfig({
  site: resolveSiteUrl(process.env, loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '')),
});
