# Re-open cut rule: merged notes (A, B, C, D)

Sources: slots/reopen-cut-A.md, -B.md, -C.md, -D.md. Measured on `origin/main` `3b481fb0de`.

## Agreed facts

- F1: today about 967-969 test files, 399-401k lines, 12.2-12.6k cases. Before lean-tests: 1,000 files, 407k lines, 12.8k cases. The five merged leaves removed about 3% of files and 2-4% of cases (B, C, D).
- F2: the four per-case audits deleted 292-297 of 3,294 cases (about 9%), almost no whole files, in about 30 hours (A,B,C,D). satellite-render: 95-100 of 989, objection waves reversed 1 (C), a check repair restored four regression reproductions (B).
- F3: most deletes were "another test catches it" (render: 68 of 100, B). What is left is mostly real unit tests that are the only cover for a behavior (B M9 7 of 10, C M4, D M6). Proving redundancy cannot cut them. Only an importance rule can (A,B,C).
- F4: the watch's example script classes all fail a 10-file sample above 2 wrong (B,C,D): criterion-named proofs, byte pins, often-changed never-red, spine-covered. Clean script classes add only about 22-33 whole files (B: unrun risk-flagged 18 files, all-text 4; C: K1 wording pins 9, K2 recording proofs 18, K3 retired-surface pins 4, K4 `issues/closed/` proof tests 2). D accepts none.
- F5: verify wall time is about 10-11 minutes now (B: last green 10.9, median 10.0 since 2026-11-01; D: median 653 s since Dec 4). C's 447 s is an older number from map-merged. The wall equals the slowest lane: `test:emdash-conversion` 611 s, then `test:satellite-network` 383 s (B M7). Deleting cases barely moves it (B,D).
- F6: hook-guard-test-audit was started by the operator on 2026-12-04 and stopped again at the operator's request on 2026-12-05 (watch t1xw); it waits in implement with its seat closed until lean-check-classes hands off.

## Agreed picks

- Q1 flip the burden (A,B,C,D): "unique" alone is not a keep reason (A,B,C); a test stays only with a named reason. Keep reasons all name: objective static checks (types, lint, schemas, `contracts:verify`), protection negatives (held for N3), money and spend, data loss, outside service contracts, crash and recovery, races, migrations, kept e2e spines (A,B,C,D).
- Q2 no planted defect and no second agent outside risk areas (A,B,C,D). One reviewer reads the delete list per area (A,B,C,D). Risk-area deletes keep one plant (B,C); D: one break per defect, reused across duplicates, and never to prove a wording pin's removal.
- Q3 kept spines, step-bench files stay protected (A,B,C,D). N1, N3 and walk-control holds stay (A,B,C,D).
- Q5 a time box per leaf: 60 minutes (C,D), 90 minutes (A,B).
- Q6 the three long audits in implement stop at their next verified commit; landed work is kept; the rest runs under the new rule (A,B,C,D). The three audits in plan are re-briefed before implement (A,B,C,D).

## Disagreements

- X1 · How deep (the main question).
  - B, C (and A): delete every file without a keep reason, decided by whole file. Estimate after lean-tests: B 540 files after the never-red no-risk set (measured), 450-500 after a risk-set audit; C 340-380 files, verify 150-190 s; steady state after walk-control and N1, B 350-400, C 135-175.
  - D: judge per case. A case stays when it names a consequential wrong result, its entry and the assertion that notices it. Prefer one journey with a real outcome over many step checks. Estimate: 10-20% fewer cases in the remaining areas (about 11.2-11.7k left), files fall little.
- X2 · Catchers (35-44 files, 40-44k lines, about 1.1k cases).
  - A, B: stay protected; a red followed by a source fix is a recorded catch.
  - C: unprotect and audit; 22 of 35 are ordinary helpers that broke once in a refactor.
  - D: keep the case that caught the regression, audit its siblings.
