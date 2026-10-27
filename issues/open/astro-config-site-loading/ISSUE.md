# Issue: astro-config-site-loading

- [config-helper-require](config-helper-require/brief.md): kit Astro configs load the CommonJS helpers with `createRequire`, enforced by the architecture checks and applied by the baseline migrator, so config errors show their real cause
- [committed-production-site](committed-production-site/brief.md): kit sites commit a URL-only `.env.production`, so a fresh clone's production build gets SITE
