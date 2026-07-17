# Implementation Plan

Issue root: `issues/open/fixture-state-isolation/`
Status: C-ready — merge-ready, awaiting operator approval.

## Inherited Intent Snapshot

Requested change: Make framework verification non-destructive to root-owned runtime state.

Execution outcome sought: Documented verification entry points leave `/.spec/orchestrator/state.md` byte-identical, enforced by an automated check.

Why this implementation matters now: The documented verification pass currently deletes the root activation sentinel silently under a green result, and does so on every run until the bisected file is repaired.

Constraints and exclusions: Do not remove affected tests; do not gitignore the sentinel; no best-effort/swallow-all restore; consumer-local recovery out of scope; guard is detection-only and sentinel-only.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Implementation synthesis approved by the operator (`I-synth → I-ready`).

## Implementation Scope

- `.claude/hooks/tests/harness/state-fixtures.ts` — contract replacement: typed per-invocation backup handle.
- `.claude/hooks/tests/test-state-fixtures.ts` (new) — helper regression matrix.
- The 16 live-path test files named in `planning/plan.md` `## Scope` — temp-root migration in three cohorts.
- `.claude/hooks/scripts/run-with-root-state-guard.ts` (new) — detection-only sentinel guard.
- `.claude/hooks/tests/test-root-state-guard.ts` and `.claude/hooks/tests/test-verify-script-graph.ts` (new) — guard regression and package-script composition regression.
- `package.json` — public/core script split; `hooks:selftest` wiring for the three new test files; focused strict compile check for the helper pair.
- `.claude/hooks/checksums.json` — one regeneration after all hook-tree edits.

## Non-Goals

Inherited from `planning/plan.md` `## Non-Goals`. Additionally at execution level: no general fixture framework, no persistent recovery journal, no filesystem transaction abstraction, no corpus-wide strictness change to the legacy test tsconfig.

## Deliverables

1. Hardened `state-fixtures.ts`: `backupFile(source, backup)` rejects a pre-existing backup artifact (error names both paths), records original presence, copies present bytes, and returns an opaque typed handle over a closure-private `original-present` / `original-absent` / `completed` union. `restoreFile(handle)` restores exact bytes then removes the backup (`present`), removes only the fixture-created source (`absent`), no-ops on `completed`, and hard-errors with both paths on a missing recorded-present backup. Completion transitions only after all filesystem work succeeds; caller-visible state is never mutated.
2. `test-state-fixtures.ts`: byte-exact present restore, absent cleanup, zero-byte and non-UTF-8 bytes, absent-vs-zero-byte discrimination, repeated restore no-op for both original states, missing recorded-present backup error, pre-existing backup artifact error, and the historical `finally` + exit-handler two-call sequence — all against `mkdtempSync` paths.
3. All 16 test files migrated onto the temp-root pattern templated on `test-workspace-state-scoping.ts`, with `test-phase-decomposition-rules.ts` additionally adopting the shared handle for its cleanup triggers (planning Decision 2 executed inside the migration edit, not dropped into the helper test alone).
4. `run-with-root-state-guard.ts`: argv-vector child spawn after a `--` separator, inherited stdio, discriminated sentinel snapshot (absent vs present-with-raw-bytes), comparison after every termination state (exit code, signal, spawn error), child status preserved when state is unchanged, single dual-fact diagnostic when child failure and preservation violation co-occur, never restores or deletes. Child inherits the caller's cwd while `CLAUDE_PROJECT_DIR` selects the guarded root, so regressions can guard a temp sentinel while `bun run` still resolves this repo's scripts.
5. `package.json` split: `hooks:verify:core` (current hook chain + focused strict helper check), `hooks:verify` (guard over hook core), `framework:verify:core` (current framework chain entering via `hooks:verify:core`), `framework:verify` (guard over framework core). Both documented public names survive; framework core calls hook core exactly once.
6. `test-verify-script-graph.ts`: parses `package.json` and asserts both public and both core names exist, each public script invokes the guard exactly once over only its matching core, framework core calls `hooks:verify:core` (never public `hooks:verify`), and no core script calls a public wrapper.
7. One `generate-checksums.ts` run after all hook-tree edits (`.claude/hooks/README.md` "Adding New Hooks" step 6), so `checksums.json` reflects the final tree.

## Risks

