# Map B: mini-blueprint-path

Slot B, 2026-11-22, framework main at 79ddb36cf2. Paths are under `.claude/` unless they start with `issues/` or `Buffalo:`. Buffalo paths are under `.spec/workspaces/website/` of the Buffalo repo. `H/` is its `orchestrator/handoffs/`, `TV/` its `logs/testing/test-verify/`.

## 1. What main does now, per seed

### #816: unchanged on main

- `hooks/infrastructure/handoff-route.ts` `resolveHandoffPhaseDetailed` returns `unavailable` when `handoff.mode !== 'blueprint'`. `skills/_shared/scripts/gate-repairs.ts` `runDir` turns that into exit 1. `skills/test-verify/SKILL.md` "Repairs epilogue (every route)" runs `run-dir` first and has no branch for a failed `run-dir`, so the worker stops and writes nothing.
- No landed leaf changed this. #779 landed operator routing in `finished-site-review.md` only. Leaf repair-round-bound is `phase: failed` (`issues/open/review-by-template/repair-round-bound/state.yaml`), so `emit` on main has no round count.
- Buffalo scale: 13 of 13 gate runs of the walk were refused, 8 render and 5 others (`TV/2026-11-21-6b43cbe4...md:70` holds the exact error). The seed reports one.

Answer to "Not inspected": no, a direct handoff does not carry enough. The Buffalo verify-render handoff `H/3758b46d...json` has `skill` and `route` only. Six things are missing:

- M1. `mode: blueprint` (`resolveHandoffPhaseDetailed`).
- M2. `blueprint`. Same function, plus `gate-repairs.ts` `mapFindings` ("missing blueprint") and `skills/_shared/scripts/batch-lane.ts` `blueprintOf`.
- M3. `phase` naming a phase of the state's effective blueprint. No Buffalo walk handoff has a `phase` key. Plan phase names are planner-made (`verify-render`), not blueprint names.
- M4. `repairs_with`. It exists only on a blueprint phase (`ParsedPhase.repairs_with`, `hooks/infrastructure/phase-actor.ts`). The plan shape has no such key.
- M5. A `ROUTE_KINDS` entry. The table in `gate-repairs.ts` is keyed by blueprint phase name, and `checkDoc` fails "unknown route" for any other name.
- M6. A dispatch path for the envelope. `batch-lane.ts repair` takes `<phase> <skill> <gate-handoff>`, and `phaseAdmitsSkill` admits the repair skill only through the gate phase's `repairs_with` (#779 D1 keeps this strict).

What was available: Buffalo state is `mode: blueprint`, `blueprint: local-business-website`, `phase: site-client-review`, index 55 (`Buffalo: orchestrator/state.md:4,15,19,20`). That blueprint declares `development-render-verify` (test-verify, route `render`, `repairs_with: dev-assemble-batch`). Across all six blueprint files, (skill, route) maps to exactly one phase name and one `repairs_with` (26 declarations, no conflict). So the identity was derivable by script. Nobody derived it.

`write-findings` needs no phase (`gateRunDir` reads `outputs` only). Only `runDir` resolves the phase.

### #820: unchanged on main

- The token appears only in `skills/admin-design-mini-blueprint/SKILL.md` ("Phase Plan Shape", "Design Request Walk") and `kit/quickref.md`. No code reads it.
- `hooks/validation/validate-handoff-schema.ts` already has a no-fill rule: `validateNoFillInputValue` with `NO_FILL_VALUE_PATTERNS` (`tbd`, `todo`, `placeholder`, `lorem ipsum`, `[todo:...]`). It runs only inside `validateManifestInput`.
- The gap: `manifestInputsToValidate` checks required inputs, active variant inputs, and an optional input only when it is `integer`, `boolean`, or has `path_class`, `minimum`, `nonempty` or `max_items_from`. `unit_ids` is an optional `type: array` in `write-review-copy/SKILL.md`. It was never checked. `validateArrayInput` would have answered "expected array, got string".
- Answer to "Not inspected": `handoff-resolver.ts` `draft` does not validate input values. It imports only `getRequiredOutputKeys` and `validateOutputPaths`. `createDraftHandoff` keeps `--existing-handoff` inputs first. Its only token check is `UNRESOLVED_PROJECT_RE` (`[project]`, `applyUnresolvedProjectReporting`). It could report the token the same way. It does not today.
- Buffalo: the plan holds 10 placeholders (the seed says 11, low confidence on which count is right). 7 are prior-phase handoff paths, 2 are file lists, 1 is `unit_ids`. The 9 with an obvious source were filled. `unit_ids`, with free text and no source rule anywhere, was copied literally into 3 handoffs (`H/27bc27d2`, `H/2dd69f69`, `H/a4534fc4`) and dropped from the other 8.

