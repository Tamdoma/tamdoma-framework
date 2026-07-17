# Implementation Plan

Issue root: `issues/open/fixture-state-isolation/`
Status: Synthesized — awaiting approval to become execution-ready.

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

None yet.

## Regression Checklist

- [ ] Helper matrix green including historical two-call sequence for both original states.
- [ ] Every migrated file passes directly and inside `hooks:selftest`; every pre-existing assertion, scenario order, and diagnostic preserved in intent.
- [ ] Production inventory scans still assert against copied real subtrees.
- [ ] Guard matrix green including both unchanged states, all mutation directions, child-failure combinations, and portable signaled-child assertions.
- [ ] Composition regression locks the script graph; both documented public names intact.
- [ ] Bounded 16-file scan clean; no aggregate selftest was run before Unit 1 completed.
- [ ] `checksums.json` regenerated once at closeout.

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

## Doc/Code Tensions

- `hooks:typecheck` is named in project docs as the hook type gate, but its config excludes the entire test tree (`tsconfig.hooks.json` `exclude`), and the only test-tree config (`tsconfig.tests.json`) is non-strict and referenced by no package script — confirmed live during the consultant round. The focused strict helper check in Deliverable 5 is the execution-level repair; corpus-wide strictness stays out of scope.
- `.claude/hooks/README.md` "Adding New Hooks" step 6 requires `checksums.json` regeneration after hook changes; neither consultant's initial position included it. Now Deliverable 7.
- Carried from planning: `architecture.md` fixture-placement rule vs sixteen live-path tests — this plan is the repair.

## Addendum Log

- 2026-07-17: Scaffold created at import; awaits planning synthesis approval.
- 2026-07-17: Implementation synthesis — merged both positions and round-1 rebuttals; adopted Codex's atomic Unit 1 boundary (no aggregate selftest before the bisected file migrates), bisected-file helper adoption kept per planning Decision 2, focused strict helper check, Codex's three-cohort migration and late-load scoping, Claude's five-importer atomicity, portable signaled-child assertions, and single closeout checksum regeneration. No operator fork remains.
