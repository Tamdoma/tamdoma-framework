# Stops fork, merged (A, B, C, D), 2026-12-06

Sources: slots/stops-A.md, stops-B.md, stops-C.md, stops-D.md. Tags name the slots. Slot cites are `file:line` in slots/. A is the door's own note, not a decision. Repo cites were opened by the merger.

## Q1 `lighthouse-floor`

- Agreed: (a). Delete the run, script, browser exception, tests, recovery rows and the `gtm.md` LCP claim. No review reads the score and 85 has no source. (b) and (c) rejected (A,B,C,D).
- Differ `gtm.md` edit: delete only the "guards LCP" clause (B, stops-B.md:16). Rewrite it to point at first-paint and checks 20, 21, 29 (C, stops-C.md:44). Remove the LCP claim (A, D).
- Differ `lighthouse` 12.8.2 dependency: other users exist (`chain-evidence.ts:43-47`), so it goes in whichever Lighthouse leaf lands second (B, stops-B.md:36). Remove it if a probe finds zero live callers (C, stops-C.md:50). B's caller answers C's probe.
- Contradictions: none.

## Q2 Visual proxies

- Agreed: `parity` keeps selectors, scenarios, reduced-motion and js-off (A,B,C,D). `motion-coverage` source analysis is nominated under classes 2a with one rendered probe (A,B,C,D).
- Differ `first-paint`: keep whole. It is the only first-screen check once Lighthouse goes, and no input declares first-screen elements (A,B,C, stops-B.md:60, stops-C.md:76). Narrow to elements the producer declares, such as `data-lcp` (D, stops-D.md:15). D's own missing question concedes such an input may not exist (stops-D.md:19).
- Differ `parity` 1 px layout: cut, 1 px has no source and the review judges layout (A,C,D, stops-C.md:66). Keep unless one of two probes is positive (B, stops-B.md:49-53, :78-79).
- Differ what survives in motion-coverage: keep `MOTION_CONTRACT_DRIFT` as a literal contract, cut `MOTION_DRIVER_UNVERIFIABLE` with no table (B, stops-B.md:55). Keep the observer contract only if the probe fails (A). Replace `analyzeAstroSource` with a rendered reveal check in first-paint Pass B (C, stops-C.md:62). Nominate observer path, selector spelling and AST inference (D, stops-D.md:15).
- Differ owner of `_shared/libraries/motion-vocabulary`: this chart owns it and both gate entries (B, stops-B.md:82). Keep it until lean-check-classes finishes the pitch cut (C, stops-C.md:95).
- C only: EmDash runs `motion-coverage` but not `first-paint`, so a motion cut loses EmDash reveal coverage (stops-C.md:86, :92).
- F1 first-paint cost. "About 2.3 s per route pair" (B, stops-B.md:51, :69). "~1.3s/route uncached" (C, stops-C.md:65). Repo: `verify-first-paint.js:450-451` says serial reads took about 2.3 s per pair, and `:207` sets `PARALLEL_PAIRS = 4`. B quotes the script. C's 1.3 s is not in it.
- F2 does review already judge layout boxes. B leaves it as probe R2 (stops-B.md:79). C says review judges layout with `section_surfaces` bounds (stops-C.md:66). Repo: `test-verify/subroutines/verify/finished-site-review.md:86` (`rhythm`) compares `section_surfaces` order and bounds with the mockup or composition, as a model judgment. C is right that review reads boxes. It does not compare with the variant at 1 px, so B's probe is answered only in part.
- F3 1 px repair churn. C says the tolerance causes wasted repair loops (stops-C.md:66). B says no wrong stop is recorded and the fix commits were deadline and polling fixes (stops-B.md:52). Repo: `git log` on `verify-variant-parity.ts` shows fix commits only for deadlines, polling, missing browser, tmpdir and an import (d40cd69cb6, c1fafe0978, fc88295e43, 56d3da3276, f05de1c627). B is right on the record. C cites no case.

## Q3 Text-match branches

