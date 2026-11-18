# Slot D fill check: K1-K14

Read 2026-11-15: the "Final-shape fill 2026-11-15" text in the four fork files. Six defects. K1, K5, K7, K8, K9, K11, K13, K14 have none.

## G1. K3: the gate does not load in the run phase, and it cannot fail one unit

- Breaks: gates load from the folder of the skill named in the handoff. Run-phase handoffs keep `skill: <worker>`, and no batch worker folder holds a gates file, so a gate in `arch-create-wireframe/verification-gates.json` bound to the run route never runs at a worker completion. If it did run, a gate failure binds every unit of the handoff (`unitIds: ctx.units`, obligation = phase). Script output is not parsed for unit ids. One thin page would fail its whole batch, and `good enough` would excuse the whole batch.
- Cited: `.claude/hooks/infrastructure/verification-gates.ts` gate loader (`skillDir` + `verification-gates.json`) and `problemRecordContext`. `.claude/hooks/posttool/skill-completion.ts` gate-failure branch (`bindingsFor(ctx, ctx.artifacts, { unitIds: ctx.units })`). `.claude/workflow/orchestrator/parallel.md` § Round Dispatch Protocol step 3. `arch-template-build-batch/` and every other batch folder hold only `SKILL.md`.
- Repair: bind the gate to the `prep` route, the pattern `write-satellite-content/verification-gates.json` already uses. Digests and trust facts exist in prep, so thin reads and missing disclosures are known before any worker runs. The gate lists the pages. `fix` = re-read, rerun prep. `good enough` = accepted, those pages take the facts-only or stem brief. No unit fails, the run never returns `PARTIAL` for this, and P-R1's unit-binding question goes away. `THIN_READ` applies only to a page with a saved read under the threshold, not to a CAPTCHA-skipped or read-less page.
- If the door keeps a failed unit instead: the per-unit path is the worker log, not a gate. `recordLeftoverProblems` binds a unit finding to that one unit when the work item carries `output_path` (`skill-completion.ts`, `recordLeftoverProblems`). That reads against P-R1's "worker leftover carries none", so it needs one test run by the door before use.

## G2. K10: the selected-unit rerun is the wrong path for a failed unit, and it misses finalize

- Breaks: Selected-page rewrite reruns `complete` units of a finished site. A thin unit in an open phase is failed, and step 7 sends failed units to the repair lane and pending units to re-dispatch. For a page added after wireframing closed, K10 stops at `sync --units`. Under K2 the new card must still be pooled and the briefs reassembled.
- Cited: `.claude/workflow/orchestrator/parallel.md` § Selected-page rewrite (steps 1-4, "every selected unit must be `complete`") and § Round Dispatch Protocol step 7. The repair I gave in F7 was too wide.
- Repair: with G1, `fix` needs no unit rerun, so drop that use. Keep the rerun only for a page added or re-read after `wireframing` closed, and add its last step: rerun `wireframing-finalize`. State what finalize does when the pooled stem list changes after write-content started (open question Q-D2).

## G3. K2: the card holds no brief text, so a script cannot assemble the brief

- Breaks: the card is "the per-read topic map plus the page's route facts". `resolution_brief`, `heading_directive` and `must_include` are model-written. A script can only move them. Finalize writing them for every page is the overflow the batch lane exists to avoid.
- Cited: wireframe-unit `## Taken` Q2 field list, K2 text. `.claude/workflow/orchestrator/parallel.md` § The Batch Model.
- Repair: the worker writes those fields per topic in the card. The script places them under the host section. A section hosting several topics keeps the entries in sidecar order and takes `heading_directive` from the first. The finalize gate fails a card topic that is neither mapped to a section nor waived in `omission_waivers`.

## G4. K12: `never_page` does not mean "not offered"

- Breaks: `never_page` is the operator's exception to "every service the client offers gets its own page by default". Those services are offered. K12 bans their topics, and it also bans any offered service that has no page of its own. A lock for such a service would be banned and required at once.
- Cited: `issues/chart/ia-revamp/forks/business-facts.md` (services record, "always a page" / "never a page" exceptions). `issues/chart/ia-revamp/forks/page-selection.md` S2. Medium confidence: no sentence states it outright.
- Repair: `not_offered` = no service page in the IA tree, and not in `never_page`, and no `aliases` match. `never_page` counts as offered.

## G5. K6: "the unit spec's per-section entries" do not exist

- Breaks: `inputs.sections` is `string[] | null`. `check-writing-pages.ts` throws "unit spec has no string sections list" on anything else.
- Cited: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` unit-spec templates and Step 2.6c. `.claude/skills/test-verify/scripts/check-writing-pages.ts`, the `inputs.sections` read.
- Repair: `inputs.sections` stays a string list. Ceilings go in the section-keyed `sections:` map that Step 2.6c already emits. Low confidence on where that map nests.

## G6. K2a: no per-page-type default list exists, and prep becomes a second stem writer

- Breaks: the pattern libraries are grouped by section category with a "Best For" column. They hold no list per page type and none for CUSTOM. "Built in prep" also puts a stem list outside finalize, the single writer K2 names.
- Cited: `.claude/skills/arch-create-wireframe/libraries/section-patterns.md` (and the national and e-commerce files). `.claude/skills/arch-create-wireframe/subroutines/definition/section-skeleton.md` ("Fall back to IA-specified order when research is degraded").
- Repair: finalize builds the list through the existing `definition/section-skeleton` degraded path, tier `default`. Only `home` has a stored fixed list (stops-locks-trust Q3).

## Low

- K4: the gate checks key names only. A digest list in rank order, or an id derived from position, still shows rank. Repair: ids from the URL fingerprint, digests sorted by id.
