# review-A — phase-reconcile (check.review)

Base: `b800b5792`, reviewed head: `6819efb8e` (5 leaf commits).
Evidence: `verify leaf 6819efb8e: green` (`implementation/check-cheap-1792264115161-29224.log`); targeted `check wave2-landed: 0` 105 tests (`implementation/check-wave2-landed-1792264081470-24466.log`); code read of the full diff `b800b5792..HEAD`.

Verdict: **fix**

## Fix

### F1 — posttool still advances under a stale tuple and rewrites `phase:`/`phase_entered_at`

- **Source:** a blueprint reordered mid-walk (the leaf's entire defect class, e.g. `local-business-website` v5.0.0 inserting phases). The saved `current_phase_index` then points at a different phase that legitimately has open dispatch records — records survive advances for other phases, and `reconcile` deliberately never deletes them. When such a record completes through `processProgression`, `checkedProgression` only refuses when `!slot.phaseIndices.includes(matchedIdx)` or `opened_at <= entered_at`. If the completing record's phase happens to be `phases[staleIdx]` (a reorder, or a phase inserted into the same slot the stale index now falls in), the check passes, `advanceFromChecked` runs, and its write clobbers `phase:` to `nextPhase` and `phase_entered_at` to `Date.now()`.
- **Consequence today:** the saved phase name is overwritten before `reconcile-phase` can run, so the name-based realign this leaf delivers loses its lookup key and the walk is advanced past arbitrary phases on stale evidence — silent corruption worse than the silent remap the design rejects. Same gap arms a checkpoint gate for a stale `matchedIdx` and records parallel/repairs completions under the wrong phase, since the stale check sits only in `advance-phase.ts` `decide()`, not in the posttool callback.
- **Criterion/gap:** design D6's wording is "when a dispatch completes under a stale tuple, the refusal names `reconcile-phase`" — the refusal is the named outcome; and criterion 1's "checked writer set" framing plus the design's explicit "rejected: reconcile on every read" both assume the tuple is the authority on every progression surface. The diff appends the pointer only inside the `refused` branch; an advancing path under a stale tuple emits nothing.
- **Suggested shape (repair seat owns the fix):** check `snapshot.phase !== null && progression.phases[snapshot.currentPhaseIndex]?.name !== snapshot.phase` before the slot check inside `checkedProgression`, refuse with the same `staleTuple` emit — one guard covering gated/parallel/repairs/advance categories, matching the `decide()` guard.

## Nits (non-blocking)

- **N1** — `reconcileChecked` mutates `liveGate`/`state.cohort_tracker` inside the callback before `changes.length` is computed; ordering is correct today (every mutation path pushes a `changes` entry first) but a future mutation site could skip the push. Deferred: no behavior defect now. Promotion: a mutation path that forgets `changes.push` becomes a silent write.
- **N2** — `checkpoint_outcomes` remap option (plan D10 open limitation) stays unimplemented by design; recorded for completeness, not promoted.

## AREA.md pointer check

`.claude/hooks/AREA.md`, `.claude/workflow/AREA.md` unchanged in the diff; one-command existence listing of their named paths found no dead pointer attributable to this diff (`harness/run-hook.ts` resolves under `tests/`; runtime files like `run-ledger.json` are artifacts, not sources). No documented-behavior page beyond `startup.md`/`invoke-contract.md` describes the changed surfaces, and both carry the pointer.
