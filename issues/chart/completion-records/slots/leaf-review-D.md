# Leaf review D: completion-records

Slot D, 2026-11-20, framework main 4e5832fe2c. Disagreements only. Every code claim is my own read on that commit (tier better-than-training) unless marked "lookup". Two in-memory parser checks are named where used. Nothing in the repo was run or edited.

## Leaf deliverable-acceptance-close (#763)

- A1 Criterion 4 cannot pass for an accepted existing file under a shared root within the owned surfaces.
  - Evidence: shared promotion moves the whole local root (`fs.renameSync(roots.localRootPath, roots.sharedRootPath)` in `.claude/hooks/infrastructure/shared-promotion.ts`, the move step that `promoteSharedDeliverableForHandoff` reaches). Before the move the scan reads the file under the local root. After it, `validatedPromotionRoots` remaps the scan to the shared root. The correction binds "the path the scan actually read", so the binding object differs before and after. `artifactsCurrent` in `residue-triage.ts` resolves a key with `resolveDeclaredArtifact`, which has no promotion remap, and `residue-triage.ts` is not an owned surface.
  - Consequence: no key resolves both before and after the move. With the local key, every reader after promotion sees a deleted artifact and voids the answer. With the shared key, the stored `bindings_sha` no longer matches. Approve is refused either way. The same void reaches Skill admission (`verification-gate-failure.ts`) and `triageRefusals` in `advance-phase.ts` while the phase's slot is still current.
  - Second gap: `deliverableRefusal` calls `runDeliverableVerification` with no promotion roots, so after the move its output check reads local paths that are gone. I did not trace whether a passing shared-output run is already refused at Approve on main (medium confidence). If it is, criterion 4 also includes that repair.
  - Needed in the draft: either add the artifact resolution in `residue-triage.ts` to the owned surfaces with a stated rule (a bound path under a promoted local root is read at its shared root), or limit criterion 4 to an accepted missing file (`artifacts: {}`) and state the expected result for an accepted existing file. The design line "Open for the plan: how both callers produce the same binding" has no answer inside the current surfaces.

- A2 Criterion 2, first case ("a failed verification that recorded zero problems") cannot be built.
  - Evidence: in `runDeliverableVerification` every `passed: false` check is paired with a `failed.push`, or comes from the `unknown` list. The only silent path is the `catch` for non-path outputs, which pushes no check at all.
  - Consequence: no hook test can reach that state, so the implementer has to invent a seam or skip the case. Keep it as the stated shape of the predicate (`length > 0`) and drop it from the proved cases, or name the seam.

- A3 The interface line "the attempt fields `problemRecordContext` uses" has to be guessed, and the obvious reading breaks a binding decision.
  - Evidence: `problemRecordContext` in `verification-gates.ts` returns units, the hashes of every unit artifact, `manifest` and `evaluator`. `bindingsFor` in `skill-completion.ts` turns that into bindings. It builds no `attempt` field. `attemptCurrent` in `residue-triage.ts` reads `bindings.attempt` as `{ path, id, inputs_sha }`, where `inputs_sha` is the hash of the handoff's `inputs`.
  - Consequence: reusing the context puts every unit artifact into `bindings.artifacts`, against the correction ("the file the scan actually read, or `{}`"). Any unit file change would then void a deliverable answer. Approve's `deliverableRefusal` also has no such context, so the two callers would differ.
  - Needed: state the shape as `attempt: { path: handoff path or null, id: handoff id, inputs_sha }`, and say `manifest`, `evaluator` and unit artifacts are not part of a deliverable binding.

- A4 "Open for the plan: the expected result of an excused shared-output run whose accepted file is missing" is a behavior, not a plan detail.
  - Evidence: the move is one rename of the local root. I saw no per-file requirement in the part of `shared-promotion.ts` I read (medium confidence).
  - Needed: one stated answer as a criterion. From the code it is: promotion succeeds and the shared root lacks the accepted file.

- A5 Consumers of the new bindings missing from Leaf architecture.
  - `openDeliverableProblems` (Approve), `verification-gate-failure.ts` (Skill admission) and `triageRefusals` in `advance-phase.ts` all read the same disposition and now see a void after a byte change.
  - `record-residue-acceptance.ts` compares the live problem's `bindings` with the pinned report's and refuses the answer on a difference. With a file sha in the bindings, a file changed between the report and the answers refuses the acceptance. The implementer's fixtures hit this.