1. **Critical — running the aggregate selftest before the bisected file is migrated repeats the incident.** `hooks:selftest` includes `test-phase-decomposition-rules.ts`, whose live restore still runs from both `finally` and `exit`. No aggregate selftest run is permitted until Unit 1 (below) completes; interim verification uses the focused helper test and direct per-file runs only.
2. **Critical — import order can silently keep a migrated test on the live root.** `detectRepoRoot()` honors `CLAUDE_PROJECT_DIR` only before its first cached resolution and `resetWorkspaceCache()` retains the root cache; a surviving hoisted import of a root-observing module defeats isolation invisibly. Mitigation: late-load only root-observing modules (typed `require` after env setup); type-only imports and pure harness imports stay static; bounded post-migration scan over exactly the 16 files.
3. **High — no compile-time proof exists for the helper contract without the focused check.** `tsconfig.hooks.json` excludes `.claude/**/tests/**`; `tsconfig.tests.json` disables strictness and is unwired. The focused strict no-emit check over `state-fixtures.ts` + `test-state-fixtures.ts` inside `hooks:verify:core` is the only compile gate the handle union gets.
4. **High — production inventory assertions can be silently weakened.** Tests that scan real framework inventories must have their scanned subtree copied into the fixture root with the production assertion kept, never replaced by synthetic-only cases.
5. **High — premature `completed` transition hides residue.** Completion only after copy/unlink/removal all succeed; native errors stay loud with both paths in the message.
6. **Medium — wrapper recursion or double guarding.** Locked structurally by the composition regression.
7. **Medium — signaled-child termination reports differently on win32.** The guard regression asserts the guard's portable observable contract (comparison still runs, status/violation reported), not POSIX signal names.

## Ordered Execution Structure

**Unit 1 — root-cause containment (atomic; no aggregate selftest until complete).**
1. Rewrite `state-fixtures.ts` to the typed-handle contract.
2. Write `test-state-fixtures.ts` (full matrix incl. historical two-call sequence); run it directly.
3. Mechanically update the five importing call sites (`test-write-lane-reachability.ts`, `test-user-phase-gate.ts`, `test-phase-actor.ts`, `test-blueprint-pack-refs.ts`, `test-browser-packs-phase-field.ts`) to the handle API — old semantics, new signatures; full migration waits for their cohorts.
4. Migrate `test-phase-decomposition-rules.ts` in the same unit: temp root per template, private backup/restore pair and exit registration deleted, shared handle adopted for all cleanup triggers with one `finally` owner, every assertion preserved. Run it directly.
5. Add the focused strict no-emit compile command for the helper pair. First aggregate `hooks:selftest` run happens only after this unit.

**Unit 2 — cohort migrations (three cohorts, each file run directly after its edit, aggregate selftest after each cohort).**
- Cohort 1, direct state writers: `test-phase-advancement`, `test-parallel-with-phase-flow`, `test-parallel-tracker`, `test-user-phase-gate`, `test-rule-pipeline-order`.
- Cohort 2, synthetic workspace/package tests: `test-blueprint-pack-refs`, `test-blueprint-call-refs`, `test-browser-packs-phase-field`, `test-manifest-enforcement-batch`, `test-phase-actor`, `test-producer-consumer-bindings`.
- Cohort 3, mixed production-scan and contract tests: `test-effective-phases`, `test-batch-prep-enforcement`, `test-handoff-schema-subroutine-contracts`, `test-write-lane-reachability`.
- Per file: `mkdtempSync` root; `CLAUDE_PROJECT_DIR` before any root-observing module load; root-observing modules late-loaded via typed `require`; minimal `.claude/` fixture subtrees copied (inventory-scan subtrees copied so production assertions survive); env forwarded to spawned children; `resetWorkspaceCache()` at scenario boundaries; env restored and only the temp root deleted in cleanup; live-root backup paths and file-local restore routines removed.

**Unit 3 — guard and script split.**
1. Implement `run-with-root-state-guard.ts` per Deliverable 4.
2. Apply the `package.json` split per Deliverable 5.
3. Write `test-root-state-guard.ts` (unchanged-present, unchanged-absent, modified, deleted, materialized, zero-byte discrimination, child-nonzero unchanged, child-nonzero changed, signaled/terminated child with portable assertions), running only against temporary project roots.
4. Write `test-verify-script-graph.ts` per Deliverable 6.
5. Wire both into `hooks:selftest`.

