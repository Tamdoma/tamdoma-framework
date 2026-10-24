# Rebuttal: seo-fix-call merged map (slot C)

Disagreements only. Everything not listed is accepted.

## 1. The history line overstates what June approved and what September removed

Merged, Agreed facts: "the June design (commit e9beae750, operator-approved) intended this exact same-workspace call... The September tuple guard (afe70c7c6) removed the restore mechanism."

The intent half is right. The mechanism half is not, in three ways:

- June's restore was an orchestrator hand-write of the tuple, not a state park. Decision §3 step 6 says restore `blueprint`/`phase`/`current_phase_index` from the frame into the caller's runtime, and explicitly not via `admin-select-blueprint`. That is tuple-only restore, which all three slots agree is not a fix today. A's whole-file park is a new, stronger mechanism, not a restoration of June's.
- June's approval was pinned to zero hook code. The same plan lists as a non-goal "No changes to `hook-state.ts` advancement paths or any hook enforcement code (pinned constraint from the consult rounds)" and the canonical bar "changes zero hook advancement code." A checked park/return pair in progression code sits outside that approval. It needs its own operator decision; it cannot borrow June's.
- There is no evidence a working same-workspace restore ever existed for September to remove. The plan's own test matrix item "same-workspace call (caller runtime restored after `admin-select-blueprint` overwrite)" was unchecked, and the shipped runbook a day later (e29fe928d) step 8 only says "Restore the caller workspace and caller phase," with no same-workspace procedure. September's `afe70c7c6` did add the tuple guard and checked entry, and the guard does refuse the June hand-write through agent Write/Edit. But "removed the restore mechanism" reads as a regression of a proven path. What June had was a planned, unproven hand-write.

Evidence: [operator] commit e9beae750 subject, synthesis approved by operator, 2026-06-11. [better-than-training] `git show e9beae750:issues/open/switch-workspace-blueprint/planning/plan.md`, sections Non-Goals, Decision §3 step 6, Workstream 5 test matrix. [better-than-training] `git show e29fe928d:.claude/workflow/orchestrator/blueprint-call.md`, Drive Rule step 8. [better-than-training] `.claude/hooks/validation/validate-progression-tuple.ts`, header comment (refuses agent Write/Edit tuple changes; Bash writes outside the guard), added in `afe70c7c6` 2026-09-26. Read 2026-10-21.

This changes D1's weighting: the real-call route is build-new, not restore-old, and its cost line in the merged map should not get a discount from history.

## 2. "Byte for byte, nothing rebuilt" misses that `.hook-state.json` is a four-file set

Merged, D1: A moves "the caller's two orchestrator files aside" and puts them "back byte for byte," giving "same semantics as cross-workspace."

`hook-state-core.ts` derives four paths from the state path: main, `.lock`, `.bak`, `.tmp`. Every persist copies the current main to `.bak` first, and a read that finds main corrupt recovers from `.bak` and writes it back as main. Parking only the main file leaves the caller's `.bak` live during the whole callee walk: one torn callee write and recovery resurrects caller state mid-excursion and persists it. The symmetric failure exists after return if the callee's `.bak` stays behind the restored caller main. Cross-workspace calls never face this, because each workspace has its own directory. So the park set is `state.md`, `.hook-state.json`, and `.hook-state.json.bak`, with refusal or cleanup for a live `.lock`/`.tmp`, on both swap directions.

Evidence: [better-than-training] `.claude/hooks/infrastructure/hook-state-core.ts`, `getLockPath`/`getBackupPath`/`getTempPath`, `readHookStateFromDisk` (backup recovery), `persistHookStateUnlocked` (backup before write), `resetState` (deletes all four as one set). Read 2026-10-21.

## 3. Byte-exact restore silently deletes the callee's ledger and its step-commit idempotency

Merged, Pitfalls: "Receipt consumers treating the caller walk as ended: removed by never running checked entry over the caller's state, which writes no caller receipt (A)."