## 2. How a walk runs today

1. `/admin-mini-blueprint` writes the planner handoff and runs `handoff-resolver.ts draft ... --existing-handoff`. The mode is "whatever the drafting steps choose" (`skills/admin-mini-blueprint/SKILL.md` Procedure 1).
2. The planner fork writes a log with `## Phase Plan`.
3. The orchestrator parses the YAML by reading it. No script parses the plan.
4. The operator approves in chat. Nothing records the approval.
5. Per phase the orchestrator hand-writes a handoff. `workflow/orchestrator/mini-blueprint-plan.md` "Handoff Construction" requires `mode` and never says which. The Buffalo planner chose `direct` (planner log :332).
6. Dispatch through the Skill tool. For `direct`: no phase-sequence check, no phase or skill check, route from `handoff.route` only.
7. Completion: `hooks/posttool/skill-completion.ts` `evaluateSkillCompletion` returns `progression: null`. No advance and no `checkpoint_gate`. The runbook line "`checkpoint: true` creates a `checkpoint_gate`" is false for direct handoffs.
8. Gate epilogue is refused (section 1).
9. The orchestrator turns findings into free text in the next `objective` (`H/a4534fc4...json:17`, about 2,900 characters).
10. No state is written. Buffalo `state.md` has no Recent-Actions rows and no walk position. "Session-Crash Resume" step 3 reads rows nothing writes, and handoffs carry no plan phase name to match against.

Buffalo totals: 23 planned phases became 107 direct handoffs plus 178 `mode: blueprint` batch handoffs (`ext-mb-r*`, `phase: development-data-extraction`). The walk already mixes both shapes, because `batch-lane.ts` requires blueprint identity. `admin-design-mini-blueprint/SKILL.md` "Design Request Walk" also already orders `mode: blueprint` with a real blueprint name for its five phases, proven by `workflow/scripts/check-variant-count-proofs.ts` case 3.

### Consumers that branch on blueprint vs direct

"Shaped" means the walk handoff carries `mode: blueprint`, the state's blueprint and a real phase name.

| # | Path and symbol | Direct today | If shaped |
|---|---|---|---|
| C1 | `handoff-route.ts` `resolveHandoffPhaseDetailed`, `resolveHandoffRouteEntries` | no phase, route from override | phase resolves, route from the phase |
| C2 | `gate-repairs.ts` `runDir` | exit 1 | prints run dir, epilogue writes both files |
| C3 | `validation/validate-handoff-schema.ts` `resolveHandoffPhaseContext`, `resolveBlueprintPhase`, `validateBlueprintModeContext`, `validateObjective`, `validateRouteContracts`, `validateSkippedPhases` | skipped, route required | phase, skill and scope checked, `objective` required |
| C4 | `enforcement/rules/phase-sequence.ts` `phaseRequest`, `skillPhaseDeclarationError`; `validation/validate-phase-sequence.ts` `validateSlotPosition` | allowed | earlier phase: "Returning to phase", allowed. Later phase: BLOCK |
| C5 | `posttool/skill-completion.ts` `evaluateSkillCompletion`; `posttool/posttool-core.ts` `processProgression`, `checkedProgression` | no progression | not the current slot: `refused`, state untouched. Current slot: advances or opens the checkpoint |
| C6 | `hook-state-tracking.ts` `blueprintDispatchMode`, `blueprintHandoffPhase`, `bindDispatchAgentInState` | TTL records, free rebinding | single admission, overlap refused while unfinished, no TTL expiry in the current slot |
| C7 | `hook-state-checkpoint.ts` `deleteBlueprintPhaseRecords`, `enterBlueprintChecked`, `reconcileChecked`, `rewindChecked`; `walk-receipt.ts` `blueprintHandoffForRecord` | ignored | records deleted at phase entry, close and rewind, counted in the walk receipt |
| C8 | `pretool/declared-output-window.ts` `workIdentityFor`; `workflow/scripts/advance-phase.ts` `handoffRecords`, `handoffPhase` | no identity, invisible to advance | identity stored, `advance-phase --from` refuses "not current" |
| C9 | `verification-gates.ts` `resolveDispatchRoute`; `skills/_shared/scripts/context-build.ts` `resolveRouteName`; `handoff-resolver.ts` `resolveDraftBlueprintContext` | key on `handoff.blueprint`, route from override | phase must resolve, phase inputs and bindings apply |
| C10 | `phase-actor.ts` `parseEffectivePhases` (reads state mode, not handoff mode) | n/a | needs state `mode: blueprint` with a matching blueprint |

