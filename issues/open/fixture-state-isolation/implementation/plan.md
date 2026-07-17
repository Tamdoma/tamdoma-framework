# Implementation Plan

Issue root: `issues/open/fixture-state-isolation/`
Status: Implementation complete — ready for independent review.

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

The required reviewer-agent launch was attempted after implementation and again during finalization, but the repository PreToolUse gate blocked every `Agent` spawn because the operator-owned primary-checkout root activation sentinel still carries the legacy `mode: blueprint` field. Both passes therefore used the documented degraded self-QA path without modifying that operator-owned sentinel.

- [x] Contract compliance: typed completion-aware helper, nineteen temp-root migrations, detection-only argv guard, public/core split, focused strict compile check, structural graph regression, and final checksums all match the active plan plus recorded inventory divergence.
- [x] Missed files: present-sentinel verification exposed and repaired three additional live-root couplings (`test-handoff-resolver.ts`, `test-validate-handoff-schema-invariants.ts`, `test-pbn-approve-trust-boundary.ts`) beyond the planned sixteen; finalization verification also isolated the parity runner's remaining ambient-root dependency.
- [x] Regression and verification gaps: direct tests, aggregate selftest, parity, typechecks, guarded public `hooks:verify` and `framework:verify` with present/absent states, destructive public-wrapper fixtures, and bounded source scans are green.
- [x] Overscope and naming/placement: scope expanded only for the four additional ambient-root couplings required by the repository-wide acceptance criterion; the guard remains under `scripts/`, regressions under `tests/`, and reference-index rows were updated in the same pass.
- [x] Duplication and Quality Self-Check: the repeated file-local temp-root family is disclosed as AQ-DRY-01 and intentionally not abstracted because the active plan excludes a general fixture framework; the finalization pass additionally records the 51-line parity-runner `main` threshold exceedance as advisory AQ-FUNCTION-SIZE-01.
- [x] QA repairs: replaced the PBN fixture's worktree-layout-specific `node_modules` assumption with `require.resolve`-derived dependency placement, added unchanged signal/termination coverage, and moved enforcement parity execution onto a temporary project root after present-sentinel verification reproduced nineteen ambient-state failures.

No unresolved QA findings remain.

## Regression Checklist

- [x] Helper matrix green including historical two-call sequence for both original states.
- [x] Every migrated file passes directly and inside `hooks:selftest`; every pre-existing assertion, scenario order, and diagnostic preserved in intent.
- [x] Production inventory scans still assert against copied real subtrees.
- [x] Guard matrix green including both unchanged states, all mutation directions, child-failure combinations, and portable signaled-child assertions.
- [x] Composition regression locks the script graph; both documented public names intact.
- [x] Bounded 16-file scan clean, plus the three additional live-state couplings and parity-runner ambient-root coupling discovered during implementation/finalization; no aggregate selftest was run before Unit 1 completed.
- [x] `checksums.json` regenerated at final closeout after the last QA repair.

## Rollout Notes

The dangerous window is between the start of execution and the end of Unit 1: any `bun run hooks:verify`, `framework:verify`, or `hooks:selftest` invocation in that window deletes the live sentinel exactly as the incident did. Execute Unit 1 in one sitting; if interrupted, restore the sentinel from version control before resuming. After Unit 3, both public commands are guarded and the failure mode becomes loud.

## Done Means

Inherited from `planning/plan.md` `## Done Means`: every documented verification command leaves the root activation sentinel byte-identical, with an automated check standing guard so a future destructive test cannot report green.

## Grounding Anchors

- `.claude/hooks/tests/harness/state-fixtures.ts` - live stateless path-pair contract being replaced.
- `.claude/hooks/tests/test-phase-decomposition-rules.ts` - double registration + private restore pair; selftest destructiveness until Unit 1 lands.
- `.claude/hooks/tests/test-workspace-state-scoping.ts` - migration template: env-first, minimal fixture copies, late `require`, child env forwarding.
- `.claude/hooks/infrastructure/paths.ts` - `detectRepoRoot` env-first caching; `resetWorkspaceCache` root-cache retention.
- `package.json` - `hooks:selftest`/`hooks:verify`/`framework:verify` chains; wiring surface for the split and new tests.
- `tsconfig.hooks.json`, `tsconfig.tests.json` - test-tree exclusion and non-strict test config; grounds the focused strict check.
- `.claude/hooks/checksums.json`, `.claude/hooks/scripts/generate-checksums.ts`, `.claude/hooks/README.md` - checksum regeneration obligation after hook edits.
- `.claude/hooks/scripts/` - placement precedent for the guard runner.
- `.claude/hooks/tests/test-handoff-resolver.ts`, `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`, `.claude/hooks/tests/test-pbn-approve-trust-boundary.ts` - live-root sentinel couplings discovered beyond the planning inventory and migrated in the implementation pass.
- `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json` - parity fixture whose unmatched `.spec/` expectation was coupled to ambient root state instead of the live default-allow contract.
- `.claude/hooks/tests/test-enforcement-parity.ts`, `.claude/hooks/tests/harness/run-hook.ts` - parity runner and child-hook harness whose process-cwd project root remained coupled to an ambient present sentinel until finalization verification isolated the runner.

