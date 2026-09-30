# Chart: emdash-cms

## Destination
A client whose blueprint accepted the EmDash extension gets an Astro site that renders live from EmDash on Cloudflare, with the Cloudflare page cache. Every page, the homepage, shared chrome and every template family can be edited in the EmDash dashboard. The agency admin claims setup, and the admin shows the chosen branding. Declined blueprints build exactly as today.

## Forks taken
- [runtime-shape](forks/runtime-shape.md): live pages with EmDash's Cloudflare cache, deterministic conversion of the verified static site, one extension after client review and before go-live in all four blueprints, OAuth first admin, `src/data` truth until import and EmDash truth after.
- [content-model](forks/content-model.md): hero and footer fixed, every other `src/data` section is an addable block, `pages` plus family collections, menus, native settings without logo and favicon (media revision), one `site` entry, Markdown text in repeater items.
- [deploy-runtime](forks/deploy-runtime.md): `runtime: static|emdash` in `dev-cf-workers-deploy`, no Lens on EmDash, one Worker, D1 and R2 with the site URL switched at go-live.
- [content-authority](forks/content-authority.md): the conversion script's update mode writes approved content fixes through EmDash REST, with revision tokens recorded at planning and served-page proof.
- [verification](forks/verification.md): one validated seed loaded locally by dev-bypass, a crawl comparison of every route, output gates rerun on the crawl, and six first-boot checks.
- [editor-access](forks/editor-access.md): a temporary Access gate on the whole Worker until the import verifies, a per-site agency GitHub OAuth app, Cloudflare email invites with passkeys, clients as Editor, agency acceptance before go-live.
- [seo-surfaces](forks/seo-surfaces.md): a kit flat sitemap with `/`, EmDash robots.txt, redirects in EmDash plus a Worker table for file-like paths, headers in middleware, editors limited to title, description and OG image by convention, toolbar off.
- [media](forks/media.md): content images to EmDash with per-block alt fields, logo and favicon as site files, EmDash `Image` with the `IMAGES` binding and a one-hour cache, a 20 MB per-image limit, Images Paid on EmDash accounts.
- [admin-branding](forks/admin-branding.md): client brand with an agency footer credit from existing brand files, client-language labels, readable dropdown values, update banner off.
- [scope](forks/scope.md): products and categories never in EmDash (a later akrogon shop addon owns them), a blog only when planned, landing pages on request with variants rendered from one entry.
- [landing-fleet](forks/landing-fleet.md): one EmDash site per client for all its landing offers, Workers Paid on EmDash accounts, ended offers unpublished and redirected with data kept.
- [landing-hub](forks/landing-hub.md): a verified hub binding picks first or later offer, deploy phases gain join mode, an add-to-site extension after bringup, a folder and EmDash collection per offer, shared domain, login and analytics per client.
- [landing-multi-offer](forks/landing-multi-offer.md): offers walked one after another with an `offer_slug` binding, join-mode deploy for static builds too, path-limited offer analytics, an unchanged-output gate, a separate prerequisite issue the EmDash join depends on.
- [operations](forks/operations.md): agency-owned restore with Time Travel plus a daily export and dated media copies, on-demand agent upgrades (no automatic update detection) with a mechanical edit freeze, canary first, hourly health checks.

## Handoff choices
Operator 2026-09-29, verbatim: "n1 - ok" (split: issue `landing-multi-offer` L1-L3, epic `emdash-cms` L4-L13 as proposed) and "n12 - no" (debate: no).

## Open forks
None.

## Fog
None.

## Brief rules from fog ([fog-merged](slots/fog-merged.md), A,B,C)
- Many locations: a location page loads one entry by slug. Listings and the kit sitemap read in cursor pages with an explicit limit, fail on a partial walk, and the sitemap URL count equals the published indexable entry count. Filters use stored fields, never ID arrays (the live `where` array is one unchunked `IN` list, loader.ts:916-919). The cold first-boot crawl at real size is the proof.
- Forms: stay on Formspark through `forms.yaml`, unchanged. Nothing reads `dist`, and the action carries the form ID. `form-integration` runs its browser check on the Worker preview URL, and a test submission needs per-run consent.

## Off route
- Satellite git write-back, sync Worker, GitHub PAT queue and custom git-sync plugin from the field reports: excluded by runtime-shape 1a (live pages), B F2.
- Satellite networks: operator 2026-09-29, "satellite websites won't have emdash".
- Ecommerce selling, product pages and product lists: operator lock, a later akrogon shop addon (Shopify or similar) owns them.
- technical-seo-fix retrofits of existing sites (A,B,C).
- Sandboxed plugins, including `@emdash-cms/plugin-forms`: they need `LOADER` and `PluginBridge`, and forms stay in code (A,B,C).
- Syncing EmDash edits back to `src/data`: operator agreed EmDash is truth after import.
- Inserted-phase route resolution: its own chart, `issues/chart/extension-routing/`, which this chart depends on.

## Spine

