# Intake: phase-outcomes

## Scope
A mockup or batch phase closes on the current obligations it actually owes: an operator-recorded selection narrows mockup gates to the chosen design, the number of variants is free (default 3), killed or abandoned runs never block, and partial-retry residue resolves to an explicit outcome.

Phase close authority for mockups and batch phases. Count/selection part of #123 is carried here from mockup-delivery (owner of #123). #145 pairing lives in mockup-delivery. Territory code M1 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#124
- GitHub: Tamdoma/tamdoma-framework#125
- GitHub: Tamdoma/tamdoma-framework#128
- GitHub: Tamdoma/tamdoma-framework#152
- GitHub: Tamdoma/tamdoma-framework#158
- GitHub: Tamdoma/tamdoma-framework#159
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#124
# Abandoned mockup variants block the mockups phase from closing after a variant is chosen

Source: Tamdoma/tamdoma-framework#124
URL: https://github.com/Tamdoma/tamdoma-framework/issues/124

Unverified intake.

## Observation
The number of mockup variants blocks phase progression. In Stopsol, the operator picked variant-01 and promoted it to `final.html`. variant-02 and variant-03 were abandoned.

`bun .claude/workflow/scripts/advance-phase.ts --from mockups --manifest .spec/workspaces/website/deliverables/design/mockups/stopsol/manifest.yaml` refuses with:

```
advance-phase: refused: unfinished dispatch records for phase mockups: .spec/workspaces/website/orchestrator/handoffs/2026-10-04-mockups-r2-b2.json
```

The same check (`checkManifestRule`, `.claude/workflow/scripts/advance-phase.ts:259-278`) also requires the killed round-1 records for variant-02 and variant-03 to be superseded by a completed record with no failure. Those records carry `failure_evidence: "killed run: no log on disk"`. The variant HTML files exist on disk, so the manifest's file-presence check passes. Only the dispatch records block the close.

After choosing a variant, the operator still has to finish the unused variants, or hand-edit `.hook-state.json`, before the blueprint can reach `mockups-content-verify`, `mockups-impeccable-audit`, `lens-client-review` and `mockups-refine`. No operator control skips a non-checkpoint phase. `CHECKPOINT OVERRIDE: SKIP` covers only checkpoint phases.

## Location
Consumer project Stopsol, workspace `website`, blueprint `local-business-website`, phase `mockups` (design-create-mockup / design-variant-batch). Script: `.claude/workflow/scripts/advance-phase.ts`.

## Reproduction
1. Run the mockups phase with 3 variants in blueprint mode.
2. Some variant batches are killed or never finish: one record has no `completed_at`, and others have `failure_evidence`.
3. The operator chooses one variant and promotes it to `final.html`.
4. Run `advance-phase.ts --from mockups --manifest <manifest>`. It refuses.

Frequency: Not provided.

## Expected behavior
When an operator picks a variant (or promotes `final.html`), abandoned variant units and their unfinished or failed dispatch records stop blocking the mockups close. The variant count is not a fixed gate.

## Urgency
It blocks blueprint progress to design-components. Known workarounds: re-run the abandoned variant batches only to produce completion records, or hand-edit hook state. Both are wasteful or bypass the evidence model.

## Source: Tamdoma/tamdoma-framework#125
# Phase progression should close on checked results, not on dispatch run history

Source: Tamdoma/tamdoma-framework#125
URL: https://github.com/Tamdoma/tamdoma-framework/issues/125

Unverified intake.

## Observation
A blueprint phase closes only when its dispatch records are complete. Phase progress is judged by run history, not by checked results.

- `checkManifestRule` (`.claude/workflow/scripts/advance-phase.ts:224-280`) refuses while any record for the phase is unfinished. It also requires every failure-marked record to be superseded by a later completed, failure-free record covering the same `unit_id`s.
- `blueprintPhaseRecords` (`advance-phase.ts:92-111`) counts only handoffs with `mode: blueprint` and a matching `blueprint` and `phase`.
- Blueprint records for the current phase never expire (`pruneSkillDispatches`, `.claude/hooks/infrastructure/hook-state-tracking.ts:126-149`).
- An unfinished record also blocks re-dispatch of the same handoff (`hook-state-tracking.ts:61-67`, "Blueprint dispatch admission refused").