- A6 Criterion 5 states a test staying green as the result. The outcome is: with a required artifact missing and only leftover problems accepted, the recheck still exits 1.

## Leaf finished-walk-orphan-entry (#765)

- B1 Criterion 5 and the architecture line name a receipt reader that does not read the receipt.
  - Evidence: `latestCompletedPhaseDispatch` in `walk-receipt.ts` iterates `state.skill_dispatches` and already skips records with no `completed_at`. No code in the repo reads the receipt file. Only `walk-receipt.ts` and `hook-state-checkpoint.ts` reference its path.
  - Consequence: the criterion is true on main before any change, so it cannot show red before the fix, and it proves nothing about the receipt. The Taken line "its readers skip it" has no reader to check.
  - Needed: restate as "the receipt entry for the unfinished record has no `completed_at`, the receipt type marks it optional and the typecheck passes", and drop the reader claim.

- B2 Criterion 4 leaves three results to guess.
  - Evidence: `eligibility(match, workspacePhase())` in `recheck-completion.ts` refuses with "completion already passed" whenever the record's phase differs from the saved phase. A record of a sibling phase in the current parallel slot is refused that way on main today.
  - Slot member: the criterion says only what it must not print. Is the record eligible (a behavior change) or still refused, and with what text?
  - A completed, blocked record of a left phase goes through the same branch. Its text is not stated.
  - Slot cannot be derived (the finished blueprint no longer resolves, criterion 3's case): which reason is printed?

- B3 `deferred_progressions` is a consumer missing from Leaf architecture.
  - Evidence: criterion 4 builds an orphan "carrying a deferral". `enterBlueprintChecked` deletes dispatch records and the checkpoint gate. It does not touch `deferred_progressions`. Only `rewindChecked` prunes them. Readers are recheck's kind test and `stillWaiting`, `effort-evidence-reconcile.ts`, and the take and replay helpers in `hook-state-tracking.ts`.
  - Consequence: after entry deletes the orphan, its deferral stays in hook state for a dispatch that no longer exists and enters the next walk. I did not trace what replays it (medium confidence).
  - Needed: state whether entry prunes the deferral of a record it skips and deletes.

## Leaf progression-field-write (#773)

- C1 The exclusion reason for `select-mockup.ts` is wrong.
  - Evidence: `admitSelected` in `.claude/workflow/scripts/select-mockup.ts` writes the workspace state.md inside `withProgression` during a walk, through its own `upsertField`, a copy of the helper with the same skip logic (lookup). The Taken rejection covers only the `startsWith('phase:')` sites.
  - Consequence: after this leaf a mockup selection still deletes a comment or a hyphenated key that follows `selected_artifact_path`, `selected_artifact_hash`, `selection_log` or `retired_designs`. The implementer will read "not reachable from a walk" as "safe".
  - Needed: say it is a known remaining loss with its own seed, or include the copy.

- C2 Criterion 3 misses the flow shape that conflicts with criterion 2.
  - Evidence: a flow value with items at column zero (`ids: [`, `"x",`, `"y"`, `]`) parses with the repo's js-yaml (in-memory check). A line `"x",` is old-value content. A line `"quoted-key": 1` is a key that criterion 2 says must survive.
  - Consequence: a rule that passes every listed case can still keep `"x",` lines as orphans, and the result stops parsing. The Taken outcome is "loses every line of its old value".
  - Needed: add that shape to criterion 3.

- C3 Criterion 2 is already true on main for two of its sixteen combinations.
  - Evidence: `reconcileChecked` writes only `current_phase_index` and, on a fresh entry, `phase_entered_at`. It never writes `phase` or `active_skill`.
  - Consequence: "after `phase` and `active_skill`, through reconcile" cannot show red before the fix. Scope the reconcile case to the two fields it writes.

## Most important

A1 is the one blocker: criterion 4 of the #763 leaf has no solution inside its owned surfaces, because promotion moves the bound file and the currency check sits in `residue-triage.ts`. B1 and B2 need a rewrite of one criterion each. The rest are one-line clarifications.
