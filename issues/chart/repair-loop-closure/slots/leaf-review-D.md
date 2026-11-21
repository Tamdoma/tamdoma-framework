# Leaf review D: repair-loop-closure

Slot D, 2026-11-20. Evidence is better-than-training (framework main 4e5832fe2c, inspected today). Disagreements only.

## gate-rerun-supersede

### F1. Criterion 5: the frozen copy must be unique per `repair` call, not per gate

- Text: the copy sits "under a basename that carries the gate handoff id". Criterion 5 tests only "a second repair round".
- Fact: `parallel.md` Repair Lane step 4 runs `batch-lane.ts repair` once per producer group and once more on `repairs.operator.json` (a copy with `repairs: []`), all with the same gate handoff.
- Consequence: a basename built from the gate id alone is overwritten by the next call of the same round. A staged record's `manifest_path` then parses another group's entries or an empty list. The supersede rule still works, because the gate id is equal across those copies. Every reader of the envelope's entries gets the wrong list.
- Fix: criterion 5 adds a second `repair` call for the same gate with different entries, and both copies stay. The basename carries the gate id plus the source basename or a content hash.

### F2. Criterion 3: the hard-break case does not refuse at the gate rule

- Text: "Each of these refuses at the gate rule", including "a failed record with an unresolved hard break".
- Fact: `recordSuperseded` in `advance-phase.ts` has no hard-break check, and the failed-record loop in `checkGateRule` calls only `recordSuperseded` and `recordExcusedByAcceptance`. The hard-break refusal comes from `triageRefusals` (the `problem.kind === 'hard-break'` branch, with `hardBreakReplaced`).
- Consequence: with the new rule the gate-rule loop passes for that record and the close refuses in triage. The case as located cannot pass unless the implementer adds a hard-break check to the gate rule, which the lock keeps as is (item 3).
- Fix: for that case the criterion says the close refuses, with the hard-break problem still open.

### F3. Criterion 3: "issuing gate cannot be established" has no rule

- Text: "a repair record staged before this leaf whose issuing gate cannot be established from its `manifest_path`" refuses.
- Fact: a pre-leaf record staged from the live `repairs.json` parses cleanly after an overwrite. Its `gate_handoff_id` then names the rerun, which is a record in the phase. The code cannot tell that the file was overwritten.
- Consequence: the criterion has no deterministic test. The only rule that separates the cases is "the `manifest_path` is a frozen copy". That also keeps closed a pre-leaf record staged from a split file whose origin is correct.
- Fix: state the rule in the criterion: a repair record whose `manifest_path` is not a frozen copy is never superseded by a gate rerun.

### F4. Criterion 5 names a script that does not read the path (my own earlier error)

- Text: "`repairsEnvelopeFor`, `check-batch-lane-trace.ts` and `lib/satellite-trial-ledger.ts` read a frozen-copy `manifest_path` as before". That list came from my second check, note N1.
- Fact: `check-batch-lane-trace.ts` reads `receipt.extension.manifest_path` (a unit manifest) and `gate.repairs_path`. It never reads a repair handoff's `manifest_path`.
- Fact: readers the list misses: `verification-gates.ts` (stores `evaluator.manifest_path`), `residue-triage.ts` (reads unit outcomes from `path.dirname` of the manifest path), `unit-outcomes.ts`, `manifest-enforcement.ts`, `declared-output-window.ts`. I listed these by search and did not trace each.
- Consequence: the criterion proves a non-reader and skips the unit-outcome path. That path depends on the manifest's directory, which is the real reason the copy must stay in the receipt directory.
- Fix: drop `check-batch-lane-trace.ts`. Add one case: a repair unit staged from the frozen copy completes and its unit outcome reads complete at close.

## page-unit-from-page-map

No objection.

## shared-cause-repair-rule

No objection.

## upstream-findings-to-operator

No objection. One note for the open plan item in the design: `validatePhaseSequence` in `validate-phase-sequence.ts` allows a dispatch that names an earlier phase ("Valid: Returning to phase"), and `skillPhaseDeclarationError` in `phase-sequence.ts` checks the skill against the named phase. A handoff that names `composition-maps-finalize` with `design-create-compositions` passes both. The full lane from render-verify stays unproven.

## repair-gate-exits

No objection. Blocked-by is right.

## Cross-leaf

- F1 is where `repair-gate-exits` criterion 2 meets this issue: its derived mixed-kind envelope is one more same-gate `repair` call. Owner: `gate-rerun-supersede`.
- No missing or wrong blocked-by found.

## Bottom line

Four items, all in `gate-rerun-supersede`. F1 and F3 change what the implementer builds. F2 and F4 fix where a case is proven. The other four leaves stand.