Low confidence: C6 direct branch was read only in part.

A direct handoff that adds `blueprint` but keeps `mode: direct` enters the blueprint branch of C9 and `validateRouteContracts`, then fails at C1. "Direct" has three definitions on main: handoff mode, state mode, and a state with no blueprint (`validate-phase-sequence.ts` `resolvePhaseTargetFromState`).

## 3. Open forks

### F1. How does a walk gate get its repair route? (#816)

- O1. Blueprint identity. A walk phase whose (skill, route) matches exactly one phase of the state's blueprint carries that phase's `mode`, `blueprint`, `phase` and `scope`. Other phases stay direct. Removes: the planner's mode choice, the refused epilogue, the hand conversion in step 9. Uses only code that exists: the 178 Buffalo batch handoffs and the Design Request Walk already run this way. Could break: C5 when the match is the current slot (PF1), C4 for a later phase (PF2), C6 record rules (PF3). No help for a site with no active blueprint. Lock 4 sentence: not broken. No mode, schema field or stored plan.
- O2. `runDir` accepts a direct handoff that names a phase. Removes one check. Creates a third identity shape that C3, C5, C6, C7, C8 and C9 each have to rule on, and M5 and M6 still fail. Also changes the test-verify epilogue text, a model-facing input, which costs a paid re-record of the finished-site-review recordings. Lock 4: not broken, but it adds a hidden mode.
- O3. The repair contract moves to the gate skill's route: one table keyed by (skill, route) holding kinds and owner, read by `runDir`, `emit` and the blueprint parser. Removes `ROUTE_KINDS` as a hand copy of phase names and 26 `repairs_with` lines. M2 and M6 remain, so a direct walk still cannot dispatch batch repairs. Wide change: `schemas/blueprint.schema.yaml`, `phaseAdmitsSkill`, `advance-phase.ts`, `checkpoint-gate.ts`. Lock 4: not broken. Worth its own chart, not needed for this outcome.
- O4. No repairs in a walk, findings converted by rule. This is step 9 with a rule added. Two render rounds lost finding classes this way, and it needs a second implementation of `emit`. Contradicts the seed's expected behavior.
- O5. Transient blueprint: the plan becomes a real blueprint definition run through `workflow/orchestrator/blueprint-call.md`. Removes the whole prose walk (steps 3 to 10) and makes checkpoints, resume and state real. Breaks lock 4 ("persistent plan artifacts", and a stored blueprint is close to "permanent workspace blueprint"). Needs blueprint loading from a non-catalog path, a call frame opened from any phase, and catalog validators taught to skip it. Largest option.

Recommendation: O1. It is the only option that fixes #816 by deleting a choice instead of adding a path, and it needs no paid re-record. O5 is the right answer only if walks keep needing checkpoints and resume. If A picks O5, the lock 4 sentence must change.

### F2. Who sets that identity?

- F2a. `handoff-resolver.ts` `resolveDraftIdentity` derives it: an explicit route on the draft plus one matching phase gives the phase and scope. One right answer: a unique match or none. Removes the orchestrator's and the planner's choice. Could break: drafts that today pass an explicit route with `--mode blueprint` and no `--phase` now get a phase.
- F2b. The planner names the blueprint phase in a new plan key. A model picks a value a script can compute. Adds a plan key.
- F2c. Runbook prose tells the orchestrator. Same hand step that failed.

Recommendation: F2a, with the runbook saying every walk handoff is drafted through `draft`.

### F3. How does an unresolved input stop before dispatch? (#820)

