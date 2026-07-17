# Position

Implement the approved planning decision as four ordered layers: make the shared backup primitive completion-aware, move every named test into a temporary project root, add the detection-only sentinel guard, then expose that guard through the public/core script split. This order contains the known delete-on-second-restore bug before touching sixteen callers, keeps the guard independently testable before it becomes a public gate, and avoids a half-wired state in which `hooks:verify` protects one entry path while `framework:verify` accidentally nests a second guard. The current helper and the bisected test both infer original ownership from backup-path existence, and the bisected test invokes its restore routine from both `finally` and `exit`; those are the exact mechanics the first layer must remove. (`.claude/hooks/tests/harness/state-fixtures.ts`; `.claude/hooks/tests/test-phase-decomposition-rules.ts`)

The implementation should preserve the planning decision's narrow ownership boundary: migrated tests may create and destroy state only below their own temporary root, while the public guard snapshots only `.spec/orchestrator/state.md` and reports drift without repairing it. The framework docs identify `.spec/` as root-owned mutable project state and `.spec/orchestrator/` as the root activation sentinel, so neither the helper nor the guard should generalize into a repository rollback mechanism. (`.claude/docs/architecture.md#Core Layout`; `.claude/docs/llm-context.md#Three Zones`)

# Recommended Direction

## 1. Make one closure own each backup lifecycle

Keep `backupFile` and `restoreFile`, but change their contract from two stateless path operations into one per-invocation handle:

- `backupFile(source, backup)` first rejects a pre-existing backup path, records whether `source` was present, copies present bytes, and returns an opaque typed handle.
- The handle closes over a private discriminated state such as `original-present`, `original-absent`, or `completed`; `restoreFile(handle)` invokes the handle's restore operation instead of accepting source and backup paths again.
- The state transition to `completed` occurs only after all required filesystem work succeeds. A failed copy, unlink, or removal therefore remains loud and retryable instead of becoming success-shaped.
- `original-present` requires the recorded backup to exist, restores it byte-for-byte, removes the backup, and then completes. A missing recorded backup throws an error naming both paths.
- `original-absent` alone authorizes removal of the fixture-created source, then completes.
- `completed` returns without filesystem inspection, so the second call cannot reinterpret a consumed backup as evidence that no original existed.

A closure-owned private union fits the repository's functional style better than mutating a caller-visible handle object, while still giving both cleanup triggers the exact same completion owner. It also avoids disk absence markers, which would create another persistent artifact whose staleness and provenance need management. The existing helper has no completion fact and deletes `source` whenever `backup` is absent, so this is a contract replacement rather than a defensive branch added around the old behavior. (`.claude/hooks/tests/harness/state-fixtures.ts#backupFile`; `.claude/hooks/tests/harness/state-fixtures.ts#restoreFile`)

Add a focused `.claude/hooks/tests/test-state-fixtures.ts` regression covering present bytes, absent source, zero-byte source, non-UTF-8 bytes, repeated restore for both original states, a missing recorded-present backup, and a pre-existing backup artifact. Wire it into `hooks:selftest`. The shared mini-harness and assertion helpers already establish the test-file execution and reporting conventions, so the new regression should reuse them. (`.claude/hooks/tests/harness/test-harness.ts#test`; `.claude/hooks/tests/harness/asserts.ts`)

Do not claim that the existing `hooks:typecheck` command proves the new helper contract: `tsconfig.hooks.json` excludes `.claude/**/tests/**`, and `tsconfig.tests.json` explicitly disables strictness. Add one narrowly scoped strict no-emit compile command for `state-fixtures.ts` and `test-state-fixtures.ts`, and compose it into `hooks:verify:core`; do not broaden strict checking across the legacy test corpus in this issue. (`tsconfig.hooks.json`; `tsconfig.tests.json`; `package.json#scripts`)

## 2. Migrate the sixteen files without changing what they assert

For every file named in `planning/plan.md`, derive a source-repository path from `__dirname`, create a unique `mkdtempSync` project root, set `CLAUDE_PROJECT_DIR` before loading any path-dependent hook module, copy only the `.claude/` fixture subtrees that the test reads, and resolve every mutable `.spec/`, synthetic workspace, skill, and hook-state path below the temporary root. The proven scoping test already uses this sequence: environment first, minimal fixture copies second, live modules required afterward, child processes receive the same environment, and cleanup removes only the temporary root. (`.claude/hooks/tests/test-workspace-state-scoping.ts`)

