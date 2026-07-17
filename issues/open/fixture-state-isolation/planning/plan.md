# Planning Brief

Seed: `issues/open/fixture-state-isolation.md`
Issue root: `issues/open/fixture-state-isolation/`

## User Intent Snapshot

Requested change: Make the framework's verification suite non-destructive to root-owned runtime state, so no verification pass can delete the root activation sentinel.

Outcome sought: Running `bun run hooks:verify` or `bun run framework:verify` leaves `/.spec/orchestrator/state.md` byte-identical, enforced by an automated check rather than operator inspection.

Why this matters now: An operator ran the documented verification pass after a routine framework update; the suite silently deleted the root activation sentinel and reported `32 passed, 0 failed`. Every consumer who runs documented verification with an activated root loses the sentinel.

Constraints and exclusions: Do not remove the affected tests; do not gitignore/untrack the sentinel; do not make restore best-effort or swallow errors; consumer-local recovery is out of scope.

Decision trigger: Operator has locked the repair shape — full isolation migration of all 16 backup/restore test files plus a hardened-and-kept shared helper plus a sentinel-only non-destruction invariant, all in this issue. Planning still settles where the invariant lives in the verification chain.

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

The identical shape exists in the shared harness helper `.claude/hooks/tests/harness/state-fixtures.ts` (`restoreFile`, lines 20-30), generalizing the fault to any adopting test.

## Expected Behavior

Running any framework verification command leaves root-owned runtime state byte-identical. A test that needs a sentinel constructs one in an isolated fixture root and never mutates the live path. No destructive side effect can occur under a green result.

## Violated Framework Intent

`architecture.md` declares `/.spec/` "root-owned mutable runtime state" and names `/.spec/orchestrator/` the "root activation sentinel" (lines 16-17, 30). The test corpus is not the owner of root runtime state and must not write through that path. `architecture.md` line 163 further constrains fixture placement: "Verification fixtures live under `.claude/` or under tracked `.spec/` fixture paths" — the live sentinel is neither; tests are using the runtime-state lane as a fixture lane.

## Broken Systemic Contract

The fixture lane and the runtime-state lane are the same filesystem path. The corpus already owns the correct pattern — a substantial share of hook tests build an isolated temporary root and assert against that. A minority instead resolve the live sentinel from the process working directory and mutate it in place, relying on backup/restore.

The deeper contract error is the restore routine's inference: "no backup exists" is treated as proof that "no original state existed". It is equally the signature of a restore that already ran. Encoding an unprovable historical claim as a delete condition means the routine cannot distinguish "nothing to protect" from "already protected" — and the two have opposite correct actions.

## Scope

- The non-idempotent `restoreRootState` in `.claude/hooks/tests/test-phase-decomposition-rules.ts` (double registration at lines 71-73 and 552-554).
- The identical shape in the shared helper `.claude/hooks/tests/harness/state-fixtures.ts` (`restoreFile`).
- The population of hook tests touching live root state through backup/restore: 16 test files reference `restoreFile`/`backupFile`/`ROOT_STATE_PATH` (grep count, materialization pass): `test-effective-phases`, `test-batch-prep-enforcement`, `test-blueprint-pack-refs`, `test-blueprint-call-refs`, `test-browser-packs-phase-field`, `test-handoff-schema-subroutine-contracts`, `test-manifest-enforcement-batch`, `test-parallel-tracker`, `test-parallel-with-phase-flow`, `test-producer-consumer-bindings`, `test-phase-decomposition-rules`, `test-phase-advancement`, `test-phase-actor`, `test-rule-pipeline-order`, `test-user-phase-gate`, `test-write-lane-reachability`.
- The verification chain that lets a destructive side effect pass green (`hooks:selftest` → `hooks:verify` → `framework:verify`).

## Non-Goals

- Removing or weakening the affected tests' assertions.
- Gitignoring or untracking the sentinel.
- Best-effort/swallow-all restore behavior.
- Consumer-local sentinel recovery.

## Deliverables

