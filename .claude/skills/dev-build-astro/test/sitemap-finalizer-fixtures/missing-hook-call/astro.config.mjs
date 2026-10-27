import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const finalizeSitemapOutput = require('./sitemap-finalizer.cjs');

export default { hooks: {} };
