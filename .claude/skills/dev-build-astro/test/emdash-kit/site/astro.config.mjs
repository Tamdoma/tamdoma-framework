/**
 * EmDash Astro config pattern (astro.config.mjs in the project root).
 * Copied and slot-filled by write-profile.ts; bracket slots stay literal here.
 *
 * Compared to the static kit config: output "server" on Cloudflare Workers,
 * route caching through the kit cache provider (src/emdash/cache-provider.ts), EmDash in the integrations list,
 * no @astrojs/sitemap (the kit sitemap route owns /sitemap.xml), no sitemap
 * finalizer and no page-map writer.
 */

import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { d1, r2 } from '@emdash-cms/cloudflare';
import { cloudflareEmail } from '@emdash-cms/cloudflare/plugins/cloudflare-email';
import { defineConfig } from 'astro/config';
import emdash from 'emdash/astro';
import { github } from 'emdash/auth/providers/github';
import { loadEnv } from 'vite';
import { createRequire } from 'node:module';
// The build record write-profile.ts writes before the build; a missing
// file fails the config load. trailing_slash drives trailingSlash below.
import staticBuild from './src/emdash/static-build.json';
const require = createRequire(import.meta.url);
const buildOrigin = require('./build-origin.cjs');
const resolveSiteUrl = require('./site-url.cjs');
const siteUrl = resolveSiteUrl(
  process.env,
  loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ''),
);
const { protocol, hostname, port } = new URL(siteUrl);

export default defineConfig({
  output: 'server',

  // Site URL (same call as the static template): process.env.SITE, then
  // CF_PAGES_URL, then .env files; unresolved halts SITE_URL_MISSING.
  site: siteUrl,
  image: {
    remotePatterns: [{ protocol: protocol.slice(0, -1), hostname, port, pathname: '/images/gallery/*' }],
  },

  // configPath is set only by startLocalEmDash, which points dev at the
  // local wrangler.local.jsonc; builds and deploys read wrangler.jsonc.
  // inspectorPort 0 lets the system pick the dev debugger port. Unset, every
  // dev server asks for 9229 and up, and two that start together collide:
  // the second exits with EADDRINUSE.
  adapter: cloudflare({ configPath: process.env.EMDASH_LOCAL_WRANGLER_CONFIG, inspectorPort: 0 }),

  // Edge route caching. Anonymous page loads are cached at the edge and
  // purged per tag; preview and edit sessions bypass (EmDash emits its own
  // cache-control on those).
  cache: { provider: { name: 'cloudflare', entrypoint: './src/emdash/cache-provider.ts' } },
  routeRules: {
    '/': { maxAge: 300, swr: 86400 },
    '/sitemap.xml': { maxAge: 300, swr: 86400 },
    // Conversion adds one entry per routable collection URL pattern at
    // maxAge 300 / swr 86400, for example:
    //   '/[slug]': { maxAge: 300, swr: 86400 },        // pages
    //   '/locations/[slug]': { maxAge: 300, swr: 86400 }, // family collection
    //   '/[offer_slug]': { maxAge: 300, swr: 86400 },  // offers
    //   '/spring-sale/v/[variant]': { maxAge: 300, swr: 86400 },
    // Fixture routeRules, one per routable pattern:
    '/about': { maxAge: 300, swr: 86400 },
    '/locations/[slug]': { maxAge: 300, swr: 86400 },
    '/blog/[slug]': { maxAge: 300, swr: 86400 },
    '/[offer_slug]': { maxAge: 300, swr: 86400 },
    '/spring-sale/v/[variant]': { maxAge: 300, swr: 86400 },
  },

  integrations: [
    // REQUIRED: Svelte for existing islands
    svelte(),

    // React for EmDash-rendered blocks that need it
    react(),

    emdash({
      database: d1({ binding: 'DB', session: 'auto' }),
      storage: r2({ binding: 'MEDIA' }),
      // Admin toolbar script stays off public pages so edge-cached HTML is
      // identical for every visitor.
      toolbar: false,
      updateCheck: false,
      authProviders: [github()],
      plugins: [cloudflareEmail({ from: { email: 'fixture@example.com', name: 'Fixture Site' } })],
      admin: {
        siteName: 'Fixture Site',
        logo: '/images/brand/logo.svg',
        favicon: '/images/brand/favicon.svg',
        footerLabel: 'Fixture Agency',
      },
    }),

    // Build origin: writes resolved site/base into dist/.build-origin.json
    buildOrigin,
  ],

  // Vite plugins
  vite: {
    plugins: [
      // Tailwind v4 with CSS-first configuration
      tailwindcss(),
    ],
  },

  devToolbar: { enabled: false },

  // Always-slash static builds need API paths at their slashless form, so
  // Astro normalizes nothing ('ignore'); the worker owns the page slash
  // redirect. Never-slash and ignore-carrying builds stay 'never' as today.
  trailingSlash: staticBuild.trailing_slash === 'always' ? 'ignore' : 'never',
});
