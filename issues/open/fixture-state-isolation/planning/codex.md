# Position

The planning brief has the right repair depth. The live sentinel must stop being a fixture surface, the shared backup/restore primitive must become explicit and idempotent, and preservation must be checked at the verification-command boundary. Fixing only the double callback in `test-phase-decomposition-rules.ts` would leave the same unsafe inference in the shared helper and would preserve the larger ownership violation: tests would still mutate root-owned runtime state. The root sentinel is control-plane state created by project initialization, while verification fixtures belong under framework-owned or tracked fixture paths. (`.claude/docs/llm-context.md`; `.claude/docs/architecture.md`)

The remaining placement fork should be resolved in favor of one reusable sentinel-preservation runner applied to both public verification entry points:

- `hooks:verify` should become a guarded public command around a renamed internal/core hook-verification chain.
- `framework:verify` should become a guarded public command around a renamed internal/core framework-verification chain.
- The framework core chain should call the hook core chain, not the public guarded hook command, so a framework run has one outer snapshot/compare lifecycle rather than nested guards.

This is the smallest placement that proves both promises literally. Guarding only `hooks:selftest` would miss the other steps in `hooks:verify`. Guarding only `hooks:verify` would protect the first segment of `framework:verify` but not its later fixture runners and scanners. Guarding only `framework:verify` would leave direct `hooks:verify` callers exposed. The current package scripts make all three gaps concrete: `hooks:selftest` is one component of `hooks:verify`, and `hooks:verify` is only the first component of `framework:verify`. (`package.json`)

The guard is detection, not recovery. It must snapshot the sentinel's existence and exact bytes, run the selected internal verification script as an argument-vector child process, compare again even when the child exits non-zero or by signal, and fail with the command, status/signal, sentinel path, and before/after classification when preservation is violated. It must never restore or delete the sentinel. That keeps failures observable and avoids recreating the same backup/restore hazard in a higher-level script.

The isolation migration remains the primary fix. `detectRepoRoot()` already gives tests an explicit fixture-root seam through `CLAUDE_PROJECT_DIR`, and existing tests use temporary roots with that environment variable while keeping the production modules under test. The migration should reuse that seam, set it before the first path-resolution call, reset the workspace cache between state scenarios, and copy only the minimum framework files a particular test genuinely needs. (`.claude/hooks/infrastructure/paths.ts`; `.claude/hooks/tests/test-shared-deliverables.ts`; `.claude/hooks/tests/test-workspace-paths.ts`)

The helper hardening should replace inference from backup-file absence with an explicit backup handle. That handle must record a discriminated original state (`present` with a backup, or `absent`) and whether restoration has completed. `restoreFile` may restore a recorded original or remove a fixture-created file only when the handle proves the original was absent; a second call with the completed handle is a no-op. A missing required backup for a recorded-present original is an error with both source and backup paths, not a deletion branch or best-effort success. The current helper does the opposite: after consuming the backup it treats a missing backup as permission to remove the source. (`.claude/hooks/tests/harness/state-fixtures.ts`)

`test-phase-decomposition-rules.ts` should stop owning a second copy of this logic. Its current `finally` restoration and `process.on('exit', ...)` registration both invoke the same non-idempotent routine. It should adopt the hardened shared handle and one cleanup owner; if an exit hook is retained for abnormal normal-process exit, both paths must share the same run-once handle. (`.claude/hooks/tests/test-phase-decomposition-rules.ts`)

# Recommended Direction

## 1. Isolate every root-state fixture

Migrate every file in the operator-locked 16-file inventory as one bounded sweep:

1. Create one temporary project root per test file or per deliberately isolated scenario.
2. Point `CLAUDE_PROJECT_DIR` at that root before any tested path helper resolves repository state.
3. Materialize the minimal `.spec/orchestrator/state.md`, workspace state, schemas, manifests, or blueprint files required by that test.
4. Continue importing the live production modules from the repository; do not copy implementation code into fixtures.
5. Reset path/workspace caches after fixture-state changes that affect active workspace resolution.
6. Remove live-root backup paths, `ROOT_STATE_PATH` values derived from `process.cwd()`, and file-local restore implementations.
7. Delete only the temporary root during cleanup.