True for the caller, and the merged map only opens callee survival for abort. The success path has the same loss: restoring the caller files byte for byte discards the callee walk's dispatch records, its Recent-Actions rows in `state.md`, and every `step_commits` key it marked. `step_commits` is the idempotency set: `tryMarkStepCommitted` appends on commit, and `commitStepOutputs` returns `duplicate` only if the key is still present. The callee's final-phase commit is a real git commit made before return; after a byte-exact restore its key is gone, so any replay of callee close after a crash-during-return falls back to git-clean heuristics instead of the duplicate check. The callee also gets no walk receipt, because receipts are written by checked entry when a walk is superseded, and a file move writes none. Cross-workspace, the callee's hook-state stays in its own workspace permanently.

So restore is not byte-exact: it needs a small merge. Union the append-only `step_commits` from both sides, and archive the callee (receipt or parked files) before restoring, on success as well as abort. That is a real design point for L1, not a detail.

Evidence: [better-than-training] `.claude/hooks/infrastructure/hook-state-tracking.ts`, `tryMarkStepCommitted`; `.claude/hooks/infrastructure/step-commit.ts`, `commitStepOutputs` duplicate check; `.claude/hooks/infrastructure/walk-receipt.ts`, `buildWalkReceipt`. Read 2026-10-21.

## 4. The swap cannot ride the existing checked-progression wrapper as-is, and the cache removal reason is wrong

Merged, Pitfalls: "In-process hook-state cache during the swap: removed by running the swap under the hook-state lock and lease (A)."

Two problems. First, `mutateHookStateStrict`, which `withProgression` runs inside, unconditionally persists the state it read at the start when the callback returns. A callback that renames the state files aside gets the caller state written straight back to the main path by that final persist. The park operation therefore needs a new core primitive that swaps without the trailing persist, not just a new callback beside `enterBlueprintChecked`. Second, the lock does not address the cache: the cache is in-process, keyed by path, 1 second TTL, and only writes invalidate it. The strict path is safe because it reads from disk directly, not because of the lock. A raw rename inside a process that previously called the cached read can still stale-read for that second. The correct removal is "swap only inside a strict disk-read path," which is a narrower claim than the merged line.

Evidence: [better-than-training] `.claude/hooks/infrastructure/hook-state-core.ts`, `mutateHookStateStrict` (disk read, callback, unconditional `persistHookStateUnlocked`), `readHookState` and `CACHE_TTL_MS`; `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `withProgression`. Read 2026-10-21.

## 5. A's restore-drift handling leaves a stale tuple live

Merged, Sub-forks: "Restore index drift: A says the byte-exact restore plus the existing startup rule and `reconcile-phase.ts` repair by name."

Reconcile is a script someone runs later. Between restore and that run, the restored `state.md` is the live workspace state, and the next tool call fires hooks against the possibly stale index. Startup's check only runs at startup. The return operation itself should resolve the caller phase by name in the effective phase list and refuse before swapping back if it is gone, so no window exists where a wrong tuple is live. Keeping my opening position here, against A's variant.

Evidence: [better-than-training] `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `reconcileChecked` (checked repair invoked through its CLI); `.claude/workflow/orchestrator/startup.md`, startup frame check. Read 2026-10-21.

## 6. The point-of-use refusal at `enter-blueprint.ts` is not a small sub-fork

Merged, Sub-forks: "`enter-blueprint.ts` refuses when a same-workspace frame is open and the live state is still the caller's (A)."

No code reads `blueprint_call` today. A grep over `.claude/hooks/infrastructure/` and the entry and reconcile scripts returns nothing; the frame is runbook prose in the root sentinel only, and the runbook says no hook path reads `invokes_blueprint` and no workspace field stores the frame. Adding this refusal means checked progression code gains its first read of the root sentinel frame, the exact coupling the June design pinned against. That may still be the right call, but it is a scope decision for L1 to name, not a bullet under the real-call route.

Evidence: [better-than-training] grep for `blueprint_call` over `.claude/hooks/infrastructure/`, `.claude/workflow/scripts/enter-blueprint.ts`, `.claude/workflow/scripts/reconcile-phase.ts`, zero hits; `.claude/workflow/orchestrator/blueprint-call.md`, Non-Goals. Read 2026-10-21.
