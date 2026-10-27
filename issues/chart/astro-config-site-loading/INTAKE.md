# Intake: astro-config-site-loading

## Scope

Destination: kit-built Astro sites load the CommonJS helpers with `createRequire`, so every config error shows its real cause, and a fresh clone's production build has a decided SITE source. One chart with two leaves, #421 first (operator answer 3b, 2026-10-27). Destination repo: framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#421
- GitHub: Tamdoma/tamdoma-framework#422
- Operator: session 639db9dc, 2026-10-27, three messages quoted below

## Source: Tamdoma/tamdoma-framework#421

# Astro config errors are masked as "require is not defined" when the kit config imports its CommonJS helpers with ESM import

Source: Tamdoma/tamdoma-framework#421
URL: https://github.com/Tamdoma/tamdoma-framework/issues/421

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

A downstream site built from the dev-build-astro kit (Stopsol `website/`, Astro 7.3.3, Vite 8.3.2, `"type": "module"`) failed `astro build` with:

```text
[astro] Unable to load your Astro config
require is not defined
  Location: node_modules/vite/dist/node/module-runner.js:824:163
  Stack trace:
    at eval (website/build-origin.cjs:4:12)
    at ModuleRunner.directRequest (node_modules/vite/dist/node/module-runner.js:1286:80)
```

The same config builds fine when `SITE` is set. Without `SITE`, the real error (`SITE_URL_MISSING` from `site-url.cjs`) never shows. The operator only sees `require is not defined`, which points at the wrong file.

After loading the helpers with `createRequire(import.meta.url)` (Stopsol commit `ea488f500`), the same unset-SITE build prints the real error: `astro-config: SITE_URL_MISSING: no site URL resolved ...`.

## Location

- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:28-31` (`import buildOrigin from './build-origin.cjs'` and three more)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:21-22`
- `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js:504,520` (`ensureImport` writes the same ESM import lines)
- `.claude/skills/dev-build-astro/kit/README.md:553` (tells builders to add `import buildOrigin from './build-origin.cjs'`)
- Helpers that call `require`: `pattern-build-origin.cjs:1-4`, `pattern-page-map-writer.cjs:1-2`, `pattern-sitemap-finalizer.cjs:1-2`
- Test fixtures with the same import shape: `.claude/hooks/tests/fixtures/csp-spine/site/astro.config.mjs:5-7`, `deferred-gates-enable/project/astro.config.mjs:5-7`, `schema-spine/fixture-site/astro.config.mjs:6`

## Reproduction

Every time, on any kit-built site with Astro 7.3.3:

1. Copy the site so no `.env` / `.env.production` sets `SITE`, and leave `SITE` and `CF_PAGES_URL` unset.
2. Run `npm run build` (or `bun run build`).
3. Output is `require is not defined` at `build-origin.cjs:4:12`, not `SITE_URL_MISSING`.

Setting `SITE=https://x.invalid` makes the same build pass, so the import shape only breaks the error path.

## Expected behavior

Any error thrown while loading `astro.config.mjs` reaches the operator unchanged, for example `SITE_URL_MISSING` with its own message.

## Urgency

Every kit-built site hits this whenever its config throws, which includes the common "SITE not set for a local build" case. It cost a misdiagnosis on Stopsol. Workaround: load the helpers with `const require = createRequire(import.meta.url); const buildOrigin = require('./build-origin.cjs');` and so on, as in Stopsol `ea488f500`.

## Suspected cause

Supported hypothesis. Astro's config loader (`node_modules/astro/dist/core/config/vite-load.js:12-29` in astro 7.3.3) first imports the config with Node's native `import()`. If that throws for any reason, it logs at debug level and retries through Vite's module runner (`environment.runner.import(configPath)`). The module runner evaluates the project's `.cjs` helpers without a `require` binding, so the retry fails inside `build-origin.cjs` and its error replaces the original one. Main condition: the kit imports require-using `.cjs` files through ESM `import`, which only works on Node's native path. Contributing condition: `site-url.cjs` throws by design when SITE is unresolved, which always sends the load to the fallback path.

Whose view: agent, confirmed by running both configs with and without SITE on a copy of Stopsol `website/`.

Files read: the kit files listed under Location, Stopsol `website/astro.config.mjs` before and after `ea488f500`, astro 7.3.3 `dist/core/config/vite-load.js`. The csp-spine fixture builds with SITE set, which matches the hypothesis.

