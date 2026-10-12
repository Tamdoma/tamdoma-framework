# Implementation report — skip-advances-phase

## Base and head

- Base: `9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3` (AKROGON_BASE)
- Head: `ead3c87a4` on branch `skip-advances-phase`, lane worktree `/home/ivan/.akrogon/worktrees/framework/skip-advances-phase`
- Refresh: fetched before checks; `origin/main` was `9ac6e93c7`, already the merge-base. No rebase needed.

## Commit stack

| Commit | Contents |
|---|---|
| `62ace024d` | Red tests: checkpoint-skip.test.ts (7), step-commit-baseline C3c/C3d (Test-Change) |
| `ad2a50aad` | Deleted 3 stale override-flag tests in hook-state.test.ts; dropped `override: null` seed fields (Test-Change) |
| `cdde20b9a` | U1 worker: shared `withProgression` parameterized by outcome, `checkpoint_outcomes`, `skipCheckpoint`, `resolveCheckpointGate({action:'skip'})`, override flag removal, docs |
| `58288432b` | U2 worker: `approval_required` on `ParsedPhase`, blueprint + extension schema fields, validator unknown-key check, `approval_required: true` on `backlink-review` |
| `4317748b3` | Deliverable-failure test fix: moved seeded failure to top-level `deliverable_dir`; `phaseHandoff`/`completeDispatch` gained `extra` param (Test-Change) |
| `be7bcf970` | Dropped unneeded cast: `gatedPhase?.approval_required` |
| `5aa645291` | interaction-checkpoints.md stale-line fix ("skipping structurally impossible") |
| `ead3c87a4` | Bumped validator fixture `_schema_version` pins 1.0.1 → 1.0.2 in phase-decomposition-rules and validate-yaml-frontmatter tests (Test-Change) — schema version bump 1.0.1→1.0.2 pushed pinned fixtures into legacy compat mode |

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — approveCheckpoint's progression callback extracted into shared core taking `outcome`; new `skipCheckpoint`, `checkpoint_outcomes` record writes, override flag removed
- `.claude/hooks/infrastructure/hook-state-core.ts` — `checkpoint_outcomes` on `HookStateData`; override fields removed from gate record
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpointOverride` routes SKIP through `resolveCheckpointGate({action:'skip'})` after deliverable refusal; `setCheckpointOverride` deleted
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` — `hasValidOverride` gate-bypass deleted (SKIP now resolves, not bypasses)
- `.claude/hooks/infrastructure/phase-actor.ts` — `approval_required?: boolean` on `ParsedPhase`, normalized from `phase.approval_required === true`
- `.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/extension.schema.yaml` — `approval_required` phase item_field; versions 1.0.1 → 1.0.2
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — unknown `phases` item keys now error (typo protection)
- `.claude/hooks/infrastructure/posttool-core.ts` — `override` literal removed from gate seed
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — `approval_required: true` on `backlink-review`
- `.claude/workflow/orchestrator/interaction-checkpoints.md`, `docs/reference-index.md` — SKIP semantics updated
- `.claude/docs/phase-lifecycle.md` — SKIP resolution + `approval_required` documented

## Delegation

- Wave 1, worker 1 (sa-1, worktree `skip-advances-phase-u1`): commit `27892b86a`. One mismatch returned and fixed by A: the deliverable-failure test seeded failure on `outputs.deliverable_dir` which pretool-skill auto-creates at admission; moved to top-level `deliverable_dir` (`4317748b3`).
- Wave 1, worker 2 (sa-2, worktree `skip-advances-phase-u2`): commit `936dad1cf`, clean.
- Both worktrees removed.

## Commands run

