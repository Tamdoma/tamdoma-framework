# Final-shape check, slot C: phase-history (round 1)

Source read at HEAD 4561e7959c, 2026-10-29.

## Correction 1 (Q1 reader skip in `triageRefusals`, `problemBlocking`, `attemptEvidenceClear`)

Agree.

## Correction 2 (Q2 open boundary = current slot)

Disagree in one part. The Taken line frees any item whose phase is not in the current slot. Effort failures and triage problems can carry a non-blueprint phase value recorded during the walk: `verification-gate-failure.ts` and the effort recording paths default a handoff-less dispatch's phase to `'direct-mode'` (`effortFailureRerunMatch` phase compare in `hook-state-tracking.ts`), and `handoff-schema.ts` records phase `'unknown'` when the handoff names none. Under the Taken predicate, a resolved walk reads `'direct-mode'` and `'unknown'` as closed, so a same-day effort mismatch from a handoff-less dispatch stops vetoing at once, before any close judged it. That is a consumer break in the effort branch the correction adds the predicate to. Unknown walk context failing closed does not cover it, because the walk is known and the item's phase is the unknown part.

Line I would write: "one open-phase predicate: an item blocks while its phase is in the current slot, and an item whose phase is `'direct-mode'`, `'unknown'` or empty counts as open. Only a named blueprint phase outside the slot is history."

The rest of correction 2 checks out: `snapshot.workflowState === 'completed'` is available to `readResidueFreshness` (`phase-actor.ts` `WorkspaceStateSnapshot`), so a checked completed walk can return a known empty slot set distinct from an unresolved snapshot.

## Correction 3 (Q3 delete on leave, outside-slot sweep, TTL prune, replay timing)

Disagree in two parts.

First, the outside-slot sweep cannot attribute the records it most needs to clean. `AttemptRecord` carries no phase or blueprint field (`hook-state-core.ts` `AttemptRecord`: `dispatch_id`, `handoff_path`, units, timestamps, snapshots, skill), and `deleteBlueprintPhaseRecords` attributes dispatch records by parsing the handoff file (`blueprintHandoffForRecord`). Pre-update attempt records whose handoff files are gone (#486's handoff was deleted; `.spec` is gitignored) match no blueprint phase, so the sweep skips them and the Taken claim "cleans pre-update state at the next close" fails for exactly the legacy state behind #476. They fall to the TTL arm only if "no blueprint phase" is defined to include unattributable records, with the horizon keyed on a field every preserved record carries (`preserved_at`, set in `preserveAttemptRecord`). The Taken line names neither.

Line I would write: "plus the same classes for every blueprint phase outside the new slot where the handoff file still attributes them. Attempt records the handoff file can no longer attribute (missing or unparsable) count as no blueprint phase and are deleted by the TTL arm, horizon measured from `preserved_at`."

Second, "`run-satellite-live-replay.ts` records design-step timing before it closes the phase" cannot be done by moving the recording loop. In the homepage-design lane the `recordStep` loop for design handoffs runs after `runBatchPhase` returns, and `runBatchPhase` closes the phase inside itself (`advanceChecked` at its end). `runBatchPhase` has two other callers with no design steps. As written, the line hides a restructuring of a shared function.

Line I would write: "`runBatchPhase` takes a pre-advance step (or returns before `advanceChecked` for the homepage-design caller) so the design-step timing is recorded while `network-homepage-design` is still open, then the phase advances. The other two callers pass no step."

Completion transition unchanged: agree.

## Correction 4 (Q4 dual flags refused at effective-phase resolution)

Disagree on shape. The existing boundary cannot name this failure. `InvalidSelectionFailure` is extension-shaped (`phase-actor.ts`: `extensionId`, reason `'not-offered' | 'not-in-registry' | 'invalid-manifest'`, registry findings) and `formatInvalidSelection` prints "Invalid extension selection for blueprint ...". A dual-flag phase fits none of it, so as written the leaf either forces the phase failure into an extension-shaped record (wrong name in every message) or silently widens a public result type its consumers discriminate on. The check also has to run on the composed phases in `composeEffectivePhases`, after extension insertions, not only on baseline phases, or an extension-inserted dual phase passes.

Line I would write: "a phase declaring both is refused in `composeEffectivePhases`, checked on the composed phase list, with `InvalidSelectionFailure` widened to a phase-shape failure that names the phase and `formatInvalidSelection` updated to print it."

No other shipped consumer breaks: a sweep of every shipped blueprint today finds both flags only on the two `development-render-verify` phases the Taken already removes them from.
