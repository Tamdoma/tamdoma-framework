# Temp root restore (#705)

## Question

Q1. Where does the fix for a timed-out case changing the next case's env sit: owner-checked restore in the helper, that plus an explicit root on the reported in-process snapshot path, an AsyncLocalStorage store, or explicit roots in every production helper?

Q2. Which reading of the lock does the leaf prove: process env for every importer plus the reported snapshot path, or every file a late body writes in any suite?

### Carries

- Lock: forks/seed-decision-705.md (taken at import).
- Signposts: forks/signposts.md (2a fix where the wrong value is created, 4a proof on recordings and fixtures, 6a one leaf per report).

## Findings

Merged blind notes: slots/temp-root-restore-merged.md (maps slots/map-A.md, map-B.md, map-C.md, map-D.md). Measurements M1-M6 by A, 2026-11-19, bun 1.4.4, scratch tests discarded.

Rebuttals: slots/temp-root-restore-rebuttal-B.md, -C.md, -D.md. Measured by A 2026-11-19 (M7, bun 1.4.4, scratch, discarded): a preload `beforeEach` runs per case after the file's `beforeAll`; a preload `afterEach` runs after the file's own `afterEach`, also after a throw and a timeout, and put leaked env back to the per-case baseline. Proposed final shape: slots/temp-root-restore-final-shape.md.

## Taken

2026-11-19, A's pick under full autopilot (round 1: 1a 2a; operator words never supplied it). Decided by: the seed lock (forks/seed-decision-705.md), signposts 2a (fix where the wrong value is created) and 5a (one mechanism across scopes); where they are silent, removing over adding.

Lock reading, A's: "environment" means the process env the two test roots set (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`) for every test file, plus the reported in-process snapshot write. The other reading, every file any timed-out body writes in any suite, is named; late writes through env by other suites' timed-out bodies and a leaked `setRepoRootOverride` stay named residuals in the leaf.

Binding decisions:
1. Per-case baseline in the existing preload `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: a `beforeEach` saves both env values; an `afterEach` puts them back and resets the workspace cache. Both register inside the preload's existing `bun:test` mode guard, so plain `bun --preload` processes keep working. Removes the leaked root (mid-setup throw, timeout, missing `cleanup()`) for every test file.
2. Owner-checked cleanup in `temp-project-root.ts`, no stack: `cleanup()` puts back the values it saved at create time only while env still holds this root's own values; otherwise it only removes its folder. Safe only together with decision 1, which resets env before the next case; the leaf states the dependency.
3. The helper resets the workspace cache on bind and on restore (`resetWorkspaceCache()`, `paths.ts`).
4. The snapshot core takes the spec root as an argument; the env caller passes `rootSpecDir()`, so `TAMDOMA_TEST_SPEC_ROOT` stays honoured; the discard fixture passes `join(project.root, '.spec')`.
5. Proof, script only, no sleep decides a result: harness tests for out-of-order cleanup and nested roots; a preload test, run under `--isolate`, that a case leaving env changed is followed by a case seeing its baseline; a fixture file no suite glob discovers, run by a child `bun test` with its own short `--timeout`, whose case 1 awaits a promise only case 2 resolves, then writes through the snapshot path and cleans up, while case 2 asserts its own env and files; the parent asserts the child's exit code and per-case result lines, not message wording. Red on HEAD, green after. Done-criterion: the whole `framework:verify` passes.

Pitfalls avoided: a later edit restoring save-and-restore (out-of-order tests); a late snapshot write into the next root (decision 4 and the child-run proof); a stale workspace cache (decision 3); a flaky timer-ordered proof (promise ordering); a red suite from a deliberately failing case (child run over an undiscovered file).

Rejected: AsyncLocalStorage (measured M5, M6); explicit roots at all 143 `rootSpecDir()` call sites; per-case processes (bun `--isolate` is per file); an owner stack (restores a leaked root, B); `bindEnv:false` (second helper mode, B, D); per-fixture try/catch and missing-cleanup edits (decision 1 covers them, C); restoring the repo-root override in the preload (needs a null setter and one module instance shared with `paths.ts`, D; named residual instead).

Standing dissent: C, item `bindEnv:false` and the per-fixture try/catch (slots/temp-root-restore-rebuttal-C.md).

Final-shape checks: slots/temp-root-restore-final-check-{B,C,D}.md and -final-check-2-{B,C,D}.md.
