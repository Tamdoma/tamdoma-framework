# Planning Brief

Seed: `issues/open/fixture-state-isolation.md`
Issue root: `issues/open/fixture-state-isolation/`
Status: Synthesized — awaiting approval to begin implementation planning.

## User Intent Snapshot

Requested change: Make the framework's verification suite non-destructive to root-owned runtime state, so no verification pass can delete the root activation sentinel.

Outcome sought: Running `bun run hooks:verify` or `bun run framework:verify` leaves `/.spec/orchestrator/state.md` byte-identical, enforced by an automated check rather than operator inspection.

Why this matters now: An operator ran the documented verification pass after a routine framework update; the suite silently deleted the root activation sentinel and reported `32 passed, 0 failed`. Every consumer who runs documented verification with an activated root loses the sentinel.

Constraints and exclusions: Do not remove the affected tests; do not gitignore/untrack the sentinel; do not make restore best-effort or swallow errors; consumer-local recovery is out of scope.

Decision trigger: Operator locked the repair shape in grill round 1 (full 16-file migration, sentinel-only invariant, hardened-and-kept helper). Consultant debate ran two rebuttal rounds and resolved the remaining forks; this brief records the merged decision.

## Observed Symptom

`bun run hooks:verify` deletes `/.spec/orchestrator/state.md` and exits `0`. Because `framework:verify` is defined as `bun run hooks:verify && ...` (`package.json` line 68), the canonical verification entry point named in `architecture.md` is destructive too. The deletion is silent: nothing in the output mentions the sentinel.

Bisected to `.claude/hooks/tests/test-phase-decomposition-rules.ts`, which reproduces it in isolation. The test is wired into `hooks:selftest` (`package.json` line 8), which `hooks:verify` composes (`package.json` line 78).

Mechanism (confirmed live at `test-phase-decomposition-rules.ts:40-73` and `:552-554`): the restore routine is registered twice — once as a `process.on('exit', restoreRootState)` handler (line 73) and once in the top-level `finally` block (line 554) — and is not idempotent:

```ts
function restoreRootState(): void {
  if (fs.existsSync(ROOT_STATE_BACKUP)) {
    fs.copyFileSync(ROOT_STATE_BACKUP, ROOT_STATE_PATH);
    fs.unlinkSync(ROOT_STATE_BACKUP);
  } else if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.rmSync(ROOT_STATE_PATH, { force: true });   // second call lands here
  }
  resetWorkspaceCache();
}
```

The `finally` call restores correctly and unlinks the backup. The `exit` handler then runs the same function again; with the backup consumed, control falls to the `else if`, which reads "no backup" as "there was no original state" and deletes the real sentinel. Assertions complete before the exit handler runs, so the suite reports success.

The identical shape exists in the shared harness helper `.claude/hooks/tests/harness/state-fixtures.ts` (`restoreFile`, lines 20-30), generalizing the fault to any adopting test. The deeper contract error: both routines decide solely from whether fixed filesystem paths exist — "no backup" is treated as proof that "no original existed", when it is equally the signature of a restore that already ran. The two states have opposite correct actions and the routine cannot tell them apart.

## Expected Behavior

Running any framework verification command leaves root-owned runtime state byte-identical. A test that needs a sentinel constructs one in an isolated fixture root and never mutates the live path. No destructive side effect can occur under a green result.

## Violated Framework Intent

`architecture.md` declares `/.spec/` "root-owned mutable runtime state" and names `/.spec/orchestrator/` the "root activation sentinel" (lines 16-17, 30). The test corpus is not the owner of root runtime state and must not write through that path. `architecture.md` line 163 further constrains fixture placement: "Verification fixtures live under `.claude/` or under tracked `.spec/` fixture paths" — the live sentinel is neither; tests are using the runtime-state lane as a fixture lane.

## Scope

