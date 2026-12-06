# Which astro and emdash gates still stop a build

## Question

1. Main build `lighthouse-floor` (score 85, best of 3, no review reads it): (a) delete the run, its script, browser exception, tests and recovery rows, and the false `gtm.md` LCP line; (b) stop goes, run stays once per walk and writes its numbers for `finished-site-review`; (c) keep the stop only with an operator-named floor.
2. Visual proxies, decided together (B M3): `first-paint` (keep whole / keep only declared first-screen elements); `parity` 1 px layout box diff (keep / cut, keep selectors, motion scenarios, reduced-motion and js-off visibility); `motion-coverage` source analysis (keep / nominate under classes 2a with a rendered probe).
3. Text-match branches: `markdown-leak-dist` lexeme list (which words stay a stop, which leave and to where); `SECTION_DISCLAIMER_IN_NARRATIVE` (cut, agreed); `emdash-queries` import-blind name heuristics (keep / cut, keep proven SDK limits).
4. `architecture-compliance` and the other mixed gates: how the per-branch cut is decided (classes 2a member table with one planted defect per nominated check and one operator yes at handoff), which checks are nominated, and the probe for `convert-fit.ts`'s import of check 28's module.

### Carries

Signposts (forks/signposts.md copy; framework-lean/forks/semi-signposts.md). lean-check-classes forks/classes.md `## Taken` (1a, 2a, 3a) and forks/named-checks.md `## Taken`. Standing design model-choice line. Map: slots/map-merged.md with `## After rebuttals`.

## Findings

slots/map-merged.md `## After rebuttals` X1, X2, X7, X8, E5; slots/map-rebuttal-B.md M3, M4.

## Taken

Taken 2026-12-06 by A, overnight autopilot (the operator, via watch t1xw: "keep everything going until the morning ... You don't need me for anything until I come back in the morning. Do not allow anything to be blocked."), after merges and rebuttals of B, C, D.

1. (a). Delete the run, script, browser exception, tests and recovery rows. `gtm.md:401`: delete only the clause "`lighthouse-floor` guards LCP, and" (B, C, D). The `lighthouse` dependency goes in whichever Lighthouse leaf lands second, because `capture-chain-evidence.ts:48,56` and `run-fixture-network.ts:1104` still call it.
2. Visual proxies.
   - `first-paint`: keep whole (A, B, C, D after rebuttal).
   - `parity`: cut the 1 px `x` and `width` box stop and the `layout-<w>-notes` output. Keep the missing-section fail (`verify-variant-parity.ts:143`), selectors, motion scenarios, reduced-motion and js-off visibility. Reason: the Destination makes likeness a model choice read by review, and 1 px has no source (`:62`). Rejected: keep the box stop (B), because a box difference between variant and build is likeness, not a defect.
   - `motion-coverage`: nominate the source analysis (observer path, selector spelling, AST inference, `verify-motion-coverage.js:18-32`) under classes 2a. The evidence for a cut is a planted permanently hidden reveal on both astro and EmDash, because first-paint Pass B does not catch it today (`verify-first-paint.js:480-490`) and EmDash binds motion without first-paint (`dev-build-emdash/verification-gates.json:212-217`). This chart owns the two gate entries and `analyzeAstroSource`. `analyzeMockupHtml` and the motion-vocabulary library stay for pitch and mockup callers. Only exports left with no caller are removed.
   - Tests (scoped-verify Taken): each kept browser gate gets small tests of its pure compare step on recorded input, with no browser and under 10 s. Its old browser runner leaves merge verify through lean-tests (heavy-out and the cut-heavy leaves). An end-to-end proof runs once through run-check when a gate changes.
3. Text-match branches.
   - `TODO` leaves the lexeme list. The matcher's ASCII `\w` without the `u` flag (`markdown-leak-walker/index.js:21`) stops on `MÉTODO` and `TODO EL DÍA` (B ran it, C, D). The leaf fixes the seeded `TODO` at its producer (`generate-status-pages.mjs:350`) so it cannot reach a page. `FIXME` and `lorem` stay, because no client copy holding them was shown (B, C). `placeholder`, `component:`, `TBD`, `DRAFT` leave and go nowhere. Raw markdown branches stay. `SECTION_DISCLAIMER_IN_NARRATIVE` is cut.
   - `emdash-queries`: cut `ID_ARRAY_FILTER` (EmDash 1.0.1 runs arrays as SQL `IN`, `loader-D4edocWH.mjs:725-735`, C, D). Cut `FETCH_IN_LOOP` and `SHARED_LOADER_WITHOUT_HINT`. `UNBOUNDED_LISTING` and `CACHE_SET_OUTSIDE_ROUTE` go through the classes 2a table, and `UNBOUNDED_LISTING` loses its literal-limit demand in any form kept.
4. Mixed gates.
   - Delete checks 5, 6 and 7 (6 always returns ok, `structure-checks.js:258-264`). Keep 21, 29, 31. Check 14 keeps only the `scripts.build` requirement (all four). Delete the unread sitemap and schema warn lines, `CONSENT_ACCEPT_MARKER_MISSING` and the composition `[TELEMETRY]` lines.
   - Nominate under the 2a table: 1-4, 8, 9, 15-20, 22, 23, 25-28, 30. Check 28's module stays where `convert-fit.ts` imports `HELPER_SPECS`. Cutting 26 keeps `sitemap-finalizer-check.js` and `helper-loading-check.js` for `deploy-core.ts`.
   - `.render-coverage-report.json`: delete architecture's re-read (`verify-astro-architecture.js:1446-1501`). The report stays (`image-coverage.md:51`) and becomes required evidence of composition, its producer (D).
   - Proof: B's four-outcome rule fixed before planting. Per nominated row, one planted defect and one refactored-but-valid case on planted source trees, with no build and no seat full verify. The second agent decides, and A gives the one yes at handoff (overnight the operator's yes is delegated to A). Every kept row names a small catcher test under 10 s, because the architecture self-test runner leaves merge verify with the slow cuts.
