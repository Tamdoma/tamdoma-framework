# Review A — sourced-page-titles

Base: `6e35a47d87923b895ca84898d4b6f997bd4bab1c`
Reviewed head: `f1c30ffdb` (reported implement head `eeee5fe89` plus two trailer-citation commits `6e9b8a586`, `f1c30ffdb`; `git diff eeee5fe89..HEAD` is empty, so all recorded evidence applies to the reviewed head).

## Verdict: ready

No Fixes, no Nits.

## What was reviewed

- `git diff 6e35a47d8...HEAD` — 57 files: 3 product code sites, 2 doc lines, frozen renderer 1.8.8 bundle, 23 re-recorded expectation fixtures, 1 re-recorded plan baseline, 9 test files with new cases + 4 test fixes.
- `plan.md` D1–D7, `design.md` binding-fork decisions (deployed-titles 1a, home-title Q1 1a, Q2 2a), `brief.md` done-criteria 1–5, `implementation/report.md`.

## Implementation vs plan

- **D1** `generate-sitemap.ts:651` — the `display_title` ternary sources `providerNames[index]` / `serviceCities[index]` / `geoScopes[index]` by `page_kind`, falling through to the old chain. The `index` is the within-kind loop index shared with the `slugify(...)` slug derivation three lines up, so titles and slugs derive from the same record — byte-equal by construction. `assertPoolSize` guards shortfalls; the `??` chain handles the remaining kinds unchanged. Docs (SKILL.md L115, kit/quickref.md L25) updated to match.
- **D2** `network-plan.ts:820` — `planSites` builds `drawnSitemap` as fresh objects: `snapTitles.get(page.slug)` from the deployed snapshot's `03-ia/sitemap.json`, `??` `personaDoc.business_name` for `slug === 'home'`, else drawn value. `draw.sitemap` untouched; `stableJsonForHash` sorts keys so rebuild is hash-safe; home slug is the literal `'home'` the generator seeds at L583. Pass-2 consumers (schema, placements, dilutors, anchors, staged sitemap bytes) all read `state.drawnSitemap`/`state.sitemap` — the one-value rule holds. `previewSiteDraws` (site-draws.ts) unchanged per D2.
- **D3** `render-page.ts:449` — `<title>` drops ` | business` on `source.title === ctx.businessName` (raw byte compare, then `esc`), `RENDERER_VERSION`/`modules.json` bumped, `freeze-renderer.ts` produced `renderers/1.8.8/` whose bundled `render.js` (L17589) carries the identical ternary.
- **D7** accepted staleness stands; no code change required.

## Criteria evidence (recorded runs, all green at implement end)

- C1: `network-plan.test.ts` fresh-plan home=business_name + schema binding — `check-final-network-plan` (181 tests).
- C2: `acceptance.test.ts` `validateSourcedTitles` + `network-plan.test.ts` sourced-titles test (mutated provider `Arōe Health & Wellness Co.` survives byte-for-byte; slugs/url_paths re-verified against a reimplemented slugify) — `check-w1-anatomy`, `check-final-network-plan`.
- C3: snapshot-replay test re-renders old-title sitemaps + schemas for all 3 sites (fixture generalized by `d12f8a0fb` after worker-reported internal inconsistency), replans green, snapshot titles preserved, schema byte-stable — same suite.
- C4a: `assemble-page.test.ts` criterion-4a on real `livePrepRun` artifacts — `check-final-content-2` (308).
- C4b: `link-allocator.test.ts` exact_match anchor = sourced home title — `check-w1-link-alloc`.
- C5: `render-page.test.ts` suffix unit cases + `render-frozen-titles.test.ts` driving the actual frozen `renderers/1.8.8/render.js` in a spawned bun process — `check-final-render`, `check-final-expectations`.
- `akrogon verify` (checks.cheap): green, receipt `check-cheap-1792587169955-638011.log`.

## Spot checks performed (this review)

- Frozen bundle: `renderers/1.8.8/render.js` contains the suffix rule; `closure.json`/`runtimes.json` regenerated; `modules.json` = 1.8.8.
- `1.8.8.json` expectations re-recorded post-freeze by U6 (superseding the freeze-time auto-record) — verified in the expectations suite.
- `favicon-e2e.test.ts` `to_version` repinned 1.8.7→1.8.8 with `Test-Change` trailer — required by the pinned-version test pattern.
- A-side test repairs (`cfc19a912` preview retitle, `45ac0611e` dilutor-fit non-home subject, `eeee5fe89` content-test repairs) each carry `Test-Change` trailers and are consistent with the D2 retitle contract, not symptom-masking: the preview-compare fix applies the documented plan-side retitle before byte-compare; the dilutor-fit fix restores the subject==display_title invariant the test relies on.
- No AREA.md files in the diff. Doc sweep: no other doc pages claim title behavior; the two files describing the changed behavior were updated. Line recorded: no undocumented behavior changed.
- No `.env` access, no live actions, no grants consumed.

## Notes

- The two post-`eeee5fe89` commits are empty tree-wise trailer fixes required by akrogon's Test-Change citation gate; verified via `git diff` showing zero file changes.
- `livePrepRun` extraction into `live-plan-run.ts` is a clean move; `no-test-respawn.test.ts` repointed accordingly. The remaining inline harness in B2.1 is pre-existing duplication the helper cannot absorb without restructuring (B2.1 asserts mid-run artifacts before prep) — pre-leaf pattern, no consequence today.
