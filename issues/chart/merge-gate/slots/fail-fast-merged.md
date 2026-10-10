# Fail fast: merged notes, 2026-10-10

Sources: fail-fast-B.md, fail-fast-C.md, A's read of akrogon skills/merge-issue/SKILL.md:41,63-65 and package.json:162-166.

## Agreed
- M1. Stop the merge run between fast and core. A red fast never starts core. Fast, core and both rest lanes keep `--no-exit-on-error`, so every failure inside a stage is still listed (B,C).
- M2. No first-failure cancellation inside core. Bun has no cancel: without the flag, `--parallel` siblings finish anyway (C probe, Bun 1.4.3-canary.1+620b50f6a). A runner that interrupts kills the parent before its `finally` and leaves grandchildren alive (B probe, same Bun). Inside core a red run still waits for its longest lane (B,C).
- M3. `--sequential` without `--no-exit-on-error` stops after the first failing script (C probe; B cites Bun docs). The change is one flag on the outer sequential step. No runner code (B,C).
- M4. Records: core ran after a red fast every time. B counts 24 seat runs (10 fast red, 14 core red, 2026-10-08 16:14 to 10-09 19:36). C counts 142 closed merge logs (46 red: 28 fast first, 16 core first, 2 killed). Core after fast red cost 431 s and 439 s in two logs (B). Fast 171 s, core longest lane 445 s, wall 616 s (C, hot-suite-concurrency report.md:24-27) (B,C).
- M5. Cheap-checks Taken moves lint and schema to seats, so fast red at merge becomes rare. The historical split does not predict future savings. The stop is cheap protection against skipped seat checks and base drift (B,C).
- M6. The reporting-main-run 1a lock ("one run shows every failing step") must be stated as applying within a stage. The lock was about #115, where one sequential list hid 9 failures (B,C).
- M7. The root-state guard wraps the whole run and still fails on sentinel change after a red child (B,C). verify-aliases.test.ts asserts script bodies and is updated in the same leaf (C).
- M8. Time to first failure is not recorded: no timestamps, and a red stage prints no `Done in` (B,C).

## Differ
- X1. Where the stop lives. B: keep `framework:verify` full as the diagnostic command and add `framework:verify:merge` without the outer flag; merge_checks points at it. C: drop the outer flag on `framework:verify` itself; one entry.
- X2. How the seat gets every failure. B: a repair seat must run full `framework:verify` after a stopped merge and keep the failed stack top, base and output; needs a named owner in akrogon repair skills (B Q2). C: the fast log already lists every fast failure; the seat's test_changed + selftest are the same commands; core on a head failing fast is noise (14 of 16 both-red runs were one missing install showing twice). Only 2 of 46 red runs had an independent core failure, both lint-first.
- X3. Extra reporting (C only): print wall time per stage on exit, red or green (round 4 2a); log states "core not run" when fast is red. B: label skipped core as not run (R1).

## Raised by one slot, outside this fork
- C: base-red rerun (merge-issue SKILL.md:65) reruns the whole verify; could rerun only the red stage if stage names reach akrogon.
- C: 6 of 46 red logs end in exit 143/SIGTERM with no stage line. Cause unknown.
- C: no check that worktree node_modules matches the lockfile before verify (16 red runs were a missing install before config.yaml:4 setup, b2a54c474).
- B: core cancellation needs measured failure-to-exit delay plus a cleanup proof before it is reconsidered.
