# merge-gate rebuttal, slot B (2026-12-05)

Disagreements only, checked today.

## Wrong, misattributed or unsupported

- R1. My own note was wrong on `--parallel=N`. Seven `package.json` scripts pass `bun test --isolate --parallel=3`, `=4` or `=8`. The merged CPU line (C) is right.
- R2. Q1 "re-ask when the suite is shorter and flakes drop (B, D)" is not my condition. Mine: the release is gated with red main accepted, and no-fix reds drop.
- R3. Q2, C's nightly through `akrogon verify` on `origin/main` can run nothing. `verify.ts` `greenRun` returns any green run with the same tree and command strings, and the CLI has no flag to skip reuse. When the main tip tree equals a landed candidate's tree, the nightly reuses that leaf's light receipt. Today it would run only because a "sync issues" commit sits on top. The full run must be a plain `bun run framework:verify`.
- R4. Q1, hardened O1 is listed without a release gate. By C's count, 4 of 12 verified cross-area breaks in 10 days came from local edits. The shared-edit rule passes those, and `release-branch.yml` publishes on that push.
- R5. Rows with non-empty `members` run 2026-10-11 to 10-19, not from 10-15.
- R6. Q3, `taskset` alone (D, C) limits cores, not processes. 15 lanes times 3 to 8 workers on 8 cores means more timeouts. Cap processes first.

## Picks after the merge

- Q1: unchanged, O4 now. R4 supports it.
- Q2: unchanged. O2r keeps the check set fixed per tree.
- Q3: changed. I adopt C's rule: lanes times inner workers under a measured number, variable inlined. My 8 lanes ignored inner workers (R1).

## Missing question

- How many merges per day will the smaller-leaf akrogon change produce? Per-leaf verify cost scales with it.

## One-line answers

1. Yes: a fixed `merge_checks` script, a host timer running `bun run framework:verify` on a fresh `origin/main` worktree and pushing a `verified` ref on green, and the workflow trigger moved to that ref. What breaks: the timer run sits outside akrogon admission and can overlap a land run, a red run has no owner, and `release-build.ts` must build from the verified ref (not read by me).
2. Yes, as a measured trial: every option still runs the full suite on this host, and the trial shows whether load causes the no-fix reds that Q1 and Q2 wait on.
