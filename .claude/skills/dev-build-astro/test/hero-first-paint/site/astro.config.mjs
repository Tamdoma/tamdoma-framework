import { defineConfig } from 'astro/config';
import buildOrigin from './build-origin.cjs';

export default defineConfig({
  site: 'http://localhost/',
  integrations: [buildOrigin],
  output: 'static',
  build: {
    format: 'file',
  },
});
