import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import resolveSiteUrl from './site-url.cjs';

export default defineConfig({
  site: resolveSiteUrl(process.env, loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '')),
});
