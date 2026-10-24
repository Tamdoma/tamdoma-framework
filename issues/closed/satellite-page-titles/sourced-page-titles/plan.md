# Plan: sourced-page-titles

## Decisions

D1 — Source the three record-backed titles inside `generateSitemap` (`generate-sitemap.ts` ~L650). `display_title` becomes `providerNames[index]` for `provider_review`, `serviceCities[index]` for `service_city`, `geoScopes[index]` for `geo_cluster`, evaluated in one expression with the existing `pickedRecord?.title ?? questionRecord?.question ?? topicName ?? titleize(rawSlug)` chain. No `validateSitemap` invariant (design Q2). The home literal `'Home'` stays: it is the generator's structural placeholder and the CLI has no production caller (design home-title Q1 1a). Slugs are unchanged: `slugify(providerName/city/geoScope)` stays the slug source.

D2 — `planSites` (network-plan.ts, pass 1, ~L815) retitles before `perSite.set`: after `personaDoc` is final (including the reserved-identity redraw) and before `state.drawnSitemap`/`state.sitemap` are built from `draw.sitemap`, apply a title map over `drawnSitemap.pages`: when `draw.snapshot !== null`, load `join(draw.snapshot.tree_root, '03-ia', 'sitemap.json')` and restore each snapshot-covered page's recorded `display_title` (appended pages keep their idea titles); then, when the home page is not snapshot-covered, set `home.display_title = personaDoc.business_name`. One edit site so placements, `allocateSiteLinks`, `allocateEligibleDilutors`, `renderSiteSchema`, the staged sitemap bytes and `checkDrift` all read the same value. `previewSiteDraws` is not changed (design): the preview's titles stay draw-time values and the fit binding stays consistent because both sides hash preview titles.

D3 — Renderer suffix rule ships as frozen 1.8.8. In `render-page.ts` `renderPage` (~L449): `<title>` emits `esc(source.title)` alone when `source.title === ctx.businessName`, else `esc(source.title) + ' | ' + esc(ctx.businessName)`. `og:title` and the H1 are unchanged. `render-sites.ts` `RENDERER_VERSION` and `modules.json` `renderer_version` → `1.8.8`; then run `freeze-renderer.ts` to create `renderers/1.8.8/`; frozen versions up to 1.8.7 are never edited. B's dissent (home-only suffix) is recorded; the locked decision is equality on every page kind.

