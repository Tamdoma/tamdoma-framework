# Leaf log: remaining-module-tests

## Input→owner mapping (done-criterion 2)

83 input files. Counts are runtime `bun test --isolate` pass counts per worker reports.

### New owners created (brief-1)

- `mode-drift-pretool.test.ts` (4) + `resume-state-contract.test.ts` (53) → `pretool-agent.test.ts` (57)
- `browser-path-policy-hooks.test.ts` (11) → `pretool-web-surface.test.ts` (11)
- `phase-advancement.test.ts` (10) + `lock-ownership.test.ts` (4) → `hook-state.test.ts` (14)
- `shared-deliverables.test.ts` (4) + `workspace-paths.test.ts` (18) → `paths.test.ts` (22)
- `verify-script-graph.test.ts` (6) + `root-state-guard.test.ts` (14) → `run-with-root-state-guard.test.ts` (20)

### Renames to module name (brief-2)

- `batch-prep-enforcement.test.ts` (26) → `validate-parallel-execution.test.ts`
- `context-embed-top-level-subroutine.test.ts` (2) → `context-embed.test.ts`
- `deliverable-verification-lifecycle.test.ts` (3) → `deliverable-verification.test.ts`
- `engine-v2-smoke.test.ts` (5) → `engine.test.ts`
- `git-signal-queue.test.ts` (11) → `git-signals.test.ts`
- `handoff-extraction.test.ts` (7) → `handoff.test.ts`
- `handoff-fixtures.test.ts` (2) → `validate-handoff-fixtures.test.ts`
- `manifest-enforcement-batch.test.ts` (21) → `manifest-enforcement.test.ts`
- `phase-sequence-done-log.test.ts` (7) → `validate-phase-sequence.test.ts` (evidence: exercises `validate-phase-sequence`, not `phase-actor`)

### Folds into existing owners (brief-2)

- `library-injection-regressions.test.ts` (11) → `library-injection.test.ts` (11+11=22)
- `effective-phase-closure.test.ts` (3) → `phase-actor.test.ts` (19+3=22)

### Brief-3 folds and renames (evidence overrode plan's already-correct list)

- `checkpoint-gate.test.ts` → `hook-state.test.ts` (exercises only hook-state gate functions)
- `parallel-tracker.test.ts` → `hook-state.test.ts` (tracker functions)
- `browser-packs-phase-field.test.ts` → `phase-actor.test.ts` (`parseBlueprintPhases`)
- `migrate-mode-source.test.ts` + `migrate-patch-archive.test.ts` → `ensure-spec-exists.test.ts` (new, 12)
- `log-route.test.ts` → `validate-log-route.test.ts` (12)
- `blueprint-extension-points.test.ts` → `validate-yaml-frontmatter.test.ts` (4)

### Brief-4 renames (evidence overrode plan's already-correct list)

- `secret-env-redactor.test.ts` → `pack-manifest-shared.test.ts`
- `shared-promotion-automation.test.ts` → `shared-promotion.test.ts`
- `spawn-gate-rule.test.ts` → `spawn-gate.test.ts`
- `task-notification.test.ts` → `userprompt-controls.test.ts`

### Kept (no single hook source exercised, or name already matches module)

`agent-lane-scope-tripwires`, `analytics-config-contracts`, `batch-scripts`, `blueprint-call-refs`, `blueprint-checkpoint-cadence`, `blueprint-pack-refs`, `browser-path-policy`, `content-path-matching`, `contracts-verify`, `declared-output-window` (name matches `pretool/declared-output-window.ts`; brief-2's rename to `declared-output` reverted by B), `enforcement-parity`, `extension-selection-flow`, `extension-verify-gates`, `fork-probe`, `frontmatter-fence-closure`, `gates`, `git-executor`, `git-messages`, `git-ops`, `hash-canonical`, `hook-runtime-overhead`, `hooks-selftest-hermeticity`, `hook-syntax`, `inject-context`, `integration-write-non-canonical`, `normalize-agent-canonicalization` (documented anchor referenced by `normalize.ts` docstring), `page-assembly-fidelity-carrier`, `parallel-execution-mandate`, `parallel-with-phase-flow`, `phase-decomposition-rules`, `phase-precondition`, `producer-consumer-bindings`, `registry-path-normalization`, `rule-pipeline-order`, `scan-section-shape-alignment`, `scan-skill-shape`, `secret-field-registry`, `skill-invocation-guard`, `spawn-authorization-controls`, `spec-sandbox-paths`, `state-fixtures`, `subagentstart-libraries`, `temp-project-root`, `user-phase-gate`, `validate-mode-source`, `validate-paragraph-rhythm`, `verification-gates`, `workflow-forbidden-phrases`, `write-lane-reachability`.

### Stale deletions (plan D4)

`test-batch-scripts.ts`, `test-fork-probe.ts`, `test-log-route.ts`, `test-phase-sequence-done-log.ts`, `test-task-notification.ts` — verified duplicate test names, invisible to `bun test`, excluded from tsconfig.

## Totals

- Final suite: 1469 pass / 0 fail across 102 files (`bun test --isolate`).
- `hooks:parity` 35/35, `contracts:verify` ok, `hooks:verify` green (after `bun install` in worktree).
- `checksums.json` regenerated (223 entries).

## Deviations from plan

- `declared-output-window`: plan said rename to `declared-output.test.ts`; no such module exists — input name already matched `pretool/declared-output-window.ts`. Reverted.
- 10 files the plan called already-correct exercised different single modules; renamed per evidence (listed above).
- `normalize-agent-canonicalization` kept despite single-module evidence: filename is a documented anchor in `normalize.ts`'s docstring; renaming requires a banned source edit.
- `hooks-selftest-hermeticity.test.ts` sanction-map key rekeyed `workspace-paths` → `paths` (brief-2 D5).

## Known limitations

- Plain `bun test` without `--isolate` has pre-existing cross-file env pollution (`shared-promotion` poisons `spawn-gate`); supported runner is `--isolate` per plan D6.
- `process.exit` grep hits in `pretool-agent`, `run-with-root-state-guard`, `declared-output-window`, `hook-runtime-overhead` are inside spawned probe strings or assertion literals, not test-process exits.
