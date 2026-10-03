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
   - Fills `admin.footerLabel` from the env variable named by the account's `emdash.footer_label_env` in the deploy accounts registry, read with `readSecret`. Fills `cloudflareEmail` `from` from the sender domain that L4's `resolveEmdashAccount(registry, config)` returns. The account comes from the deploy config `account_label`. Env names are never derived from the label, because a label such as `tamdoma-primary` does not match the `TAMDOMA_` prefix (A).
   - Adds the `export` keyword to `loadAnalyticsHeaders` in `dev-cf-workers-deploy/scripts/deploy-core.ts` as a one-line file overlap, and a test fails on any other diff in that file (A,C).
   - Rewrites the chrome components from JSON imports to props.
   - Moves `dist/` to `dist-static/` and adds `.emdash/`, `dist-static/` and `dist-emdash/` to `.gitignore`.
   - Prints no env value.
   
   On negative fixtures it fails with these codes:
   - `ENV_MISSING` (it names the variable from the registry, not a value).
   - `BRAND_FILE_MISSING` for a missing logo or favicon.
   - `DATA_IMPORT_REMAINS` for an unknown `src/data` import outside product and category routes.
   - `MIDDLEWARE_EXISTS` for a hand-written `src/middleware.ts`.
3. `bun .claude/skills/dev-build-emdash/scripts/build-seed.ts` on the fixture writes `seed/seed.json` and `.emdash/seed.json`. Both pass `checkSeed` from `emdash-kit` in their mode and `bunx emdash seed --validate`. The landing fixture's offer slug is hyphenated (`spring-sale`). Its collection is `spring_sale` with `urlPattern` `/spring-sale`, and every block type slug comes from `emdash-kit`'s `toSchemaSlug`, so a `body-prose` role gives `spring_sale_body_prose` (A,B). Collections, block types and fields come from `mapSectionsToSchema` in `lib/block-mapping.ts` (A,B). On negative fixtures it fails with these codes:
   - `SEED_OPTION_NOT_STRING`.
   - `IMAGE_TOO_LARGE` for an image over 20 MB.
   - `REDIRECT_LOOP`, `REDIRECT_CHAIN` and `REDIRECT_DUPLICATE_SOURCE`.
   - `LOSSY_MARKDOWN` for Markdown whose Portable Text round trip differs.
   - `METADATA_IN_CONTENT` for text past the metadata boundary.
   - `BLOCK_RENDERER_MISSING`.
   - `ROLE_UNMAPPED` for a section whose role has no block map row.
   
   A fixture with a file-like redirect source and an off-site target puts both in `src/emdash/worker-redirects.json` and none in the seed.
4. `bun .claude/skills/dev-build-emdash/scripts/fill-local.ts` on the fixture:
   - Starts `astro dev` through `startLocalEmDash` from `emdash-kit` with local ID `emdash-src`, and fills the site through `GET /_emdash/api/setup/dev-bypass?token=1`. The fixture project holds only the static deployment config that `dev-cf-workers-deploy` renders today. The start writes the gitignored `.emdash/wrangler.local.jsonc` with local bindings and the local site URL, and the deployed config is byte-unchanged afterwards (deploy-runtime S10) (A,B).
   - Deletes `.emdash/seed.json` once dev-bypass has applied it (A).
   - Uploads every content image with `POST /_emdash/api/media` and sets alt with `PUT /_emdash/api/media/{id}`, and the stored sha1 `contentHash` equals the source file's sha1.
   - Round-trips every entry with `PUT` (current `_rev`, `X-EmDash-Request: 1`) and publishes it.
   - Requires every seed collection slug in `GET /_emdash/api/manifest`.
   - Maps entries to their new IDs by slug (seed IDs are not kept) and writes `src/emdash/entry-ids.json` and `page-entry-map.json`. `entry-ids.json` `offers` is keyed by collection slug (A,B).
   
   A negative fixture whose manifest lacks a collection fails `MANIFEST_COLLECTION_MISSING`. The dev token stays in memory and is never printed or written.
5. `bun .claude/skills/dev-build-emdash/scripts/crawl-compare.ts` on the fixture:
   - Writes `dist-emdash/` with every `.page-map.json` route, `sitemap.xml`, `robots.txt`, `/sitemap-<collection>.xml` for every seed collection (empty collections included) (A,B), every approved redirect source and one unknown URL as `404.html`, plus `.crawl-manifest.json` and `.build-origin.json`.
   - Exits 0 with a compare report that holds every aspect of the equality set.
   
   Negative fixtures fail:
   - `COMPARE_MISMATCH` with route and aspect named, for a changed heading, a dropped script, a changed image digest and a missing alt.
   - `TEXT_NOT_ON_STATIC` for internal prose that shows only on the EmDash page.

   Capture and compare run through `capturePage` and `comparePages` from `lib/compare.ts`, which `emdash-offer-join` calls unchanged (A,B).