Seen in Stopsol on 2026-10-05:

1. **Abandoned runs blocked progress.** The operator chose variant-01 and promoted it to `final.html`. A killed variant-02 batch (`2026-10-04-mockups-r2-b2.json`, no `completed_at`) blocked the `mockups` close. So did the round-1 variant-02 and variant-03 records (`failure_evidence: "killed run: no log on disk"`). All variant files existed on disk, and the manifest file-presence check passed.
2. **Real work done in direct mode did not count.** Eight direct-mode runs did the actual homepage work: cut-art visibility, timed draw, mega menu tabs, panel heights, promote to `final.html`, content verify (55/55 PASS), impeccable audit (VALIDATION_OK), and the M1 accessibility fix. None of them advanced the blueprint.
3. **The only ways forward were faking.** The options were: re-run unwanted variant batches just to create completion records, hand-edit `.hook-state.json`, or flip the stale handoffs' `mode` to `direct` so `advance-phase.ts` ignores them. The mode flip was done temporarily and reverted after `mockups` advanced to `mockups-finalize`.
4. **"Has a phase" cannot stand in for "is a blueprint run".** `test-audit-design-impeccable` requires a top-level `phase` string even in direct mode.

## Location
Consumer project Stopsol, workspace `website`, blueprint `local-business-website`, phase `mockups`. `.claude/workflow/scripts/advance-phase.ts` and `.claude/hooks/infrastructure/hook-state-tracking.ts`.

## Reproduction
1. Run a parallelizable phase (for example `mockups`) in blueprint mode, where some unit batches are killed or never finish.
2. Do the remaining real work in direct-mode runs, and have the operator choose one result (for example promote a variant to `final.html`).
3. Run `bun .claude/workflow/scripts/advance-phase.ts --from mockups --manifest <manifest>`. It refuses on the unfinished or unsuperseded records.
4. Try re-dispatching the unfinished handoff. Admission is refused.

Frequency: Not provided.

## Expected behavior
Reporter's proposal: a phase closes when its declared result exists and passes its checks, however that result was produced (blueprint run, direct run, or fix). For example, `mockups` closes when `final.html` exists, content verify passed, and the impeccable audit passed.

Expected effects:
- Abandoned runs cannot block a phase.
- Direct-mode fixes count when their outputs satisfy the phase.
- No faking is needed to pass a gate.
- One rule per phase replaces run-record bookkeeping.
- Phase order, operator checkpoints and resume still work, because they come from the phase list and `state.md`, not from run records.

Related: #124 (abandoned mockup variants block the mockups close).

## Urgency
It blocks blueprint progress after the operator picks a result, and it pushes operators toward editing run evidence. Workarounds: re-run abandoned batches only to create completion records, or edit run evidence by hand.

## Source: Tamdoma/tamdoma-framework#128
# Root cause: blueprint has no state for choosing one mockup variant early; every mockup gate keeps judging the full variant set

Source: Tamdoma/tamdoma-framework#128
URL: https://github.com/Tamdoma/tamdoma-framework/issues/128

Unverified intake.

## Observation
Reporter's root-cause statement: the blueprint treats the three-variant set as the unit of work through every mockup gate. The real process is "pick one early, then refine it". The framework has no state for "operator chose one variant, the rest are dropped".

In `local-business-website`, the variant choice happens at `lens-client-review`, after `mockups-content-verify` and `mockups-impeccable-audit`. In Stopsol the operator chose variant-01 earlier, refined it through direct-mode runs, promoted it to `final.html`, and dropped variant-02 and variant-03. Every later gate still judged the full set:

- The `mockups` close required the dropped variants' dispatch records to be finished or superseded (#124).
- `mockups-impeccable-audit` (route `rendered-variants`) requires exactly 3 variants in `summary.json` (`check-review-summary.ts:76`) and accepts only when every variant passes. It emitted repair units for the two dropped variants.