Static imports of path-dependent production modules must become typed `require` calls after temporary-root setup; type-only imports and imports of the pure test harness may remain static. This is necessary because `detectRepoRoot()` honors `CLAUDE_PROJECT_DIR` only before caching, and `resetWorkspaceCache()` intentionally leaves `cachedRepoRoot` and `cachedClaudeDir` unchanged. (`.claude/hooks/infrastructure/paths.ts#detectRepoRoot`; `.claude/hooks/infrastructure/paths.ts#resetWorkspaceCache`)

Use three migration cohorts so each failure has a small search area:

1. Direct state writers: `test-phase-decomposition-rules`, `test-phase-advancement`, `test-parallel-with-phase-flow`, `test-parallel-tracker`, `test-user-phase-gate`, and `test-rule-pipeline-order`.
2. Synthetic workspace/package tests: `test-blueprint-pack-refs`, `test-blueprint-call-refs`, `test-browser-packs-phase-field`, `test-manifest-enforcement-batch`, `test-phase-actor`, and `test-producer-consumer-bindings`.
3. Mixed production-scan and contract tests: `test-effective-phases`, `test-batch-prep-enforcement`, `test-handoff-schema-subroutine-contracts`, and `test-write-lane-reachability`.

For tests that combine synthetic mutations with a production inventory scan, copy the inventory subtree needed by the scan into the temporary project root and let the live production module scan that copy. Do not resolve the live root once and then attempt to switch the cached module to a fixture root. The adopting files currently resolve mutable root, workspace, `.claude/workspaces`, and hook-state paths from `process.cwd()` or `repoRoot()`, while the live paths module caches the first repository root it resolves. (`.claude/hooks/tests/test-effective-phases.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`; `.claude/hooks/tests/test-blueprint-call-refs.ts`; `.claude/hooks/tests/test-browser-packs-phase-field.ts`; `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`; `.claude/hooks/tests/test-manifest-enforcement-batch.ts`; `.claude/hooks/tests/test-producer-consumer-bindings.ts`; `.claude/hooks/tests/test-phase-actor.ts`; `.claude/hooks/infrastructure/paths.ts#detectRepoRoot`)

In `test-phase-decomposition-rules.ts`, replace the private backup/restore pair with one shared handle. Prefer one normal `finally` owner. If the exit hook remains to preserve the historical shape, both callbacks must close over the same handle, and the test must explicitly invoke the two-call sequence for present-original and absent-original fixtures before process exit. The current file registers the same path-inference routine in both places, which is why the green test later deletes the sentinel. (`.claude/hooks/tests/test-phase-decomposition-rules.ts#backupRootState`; `.claude/hooks/tests/test-phase-decomposition-rules.ts#restoreRootState`)

Run each migrated file directly immediately after its edit, then run a bounded scan over exactly the sixteen files for live-root `process.cwd()` state paths, backup suffixes, file-local restore routines, and child environments that omit `CLAUDE_PROJECT_DIR`. This proves migration completion without turning the task into a broad hook-corpus refactor.

## 3. Build the guard as a small executable boundary

Implement `.claude/hooks/scripts/run-with-root-state-guard.ts` around two private discriminated unions:

- sentinel snapshot: `absent` or `present` with raw bytes;
- child outcome: exited with a code or terminated with a signal/error fact.

Require a non-empty argv after a `--` separator and pass that vector directly to `Bun.spawn`; never join it into a shell command. Inherit stdin/stdout/stderr so existing verification output remains visible. Resolve the sentinel through the repository-root path primitive, but preserve the caller's current working directory for the child so `CLAUDE_PROJECT_DIR=<temporary-root>` can guard an isolated sentinel while `bun run ...` still resolves this repository's package scripts. `detectRepoRoot()` already provides the environment-first repository-root contract. (`.claude/hooks/infrastructure/paths.ts#detectRepoRoot`; `node_modules/bun-types/bun.d.ts#Subprocess`)

After every completed child outcome, compare snapshot kind and bytes before selecting the wrapper result:

- unchanged state returns the child's numeric exit status;
- absent-to-present, present-to-absent, or byte change prints one preservation violation and exits non-zero;
- child failure plus state drift prints both facts in one diagnostic;
- no branch restores, removes, or rewrites the sentinel.

The guard regression should invoke the runner directly against a temporary project root and cover unchanged-present, unchanged-absent, modified, deleted, materialized, zero-byte discrimination, child-nonzero unchanged, child-nonzero changed, and signaled child. Bun exposes both `exited` and `signalCode`, so the runner can compare state after a signaled termination rather than losing that case in a shell wrapper. (`node_modules/bun-types/bun.d.ts#Subprocess`)

