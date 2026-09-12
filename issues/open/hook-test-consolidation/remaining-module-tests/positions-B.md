# Position B — remaining-module-tests (direct synthesis, debate off)

## Decisions

- **D1 — Input set by subtraction.** Inputs = every `.claude/hooks/tests/*.test.ts` not claimed by the three sibling leaves = **83 files**. Sibling claims: handoff-schema 14, browser 11 (per its plan.md D1), satellite 4. The four unclaimed handoff-adjacent files (`contracts-verify`, `declared-output-window`, `handoff-extraction`, `handoff-fixtures`) are ours.
- **D2 — Owner rule.** One owner test file per exercised hook source module, named `<module>.test.ts`. A file already named after the module it exercises is its own owner. A file that exercises no hook source (skill scripts, markdown/contract scans, shell scripts, repo-wide guards) keeps its name — precedent: `browser-core-install.test.ts`.
- **D3 — Shared owners fold at merge, not at write** (browser leaf D3). When a source module is exercised by both our inputs and a sibling's, the second leaf to ship folds into the owner file.
- **D4 — Stale `test-*.ts` deletion.** Five dead duplicates importing the deleted harness are invisible to `bun test` and excluded from tsconfig. Identical test names verified against their `.test.ts` counterparts. Delete: `test-batch-scripts.ts`, `test-fork-probe.ts`, `test-log-route.ts`, `test-phase-sequence-done-log.ts`, `test-task-notification.ts`.
- **D5 — Harness imports.** Criterion-5 ban covers only deleted harness modules (`test-harness`, `asserts`). Surviving helpers (`run-hook`, `temp-project-root`, `state-fixtures`, `resetHookState` via `harness/index.ts`, preload) carry over. 37 inputs import surviving helpers — allowed. Flag for review.
- **D6 — Runner mechanics** (from design `B`, binding): bun:test, `bun test --isolate`, root `bunfig.toml` preload = spec-sandbox-preload, explicit timeouts on spawn-heavy files, spawn `cwd` instead of `process.chdir`, `resetHookState()` from `harness/index.ts` for cache/state reset.

## Input → owner map

### New owners to create

| Owner file | Absorbs | Exercised module |
|---|---|---|
| `pretool-agent.test.ts` | `mode-drift-pretool`, `resume-state-contract` | `pretool/pretool-agent.ts` (both spawn it) |
| `pretool-web-surface.test.ts` | `browser-path-policy-hooks` | `pretool/pretool-web-surface.ts` (spawn + adapter assertion) |
| `hook-state.test.ts` | `phase-advancement`, `lock-ownership` | `infrastructure/hook-state.ts` (require + lock mechanics) |
| `paths.test.ts` | `shared-deliverables`, `workspace-paths` | `infrastructure/paths.ts` (`resolveDeliverable`, `sharedDeliverablePath`, `resetWorkspaceCache`, workspace helpers) |
| `run-with-root-state-guard.test.ts` | `verify-script-graph`, `root-state-guard` | `scripts/run-with-root-state-guard.ts` wiring |

### Folds into existing owners

| Input | Owner |
|---|---|
| `batch-prep-enforcement` | `validate-parallel-execution.test.ts` |
| `context-embed-top-level-subroutine` | `context-embed.test.ts` |
| `declared-output-window` | `declared-output.test.ts` |
| `deliverable-verification-lifecycle` | `deliverable-verification.test.ts` |
| `effective-phase-closure` | `phase-actor.test.ts` (approved owner `infrastructure/phase-actor.ts`; also reads `posttool-core.ts` source) |
| `engine-v2-smoke` | `engine.test.ts` |
| `git-signal-queue` | `git-signals.test.ts` |
| `handoff-extraction` | `handoff.test.ts` |
| `handoff-fixtures` | `validate-handoff-fixtures.test.ts` |
| `library-injection-regressions` | `library-injection.test.ts` |
| `manifest-enforcement-batch` | `manifest-enforcement.test.ts` |
| `phase-sequence-done-log` | `phase-actor.test.ts` (verify import target during fold; default phase-actor) |

### Remaining inputs — apply D2 mechanically