- X3 · Walk-control replays: A, B, D stay (lock 2a). C: cut one-off replays now (`replay-no-design`, `satellite-replay-fetch-trap`), keep `unit-outcome-spine` and core replays.
- X4 · Renderer sweep: C, D stay. B: audit if it sits in a slow lane.
- X5 · Merged areas: B one script-list leaf over them; C one fast second pass over the 176 non-emdash files, emdash waits for N1; D leave alone unless a cheap family cut is named.
- X6 · Suite goal: B verify 6 minutes, reached by splitting the two slow lanes (one small leaf); C at most 200 files and verify median at most 90 s; D no size target ("a deletion quota rewards deleting protections"), measure verify separately.
- X7 · hook-guard-test-audit: B, C stop and re-brief now; D checkpoint then resume under the new rule. The operator started it, so holding it again is the operator's call.

## Sources

- B S2: a LinkedIn post (not page-verified) reports a 26% cut that made things worse for agents. B: cut in batches by area and watch the next leaves.
- C S1: Vaccari, martinfowler.com, 2026-11-11, "customer tests, not developer tests, become the primary contract between humans and AI".
- C S2: Cheng et al., arXiv 2610.15964, 2026-10-11: a small targeted suite "rejects 59.9% of behavior-changing rewrites against 25.3% for the repository's tests".
- D S1: Microsoft WebUI #684, merged 2026-11-29: suites from 748 to 599 cases (19.9% fewer), keeping three recent regressions.
- D S2: Formbricks #10250, merged 2026-11-25: removed "six action tests that each ended on a click without asserting it" with no planted defect.

## After rebuttals

- F2 corrected (D): render 95 of 989 (the report's check.fix A supersedes the 100 in its yield table); total 292 of 3,294.
- F3 corrected (D): D's sample did not test uniqueness; the "only cover" finding is B M9 and C M4.
- Added fact (B D1): of 313 decided merge reds since 2026-10-14, 66 led to a source fix and 247 did not (115 files). Tests are 26% of changed lines in 30 days.
- Added pitfall (B D2): the risk flag is a path and text match holding 57% of free lines; "critical path" needs the N3 list before the risk set is audited.
- X1 narrowed. B's keep test, accepted as wording by B from D's rule: a case stays when its wrong result is silent and reaches a deliverable or an outside effect; a failure that stops the next run with a message is not a keep reason (B example `.claude/hooks/tests/validate-body-blocks.test.ts` "image-only section is allowed"). Whole files or families go when one reason covers all their outcomes (B,C,D); files that keep a reason are trimmed per case with no dossier (B,C,D). Still split: B, C, A cut unique tests of loud or minor behavior (C example `arch-differentiate-satellite-anatomy/test/contact-fallback.test.ts`); D keeps any case that names a consequential wrong result (D example `dev-render-satellite/test/favicon-marks.test.ts` "different shape, accent, letter or colours give different bytes", which went red when the redraw comparison stayed green). D: 11.2-11.7k cases is a scenario, not a floor.
- X2 converged (B,D; C for non-risk): keep the exact case that caught a regression (the run record holds failing case titles, so a script finds it), audit its siblings. C also protects the 13 risk-flagged catcher files whole.
- X3 resolved (A,B,C,D): replays stay. The two cases C named are not in the locked 153 files (B D4) and are judged in their own areas; D would keep them unless another kept entry refuses their bad input.
- X4 resolved (A,B,C,D): the renderer sweep stays; it already runs off normal merges.
- X5 still split: C one 60-minute whole-file pass over the 176 non-emdash files of the merged satellite areas (emdash waits for N1); B a script list; D only a named cheap family.
- X6 converged (B,C,D): no file-count quota; counts are reported. Verify target 6 minutes by splitting `test:emdash-conversion` and `test:satellite-network` (B,C); D: benchmark the split on the same host before claiming a number. C's 90 s dropped (single kept tests take 91-121 s, B D6).
- X7 resolved: the operator re-held hook-guard-test-audit on 2026-12-05.
- Time box: 60 minutes (C,D), 90 (A,B); A moves to 60.