## Doc/Code Tensions

- `hooks:typecheck` is named in project docs as the hook type gate, but its config excludes the entire test tree (`tsconfig.hooks.json` `exclude`), and the only test-tree config (`tsconfig.tests.json`) is non-strict and referenced by no package script — confirmed live during the consultant round. The focused strict helper check in Deliverable 5 is the execution-level repair; corpus-wide strictness stays out of scope.
- `.claude/hooks/README.md` "Adding New Hooks" step 6 requires `checksums.json` regeneration after hook changes; neither consultant's initial position included it. Now Deliverable 7.
- Carried from planning: `architecture.md` fixture-placement rule vs sixteen live-path tests — this plan is the repair.
- Implementation inventory divergence: the planned sixteen-file list was incomplete. `test-handoff-resolver.ts`, `test-validate-handoff-schema-invariants.ts`, and `test-pbn-approve-trust-boundary.ts` also resolved and mutated the live root activation sentinel; the PBN test repeated the same consumed-backup deletion class across per-test resets. All three were migrated to temporary roots because the acceptance criterion is repository-wide, not list-limited.
- The parity fixture `write-edit-baseline.json` expected an unmatched `.spec/random/output.md` write to block, while the live `decideSpecPath` contract is default-allow with advisory output. Its previous green result depended on ambient root runtime state supplying a different block. The fixture now asserts the live default-allow contract directly.
- Several migrated tests implicitly depended on the checkout's live `.spec/config.md` to select Blueprint mode even though their local sentinel fixture supplied mode fields. The temp-root migrations now create explicit authoritative config fixtures where the tested path requires Blueprint mode; this aligns the tests with `validate-mode-source.ts` and removes ambient config coupling.
- Finalization-pass verification divergence: `hooks:verify` with a present root sentinel reached `hooks:parity`, whose `test-enforcement-parity.ts` / `harness/run-hook.ts` pair still executed child hooks against the ambient checkout root. Nineteen parity cases changed behavior solely because the acceptance sentinel existed. The parity runner now owns a temporary project root before loading the harness, making fixture state and mode source explicit while exposing framework resources through a fixture-only `.claude` directory link.

### Quality Self-Check

Assessed inventory and bands: TypeScript Tier 2 applies to `.claude/hooks/scripts/run-with-root-state-guard.ts`, `.claude/hooks/tests/harness/state-fixtures.ts`, the nineteen migrated live-state tests (`test-effective-phases.ts`, `test-batch-prep-enforcement.ts`, `test-blueprint-pack-refs.ts`, `test-blueprint-call-refs.ts`, `test-browser-packs-phase-field.ts`, `test-handoff-schema-subroutine-contracts.ts`, `test-manifest-enforcement-batch.ts`, `test-parallel-tracker.ts`, `test-parallel-with-phase-flow.ts`, `test-producer-consumer-bindings.ts`, `test-phase-decomposition-rules.ts`, `test-phase-advancement.ts`, `test-phase-actor.ts`, `test-rule-pipeline-order.ts`, `test-user-phase-gate.ts`, `test-write-lane-reachability.ts`, `test-handoff-resolver.ts`, `test-validate-handoff-schema-invariants.ts`, `test-pbn-approve-trust-boundary.ts`), the isolated parity runner (`test-enforcement-parity.ts`), and the three new regressions (`test-state-fixtures.ts`, `test-root-state-guard.ts`, `test-verify-script-graph.ts`). Agent Markdown Tier 2 applies to `.claude/docs/reference-index.md` and this implementation plan. Structured-data review applies to `package.json`, `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json`, and `.claude/hooks/checksums.json`. Measurement used the prior custom `@babel/parser`/`@babel/traverse` AST scan over the first 24 changed TypeScript files plus a finalization-pass manual diff-bounded review of `test-enforcement-parity.ts`, targeted `Grep` reference scans, `git diff --check`, direct regressions, both guarded public verification commands in present and absent sentinel states, and full `framework:verify`.