- O1. Delete the convention. The plan holds planner-known inputs only, which `admin-design-mini-blueprint/SKILL.md` "Allowed phase keys" already says. Run-time inputs are left out. Removes 7 lines of examples. Leaves the fill to the runbook's "Verify-Phase Handoffs" rule, which worked for all 9 values that had a rule.
- O2. The plan names a run-time source (phase and field) and a script fills it. Removes the hand fill. Adds a reference grammar and needs every producer to record changed units and files in a readable place. Low confidence that `write-content` `apply-change` records them. Invites grammar growth.
- O3. Refuse at the dispatch boundary. Three places:
  - O3a. In `validate-handoff-schema.ts` `manifestInputsToValidate`: validate every provided input the manifest declares, not only the typed subset. The Buffalo case is then refused as "expected array, got string" with no token pattern. `draft` surfaces the same errors in its report, as it does for `[project]`. The pretool rule `enforcement/rules/handoff-schema.ts` and `hooks/scripts/validate-handoff.ts` already import this one definition. Fits signpost 3a, and adds no hook.
  - O3b. A new hook rule matching the token. A check on top of an unchanged pipeline. Against signpost 4a.
  - O3c. Each receiving skill's Step 0. Prose in every skill, run by a model. Against signpost 3a.

Recommendation: O1 plus O3a. O1 removes the source. O3a closes the class for any declared input of the wrong type, which is wider than this token. A string-typed input holding a stray token still passes (PF6).

### F4. Should `<filled-by-orchestrator>` exist at all?

No. It is an instruction to the orchestrator written in a value position, with no reader. The same holds for `"<operator direction>"`, `"<operator's requested count; ...>"` and `"<operator-supplied brief files; ...>"` in "Design Request Walk". Those three are operator-supplied values the same planner doc already says to pass through or omit.

### F5. What happens to walk claims with no machinery?

The runbook claims a `checkpoint_gate`, Recent-Actions rows and crash resume. Step 7 and step 10 show none of them exist for direct handoffs.

- F5a. Delete the false claims. A `checkpoint: true` phase ends with the orchestrator stopping for the operator, stated as that. Resume reads handoff files, made matchable by a rule for handoff ids (`<planner handoff id>-<phase name>-r<n>`). No state field. Lock 4: not broken.
- F5b. Make them true. Requires F1 O5.
- F5c. Leave them.

Recommendation: F5a.

## 4. Removals

- R1. The token in `admin-design-mini-blueprint/SKILL.md` (four lines) and `kit/quickref.md` (three lines). Evidence: a search of `.claude` and `docs` finds it nowhere else.
- R2. `mini-blueprint-plan.md` "Checkpoint behavior is unchanged: ... creates a `checkpoint_gate`", Plan Walking step 6 and Session-Crash Resume step 3. Evidence: `evaluateSkillCompletion` and the Buffalo state file.
- R3. `admin-mini-blueprint/SKILL.md` "the handoff's mode is whatever the drafting steps choose", and the planner's "Governing mode" note. Under F2a the script sets it.
- R4. The orchestrator's finding-to-objective conversion for any gate that has a blueprint match (step 9). The Repair Lane in `workflow/orchestrator/parallel.md` replaces it.
- R5. Not removable here: "Design Request Walk" rule 2 (the planner names a real blueprint). `check-variant-count-proofs.ts` case 3 asserts it for a walk with no active workspace, where no state exists to derive from (PF7).

## 5. Proof

Pure script, no model cost:

- P1. `gate-repairs.ts run-dir` on a committed copy of `H/3758b46d` with a fixture state (blueprint mode, `local-business-website`, index 55): red today with `handoff mode "direct" is not "blueprint"`. The same phase drafted through `draft` prints a run directory. `write-findings` then `emit` on a findings fixture prints `WRITTEN`.
- P2. `draft` derivation: (test-verify, `render`) gives `development-render-verify`. (dev-build-astro, `apply-change`) stays direct. A later phase and the current-slot phase get the refusal chosen under PF1 and PF2.
- P3. Completion of a shaped handoff for an earlier phase leaves `state.md` unchanged (`checkedProgression` `refused`).
- P4. `batch-lane.ts repair` on the P1 envelope with the P1 gate handoff and a copied gate log writes repair handoffs.
- P5. Validator on a committed copy of `H/a4534fc4` (objective text cut): refused naming `unit_ids`. A string input holding `<div>` passes.
- P6. Validator over the committed handoff fixtures and a copy of Buffalo's 285 handoffs: count of new refusals reported before landing (PF5).
- P7. `rg filled-by-orchestrator .claude` finds nothing.