- Hardened shared helper (`state-fixtures.ts`): restore can never delete a source it did not create, repeated invocation is a no-op; kept after migration as defense-in-depth (operator-locked).
- Removal or run-once guarding of the double registration pattern.
- Migration of all 16 live-path test files onto the isolated temporary-root pattern (operator-locked: full migration in this issue).
- A suite-level non-destruction invariant asserting `/.spec/orchestrator/state.md` is byte-identical across a verification pass (operator-locked: sentinel-only coverage; placement in the chain is the remaining planning fork).

## Inputs Reviewed

- Seed report `issues/open/fixture-state-isolation.md` (imported; also recorded as `seed_path` in `state.yaml`).
- `.claude/docs/reference-index.md` (partial: Skills rows, hooks/test rows via targeted search).
- `.claude/docs/architecture.md` (ownership model, fixture-placement rule).
- `package.json` (`hooks:selftest`, `hooks:verify`, `framework:verify` composition).
- `.claude/hooks/tests/test-phase-decomposition-rules.ts` (live mechanism).
- `.claude/hooks/tests/harness/state-fixtures.ts` (shared helper shape).

## Findings

- Every seed-asserted contract resolved to a live surface; none dangled (see `## Doc/Code Tensions`).
- The double-registration + non-idempotent-restore mechanism is exactly as the seed describes; line numbers confirmed.
- The shared helper `restoreFile` carries the same delete-on-missing-backup branch, so the fault is a reusable pattern, not one bad test.
- 16 test files participate in the backup/restore pattern against live root state — the migration surface is substantially larger than the single bisected test.

## Recommended Direction

Settle during planning; do not treat as decided. Candidate directions from the seed:

1. Make restore idempotent and unambiguous — capture existence explicitly at backup time and restore against that captured fact, so repeated invocation is a no-op.
2. Remove the double registration — an `exit`-registered routine must not also be called explicitly, or must be guarded by a run-once latch.
3. Prefer isolation over restoration — migrate live-path tests onto the isolated temporary-root pattern the corpus already uses. Restoration is a weaker guarantee: any crash between backup and restore still corrupts state.
4. Suite-level invariant — assert root-owned runtime state is unchanged across a verification pass, so a destructive test cannot report green. Closes the detection gap rather than one instance of it.

## Decision Framing

Operator-locked (grill round 1) — settled, not to be re-opened by consultants:

- Repair depth: full isolation migration of all 16 backup/restore test files in this issue, alongside the helper hardening.
- Detection: the suite-level non-destruction invariant ships in this issue and covers the sentinel only (`/.spec/orchestrator/state.md` byte-identical), not all of `/.spec/` — legitimately mutable runtime files like `.hook-state.json` stay out of its blast radius.
- Helper fate: `backupFile`/`restoreFile` are hardened and kept as a safety net after migration, not deleted.

Remaining fork for the consultant debate:

- Fork 1 — invariant placement: inside the `hooks:selftest` chain (dedicated snapshot/compare script), as a wrapper around `hooks:verify`, or around `framework:verify`? Weigh: catching the destructive step closest to where it runs vs. one outer guard on the canonical entry point, and how a consumer running only `hooks:verify` stays protected.

## Detailed Checklist

### Workstream A: Restore correctness (root-cause containment)

- [ ] Rework `restoreFile` in `.claude/hooks/tests/harness/state-fixtures.ts` so absence of a backup is never interpreted as license to delete the source; capture source-existence explicitly at backup time.
- [ ] Rework `restoreRootState` in `test-phase-decomposition-rules.ts` the same way, or replace it with the shared helper.
- [ ] Eliminate the double invocation: drop the `process.on('exit', ...)` registration or add a run-once latch; the chosen mechanism must survive both normal completion and early crash.
- [ ] Verify invoking restore twice in succession is a no-op that never deletes the source.

### Workstream B: Fixture-lane isolation (full migration, operator-locked)

