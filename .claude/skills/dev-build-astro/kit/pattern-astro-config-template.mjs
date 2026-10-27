/**
 * Astro Configuration Template (Astro 7.3.3 baseline)
 *
 * Features included:
 * - Site URL resolved by site-url.cjs (halts SITE_URL_MISSING when unresolved)
 * - Svelte integration (islands framework - REQUIRED)
 * - Tailwind v4 via Vite plugin
 * - View Transitions (browser-native)
 * - CSP security headers (stable security.csp)
 * - Sitemap generation
 * - Page map emission (writePageMap on astro:build:done)
 * - Build origin record (site/base/built_root/build_id/built_at/routes written to
 *   dist/.build-origin.json plus a matching .build-published.json pointer)
 * - Trailing slash behavior (set to 'never' for clean URLs)
 * - Deployment adapters (commented)
 *
 * Replace [BRACKETED] values with project-specific settings.
 *
 * Reference: libraries/view-transitions-guide.md, libraries/csp-security-guide.md
 */

import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const buildOrigin = require('./build-origin.cjs');
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');
const writePageMap = require('./page-map-writer.cjs');
const resolveSiteUrl = require('./site-url.cjs');

// Deployment adapters (uncomment ONE as needed)
// import vercel from '@astrojs/vercel';
// import cloudflare from '@astrojs/cloudflare';
// import node from '@astrojs/node';

// Site URL resolution (site-url.cjs):
//   1. process.env.SITE         - explicit dashboard override (production go-live)
//   2. process.env.CF_PAGES_URL - Cloudflare Pages auto-injects (zero-config staging)
//   3. SITE from loadEnv        - .env.production (committed build-provided) or .env.development (local dev)
//   Unresolved -> build halts with SITE_URL_MISSING
export default defineConfig({
  // Site URL (required for sitemap, canonical URLs, and OG images)
  site: resolveSiteUrl(process.env, loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '')),

  // Base path (uncomment for subdirectory deployment)
  // base: '/[repo-name]',

  // Integrations
  integrations: [
    // REQUIRED: Svelte for all islands (2KB bundle)
    svelte(),

    // Sitemap generation
    sitemap(),

    // Build origin: writes site/base/built_root/build_id/built_at/routes into
    // dist/.build-origin.json and the .build-published.json pointer at root
    buildOrigin,

    {
      name: 'sitemap-finalizer',
      hooks: {
        'astro:build:done': ({ dir }) => {
          finalizeSitemapOutput(fileURLToPath(dir));
        },
      },
    },

    // Page map: turns .page-bindings.json into .page-map.json at build end
    {
      name: 'page-map',
      hooks: {
        'astro:build:done': () => {
          writePageMap(fileURLToPath(new URL('.', import.meta.url)));
        },
      },
    },
  ],

  // Vite plugins
  vite: {
    plugins: [
      // Tailwind v4 with CSS-first configuration
      tailwindcss(),
    ],
  },

  // Output mode: 'static' | 'server' | 'hybrid'
  output: 'static',

  // Trailing slash behavior: 'always' | 'never' | 'ignore'
  // 'never' removes trailing slashes from URLs (default for this template)
  trailingSlash: 'never',

  // Uncomment for SSR/hybrid mode deployment
  // adapter: vercel(),      // Vercel
  // adapter: cloudflare(), // Cloudflare Pages
  // adapter: node({ mode: 'standalone' }), // Node.js

  // Build configuration
  build: {
    // Output format: 'file' generates /about.html, 'directory' generates /about/index.html
    // Use 'file' with trailingSlash: 'never' for clean URLs
    format: 'file',

    // Asset directory in output
    assets: '_assets',

    // Inline stylesheets to break the CSS dependency chain.
    // This prevents: document → styles.css render-blocking chain
    // which hurts LCP on slow connections.
    //
    // Options:
    // - 'auto' (recommended): Inlines small stylesheets under size threshold
    // - 'always': Inlines all stylesheets (good for marketing sites)
    // - 'never': External stylesheets only (not recommended for performance)
    inlineStylesheets: 'auto',
  },

  // Compress HTML output
  compressHTML: true,

  // Image optimization
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
    },
    // Allow remote images from specific domains
    // domains: ['images.unsplash.com'],
  },

  // Content Security Policy (recommended for production)
  // Stable since Astro 6; shape verified against astro@7.3.3 types.
  // security: {
  //   csp: {
  //     directives: ["default-src 'self'"],
  //     scriptDirective: { resources: ["'self'"] },
  //     styleDirective: { resources: ["'self'", "'unsafe-inline'"] },
  //   },
  // },

  // Server configuration (development)
  server: {
    port: 4321,
    host: true, // Allow external connections
  },

  // Markdown configuration
  markdown: {
    // Enable syntax highlighting
    shikiConfig: {
      theme: 'github-dark',
      wrap: true,
    },
  },
});
