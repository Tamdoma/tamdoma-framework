import sitemap from '@astrojs/sitemap';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');
const resolveSiteUrl = require('./site-url.cjs');

export default defineConfig({
  site: resolveSiteUrl(process.env, loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '')),
  integrations: [
    sitemap(),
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
  trailingSlash: 'never',
  build: {
    format: 'file',
    assets: '_assets',
    inlineStylesheets: 'auto',
  },
  compressHTML: true,
  experimental: {
    csp: {
      scriptDirective: { resources: ['https://www.googletagmanager.com'] },
    },
  },
  server: {
    port: 4321,
    host: true,
  },
});
