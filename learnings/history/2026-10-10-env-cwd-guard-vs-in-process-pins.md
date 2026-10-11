# Env/cwd checkout guard vs. in-process env pins

Date: 2026-10-10
Case: leaf `root-influence`, `detectRepoRoot` env/cwd git-checkout refusal (design outside-inputs 1a).

## What happened

Adding a guard that refuses `CLAUDE_PROJECT_DIR` resolving to a git checkout different from cwd's broke five suites whose fixtures pin the env to a git-inited temp repo while calling `repoRoot()` in-process or spawning with a real foreign cwd: `git-ops`, `step-commit`, `client-voice-spine` (one `normalizeRepoRelative` call), `slot-render-fit` (`pinCopyEnv`), and `inject-context` (deliberate foreign-cwd decoy through `withRepoRootOverride`).

Two distinct repairs were needed, not one:

1. Fixture pins whose env root is a real git repo need `process.chdir` into it — the env alone no longer suffices when cwd is a different checkout.
2. A *deliberate* code-level root read (`resolveHandoffPhaseDetailed({ repoRoot })`) is not ambient env state and must not pass through `CLAUDE_PROJECT_DIR` at all: it went through a new `setRepoRootOverride` binding consulted before env and exempt from the guard.

A related guard: `hooks-selftest-hermeticity` scans call sites for a literal `CLAUDE_PROJECT_DIR:` key outside a `...process.env`/`TAMDOMA_TEST_SPEC_ROOT` window — env construction for the new tests had to move the key inside a helper's env literal or use plain assignment to satisfy it.

## Evidence

- Refusal commits `f63debbea` and repair `fcf7a70ff` on leaf `root-influence`; first selftest run `/tmp/selftest.log` showed the five failures, final run `/tmp/selftest2.log` 3515/3515.
- `pinCopyEnv` already documented the pattern before this leaf; `withRepoRootOverride` was the first real in-process env rewrite to hit the guard.

## Learning

An ambient-env equality guard on a root detector changes the contract for every fixture that borrows env as a pinning mechanism. When adding one, grep for every in-process `CLAUDE_PROJECT_DIR` write (not just spawn envs) and for deliberate root overrides; route the overrides through a module binding, not the env var, and give fixture pins a `process.chdir` so env and cwd agree.