**Unit 4 — closeout.**
1. Bounded scan over the 16 files: no live-root `process.cwd()` state paths, no backup suffixes, no file-local restore routines, no child env missing `CLAUDE_PROJECT_DIR`.
2. `bun run hooks:typecheck`; focused strict helper check; all new regressions directly.
3. `bun run hooks:verify` and `bun run framework:verify`, each with sentinel present (exit 0, byte-identical) and absent (exit 0, none materialized).
4. Destructive temp-root child fails both public wrappers.
5. No backup artifact beside the live sentinel; regenerate `checksums.json` once via `generate-checksums.ts`.

## Judge Synthesis

Both consultants converged on the full architecture (typed closure-owned handle, env-then-late-require migration, argv detection-only guard, public/core split, composition regression, new helper test wired into selftest); the round-1 rebuttals were cross-correcting rather than adversarial. Resolutions:

- **First-unit boundary — Codex.** Claude's slice plan ended slice 1 with an aggregate selftest while `test-phase-decomposition-rules.ts` was still destructive; that run deletes the live sentinel. The first atomic unit combines helper rewrite, five importer call-site updates (Claude's atomicity point, accepted by Codex), and the bisected file's migration, with only focused/direct runs until the unit completes.
- **Bisected-file helper adoption — Codex.** Claude's move of the double-call proof solely into the helper test would silently drop planning Decision 2's requirement that the bisected file itself adopt the shared handle. Merged: one edit does isolation + adoption; the helper matrix also carries the two-call sequence.
- **Compile-time proof — Codex, conceded by Claude.** `hooks:typecheck` never sees the test tree; the focused strict helper check inside `hooks:verify:core` is adopted.
- **Checksum regeneration — Claude, refined by Codex.** A genuinely omitted closeout step (README-required); run once after all hook edits, not per slice.
- **Late-load scope — Codex.** Only root-observing modules are late-loaded; type-only and harness imports stay static, matching the live template.
- **Cohort structure — Codex; signaled-child portability — Claude; guard cwd/env separation — Codex.** All adopted as written.

No fork remains that needs an operator call.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-17
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5); prior review cycle in this subsection ran on GPT-5.6 Sol
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified all five repaired fix groups plus operator-promoted AQ-DRY-01 against the live worktree surfaces and reran guarded `hooks:verify` (exit 0, absent-sentinel case, control-root sentinel byte-identical before and after). No new findings; every required item stays checked.

#### Fix Checklist
- [x] Make `test-phase-decomposition-rules.ts` cleanup own fixture setup and every fatal path.
  - [x] Move fixture copying, late module loading, backup-handle creation, and activation inside the `try` guarded by the existing `finally`.
  - [x] Replace blueprint-parse `process.exit(1)` calls with thrown errors or deferred exit status so `restoreFile`, environment restoration, and temp-root deletion always run.
- [x] Reject every pre-existing backup directory entry in `state-fixtures.ts`, including dangling symlinks.
  - [x] Use directory-entry existence semantics that treat only `ENOENT` as absence.
  - [x] Add a dangling-backup regression proving the artifact is rejected and preserved.
- [x] Strengthen `test-root-state-guard.ts` to lock the full child-process contract.
  - [x] Compare direct and guarded normalized signal/exit outcomes for an unchanged sentinel instead of accepting generic non-success.
  - [x] Require the mutation-plus-termination diagnostic to contain both the state violation and normalized child-termination fact exactly once.
  - [x] Add a separated-root case proving child cwd remains the repository while `CLAUDE_PROJECT_DIR` selects a distinct guarded root.
- [x] Replace untyped late `require` values with `typeof import(...)` contracts in `test-phase-advancement.ts`, `test-parallel-with-phase-flow.ts`, `test-parallel-tracker.ts`, and `test-rule-pipeline-order.ts`.
- [x] Preserve the Write/Edit parity fixture's original blocking assertion intent.
  - [x] Keep the unmatched `.spec/random/output.md` allowed case and assert its `ADVISORY` output.
  - [x] Add or retarget a separate Write case to a currently invalid/protected `.spec` path and assert exit code 2 plus `BLOCKED`.
- [x] Resolve operator-promoted AQ-DRY-01 without introducing a general fixture framework.
  - [x] Add one typed owner for temporary `CLAUDE_PROJECT_DIR` creation, exact environment restoration, and idempotent root cleanup.
  - [x] Adopt it across the twenty changed temp-root tests while keeping copies, cwd, caches, symlinks, and late module loading local.
  - [x] Add a focused helper regression and strict compile coverage.
