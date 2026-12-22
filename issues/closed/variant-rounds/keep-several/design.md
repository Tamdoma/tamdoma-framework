# Design: keep-several

## Binding decisions, verbatim

### Signposts (issues/chart/variant-rounds/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-16, not operator words: 1a 2a 3a 4a 5a.

1a by the evidence in #1073's own related-reports line. 2a by speed (standing value). 3a by the operator's words quoted in Q3. 4a by the settled 2026-12-15 pick. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a two charts deciding one review loop apart; 2a a small settled fix waiting behind open decisions; 3a a guard stacked on a silent loss; 4a live access and reopened decisions; 5a slow runs that pass by count.

Nothing dropped.

### keep-several (issues/chart/variant-rounds/forks/keep-several.md `## Taken`)

A's pick under Full autopilot, 2026-12-16, not operator words: O1, decided by signpost 3a and the operator's "Less code is always better".

1. `select-mockup.ts select` takes one or more paths. One is the pick, as today. Several keep those planned variants: the others go to retired_designs, the log gets the operator's words, and no pick is recorded. Several must be distinct files the variant plan names. Anything else is refused by name and changes nothing.
2. With no pick, the live set is the plan minus retired_designs. A fresh blueprint entry clears retired_designs with the other selection fields.
3. What a publish holds follows the pick, not the round number alone. Round 1, or no pick: the live variants, with an accepted review of their current bytes. A pick after round 1: final.html plus extra pages as today, and a missing final.html stops it.
4. The operator's relay gets a third answer beside one pick and edits-done: keep these. Each kept path must match the active round's published path and hash, as a pick does. So several can be kept only while variants are what the client is looking at, not after a refined page was published.
5. Comments on kept variants go through the audit's existing repair lane while lens-client-review waits: findings of kind `functional`, in their own files beside the accepted audit's and bound to its id, `gate-repairs.ts emit`, `batch-lane.ts repair`, then the content check with the original prep handoff, the audit, and the normal publish. Each item names the comment id, the concrete target and the change. A request for all variants is an item on each kept one. With no change to make, the repair is skipped. The content check and the audit still run, because the live set changed.
6. A wording change goes to the shared writer page first, then to every kept variant. When two kept variants ask for different wording of the same text, the operator decides before any edit. There are no separate copies of the text per variant.
7. Handled comments of a kept round close by operator reason before the next publish. A comment already in an earlier round's snapshot and still open is never applied again by itself. It goes to the operator, also in the refine pass after the pick.
8. The refine pass starts from final.html when the active round published it, otherwise from the recorded pick. The round number does not decide it.
9. The round's steps are written once, and the four blueprints point to them.

Rejected: O2, O3, O4, O5 for the costs above.

### close-by-reason (issues/chart/variant-rounds/forks/close-by-reason.md `## Taken`)

A's pick under Full autopilot, 2026-12-16, not operator words: O1, decided by signpost 3a and the operator's "Less code is always better".

1. `resolve` takes `--operator-reason <text>` in place of `--applied-annotations`. It still needs one id, the round's annotations snapshot and the write acknowledgement. The snapshot must hold the id. It sends the same PATCH and returns the reason. A reason together with a manifest is refused. Edit proof stays as strict as it is.
2. The connector handoff carries `operator_closures`, a list of id and reason. `applied_annotations_path` is needed only when a comment closes by edit proof.
3. The operator confirms one list that shows both kinds: id, comment excerpt, and edit proof or the reason. Nothing closes unconfirmed. An id that fails its proof is never moved to a reason by itself. Each id has exactly one way to close, and an id listed twice or both ways is refused. If a reason, a proof or a comment on the list changes after the confirmation, the list is confirmed again.
4. The reason is saved per id in the round's resolve.json.
5. In all four blueprints the refine checkpoint runs resolve in every round, before either exit, not only on approval.
6. In refine Step 4 a known comment is already_applied only when an earlier round applied it with the same fingerprint. Every other known comment on the refined page goes to needs_operator.
7. The built-site review loop uses the same resolve step, so its comments can close by a confirmed reason too.

Rejected: O2, O3, O4 for the costs above.

### Standing design

