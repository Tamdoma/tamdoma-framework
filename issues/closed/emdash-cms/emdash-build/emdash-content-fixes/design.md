# Design: emdash-content-fixes

## Binding decisions, verbatim

### content-authority
Operator 2026-09-29, verbatim: "1a |"
- 1a: the runtime-shape 2a conversion script gains one update mode. Import records a `src/data` page to entry ID map. Each fix goes to the owner of the broken thing: a stored value goes to EmDash, a generator goes to code. When the fix plan is prepared, each content fix is recorded as entry ID, revision token, field path by block `_key`, old value and new value, and is approved at the existing plan checkpoint. At apply time the script writes through REST `PUT /_emdash/api/content/{collection}/{id}` (`data` or `seo`) with the recorded token. A conflict, held lock or pending client draft sends that item back for review, and a fresh token is never fetched to push past it. It publishes with the revision returned by the write, reads through `.../compare`, and proves each fix on a fresh fetch of the served page. Evidence for content fixes is entry ID, revision and a served-page check, and `affected_files` stays for file changes. The same path serves later direct `write-content` apply-change, `targeted/missing-fields` and `targeted/apply-site-annotations` requests on a launched site. Menus, settings and media use their own APIs, each probed separately. The leaf uses an admin-created bearer token held in an env var. Reason: one scripted path, no model spend, and client edits are never overwritten. Foreclosed: 1b manual dashboard tasks, 1c edit `src/data` and push.

Probes (content-authority):
- S1 local. Identity: local dev admin from dev-bypass (token kept in scratchpad, never printed). Version: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro ^7.3.2, wrangler 4.143.1, fixture = EmDash starter-cloudflare with a probe seed (`scratchpad/fixture`). Date 2026-09-29. Cleanup: local dev server and `.wrangler` state deleted at probe end.
  - `GET /_emdash/api/content/pages/{id}`: returns `{item, _rev}`.
  - `PUT .../{id}` with `{data, _rev}` and header `X-EmDash-Request: 1`: 200. It creates a draft revision and leaves the live revision unchanged. Returns a new `_rev`.
  - Same `PUT` with the old `_rev`: `CONFLICT` "Content has been modified since last read (version conflict)".
  - `GET .../{id}/compare`: `hasChanges: true` with live and draft data.
  - `POST .../{id}/publish` with `{_rev}`: 200, draft becomes live.
  - Limits: lock conflict, pending client draft, SEO write and served-page cache refresh are proven only on the deployed site (S3).
- S2 REST edits. Local (2026-09-30). Identity: dev admin session and API tokens on copies of the probe fixture served by `astro dev` on 127.0.0.1, and `wrangler dev --local` for the built Worker. Versions: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro 7.3.5, wrangler 4.143.1, bun 1.4.2, Playwright 1.63.0. All tokens were revoked afterwards (list read-back empty) and the servers stopped. Deployed counterparts are in verification S6.
  - An SEO-only `PUT` on a published entry changes the live page with no publish step, because SEO is not revisioned.
  - With an Editor holding `POST .../{id}/lock` (7-minute lease), `PUT`, SEO-only `PUT` and publish from an admin token returned 409 `ENTRY_LOCKED` with `{userId, userName, acquiredAt, expiresAt}`. `overrideLock: true` returned 200.
  - Rule for L9: fixes never pass `overrideLock`. `ENTRY_LOCKED` returns the fix for review. An SEO fix is live on save, so it runs only after approval.

Probes (verification S6, deployed REST batch, 2026-09-30), verbatim:
  - Content: list `GET /content/pages` 200 `{items, total}` with no `nextCursor` key on the last page. `?status=published` and `?status=scheduled` 200. `GET /content/pages/{id}` 200 `{item, _rev}`. `PUT` with `{seo: {canonical, noIndex}, _rev}` 200, read back. The same `PUT` with the old `_rev` gave 409 `CONFLICT`. `POST /content/pages` `{slug, status: "draft", data}` 201. `POST .../{id}/preview-url` 200 `{url: "/<slug>?_preview=<sig>", expiresAt}`, and the relative URL served the draft with `cache-control: private, no-store`. `POST .../{id}/publish` `{_rev}` 200, `GET .../{id}/revisions` 200 `{items, total}` with `authorId`. `POST .../{id}/schedule` `{scheduledAt}` 200 status `scheduled`, listed under `?status=scheduled`.
  - Menus and settings: `GET /menus/primary` 200, `PUT /menus/primary/items/{id}` `{label}` 200, `GET /settings` 200 `{tagline, title}` (no site URL key), `POST /settings` `{tagline}` 200.
  - Media: `POST /_emdash/api/media` multipart `file` 200 with `contentHash: "sha1:<hex>"`, width, height and `storageKey`. `GET /media/{id}` 200, `PUT /media/{id}` `{alt}` 200, read back. Anonymous `GET /_emdash/api/media/file/{storageKey}` 200 `image/png` with `public, max-age=0, must-revalidate` and `cf-cache-status: BYPASS`.
  - Limits: the edit-lock refusal (`ENTRY_LOCKED`) was proven locally only, because it needs a second user holding the lock.