6. The dev-build-astro dist gates accept `--dist-dir <dir>` (default `dist`), and `verify-script-execution.js` accepts `--base-url <url>`. Every existing gate fixture test still passes. `bun .claude/skills/dev-build-emdash/scripts/run-gates.ts` runs every gate in `.claude/skills/dev-build-emdash/verification-gates.json` on the fixture's `dist-emdash/` and on the running local site, and exits 0. `verify-sitemap.js --runtime emdash` fails `SITEMAP_COLLECTION_COUNT_MISMATCH` when an indexable entry is missing and `SITEMAP_COLLECTION_ROUTE_SERVED` when any `/sitemap-<collection>.xml` in the crawl manifest returns 200, tested on the empty collection's route (A,B).
7. `bun run test:e2e:emdash-conversion` is a Playwright run (headless Chromium, trace on, no video) on the filled local fixture. The admin signs in through dev-bypass, dismisses the "Get Started" dialog, and the run checks (admin-branding S3) (A):
   - The collection, block and field labels show in the fixture's language (Croatian) in the sidebar, the block picker and a select field's dropdown, selected value and list view. The list view loads its rows, not "Collection not found".
   - The admin shows the configured site name, logo, favicon and footer label.
   - The logo meets the contrast check against the admin header background.
   
   A fixture with a low-contrast logo fails `LOGO_CONTRAST_LOW`. The trace path goes in the report.
8. `bun .claude/skills/dev-build-emdash/scripts/export.ts` writes the site package with `emdash site export --url --output --json` from the verified local site. It writes `conversion-receipt.json` under `/.spec/workspaces/<ws>/deliverables/development/emdash/<project>/` with `packageDigest`, the step list, `run_seconds` and `written_paths`, the project paths the conversion wrote that the launch commits. A test fails when a file written by `write-profile.ts` or `fill-local.ts` is missing from `written_paths`, or when a gitignored path is in it (A).
9. `bun .claude/skills/dev-build-emdash/scripts/import.ts` loads that package into a second, empty local site (verification S9) (A). The target is the same fixture project started through `startLocalEmDash` with a new local ID after `fill-local.ts` removed `.emdash/seed.json`. It is filled with `GET /_emdash/api/setup/dev-bypass?token=1&content=0`, so only the setup seed applies and no menus or redirects exist. No `node_modules` copy is made (A,B). The script runs these steps through its exported `runSiteImport`, which `emdash-launch` calls in-process with the Access header value in memory (A):
   - Reads the package principals from `plan.principals[].id` of a first `--analyze --json`, and the target admin from `GET /_emdash/api/admin/users` (exactly one role-50 user), with no operator input.
   - For each principal, runs `--analyze --map-principal <package id>=<admin id> --json` and requires no `principal_unmapped` and 0 blockers. A package with `principals: []` skips this step and records it (A).
   - Runs `--plan <digest> --confirm --json` on the last analyzed digest. The recorded argv of the confirm call holds no `--map-principal`. A test package with one authored entry covers the mapping path.
   - Stores `import-receipt.json` with `verification: verified` and `receiptDigestValid: true`.
   - Resolves every entry in `entry-ids.json` on the target through `GET /_emdash/api/content/{collection}/{id}`.

   A package with an unmapped principal fails `PRINCIPAL_UNMAPPED` before `--confirm`. A target holding a redirect fails `TARGET_NOT_EMPTY` before analyze. The token and headers are read from env and never printed.
10. `bun run spine:emdash` runs `.claude/skills/dev-build-emdash/scripts/spine.ts`, the stage runner for the stage table in `CHART.md` (A,B). This leaf adds stage 1, conversion (`write-profile`, `build-seed`, `fill-local`, `crawl-compare`, `run-gates`, `export` on the fixture project, all real), and stage 2 as the real local import of criterion 9. The spine exits non-zero on any failed stage and writes `spine-report.json`, naming each stage as real or recorded with its source. `spine:emdash` is registered in `package.json` and runs in this leaf's blocking checks.
11. `bun run test:emdash-conversion` passes the unit tests for the redirect split, the block and label mapping (`mapSectionsToSchema` with a hyphenated offer slug and role), the Markdown round trip, the page-entry map shape and the compare normalizer (`comparePages`). Each normalizer rule has one case where it must not hide a real difference.

## Credentials
- The footer label env named by the account's `emdash.footer_label_env` in the deploy accounts registry, for example `TAMDOMA_EMDASH_FOOTER_LABEL`: the agency's admin footer text, for example "Built by MD Consulting". It is a per-agency env variable in the framework `.env`, and the operator sets it once per agency (A).
- The sender domain env named by `emdash.email_sender_domain_env`, for example `TAMDOMA_EMAIL_SENDER_DOMAIN`: the agency sender domain onboarded in Cloudflare Email Sending, for example `sendemail.mdconsultingny.com`. It is a per-agency env variable in the framework `.env`, read through L4's `resolveEmdashAccount` (A).
- Local dev token: created per run by dev-bypass and held in memory. Nothing to obtain.
- `EMDASH_TOKEN` and `EMDASH_HEADERS`: used by `import.ts` only when `emdash-launch` runs it against the deployed site. `EMDASH_TOKEN` is an API token with scope `admin` (needed for `GET /_emdash/api/admin/users` and the manifest), created by the `emdash-launch` setup claim and kept in the client repo's gitignored `.env`. `EMDASH_HEADERS` carries the Access service token headers from `emdash-access-gate`. This leaf's own tests use only the local dev token.

## Human-only prerequisites
None for this leaf. The fixture uses fixed test values for both agency variables.