Not inspected: whether Vite exposes an option to externalize project `.cjs` files in the runner. Would disprove: an unset-SITE build of the kit template that prints `SITE_URL_MISSING` with ESM imports unchanged.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "build-origin.cjs require" (limit 10), "SITE_URL_MISSING" (limit 10), "astro config cjs" (limit 8), plus @me reports since 2026-10-25 (#419, #420, unrelated).

## Source: Tamdoma/tamdoma-framework#422

# Fresh clones of kit-built sites cannot run astro build: SITE lives only in the gitignored .env

Source: Tamdoma/tamdoma-framework#422
URL: https://github.com/Tamdoma/tamdoma-framework/issues/422

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Two downstream kit-built sites, Stopsol `website/` and Archival Aesthetics `website/`, halt `npm run build` with `SITE_URL_MISSING` on this machine when `SITE` and `CF_PAGES_URL` are unset. Archival has a committed `.env.development` and `.env.example` but no `.env`. Stopsol has no `.env*` file at all.

The kit's setup writes the site URL only to `<output_path>/.env`, which `pattern-gitignore` ignores. A clone or a copy of the repo to another machine therefore has no SITE for a production build, and only an explicit `SITE=...` makes the build run.

## Location

- `.claude/skills/dev-build-astro/subroutines/phases/setup.md:21,47,71-73,82` (SITE written to gitignored `.env`, `.env.development` copied from the kit)
- `.claude/skills/dev-build-astro/kit/pattern-gitignore` (ignores `.env`, whitelists `.env.development`)
- `.claude/skills/dev-build-astro/kit/pattern-env.development:2` ("Loaded automatically by `astro dev` and `astro build` in dev mode")
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:39-45` (`loadEnv(process.env.NODE_ENV ?? 'production', ...)`, so a plain `astro build` reads `.env` / `.env.production`, not `.env.development`)

## Reproduction

Every time: clone a kit-built site, leave `SITE` and `CF_PAGES_URL` unset, run `npm run build` in `website/`. Result: `SITE_URL_MISSING`. Seen during a package-manager migration check on Stopsol and Archival Aesthetics.

## Expected behavior

Not provided. Either a fresh clone builds locally with a known site URL, or the halt names how to supply SITE for a local build.

## Urgency

Low to medium. Deploys that set `SITE` or `CF_PAGES_URL` are not affected. Local checks, agent verification runs and machine moves fail until someone sets SITE by hand. Workaround: `SITE=https://<domain> npm run build`. Related: Tamdoma/tamdoma-framework#421 hides this halt behind `require is not defined` on kit configs that import the `.cjs` helpers with ESM `import`.

## Suspected cause

Supported hypothesis, possibly intended behavior. The only committed-safe env file, `.env.development`, is read only in dev mode, while the production build's SITE comes from a gitignored `.env`. So the build-time SITE never travels with the repo. Archival shows that even a site with the committed `.env.development` cannot run a production build after a clone. Stopsol has no `.env.development` at all, so some sites may predate that kit pattern. The halt itself may be the intended guard against building production output with a localhost URL.

Whose view: agent.

Files read: the kit files under Location, the directory listings of both site folders, `git log` for `website/.env.development` (Archival: added in `efaa21b1`; Stopsol: no history).

Not inspected: whether any deploy skill (dev-cf-workers-deploy, dev-cf-pages-deploy) writes `.env` or passes SITE itself, which would make the local-only gap the whole problem.

Related reports: Tamdoma/tamdoma-framework#421 (masks this halt). Searched Tamdoma/tamdoma-framework, all states: "env.development local build" (limit 8), "SITE_URL_MISSING" (limit 10), plus @me reports since 2026-10-25.


## Source: operator 2026-10-27

> If you need to do the fixes in the framework (Archival and these website are a downstream of the framework), please seed it all, so we can strengthen the framework. In fact, chart it out with slot b and c consultants (already active in this herdr tab) and fix it so that the framework also. | Stopsol - file the issue, yes.

> Basically, we need to make sure that the framework now uses this pattern all the time.

> 1a | 2a - that's through admin-factory-update skill, right? | 3b

## Agent findings

- Astro 7.3.3 `dist/core/config/vite-load.js:12-29` imports the config natively, debug-logs any throw, then retries through Vite's module runner, which has no `require`. Any config error is replaced by `require is not defined` from `build-origin.cjs`. Reproduced by A on a Stopsol copy and by B with a sentinel throw (slots/map-A.md, slots/map-B.md).
- Checkers `scripts/lib/architecture/site-url-check.js:32` and `sitemap-finalizer-check.js:112-131` require the ESM import, so Stopsol's createRequire config (ea488f500) fails Checks 26/27 today.
- Full merged map: slots/map-merged.md, rebuttals slots/map-rebuttal-B.md and slots/map-rebuttal-C.md.