Live walk: none needed. Signpost 6a bars one on Buffalo.

Paid re-record: none under O1 plus F3 O1 and O3a. The test-verify epilogue text does not change, so the finished-site-review recordings stay valid. The planner doc changes (R1, R3) are a model-facing input of `admin-design-mini-blueprint`. No recording replays planner output that I found. Low confidence: `hooks/tests/mini-blueprint-entry.test.ts` and `hooks/tests/context-loading-coverage.md` reference the planner and may pin its injected text. F1 O2 would force a re-record of `hooks/tests/fixtures/finished-site-review/recordings/*`.

## 6. Pitfalls

- PF1. A walk phase matching the blueprint's current slot. A shaped handoff then advances the real blueprint or opens its checkpoint (`checkedProgression`). Buffalo sat at `site-client-review`. Removal: `draft` refuses that match and names the phase, since it is the blueprint's own work. A must confirm this rule.
- PF2. A walk phase matching a later blueprint phase gets BLOCK from `validateSlotPosition`. Falling back to direct would lose repairs silently again. Removal: the same refusal as PF1.
- PF3. Record rules (C6, C7). A gate rerun while its earlier record is unfinished is refused, and records are deleted at phase entry or rewind. Buffalo ran 178 batch handoffs under these rules with no reported block. Low confidence for non-batch skills. Removal: P1 and P4 run twice in sequence.
- PF4. The round bound. Under O1 walk gates reach `emit`, so leaf repair-round-bound counts them. Its chain reads earlier envelopes beside the run directory, which includes the original build's runs of the same gate (Buffalo has four dated 11-19 plus `TV/repairs.json`). A gate that never closed clean before the walk starts the walk with a count above zero. Criterion 3 of that leaf ends the chain at a run that did not stage the unit. Removal: none needed if that criterion holds. A gate with no blueprint match never reaches `emit` and has no bound.
- PF5. O3a can refuse handoffs that pass today. Removal: P6 before landing.
- PF6. A token pattern refusing a literal `<`. O3a has no pattern. If A adds one to `NO_FILL_VALUE_PATTERNS`, it must match the whole value and skip `operator_prompt`, which is literal typed text (`admin-mini-blueprint/SKILL.md`).
- PF7. Two identity rules. A walk with no active workspace has no state, so the planner still names the blueprint. Removal: state wins when present, stated once in the runbook.
- PF8. `advance-phase.ts --from` on a walk gate refuses "not current". A walk never calls it. Acceptance is a fresh gate run with `repairs: []`. Removal: one line in the runbook.
- PF9. A site with no active blueprint, or a blueprint without the gate, still gets exit 1 from `runDir`. Removal: `runDir` prints `NOT_REPAIRS_GATE` for a direct handoff. The epilogue already handles that line, so no prose changes. A direct gate has no declared repair owner, which is one right answer.

## 7. Leaf split

- L1. walk-gates-carry-phase (#816). F1 O1, F2a, PF1, PF2, PF7, PF8, PF9, R3, R4. Proof P1 to P4. Depends on nothing.
- L2. inputs-typed-at-dispatch (#820). F3 O1 and O3a, F4, R1. Proof P5 to P7. Depends on nothing.
- L3. walk-runbook-truth. F5a, R2. Edits `mini-blueprint-plan.md` after L1. Optional, cut if A leaves F5 alone.

Collisions, not dependencies:

- repair-round-bound (failed, 3 fix rounds) criterion 5 edits `mini-blueprint-plan.md` and `emit`. L1 does not touch `emit`. L1 and L3 touch the same runbook file, so they land after that leaf's next attempt or own separate sections.
- review-findings-by-cause changes `emit` and `finished-site-review.md`. No overlap with L1.
- hook-guards (K7): if it moves the handoff-schema rule out of the pretool hook, L2's check moves with the shared definition. No wait.
- review-edit-guards touches `write-review-copy/scripts/check-review-edit.ts`, not its manifest. No overlap with L2.

## 8. Operator-only needs

None beyond signposts `## Needs`. Two notes for A:

- Fixtures copied from Buffalo handoffs carry client review text in `objective`. Cut it from the committed copies.
- Picking F1 O5 changes the lock 4 sentence. That is a wording change to a shipped skill description, so A should record it as a taken fork with its reason.
