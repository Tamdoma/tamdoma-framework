# Brief: hook-replays

## What
Hook replay tests and review-round proof tests exercise hook logic with in-process handler calls. Each hook entrypoint keeps one real spawned run. Proof files that run several drivers through one shared failure path keep one driver per failure mode.

- `phase-advance-replays.test.ts` and `subagent-stop-completion.test.ts` spawn a bun hook process per case (E load R8 counted about 480 spawns).
- `capture-failure-mode.test.ts` runs seven capture drivers in caller mode, although its header (`:1-8`) says they share one failure path (D scope F9). L3 already cut the default mode to one driver.
- The replay fixture trees under `.claude/hooks/tests/fixtures/` hold about 2,400 files (E scope F4 class 2).

## Why
These files take 104 s together in the selftest timings on an idle host.

## Done-criteria
1. Every error code and state transition these files cover today is still asserted. The report lists each one with the test that now covers it.
2. Each hook entrypoint (`.claude/settings.json` hook commands) still has one test that spawns it as a real process and checks its exit and output.
3. Each failure mode still has one real driver run that turns red on its break, shown by a deliberate break and reverted after.
4. Fixture files that no remaining test reads are deleted.
5. The files this leaf owns take at most 40 s together in a selftest timings run (baseline 104 s).
