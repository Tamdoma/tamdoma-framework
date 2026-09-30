# Brief: emdash-conversion

## What
Create the skill `.claude/skills/dev-build-emdash/`. It turns a verified static client site into the same site running on EmDash, checks it locally, and writes the site package that the launch imports. It has two routes:
- `convert` runs deterministic scripts with no model spend:
  1. Write the EmDash profile from the `emdash-kit` patterns into the project.
  2. Build a setup seed (schema only) and a fill seed (schema, content, menus, `site` entry, redirects).
  3. Fill a local EmDash site through dev-bypass, upload images with alt text, and round-trip every entry with `PUT`.
  4. Record the entry IDs and the page-to-entry map.
  5. Crawl every route into `dist-emdash/` and compare it with the approved static `dist-static/`.
  6. Rerun the output gates on the crawl.
  7. Run `emdash site export`.
- `import` runs `emdash site import --analyze` with `--map-principal`, confirms on that digest with `--plan <digest> --confirm` only, and stores the receipt. The launch (`emdash-launch`) runs it against the deployed site.

The observable outcome: on a fixture client project, `convert` ends with a passing compare report, passing gates, a site package and a conversion receipt with the run time. `import` then loads that package into a second, empty local site with a verified receipt.

## Why
The operator chose a deterministic conversion of the verified static site (runtime-shape 2a) over a model rebuild, so review and repairs happen once, on the static site. The probes showed each step fails quietly unless it is scripted and checked:
- `$media` can't read local images.
- Value-label options hide collections from the admin.
- Seed apply skips field validation.
- A setup seed with redirects blocks the import.
- An import without principal mapping leaves content unowned.

## Done-criteria
1. `bun run skills:scan --json`, `bun run hooks:typecheck` and `bun run framework:verify` pass with `dev-build-emdash` registered in `workflow/skill-dependencies.yaml`, `hooks/tests/skill-effort-pins.test.ts` and `docs/llm-context.md`, and with `test:emdash-conversion` and `test:e2e:emdash-conversion` in `package.json`.
2. `bun .claude/skills/dev-build-emdash/scripts/write-profile.ts` on the fixture project does all of the following:
   - Writes the kit files and merges `EMDASH_BASELINE` into `package.json`.
   - Fills `admin.footerLabel` from `<LABEL>_EMDASH_FOOTER_LABEL` and `cloudflareEmail` `from` from `<LABEL>_EMAIL_SENDER_DOMAIN`, with `<LABEL>` taken from the deploy config `account_label`.
   - Rewrites the chrome components from JSON imports to props.
   - Moves `dist/` to `dist-static/` and adds `.emdash/`, `dist-static/` and `dist-emdash/` to `.gitignore`.
   - Prints no env value.
   
   On negative fixtures it fails with these codes:
   - `ENV_MISSING` (it names the variable, not a value).
   - `BRAND_FILE_MISSING` for a missing logo or favicon.
   - `DATA_IMPORT_REMAINS` for an unknown `src/data` import outside product and category routes.
   - `MIDDLEWARE_EXISTS` for a hand-written `src/middleware.ts`.
3. `bun .claude/skills/dev-build-emdash/scripts/build-seed.ts` on the fixture writes `seed/seed.json` and `.emdash/seed.json`. Both pass `checkSeed` from `emdash-kit` in their mode and `bunx emdash seed --validate`. On negative fixtures it fails with these codes:
   - `SEED_OPTION_NOT_STRING`.
   - `IMAGE_TOO_LARGE` for an image over 20 MB.
   - `REDIRECT_LOOP`, `REDIRECT_CHAIN` and `REDIRECT_DUPLICATE_SOURCE`.
   - `LOSSY_MARKDOWN` for Markdown whose Portable Text round trip differs.
   - `METADATA_IN_CONTENT` for text past the metadata boundary.
   - `BLOCK_RENDERER_MISSING`.
   - `ROLE_UNMAPPED` for a section whose role has no block map row.
   
   A fixture with a file-like redirect source and an off-site target puts both in `src/emdash/worker-redirects.json` and none in the seed.
4. `bun .claude/skills/dev-build-emdash/scripts/fill-local.ts` on the fixture:
   - Starts `astro dev` through `startLocalEmDash` from `emdash-kit`, so the site URL is the local origin, and fills the site through `GET /_emdash/api/setup/dev-bypass?token=1`.
   - Uploads every content image with `POST /_emdash/api/media` and sets alt with `PUT /_emdash/api/media/{id}`, and the stored sha1 `contentHash` equals the source file's sha1.
   - Round-trips every entry with `PUT` (current `_rev`, `X-EmDash-Request: 1`) and publishes it.
   - Requires every seed collection slug in `GET /_emdash/api/manifest`.
   - Maps entries to their new IDs by slug (seed IDs are not kept) and writes `src/emdash/entry-ids.json` and `page-entry-map.json`.
   
   A negative fixture whose manifest lacks a collection fails `MANIFEST_COLLECTION_MISSING`. The dev token stays in memory and is never printed or written.