For each remaining input, owner = `<exercised-module>.test.ts` derived from its import/`require`/spawn targets; if it only reads skill/contract/markdown/shell files, it keeps its name. Already-correct owner names include: `gates`, `git-executor`, `git-messages`, `git-ops`, `library-injection`, `merge-docs-scripts`, `parallel-tracker`, `phase-actor`, `phase-decomposition-rules`, `producer-consumer-bindings`, `registry-path-normalization`, `rule-pipeline-order`, `scan-section-shape-alignment`, `scan-skill-shape`, `secret-env-redactor`, `secret-field-registry`, `shared-promotion-automation`, `spawn-authorization-controls`, `spawn-gate-rule`, `subagentstart-libraries`, `task-notification`, `validate-mode-source`, `validate-paragraph-rhythm`, `verification-gates`, `checkpoint-gate`, `content-path-matching`, `extension-verify-gates`, `hash-canonical`, `skill-invocation-guard`, `user-phase-gate`, `log-route`, `migrate-mode-source`, `migrate-patch-archive`, `normalize-agent-canonicalization`, `browser-path-policy`, `browser-packs-phase-field`, `blueprint-call-refs`, `blueprint-checkpoint-cadence`, `blueprint-extension-points`, `blueprint-pack-refs`, `parallel-execution-mandate`, `phase-precondition`, `write-lane-reachability`, `spec-sandbox-paths`, `state-fixtures`, `temp-project-root`.

Keep-name (no hook source exercised): `analytics-config-contracts` (skill script `gtm-import-rules.js`), `batch-scripts` + `fork-probe` (shell scripts), `contracts-verify`, `enforcement-parity`, `extension-selection-flow` (skill markdown), `frontmatter-fence-closure`, `hook-runtime-overhead`, `hooks-selftest-hermeticity`, `hook-syntax`, `inject-context` (skill script `inject-context.ts`), `integration-write-non-canonical`, `page-assembly-fidelity-carrier` (contract/prose), `workflow-forbidden-phrases`, `agent-lane-scope-tripwires`, `parallel-with-phase-flow` (cross-module integration).

## Read first

1. `issues/open/hook-test-consolidation/remaining-module-tests/{brief,design}.md`
2. Browser leaf plan.md D1–D3 (owner rule + second-ships-folds precedent)
3. `test-runner-and-prune/plan.md` D1–D10 (runner mechanics, merged)
4. `.claude/hooks/tests/harness/index.ts` (`resetHookState`), `harness/run-hook.ts`
5. `.claude/hooks/AREA.md`, `learnings/LESSONS.md` (scope-tripwire allowlist lesson)

## Required interfaces

- `resetHookState()` from `./harness/index.ts` — calls `invalidateCache()` + `resetState()`; use instead of manual cache clearing where call sites allow.
- `runCliHook()` from `./harness/run-hook.ts` for hook spawns; pass `cwd`, never `process.chdir`.
- `bun:test` (`test`, `expect`, `beforeEach`/`afterEach`); explicit `timeout` on spawn-heavy files.
- Root `bunfig.toml` `[test] preload` already points at spec-sandbox-preload — do not re-add per-file preloads.

## Verification checklist

- [ ] Exactly one `<module>.test.ts` per exercised source module; zero input filenames remain.
- [ ] Input→owner mapping + case counts logged in leaf log; no assertion lost.
- [ ] `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.
- [ ] `.claude/hooks/checksums.json` regenerated after rebase; `bun run hooks:verify` passes.
- [ ] No created/edited file imports `harness/test-harness` or `harness/asserts`, calls `process.exit`, or spawns a hook with checkout as cwd.
- [ ] Five stale `test-*.ts` files deleted; scope-tripwire allowlist updated if it references renamed/deleted files.

## Risks

- **R1** Satellite brief lists 7 files; only 4 `satellite-*.test.ts` exist — the other 3 were already folded by the prune leaf. Not a blocker; note in leaf log.
- **R2** D5 interpretation (surviving harness helpers allowed) is a judgment call on criterion 5 — flagged for review.
- **R3** If a sibling leaf ships later and shares an owner (e.g. `paths.test.ts`), it folds at merge per D3.
