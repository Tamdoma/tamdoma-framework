# Rebuttal B: page-status merged notes

Three disagreements. No disagreement with the pick, K1, K2, K3, K6 or O1 to O4. Paths are under `.claude/`.

## D1. K4: "absent manifest unit reads not current" contradicts K2 and breaks K6

- K2 identifies a page unit from the manifest unit's own fields. With no manifest unit, a record cannot be identified as a page unit, so the clause can only be built in two ways.
- Built inside the page branch, it is dead code, because the branch is never entered without a manifest unit.
- Built as a general rule, it voids every record in the repair receipt store. The frozen repairs envelope has `repairs` and no `units` (`skills/_shared/scripts/gate-repairs.ts` emit), so `manifestUnitIndex` returns an empty index there and `revisionsMatch` gets `undefined` for every repair unit. Today that passes on byte equality.
- Evidence: better-than-training, repo code and test, 2026-11-24. `skills/_shared/scripts/unit-outcomes.ts` `manifestUnitIndex`, `readOutcomes`, `revisionsMatch`. `hooks/tests/gate-repairs-adapter.test.ts` asserts `unitStatus(frozenDir, { unit_id: 'u1' })` is `complete` ("the close store lives at the frozen copy's receipt dir"). `workflow/scripts/advance-phase.ts` reads `unitStatus(...) === 'complete'` as proof for an unfinished dispatch record (reported by my lookup agent, not re-read by me).
- Consequence if built as written: repair units read `pending` in the receipt store, and a repair round's dispatch records can no longer be proven complete at close.
- Correction: K4 reads "a page unit whose page or evidence is unreadable, or whose check fails, reads not current. A record with no manifest unit keeps byte equality, as today."

## D2. K5: the switch needs two conditions and a proof, or it deletes every record in a paid capture

- `workflow/scripts/run-satellite-cadence-capture.ts` runs in the framework and addresses a separate consumer tree. `dropStaleOutcomeRecords` joins every declared path to `consumerRoot`. `readOutcomes` resolves declared paths through `resolveDeclaredPath`, which joins to `repoRoot()` of the running process (`hooks/infrastructure/paths`).
- Called in process without a root override, `readOutcomes` hashes the framework tree. No consumer file is found, every record reads not current, and the drop deletes the whole store. The capture then re-dispatches every unit through paid sessions.
- The drop applies to records of every disposition. `readOutcomes` sets `current` to true for every live record that is not `complete`. A switch that reads `current` stops dropping drifted failed and unresolved records, which the script's comment says it must drop so a retry under the same `attempt_id` re-records. The field to read is `revisions_current`.
- `revisions_current` is also false for every record of a request that is no longer live. The switch therefore deletes those records too, which the raw hash comparison keeps today.
- Evidence: better-than-training, repo code, 2026-11-24. `run-satellite-cadence-capture.ts` `dropStaleOutcomeRecords` and the comment above it, `runBun(..., ctx.consumer.root, ...)`. `unit-outcomes.ts` `resolveDeclaredPath`, `readOutcomes`. `workflow/scripts/run-satellite-cadence-capture.test.ts` exists and names neither the drop nor the store (grep only).
- Consequence if built as written: K5 has no proof in K7, and its first real exercise is a paid capture.
- Correction: K5 states that the currency read runs with the consumer as repo root (a subprocess in the consumer, as the script already runs consumer scripts, or the root override), reads `revisions_current`, and has its own done-criterion with a deterministic test. If the leaf cannot carry that, K5 goes Off route. Leaving it unchanged keeps today's behaviour in a recording harness and does not affect the #872 criterion.

## D3. K7: drop the reconcile carry observation. I withdraw my Q4

- The satellite content lane never calls `transferInventory`. No script under `skills/write-satellite-content/scripts/` names `transferInventory`, `reconcile` or `inventory_generation` (grep, 2026-11-24). Its only callers are `batch-lane.ts` `reconcile` and `design-satellite-homepage/scripts/design-prep.ts`.
- `prepare-briefs.ts` owns `_content-manifest.yaml` and rewrites it whole on each run with five top-level fields, none of them `inventory_generation`. A manual `reconcile` on that file would be overwritten by the next prep run (inferred from the render, not run).
- An update cycle that changes the unit set gets a new request id from `prepare-briefs.ts` (`requestIdFor` over the units). Records under the old request are then not live. That is a request-identity matter, and `transferInventory` is not on that path.
- Evidence: better-than-training, repo code, 2026-11-24. `prepare-briefs.ts` request id block and `renderManifest`. `unit-outcomes.ts` `liveRequestIds`, `transferInventory`.
- Consequence if built as written: the test asserts a path this lane does not take, with a manifest shape the lane does not write. Under lock 2a (a test exists only as a done-criterion's proof) that assertion has no criterion behind it.
- Correction: K7 ends at the `sync` and `unfinishedUnits` assertions. `transferInventory` still gets the new rule through `revisionsMatch`, unproven and unused by this lane.