- AQ-COMPLEXITY-01 — low — Complexity — diff-bounded manual filtering of the AST report found the highest newly added or materially changed function at cyclomatic complexity 8 (`describeViolation`) versus the advisory threshold 10 (McCabe/NIST); no remedy required.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because `eslint-plugin-sonarjs` is not installed and the exact Sonar algorithm was not reproduced; smallest optional analyzer is `eslint-plugin-sonarjs` with `sonarjs/cognitive-complexity`.
- AQ-NESTING-01 — low — Nesting — new and materially changed functions have maximum lexical control-flow depth 2 by the AST/manual scan versus threshold 4; no remedy required.
- AQ-FUNCTION-SIZE-01 — low — Function size — finalization changes made `test-enforcement-parity.ts` `main` a 51-line function (lines 206-256) versus threshold 50; the next-largest new callback remains the 42-line public-wrapper destructive regression and new production/helper functions remain below 40 lines. Smallest remedy is extracting parity-root cleanup, but this one-line exceedance remains advisory and was not promoted.
- AQ-SIGNATURE-01 — low — Signature width — new and materially changed functions declare at most 3 parameters after consolidating fixture-operation paths into one object, meeting the threshold 3; unchanged legacy helpers with 4 parameters remain pre-existing context.
- AQ-DRY-01 — medium — DRY — the temp-root setup/cleanup shape forms a repeated cross-file family of at least 10 lines across the migrated tests; exact duplicate-line density was not measured because `jscpd` is not installed. Threshold is below 3% changed-line density and every family at least 100 tokens/10 lines must be reported. Smallest remedy is a single-purpose typed temp-project harness, but the active plan explicitly excludes a general fixture framework, so this remains advisory unless promoted.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume inputs and a compatible Maintainability Index analyzer are unavailable; smallest optional analyzer is an MI-capable TypeScript metrics tool using the Visual Studio rebased formula.
- AQ-DEAD-CODE-01 — low — Dead code — targeted reference scans found all four new files wired through `package.json`, the reference index, or direct imports, and the retained `BackupHandle` contract has both a real adopter and focused regression coverage; threshold zero unused exports/files/dependencies is met.
- AQ-CHURN-01 — low — Churn and clones — no dependency was added, no single-call-site production abstraction was introduced, and the guard/helper reuse existing path and harness primitives. The repeated file-local fixture setup is already disclosed under AQ-DRY-01 rather than hidden behind a new abstraction.
- AQ-ELEGANCE-01 — low — Elegance — guarded public/core composition, one closure-owned backup lifecycle, detection-only failure behavior, and direct temp-root cleanup pass the Beck/Ousterhout qualitative scan; no information-free comments or parallel shadow codepaths were added.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared. Qualitative hot-loop scan found no new unbounded recomputation; fixture copies are bounded repository subtrees and both full public verification commands completed within the 600-second command timeout. Smallest optional analyzer is `hyperfine` over `hooks:selftest`, `hooks:verify`, and `framework:verify`.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — reference-index edits preserve the existing table structure and heading hierarchy; the implementation plan retains exactly one prose-only Quality Self-Check block. The index is a long reference by pre-existing design and already has a table of contents/section structure; no new contradiction remains after the added tension records.
- AQ-STRUCTURED-DATA-01 — low — JSON/package scripts — `package.json` and the parity fixture parsed and executed through the direct script-graph regression plus both public verification commands; the generated checksum manifest will be regenerated once after final hook edits, per the README contract.

## Addendum Log

- 2026-07-17: Scaffold created at import; awaits planning synthesis approval.
- 2026-07-17: Implementation synthesis — merged both positions and round-1 rebuttals; adopted Codex's atomic Unit 1 boundary (no aggregate selftest before the bisected file migrates), bisected-file helper adoption kept per planning Decision 2, focused strict helper check, Codex's three-cohort migration and late-load scoping, Claude's five-importer atomicity, portable signaled-child assertions, and single closeout checksum regeneration. No operator fork remains.
- 2026-07-17: Implementation pass — hardened the shared handle, migrated the planned sixteen tests plus three live-root couplings discovered during present-sentinel verification, added guarded public/core entry points and regressions, corrected the ambient-state-coupled parity fixture, completed present/absent public verification, and refreshed the Quality Self-Check.
- 2026-07-17: Degraded QA pass — reviewer-agent spawn was blocked by the primary root sentinel's legacy mode field; self-QA found and fixed the PBN dependency-root assumption and missing unchanged-signal coverage, reran affected verification, and refreshed final checksums.
- 2026-07-17: Finalization pass — a second reviewer-agent attempt hit the same operator-owned sentinel gate; present-sentinel `hooks:verify` then exposed nineteen parity failures from the runner's ambient project root, so the runner was isolated before harness load, the parity matrix and both public verification entry points passed with preserved present/absent sentinels, Quality Self-Check evidence was refreshed, and checksums were regenerated after the final hook edit.
