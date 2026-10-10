// FIXTURE: render scaffold for media-intake-spine stage 6 (plan D12).
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Keep the imported stylesheet an external file so the build proves the
  // CSS-only url survived into a dist/_astro/*.css asset.
  build: { inlineStylesheets: 'never' },
});
