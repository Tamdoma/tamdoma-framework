/**
 * Astro Configuration Template (v5.x)
 *
 * Features included:
 * - Environment-based site URL via loadEnv()
 * - Svelte integration (islands framework - REQUIRED)
 * - Tailwind v4 via Vite plugin
 * - View Transitions (browser-native)
 * - CSP security headers (experimental)
 * - Sitemap generation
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
import { readdirSync, renameSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

// Deployment adapters (uncomment ONE as needed)
// import vercel from '@astrojs/vercel';
// import cloudflare from '@astrojs/cloudflare';
// import node from '@astrojs/node';

const { SITE } = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

// Site URL resolution:
//   1. process.env.SITE         - explicit dashboard override (production go-live)
//   2. process.env.CF_PAGES_URL - Cloudflare Pages auto-injects (zero-config staging)
//   3. SITE from loadEnv        - .env.development file (localhost for local dev)
//   4. Hardcoded fallback       - REPLACE [your-domain] with your production domain
export default defineConfig({
  // Site URL (required for sitemap, canonical URLs, and OG images)
  // Replace [your-domain] before go-live.
  site: process.env.SITE || process.env.CF_PAGES_URL || SITE || 'https://[your-domain].com',

  // Base path (uncomment for subdirectory deployment)
  // base: '/[repo-name]',

  // Integrations
  integrations: [
    // REQUIRED: Svelte for all islands (2KB bundle)
    svelte(),

    // Sitemap generation
    sitemap(),

    {
      name: 'single-sitemap-output',
      hooks: {
        'astro:build:done': ({ dir }) => {
          const outputDir = fileURLToPath(dir);
          const sitemapFiles = readdirSync(outputDir)
            .filter((fileName) => /^sitemap-\d+\.xml$/.test(fileName));

          if (sitemapFiles.length === 1) {
            renameSync(new URL(sitemapFiles[0], dir), new URL('sitemap.xml', dir));
            rmSync(new URL('sitemap-index.xml', dir));
          }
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
    // This prevents: document → ClientRouter.js → styles.css chain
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

  // Experimental features (Astro 5.x)
  experimental: {
    // Content Security Policy (recommended for production)
    // csp: {
    //   'script-src': ['self', 'unsafe-inline'],
    //   'style-src': ['self', 'unsafe-inline'],
    // },
  },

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