- [x] Isolate `test-satellite-network-blueprint.ts` from the caller's root runtime state while preserving its live framework and issue-inventory scans.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DRY-01 was promoted by the operator and moved into the mandatory Fix Checklist; refreshed evidence is retained in `### Quality Self-Check`.
- AQ-FUNCTION-SIZE-01 — low — Function size — the promoted DRY extraction also reduces `test-enforcement-parity.ts` `main` to 46 physical lines (205-250), below the threshold 50; no remedy remains.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because `eslint-plugin-sonarjs` is not installed and the Sonar algorithm was not reproduced. Smallest optional analyzer is `eslint-plugin-sonarjs` with `sonarjs/cognitive-complexity`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume inputs and a compatible Maintainability Index analyzer are unavailable. Smallest optional analyzer is an MI-capable TypeScript metrics tool using the Visual Studio rebased formula.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; the qualitative hot-loop scan found no new unbounded recomputation. Smallest optional analyzer is `hyperfine` over `hooks:selftest`, `hooks:verify`, and `framework:verify`.

No other advisory threshold was exceeded in the reproduced diff-bounded measurements.

### Review - Codex

- Last review date: 2026-07-17
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified both repair groups against the committed worktree: framework verification no longer sources live mutable issue data, and the guard now enforces its separator contract through Bun-correct public wrappers. No blocking findings remain.

#### Fix Checklist
- [x] Remove live mutable issue data from `test-satellite-network-blueprint.ts` execution under `framework:verify`.
  - [x] Replace the `issues` symlink and recursive live scan with fixture-only coverage, or move the live inventory audit to an explicit command outside `framework:verify`, while preserving the registry-prohibition assertion.
  - [x] Align `.claude/docs/reference-index.md`, `## Grounding Anchors`, and `## Doc/Code Tensions` with the resolved verification boundary.
  - [x] Re-run `bun run framework:verify` with the worktree sentinel present and absent, confirming byte identity/non-materialization.
- [x] Enforce the guard's documented `--` separator instead of accepting a separator-less command fallback.
  - [x] Reject invocations whose first argument is not `--` with the existing usage error.
  - [x] Add a focused regression for missing-separator rejection and re-run `test-root-state-guard.ts` plus `test-verify-script-graph.ts`.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — low — Function size — an AST measurement over 168 changed-line-intersecting TypeScript functions found `test-parallel-tracker.ts` `main` at 62 lines, a `test-handoff-resolver.ts` callback at 53, and a `test-write-lane-reachability.ts` callback at 52 versus the advisory threshold 50; split each scenario/setup block if this is promoted.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because `eslint-plugin-sonarjs` is not installed and the exact Sonar algorithm was not reproduced; the smallest optional analyzer is `eslint-plugin-sonarjs` with `sonarjs/cognitive-complexity`.
- AQ-DRY-01 — low — DRY — exact duplicate-line density was not measured because `jscpd` is not installed; targeted scans confirmed the prior temporary-root lifecycle family now routes through `createTempProjectRoot`, with no new qualifying clone family observed.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume inputs and a compatible TypeScript Maintainability Index analyzer are unavailable; the smallest optional analyzer is an MI-capable TypeScript metrics tool using the Visual Studio rebased formula.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; implementation and independent QA completed the public present/absent verification matrix, and the qualitative hot-loop scan found no new unbounded recomputation. The smallest optional analyzer is `hyperfine` over `hooks:selftest`, `hooks:verify`, and `framework:verify`.

Cyclomatic complexity peaked at 8 versus threshold 10, lexical nesting at 3 versus threshold 4, and declared parameters at 3 versus threshold 3; no other measured advisory threshold was exceeded. TypeScript Tier 2 covered the changed `.ts` surfaces, Agent Markdown Tier 2 covered the index and plan, and structured-data checks covered `package.json`, the parity fixture, and checksums.

## Regression Checklist

- [x] Helper matrix green including historical two-call sequence for both original states and complete pre-existing-backup artifact rejection.
- [x] Every migrated file passes directly and inside `hooks:selftest`; every pre-existing assertion, scenario order, diagnostic, typed late-load contract, and cleanup path preserved in intent.
- [x] Production inventory scans still assert against copied real subtrees.
- [x] Guard matrix green including both unchanged states, all mutation directions, exact child-failure combinations, cwd/guarded-root separation, and portable signaled-child outcome preservation.
- [x] Composition regression locks the script graph; both documented public names intact.
- [x] Bounded 16-file scan clean, plus the three additional live-state couplings and parity-runner ambient-root coupling discovered during implementation/finalization; no aggregate selftest was run before Unit 1 completed.
- [x] `checksums.json` regenerated at final closeout after the last QA repair.