Command: `bun run spine:emdash`. It runs `.claude/skills/dev-build-emdash/scripts/spine.ts` on the kit fixture project with local EmDash only. It exits non-zero on any failed stage and writes `spine-report.json`, which names each stage as real or recorded and gives each recording's source, date, deployed version and capture command. It runs in the blocking checks of L7, L8 and L9.

| # | Stage | Owner | Runs real | Replays recorded | Output to next stage |
|---|---|---|---|---|---|
| 1 | Conversion | L7 `emdash-conversion` | `write-profile`, `build-seed`, `fill-local` (local ID `emdash-src`), `crawl-compare`, `run-gates`, `export` | none | site package, `entry-ids.json`, `page-entry-map.json`, conversion receipt with `written_paths` |
| 2 | Gated launch | L8 `emdash-launch` | `runLaunch` against a second local EmDash (new local ID): `claimSetup` in headless Chromium with a virtual passkey, the users and manifest guards, `runSiteImport` | L4 `runEmdashPreflight`, `runPrep`, `runBringUp` and L5 `openGate`, `proveGate`, `closeGate` outputs from L8 criterion 8 | imported site, `EMDASH_TOKEN` in memory, import receipt, `launch.json` |
| 3 | Content fixes | L9 `emdash-content-fixes` | `run-content-fix-plan`, `run-content-fix-apply` for one `data` fix and one SEO fix, `writeMenuItem`, `writeSiteSetting`, `verify-content-fix-receipt`, `proveServedPage` | none | content-fix receipt, changed site |
| 4 | Launch checks | L8 `emdash-launch` | `verify-first-boot.ts` checks 1, 4, 5 and the admin sign-in of check 6 on the stage 2 site, with `openAdminSession` | check 2 crawl and check 3 `cf-cache-status` responses from L8 criterion 8 | `first-boot.json` |

Build order and stand-ins:
- L7 creates `spine.ts` with stage 1 and a stage 2 that is L7's own real local import (criterion 9). No stand-in exists before it.
- L9 adds stage 3 on the site that stage 2 imported. It is blocked-by L7.
- L8 replaces stage 2 with the gated launch, deletes the ungated import stage, and adds stage 4. It is blocked-by L7 and L9.

Rule owners where writer and checker sit in different leaves:
- Seed and select-option rule: L6 `checkSeed` and `checkSelectOptions`. L7 writes seeds, L10 writes REST fields.
- Schema slug rule: L6 `toSchemaSlug`. L7 and L10 write slugs, L6's offer route reads them.
- Mapping and compare rules: L7 `mapSectionsToSchema`, `capturePage` and `comparePages`. L10 calls them unchanged.
- Entry ID map: L7 writes `entry-ids.json`, L10 adds offer keys, L8 first-boot check 1 resolves every ID.
- Content-fix receipt rule: L9 `verify-content-fix-receipt.ts`. L8 check 4 and `test-verify` call it.
- Sitemap rule: L6's sitemap builder. L7's `verify-sitemap.js --runtime emdash` and L8's warm-sitemap check read it.
- Gate rule: L5 `workerGatePlan`, read by both `openGate` and `proveGate`.

L8 criterion 8 and L10 criterion 10 state their repair scope and final-proof rule. The L4 and L5 live runs are checked by their own merge.

Partial handoff: `landing-multi-offer` (offer-walk-binding, offer-join-deploy, offer-analytics-join) written to `issues/open/landing-multi-offer/` on 2026-09-30. Operations proof: [operations/landing-multi-offer.md](operations/landing-multi-offer.md).
Epic `emdash-cms` held: emdash-deploy-profile needs the Billing Read probe of `GET /accounts/{id}/subscriptions`, which returns 403 with the only Cloudflare token in env. Every other epic leaf depends on it or shares its index.
Epic drafts ready for handoff once that probe passes: [slots/leaf-drafts-merged/](slots/leaf-drafts-merged/). They merge B and C reviews ([B](slots/leaf-review-B.md), [C](slots/leaf-review-C.md)) and the disagreement-only checks ([B](slots/merge-check-B.md), [C](slots/merge-check-C.md)), all applied. Every other named operation cites a fork probe or a stated local or operator-checkpoint proof. All cloud probe resources are deleted except `emdash-probe-backup`, whose locked object frees after 2026-09-30T20:49Z (operations S10).
Held 2026-09-30
Epic handed off after Billing Read passed (deploy-runtime S11). Operations proof: [operations/](operations/). The operator answered "Yes, to all" on 2026-09-30, accepting the choices already written into the leaves: D1 the agent does the first passkey setup, D2 no Settings > Email step, D3 the throwaway Editor runs in client acceptance, D4 wrangler pinned at 4.143.1, D5 wrangler added to the static kit devDependencies, D6 recovery is placeholder redeploy, gate close, rerun, and R1 accepted (`GITHUB_SECOND_USER` halts the launch). Linger is on (2026-09-30).
Handed off 2026-09-30