- The non-idempotent `restoreRootState` in `.claude/hooks/tests/test-phase-decomposition-rules.ts` (double registration at lines 71-73 and 552-554).
- The identical shape in the shared helper `.claude/hooks/tests/harness/state-fixtures.ts` (`backupFile`/`restoreFile`).
- The 16 test files using live root state through backup/restore: `test-effective-phases`, `test-batch-prep-enforcement`, `test-blueprint-pack-refs`, `test-blueprint-call-refs`, `test-browser-packs-phase-field`, `test-handoff-schema-subroutine-contracts`, `test-manifest-enforcement-batch`, `test-parallel-tracker`, `test-parallel-with-phase-flow`, `test-producer-consumer-bindings`, `test-phase-decomposition-rules`, `test-phase-advancement`, `test-phase-actor`, `test-rule-pipeline-order`, `test-user-phase-gate`, `test-write-lane-reachability`.
- The verification chain that lets a destructive side effect pass green (`hooks:selftest` → `hooks:verify` → `framework:verify`), including the `package.json` script graph.

## Non-Goals

- Removing or weakening the affected tests' assertions.
- Gitignoring or untracking the sentinel.
- Best-effort/swallow-all restore behavior.
- Consumer-local sentinel recovery.
- Guarding non-sentinel `/.spec/` files with the invariant (operator-locked: sentinel-only; the migration, not the guard, protects the rest of `/.spec/`).

## Deliverables

- Hardened shared helper (`state-fixtures.ts`): typed per-invocation backup handle; restore can never delete a source it did not create; repeated restore on the same handle is a no-op; lost recorded-present backup is a hard error; kept after migration as defense-in-depth (operator-locked).
- Replacement of the private `backupRootState`/`restoreRootState` copy in `test-phase-decomposition-rules.ts` with the shared helper, with one per-invocation completion owner shared by all cleanup triggers.
- Migration of all 16 live-path test files onto the isolated temporary-root pattern (operator-locked: full migration in this issue).
- One reusable sentinel-preservation runner at `.claude/hooks/scripts/run-with-root-state-guard.ts`, wired via a public/core `package.json` script split so each public verification command runs under exactly one guard lifecycle.
- Guard regression test under `.claude/hooks/tests/` wired into `hooks:selftest`, plus a package-script composition test locking the script graph and the public names.

## Inputs Reviewed

- Seed report `issues/open/fixture-state-isolation.md` (imported; recorded as `seed_path` in `state.yaml`).
- `.claude/docs/reference-index.md` (partial: Skills rows, hooks/test rows, `.claude/hooks/scripts/` role row via targeted search).
- `.claude/docs/architecture.md` (ownership model, fixture-placement rule).
- `package.json` (`hooks:selftest`, `hooks:verify`, `framework:verify` composition).
- `.claude/hooks/tests/test-phase-decomposition-rules.ts`, `.claude/hooks/tests/harness/state-fixtures.ts` (live mechanism).
- `.claude/hooks/infrastructure/paths.ts` (`detectRepoRoot`, `resetWorkspaceCache` seams).
- `.claude/hooks/tests/test-workspace-state-scoping.ts`, `test-workspace-paths.ts`, `test-shared-deliverables.ts` (proven temp-root pattern).
- Both consultant positions and both rebuttal addendums through round 2 (`planning/claude.md`, `planning/codex.md`).

## Findings

- The double-registration + non-idempotent-restore mechanism is exactly as the seed describes; line numbers confirmed live.
- The shared helper `restoreFile` carries the same delete-on-missing-backup branch, so the fault is a reusable pattern, not one bad test.
- The isolation seam is already proven in-corpus: `test-workspace-state-scoping.ts` sets `CLAUDE_PROJECT_DIR` to a `mkdtempSync` root before the paths module resolves, copies only needed fixture subtrees, forwards the env to child processes, and cleans up only the temp root.
- Migration trap: `detectRepoRoot()` honors `CLAUDE_PROJECT_DIR` first and caches; `resetWorkspaceCache()` deliberately leaves `cachedRepoRoot`/`cachedClaudeDir` intact (`paths.ts:39-45`, `:406-412`). The env must be set before the first in-process root resolution; a test that needs a different root afterward must use a separate process.
- The current `package.json` scripts are `&&` chains and `framework:verify` enters through public `hooks:verify`; an argument-vector guard cannot wrap those shell expressions without a script split.
- `.claude/hooks/scripts/` holds maintenance/verification scripts that gate `framework:verify` (e.g. `scan-skill-shape.ts`); `.claude/hooks/tests/` holds regression suites and their harness — an existing script/test pairing (`scan-section-shape-alignment.ts` / `test-scan-section-shape-alignment.ts`) models the guard's placement.