## Rollout Notes

The dangerous window is between the start of execution and the end of Unit 1: any `bun run hooks:verify`, `framework:verify`, or `hooks:selftest` invocation in that window deletes the live sentinel exactly as the incident did. Execute Unit 1 in one sitting; if interrupted, restore the sentinel from version control before resuming. After Unit 3, both public commands are guarded and the failure mode becomes loud.

## Done Means

Inherited from `planning/plan.md` `## Done Means`: every documented verification command leaves the root activation sentinel byte-identical, with an automated check standing guard so a future destructive test cannot report green.

## Grounding Anchors

- `.claude/hooks/tests/harness/state-fixtures.ts` - live opaque typed-handle lifecycle; review found that `existsSync` does not reject a dangling-symlink backup artifact.
- `.claude/hooks/tests/test-phase-decomposition-rules.ts` - live temp-root migration and shared handle adoption; review found setup before `try` and fatal `process.exit` paths bypass the sole cleanup owner.
- `.claude/hooks/tests/test-workspace-state-scoping.ts` - migration template: env-first, minimal fixture copies, late `require`, child env forwarding.
- `.claude/hooks/infrastructure/paths.ts` - `detectRepoRoot` env-first caching; `resetWorkspaceCache` root-cache retention.
- `package.json` - `hooks:selftest`/`hooks:verify`/`framework:verify` chains; Bun consumes its runner separator, so each public wrapper uses `-- --` to deliver the required command separator to the guard.
- `tsconfig.hooks.json`, `tsconfig.tests.json` - test-tree exclusion and non-strict test config; grounds the focused strict check.
- `.claude/hooks/checksums.json`, `.claude/hooks/scripts/generate-checksums.ts`, `.claude/hooks/README.md` - checksum regeneration obligation after hook edits.
- `.claude/hooks/scripts/` - placement precedent for the guard runner.
- `.claude/hooks/tests/test-handoff-resolver.ts`, `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`, `.claude/hooks/tests/test-pbn-approve-trust-boundary.ts` - live-root sentinel couplings discovered beyond the planning inventory and migrated in the implementation pass.
- `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json` - parity fixture whose unmatched `.spec/` expectation was coupled to ambient root state instead of the live default-allow contract.
- `.claude/hooks/tests/test-enforcement-parity.ts`, `.claude/hooks/tests/harness/run-hook.ts` - parity runner and child-hook harness whose process-cwd project root remained coupled to an ambient present sentinel until finalization verification isolated the runner.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - framework verifier now owns a temporary project root, links only the stable live `.claude` framework, and exercises issue-registry prohibition through synthetic content without sourcing live issue data.
- `.claude/docs/framework-overview.md` `## Verification` - public verification scripts must not source mutable `issues/open/` data, live issue folders, series rows, or root seeds.

## Doc/Code Tensions

