# Design: timed-out-case-keeps-its-root

## Binding decisions, verbatim

Copied from the chart `issues/chart/independent-fixes/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #705 (issues/chart/independent-fixes/forks/seed-decision-705.md, Taken)

## Operator decision (Ivan Juras, 2026-11-19)

A timed-out case does not change the environment of the case that runs after it, so the next case passes or fails on its own behaviour.

seed decision from Tamdoma/tamdoma-framework#705, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Temp root restore (#705) (issues/chart/independent-fixes/forks/temp-root-restore.md, Taken)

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

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the env restore and the owner check are mechanical with one right answer, so the leaf's own tests prove them, ordered by promises, never by sleeps. No model stage and no paid call. The lock reading is A's (forks/seed-decision-705.md Findings): process env for every test file plus the reported snapshot write; residuals are stated.

## Held disagreements

- not a decision, the decision stands. Against forks/temp-root-restore.md Taken (rejected `bindEnv:false` and per-fixture try/catch). C: a subprocess fixture needs `project.env` without binding the parent, and `createFixture` should clean up on a setup throw (slots/temp-root-restore-rebuttal-C.md). State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (per-case `beforeEach`/`afterEach` inside the existing `bun:test` mode guard), `.claude/hooks/tests/harness/temp-project-root.ts` (`createTempProjectRoot`, owner-checked `cleanup()`, workspace-cache reset on bind and restore via `resetWorkspaceCache` from `.claude/hooks/infrastructure/paths.ts`), `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` (`publishSnapshot` split into a core taking the spec root and an env caller passing `rootSpecDir()`), `.claude/skills/admin-satellite-discard/test/fixture.ts` (passes `join(project.root, '.spec')`), the leaf's tests in `.claude/hooks/tests/temp-project-root.test.ts` and `.claude/skills/admin-satellite-discard/test/` plus one undiscovered fixture file run by a child `bun test`.

Interfaces: `createTempProjectRoot(prefix): {root, cleanup()}` unchanged for the ~122 importers. The snapshot core's first argument is a spec root (the folder `rootSpecDir()` returns), not a repo root.

Exclusions: late file writes by other suites' timed-out bodies, and a leaked `setRepoRootOverride` (named residuals, forks/temp-root-restore.md Taken); the 143 `rootSpecDir()` call sites.

State changes and consumers: every test file's env is reset to its per-case baseline after each case; about 105 test files set `CLAUDE_PROJECT_DIR`, the spec root env or a root override themselves. Open for the plan: any file that binds env inside one case and relies on it in a later case; `bun run framework:verify` finds it. `paths.ts` `activeWorkspace` caches an unkeyed workspace, reset on every bind and restore. Other `publishSnapshot` callers (`dev-cf-pages-deploy/scripts/deploy-core.ts`, `run-network.ts`) keep the env caller.
