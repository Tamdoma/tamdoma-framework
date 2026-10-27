# Brief: committed-production-site

## What

Kit sites commit a URL-only `.env.production` holding `SITE=<canonical URL>`. Setup writes it from the handoff `site_url` in place of writing SITE to the gitignored `.env`. `pattern-gitignore` whitelists it. A check rejects any key other than SITE in it. The baseline migrator writes it for existing sites only from an approved canonical value. SITE resolution order and helper bytes stay unchanged: process SITE, then CF_PAGES_URL, then file SITE, and no source still halts `SITE_URL_MISSING`.

This leaf consumes the `createRequire` helper loading from config-helper-require (blocked-by). Without it, a missing or wrong SITE in a fresh clone shows `require is not defined` instead of `SITE_URL_MISSING`, and this leaf's halt criterion cannot be observed.

## Why

Setup writes SITE only to the gitignored `.env`, so a fresh clone, a CI checkout or a static Workers preview build has no SITE and halts (#422). Workers Builds sets SITE only on the production trigger (`dev-cf-workers-deploy/scripts/deploy-core.ts` `setTriggerBuildEnvironment`). The preview-branch trigger gets none. A committed URL-only file gives every production-mode build the canonical URL. Static previews then use the production URL, a cost the operator accepted. Static `*.workers.dev` hosts are already served `X-Robots-Tag: noindex` by `_shared/libraries/csp/scripts/write-policy.ts`, so those previews stay out of search indexes.

## Done-criteria

1. A project whose `.gitignore` holds a broad env rule (`.env*`) followed by `kit/pattern-gitignore` leaves `.env.production` unignored (`git check-ignore` reports nothing). It still ignores `.env`, `.env.local` and `.env.production.local`. (B,C)
2. A fresh clone of a kit site's tracked files, holding `.env.production` with `SITE=<canonical>` and no other env file setting SITE, with SITE and CF_PAGES_URL unset, builds in production mode with the canonical URL as `Astro.site` (visible in the built sitemap or canonical links).
3. Process SITE wins over the committed file. CF_PAGES_URL also wins over it. With no `.env.production`, no other env file setting SITE and no process SITE or CF_PAGES_URL, the build halts with `SITE_URL_MISSING` in its output.
4. The architecture checks fail a site whose `.env.production` holds any key other than SITE, and pass one holding only SITE.
5. The baseline migrator, given the approved canonical URL, writes `.env.production` holding exactly that SITE, and run again it changes nothing. Given no canonical URL, it writes no `.env.production`. It never writes its build-time localhost SITE into any file.
6. A site converted to EmDash keeps its committed `.env.production`, and a fresh clone of its tracked files builds the EmDash template with the canonical URL, with SITE and CF_PAGES_URL unset. (B)
7. The dev-build-astro setup phase tells the builder to write `.env.production` with exactly `SITE=<site_url>` from the handoff and no SITE in `.env`. The kit README and `pattern-env.example` describe `.env.production` as the committed production SITE source, and no dev-build-astro doc says the build writes SITE to `.env`.
