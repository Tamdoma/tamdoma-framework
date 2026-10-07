import sitemap from '@astrojs/sitemap';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import buildOrigin from './build-origin.cjs';
import finalizeSitemapOutput from './sitemap-finalizer.cjs';
import resolveSiteUrl from './site-url.cjs';

export default defineConfig({
  site: resolveSiteUrl(process.env, loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '')),
  integrations: [
    sitemap(),
    // Build origin: writes resolved site/base into dist/.build-origin.json
    buildOrigin,
    {
      name: 'sitemap-finalizer',
      hooks: {
        'astro:build:done': ({ dir }) => {
          finalizeSitemapOutput(fileURLToPath(dir));
        },
      },
    },
  ],
  output: 'static',
  outDir: 'dist-mpa',
  trailingSlash: 'never',
  build: {
    format: 'file',
    assets: '_assets',
    inlineStylesheets: 'auto',
  },
  compressHTML: true,
  server: {
    port: 4321,
    host: true,
  },
});
