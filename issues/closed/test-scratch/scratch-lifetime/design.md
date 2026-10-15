# Design: scratch-lifetime

## Binding decisions, verbatim

### scratch-guard (issues/chart/test-scratch/forks/scratch-guard.md)
2026-10-14 operator: "1a | 2a"

2a. No guard test. Fix the known sites only.

Reason: the 2 h tmp-sweep already catches new leaks. A guard adds a rule that blocks tests that keep files on purpose.

Foreclosed: 2b's grep guard, a registering harness, a repo-wide mkdtemp migration.

2026-10-14 note (operator "q8 - whatever you recommend", GC round E3): tmp-sweep no longer ages out disk leaf temp in `/var/tmp/akr-<uid>`. New leaks are caught by run-root removal under run-check and by akrogon reconcile when the leaf ends. 2a stands.

### Carried operator constraint (INTAKE.md)
2026-10-13: "don't put any caps, it must not be the solution. The solution is killing idle processes, and figuring out how to make the tests better."

### Excluded
- socket-location 1a and chrome-temp 6a and O1 belong to browser-socket-runtime, including the `/tmp/swi` scratch parent at `scratch-writer-isolation.test.ts:73-74`. This leaf leaves those lines alone.
- Build reuse and a framework collector are off route (CHART.md Off route).

### Standing design
/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Each fix is a bug fix: its test fails before the fix and passes after.
- Criteria 4 and 5 are observed from the file's ordinary runner invocation, not tested: the implementer runs each named file with `bun test <file>` under a fresh `TMPDIR` before and after the fix and records the leftover listing in the implementation report. No new rows in scratch-writer-isolation: it runs product-script children only (`scratch-writer-isolation.test.ts:78-79`, selftest-reruns D1), and its `slot-scratch-artifact-` and `effort-guard-artifact-` rows stay as they are. (B,D)
- For criteria 1-3, the test forces the failure at the real boundary, for example a failing `git init` through a missing binary on `PATH` or a throwing step inside the prep, then checks the prefix is gone. No mocked filesystem.
- No guard test and no new allocation API (2a).

## Leaf architecture

### Owned surfaces
- `.claude/hooks/tests/csp-spine.test.ts`: `runSpinePrep` removes its scratch when it throws before returning; callers call it inside their `try` or register cleanup before the first throwing step; the freshness test removes its `scratchDir` root in a `finally`. The stage table is not a holder.
- `.claude/hooks/tests/harness/scratch-repo.ts`: `createScratchRepo` removes `root` and rethrows when a step after `mkdtempSync` fails. Callers that create a repo per file register `cleanup()` in `afterAll`, as its doc comment (:15) already says.
- `.claude/hooks/tests/capture-failure-mode.test.ts`: both `prepareRun` calls move inside the `try` with each root registered for removal as soon as it exists; the `finally` runs `expectNoNewEntries` and removes the roots in a nested `finally`, so a failed check still removes them and the check still runs first. Drop the comment that says bun:test `expect` failures do not abort. (D)
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: removes `specRoot` on process `exit`. Pitfall: hooks spawned by tests inherit this root (:8). A spawned child that outlives the test process loses its root, which is the intended end of a test process. A process killed by SIGKILL runs no `exit` handler; that case stays with run-root removal. (B)
- The module roots in apply-change-routes, direct-variant-route, context-pages, audit-routes and context-delivery are removed in an `afterAll`.
- `.claude/hooks/tests/spec-sandbox-paths.test.ts`: the setter, restore and absent roots (:98, :114, :126, :137) are removed in a `finally` beside the existing env resets. (B)

### Exclusions
- Other test files that call `mkdtemp` without removal are out of scope under 2a ("Fix the known sites only").
- The `/tmp` default in `prepareRun` (`process.env.TMPDIR ?? '/tmp'`, capture-failure-mode.test.ts:111) stays: under run-check `TMPDIR` is always set.
- No change to page-measure, browser-owner, blepsis, run-check or tmp-sweep.