- [ ] Inventory each of the 16 live-path test files for how they resolve `ROOT_STATE_PATH` and what state they mutate.
- [ ] Migrate all 16 tests onto the isolated temporary-root pattern already used by the majority of the corpus.
- [ ] Confirm no remaining test resolves the live root activation sentinel from the process working directory as a fixture surface.
- [ ] Keep the hardened `backupFile`/`restoreFile` helper in place as defense-in-depth after migration.

### Workstream C: Detection invariant (placement per Fork 1)

- [ ] Add an automated check that `/.spec/orchestrator/state.md` is byte-identical across a verification pass (sentinel-only coverage, operator-locked).
- [ ] Demonstrate a deliberately destructive test fails the suite instead of passing it.

### Verification and regression

- [ ] `bun run hooks:verify` with sentinel present: exits 0, sentinel byte-identical.
- [ ] `bun run hooks:verify` with sentinel absent: exits 0, no sentinel materialized.
- [ ] `bun run framework:verify` end-to-end green.
- [ ] Existing test assertions unchanged in intent — coverage is preserved, only the fixture lane changes.
- [ ] `bun run hooks:typecheck` clean.

## Acceptance Criteria

- [ ] Running the documented verification entry points leaves `/.spec/orchestrator/state.md` byte-identical, verified by an automated check rather than inspection.
- [ ] Invoking the restore routine twice in succession is a no-op and never deletes the source.
- [ ] No test resolves the live root activation sentinel from the process working directory as a fixture surface.
- [ ] The shared fixture helper cannot delete a source file it did not create.
- [ ] A deliberately destructive test fails the suite instead of passing it.

## Constraints And Exclusions

- Do not "fix" this by removing the affected tests; the assertions are valid and the coverage is wanted. The fault is the fixture lane, not the test intent.
- Do not resolve it by gitignoring or untracking the sentinel. Recoverability is not the issue; destruction under a green result is.
- Do not make restore best-effort or wrap it in a swallow-all handler. That converts a loud fault into a silent one.
- Consumer-local recovery (restoring the sentinel from version control) is out of scope.

## Done Means

An operator can run every documented verification command against an activated root and the root activation sentinel survives byte-identical, with an automated check standing guard so a future destructive test cannot report green.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map for hooks/test-corpus surfaces (partial read: Skills section + targeted hooks/fixture rows).
- `.claude/docs/architecture.md` - `/.spec/` ownership model, "root activation sentinel" vocabulary, fixture-placement rule, `framework:verify` entry point.
- `package.json` - composition of `hooks:selftest`, `hooks:verify`, and `framework:verify`.
- `.claude/hooks/tests/test-phase-decomposition-rules.ts` - live non-idempotent restore + double registration mechanism.
- `.claude/hooks/tests/harness/state-fixtures.ts` - shared helper carrying the same delete-on-missing-backup shape.

## Doc/Code Tensions

- `architecture.md` names `bun run framework:verify` the main verification entry point and declares `/.spec/` root-owned runtime state (confirmed live at lines 16-17, 30). The live composition of that command (`package.json` line 68 → `hooks:verify` line 78 → `hooks:selftest` line 8) deletes root-owned runtime state. The doc's ownership boundary and the command's behavior contradict — this contradiction is the issue.
- `architecture.md` line 163 restricts verification fixtures to `.claude/` or tracked `.spec/` fixture paths. Sixteen hook test files use the live root activation sentinel as a fixture surface via backup/restore, which is neither — confirmed diverged.
- Terminology resolved against `architecture.md`: the deleted artifact is the **root activation sentinel**, not "the project state file". Seed already used the resolved term; carried forward.
- Seed-asserted contracts all resolved to live surfaces; no dangling anchor was found during import re-resolution.

## Addendum Log

- 2026-07-17: Imported from portable seed `issues/open/fixture-state-isolation.md`; all seed anchors re-resolved against live surfaces during materialization.
- 2026-07-17: Planning grill round 1 — operator locked full 16-file migration, sentinel-only invariant coverage, hardened-and-kept helper; invariant placement left as the consultant fork.
