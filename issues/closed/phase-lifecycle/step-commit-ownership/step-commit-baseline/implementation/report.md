# Implementation report — step-commit-baseline

Base: `1b8d3a4373f3a6b898d1634b330a83ac5465a056`
Head: `b711abe73` (branch `step-commit-baseline`)
Mode: delegated subagents; 3 waves serialized (U1 → U2 → U3), U4 inline.

## Changed files and reasons

Production (worker commits `7f9a321` U1, `5b9862c` U2):
- `.claude/hooks/infrastructure/hook-state-core.ts` — `StepBaselineEntry`, `StepBaseline`, `FrozenStepFile`; `SkillDispatch` gains `baseline`, `overlap_roots`, `frozen`, `frozen_error`.
- `.claude/hooks/infrastructure/git-ops.ts` — `gitStatusPorcelain` gains `-uall`; `gitRun` split so porcelain reads raw output (latent trim bug ate the first porcelain char).
- `.claude/hooks/infrastructure/step-baseline.ts` (new) — pure module: `resolveStepOutputs` + blocklist/literal helpers moved verbatim; `intersectRoots`; `captureStepBaseline` (?? → untracked, ` D` → deleted, else dirty-tracked, sha256 null when no bytes, `baseline.error` never throws); `classifyFrozen`; `applyOverlapHolds`; `sha256Artifact`; `commitSourcesFor` shared reason rules.
- `.claude/hooks/infrastructure/step-commit.ts` — re-exports; `freezeStepOutputs(windowKey)` idempotent, git/file I/O outside the lock, `frozen_error` clears `frozen`; `commitStepOutputs` rewritten to `{files, unproven?, commitKey}` → `{outcome, committed, sha, holds}` with drift holds, unproven-root holds, survivor skip, key marked only after a clean commit, literal pathspecs, never throws.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `DispatchIdentity.baseline`; stamped into the record; `stampOverlapRoots` stamps the deeper intersection on both uncompleted records at admission (baseline roots, else `parseHandoffFile` best-effort).
- `.claude/hooks/pretool/declared-output-window.ts` — enabled-gated baseline capture computed before the strict mutation.
- `.claude/hooks/posttool/skill-completion.ts` — `commitVerifiedStepOutputs` calls `freezeStepOutputs`, re-reads the record, passes `files`/`unproven` via `commitSourcesFor` instead of `outputPaths`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `latestCompletedPhaseHandoff` → `latestCompletedPhaseRecord`; approval close uses the record's frozen list + unproven roots; context resolved before record deletion.
- `.claude/workflow/scripts/advance-phase.ts` — close context unions completed records' frozen lists/unproven roots for manifest, gate-handoff, and plain closes; `manifestUnitOutputPaths`/`resolveManifestOutdir` deleted.

Tests (worker `a393f32` U3 + lane commits `fc2013e`, `987c43f`, `b711abe`):
- `step-commit.test.ts` — `stepCommit()` builds `FrozenStepFile[]`; outcome/message updates.
- `step-commit-disposition.test.ts` — `seedDispatch` admits via real `openDeclaredOutputAuthority` so records carry baselines.
- `dispatch-outcome.test.ts`, `effort-failures.test.ts`, `effort-evidence-reconcile.test.ts`, `subagent-stop-completion.test.ts` — `stepCommits()-nonempty` proxies replaced with completion/progression assertions (keys mark only after a real commit; fixtures have no git repo).
- `posttool-skill.test.ts` — untouched; the inline unproven path already emits `git status ... failed exit`.
- `step-commit-baseline.test.ts` — corrected two of A's own wrong expectations (porcelain collapses `?? out-c6/`; helper `.trim()` ate porcelain leading space; status reads gained `-uall`).
- `git-ops.test.ts` — collapsed-dir expectation updated to per-file `-uall` listing.
- `phase-advance-replays.test.ts` — offer-walk `step_commits` key expectation replaced by `[step-commit]` stdout evidence + empty list (repo-less fixture).
- `.claude/docs/validation.md` — step-commit sentence extended with baseline/hold semantics.

