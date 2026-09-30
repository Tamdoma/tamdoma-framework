# Verification

## Question
Q1. Which static checks that read `dist` HTML get a crawl-based replacement, and which stay on the static build before conversion?
Q2. What proves conversion: page-by-page diff against the archived static dist, imported text must appear in static HTML, cache headers and tags per page, edit-publish-purge on the deployed site?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- 16 gates read dist HTML (verification-gates.json, build-verify.md:137, verify-page-map.js:34).
- The local EmDash database used for filling is the verify database (C).
- B rebuttal: name the affected checks, source invariants still matter.
- Cache purge only works with `Astro.cache.set` plus explicit `routeRules` per page (C R3).
- Field reports (operator-supplied `../emdash-*-pitfalls.md`, reviewed in `../slots/field-pitfalls-B.md`, A,B):
  - Published reads can return draft data: `packages/core/src/emdash-runtime.ts:3238-3308`, CLI `--published` only drops its own overlay (`cli/commands/content.ts:138-145`). Check visitor SSR reads and CLI reads separately (B F6).
  - Markdown to Portable Text loses multi-line paragraphs and GFM tables, and under Bun non-ASCII text collapses into one block. The conversion script runs this converter, and the framework runs Bun, so fixtures must cover these cases and lossy conversion fails the run (B F5). Moved from Fog.
  - Booleans read back as 0/1 and empty datetimes are rejected: round-trip fixtures (B F19).
  - Import audit compares entries, media and revisions by meaning, not equal counts (B F18).
  - `trailingSlash` stays `never` (template :93). `always` breaks passkey login on 1.0.1 (`astro/middleware/auth.ts:112-115`, B F14).
- Merged round: `../slots/verification-merged.md`, peer rounds `../slots/verification-{B,C}.md`, rebuttals `../slots/verification-rebuttal-{B,C}.md`.

## Partial answer
Operator 2026-09-29, verbatim: "1 - how fast will that be for a 100 page website? | 2a"
- 2a taken: output gates rerun on the crawl (`dist-emdash/` in place of `dist`). `script-execution` runs against the running local site. `sitemap-shape` gains a per-collection rule. `motion-coverage` reruns. `architecture-compliance`, `composition-coverage` and `mockup-prefix` keep their static pass. First-boot checks 1-6 as in the merge, and checks 2-3 rerun on the real domain after go-live. Foreclosed: 2b `architecture-compliance` with EmDash rules (B).
- Q1 held on speed. A's estimate for 100 pages is unmeasured. The timing becomes a measured probe before handoff.

## Taken
Operator 2026-09-29, verbatim: "ok, 1a", after A's unmeasured estimate of 5-10 minutes of script time for 100 pages with no model spend, and a 10-minute threshold to switch to `astro build` plus `wrangler dev`.
- 1a: the conversion script writes one EmDash seed file (collections, fields, menus, `site` entry, content, `$media` images). `emdash seed --validate` must pass. `astro dev` plus `GET /_emdash/api/setup/dev-bypass?token=1` fills the local site and returns the export token. A crawl of every `.page-map.json` route, sitemap routes, redirects and one unknown URL goes into `dist-emdash/`. Narrow normalization only. An equality set, and text checked in both directions. `site export` runs from the verified local site. Probes before handoff: whether `$media` reads local images (fallback: local REST upload), and the timed full run on a real 100-page site, where more than 10 minutes means switching to `astro build` plus `wrangler dev`. Foreclosed: 1b data-only compare, 1c screenshot-only diff, `emdash seed --database`.
- 2a: as recorded under Partial answer.

Operator 2026-09-29, verbatim: "n10 - no test sites, we're gonna see how it works in real production, then seed issues later on"
- 1a revised: no timed test run on a sample site before handoff. The first production conversion records its run time in evidence, and a run over 10 minutes becomes a new seed issue. The external-operation probes still run before handoff on a throwaway two-page fixture that is deleted afterwards, because each named call needs one real run.

## Probes
- S1 local. Identity: local dev admin from dev-bypass (token kept in scratchpad, never printed). Version: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro ^7.3.2, wrangler 4.143.1, fixture = EmDash starter-cloudflare with a probe seed (`scratchpad/fixture`). Date 2026-09-29. Cleanup: local dev server and `.wrangler` state deleted at probe end.
  - `npx emdash seed --validate seed/seed.json`: exit 0 "Seed file is valid". Limit: it accepted a `select` with value-label pair options that later breaks writes (see admin-branding), so validation doesn't prove data or options.
  - `astro dev` then `GET /_emdash/api/setup/dev-bypass?token=1`: 200, admin created, token returned. Collections, blocks, menus, redirects, `site` entry and content applied.
  - `$media` from `http://127.0.0.1:4599/hero.png`: resolved to `null`, no request reached the server. `seed/apply.ts` calls `validateExternalUrl` (SSRF guard) before download. Result: the fallback is binding. The conversion uploads each image with `POST /_emdash/api/media` (multipart `file`), which returned 200 with `contentHash` (sha1), width and height, then writes the media value into the block through `PUT`.
  - `emdash site export --url --output --json` with the dev token: complete, 16 files, `packageDigest` sha256 recorded.
  - New rule from the probe: seed apply writes content without field validation, but REST writes validate. The conversion round-trips every entry once with `PUT` (current `_rev`) before export, so no entry exists that a client can't save.