## 4. Wire one guard lifecycle per public command

Make the package graph explicit:

- `hooks:verify:core` contains the current hook verification chain plus the focused strict fixture-helper check.
- `hooks:verify` runs the guard with argv `bun run hooks:verify:core`.
- `framework:verify:core` contains the current framework chain but enters through `bun run hooks:verify:core`.
- `framework:verify` runs the guard with argv `bun run framework:verify:core`.

This preserves both documented public names and ensures a framework run takes one outer snapshot rather than nesting the hook guard. The current graph has `framework:verify` call public `hooks:verify`, while both scripts are shell chains, so the split is required before an argv runner can own either whole chain. (`package.json#scripts`; `.claude/docs/architecture.md#Verification`)

Add one composition regression under `.claude/hooks/tests/` that parses `package.json` and asserts: both public names exist; both core names exist; each public script calls the guard exactly once; public scripts call only their matching core; framework core calls `hooks:verify:core` and not public `hooks:verify`; and no core script calls a public wrapper. Wire this regression and the direct guard regression into `hooks:selftest`, whose current package script is the aggregate hook regression lane. (`package.json#scripts`; `.claude/docs/reference-index.md` rows for `.claude/hooks/scripts/`, `.claude/hooks/tests/`, and `package.json`)

# Risks

1. **Critical — import order can silently keep tests on the live root.** Assigning `CLAUDE_PROJECT_DIR` after a static import is too late because root detection is cached and `resetWorkspaceCache()` does not clear that cache. The smallest fix is typed late loading of path-dependent modules after fixture setup, verified by a direct per-file run and the bounded source scan. (`.claude/hooks/infrastructure/paths.ts#detectRepoRoot`; `.claude/hooks/infrastructure/paths.ts#resetWorkspaceCache`)
2. **High — production inventory assertions can be weakened accidentally.** Several tests both create synthetic workspaces and scan real framework inventories. Copy the required inventory into the fixture root and keep the production scan assertion; do not replace it with only synthetic cases. (`.claude/hooks/tests/test-blueprint-pack-refs.ts`; `.claude/hooks/tests/test-blueprint-call-refs.ts`; `.claude/hooks/tests/test-producer-consumer-bindings.ts`)
3. **High — marking a handle complete before unlink/removal succeeds hides residue.** Transition to `completed` only after all required filesystem operations return successfully; allow native failures to remain failures with source and backup paths in the message. (`.claude/hooks/tests/harness/state-fixtures.ts`)
4. **High — wrapper recursion or double guarding can make diagnostics misleading.** Lock the package graph structurally and require framework core to call hook core, never the public wrapper. (`package.json#scripts`)
5. **Medium — a text snapshot conflates binary and zero-byte cases.** Read raw bytes and keep absence as a separate discriminant. (`.claude/docs/architecture.md#Ownership Model`)
6. **Medium — legacy test type configuration can give false confidence.** The existing strict hook config excludes tests and the test config is non-strict; use a focused strict compile check rather than changing the whole test corpus in this issue. (`tsconfig.hooks.json`; `tsconfig.tests.json`)

# Simpler Alternative

The smallest safe implementation still needs all four layers because the operator locked the full migration, helper hardening, and public invariant. Within that scope, keep the migration local: do not add a general fixture framework, a persistent recovery journal, or a generic filesystem transaction abstraction. Reuse the current harness and assertions, add only the focused helper and guard regression files, and keep temporary-root setup file-local unless two or more migrated files share an identical setup function without flags or file-specific branching. The bounded harness inventory contains no existing temporary-project-root primitive, while `test-workspace-state-scoping.ts` provides the proven local pattern. (`.claude/hooks/tests/harness/`; `.claude/hooks/tests/test-workspace-state-scoping.ts`)

# Checklist

- [ ] Replace path-pair restore with a typed closure-owned handle and private present/absent/completed union.
- [ ] Reject pre-existing backup artifacts before reading source ownership.
- [ ] Add strict focused helper regressions and wire them into hook verification.
- [ ] Replace the phase-decomposition private routine and exercise the exact two-call failure sequence.
- [ ] Migrate all sixteen named files in three cohorts, running each file directly after editing.
- [ ] Ensure temporary-root environment setup precedes every path-dependent module load.
- [ ] Preserve production inventory scans by copying only their required source subtrees.
- [ ] Remove live-root backup files and file-local restore routines from the sixteen-file set.
- [ ] Add the argv-based detection-only guard and its full child/sentinel outcome matrix.
- [ ] Add the public/core package split with exactly one guard lifecycle per public invocation.
- [ ] Add and wire the package-script composition regression.
- [ ] Run the bounded migration scan, `bun run hooks:typecheck`, the focused strict helper check, all direct regressions, `bun run hooks:verify`, and `bun run framework:verify`.
- [ ] Verify both public commands with a present binary sentinel and an absent sentinel, then confirm no backup artifact remains beside the live sentinel.
- [ ] Verify a destructive temporary-root child cannot report green through either public wrapper.