- `hooks:typecheck` is named in project docs as the hook type gate, but its config excludes the entire test tree (`tsconfig.hooks.json` `exclude`), and the only test-tree config (`tsconfig.tests.json`) is non-strict and referenced by no package script — confirmed live during the consultant round. The focused strict helper check in Deliverable 5 is the execution-level repair; corpus-wide strictness stays out of scope.
- `.claude/hooks/README.md` "Adding New Hooks" step 6 requires `checksums.json` regeneration after hook changes; neither consultant's initial position included it. Now Deliverable 7.
- Carried from planning: `architecture.md` fixture-placement rule vs sixteen live-path tests — this plan is the repair.
- Implementation inventory divergence: the planned sixteen-file list was incomplete. `test-handoff-resolver.ts`, `test-validate-handoff-schema-invariants.ts`, and `test-pbn-approve-trust-boundary.ts` also resolved and mutated the live root activation sentinel; the PBN test repeated the same consumed-backup deletion class across per-test resets. All three were migrated to temporary roots because the acceptance criterion is repository-wide, not list-limited.
- The parity fixture `write-edit-baseline.json` expected an unmatched `.spec/random/output.md` write to block, while the live `decideSpecPath` contract is default-allow with advisory output. Its previous green result depended on ambient root runtime state supplying a different block. The fixture now asserts the live default-allow contract directly.
- Several migrated tests implicitly depended on the checkout's live `.spec/config.md` to select Blueprint mode even though their local sentinel fixture supplied mode fields. The temp-root migrations now create explicit authoritative config fixtures where the tested path requires Blueprint mode; this aligns the tests with `validate-mode-source.ts` and removes ambient config coupling.
- Finalization-pass verification divergence: `hooks:verify` with a present root sentinel reached `hooks:parity`, whose `test-enforcement-parity.ts` / `harness/run-hook.ts` pair still executed child hooks against the ambient checkout root. Nineteen parity cases changed behavior solely because the acceptance sentinel existed. The parity runner now owns a temporary project root before loading the harness, making fixture state and mode source explicit while exposing framework resources through a fixture-only `.claude` directory link.
- Contract-review resolution: backup-artifact detection now uses `lstatSync` semantics and treats only `ENOENT` as absence; the focused helper matrix rejects and preserves a dangling backup symlink.
- Contract-review resolution: all late root-observing loads in `test-phase-advancement.ts`, `test-parallel-with-phase-flow.ts`, `test-parallel-tracker.ts`, and `test-rule-pipeline-order.ts` now carry `typeof import(...)` contracts and pass their direct regressions.
- Contract-review resolution: guard regressions now compare direct versus guarded normalized termination outcomes, assert combined mutation/termination facts exactly once, and prove repository cwd remains distinct from the guarded `CLAUDE_PROJECT_DIR`.
- Contract-review resolution: the Write/Edit parity fixture now asserts `ADVISORY` for the unmatched default-allow path and separately asserts exit code 2 plus `BLOCKED` on a malformed protected orchestrator path.
- Quality-review resolution: operator-promoted AQ-DRY-01 is implemented by `harness/temp-project-root.ts`, adopted by the twenty changed process-global temp-root tests, directly regression-tested, strictly compiled, and indexed without absorbing file-specific fixture behavior.
- C-fix continuation divergence: a fresh present-sentinel `framework:verify` run exposed `.claude/workflow/scripts/test-satellite-network-blueprint.ts` resolving synthetic checkpoint gates against the caller's root state after `hooks:verify:core` had passed. The verifier now owns a temporary project root, links only the live `.claude` framework, restores cwd/environment through the shared owner, and never links live issue data.
- Codex review resolution: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` no longer links or recursively scans the live `issues` tree. Its Coordination Ask Registry prohibition parser is covered by positive and negative synthetic content inside the temporary verifier root, the reference-index row now states the fixture-only boundary, and guarded `framework:verify` passes with present and absent sentinels.
- Codex review resolution: `run-with-root-state-guard.ts` requires its first visible argument to be `--` and rejects the separator-less form with the existing usage error. Because Bun consumes its runner separator, `package.json` and the package-script regression use `-- --` so the second separator reaches the guard; the 14-case guard matrix includes missing-separator rejection.

### Quality Self-Check

Assessed inventory and bands: TypeScript Tier 2 applies to the twenty-one temp-root adopters (`test-batch-prep-enforcement.ts`, `test-blueprint-call-refs.ts`, `test-blueprint-pack-refs.ts`, `test-browser-packs-phase-field.ts`, `test-effective-phases.ts`, `test-enforcement-parity.ts`, `test-handoff-resolver.ts`, `test-handoff-schema-subroutine-contracts.ts`, `test-manifest-enforcement-batch.ts`, `test-parallel-tracker.ts`, `test-parallel-with-phase-flow.ts`, `test-pbn-approve-trust-boundary.ts`, `test-phase-actor.ts`, `test-phase-advancement.ts`, `test-phase-decomposition-rules.ts`, `test-producer-consumer-bindings.ts`, `test-rule-pipeline-order.ts`, `test-user-phase-gate.ts`, `test-validate-handoff-schema-invariants.ts`, `test-write-lane-reachability.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`), repaired regressions (`test-root-state-guard.ts`, `test-state-fixtures.ts`, `test-verify-script-graph.ts`), the guard (`run-with-root-state-guard.ts`), and new shared surfaces (`harness/temp-project-root.ts`, `test-temp-project-root.ts`). The current C-fix repair modifies the guard, its two regressions, the satellite verifier, `.claude/docs/reference-index.md`, `package.json`, `.claude/hooks/checksums.json`, and this plan. Agent Markdown Tier 2 applies to the index and plan; structured-data review applies to the package manifest, parity fixture, and checksums. Measurement used `git diff --numstat`, `git diff --check`, manual decision-point/function-line counts over changed functions, targeted `rg` scans for removed live-issue reads, removed temp-root clones, references, and typed late loads, focused strict compilation, affected direct regressions, aggregate selftests and parity through the public wrappers, guarded `hooks:verify` in both sentinel states, and guarded `framework:verify` in both sentinel states.

- AQ-COMPLEXITY-01 — low — Complexity — manual decision-point count found the current repair's `containsRegistryHeader` at 4 (base + loop + two `if` branches) and `validateNoParallelArtifacts` at 4 (base + three short-circuit conditions), below threshold 10 (McCabe/NIST); the branch-wide prior maximum of 8 remains unchanged.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because `eslint-plugin-sonarjs` is not installed and the exact Sonar algorithm was not reproduced; smallest optional analyzer is `eslint-plugin-sonarjs` with `sonarjs/cognitive-complexity`.
- AQ-NESTING-01 — low — Nesting — new and materially changed functions have maximum lexical control-flow depth 2 by the AST/manual scan versus threshold 4; no remedy required.
- AQ-FUNCTION-SIZE-01 — low — Function size — the current repair's largest new function/test callback is the 13-line missing-separator regression, below threshold 50; the cumulative implementation retains the previously reported three low-severity 52-62-line test functions as advisory context.
- AQ-SIGNATURE-01 — low — Signature width — new and materially changed functions declare at most 3 parameters after consolidating fixture-operation paths into one object, meeting the threshold 3; unchanged legacy helpers with 4 parameters remain pre-existing context.
- AQ-DRY-01 — medium, operator-promoted and resolved — DRY — the reported 100-token/10-line process-global temp-root lifecycle was replaced in all twenty changed adopters by `createTempProjectRoot`; targeted scans show one helper call per adopter and no prior `originalProjectDir`/owned-root setup family in that set. Exact duplicate-line density remains not measured because `jscpd` is not installed, but the reported clone family is removed without centralizing copies, cwd, caches, symlinks, or late module loading.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume inputs and a compatible Maintainability Index analyzer are unavailable; smallest optional analyzer is an MI-capable TypeScript metrics tool using the Visual Studio rebased formula.
- AQ-DEAD-CODE-01 — low — Dead code — targeted reference scans find `temp-project-root.ts` imported by all twenty-one adopters plus its focused regression, every prior new file still wired, `containsRegistryHeader` consumed by the satellite verifier, and the removed live-scan-only `normalizeRepoPath` import absent; threshold zero unused exports/files/dependencies is met.
- AQ-CHURN-01 — low — Churn and clones — no dependency was added; the new test-only root owner has twenty production-test consumers plus one focused regression, while file-specific fixture setup remains explicit. No single-call-site abstraction or information-free comment was introduced.
- AQ-ELEGANCE-01 — low — Elegance — guarded public/core composition, one closure-owned backup lifecycle, detection-only failure behavior, and direct temp-root cleanup pass the Beck/Ousterhout qualitative scan; no information-free comments or parallel shadow codepaths were added.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared. The removed recursive issue-tree walk reduces verifier work; the synthetic parser scan is bounded to two short strings, and all four public present/absent verification runs completed. Smallest optional analyzer is `hyperfine` over `hooks:selftest`, `hooks:verify`, and `framework:verify`.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — reference-index edits preserve the existing table structure and heading hierarchy; the implementation plan retains exactly one prose-only Quality Self-Check block. The index is a long reference by pre-existing design and already has a table of contents/section structure; no new contradiction remains after the added tension records.
- AQ-STRUCTURED-DATA-01 — low — JSON/package scripts — `package.json` parses and its doubled Bun/script separator composition passes the 6-case graph regression; `.claude/hooks/checksums.json` was regenerated after the final hook edits and contains 211 entries.

## Addendum Log

- 2026-07-17: Scaffold created at import; awaits planning synthesis approval.
- 2026-07-17: Implementation synthesis — merged both positions and round-1 rebuttals; adopted Codex's atomic Unit 1 boundary (no aggregate selftest before the bisected file migrates), bisected-file helper adoption kept per planning Decision 2, focused strict helper check, Codex's three-cohort migration and late-load scoping, Claude's five-importer atomicity, portable signaled-child assertions, and single closeout checksum regeneration. No operator fork remains.
- 2026-07-17: Implementation pass — hardened the shared handle, migrated the planned sixteen tests plus three live-root couplings discovered during present-sentinel verification, added guarded public/core entry points and regressions, corrected the ambient-state-coupled parity fixture, completed present/absent public verification, and refreshed the Quality Self-Check.
- 2026-07-17: Degraded QA pass — reviewer-agent spawn was blocked by the primary root sentinel's legacy mode field; self-QA found and fixed the PBN dependency-root assumption and missing unchanged-signal coverage, reran affected verification, and refreshed final checksums.
- 2026-07-17: Finalization pass — a second reviewer-agent attempt hit the same operator-owned sentinel gate; present-sentinel `hooks:verify` then exposed nineteen parity failures from the runner's ambient project root, so the runner was isolated before harness load, the parity matrix and both public verification entry points passed with preserved present/absent sentinels, Quality Self-Check evidence was refreshed, and checksums were regenerated after the final hook edit.
- 2026-07-17: Review - Claude (checker Claude, GPT-5.6 Sol) — found five required-fix groups, recorded five advisory items with duplicate-density, cognitive-complexity, Maintainability Index, and timing measurement gaps, synchronized the stale worktree plan from the control-root artifact, and targeted `C-fix`; during review a relative verification command accidentally deleted the control-root sentinel, which was restored after operator instruction byte-for-byte from `.claude/workflow/.spec-template/orchestrator/state.md` (SHA-256 `156c7c4de57c10ed1186c417a3430b8b43802724a5d8d3292639876523cce749`).
- 2026-07-17: C-fix repair pass — fixed all five contract-review groups, promoted and resolved AQ-DRY-01 with a typed twenty-adopter temp-project owner plus focused regression, regenerated checksums, and passed direct tests, aggregate selftests, parity, and both guarded public verification commands with present and absent sentinels; independent QA remains pending.
- 2026-07-17: C-fix continuation — present-sentinel `framework:verify` exposed the satellite-network blueprint verifier's synthetic checkpoint fixtures mutating caller-owned root state; isolated that verifier while preserving its live framework and issue-inventory scans, then resumed full acceptance verification.
- 2026-07-17: Independent QA - Codex (GPT-5) — reviewed the cumulative implementation plus dirty C-fix diff, found no blocking or advisory defects, reproduced focused repair matrices and strict checks, passed the serialized aggregate `hooks:selftest`, and confirmed the worktree sentinel remained absent while the control-root sentinel hash stayed byte-identical.
- 2026-07-17: Re-check - Claude (checker Claude, Claude Fable 5) — verified all repaired fix groups on live surfaces (setup-inside-`try` and throw-not-exit in `test-phase-decomposition-rules.ts`, `lstatSync`/ENOENT-only backup detection with the dangling-symlink regression, direct-vs-guarded normalized outcomes and separated-root case in `test-root-state-guard.ts`, `typeof import(...)` late loads in the four named files, ADVISORY/BLOCKED parity fixture split, twenty-adopter `createTempProjectRoot` owner, satellite verifier isolation, guarded public/core script graph, reference-index rows for all six new surfaces); reran guarded `hooks:verify` in the worktree with exit 0, no materialized worktree sentinel, and a byte-identical control-root sentinel; zero new advisory items beyond the retained not-measured disclosures. Verdict: merge-ready, awaiting operator approval; held at `C-ready` with no transition.
- 2026-07-17: Review - Codex (checker Codex, GPT-5) — found two required-fix groups, recorded five advisory items with cognitive-complexity, duplicate-density, Maintainability Index, and timing-budget gaps, reproduced focused regressions/typechecks and full `framework:verify` with present and absent worktree sentinels, and targeted `C-fix`.
- 2026-07-17: C-fix repair continuation — removed the satellite verifier's live issue link/scan in favor of fixture-only registry-prohibition coverage, enforced the guard's visible `--` contract with Bun-correct `-- --` public wrappers, aligned the reference index and grounding records, regenerated 211 hook checksums, and passed `hooks:verify` plus `framework:verify` with present and absent sentinels; independent QA remains pending.
- 2026-07-17: Fresh independent QA - Codex (GPT-5) — reviewed the cumulative implementation and latest C-fix diff, found no defects, reproduced the focused guard, script-graph, satellite, and typecheck checks, passed `framework:verify` with present and absent worktree sentinels, and confirmed byte preservation plus no control-root sentinel drift.
- 2026-07-17: Re-check - Codex (checker Codex, GPT-5) — verified both Codex repair groups in commit `7c8fddfa`, reproduced the 14-case guard, 6-case script graph, satellite verifier, strict typechecks, and diff checks, accepted independent QA's present/absent full-framework evidence, retained five non-blocking advisory items with four measurement gaps, and found the issue merge-ready at `C-ready` pending operator approval.