Treat each migration as behavior preservation, not test redesign. Existing assertions, scenario order, and expected diagnostics remain authoritative; only the filesystem root changes. The architecture contract identifies `/.spec/` as root-owned mutable state and restricts verification fixtures to `.claude/` or tracked `.spec/` fixture paths. (`.claude/docs/architecture.md`)

## 2. Harden and keep the shared helper

Keep `backupFile` and `restoreFile`, but make their contract state-bearing:

- `backupFile` returns a typed handle containing source path, backup path, original-existence state, and pending restoration state.
- `restoreFile` accepts that handle and returns/marks the completed state through one shared run-once ownership mechanism.
- `present` requires the recorded backup to exist and restores exact bytes before removing the backup.
- `absent` permits removal only of the fixture-created source associated with that handle.
- `completed` is an unconditional no-op.
- Backup, copy, unlink, and removal errors propagate with the source and backup paths.

Add focused helper tests for present-original restore, absent-original cleanup, repeated restore, missing recorded backup, and source bytes that are not UTF-8 text. Exact bytes matter because the issue's acceptance contract is byte identity, not semantic Markdown equality.

## 3. Remove duplicate cleanup ownership

Replace the local backup/restore implementation in `test-phase-decomposition-rules.ts` with the shared helper. Prefer one explicit top-level `finally` as the normal cleanup owner. If the test retains an exit hook, it must call the same completed-aware handle, and the focused regression must exercise the two-call sequence that caused the incident. The current file registers restoration at process exit and calls it again in `finally`, which is the reproduced deletion path. (`.claude/hooks/tests/test-phase-decomposition-rules.ts`)

## 4. Guard both public verification boundaries

Add one reusable runner under the existing hook verification surface and split public scripts from their internal chains:

- `hooks:verify:core`: the current hook verification command sequence.
- `hooks:verify`: sentinel guard executing `bun run hooks:verify:core`.
- `framework:verify:core`: the current framework verification sequence, beginning with `bun run hooks:verify:core`.
- `framework:verify`: the same sentinel guard executing `bun run framework:verify:core`.

The runner should use a discriminated snapshot:

- `absent`: the sentinel must still be absent after the child exits.
- `present`: the sentinel must still exist with exactly equal bytes.

It should stream child output, preserve the child's non-zero status when state is unchanged, and emit a distinct preservation failure when state changed. When both the child and preservation fail, the diagnostic must report both facts. The runner should not use a shell command string and should not catch broad errors.

Test the runner only against a temporary project root. Cover unchanged-present, unchanged-absent, modified, deleted, materialized, child-nonzero/unchanged, child-nonzero/changed, and signaled-child cases. The deliberate destructive fixture must never target the live sentinel.

## 5. Verify the migration and the invariant together

The implementation is complete only when:

- a bounded source scan finds no migrated test resolving `/.spec/orchestrator/state.md` through the live process working directory;
- every migrated file passes independently;
- the complete `hooks:verify` command preserves a present sentinel byte-for-byte and preserves absence;
- the complete `framework:verify` command preserves a present sentinel byte-for-byte and preserves absence;
- a temporary-root destructive fixture proves both guarded public commands fail on mutation;
- `hooks:typecheck` passes with the new helper and runner types.

# Risks