5. `bun .claude/skills/dev-build-emdash/scripts/crawl-compare.ts` on the fixture:
   - Writes `dist-emdash/` with every `.page-map.json` route, `sitemap.xml`, `robots.txt`, every approved redirect source and one unknown URL as `404.html`, plus `.crawl-manifest.json` and `.build-origin.json`.
   - Exits 0 with a compare report that holds every aspect of the equality set.
   
   Negative fixtures fail:
   - `COMPARE_MISMATCH` with route and aspect named, for a changed heading, a dropped script, a changed image digest and a missing alt.
   - `TEXT_NOT_ON_STATIC` for internal prose that shows only on the EmDash page.
6. The dev-build-astro dist gates accept `--dist-dir <dir>` (default `dist`), and `verify-script-execution.js` accepts `--base-url <url>`. Every existing gate fixture test still passes. `bun .claude/skills/dev-build-emdash/scripts/run-gates.ts` runs every gate in `.claude/skills/dev-build-emdash/verification-gates.json` on the fixture's `dist-emdash/` and on the running local site, and exits 0. `verify-sitemap.js --runtime emdash` fails `SITEMAP_COLLECTION_COUNT_MISMATCH` when an indexable entry is missing and `SITEMAP_COLLECTION_ROUTE_SERVED` when `/sitemap-pages.xml` returns 200.
7. `bun run test:e2e:emdash-conversion` is a Playwright run (headless Chromium, trace on, no video) on the filled local fixture. The admin signs in through dev-bypass and the run checks:
   - The collection, block and field labels show in the fixture's language (Croatian) in the sidebar, the block picker and a select field's dropdown, selected value and list view.
   - The admin shows the configured site name, logo, favicon and footer label.
   - The logo meets the contrast check against the admin header background.
   
   A fixture with a low-contrast logo fails `LOGO_CONTRAST_LOW`. The trace path goes in the report.
8. `bun .claude/skills/dev-build-emdash/scripts/export.ts` writes the site package with `emdash site export --url --output --json` from the verified local site. It writes `conversion-receipt.json` under `/.spec/workspaces/<ws>/deliverables/development/emdash/<project>/` with `packageDigest`, the step list and `run_seconds`.
9. `bun .claude/skills/dev-build-emdash/scripts/import.ts` loads that package into a second, empty local fixture site. The target is a project copy without `.emdash/`, filled with `GET /_emdash/api/setup/dev-bypass?token=1&content=0`, so only the setup seed applies and no menus or redirects exist. The script:
   - Reads the package principal from `plan.principals[].id` of a first `--analyze --json`, and the target admin from `GET /_emdash/api/admin/users` (exactly one role-50 user), with no operator input.
   - Runs `--analyze --map-principal <package id>=<admin id> --json` and requires no `principal_unmapped` and 0 blockers.
   - Runs `--plan <digest> --confirm --json` on that digest. The recorded argv of the confirm call holds no `--map-principal`.
   - Stores `import-receipt.json` with `verification: verified` and `receiptDigestValid: true`.
   - Resolves every entry in `entry-ids.json` on the target through `GET /_emdash/api/content/{collection}/{id}`.

   A package with an unmapped principal fails `PRINCIPAL_UNMAPPED` before `--confirm`. A target holding a redirect fails `TARGET_NOT_EMPTY` before analyze. The token and headers are read from env and never printed.
10. `bun run test:emdash-conversion` passes the unit tests for the redirect split, the block and label mapping, the Markdown round trip, the page-entry map shape and the compare normalizer. Each normalizer rule has one case where it must not hide a real difference.

## Credentials
- `<LABEL>_EMDASH_FOOTER_LABEL`: the agency's admin footer text, for example "Built by MD Consulting". It is a per-agency env variable in the framework `.env`, and the operator sets it once per agency. `<LABEL>` is the deploy config `account_label` (first agency `TAMDOMA`).
- `<LABEL>_EMAIL_SENDER_DOMAIN`: the agency sender domain onboarded in Cloudflare Email Sending, for example `sendemail.mdconsultingny.com`. It is a per-agency env variable in the framework `.env`.
- Local dev token: created per run by dev-bypass and held in memory. Nothing to obtain.
- `EMDASH_TOKEN` and `EMDASH_HEADERS`: used by `import.ts` only when `emdash-launch` runs it against the deployed site. `EMDASH_TOKEN` is an API token with scope `admin` (needed for `GET /_emdash/api/admin/users` and the manifest), created by the `emdash-launch` setup claim and kept in the client repo's gitignored `.env`. `EMDASH_HEADERS` carries the Access service token headers from `emdash-access-gate`. This leaf's own tests use only the local dev token.

## Human-only prerequisites
None for this leaf. The fixture uses fixed test values for both agency variables.
