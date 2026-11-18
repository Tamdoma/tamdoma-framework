# Leaf review D: built-output-gates

Slot D. Drafts read 2026-11-18 against head `def6a2465a`. Evidence is practitioner tier (code read at head) unless marked. Paths are under `.claude/` unless they start with another root.

## built-link-orphans

- D1, consumer not owned and likely red. `skills/dev-build-emdash/test/route-fidelity.test.ts:201-206` writes intent rows for `/categories/widgets` and `/products/widget-a` with the reason "collection detail page, not nav-resident". Under the new rule an intent route that is reachable is stale and exits non-zero. If the fixture's listings link those pages, this test goes red and the leaf cannot edit it. The design says only "its file format stays unchanged". Whether the fixture links them is unverified. The plan must run it, and the file needs to be owned.
- D2, missing consumers. `skills/dev-build-astro/test/mpa-navigation/run.js:302` runs `verify-nav-closure.js` on the MPA fixture. `workflow/scripts/lib/blueprint-fixture.ts:307-316` writes a nav spec "so nav-closure validates". Neither is named, and `bun run test:mpa-navigation` is not in this leaf's proofs.
- D3, wrong paths. The design lists `docs/validation.md` and `docs/canonical-data-sources.md` in the same clause as the skill's `subroutines/phases/post-build-gate.md`. They live at `.claude/docs/validation.md` and `.claude/docs/canonical-data-sources.md`.
- D4, rule text with no owner. `skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:118` and `:182` state the orphan rule as "`Inlinks` is 0", and `:185` lists the section fields. The leaf excludes this file as a recorded input. After the leaf the doc contradicts the script, and the new incomplete-members field is undocumented. The leaf needs either a stated limit that names the drift and who fixes it, or a re-record grant.
- D5, pick with no criterion. "Self-links are ignored" on the build side (gate-evidence F1) has no done-criterion. Criterion 1 covers a page with no links, not a page whose only inbound link is its own.

## schema-route-identity

schema-route-identity: none

## pre-page-evidence

- D6, missing consumer. `skills/dev-build-astro/libraries/prohibitions.md:134` and `:183` tell the reader to run the strict command "before Phase 10 and after Phase 15". Under F3 a strict run before pages exist still exits `DIST_ROOT_MISSING`. The leaf owns only `whole-skill-default.md`. `bfcache-window-events` owns `prohibitions.md` for other lines, so this line has no owner.

## layer-import-check

- D7, owned files cannot hold the proof. The design owns `css-checks.js` "and its self-test cases". `css-checks.js` has no self-test, and no Check 19 case exists anywhere (grep for `checkCascadeLayerDiscipline`, "Check 19", "layer discipline" under `scripts`, `test`, `hooks/tests`: only the function and its caller). The three criteria need new cases. The natural home is `runSourceChecksSelfTest` in `scripts/verify-astro-architecture.js:982`, which `pre-page-evidence` and `bfcache-window-events` own. The leaf must own a named test home.

## bfcache-window-events

- D8, fixture not owned, goes red. `skills/dev-build-astro/scripts/fixtures/raster-gate/project/src/layouts/BaseLayout.astro:11-12` binds `pageshow` and `pagehide` on `document`, and `raster-gate/offer-bound/src/layouts/BaseLayout.astro` does too. The raster self-test runs the full CLI on them and expects exit 0 (`scripts/verify-astro-architecture.js:538-552`, "exit 0 in normal and strict mode"). Once Check 23 fails the `document` form, `test:sb-arch-raster-gate` fails. Add both layouts to the owned files.
- D9, criterion names a test file. Criterion 4 names `test/mpa-navigation/run.js`. Reword it to the property: the MPA suite fails with a drift error when the fixture observer or lifecycle script differs from the kit.
- D10, docs that teach the lifecycle and are not owned: `subroutines/phases/layouts.md:89` and `libraries/typed-nav-rendering.md:55`. Both describe the events without a target, so they may need no edit. The plan should confirm.

## page-map-data-pairing

- D11, consumers not owned, one pins the deleted skip. `hooks/tests/analytics-sink-skip.test.ts` and `hooks/tests/approved-render-coverage.test.ts` both reference `extractDataFiles` or `skippedFiles`. The first tests the `ANALYTICS_SINK_PATH` skip this leaf deletes. It must be deleted or rewritten (signpost 4a), and neither file is in the owned list.

## astro-fence-reader

- D12, criterion 5 has no owned test home. `extractRenderOrder` is module-private and called only at `composition-checks.js:133` (Check 16). The owned test surfaces are `fixtures/href-gate/**` and the `test:sb-scan-helpers` cases. A Check 16 case lives with `test/composition-page-map.test.ts` (`test:sb-composition-page-map`), which is not owned.

## ISSUE.md and sources

None. All six `ISSUE.md` files and the `sources` I read match their seeds.