1. **A wrapper can accidentally recurse.** If a public script invokes itself, or if `framework:verify:core` calls public `hooks:verify`, the command graph becomes recursive or needlessly nested. The public/core naming and a package-script composition test should lock the intended graph. (`package.json`)
2. **Content-only comparison misses presence changes.** Empty, missing, and present-empty are different states. The snapshot must discriminate absence from a zero-byte file.
3. **A green-only comparison misses destructive red runs.** Cleanup bugs often accompany another failure. Comparison must execute after every child termination state, not only after exit code zero.
4. **Fixture isolation can silently reduce coverage.** Copying broad production trees into a temp root can create stale shadow implementations. Tests should import live modules and create only the data files those modules consume. Existing isolated tests demonstrate the temp-root pattern without redefining the production path resolver. (`.claude/hooks/infrastructure/paths.ts`; `.claude/hooks/tests/test-workspace-paths.ts`)
5. **Environment and cache order can leak the live root.** Assigning `CLAUDE_PROJECT_DIR` after the first `detectRepoRoot()` call is too late because repository and workspace roots are cached. Each migration must establish the root before path access and use the existing reset seam where workspace selection changes. (`.claude/hooks/infrastructure/paths.ts`)
6. **A hardened helper can still be misused if cleanup paths hold different handles.** The explicit `finally` path and any exit path must close over one shared completion state. Two independently created handles for one source would recreate ambiguous cleanup ownership.
7. **Detection must not become recovery.** Restoring the sentinel in the guard could hide future destructive behavior and allow a green command. The guard must compare and fail only.

# Simpler Alternative

The tempting smaller patch is to remove the `process.on('exit', ...)` callback in `test-phase-decomposition-rules.ts`, make missing backup a no-op in `restoreFile`, and place one snapshot check around `hooks:selftest`. It is not sufficient. It would leave tests writing through the live root-state lane, would not correctly clean up fixtures whose original file was absent, and would not cover the non-selftest portions of either public verification command. It also conflicts with the operator-locked full migration and two-entry-point outcome. (`.claude/hooks/tests/test-phase-decomposition-rules.ts`; `.claude/hooks/tests/harness/state-fixtures.ts`; `package.json`)

# Checklist

## Contract and inventory

- [ ] Reconfirm the 16-file migration inventory from the planning brief before edits.
- [ ] Classify each file by direct `process.cwd()` path construction, centralized path-helper use, environment mutation, cache-reset need, and production data dependencies.
- [ ] Record the exact assertions and diagnostics each file must preserve.

## Shared fixture primitive

- [ ] Define the strict typed backup-handle states and the single completion owner.
- [ ] Update `backupFile` and `restoreFile` without an absence-based delete inference.
- [ ] Make recorded-present backup loss a specific error containing source and backup paths.
- [ ] Add byte-oriented helper tests for present, absent, repeated, and failure cases.

## Test isolation migration

- [ ] Move all 16 files to temporary project roots.
- [ ] Set `CLAUDE_PROJECT_DIR` before path resolution in each file.
- [ ] Provide only required fixture data while importing live implementation modules.
- [ ] Reset workspace cache at scenario boundaries that change root state.
- [ ] Remove live-root backup files and duplicate local restore functions.
- [ ] Preserve every existing assertion and expected diagnostic.
- [ ] Run each migrated file directly before the aggregate suite.

## Phase-decomposition regression

- [ ] Replace the local restore implementation with the shared helper.
- [ ] Establish one normal cleanup owner.
- [ ] Exercise the historical `finally` plus exit-equivalent double-call sequence.
- [ ] Prove the second call is a no-op for both originally-present and originally-absent fixtures.

## Verification-boundary guard

- [ ] Implement one argument-vector sentinel-preservation runner.
- [ ] Compare both existence and exact bytes after every child termination state.
- [ ] Include command, exit status/signal, path, and before/after classification in preservation errors.
- [ ] Split `hooks:verify` into guarded public and internal core scripts.
- [ ] Split `framework:verify` into guarded public and internal core scripts.
- [ ] Ensure the framework core invokes the hook core exactly once.
- [ ] Add temporary-root guard fixtures for unchanged, modified, deleted, materialized, non-zero, and signal cases.

## Final verification

