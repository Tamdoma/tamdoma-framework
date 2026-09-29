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