| Command | Wall time | Result |
|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/checkpoint-skip.test.ts` | ~13 s | 7 pass, 0 fail |
| `bun test --isolate ./.claude/hooks/tests/step-commit-baseline.test.ts` | ~12 s | 12 pass, 0 fail |
| `bun test ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` | <1 s | pass (regression) |
| `bun run hooks:typecheck` | ~30 s | clean |
| `AKROGON_BASE=... bun run test:changed` | 206–238 s per lane (log `.pi-command-logs/test-changed.log`) | all lanes Done, no real fails |
| `akrogon run-check --name parity` | ~1 min | exit 0 (`check-parity-1791828013783-1677230.log`) |
| `akrogon run-check --name contracts` | <1 min | exit 0 (`check-contracts-1791828014186-1677673.log`) |
| `akrogon run-check --name test` | ~1.5 min | exit 0 (`check-test-1791828015639-1677756.log`) |
| `akrogon run-check --name test_changed` | ~5.7 min | exit 0 (`check-test_changed-1791828268304-1678467.log`) |
| `akrogon run-check --name selftest` (first) | ~80 s | exit 1 — 9 validator tests red from legacy fixture pins; fixed by `ead3c87a4` |
| `akrogon run-check --name selftest` (rerun) | ~85 s | exit 0 (`check-selftest-1791828671746-2008452.log`) |
| `akrogon run-check --name cheap` | ~6.5 min | exit 0 (`check-cheap-1791828358240-2005641.log`) |

The first-run selftest failure had a cause inside the leaf diff (the schema version bump), so it was repaired, not retried under the base-run rule.

## Proof results (done criteria)

- SKIP advances a live checkpoint gate through approval's checked transition: `checkpoint-skip.test.ts` C1/C2 green at `4317748b3` and head.
- Durable `skipped` outcome recorded, bound to blueprint+phase+phase entry, surviving gate removal: `checkpoint_outcomes` key `<blueprint>:<phaseIndex>:<phase>:<phase_entered_at>`; C2 assertions green.
- Refusals change nothing: C3a (stopped gate), C3b (`approval_required`), C3c/C3d (no gate/no checkpoint) assert state unchanged; green.
- Reply reports `from → to` only after transition: C1 assertion on `resolveCheckpointGate` output; green.
- `approval_required` on `backlink-review` refuses SKIP while APPROVE still advances: green.
- Replay/advance regressions: `phase-advance-replays`, `manual-gate-entry`, `step-commit-baseline` suites green via selftest (3730 tests, 0 fail at head).

## Known limitations / unverified criteria

- `commitKey` is null when no completed step-commit record exists; accepted per design (step commit remains approval's own rule).
- Old runs with the flag-style `override` state are not backdated (design 2a); the field is gone structurally, legacy entries in state files are ignored.
- No operator action required.

## check.fix (2026-10-12) — repair F2

- Prior reviewed head: `ead3c87a4`; B's repair head: `f786ef9c0`; new head: `da66df6ac`. Base unchanged `9ac6e93c7` (fetch showed origin/main still at base; no rebase).
- B repaired F1 (`b293eef41` repro, `f786ef9c0` fix: phase-key validation runs before legacy compatibility return). F2 handed to A as a plan correction.
- Plan correction appended to plan.md (check.fix notes): gates bind to `phase_entered_at`; SKIP refuses a gate armed under a different entry; approve semantics unchanged per design exclusion.
- Repro commit `0fe9e1b8b` (red on `f786ef9c0`: seeded matching gate with `phase_entered_at` older than the live entry advanced to `manual_gate` instead of refusing).
- Fix commit `da66df6ac`: `CheckpointGateState.phase_entered_at`; `advanceFromChecked` exposes `enteredAt`; posttool gate literal, `armManualCheckpointGate` callers (`resolveGateTransition`, `advance-phase.ts`, `enterBlueprint`, `posttool-core`, satellite fixture script) bind the entry they arm under; idempotent re-arm requires the same binding; `resolveGateTransition` skip path refuses entry mismatch.
- Proof: `bun test --isolate` on checkpoint-skip, step-commit-baseline, manual-gate-entry, phase-advance-replays, hook-state, blueprint-checkpoint-cadence, userprompt-deliverable-gate, phase-decomposition-rules, validate-yaml-frontmatter → 165 pass, 0 fail (~30 s).
- Checks at `da66df6ac`, all `akrogon run-check`: parity 0 (`check-parity-179183006…`), contracts 0 (`check-contracts-…`), test 0 (`check-test-1791830067494-2746864.log`), test_changed 0 (`check-test_changed-1791830306039-2747329.log`, ~4 min), selftest 0 (`check-selftest-1791830388500-3007141.log`, ~85 s), cheap 0 (`check-cheap-1791830396282-3073792.log`, ~6 min).