Probes (editor-access S7), for the local Editor in the lock test, verbatim:
  - Local REST proof (2026-09-30, 127.0.0.1, `astro dev`, emdash 1.0.1, no email provider): invite `{email, role: 40}` returned `inviteUrl`, `GET /auth/invite/accept?token` 200, `POST /auth/invite/register-options` `{token, name}` 200, `POST /auth/invite/complete` `{token, name, credential}` 200 with a session.
  - Limits: the deployed Editor path was not run for the reason above. The local passkey was a software key over REST, not a browser.

### runtime-shape
Operator 2026-09-29, verbatim: "I agree with your input on keeping src/data as the source of truth."
Meaning: `src/data` is the source of truth until import. Writer skills write `src/data` from then on, and old markdown is not synced. After import, EmDash is the source of truth, and nothing syncs back. One mapping script serves import and any later framework edit.

### scope
Operator 2026-09-29, verbatim: "1a - we will add ecommerce addon soon through akrogon, so they will be able to buy through Shopify for example. The product pages and product lists / collections whatever are never gonna be done through EmDash. | 2a | 3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash |"
- 1a: products, product lists and categories never go into EmDash, now or later. Their routes render on request from `src/data`, changed through code and Builds, and a later akrogon ecommerce addon (Shopify or similar) owns them. This is the one recorded exception to "EmDash is truth after import", so product fixes never use the REST update path. EmDash holds every other page, menus and the `site` entry. The kit sitemap lists these build-time routes next to EmDash entries. Foreclosed: 1b split product record, 1c EmDash catalog.

### seo-surfaces
Operator 2026-09-29, verbatim: "1a | 2a | 3a | 4a |"
- 3a: SEO is enabled explicitly on routable collections. Editors change title, description and OG image. Canonical and "hide from search engines" are agency-only by convention, and the post-go-live SEO audit flags entries whose canonical differs from their URL or that are hidden. The layout renders `<title>` from resolved SEO, and the framework JSON-LD graph stays without EmDash's generic script. Foreclosed: 3b editor-owned canonical and noindex, 3c SEO off.

### Probe rules bound here, verbatim from DRAFTING cross-leaf rules
- Cache (seo-surfaces S3, Rule for L6): every `Astro.cache.set(...)` runs in route frontmatter under `src/pages/`. Routes fetch menu and every shared entry with `...WithCacheHint` loaders and pass data to layouts as props. Components never call `Astro.cache.set`.
- Settings (seo-surfaces S4, Rule for L6): "the kit's settings loader reads each needed key with `getSiteSetting(key)`, sets the hint `{tags: ["emdash:settings"]}` from one kit constant, and never calls `getSiteSettings()` or `getSiteSettingsWithCacheHint()`. The kit check fails any route, layout or component that calls them. L8 acceptance keeps the settings edit within 10 s as the proof." `writeSiteSetting` relies on this, and `proveServedPage` is its check.
- seo-surfaces S4 Limits: "`EmDashHead` and plugins may still call `getSiteSettings()` for their own output (favicon, SEO defaults), so those parts can lag across isolates. Only title, tagline and logo were measured." A setting fix whose served output comes from `EmDashHead` may fail `proveServedPage` and is then returned for review.
- `$media` cannot read local images (SSRF guard). Upload with `POST /_emdash/api/media`, set alt with `PUT /_emdash/api/media/{id}`, contentHash is sha1.
- Evidence of publish uses `updated_at` or the revision row, not `published_at`.

