# Merged notes: runner-contract

Sources: slots/runner-contract-A.md, slots/runner-contract-B.md.

## Q1

- 1a (A,B): keep `--isolate` as the contract; pool-parity's `afterAll` calls its existing `project.cleanup()` then `resetRepoRootCache()`. Reason: the fixture breaks its own helper's restore contract; removes the producer of all 10 reported failures at source (signposts 2a, 5a). Cost: small test-only leaf; proves nothing about other shared-mode fixtures.
- 1b (A,B rejected): leaves a known broken teardown; next ad hoc plain run re-files the report.
- 1c (A,B rejected): unbounded repo-wide fixture migration (236 helper users); caches, overrides and preload lifetimes need separate ownership analysis.
- Evidence: pool-parity afterAll/stage, temp-project-root `cleanup`, repo-paths cache (A,B, inspected 2026-11-08). Pair runs at main: pool-parity+v2-resume 20/1, pool-parity+batch-admission 18/1/1 error (A,B); after the edit 21/0 and 29/0 (A). Package scripts all `--isolate`, merge verify reaches them, cheap verify does not (A,B). bunfig `[test] isolate` ignored on bun 1.4.4 (A).
- Pitfalls: env restore without cache reset (A,B) removed by doing both, cleanup first; reading 1a as a promise of green plain runs everywhere (B) or claiming whole-suite green (A,B) removed by criteria naming only the producer's victim pairs and the reported failures; checksum coverage of skill test files (A) checked before handoff.
- Unasked: proof shape (A): pairs, not the four-dir command; what closes the reports while unrelated checks stay red (B): the repaired pairs pass without isolation, isolated scripts kept, remaining failures classified individually.

## Q2

- 2a (A,B): keep the resolver; it is already repo-root anchored and the wrong input was the leaked root, shared with blueprint loading.
- 2b (A,B rejected): module anchoring changes schema ownership and bypasses repo/`CLAUDE_PATH` selection; lazy load only moves the failure.
- Evidence: `operator-invariants.ts` `loadSchema` via `resolveRepoPathField` (A,B); fresh-process cwd vs env separation (B F10); v2 target `blueprint-unloadable`, not a resolved retired id (B F8).
- Pitfalls: schema fallback or ownership move to hide the symptom (B) removed by fixing the producer; carrying the wrong cwd/retired-phase diagnosis into the close text (A,B) removed by recording the corrections in the close.
- Unasked: whether schemas belong to the selected repo or the executing module (B): a separate contract decision, not this repair.

## Where slots differ

None.
