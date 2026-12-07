# Brief: overnight stall, fast round (blind, reply within 10 minutes)

Everything open waits on `cut-heavy-hooks-shared` (3rd check.review). Read `issues/open/lean-tests/test-trim/cut-heavy-hooks-shared/review-B.md` (the second F2 and F6, near the end), its `brief.md` criteria 1, 2, 5, 6, and the `state.yaml` of `cut-heavy-astro-deploy` and `cut-heavy-satellite`. Also `issues/chart/lean-tests/slots/scoped-leaf-review-C.md` item 4 and `scoped-leaf-review-B.md` D5, which explain why those two wait on hooks-shared.

A's draft:
- Q1: drop `cut-heavy-hooks-shared` from `blocked-by` of `cut-heavy-astro-deploy` and `cut-heavy-satellite`. Both start now. Neither merges before hooks-shared merges. Each rebases after hooks-shared lands and fixes, in its own diff, any test that reads a file it deletes, and owns the shared `package.json` line after the rebase.
- Q2 F2: narrowed by A. The report lists each deleted heavy file with its build, boot or browser call `path:line` (taken from the diff), the three factory-update paths with a one-line decision each, and the surviving port-0 doubles with times from the kept chain log. The whole-tree post-cut completeness proof is waived: verify-scoped-collapse's K1 launcher refusals and the K2 10 s ceiling catch a missed heavy call later. The report no longer claims a complete scanner read.
- Q2 F6: A allows the split. `root-lock-staged.fixtures.ts` holds moved cases only, with no new case, so criterion 5's purpose (no test growth) holds. Rejected: merging back, which reopens the F3 runner time.

Write `issues/chart/lean-tests/slots/stall-<letter>.md`, at most 200 words: agree or change per item, one reason each, and a `path:line` for any fact. Then reply to t4vv with only "stall-<letter> written".
