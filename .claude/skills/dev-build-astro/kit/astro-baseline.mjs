/**
 * Astro baseline versions (tested with astro 7.3.3).
 *
 * Single version source for the skill. Docs and the manifest template
 * (kit/pattern-package.json) restate these values; consumers read this
 * file instead of assuming installed or latest versions.
 *
 * Key names are short; the trailing comment maps each key to its package.
 */
export const ASTRO_BASELINE = {
  astro: '7.3.3', // astro
  svelte: '9.0.1', // @astrojs/svelte
  svelteFramework: '5.57.0', // svelte (peer of @astrojs/svelte)
  sitemap: '3.7.4', // @astrojs/sitemap
  sharp: '0.35.4', // sharp
  tailwindcss: '4.3.3', // tailwindcss
  tailwindcssVite: '4.3.3', // @tailwindcss/vite
  check: '0.9.10', // @astrojs/check
  typescript: '6.0.3', // typescript
  nodeEngine: '>=22.12.0', // engines.node
};