D4 — Re-records, through existing writers only:
- `.claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/byte-freeze/partner_business.sitemap.json` — regenerate via `generateSitemap` output (the file is `JSON.stringify(generateSitemap(input), null, 2) + '\n'` for the pinned partner input in question-records.test.ts); reason: service_city titles now sourced.
- `.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json` — re-run `stageFitted()` + `runPlan` on the pilot-trials snapshot fixture (its ledger has zero `update_cycles`, so it plans fresh) and rewrite `hashes` via `artifactHashes`; reason: every fresh title changes schema/link/sitemap bytes. Precedent: f4939e336/abb8b2336.
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/<v>.json` — `--record <v>` for every shipped `renderers/` version after titles land; the seed rebuilds through `buildFixtureSites` → live planner, so every expectation hash changes.
- Not re-recorded: `fixture-network/sites/*/04-content` recorded pages keep `title: Home` (design names them non-proof); `run-real-inputs.ts` synthesizes `title: ${page.display_title}` dynamically, so drip-cadence inputs follow the new titles without a re-record — verify by running its suite.

D5 — Docs: two agent-doc lines must move with the code — `arch-differentiate-satellite-anatomy/SKILL.md` L115 ("every other kind keeps titleize(slug)" now covers only the slug-pool kinds) and `arch-differentiate-satellite-anatomy/kit/quickref.md` L25 (same sentence). No renderer doc names the ` | business` rule; no human doc is affected.

D6 — Open-for-the-plan answer (design's question on `record-satellite-write-stage.ts` `buildChrome`): the recorder's sitemap is regenerated, not seeded. `recordAttempt` runs the real `prepare-briefs`/`execNetworkPlan` chain (L324-329), so `buildChrome` reads whatever the live generator writes; the seeded-sitemap risk does not exist and no fixture change is needed. New chrome footer/nav labels will simply carry sourced titles when recordings are next replayed.

D7 — `dilutor-eligibility.json` artifacts recorded before this change go stale under the new preview titles: fresh plans gate on `assertFitCurrent` and will halt `PLAN_FIT_STALE` on the next plan of a not-yet-deployed network. The design accepted this; the remedy is the existing dilutor-fit rerun and the implementation report names it. The test-time equivalent is already handled: `writeAllEligible` reseeds after the providers mutation in the new network-plan test.

## Read-first

- `issues/open/satellite-page-titles/sourced-page-titles/design.md` — locked forks and the consumer checklist.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — page-record build at L582-665.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planSites` pass 1 (L790-860), staged writes (L985-1000), `checkDrift` (L295-350).
- `.claude/skills/_shared/scripts/site-draws.ts` — snapshot read at L676-690; preview titles unchanged.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `renderPage` head assembly L435-470.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` and `test/record-expectations.ts` — freeze + expectation writer.
- `learnings/LESSONS.md` — satellite plan-test fixture patterns (snapshot staging, `writeAllEligible`).

## Interfaces

No schema or signature changes. `SitemapPage.display_title` values change for `provider_review`/`service_city`/`geo_cluster` and for home under network-plan. `renderPage`'s emitted `<title>` shape gains the equal-name case. Downstream contracts (`page-brief`, frontmatter, `FitPage`, `buildChrome`) read `display_title` verbatim and need no edits.

## Tests written at plan (committed before product code)

- `network-plan.test.ts`: `fresh plan titles home pages with the persona business_name and schema/anchors read it` (c1); `fresh plan titles provider_review, service_city and geo_cluster pages from their source fields` (c2); `an update replan against a snapshot with old titles completes without PLAN_DRIFT and keeps recorded titles` (c3). Also `testConfig` now derives `site_type_distribution` from declared sites (schema `allOf` binds distribution counts to site kinds).
- `link-allocator.test.ts`: `exact_match anchor text is the sourced home display_title` — already green today (the binding pre-exists; it locks the anchor leg of c1).
- `acceptance.test.ts` (anatomy): `validateSourcedTitles` — same provider/service_city/geo_cluster assertions at the generator boundary plus the titleize-regression guard on slug-pool kinds.
- `assemble-page.test.ts`: `criterion 4a: assembled titles carry the sourced display_title` — live `livePrepRun` artifacts, real `prepare-briefs` output, real `assemble` for a home and a provider_review page. New shared helper `test/live-plan-run.ts` extracted from `prepare-briefs-live-plan.test.ts` (which now imports it).
- `render-page.test.ts`: `title suffix` describe — equal-title page drops the suffix; punctuated provider title keeps `Name | Business`.
- `render-frozen-titles.test.ts` (new file): criterion-5 frozen-bundle proof modeled on `render-frozen-tight-list.test.ts`, rendering `renderers/1.8.8/render.js` on a fixture site.

Recorded run-check output: `check c1-home-title: 1` (`check-c1-home-title-1792584455341-3345189.log`, `"Home"` vs business name); `check c2-sourced-titles-plan: 1` (`check-c2-sourced-titles-plan-1792584459123-3350335.log`, `"Ar E Health Wellness Co"` vs `"Arōe Health & Wellness Co."`); `check c2-sourced-titles-anatomy: 1` (`check-c2-sourced-titles-anatomy-1792584461611-3357505.log`); `check c3-snapshot-carry: 0` (`check-c3-snapshot-carry-1792584465700-3360224.log`, green today — old and new generator titles are byte-identical, so the PLAN_DRIFT it guards only exists once titles land; it goes red iff the change ships without the carry, exactly the design's standing-design note); `check c4a-assemble-title: 1` (`check-c4a-assemble-title-1792584469258-3366486.log`, `"Cottonwood Plumbing Drain"` vs `"Cottonwood Plumbing & Drain"`); `check c4b-render-title: 1` (`check-c4b-render-title-1792584472775-3372607.log`, `"Alpha Plumbing | Alpha Plumbing"`); `check c5-frozen-title: 1` (`check-c5-frozen-title-1792584555671-3442446.log`, `renderers/1.8.8/` does not exist yet); `check c1-anchor-lock: 0` (green, regression lock); `check helper-d6c: 0` (extracted helper green).

## Criterion → proof map

1. Home `display_title` = `business_name`, schema/anchor derive it, two sites differ → `network-plan.test.ts` home-title test (reads `persona.json`, `sitemap.json`, `02-schema/schema.json` counts of the name in the home payload; site-1 is `info_or_blog` whose home template binds both tokens). Anchor leg: `link-allocator.test.ts` exact-match test. Command: `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts --test-name-pattern "persona business_name"` and `.../link-allocator.test.ts --test-name-pattern "exact_match"`. Seconds.
2. `provider_review`/`service_city`/`geo_cluster` titles byte-equal to source fields, mixed-case provider survives, slugs/url_paths unchanged, other kinds keep titleize → the two new tests above at both boundaries (generator `acceptance.test.ts` and planner `network-plan.test.ts`). Commands: `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` and `.../network-plan.test.ts --test-name-pattern "source fields"`. Seconds.
3. Update replan against old-title snapshot completes, keeps recorded titles → `network-plan.test.ts` snapshot test: mutates plan output to old-generator titles (home "Home", titleized provider), re-renders `02-schema` through `renderSiteSchema` so the snapshot's schema matches old titles, `publishSnapshot` all three sites, `pushCycle` all open, replan; asserts completion, per-site title equality with the snapshot, and schema bytes unchanged. Command: `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts --test-name-pattern "snapshot with old titles"`. Seconds.
4. `prepare-briefs` → `assemble-page` frontmatter `title` equals sourced `display_title` for a fresh home and provider_review → `assemble-page.test.ts` criterion-4a test on the real live-plan chain (`livePrepRun`). Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts --test-name-pattern "criterion 4a"`. ~1s after the ~4-minute live build inside the test; timeout 240s. Rerun trigger: the live pipeline is the recording — fixture inputs under `workspaces/seo/satellite-network/test/fixture-network/` replay the same producers.
5. Frozen `renderers/1.8.8` renders the sourced name once in `<title>` when equal, `Name | Business` when different, H1 byte-true after escaping → `render-frozen-titles.test.ts` executes the frozen bundle via `render.js` on a real fixture site (home retitled to `business_name`; provider page "Arōe Health & Wellness Co."). Command: `bun test ./.claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts`. Minutes (fixture build inside the test; timeout 300s).

## Units

Wave 1 (parallel, disjoint paths):

- U1 `anatomy-titles`: own `generate-sitemap.ts` (D1); re-record `test/fixtures/byte-freeze/partner_business.sitemap.json` (D4); edit `SKILL.md` L115 + `kit/quickref.md` L25 (D5). Proof: `bun run test:satellite-anatomy` green including `validateSourcedTitles`.
- U2 `network-plan-titles`: own `network-plan.ts` (D2). Proof: `bun run test:satellite-network-plan` green including the three new tests; the snapshot test stays green with the carry and would halt `PLAN_DRIFT` without it.
- U3 `renderer-title`: own `render-page.ts`, `render-sites.ts`, `modules.json`, `renderers/1.8.8/` (D3 freeze). Proof: `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts` and `render-frozen-titles.test.ts` green. Do not re-record expectations here — U5 owns that.

Wave 2 (parallel, each needs wave-1 landed):

- U4 `plumbing-baseline`: own `arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json` (D4 re-record, needs U1+U2 output). Proof: `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`.
- U5 `expectation-rerecord`: own `dev-render-satellite/test/fixtures/renderer-expectations/*.json` for every shipped version including 1.8.8 (needs U1+U2 for seed bytes and U3 for the new bundle). Proof: `bun run test:renderer-expectations`.

Shared test resource note: U4/U5 both run the live planner on their own temp roots; no shared fixture files or accounts, so they may run in parallel.

## Verification

- Per-criterion: the commands in the criterion map above.
- Suite level: `bun run test:satellite-anatomy`, `bun run test:satellite-network-plan`, `bun run test:satellite-content`, `bun run test:render-satellite`, `bun run test:renderer-expectations`, `bun run test:satellite-fixture-network`, `bun run test:drip-cadence`, `bun run test:satellite-network`.
- Repo gates: `bun run hooks:typecheck`; merge-time `framework:verify:cheap` chain per repo convention.
- No model or outside call in any proof; nothing new is recorded. No credentials are required — `akrogon status` shows none missing for this leaf.
- Restart boundaries: the work is a unit suite; any failed re-record reruns its writer command end-to-end with no partial state (each writer is idempotent over the fixture file).

## Notes for implement

- `testConfig`'s new distribution derivation is required for any config containing `local_qa`; keep it.
- The criterion-3 test asserts on all three sites (rank + footer + home placements) because the anchor-mix capacity model charges peer slots against the deficit — an isolated site-2 replan cannot re-place its own anchors. Do not narrow it back.
- If `assemble-page`'s review-body checks ever reject the synthesized lowercase body, keep the body digit-free and every planned dilutor linked exactly once; the real brief supplies `proper_noun_allowlist` and `provider_context`.
- `akrogon verify` and the printed `checks` commands remain the command's to run; this plan adds no merge_checks beyond `framework:verify:cheap` convention.