Contributing problems seen on the same run:

- Gates close on dispatch run history, not on checked results, so the real direct-mode work never counted (#125).
- Gates contradict other framework rules, so even a correct `final.html` cannot pass. The motion coverage CLI rejects the required font-delivery JSON script (#126). The rendered review rejects the photo paths the mockup contract requires (#127).

Result: the operator had to leave blueprint mode. The blueprint is parked at `mockups-impeccable-audit`, and `design-components` runs in direct mode on `final.html`.

## Location
Stopsol, workspace `website`, blueprint `local-business-website`, phases `mockups` through `mockups-impeccable-audit`, 2026-10-05.

## Reproduction
1. Run the mockups phase with 3 variants.
2. The operator picks one variant before `lens-client-review`, refines it, and drops the others.
3. Try to advance through `mockups-finalize`, `mockups-content-verify` and `mockups-impeccable-audit`. Each gate still requires the dropped variants to complete and pass.

Frequency: Not provided.

## Expected behavior
The operator can record "variant chosen, others dropped" at any point. From then on, every mockup gate judges only the chosen variant (or `final.html`), and dropped variants never block progress or receive repair work.

Related: #124, #125, #126, #127.

## Urgency
Any project whose operator picks a variant early has to leave blueprint mode for the rest of the design pipeline, and loses phase tracking, checkpoints and resume. No in-framework workaround. Current workaround: direct mode.

## Source: Tamdoma/tamdoma-framework#152
# No operator path to accept Coverage residue on completion-advanced phases

Source: Tamdoma/tamdoma-framework#152
URL: https://github.com/Tamdoma/tamdoma-framework/issues/152

Unverified intake.

## Observation
When a non-gated, non-parallelizable phase's log ends `Coverage: residue: ...`, the phase cannot advance (`skill-completion.ts:132` counts residue as failure), and `advance-phase.ts` refuses with "this phase advances from its completion". There is no operator path to accept the residue and move on. The only option is to re-run the skill until it ends `Coverage: complete`, even when the operator has judged the residue acceptable.

## Location
- `.claude/hooks/posttool/skill-completion.ts:132`
- `.claude/workflow/scripts/advance-phase.ts`
- Seen on `design-components-impeccable-audit`, blueprint `local-business-website`

## Reproduction
Stopsol, 2026-10-05. Audit log ended in residue (blocked screenshot writes). Operator chose to accept and advance. `advance-phase.ts --from <phase>` refused.

## Expected behavior
An explicit operator accept action for residue, recorded in state, that advances the phase.

## Urgency
Forces re-runs or framework edits to move past accepted residue. Workaround: fix the cause and re-run.

## Source: Tamdoma/tamdoma-framework#158
# batch-lane create re-emits review_only units in every retry round

Source: Tamdoma/tamdoma-framework#158
URL: https://github.com/Tamdoma/tamdoma-framework/issues/158

Unverified intake.

## Observation
`batch-lane.ts create` always emits units with `review_only: true`, even when their output file exists. That is correct for round 1, because a review unit's output exists before the review. In retry rounds it means every finished review runs again. Nothing marks a review as done: `sync` marks the unit `complete` from file existence alone, and `create` ignores that status.

In Stopsol, round 1 reviewed `tus-kabine` (PASS, no changes). Round 2 was created only to retry the halted homepage, but it also produced a second batch that re-reviews `tus-kabine`.

## Location
- `.claude/skills/_shared/scripts/batch-lane.ts` create, unit filter (`u.review_only === true || ...`).
- `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (the note that `review_only` units are emitted although `path` exists).
- Stopsol, phase development-data-extraction, 2026-10-05.

## Reproduction
1. Use a manifest with a `review_only: true` unit whose output exists and a normal unit whose output is missing.
2. Run `batch-lane.ts create ... <round 2> ...`.
3. The handoff includes the review unit again.

## Expected behavior
Retry rounds carry only unfinished work. Applied locally: review_only units are emitted in round 1 only, and in later rounds only if their file is missing. A case was added to the `.claude/hooks/tests/batch-scripts.test.ts` test "review_only and missing-path selection unchanged".

## Urgency
Low to medium. Each retry round wastes one worker batch and may rewrite a file that was already reviewed. Workaround: delete the extra handoff before dispatch.

## Source: Tamdoma/tamdoma-framework#159
# advance-phase never closes a phase after a partial batch failure because retry rounds skip written units

Source: Tamdoma/tamdoma-framework#159
URL: https://github.com/Tamdoma/tamdoma-framework/issues/159

Unverified intake.

## Observation
A dev-extract-batch worker wrote 5 of its 6 units and left the homepage as residue (`Coverage: residue: homepage ...`). skill-completion marked the whole dispatch record with `failure_evidence`.

The retry protocol, `batch-lane.ts create <round 2>`, re-emits only units whose output file is missing, so round 2 carried the homepage alone. After round 2, all 12 manifest outputs existed and `sync` reported 12 complete. `advance-phase.ts --manifest` still refused:

```
advance-phase: refused: failed record .../2026-10-05-development-data-extraction-r1-b1.json is not superseded for phase development-data-extraction: uncovered units: termo-staklo, vrste-stakla, o-nama, kontakt, politika-privatnosti
```

`checkManifestRule` requires every unit of a failure-marked record to be covered by a later clean record. batch-lane never re-emits units that were already written. So after any partial residue failure, the phase can only close by re-running work that already succeeded, and the standard tools offer no way to do that.

## Location
- `.claude/workflow/scripts/advance-phase.ts` `checkManifestRule` (failed-record supersession loop).
- `.claude/skills/_shared/scripts/batch-lane.ts` create (missing-output unit filter).
- `.claude/hooks/posttool/skill-completion.ts` (residue log marks the whole record failed).
- Stopsol, phase development-data-extraction, 2026-10-05.

## Reproduction
1. A batch of N units writes N-1 outputs and logs `Coverage: residue: <unit>`.
2. Run `batch-lane.ts create` round 2. It emits only the missing unit. Dispatch it so it completes cleanly.
3. Run `sync` (all complete), then `advance-phase.ts --from <phase> --manifest <m>`. It is refused with "not superseded".

## Expected behavior
Phase close and the retry protocol use the same coverage rule.

Applied locally: a failure record whose log has residue coverage is exempt from unit-level supersession, and the manifest coverage rule (every unit output present) governs it. Killed runs, HALT signals and failed verification gates still need full supersession.

Added test `r2b: residue-log batch closes once a retry round fills its missing output` in `.claude/hooks/tests/phase-advance-replays.test.ts`. It fails without the fix.

## Urgency
High for batch phases. Any partial batch failure blocks phase close for good. Workaround: the local patch above.

## Agent findings
- Close rule: advance-phase.ts:259-278 requires every dispatch record finished and every failed record superseded by a later clean record covering its units; coverage is file existence only (manifestMissingUnits) (A,B).
- Fixed count: check-review-summary.ts:76 requires exactly 3 variants; verify-variant-plan.ts:87,91 fixes 3 (A).
- Choice point today: lens-client-review checkpoint relay (.claude/workspaces/website/blueprints/local-business-website.md:830) (A).
- Selection precedent: state.md managed fields selected_extension_ids / extension_selection_log (hook-state-checkpoint.ts:776-777) (A).
- Only free-text operator control: CHECKPOINT OVERRIDE: SKIP (userprompt-controls.ts:155), checkpoint phases only (A).
- #158 review-only units: retry filter now at batch-size-fit.ts:92; file existence cannot prove a review happened (A,B).
- Stopsol patch wrote `chosen` into the audit worker summary.json, so a worker could drop failing variants (A).
- Full opening maps: slots/opening-map-A.md, slots/opening-map-B.md, slots/opening-map-merged.md, slots/opening-rebuttal-B.md.
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