- S3 gated import, analyze (2026-09-29, operator ran `scratchpad/probe-emdash-gated.ts site import ../probe.emdash --analyze --json` with an API token scoped to `transfer:analyze` and `transfer:execute`, plus the Access service token in `EMDASH_HEADERS`). The CLI verified the package (`sha256:13122b0b…`, 16 files) and reached EmDash through the gate. EmDash answered `TRANSFER_TARGET_NOT_EMPTY`. D1 count: 2 rows in `_emdash_redirects` and nothing else. Setup applied the seed's redirects, and `site-transfer.mdx:80` counts redirects as content, not scaffold. Rule for L6 and L7: the seed used at setup has no redirects and no content. Redirects travel only in the site package. Probe repair: the two rows were deleted in D1 and the count re-read as 0.
- S3 gated import, execute (2026-09-29, same identity, emdash CLI 1.0.1). The first analyze left `principal_unmapped: 3` because the package author (local dev admin) matched no target user. The operator re-ran `site import ../probe.emdash --analyze --map-principal <package principal id>=<target admin user id> --json`, which gave `principal_mapped: 3`, 0 blockers and a new plan digest `sha256:2e6f6616…`, then `--plan <digest> --confirm --json`. Result: `state: complete`, `verification: verified`, `receiptDigestValid: true`. Receipt counts: 3 collections, 5 entries, 5 revisions, 1 media, 3 redirects, 2 block types, 1 menu, 2 menu items, 3 settings. `seeded_scaffold_removed: 10` and `soft_orphan_dropped: 2` (unused category and tag definitions).
  - D1 read-back: `ec_pages` 2, `ec_site` 1, `ec_offer_a` 2, `media` 1, `_emdash_redirects` 3.
  - Rule for L7: always analyze with `--map-principal` to the target admin, and require `principal_unmapped` absent, 0 blockers, then `--confirm` on that exact digest, with the receipt stored as evidence (`verification: verified`, `receiptDigestValid: true`).
- S3 served site after gate removal (anonymous curl). `GET /` 200 renders the imported Croatian home headings and a `/_emdash/api/media/file/<id>.png` image, and that media URL returns 200 image/png. `GET /about` 200. `GET /old-about` 301 to `/about`. `GET /` shows `cf-cache-status: HIT` with `cache-control: no-cache`.
  - Limit: edits, publishing with cache refresh, and roles aren't tested yet. That's the 4a acceptance run.
- S3 publish and cache refresh (2026-09-29, deployed version `3a59decf`, `cacheCloudflare()` with `routeRules` `/` maxAge 300 swr 86400). A watcher polled anonymous `GET /` every 5 s. The operator changed the home `text_section` heading in the admin and clicked Publish. D1 `ec_pages.updated_at` for `home` = 21:55:26.453Z. The watcher saw the new heading at 21:55:30 with `cf-cache-status: MISS`, and the next requests were `HIT` with the new text (`age` 6, 9, 12). The publish purged the cached page, and the change was public within one 5 s poll.
  - `published_at` keeps the first publish time (20:45:59Z). Only `updated_at` moves on republish, so evidence uses `updated_at` or the revision row.
  - Limit: only the purge of `/` after an edit to its own entry is shown. Purge of other pages that show the edited entry (menus, shared `site` fields) isn't tested.
