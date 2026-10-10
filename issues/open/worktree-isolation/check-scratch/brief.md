# Brief: check-scratch

## What
Tests and scripts that checks run stop writing scratch into the checkout. Each writer creates its own fresh root with `mkdtemp` under `os.tmpdir()` and removes it when done. A sensor fails the run when the checkout gained new ignored entries, naming them.
- The 5 unbounded mkdtemp sites move: `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts:20`, `.claude/hooks/tests/csp-spine.test.ts:172`, `.claude/hooks/tests/verification-gates.test.ts:41` and `:703`, `.claude/skills/write-satellite-content/scripts/verify-network.ts:1266`.
- Fixed-name writers under `<repo>/.temp/<name>` move to a per-run root too, so two runs never share a folder.
- Starting inventory of fixed-name writers (grep 2026-10-10) (C): `.claude/hooks/tests/batch-size-fit.test.ts:38,:224,:575`; `schema-spine.test.ts:66,:304`; `verify-offer-tracking.ts:407`; `record-expectations.ts:652`; `site-fixture.ts:30`; `network-fixture.ts:89`; `check-slot-scratch-run.ts:25`; `check-effort-guard-live.ts:21-23`; `run-validator.ts:35`; `humanizer-wrapper.ts:23`; `spine.ts:514`; `dispatch-costs.ts:21,:41`. Also repo-path mkdtemp in `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts:63` and `route-cli.test.ts:133`, named by framework#208 (owned by the merge-gate chart, not completed here) (A). `spec-sandbox-preload.ts:6` already uses os.tmpdir(). Each gets a writer-route test; the sensor is the backstop for writers this list misses (B,C).
- Excluded and unchanged: four consumer-runtime skill scripts that write the consumer project's own `.temp/` by design, which `path-security.ts` and `step-commit.ts:31-34,:63` rely on to keep skill outputs out of commits: `verify-token-contrast.ts:319`, `generate-satellite-tokens.ts:491`, `verify-variant-parity.ts:267`, `review-variants.mjs:50` (C).
- No framework test, script or docs text tells a writer to put scratch under `.temp/`. The allowed prefixes and message of `.claude/hooks/infrastructure/path-security.ts:98-108` stay unchanged, because they are the consumer-project runtime contract for skill outputs (B,C).
- Each moved writer that produces a kept artifact (log or named evidence) writes it to a holder its caller names, so it survives the run root's removal (B).
- The sensor wraps `hooks:selftest`, and lists each ignored directory's children directly because git collapses an ignored directory to one line (proofs P9).

## Why
Today 44 test files write under `<repo>/.temp`, cleanup runs only in afterAll, and a killed run (SIGKILL skips every finally) leaves its copy behind. Fixed shared names let two runs delete each other's tree mid-run, which gives wrong results. The operator's rule: leftovers are always cleaned up unless they are logs or something needed later.

## Done-criteria
1. A run of `hooks:selftest` in a clean worktree leaves no new ignored entries in the checkout outside node_modules.
2. When a test writes a new entry into the checkout and leaves it, `hooks:selftest` fails and names the entry, even when every test passed. (C)
3. Each moved writer's scratch sits under `os.tmpdir()` in a root unique to that run, and that root is absent after the run ends normally.
4. Two concurrent runs of the same moved writer do not see or delete each other's files.
5. Files a writer produces as evidence go to a path its caller names, never to a fixed folder in the checkout.
6. No framework test, script or docs text tells a writer to put scratch under `.temp/`. (B,C)
7. When a moved writer's run fails, its kept artifact still exists at the holder its caller named, and its run root is gone. (B)