/home/ivan/.akrogon/releases/4ee72b8ada7468c83b141fcc4ab66591c9bea55c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: results are locked, wording is free. The tried form is issues/chart/variant-rounds/slots/charting-diff.patch without its `resolve.ts` and `verify-refine-fixtures.ts` parts, which the leaf close-by-reason delivers. Criteria 1 to 3 are one recorded run, red on the base and green after: `bash issues/chart/variant-rounds/slots/round.sh <worktree> <scratch folder>`. The paths under issues/chart are in the registered root, not the worktree. A kept step is justified in the existing selection or publish tests: a later change could bring dropped variants back into a client's gallery with every test green. The connector fixtures and tests that stage a refine round without a recorded pick get one, as a real refine round has. No live Lens call and no model run. The last two steps of round.sh reach their state by command (two kept after a refined page). The walk does not offer that, see decision 4.

## Leaf architecture

Owned surfaces:
- `.claude/workflow/scripts/select-mockup.ts`: `select` with several paths. `import` stays single.
- `.claude/skills/_shared/scripts/active-set.ts` `readActiveSet`: the no-pick branch leaves out retired designs.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: the list of selection fields cleared on fresh blueprint entry gains `retired_designs`.
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` `publishPages` and `check-review-evidence.ts`: the page set and the evidence rule follow the pick. `generate-gallery.ts` takes its pages from `publishPages` and needs no rule of its own. It runs before the stager, so its message for an empty set is the one that names `final.html`. The evidence rule reads the recorded pick, never the staged file names.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` and the connector's own text where it says later rounds always publish `final.html`.
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`: the three checks that ask for every variant number when nothing is picked ask for the live set.
- One new file for the steps of a kept round, in `.claude/workflow/protocols/`. The four blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` under `.claude/workspaces/website/blueprints/`, and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`) name it at the lens-client-review checkpoint, and their selection paragraph says what several paths mean. Every place in them that gives refine's `chosen_variant_path` by round number (the review checkpoint, the refine inputs and the review-to-refine handoff) follows decision 8.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`: the `chosen_variant_path` description, and one more line in Step 4. The earlier snapshots are the `round-NNN/annotations.json` siblings of `annotations_path`. An id found there with no earlier applied entry for the same fingerprint goes to needs_operator. The rest of Step 4 is owned by close-by-reason.

The steps of a kept round, in order, all while lens-client-review waits:
1. The operator says which variants stay. Each is matched to the active round's published path and hash. Run `select` with those paths and the operator's words.
2. Pull the comments, as today.
3. Take the open comments on pages the active round published. The pull also returns closed ones and comments on other pages of the project: leave those alone. Sort the rest. On a kept variant: an item for that variant. For all variants: an item on each kept one. On a dropped variant: close by reason. An id in an earlier round's snapshot: to the operator. Unclear, or two kept variants wanting different wording of one text: to the operator, before any edit.
4. Wording changes go to the shared writer page first, through the writer's existing apply-change route with an objective, since there is no manifest. The objective gives the exact new text. When the words are the client's own it says so and gives the comment id and date, so the writer marks them approved as it does after a refine. Read the new text back from the writer page and make it an item on every kept variant.
5. With items to apply, write them as `functional` findings with a fail verdict and the accepted audit's handoff id, in files of their own in `_variant-review/` (charting used `client-findings.json` and `client-repairs.json`). The audit's own findings, repairs and summary stay untouched. Run `gate-repairs.ts emit` and `batch-lane.ts repair` with design-variant-batch. Each item holds the comment id, the concrete target and the change, because the worker does not see the snapshot.
6. Always, also after a drop with no changes, run the content check with the original `mockups-prep` handoff as `phase_handoff_path`, then the audit.
7. Close the handled comments by operator reason (leaf close-by-reason).
8. Publish the next round through the normal route.

Facts the change rests on:
- The pretool hook admits steps 5, 6 and 8 on all four blueprints while the checkpoint waits. Charting ran it on the unchanged code: slots/client-round-probe.ts.
- `gate-repairs.ts` refuses a kind it does not know for this phase. `functional` is known, `annotations` is not.
- The dispatch guard, `advance-phase.ts` and `stop-excluded-worker.ts` already read `retired_designs` as not live.
- `check-refine-freshness.ts` compares the later pick with the latest accepted review, which is the last kept round's.
- A pick made before the first publish, followed by an interrupted first publish, stops by name at the missing `final.html`, as it does today.

Exclusions:
- Closing by reason, owned by close-by-reason and used here.
- Keeping several again after a refined page was published.
- The variant plan, its count check, `final.html` and its manifest, and the refine step beyond the two lines named above.
- `gate-repairs.ts`, `batch-lane.ts` and the hooks' admission rules.
- Walks already past their first review.