- [ ] Run the bounded live-path source scan.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify` with sentinel present and compare exact bytes.
- [ ] Run `bun run hooks:verify` with sentinel absent and confirm it remains absent.
- [ ] Run `bun run framework:verify` with sentinel present and compare exact bytes.
- [ ] Run `bun run framework:verify` with sentinel absent and confirm it remains absent.
- [ ] Run the destructive temporary-root fixture and confirm the public command fails.
- [ ] Confirm no backup artifact remains beside the live sentinel.

## Rebuttal Addendum

Claude and I agree on the central repair: migrate all 16 tests to temporary project roots, harden and retain the shared helper, and guard both public verification commands. Claude's concrete `test-workspace-state-scoping.ts` example strengthens the migration plan. In particular, `CLAUDE_PROJECT_DIR` must be set before the first in-process import or call that resolves the repository root, and `resetWorkspaceCache()` must not be treated as a way to switch roots because it deliberately leaves `cachedRepoRoot` and `cachedClaudeDir` intact. A test that needs a different root after resolution must use a separate process or retain one root and vary only fixture contents within it. (`.claude/hooks/tests/test-workspace-state-scoping.ts`; `.claude/hooks/infrastructure/paths.ts#detectRepoRoot`; `.claude/hooks/infrastructure/paths.ts#resetWorkspaceCache`)

I do not recommend Claude's deterministic `<backup>.absent` artifact. It fixes the immediate double-call sequence, but it creates a new cross-run ambiguity: an interrupted run can leave the absence marker behind, and a later run can then treat that stale artifact as proof that a newly pre-existing source was created by the test and may be deleted. The current helper accepts reusable caller-chosen paths and carries no operation identity, so a deterministic companion marker cannot prove which invocation created it. That moves the unsafe historical inference from "backup missing" to "marker present" instead of removing it. (`.claude/hooks/tests/harness/state-fixtures.ts#backupFile`; `.claude/hooks/tests/harness/state-fixtures.ts#restoreFile`)

The safer helper contract remains an explicit per-invocation typed handle returned by backup. It should discriminate `original-present` from `original-absent`, bind the exact source and backup used by that invocation, and carry completion so a repeated restore on the same handle is a no-op. A recorded-present backup that disappears before restoration must raise a path-rich error. Only a handle that recorded `original-absent` may authorize deletion of a file created during that same fixture operation. This satisfies the acceptance criterion without persistent provenance markers that can outlive their owning process.

Claude is right that retaining both `finally` cleanup and a synchronous `exit` hook can cover more termination paths, but they are safe only when both triggers share that one per-run handle. The live defect is not merely that restoration happens twice; it is that the second invocation has no durable knowledge that the first one completed. Replacing the private phase-decomposition implementation with the shared handle and making both triggers call the same idempotent restore operation is acceptable. Keeping two independent path-based restore decisions is not. (`.claude/hooks/tests/test-phase-decomposition-rules.ts#restoreRootState`)

I also agree with guarding both `hooks:verify` and `framework:verify`, but not with nesting the public guards. The current package scripts are `&&` chains, and `framework:verify` calls the public `hooks:verify` command as its first segment. An argument-vector runner cannot safely receive those shell expressions as one opaque command without reintroducing shell-string execution; extracting `hooks:verify:core` and `framework:verify:core` gives the runner a real child command and keeps one preservation lifecycle per public invocation. The framework core should call the hook core, while each public script wraps only its own core. This avoids duplicate child processes and duplicate diagnostics without reducing coverage. (`package.json#scripts`)

The reusable guard belongs under `.claude/hooks/scripts/`, with its destructive fixture under `.claude/hooks/tests/`. The indexed and live layout uses the former for hook maintenance scanners/verifiers and the latter for regression suites and their harness; placing a public verification runner in the tests directory would blur those existing roles. (`.claude/docs/reference-index.md#Hooks`; `.claude/hooks/scripts/`; `.claude/hooks/tests/`)

Synthesis should therefore adopt Claude's temp-root exemplar and root-cache warning, retain the shared dual-entry-point conclusion, and choose the typed per-run backup handle plus non-nested core/public script split. No operator decision remains: the disagreement is implementation shape, and the live contracts favor the version that carries operation identity and executes each guarded command once.

### Rebuttal Round 2

