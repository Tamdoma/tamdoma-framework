# Leaf review B: phase-stamp-fixtures

Two disagreements. Both are wording changes to `brief.md` criterion 2. Criterion 1 is satisfiable as written (E1).

Evidence comes from a scratch copy of `HEAD` (`9a0712d9a`, `git archive` into the session scratch folder, `node_modules` symlinked). No repo file or draft was edited.

## D1. Criterion 2's forced run is red at head as worded

Line: "at head each such file passes with its stamp expression shifted 2 ms ahead of the wall clock".

At head the stamp is `Date.now() - 1000`. A stamp "2 ms ahead of the wall clock" is `Date.now() + 2`, and that form fails by construction: `foundation-split-acceptance.test.ts` with `phase_entered_at: (Date.now() + 2)` gives 3 pass, 1 fail with the phase-sequence block. An implementer reading the line literally cannot make it green.

The Taken record (Q3) means the shift is applied to the fixture's own expression: base `Date.now() + 2` (red where exposed), head `Date.now() - 1000 + 2` (green).

Proposed change in `brief.md` criterion 2:

- Old: "at head each such file passes with its stamp expression shifted 2 ms ahead of the wall clock, and passes unforced."
- New: "each such file fails at base with 2 ms added to its stamp expression (`Date.now() + 2`), and at head passes both with 2 ms added to its stamp expression (`Date.now() - 1000 + 2`) and unforced."

## D2. Criterion 2's scope and proof command miss the non-test fixture runner

Lines: "No test file under `.claude/` ..." and "Proof: the per-file `bun test --isolate ./<path>` runs".

Taken Q3 scopes "every test file or fixture runner". `design.md` excludes only runners that launch a model or outside session. `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` stamps `phase_entered_at: Date.now()`, launches no model, and is not a `bun test` file. It runs as `bun run test:satellite-fixture-network` (`package.json`: `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`). The criterion's wording leaves it out and its proof command cannot run it.

Proposed changes in `brief.md` criterion 2:

- Old: "No test file under `.claude/` whose"
- New: "No test file or non-live fixture runner under `.claude/` whose"
- Old: "Proof: the per-file `bun test --isolate ./<path>` runs through `akrogon run-check` named in the report."
- New: "Proof: the per-file `bun test --isolate ./<path>` runs, and `bun ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` for that runner, through `akrogon run-check` named in the report."

## Evidence added, no change asked

- E1. Criterion 1 holds. With `fs.utimesSync` setting the data handoff's mtime to its own mtime minus 10 ms, placed right after `completeDispatch(DATA)`: base stamp gives 3 pass, 1 fail with "Skipped phases in blueprint sequence ... expected=development-foundation-data-verify". With `blueprintState` stamping `Date.now() - 1000` and the same forced line: 4 pass. The later `advance --gate-handoff` calls on that handoff still pass, so nothing else reads its mtime.
- E2. Forced inventory at base, stamp `+ 2` on every `phase_entered_at` line with a bare `Date.now()`. All 14 test files pass unforced. Under the shift only `foundation-split-acceptance.test.ts` goes red. Green under the shift: `chain-design-close`, `phase-close`, `design-prep` (69), `userprompt-deliverable-gate`, `repair-skill-admission`, `lost-receipt-replay`, `phase-advance-decisions` (128), `phase-advance-replays`, `gate-repairs-adapter`, `checkpoint-approval-skill`, `checkpoint-skip`. `session-lease-replay` and `failure-path-close` have no bare `Date.now()` stamp left to shift. `run-fixture-network.ts` exits 0 both unforced and shifted. The leaf should expect to change one file. The plan still reruns the inventory.
- E3. `foundation-split-acceptance.test.ts` has a second stamp in `compBlueprintState`. Its three composition tests pass under the shift, so the design's owned scope (`blueprintState` only) is right.
- E4. Not run: `run-gate-receipts-live.ts`, `run-execute-branch-live.ts` (live, excluded by the design), and one full `hooks:selftest` pass.
