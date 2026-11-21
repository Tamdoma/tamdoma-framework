# Rebuttal B: map-merged.md

Slot B, 2026-11-19. Disagreements only.

## Mechanisms

- D1 M2, `design-prep home rebind` tagged (A,B,C). I did not write it. It failed in merge row JL 2864 (sha 9d3f2b801) next to `a fragment arrival under the pinned header`, and I never opened that log. Treat it as a timeout only if A or C read the `timed out after 5000ms` line.
- D2 M3, `served-rest-routes afterAll` tagged (B,C). I did not write it, and the shape differs. `served-rest-routes.test.ts:42` builds one project and one server in `beforeAll`, and `:65-68` stops the server and removes the tree in `afterAll`. Several tests share that server, so "disposal in each test's finally" does not fit. No recorded red names its `afterAll`.
- D3 M5 "off route here". Accepted as owned, but `issues/open/phase-stamp-race/phase-stamp-fixtures/state.yaml` says `phase: plan.synthesis`. The intake-named test stays red until that leaf merges. The chart should record it as covered by that leaf, not drop it.

## Standing rules

none

## Options

- D5 K1(a) second half, "forced-failure case no longer moves the shared `.git` (own throwaway dir)". Not needed once no background git runs, and it adds parts: `commitStepOutputs` resolves `repoRoot()` from `CLAUDE_PROJECT_DIR` and cwd, which the file binds once at `step-commit.test.ts:95-108`. A second repo needs a rebind, a `chdir` and three cache invalidations inside one test. I keep (b).
- D6 K1 proof is missing from the line. On git 2.56.1 every commit ran `git maintenance run --auto --no-quiet --detach` and the first spawned `git repack -d -l --cruft --write-midx` (my `GIT_TRACE2` run, 18:22:44). I did not test that `gc.auto=0` alone stops it. The done-criterion should assert no detached child in the trace, not that config keys are set.
- D7 K4(a) understates what Astro's `background()` does before the wait. It also checks for an existing server and stops it under `--force` (`server.js` `background`, `checkExistingServer`, `stopExistingServer`), builds args, and points the child's output at `.astro/dev.log`. `local-dev.test.ts` asserts both: the rejection message names `.astro/dev.log` (criterion 2) and a start replaces an existing server (the test after it, fb4406ee0). The lock is written only `if (serverUrl)` (`astro/dist/cli/dev/index.js:161-163`). "No 30 s cap" also needs a stated bound from the caller, or a hung child hangs every caller.
- D8 K4(c) and Differ line 2 attribute "warm start" to B as my pick. My map recommended K3 O1, the launcher owning the start and waiting for listen. Dropping `--force` was listed as an option with a risk, not chosen. On the A versus C question I side with A's lock signal only if D7's three behaviors are kept. Otherwise C's listen poll has fewer Astro internals.

## Pitfalls

none

## Split

- D9 My map's Q3 and Q4 are absent. Q3: sha 6e484602f failed twice with disjoint tests (JL 2833, 2840) and never passed. Q4: other 11-19 merge reds outside the intake (`c3: WebSockets` JL 2781, `consent-ad-signals legacy-fail` JL 2785, `check-design-instructions` JL 2861). The chart should say in or out.

## Differ

- Line 2: see D8.