## Judge Synthesis

Both consultants independently converged on the same architecture: full 16-file migration onto the `CLAUDE_PROJECT_DIR` temp-root seam, helper hardened and kept, the bisected test moved onto the shared helper, and a detection-only preservation invariant at both public verification entry points. Two rebuttal rounds resolved the mechanical forks:

**Guard wiring — Codex's public/core split, conceded by Claude in round 1.** Wrapping the existing chains at both entry points (Claude's initial proposal) would double-snapshot every `framework:verify` run and double-report a hooks-segment violation. The split (`hooks:verify` = guard over `hooks:verify:core`; `framework:verify` = guard over `framework:verify:core`; framework core calls hook core) yields exactly one guard lifecycle per invocation, keeps both documented public names stable, and gives the argument-vector runner a real child command. A composition regression locks the graph and asserts both public names survive.

**Guard placement — Codex, conceded by Claude in round 2.** The runner is a public verification surface, not a regression test: it lives in `.claude/hooks/scripts/`, matching the existing scanner/verifier role of that folder, while its regression test lives under `.claude/hooks/tests/` wired into `hooks:selftest` (Claude's contribution), matching the existing script/test pairing.

**Helper completion design — Codex's typed per-invocation handle, no disk absence markers.** Claude proposed a `<backup>.absent` disk artifact whose consumption doubles as the run-once witness; Codex's round-2 rebuttal lands two decisive points. First, artifact-consumption-as-completion is internally incompatible with the agreed hard-error-on-lost-backup rule: after a successful present-original restore the backup is legitimately gone, and after a premature backup loss it is also gone — a second call cannot distinguish "no-op, already done" from "error, backup lost" without independent completion state, so the artifact cannot be the sole witness without either swallowing backup loss or adding a tombstone marker (more persistent state to manage). Second, the incident's live routines are stateless path checks — the two cleanup triggers shared paths, not hidden in-memory state — so a per-invocation typed handle adds the missing completion fact rather than repeating the failure shape. The judged contract: `backupFile` returns a typed handle discriminating `original-present`/`original-absent` with completion state; both cleanup triggers must close over that one handle; repeated restore on a completed handle is a no-op; a recorded-present backup missing before restoration is a path-rich hard error; only an `original-absent` handle authorizes deleting the fixture-created source. One surviving element of Claude's design is adopted as a precondition, not a witness: `backupFile` hard-errors when a backup artifact already exists at its target path, since pre-existing residue is unambiguous evidence of a prior interrupted or double-invoked operation that a fresh invocation must not silently overwrite (Codex's design would otherwise capture possibly-mutated bytes as the new "original").

**Cleanup ownership — merged.** One explicit `finally` owner is the normal path; retaining the `exit` hook is permitted, not required, and only when both triggers call the same completed-aware handle. The regression must exercise the exact historical two-call sequence.

**Guard rigor — Codex's matrix, endorsed by Claude.** Discriminated snapshot (absent vs present-with-bytes, absent distinguished from zero-byte); compare after every child termination state including non-zero and signal; argv spawn, streamed output; preserve child exit status when state is unchanged; distinct preservation failure reporting both facts when child failure and violation co-occur; detection only — never restore or delete.

No fork remains that needs an operator call.

## Decision

1. Harden `backupFile`/`restoreFile` in `.claude/hooks/tests/harness/state-fixtures.ts` around a typed per-invocation backup handle (`original-present` / `original-absent` / completed), with hard errors on lost recorded-present backups and on pre-existing backup artifacts at backup time. No deterministic absence markers.
2. Replace the private restore implementation in `test-phase-decomposition-rules.ts` with the shared helper; all cleanup triggers share the one handle returned by the single backup call.
3. Migrate all 16 live-path test files onto the `CLAUDE_PROJECT_DIR` + `mkdtempSync` temp-root pattern, template `test-workspace-state-scoping.ts`, env set before first hooks import, behavior-preserving.
4. Add `.claude/hooks/scripts/run-with-root-state-guard.ts` (detection-only, argv-spawned, full termination-state matrix) and split `package.json` into guarded public `hooks:verify`/`framework:verify` over internal `hooks:verify:core`/`framework:verify:core`, framework core calling hook core once.
5. Wire the guard's destructive temp-root regression and the script-graph composition test into `hooks:selftest`.

## Detailed Checklist

### Workstream A: Shared fixture primitive (root-cause containment)

- [ ] Define the typed backup-handle union (`original-present` with backup path, `original-absent`, completion state) in `.claude/hooks/tests/harness/state-fixtures.ts`.
- [ ] `backupFile`: hard-error with source and backup paths when a backup artifact already exists at the target path; record original existence explicitly at backup time.
- [ ] `restoreFile`: accept the handle; `present` restores exact bytes then removes the backup; `absent` removes only the fixture-created source; completed handle is an unconditional no-op; missing recorded-present backup is a path-rich hard error.
- [ ] Propagate copy/unlink/removal errors with source and backup paths; no swallow-all handling.
- [ ] Helper tests: byte-exact present-original restore, absent-original cleanup, repeated restore no-op (both original states), missing recorded backup error, pre-existing backup artifact error, non-UTF-8 bytes, absent vs zero-byte discrimination.

### Workstream B: Phase-decomposition regression

- [ ] Replace `backupRootState`/`restoreRootState` in `test-phase-decomposition-rules.ts` with the shared helper.
- [ ] Establish one `finally` cleanup owner; if the `exit` hook is retained, both triggers call the same completed-aware handle.
- [ ] Regression exercises the historical `finally` + exit-equivalent double-call sequence and proves the second call is a no-op for both original states.

### Workstream C: Fixture-lane isolation (full migration, operator-locked)

- [ ] Inventory all 16 files: root-resolution mechanism, mutated paths, live `.claude/` subtrees read, env mutation, cache-reset needs, assertions/diagnostics to preserve.
- [ ] Migrate each onto the temp-root pattern: `mkdtempSync` root, `CLAUDE_PROJECT_DIR` set before the first in-process root resolution, minimal fixture subtrees copied, live production modules imported (never copied), env forwarded to spawned children, `resetWorkspaceCache()` at scenario boundaries, env restored and only the temp root deleted in cleanup.
- [ ] Remove live-root backup paths, cwd-derived `ROOT_STATE_PATH` values, and file-local restore implementations.
- [ ] Behavior preservation: every existing assertion, scenario order, and expected diagnostic unchanged in intent.
- [ ] Run each migrated file directly before the aggregate suite.
- [ ] Bounded source scan confirms no migrated test resolves `/.spec/orchestrator/state.md` through the live process working directory.

### Workstream D: Verification-boundary guard

- [ ] Implement `.claude/hooks/scripts/run-with-root-state-guard.ts`: discriminated sentinel snapshot (absent vs exact bytes), argv child spawn, streamed output, compare after every termination state (zero, non-zero, signal), preserve child status when unchanged, distinct dual-fact diagnostic when child failure and preservation violation co-occur, never restore or delete.
- [ ] Split scripts in `package.json`: `hooks:verify:core` (current hook chain), `hooks:verify` (guard over hook core), `framework:verify:core` (current framework chain entering via `hooks:verify:core`), `framework:verify` (guard over framework core); framework core calls hook core exactly once.
- [ ] Composition regression locks the script graph (no nesting, no recursion) and asserts both documented public names exist.
- [ ] Guard regression test under `.claude/hooks/tests/`, wired into `hooks:selftest`, running only against a temporary project root: unchanged-present, unchanged-absent, modified, deleted, materialized, child-nonzero/unchanged, child-nonzero/changed, signaled-child cases; the destructive fixture never targets the live sentinel.

### Verification and regression

- [ ] `bun run hooks:typecheck` clean with the new helper, handle types, and runner.
- [ ] `bun run hooks:verify` with sentinel present: exits 0, sentinel byte-identical; with sentinel absent: exits 0, none materialized.
- [ ] `bun run framework:verify` with sentinel present: exits 0, sentinel byte-identical; with sentinel absent: exits 0, none materialized.
- [ ] Deliberately destructive temp-root fixture fails both guarded public commands.
- [ ] No backup artifact remains beside the live sentinel after any run.

## Acceptance Criteria

- [ ] Running the documented verification entry points leaves `/.spec/orchestrator/state.md` byte-identical, verified by an automated check rather than inspection.
- [ ] Invoking the restore routine twice in succession is a no-op and never deletes the source.
- [ ] No test resolves the live root activation sentinel from the process working directory as a fixture surface.
- [ ] The shared fixture helper cannot delete a source file it did not create, and a lost recorded-present backup is a hard error, not a silent branch.
- [ ] A deliberately destructive test fails the suite instead of passing it.

## Constraints And Exclusions

- Do not "fix" this by removing the affected tests; the assertions are valid and the coverage is wanted. The fault is the fixture lane, not the test intent.
- Do not resolve it by gitignoring or untracking the sentinel. Recoverability is not the issue; destruction under a green result is.
- Do not make restore best-effort or wrap it in a swallow-all handler. That converts a loud fault into a silent one.
- The guard is detection-only: it never restores or deletes the sentinel.
- Consumer-local recovery (restoring the sentinel from version control) is out of scope.
- Operator-locked from grill round 1: full 16-file migration in this issue; sentinel-only invariant coverage; helper hardened and kept as defense-in-depth.

## Done Means

An operator can run every documented verification command against an activated root and the root activation sentinel survives byte-identical, with an automated check standing guard so a future destructive test cannot report green.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map for hooks/test-corpus surfaces and the `.claude/hooks/scripts/` vs `.claude/hooks/tests/` role split (partial reads: Skills section + targeted hooks rows).
- `.claude/docs/architecture.md` - `/.spec/` ownership model, "root activation sentinel" vocabulary, fixture-placement rule, `framework:verify` entry point.
- `package.json` - composition of `hooks:selftest`, `hooks:verify`, and `framework:verify`; wiring surface for the public/core split.
- `.claude/hooks/tests/test-phase-decomposition-rules.ts` - live non-idempotent restore + double registration mechanism.
- `.claude/hooks/tests/harness/state-fixtures.ts` - shared helper carrying the same delete-on-missing-backup shape.
- `.claude/hooks/infrastructure/paths.ts` - `detectRepoRoot` env-first resolution and caching; `resetWorkspaceCache` root-cache retention.
- `.claude/hooks/tests/test-workspace-state-scoping.ts` - migration template for the temp-root pattern.
- `.claude/hooks/scripts/` - placement precedent for the preservation runner.

## Doc/Code Tensions

- `architecture.md` names `bun run framework:verify` the main verification entry point and declares `/.spec/` root-owned runtime state (confirmed live at lines 16-17, 30). The live composition of that command (`package.json` line 68 → `hooks:verify` line 78 → `hooks:selftest` line 8) deletes root-owned runtime state. The doc's ownership boundary and the command's behavior contradict — this contradiction is the issue.
- `architecture.md` line 163 restricts verification fixtures to `.claude/` or tracked `.spec/` fixture paths. Sixteen hook test files use the live root activation sentinel as a fixture surface via backup/restore, which is neither — confirmed diverged.
- Terminology resolved against `architecture.md`: the deleted artifact is the **root activation sentinel**, not "the project state file". Seed already used the resolved term; carried forward.
- Seed-asserted contracts all resolved to live surfaces; no dangling anchor was found during import re-resolution.

## Addendum Log

- 2026-07-17: Imported from portable seed `issues/open/fixture-state-isolation.md`; all seed anchors re-resolved against live surfaces during materialization.
- 2026-07-17: Planning grill round 1 — operator locked full 16-file migration, sentinel-only invariant coverage, hardened-and-kept helper; invariant placement left as the consultant fork.
- 2026-07-17: Planning synthesis — merged both positions and two rebuttal rounds; adopted the public/core guard split, `.claude/hooks/scripts/` runner placement, typed per-invocation backup handle without disk absence markers, backup-time stale-artifact hard error, and selftest wiring for the guard regression. No operator fork remains.