## Excluded binding decisions
- runtime-shape 1a to 5a and 3a revised: page cache, conversion, attach point and setup belong to L6, L7 and L8. This leaf relies on the result only.
- editor-access (all): Access gate, OAuth, email and acceptance belong to L5 and L8. This leaf uses only `EMDASH_TOKEN`.
- deploy-runtime (all): deploy profile and go-live belong to L4 and L8.
- verification 1a, 2a: conversion and first-boot checks belong to L7 and L8. L8 calls this leaf's functions for check 4.
- seo-surfaces 1a, 2a, 4a: sitemap, redirects, headers and toolbar belong to L6.
- content-model (all): the block and collection model is fixed by L6 and L7. This leaf writes into it by field path.
- media 1a to 3a: image delivery and conversion belong to L6 and L7. Only the alt write rule above applies.
- admin-branding (all): branding config belongs to L6 and L8.
- scope 2a, 3a: blog and landing collection choices belong to L7 and L10.
- operations, landing-hub, landing-fleet, landing-multi-offer: backup, health, upgrade and offers belong to L1 to L3 and L10 to L13.

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: tests hit a real local EmDash with a dev-bypass admin token. The live run uses the real `EMDASH_TOKEN`.
- Server-side authorization: EmDash enforces scopes on every route. This leaf adds no public path.
- Real backend mutations: every write is a real REST call, read back through `GET`, `compare` and the served page.
- No hardcoded secrets: `EMDASH_TOKEN` is read from env. Errors redact it.
- No vanity tests: each test targets one failure named in the criteria.
- Negative and edge cases: stale `_rev`, pending draft, held lock, 5xx, unmapped path, menu or setting changed since planning, served page unchanged, cache-busting URL as false proof.
- User-visible flow: the served page is the flow. Criterion 5 runs the two CLIs end to end on the local fixture and keeps the receipt as artifact. A real anonymous `GET` is the check, so no browser is needed.
- Cheapest test: local EmDash covers the REST contract. The lock test uses a real local Editor holding the lock (content-authority S2, editor-access S7). Only the 5xx uses a local stub server, because EmDash has no way to force one. Cache purge on a deployed page needs L4, L5 and L8, so that proof sits in L8's live launch run, which calls this leaf's functions.
- Chain trigger: this leaf consumes L7's entry map. Its tests use a map produced by L7's real import step on the fixture, recorded with source and capture command, re-recorded never hand-patched. L8 consumes this leaf's functions for first-boot check 4 and acceptance. This leaf owns spine stage 3 (content fixes) in `bun run spine:emdash`, which runs in its blocking checks on the site that stage 2 imported (criterion 7) (A,B).
- Slow or live run: this leaf has none. A bug L8's live run finds here is fixed under L8's in-branch rule with a fail-first test in this leaf's tests.
- Writer and checker share one rule: the receipt rule lives in `verify-content-fix-receipt.ts`. `remediation-coverage.md` calls that script instead of restating the rule.
- Agent-owned work: the operator only approves the plan at the existing product checkpoint. No leaf step needs the operator.
- Secrets in the consumer repo `.env`: `EMDASH_TOKEN` lives there.

## Leaf architecture

### Owned surfaces
- `.claude/skills/dev-build-emdash/scripts/content-update.ts`: library. Exports:
  - `planContentFixes(input: {siteUrl: string, entryMapPath: string, fixes: ContentFixRequest[]}): Promise<ContentFixPlan>`
  - `applyContentFix(item: PlannedContentFix, siteUrl: string): Promise<ContentFixResult>`. A `data` item is `PUT` then published. An `seo` item is one `PUT` and no publish. No body ever carries `overrideLock`. `ENTRY_LOCKED` returns the item with reason `locked`.
  - `publishRevision(collection: string, id: string, rev: string, siteUrl: string): Promise<PublishedRevision>`
  - `proveServedPage(url: string, expect: {present: string[], absent: string[]}, timeoutMs: number): Promise<ServedPageProof>`. It polls every 2 s on the canonical URL only and records `cf-cache-status` and `age`.
  - `writeMenuItem(menu: string, itemId: string, oldValue: MenuItemValue, newValue: MenuItemValue, siteUrl: string): Promise<SurfaceWriteResult>` through `PUT /_emdash/api/menus/{name}/items/{id}`.
  - `writeSiteSetting(key: string, oldValue: string, newValue: string, siteUrl: string): Promise<SurfaceWriteResult>` through `GET` then `POST /_emdash/api/settings`.
  - `writeMediaAlt(mediaId: string, oldAlt: string, newAlt: string, siteUrl: string): Promise<SurfaceWriteResult>` through `PUT /_emdash/api/media/{id}`.
  - `listSeoOverrides(siteUrl: string, entryMapPath: string): Promise<SeoOverride[]>`
  - Result type is a discriminated union: `{status: "applied", ...} | {status: "returned_for_review", reason: "conflict" | "locked" | "pending_draft" | "value_changed"}`.