Claude's concessions on guard wiring resolve that fork. The public/core package-script split should stand, its composition regression should assert that both documented public names remain present, and the guard's destructive temporary-root regression should run through `hooks:selftest`. The live script graph supports all three refinements: `framework:verify` currently enters through public `hooks:verify`, while `hooks:selftest` is already the aggregate hook-regression lane. (`package.json#scripts`)

The proposed helper merge still does not resolve the core ambiguity. Claude describes the incident as two cleanup sites "sharing correctness through hidden in-memory state," but the live routines have no per-invocation state: `restoreFile(source, backup)` and the private `restoreRootState()` each decide solely from whether fixed filesystem paths exist. The `finally` and `exit` calls therefore share paths, not completion knowledge. A typed handle or equivalent per-run closure adds the missing fact; it does not repeat the current failure shape. (`.claude/hooks/tests/harness/state-fixtures.ts#restoreFile`; `.claude/hooks/tests/test-phase-decomposition-rules.ts#restoreRootState`)

Using artifact consumption as the sole completion witness is internally incompatible with Claude's adopted hard-error rule for a recorded-present original. After a successful present-original restore, the backup is intentionally consumed and no artifact remains. If the backup is lost before restoration, no artifact remains then too. A later call that sees "recorded present + no backup" cannot both no-op after successful completion and throw on premature backup loss unless it also carries an independent completed state. Treating absence as success swallows backup loss; treating it as failure makes the required repeat call fail. Adding a consumed tombstone would merely introduce another persistent marker whose provenance and cleanup must be managed.

The absent-original branch has the same provenance problem raised in round 1. A deterministic `<backup>.absent` file can outlive an interrupted invocation and later authorize deletion of a source that now legitimately exists. Claude's rebuttal does not supply an operation identity or a stale-artifact protocol, and the current helper contract lets callers reuse stable backup paths across runs. (`.claude/hooks/tests/harness/state-fixtures.ts#backupFile`; bounded adopting-file search under `.claude/hooks/tests/`) A unique per-run artifact could carry identity, but it would add a crash-recovery protocol that this issue neither requests nor can safely infer from abandoned files. The helper is a same-process test-fixture primitive; after the operator-locked migration, its destructive work is confined to temporary project roots.

There is also no requirement for independently reconstructed cleanup handles. The existing adopting pattern is one backup call followed by restoration in `finally`, and the bisected file is one backup followed by two restore triggers. The minimal contract is therefore for both triggers to close over the exact handle returned by that one backup operation. (`.claude/hooks/tests/harness/state-fixtures.ts#backupFile`; `.claude/hooks/tests/test-phase-decomposition-rules.ts:71-73,552-554`) If an exit hook remains, it and `finally` must call the same completed-aware operation. Whether completion is represented by a discriminated handle transition or a shared closure is an implementation detail; it must not be reconstructed from disk-path absence.

Claude is right that dropping the exit hook need not be mandatory. Keeping both synchronous triggers is acceptable when they share the same per-invocation completion owner, and the regression should exercise that exact two-call sequence. The exit hook's limited extra coverage does not justify adding persistent absence artifacts.

Round 2 therefore leaves one clear synthesis choice: adopt the agreed public/core guard split, public-name and selftest regressions, full temp-root migration, and a single per-invocation typed cleanup owner without deterministic absence markers. The disk-artifact merge should be rejected because it cannot distinguish successful consumption from premature loss and does not answer stale-marker provenance. No operator decision remains.

## Addendum Log

- 2026-07-17: Scaffold created at import.
- 2026-07-17: Added Codex's independent planning position after grounding the remaining invariant-placement fork in the live verification chain and fixture-root seams.
- 2026-07-17: Planning rebuttal round 1 accepted Claude's temp-root and root-cache findings, rejected persistent absence markers and nested public guards, and retained per-run typed state plus core/public script splits.
- 2026-07-17: Planning rebuttal round 2 accepted Claude's guard-composition refinements and rejected disk artifact consumption as a substitute for per-invocation completion state.
