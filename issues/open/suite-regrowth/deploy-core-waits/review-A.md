# Review A: deploy-core-waits

Base `4884e34cb7`, reviewed head `d0f0069f2d` (branch `deploy-core-waits`, 2 commits: `83bee6e9` test changes + `d0f0069f2` named export).

## Verdict: nits

## Findings

**N1 (Nit)** — The defaults test asserts `DEFAULT_SETTLE_TIMEOUT_MS === 30_000` but does not prove `captureRoute`'s default reads the constant (that wiring is the diff's one line at `unchanged-output.ts:601`). A future change replacing `= DEFAULT_SETTLE_TIMEOUT_MS` with a literal would leave the test green while the criterion's guard stays intact only by review. Why deferred: the criterion asks for a failing check when the named default changes from 30 s — satisfied (`check-capture-defaults-drift-red` planted 45_000 → red); proving the parameter→constant link needs either a real 30 s wait (the cost this leaf removes) or introspection machinery the plan's locked design replaces with the named-export mechanism. Promoted to Fix by evidence of a concrete consumer path that bypasses the constant today.

**N2 (Nit)** — `capture defaults its settle bound to the current 30 s` now runs in ~1 ms; its sibling name suggests a behavioral capture test it no longer is. Why deferred: naming is accurate (the test asserts the default bound's value); a rename would churn history for zero defect. Promoted only if a reader is shown to have been misled into relying on the old behavior coverage.

## Evidence reviewed

- Diff `4884e34cb7..d0f0069f2`: two `}, 300000);` removals, both on tests this leaf shortens (criterion 5 holds; Q5(b') allows exactly this). Assertions preserved in the join-prep test (thrown code, captured path non-empty, candidate page during call, dist absent after). `captureRoute` has one caller (`captureSite` line 1058), which passes `source.settleTimeout` through — `undefined` reaches the parameter default, so the constant is the effective default for the dist-dir and URL paths alike.
- Kept logs: `check-final-joinprep` 437 ms pass; `check-final-defaults` 0.72 ms pass; `check-final-settle` 1.07 s pass (short-bound test green on head); `check-join-prep-guarded-red` red on the disabled halt; `check-settle-timeout-path-red` red on the broken `settle()`; `check-capture-defaults-drift-red` red on planted 45_000; `check-base-joinprep-time` 99.06 s and `check-base-test-times` 30.14 s on `4884e34cb7`; `check-base-script-time` 219.15 s → `check-after-script-time` 77.63 s (629/629 both runs). Base runs were kept under the leaf holder with `--holder` because the temp worktree is outside leaf registry — accepted form for this measurement.
- `Test-Change:` trailer present on `83bee6e9`, correctly names the one changed test file.
- `akrogon verify`: green on `d0f0069f2` (receipt 64de66c9, tree 6d99eec5).
- No `Missing:` env lines; no grants; no paid/live operations — count audit trivially clean.
- `implementation/report.md` maps every done-criterion to kept evidence; the "default no longer exercised by a real wait" statement is present as criterion 2 requires.
- Docs: `git diff --stat` touches no `AREA.md`; `SKILL.md` describes the gate's behavior, not the default's storage location — no documented behavior changed. One line: no doc update needed.
- `learnings/` was written under the registered checkout per the lesson rule (line + history + filed report #798); `learnings/LESSONS.md` is not review input and the write is uncommitted by rule.

## Notes

- Criterion 1's required cause is named in the report and matches the measured evidence (async-expect wrapper, not rejection, not the matcher — `.resolves` also 109 s, `toBeInstanceOf` 108 s).
- No model-choice criteria in this leaf; no model output involved.
- Merge lane: `merge_checks` (`bun run framework:verify`) not run — reserved for the merge turn per protocol.