- S5 Agent-run gated import and gate close (2026-09-30). Identity: `admin`-scoped token from editor-access S6, launch service token as `EMDASH_HEADERS`, emdash CLI 1.0.1, target `emdash-probe-drill` (fresh D1, setup with `includeContent: false`).
  - First `site import ../probe.emdash --analyze --json` exited 1 `TRANSFER_TARGET_NOT_EMPTY`. The fixture seed still carried 2 redirects. `GET /_emdash/api/redirects` listed them, and `DELETE /_emdash/api/redirects/{id}` twice (200) emptied it. The local run hit the same thing on a `content=0` site. This confirms the setup-seed rule: no redirects in the setup seed.
  - Analyze then returned `planned`, `executable: true`, no blockers, and `plan.principals[].id` for the package author. `GET /_emdash/api/admin/users` returned the one role-50 user. Both IDs were read by script, with no operator input.
  - `--analyze --map-principal <package id>=<admin id> --json` returned a new plan digest with the mapping in `plan.decisions.principalMappings`. `--plan <digest> --confirm --json` with `--map-principal` fails `INVALID_ARGUMENT` "Decisions can only be changed with --analyze". Without it, confirm returned `complete`, `verification: verified`, `receiptDigestValid: true`, with counts 3 collections, 5 entries, 5 revisions, 1 media, 3 redirects, 1 menu, 2 menu items, 3 settings.
  - Gate close: `DELETE /access/apps/{id}` 202, `DELETE /access/service_tokens/{id}` 200, list read-back 0 matches. After 20 s, anonymous `POST /_emdash/api/setup/admin` 400 `SETUP_COMPLETE`, `GET /_emdash/admin` 302 to `/_emdash/admin/login`, `GET /` 200.
  - Rule for L7 and L8: `--map-principal` goes only on the analyze call, and confirm takes only `--plan <digest> --confirm`. The import script reads both principal IDs itself.
- S6 Deployed REST batch (2026-09-30). Identity: `admin`-scoped token plus service token while gated, bearer only after gate close. Target as S5.
  - Content: list `GET /content/pages` 200 `{items, total}` with no `nextCursor` key on the last page. `?status=published` and `?status=scheduled` 200. `GET /content/pages/{id}` 200 `{item, _rev}`. `PUT` with `{seo: {canonical, noIndex}, _rev}` 200, read back. The same `PUT` with the old `_rev` gave 409 `CONFLICT`. `POST /content/pages` `{slug, status: "draft", data}` 201. `POST .../{id}/preview-url` 200 `{url: "/<slug>?_preview=<sig>", expiresAt}`, and the relative URL served the draft with `cache-control: private, no-store`. `POST .../{id}/publish` `{_rev}` 200, `GET .../{id}/revisions` 200 `{items, total}` with `authorId`. `POST .../{id}/schedule` `{scheduledAt}` 200 status `scheduled`, listed under `?status=scheduled`.
  - Menus and settings: `GET /menus/primary` 200, `PUT /menus/primary/items/{id}` `{label}` 200, `GET /settings` 200 `{tagline, title}` (no site URL key), `POST /settings` `{tagline}` 200.
  - Media: `POST /_emdash/api/media` multipart `file` 200 with `contentHash: "sha1:<hex>"`, width, height and `storageKey`. `GET /media/{id}` 200, `PUT /media/{id}` `{alt}` 200, read back. Anonymous `GET /_emdash/api/media/file/{storageKey}` 200 `image/png` with `public, max-age=0, must-revalidate` and `cf-cache-status: BYPASS`.
  - Schema: `POST /schema/block-types` 201, `POST /schema/collections` `{slug, label, urlPattern, supports}` 201, `POST /schema/collections/{slug}/fields` 201, `GET /schema/collections` 200 listing it.
  - Manifest: `GET /manifest` 200 listed only `offer_a`, not `pages` or `site`. The fixture's `pages.day_pair` select stores options as `{value, label}` objects, and the manifest builder throws on them (`api/handlers/manifest.ts:367`, `value.charAt`) and drops the rest silently. The local run shows the admin then reports "Collection "pages" not found". This confirms the seed-options rule for L6 and L7: plain string options only, and the conversion requires every seed slug in the manifest.
  - Deletes: `DELETE /content/pages/{id}` 200, then `DELETE .../{id}/permanent` 200, then `GET` 404 (draft and scheduled entries). `DELETE /media/{id}` 200 `{deleted: true, storageDeleted: true}`, then `GET /media/{id}` 404 and the anonymous file URL 404. `DELETE /schema/collections/{slug}` 200. `DELETE /schema/block-types/{slug}` returned the site's 404 page, so no leaf may name that path.
  - Limits: the edit-lock refusal (`ENTRY_LOCKED`) was proven locally only, because it needs a second user holding the lock.
- S7 Entry IDs kept across import and deployed compare (2026-09-30). Identity: S5 `admin`-scoped launch token, bearer only (gate closed). Target `emdash-probe-drill` on the workers.dev host, emdash 1.0.1.
  - IDs: the imported package `scratchpad/probe.emdash` `records/entry/000000.ndjson` pairs `01M3QENJC35DTYFEERCWEXS9FS` with `pages/home` and `01M3QENJCDGSD3VNGCKA5Y7CVN` with `pages/about`. `GET /_emdash/api/content/pages?limit=50` on the target lists the same two IDs with the same slugs (fork probe 2026-09-29T23:49Z, read again 2026-09-30).
  - Compare: `GET /_emdash/api/content/pages/01M3QENJCDGSD3VNGCKA5Y7CVN/compare` 200 with keys `hasChanges, live, draft` and `hasChanges: false`.
  - Limits: compare was read on a page with no pending draft. content-authority S1 proves `hasChanges: true` locally.
