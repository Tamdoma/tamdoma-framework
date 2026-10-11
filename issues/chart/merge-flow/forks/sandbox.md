# Sandbox

## Question
Q1 How are tests kept from writing the checkout: fix each `resetTestSpecRoot` caller by sweep, make the hook refuse in test mode without a test spec root, or both?
Q2 Where does the sensor live: extend the root-state guard to fail on any tracked or new ignored change (inside check-scratch, already in merge), or as its own leaf after check-scratch lands?

### Carries
- slots/plan-merged.md F1, F3, C1, C2. Local commit d78282a71 fixes validation-profile only.
- check-scratch leaf (issues/open/worktree-isolation/check-scratch) adds the ignored-entries sensor to run-with-root-state-guard.ts.

## Findings
Notes: slots/sandbox-A.md, sandbox-B.md, sandbox-C.md, merged slots/sandbox-merged.md, rebuttals sandbox-rebuttal-B.md, sandbox-rebuttal-C.md.
- better-than-training · C fresh-copy run 2026-10-11 · all 234 hooks:selftest files run alone: validation-profile.test.ts is the only checkout writer, d78282a71 makes it clean 3 of 3 · main is fresh-checkout clean for selftest once d78282a71 is on main.
- better-than-training · paths.ts:315-322, repo-paths/index.ts:108-114, index.ts:237-239 · reset deletes the override and resolution falls back to <repo>/.spec.
- Q1: delete reset, setTestSpecRoot returns restore (A,C). Keep reset, refuse missing override in repo-paths under a test marker (B, with subprocess marker propagation and production-root tests moved to disposable projects per B rebuttal F2). Hook refusal in index.ts dropped (B,C reject).
- C rebuttal R1: hooks tests are not typechecked by any verify script (tsconfig.hooks.json:14-16 excludes tests), so callers are found by grep and fixed in one commit, not by the compiler.
- Q2: tracked half in its own leaf after check-scratch (A,B,C). Also new untracked non-ignored paths and git inspection error as error (B). Selftest scope first (B,C).
- B rebuttal F1: sensors are not blind in old worktrees. They miss only an idempotent create of an already-present file, which a run without .spec/ catches.

## Taken
Operator 2026-10-11: `1a | 2a | 3a`
- Q1 1a: delete `resetTestSpecRoot`. `setTestSpecRoot` returns a restore that puts the previous value back. All 11 callers (7 hooks tests, 4 satellite-network v2 tests) move to it in one commit, found by grep. spec-sandbox-paths.test.ts asserts restore. No test-mode branch in production code. Reason: removes the only API that drops the sandbox. Foreclosed: resolver refusal under a test marker (B), hook refusal in index.ts.
- Q2 2a: own leaf after check-scratch merges. Extends run-with-root-state-guard.ts to fail on changed tracked files and new untracked non-ignored files, treats a failed git read on the real checkout as an error, scoped to hooks:selftest first. Reason: does not reopen check-scratch. Foreclosed: adding scope to check-scratch.
- Q3 3a: push d78282a71. Already on origin/main at answer time, no action taken.
- Binding pitfall removals: callers fixed in one commit (hooks tests are not typechecked, tsconfig.hooks.json:14-16). A child env built from scratch is caught by the Q2 sensor.