- Agreed: `SECTION_DISCLAIMER_IN_NARRATIVE` cut (A,B,C,D). `placeholder`, `component:`, `TBD`, `DRAFT` leave the list and go nowhere, not demoted to evidence (A,B,C,D). Raw markdown branches stay (A,B,C,D). `FETCH_IN_LOOP` and `SHARED_LOADER_WITHOUT_HINT` go (A,C,D cut, B nominates and expects `FETCH_IN_LOOP` to go).
- Differ lexemes: ten stay, `TODO`, `FIXME` and `lorem` among them (A,B,C, stops-B.md:93). Those three leave too, since no standalone word is reserved for all copy (D, stops-D.md:23). B adds a probe: `TODO` leaves if any consumer site is Spanish or Portuguese (stops-B.md:131).
- Differ emdash-queries mechanism: all seven rules go through the 2a table, a rule stays only with a named source (B, stops-B.md:103). A, C, D decide now.
- Differ per rule. `CACHE_SET_OUTSIDE_ROUTE`: keep (A), keep if sourced (B, stops-B.md:108), cut (C stops-C.md:115, D). `ID_ARRAY_FILTER`: keep (A), keep scoped to emdash imports (C, stops-C.md:116), expected cut (B), cut (D). `UNBOUNDED_LISTING`: keep (A, C), nominate (B), cut the literal-limit demand (D, stops-D.md:23).
- F4 is an array `where` or a missing limit an SDK limit. A and C call `ID_ARRAY_FILTER` and `UNBOUNDED_LISTING` proven SDK limits (stops-A.md:7, stops-C.md:116, :138). D says EmDash 1.0.1 types allow `string[]` and an optional limit (stops-D.md:25). Repo: an installed EmDash 1.0.1 (`/var/tmp/llr/suite/node_modules/emdash/dist/config-BCM5sQP7.d.mts`) declares `type WhereValue = string | string[] | WhereRange` and `limit?: number`. D is right on the types. Types do not prove runtime behaviour, as D says. No slot named a source for either rule (stops-B.md:105).
- Not a contradiction: B says `ID_ARRAY_FILTER` resolves only arrays bound in the same file (stops-B.md:107). C says it fires on any `where:` property anywhere (stops-C.md:122). `verify-emdash-queries.ts:23-24` and `:278-284` show both are true.

## Q4 `architecture-compliance` and other mixed gates

- Agreed: classes 2a table, a second agent decides, one operator yes (A,B,C,D). Delete 5 and 7 (A,B,C,D). Keep 21, 29, 31 (B,C,D, A by omission). Nominate 1-4, 9, 16-18, 23, 25-28, 30 (A,B,C,D). Check 28's module stays or moves, because `convert-fit.ts` imports `HELPER_SPECS` (A,B,C,D). Unread sitemap and schema warn lines go (B,C,D).
- Differ check 6: nominate (A, stops-A.md:9). Delete as always-ok (B,C,D). All four agree it always returns ok.
- Differ checks 8, 15, 19, 20, 22: keep now as objective (C, stops-C.md:177-184, A by omission). Nominate (B, D). B expects 8, 20, 22 to stay and 15 to repeat the build (stops-B.md:156).
- Differ check 14: nominate (A). Keep (C). Split, keep only a runnable command a consumer uses (B, D, stops-D.md:32).
- Differ strict `.render-coverage-report.json` block: nominate (B, stops-B.md:149). Delete only architecture's re-read and staleness warning, keep the report because `image-coverage.md` reads it (C, stops-C.md:176, :238).
- Differ proof: groups and a 4-outcome rule fixed before planting, about 20 planted builds (B, stops-B.md:150-160). A recorded run per row with a refactored-but-valid case (C stops-C.md:170, D stops-D.md:36).
- C only: cut `CONSENT_ACCEPT_MARKER_MISSING` and composition `[TELEMETRY]` lines (stops-C.md:205-206). `deploy-core.ts` imports `sitemap-finalizer-check.js`, which imports `helper-loading-check.js`, so cutting 26 keeps both modules (stops-C.md:209).
- Contradictions: none on repo facts. B's "No slot classified it" (stops-B.md:185) refers to the map, not to C's blind note.

## For rebuttal

- B: (1) Q2, keep the 1 px layout when C and D cut it and no record shows harm. Does `finished-site-review.md:86` answer probe R2? (2) Q3, D's case for dropping `TODO`, `FIXME`, `lorem`. (3) Q4, why send checks 8, 15, 19, 20, 22 and all emdash rules through a table when C classed them from the code.
- C: (1) Q2, source for "~1.3s/route" and for 1 px repair churn. (2) Q3, `ID_ARRAY_FILTER` and `UNBOUNDED_LISTING` as SDK limits against EmDash 1.0.1 types. (3) Q4, keeping 8, 15, 19, 20, 22 without a planted defect. (4) Q2, motion-vocabulary owner against B.
- D: (1) Q2, narrowing first-paint when no input declares first-screen elements and A, B, C keep it whole. (2) Q3, which legitimate client copy contains `TODO` or `FIXME` or `lorem`. (3) Q4, check 14 split against C's keep.