## Commands run (wall time where minutes)

| Command | Head | Result |
|---|---|---|
| `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts` | `987c43f` | 7 pass / 0 fail (C1–C6) |
| `bun run hooks:typecheck` | `b711abe` | clean |
| `bun run hooks:parity` | `b711abe` | 23 pass / 0 fail |
| `bun run contracts:verify` | `b711abe` | `contracts: ok` (pre-existing warns) |
| `AKROGON_BASE=… bun run test:changed` (~5 min) | `b9e0108` | exit 0, all lanes Done |
| `bun run hooks:selftest` (~100 s) | `b9e0108` | 3693 pass / 2 fail → both stale expectations, fixed |
| `bun run hooks:selftest` (~80 s) | `b711abe` | 3695 pass / 0 fail |
| `AKROGON_BASE=… bun run test:changed` (~4 min) | `b711abe` | exit 1, single flake — see comparison record |
| `bun run test:mpa-navigation` (~3 min, retry) | `b711abe` | exit 0 — `inconsistent`, no base run |

## Done-criteria proof mapping

- C1 baseline admission: C1/C2 tests (`step-commit-baseline.test.ts`) — clean siblings commit, `pre.txt`/`stale.txt` held.
- C2 freeze at verified completion: same tests via `completeDispatch` on real git repos.
- C3a/C3b phase-close paths: checkpoint approval and `advance-phase --manifest` tests — frozen lists only, drift held, post-completion files ignored.
- C4 overlap: C4 — roots intersecting another open dispatch hold and stay held after it is gone.
- C5 held outcome: C5 — `held` is distinct, prints reason+paths, key unmarked, retry commits remainder.
- C6 missing baseline: C6 — every candidate held `baseline-missing`, nothing commits.

## Worker returns

- U1 (`ca2bc42` → lane `7f9a321`): baseline capture, overlap stamping, freeze, `held` outcome. Reported C5 green end-to-end pre-caller-rewire; ad-hoc 29-check module verification.
- U2 (`fc71e03` → lane `5b9862c`): caller rewiring. Reported baseline-test reds as test-helper defects, verified correct (fixed on lane).
- U3 (`a393f32` → lane `b9e0108`): all 7 owned test files green individually; `test:changed` exit 0 on its head.

## Known limitations

- `effort-evidence-reconcile` asserts a `[step-commit]` line in stdout as the progression proxy; a real commit cannot be observed without a git fixture, matching the contract.
- Worker-flagged latent git-ops bug fixed inside U1 (porcelain trim); disclosed in its return, kept because it directly corrupts the new baseline capture.

## Unverified criteria

None.

## 2026-10-12 — check.fix (A)

Prior reviewed base/head: `1b8d3a437` / `b711abe73`; handed-off base/head after refresh: `bd56266` / `9ac6e93c` (rebase took 10 commits clean; base moved).

Fixes: F1 (repaired by B in check.repair at `02ec10cb`/`df2ae6a`, rebased `b820b23f`/`09afb4a9`); F2 repaired here — new C6b case in `step-commit-baseline.test.ts` covering `baseline.error` holds (`9ac6e93c`), plus plan.md C6 proof-row and Implementation notes corrections.

Proof on `9ac6e93c`: `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts` 10 pass / 0 fail; deliberate break (removed `baseline.error` early-return in `freezeStepOutputs`) → C6b red (`frozen_error` absent, files committed), restored → green. `hooks:typecheck` clean; `hooks:parity` 23/0; `contracts:verify` ok; `test:changed` (base `bd56266`) exit 0; `hooks:selftest` first run 3 reds with no diff cause — `capture-failure-mode` ×2, `driver-failure-mode` ×1 — retried green, `inconsistent` per `implementation/compare-selftest-capture-driver.yaml`.