## Rebuttal Addendum

Claude's position strengthens the execution brief in three places. First, the helper signature change and its five current importers should move in one atomic edit; the bounded live search confirms exactly those five test importers. (`.claude/hooks/tests/harness/state-fixtures.ts`; `.claude/hooks/tests/test-write-lane-reachability.ts`; `.claude/hooks/tests/test-user-phase-gate.ts`; `.claude/hooks/tests/test-phase-actor.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`; `.claude/hooks/tests/test-browser-packs-phase-field.ts`) Second, the signaled-child regression should assert the guard's portable observable contract rather than a POSIX-only signal name. Third, checksum regeneration is a genuine omitted closeout step: the hook README requires it after hook changes, and the generator hashes hook TypeScript outside `scripts/`, including the changed helper and tests. Run it once after all hook edits so the timestamped manifest reflects the final tree, not after every intermediate slice. (`.claude/hooks/README.md#Adding New Hooks`; `.claude/hooks/scripts/generate-checksums.ts#getTsFiles`; `.claude/hooks/checksums.json`)

Four material corrections remain:

1. **Critical - do not run the aggregate selftest at the end of Claude's first slice.** `hooks:selftest` currently includes `test-phase-decomposition-rules.ts`, whose live routine still restores in `finally` and again on `exit`; running that aggregate before slice 2 repeats the exact destructive incident. The first safe unit of work must combine the helper/API update, the five importer updates, and the bisected file's temp-root migration, with focused helper and direct bisected-file runs before the first aggregate selftest. (`package.json#scripts`; `.claude/hooks/tests/test-phase-decomposition-rules.ts#restoreRootState`)
2. **High - `hooks:typecheck` is not a proof for the helper or migrated tests.** The strict hook config excludes every `.claude/**/tests/**` file, while the test config disables `strict` and `noImplicitAny`. Claude's per-slice green claim therefore needs the focused strict no-emit check from my position; ordinary `hooks:typecheck` remains useful for the new guard under `scripts/`, but it cannot replace that focused check. (`tsconfig.hooks.json`; `tsconfig.tests.json`; `package.json#scripts`)
3. **High - merging the bisected file's isolation and helper edits is sound, but moving the historical proof solely into a generic helper test drops an inherited deliverable.** The approved decision requires `test-phase-decomposition-rules.ts` to replace its private pair with the shared handle and requires all cleanup triggers to share that handle. The implementation may make isolation and adoption one edit, but omitting adoption altogether would revise `planning/plan.md` Decision 2 rather than execute it. Keep the real adopting path plus the focused helper matrix, and exercise the two-call sequence against temporary paths.
4. **Medium - late-load only modules that can observe the project root.** The proven temp-root test keeps standard-library and harness imports static, sets `CLAUDE_PROJECT_DIR`, and then requires path-dependent hook modules. Requiring every hook-related import uniformly is broader and less type-safe than the live seam demands; type-only and root-independent test helpers can remain static. (`.claude/hooks/tests/test-workspace-state-scoping.ts`; `.claude/hooks/infrastructure/paths.ts#detectRepoRoot`; `.claude/hooks/infrastructure/paths.ts#resetWorkspaceCache`)

One representation detail should also remain explicit in synthesis: Claude's phrase "mutable completion state" is acceptable only as closure-private lifecycle state, not mutation of a caller-visible handle object. The current helper exposes stateless path functions, and the replacement needs one opaque completion owner shared by both callbacks without making caller input mutable. (`.claude/hooks/tests/harness/state-fixtures.ts#backupFile`; `.claude/hooks/tests/harness/state-fixtures.ts#restoreFile`)

## Addendum Log

- 2026-07-17: Wrote Codex's independent implementation position from the approved planning decision and current hook/test infrastructure.
- 2026-07-17: Added implementation rebuttal round 1 against Claude's independent position, accepting checksum and portability additions while correcting unsafe slice verification and preserved-contract gaps.
