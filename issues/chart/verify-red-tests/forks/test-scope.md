# Test scope: what the two flaky checks observe

## Question

Q1 (#747). What should the clean-tree check in `driver-failure-mode.test.ts` and its two siblings observe? 1a remove the per-case whole-checkout snapshots and rely on the suite checkout guard; 1b read status of the private repo or linked trees the driver ran in; 1c retry or filter known writers.

Q2 (#751). What should the gate-text drift lane in `internal-gate-function.test.ts` do on a changed gate file? 2a warn and pass (lead agent's pick); 2b drop the live-hash comparison and keep existence and hash-format checks; 2c keep failing.

### Carries

- Signposts: forks/signposts.md Taken (3a bounded by 4a; 5a evidence tied to its captured inputs).
- #734 rule (landed, issues/closed/fable-design-pins): recorded-session tests check a recording against what it was recorded with.
- No locks in this chart.

## Findings

Merged notes slots/test-scope-merged.md; maps slots/map-A.md, map-B.md, map-D.md.

Rebuttals: slots/test-scope-rebuttal-B.md, slots/test-scope-rebuttal-D.md (D withdrew 1b for 1a). Final-shape check: slots/test-scope-final-shape.md, checks slots/test-scope-final-check-B.md, slots/test-scope-final-check-D.md.

Charting observations 2026-11-20 (main a8273211f1, bun 1.4.5, free, local, no identity, no cleanup needed):
- P1 `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts`: 14 pass, 0 fail (A). Limits: proves the guard's planted-write cases pass on main today; proves nothing about the three edited files.
- P2 `bun test ./.claude/hooks/tests/driver-failure-mode.test.ts`: 5 pass (D, B); `bun test ./.claude/hooks/tests/internal-gate-function.test.ts`: 21 pass, both metas match live gate bytes (D, B). Limits: quiet tree only.
- P3 B reproduced #747: an unrelated file created after the first snapshot failed `expectNoNewEntries` on exactly that path; B reproduced #751 by mounting Buffalo's `fidelity-gate.md`: 20/21, only the digest assertion failed (map-B.md F1, F2).
- P4 `capture-failure-mode.test.ts` `worktreeDirty` reads `git status --porcelain` without `--ignored` (A, file line 95), so an ignored-path writer does not flip its branch; `gitStatus` used by the default `gitWatch` reads `--ignored`.
- P5 `git check-ignore -v .env.chartprobe.local` at main: `.gitignore:14:.env.*.local` (A, 2026-11-20, git, local, no identity, nothing created). Limits: proves a root-level `.env.*.local` name is ignored; not that it is listed on its own status line under every Git config.
- P6 disposable checkout: `git worktree add --detach <scratchpad>/wt-gate a8273211f1`, one byte appended to `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` there, `bun test ./.claude/hooks/tests/internal-gate-function.test.ts`: 20 pass, 1 fail, `(fail) recording fidelity gate text matches the recorded hash` (A, 2026-11-20, bun 1.4.5, local, no identity). Cleanup: `git worktree remove --force`, worktree list and folder show it gone. Limits: base side of gate-drift criterion 1 only; head side is the leaf's own proof.

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 1a 2b.

- Q1 1a. Remove the per-case whole-checkout snapshot and its assertion in `driver-failure-mode.test.ts` (the `expectNoNewEntries` sites), `recorder-proof-isolation.test.ts` (its `expectNoNewEntries` site) and `capture-failure-mode.test.ts` (the default `gitWatch` in its case runner; `dirWatch` cases stay). Every other assertion stays: owned scratch, caller-retained state, receipts, failure evidence, consumer links, released locks, no default roots in TMPDIR. Leaks into the checkout stay the job of `run-with-checkout-guard.ts` around `hooks:selftest`. Reason: the suite guard already catches what the per-case snapshot claims to catch (B D1, D R1); removing over adding (signposts 3a bounded by 4a). Rejected 1b: repeats the guard and misses writes through linked symlinks (B rebuttal); rejected 1c: keeps the false check.
  - Contract (D R2, B F2): a whole-suite run needs a checkout with no other writer; merge verify has one in its verify worktree. A foreign change still present when the guard takes its final snapshot fails the suite, by design; the guard is not changed by this chart.
  - Residual (D D1, B F1): `capture-failure-mode.test.ts` `runCapturePair` samples `worktreeDirty` before the driver's own dirty check, so an untracked writer during that case can still flip the asserted branch; that read is the driver's product behavior and stays. Recorded, not fixed here.
  - Proof: (i) `driver-failure-mode.test.ts` and `recorder-proof-isolation.test.ts` pass while a concurrent process creates and removes untracked and ignored files in the checkout; `capture-failure-mode.test.ts` passes while a concurrent process writes an ignored path; the unmodified files fail under the same writers. (ii) `run-with-checkout-guard.test.ts`, which already holds the planted tracked, untracked, `.spec` and ignored write cases, passes (D C1).
  - Rejected: B's held-sentinel harness for `capture-failure-mode` (adds test machinery for a residual this chart does not own).
- Q2 2b. In `internal-gate-function.test.ts` the drift lane drops the live-hash equality and keeps the gate-file existence check; `metaErrors` keeps the `gate_text_sha256` format check; recordings and metas are not edited. Reason: #734's rule, already applied by `declared-surfaces.test.ts`, `csp-spine.test.ts` and siblings, which report nothing; a passing-test warning in an 8-way parallel run has no reader (D F1, D R5). Rejected 2a (lead agent's pick) under signposts 3a bounded by 4a; rejected 2c (signposts 5a).
  - Proof: a one-byte edit to either gate file leaves the file green; a missing gate file fails it; a wrong replay exit or missing marker still fails it.
  - Staleness, when a re-record is planned, is read by hashing the live gate file against `meta.gate_text_sha256` (B rebuttal, D final check: the driver records `sha256` of the gate at the manifest revision), never by `git diff`.
  - The leaf that changes what a gate worker must do owes the re-record under signposts 5a (extraction-lane #750 if its `fidelity-gate.md` edit stays). Digests are never edited by hand.
- Standing dissent: B prefers 2a (a cheap visible signal of changed inputs).

Binding avoidance mechanisms: the two-level proof (file-level writers, suite-level existing guard test); no hand-edited digests; staleness read by hash at re-record planning.