- `.claude/skills/dev-build-emdash/scripts/run-content-fix-plan.ts`: CLI. Reads the fix list and entry map, writes `content-fix-plan.json` next to the calling phase's plan.
- `.claude/skills/dev-build-emdash/scripts/run-content-fix-apply.ts`: CLI. Reads the approved plan, applies, writes `content-fix-receipt.json`.
- `.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts`: the one receipt rule, with `--self-test`.
- `.claude/skills/dev-build-emdash/subroutines/targeted/content-fix-plan.md` and `targeted/content-fix-apply.md`, plus route entries `content-fix-plan` and `content-fix-apply` in `dev-build-emdash/SKILL.md`.
- Stage 3 of `.claude/skills/dev-build-emdash/scripts/spine.ts`, which L7 creates (A,B).
- Tests: `.claude/skills/dev-build-emdash/test/{content-update,content-update-lock,served-page-proof,content-fix-flow}.test.ts`, and the package script `test:emdash-content-fixes` in `package.json`.
- Prose edits, EmDash branch only:
  - `.claude/workspaces/website/blueprints/technical-seo-fix.md`: `review-and-plan` runs `run-content-fix-plan.ts` for stored-value findings before its existing checkpoint, and adds `owner: emdash` rows plus `listSeoOverrides` review rows to `execution-plan.md`. `apply-approved-fixes` runs `run-content-fix-apply.ts` for those rows.
  - `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md`: `owner: emdash` rows are proven by `verify-content-fix-receipt.ts`, not by `affected_files` or `npm run build`.
  - `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`, `missing-fields.md`, `apply-site-annotations.md` and `.claude/skills/write-content/subroutines/targeted/apply-change.md`: on an imported EmDash site, stored values go through `content-fix-plan` and `content-fix-apply`. Code and generator fixes stay on the file path.

### Interfaces
- Branch condition: `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` has `worker.runtime: emdash` (L4) (A,C) and L7's import receipt exists at `.spec/workspaces/<workspace>/deliverables/development/emdash/<project>/import-receipt.json`. Both must hold.
- Accepted promise to L8: `applyContentFix`, `publishRevision`, `proveServedPage`, `writeMenuItem` and `writeSiteSetting` are exported from `content-update.ts` with the signatures above. L8 calls them in first-boot check 4 and acceptance.
- Accepted from L7: `scripts/spine.ts` with stages 1 and 2 (A,B), `page-entry-map.json`, and `targeted/apply-change`, which this leaf extends with the REST path in place of the `IMPORTED_USE_UPDATE_MODE` halt.
- Secrets: `EMDASH_TOKEN` (scope `admin`) is read with `resolveSecret` and errors pass through `redact`, both from `.claude/skills/_shared/libraries/secret-env/index.ts`. One without the other is an error, not a fallback.
- Site URL: the canonical host from deploy.yaml after go-live, the workers.dev address before it.
- Owner split: a value is `owner: emdash` only when its `src/data` path is in the entry map. Everything else is `owner: code`.
- Menu, setting and media writes carry no revision token. They compare the current value to the recorded old value right before writing and return the item for review on any difference.
- Publish evidence: `_rev` and `updated_at` or the revision row ID. `published_at` is never used.

### Exclusions
- Product collections, lists and categories (scope 1a). They are never in the entry map.
- Creating or deleting entries, schema changes and redirects. The fix path edits existing values only.
- Canonical and noindex values are listed for review, never written by an automatic fix.
- Any `/_emdash/api/admin/*` call. The test Editor is created only on the local fixture.

### Dependencies
- L7 `emdash-conversion` (blocked-by): the `dev-build-emdash` skill folder, the local fixture, and the entry map written at import. The map holds, per page, the `src/data` path, route, collection, entry ID, and section ID to block `_key` mapping, with products left out.
- L8 `emdash-launch` consumes the exported functions and is not a prerequisite. L8's live launch run is where lock, pending client draft and cache purge get their deployed proof.
