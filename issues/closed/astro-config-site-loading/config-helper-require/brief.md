# Brief: config-helper-require

## What

Every kit-built Astro config loads the kit's CommonJS helpers (`build-origin.cjs`, `sitemap-finalizer.cjs`, `page-map-writer.cjs`, `site-url.cjs`) through one `createRequire(import.meta.url)` block instead of ESM `import` lines. This covers the static template, the EmDash template, the builder docs, the architecture checks (strict: the ESM form is a named stale finding), the baseline migrator (rewrites existing configs idempotently) and the in-repo fixtures that model kit sites.

## Why

Astro loads `astro.config.mjs` with native `import()` first. On any throw it retries through Vite's module runner (`astro/dist/core/config/vite-load.js`), where the ESM-imported `.cjs` helpers have no `require`. Any real config error, such as `SITE_URL_MISSING`, is replaced by `require is not defined` at `build-origin.cjs:4`. Stopsol lost time to this (#421). Loading the helpers with Node's own `require` keeps the first error visible. The framework's own checks reject that fix today, so downstream sites cannot adopt it.

## Done-criteria

1. A site built from the static kit template, with SITE and CF_PAGES_URL unset and no env file setting SITE, fails `astro build` with `SITE_URL_MISSING` in its output and no `require is not defined`. The same site with SITE set builds.
2. A site built from the EmDash kit template behaves the same: the unset-SITE build halt carries `SITE_URL_MISSING` and no `require is not defined`, and the SITE-set build passes.
3. An error thrown by a config-loaded helper other than SITE resolution (a sentinel throw) appears in the build output with its own message.
4. The architecture checks pass a config whose four helper bindings (two in the EmDash template) come from one `createRequire(import.meta.url)` block. For each binding, they report a named stale finding when it comes from an ESM `import` of the `.cjs` helper. Existing negative cases (missing helper, stale helper bytes, missing or misplaced hook call, decoy export) still fail.
5. The baseline migrator, run on a site whose config imports the helpers with ESM `import`, rewrites them into the one `createRequire` block. The rewritten site passes the architecture checks and its build. A second run reports nothing to apply. A config whose helper loading matches neither form halts `PREFLIGHT_UNRECOGNIZED_SHAPE` with the project unchanged.
6. The EmDash conversion fit check reads the kit template's integrations, including `buildOrigin`, from the `createRequire` form, and judges project configs as before. (B,C)
7. The kit README and the dev-build-astro phase docs tell builders to use the `createRequire` form, and no kit template, migrator output or builder instruction produces an ESM import of a kit `.cjs` helper.