- S8 The full pin set installs clean (2026-09-30). Setup: local `astro dev --host 127.0.0.1` on the probe fixture `scratchpad/a13b898fb051bd5b3/site-c`, the dev-bypass admin (role 50, token never printed), bun 1.4.2, no deploy and no Cloudflare call. Evidence: `scratchpad/a3dc3e6134a7f2328/evidence/`, no tokens.
  - Method: set exact pins in `package.json`:
    - `@astrojs/cloudflare` 14.3.3
    - `@astrojs/react` 6.0.6
    - `@emdash-cms/cloudflare` 1.0.1
    - `astro` 7.3.3 (the framework `ASTRO_BASELINE`)
    - `emdash` 1.0.1
    - `react` 19.2.4 and `react-dom` 19.2.4
    - `wrangler` 4.143.1
    Then ran `rm bun.lock && bun install`.
  - Result:
    - The output was "Resolved, downloaded and extracted [542] Saved lockfile", with 13 packages installed and no peer warnings.
    - Every installed version equals its pin, and the lock holds one `astro`.
    - The site then ran every probe in this file on that set.
  - Limits:
    - `node_modules` and the bun cache were already present.
    - A cold-cache install was not run.
  - Cleanup: dev servers stopped with `astro dev stop`, the fixture's `package.json`, `bun.lock`, seed and `astro.config.mjs` restored, probe routes, the local config and all `local-*` state deleted. Full list: `scratchpad/a3dc3e6134a7f2328/probes.md`.
- S9 Local-to-local export and import with a verified receipt (2026-09-30). Setup: local `astro dev --host 127.0.0.1` on the probe fixture `scratchpad/a13b898fb051bd5b3/site-c`, the dev-bypass admin (role 50, token never printed), bun 1.4.2, no deploy and no Cloudflare call. Evidence: `scratchpad/a3dc3e6134a7f2328/evidence/`, no tokens.
  - Source: `:4621` on the `local-src` DB, filled by dev-bypass from the fill seed (`evidence/fill-seed.json`).
  - Export: `emdash site export --url http://127.0.0.1:4621 --output src.emdash --json` exited 0.
    - `packageDigest` was `sha256:55c4b510…1a1092` with 14 files and 24576 bytes.
    - The file sha256 is in `evidence/src.emdash.sha256`.
  - Target: `:4622` on the new `local-dst` DB (deploy-runtime S10), with the fill seed moved out of `.emdash/`.
    - `dev-bypass?token=1&content=0` returned 200 "Dev setup complete".
    - Redirects and pages were empty.
    - `GET /_emdash/api/admin/users` showed one role-50 user.
    - The setup seed's schema was present.
  - Analyze: `site import src.emdash --analyze --json` exited 0.
    - The plan had `executable: true`, `principals: []` and `blockers: []`.
    - Transformations were `seeded_scaffold_removed` (7 items: the target's 3 seeded collections, 2 taxonomy defs and 2 block types) and `soft_orphan_dropped` (2 taxonomy defs).
    - No `--map-principal` was needed because the package held no authored principals.
  - Confirm: `--plan sha256:af9fcc00…8d142e --confirm --json` exited 0 with `state: complete`, `receipt.verification: verified`, `receiptDigestValid: true` and receipt digest `sha256:14b9c635…fce66e`.
  - Receipt counts:
    | Item | Count |
    |---|---|
    | block_type | 2 |
    | collection | 3 |
    | field | 6 |
    | entry | 4 |
    | revision | 4 |
    | seo | 1 |
    | menu | 1 |
    | menu_item | 2 |
    | redirect | 2 |
    | setting | 3 |
  - Read-back on the target:
    - Both page IDs from the source resolved unchanged: about `01M3QYQNDSKCZC5ZVN8G659ABG` and home `01M3QYQNDE6W548SJRMZ25X1AE`. Both were published.
    - about kept its SEO write (S7) and `day_readable: Utorak`.
    - Redirects included `/old.html` → `/about` 301 in group `Migration`.
    - `/about` served `<title>SEO naslov | EmDash Probe</title>` with `noindex, nofollow`.
    - `robots.txt` and `/sitemap.xml` pointed at `127.0.0.1:4622`.
  - Supports: fork a13b898's local run on 2026-09-30 (`probes-local.md` #36, site a → b) also completed with a verified receipt.
  - Limits:
    - No media in the package (`bytes.media: 0`).
    - No principal mapping was exercised.
  - Cleanup: dev servers stopped with `astro dev stop`, the fixture's `package.json`, `bun.lock`, seed and `astro.config.mjs` restored, probe routes, the local config and all `local-*` state deleted. Full list: `scratchpad/a3dc3e6134a7f2328/probes.md`.
