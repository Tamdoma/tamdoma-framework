# Rebuttal B: admission merged notes

Slot B, 2026-12-04. Disagreements only. Read: `slots/admission-merged.md`.

## Q1 handoff-schema

- D1 · Wrong attribution. "Selection, blueprint-mismatch, phase and skipped-phase ids are walk … (B, C, D)" is not my table. Mine puts `phase-not-in-blueprint`, `skill-not-allowed-in-phase` and `phase-scope-mismatch` under objective input, kept here unchanged, and listed for lean-walk-control only as readers of its phase resolver (my M3). They compare the handoff with the blueprint's phase list (`validate-handoff-schema.ts` `resolveBlueprintPhase`). They read no current phase, dispatch or checkpoint. They hold 6 of the 27 local stops, all right. Change: attribute walk for those three to (C, D), objective to (B), and add them to the class-differences line.
- D2 · "Boundary test settles each in the leaf" is too loose for `INV_*`. The agreed boundary already answers a check that is both: "Protection checks that read walk state are listed in N3 here and implemented by lean-walk-control" (map-merged, Boundary). `INV_*` refuses a handoff that drops an operator's standing decision (`validateOperatorInvariantPropagation`, `INV_MISSING_ACTIVE_REF`). Change: `INV_*` is proposed as an N3 row now. Who implements it is the only leaf question.
- D3 · The same line leaves three objective groups open with evidence available now.
  - Batch worker ids read a fixed pool file and the skill's pin (`validateBatchOutputs`: `batch-slot-pool.json`, `getSkillEffortPin`). No walk record.
  - `subroutine-output-placeholder-unresolved` substitutes the handoff's inputs into the subroutine's declared paths (`validateSubroutineOutputParity`). No walk record. 3 local stops, all right.
  - `output-parity-mismatch` reads the active workspace only. That is a parallel-workspace reader, not walk state.
  Change: record these as objective, kept here, unless C names the record each one reads.
- D4 · C's form nominees `validateNoFillInputValue` and `validateObjective` should not enter the classes 2a table as nominated. 2a cuts a branch when "a change to how something is written flips its answer while meaning, authority and result stay the same" (classes Taken). An input whose whole value is `tbd`, `todo` or `<filled-by-orchestrator…>` (`NO_FILL_VALUE_PATTERNS`, six fixed patterns) is a missing input, so the meaning differs. A missing objective in blueprint mode is absent content. The operator's standing rule keeps mechanical checks for "nothing is blank or unfinished". Change: both are objective input. 0 stops either way.
- D5 · `HANDOFF_ID_MAX_LENGTH` needs its reader named before it is nominated. The id feeds the log file name (`infrastructure/skill-registry.ts` `skillLogPath(skillName, workspace, handoffId)`). Classes 1a cut caps "nothing reads". Change: the nominee carries "reader: log path" and the leaf decides after the trace.
- D6 · Dropped: the contained `..` stop has no owner. The merged file lists it as a wrong cause and lists `path-security.ts` as protection, and stops there. My M4: the check refuses the text segment (`path-security.ts`, `segment === '..'`), and a rule that resolves first and requires the result inside the repo widens acceptance and keeps the protection. Change: record it as a carry that waits for N3, or state that this wrong stop is accepted.
- D7 · Dropped: the "ownership bookkeeping 1" stop has no owner either. It is `cross-owner-write: kind <missing> has no registered owner` from `_shared/scripts/context-build.ts`, a target protection with a message that does not name the missing field. Change: name the chart that owns the message fix (context build is chart 9's surface), or list it here as a leaf detail.
- D8 · Dropped: `Missing outputs.log_path (required for log enforcement)` (`validateHandoffOutputs`). It exists for the log check that map X1 gave to lean-walk-control. Change: add it to the walk list so it moves with its part.
- D9 · New, short. The validator has three warn-only branches under `handoff-warning`: empty objective, missing `business_data_path`, and a missing parent directory for an output path (`validateObjective`, `validateBusinessDataPath`, `validateOutputPaths`). Classes 1a deleted warn-only checks by class and listed seven. Change: the leaf adds these three to that table, or the door says why they differ.
- D10 · Proof. "A valid handoff with and without each cut key gives the same admitted skill, route and window (D)" should name one more observed thing for `deliverable_path`: the five skills whose text still reads that field (my F5) are all `output-type: artifact` (`grep -n "^output-type"` on the five files), so `deliverable_dir` is required for them. Change: the proof adds a handoff with `deliverable_path` and no `deliverable_dir`, which must still refuse, and the text deletion lands in the same change as the cut.
- Removed-field choice, A's move, pitfalls: none.

## Q2 context-embed

None.

## Q3 undeclared-agent

- D11 · The N3 row should say what it adds. The six N3 kinds in the map brief are identity, target, approval, secrets, client-original write guards, destructive or public effects. C and D list this check for "authority and resource use", which is a seventh kind. I accept asking the operator. Change: the row is worded as "adds resource use to the list", so the operator sees the list's definition grows.
- Keep, lookup ownership, parallel-workspace note: none.

## Q4 three conformance scans

- D12 · "0 recorded catches (B F19 …)" overstates my search. I searched `issues/merge-attempts.jsonl` only, for the three file names. A red verify inside a leaf's own work is not there. Change: "0 found in merge-attempts".
- Fixture scan: none. I checked C's duplicate claim: 4 of the 5 fixtures are `dev-lens-connector`'s, and `verify-connector-fixtures.ts` already asserts its 3 invalid ones. The fifth is `design-create-mockup/fixtures/handoffs/invalid-missing-reference.json`. A's routing to the lean-tests audit stands.

## Research added

None.
