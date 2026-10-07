# Direct-route rebuttal B

## F1 · Empty-route local planning does execute its chosen procedure

The merged evidence at `issues/chart/mockup-delivery/slots/direct-route-merged.md:5` says empty-route local planning “only plans.” That is too broad. The contract delegates target choice and then executes the selected subroutines inline (`.claude/workflow/skill-shape-contract.md:92,120`). The mockup skill specifically selects the prep planner when the chosen-design/composition/refine inputs are absent, but selects executable page or refine flows when their inputs exist (`.claude/skills/design-create-mockup/SKILL.md:188`).

Scope the statement to new-candidate creation: the documented local choice for that request is prep, not the variant builder. This does not change the recommendation to use the existing multi-dispatch creation lane, or make an empty route an exemption from the unit mandate (`.claude/workflow/skill-shape-contract.md:127-131`).

## F2 · Options 1b and 2b omit required completion mechanisms from B

The merged standalone-route option and caller-prepared-unit option (`issues/chart/mockup-delivery/slots/direct-route-merged.md:9,13`) omit B's explicit requirement that both still use shared asset preparation, finalization and independent review. My round states those requirements at `issues/chart/mockup-delivery/slots/direct-route-B.md:10,23,25,27`. The risk that a caller can omit staging or requirements is a reason to validate the preparation boundary, not an optional contract.

A builder's outputs are HTML and a per-unit log, followed by a self-check (`.claude/skills/design-create-mockup/subroutines/build/variant-builder.md:143-156`). Finalization separately creates deliverable notes and validates produced outputs, using assignments and the producer handoff (`.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md:53-65`). Rendered review requires assignment and brief metadata and halts without required inputs (`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md:43-52`).

Restore that obligation under both alternatives. A fully prepared unit must carry the preparation facts and current staged assets needed by the normal completion/review contract. A standalone adapter cannot end the creation obligation merely by returning builder `DONE`. Otherwise these alternatives invite a second path that produces HTML without the evidence needed to approve it.

## F3 · The proposed direct flow omits authoritative content verification

The four-dispatch flow at `issues/chart/mockup-delivery/slots/direct-route-merged.md:8` stops at rendered review. The edit rule at `:16` only says to rerun affected review. Neither names the authoritative content-coverage check. The existing blueprint places `test-verify` route `mockup-content` between mockup finalization and rendered review (`.claude/workspaces/website/blueprints/local-business-website.md:77-89`). Content completeness belongs to that verifier, and build-time paragraph census is advisory (`.claude/skills/design-create-mockup/SKILL.md:205,225`).

Add content verification to the assembled Direct Mode/mini-blueprint flow before approval, with a real verifier handoff identifying the producer handoff, writer content manifest and paired mockup outputs. Those are required inputs to the coverage procedure, which fails missing paragraphs and halts unpairable outputs or malformed skip markers (`.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md:35-48`). The stated four-dispatch cost therefore omits a required verification stage.

For targeted edits without a subsequent wired verification phase, retain the existing explicit operator-run coverage requirement before accepting the touched mockup (`.claude/skills/design-create-mockup/SKILL.md:225`). “Affected review” must not silently substitute rendered review or the worker self-check for this check. Otherwise an aesthetically acceptable direct result can lose source content and still reach approval.
