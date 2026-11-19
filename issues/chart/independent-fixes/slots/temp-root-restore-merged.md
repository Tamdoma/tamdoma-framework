# Merged notes: temp-root-restore (#705)

Blind notes = the opening maps (slots/map-A.md, map-B.md, map-C.md, map-D.md), written blind to each other on the same intake and locks. Merged by A 2026-11-19.

## Q1 Where does the fix sit?

- O1 Owner-checked restore in `temp-project-root.ts` (A, B, C, D). `cleanup()` changes env only while env still holds this root's values; it then returns env to the newest root still open, else to the values from before the first root; it never saves another temp root as "previous". Covers late cleanup, a root leaked by a mid-setup throw, and nested roots (file-scope root plus per-case root), for all ~122 importers, in one file. Cost: an owner list instead of two saved strings. (C) also calls `resetWorkspaceCache()` on restore (`paths.ts` `cachedWorkspace`, not reset by the helper today). (D) restores only values the helper itself set, so `detectRepoRoot`'s env-keyed cache stays consistent.
- O1+ Plus an explicit root on the in-process snapshot path the reported suite uses (B Q705-2 O1: `publishSnapshot` core taking the snapshot root, env-resolving function becomes a thin caller, discard fixture calls the core with `project.root`; C: optional `specRoot` on `network-paths.ts`/`deployed-snapshot.ts`; D: "O2-narrowed"). Removes the timed-out body writing a snapshot into the next case's root in `test:satellite-update-discard`. Cost: one production signature split, existing callers unchanged.
- O2 AsyncLocalStorage store read first by `repoRoot()`/`rootSpecDir()` (A's first pick). Withdrawn by A: measured 2026-11-19 (bun 1.4.4, scratch) a store set in `beforeEach` is not seen in the test body, and a store set after an `await` inside an async helper is not seen by the caller (B, C objections confirmed). Two mechanisms for one fact (B).
- O3 Explicit root on every production path helper (A, B, D reject): `rootSpecDir()` has 143 call sites (D). Too large for a failure that only follows a red run.
- O4 Per-case process isolation: bun `--isolate` is per file only (D, `bun test --help`). Not available.
- C only: `bindEnv: false` option returning `project.env` for subprocess fixtures; `try/catch` around `createFixture` setup; add missing `cleanup()` to 5 test files. B, D: the owner list already makes a leaked root harmless to env.

## Q2 What the lock covers

Lock: "A timed-out case does not change the environment of the case that runs after it, so the next case passes or fails on its own behaviour."
- Channel C1 late `cleanup()` restoring stale env under the next case: removed by O1 (all).
- Channel C2 the timed-out body itself keeps running and resolves paths through env, which now names the next case's root (measured M2, A). O1 cannot stop it; O1+ stops it on the reported path only.
- B: a finding against the lock as written if O1 alone. D: "the one place the lock's wording is wider than O1". C: covered by explicit root plus bindEnv.
- Reading R1: "environment" = process env (report title "resets process-wide env"), plus the reported contributing path. Reading R2: also any file a late body writes in any suite.

## Evidence

- better-than-training: `.claude/hooks/tests/harness/temp-project-root.ts`; `.claude/skills/_shared/libraries/repo-paths/index.ts` (`repoRoot`, `rootSpecDir`); `deployed-snapshot.ts:111` (B); `fixture.ts:237,424-434` (B); `reject-branch.test.ts:276-300` (B, setup outside try).
- measured (A, 2026-11-19, bun 1.4.4): M1 afterEach runs at timeout, next case starts while the body still runs; M2 late body sees and writes the next case's env; M3 enterWith in a nested sync helper binds the body; M4 a late throw is "Unhandled error between tests", next case unaffected; M5 enterWith in beforeEach not seen in body; M6 enterWith after await in async helper not seen by caller.
- practitioner/outside: bun docs "Writing tests" (D, 2026-11-19): a timeout kills spawned children; nothing on pending async work. Node docs async_context (C): enterWith has no scope teardown.

## Pitfalls

- A later edit brings back save-and-restore: removed by out-of-order unit tests (B a/b, D).
- Late snapshot write into the next root: removed by O1+ and one child `bun test` timeout case (B c).
- Stale workspace cache after restore: removed by `resetWorkspaceCache()` in restore (C).
- File-scope roots share state across cases by design: outside the lock, stated in the leaf (B R2).

## Proof

Script only. (a) create A, create B, `A.cleanup()`, env still B; `B.cleanup()`, env back to baseline. (b) leaked A then B: B's cleanup restores correctly. (c) one child `bun test` on a fixture file whose first case times out with a body that later cleans up and writes through the snapshot path, second case asserts its own root and files. Red on HEAD, green after.

## Differences

ALS (A only, withdrawn). bindEnv/try-catch/5 files (C only). Whether O1+ is in this leaf (B, C yes; D either).
