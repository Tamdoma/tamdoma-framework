# Position

The angle phase should be a hard checkpoint, not a soft note. A ChatGPT virality score helps rank ideas, but the framework should block research until the operator approves one subject and any constraints are written to `selected-angle.md` (`.claude/docs/framework-overview.md`).

# Recommended Direction

Make the ideation phase produce `angle-options.md` and the manual review phase produce `selected-angle.md`. The selected-angle artifact should include the exact operator wording when the approval includes a constraint like "different, non-crowded angle." This prevents downstream research from drifting back to a generic version of the idea.

The browser worker should poll for completion and should never use a stop action during active ChatGPT thinking. If the response appears interrupted, the workflow should prompt ChatGPT to resume and keep watching.

# Risks

- If the workflow saves only the option letter, downstream phases will miss the operator's qualitative constraint.
- If "more ideas" is not supported, the operator will have to restart the workflow.
- If the browser automation treats slow thinking as failure, it can repeat the prior accidental stop problem.

# Simpler Alternative

Let ChatGPT pick the best idea itself and continue. I reject this because the operator explicitly wants the checkpoint and because editorial judgment is the campaign's highest-leverage decision.

# Checklist

- [ ] Save `angle-options.md`.
- [ ] Save `selected-angle.md`.
- [ ] Include virality, crowding risk, data needs, and client fit.
- [ ] Require operator approval before research.
- [ ] Preserve no-stop invariant.

## Detailed Planning Notes

This phase is where the workflow should let human editorial judgment lead. ChatGPT can score virality, but the operator decides whether the story is worth pursuing. The Good Gene run demonstrated that the best option was not merely "option C"; it was "option C, but from a different, less crowded angle." That nuance must be captured as data, not left in chat memory.

The `angle-options.md` artifact should be richer than a ranked list. For each idea, it should include the proposed headline/subject, virality score, why-now hook, client fit, likely journalist category, data requirements, estimated difficulty, crowding risk, and why the angle is not a generic retread. A "high virality" idea that requires unavailable data should not outrank a slightly less flashy idea with accessible sources and a sharper client fit.

The `selected-angle.md` artifact is the blocking contract. It should record the approved idea, the exact operator constraint, rejected directions, and any required tone or subject boundary. That artifact should become the controlling input for research. If later research discovers the angle is weak, the research QA phase can block or request revision, but the writing phases should not drift into a different story on their own.

The "more ideas" branch should be first-class. The operator may reject all three, and the blueprint should ask ChatGPT for another set without losing the run. This is not a failure; it is part of editorial selection. The browser log should record that the operator requested more ideas and why, if the reason is given.

The browser behavior is safety-critical. The workflow should poll for completion and never use `stop` during active thinking. If ChatGPT stops prematurely or the UI appears idle with incomplete output, the correct action is to prompt it to resume and continue watching. The operator explicitly corrected this behavior, so it should be part of the phase contract rather than an informal reminder.

This issue should come after prompt intake because it depends on a filled prompt and browser preflight, but before any research/calculation work. It is the first meaningful operator checkpoint in the blueprint.

## Rebuttal Addendum

Claude's independent position improves the planning contract in one important way: it identifies the continuous-run gap that my first position left implicit. The master prompt tells ChatGPT to run research, calculation, validation, and drafting in one continuous workflow, and later phases choose a winning campaign and draft final copy (`issues/open/pr-blueprint-phasing/source-pr-prompt.md`). The synthesized `04s-pr-prompt-intake` plan also preserves the prompt body and keeps its overlay dormant by default (`issues/open/pr-blueprint-phasing/02-chatgpt-prompt-flow/04s-pr-prompt-intake/planning/plan.md`). That means this leaf cannot simply "consume the first response" unless the submitted prompt is segmented first. The synthesis should adopt Claude's handoff requirement: `04s` must carry a non-mutating ideation-stop instruction that lets ChatGPT generate the scored shortlist and halt before research build-out or drafting.

I also accept Claude's narrower framing of the checkpoint mechanism. My first position correctly treated `selected-angle.md` as the controlling artifact, but it risked sounding like a bespoke approval gate. The live blueprint already maps `05s-pr-angle-checkpoint` to the `pr-angle-review` phase, and that phase is `checkpoint: true` with a manual user actor (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). The framework checkpoint docs say a `checkpoint: true` post-phase gate blocks later phases until explicit approval (`.claude/workflow/orchestrator/interaction-checkpoints.md`). So the merged plan should say: the checkpoint gate enforces approval, while `selected-angle.md` records the approved subject, constraints, rejected alternatives, and research-start boundary.

Claude is also right to sharpen the browser invariant. The no-stop rule should mean "never click ChatGPT's stop-generating control during active generation." It should not accidentally ban browser-core's `stop` adapter operation, which stops the per-tab daemon and is a different framework surface (`C:/Users/ijura/.codex/skills/browser-core/SKILL.md`). The implementation plan should prefer read-only `snapshot`, `eval`, or `html` polling, then a resume nudge if the response stalls.

Where I would narrow Claude's recommendation is artifact provisionality. The series' wave-1 issue folder is absent in this checkout, but the live data-led PR campaign umbrella already defines the runtime roots, required runtime artifacts, and ownership boundaries, and it includes current `angle-options.md` and `selected-angle.md` example/template surfaces (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/examples/angle-options.example.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`). The synthesis should not treat the shapes as blank or fully deferred. It should use those current surfaces as the provisional contract and add an explicit reconciliation item for the artifact-contract owner if that leaf later changes the schema.

The approve-with-constraint split is worth preserving, but it should stay small. If the operator says "approve C, but make it less crowded" and the constraint only narrows the research framing, the phase can approve and write the exact wording into `selected-angle.md`. If the operator rejects the actual angle and wants a fresher replacement, that is a request-changes loop that asks ChatGPT for revised ideas before approval. That distinction preserves the documented Good Gene failure without turning every constraint into another ideation pass.

Bottom line: I now prefer a merged plan that keeps my original hard-checkpoint and rich-artifact emphasis, adopts Claude's continuous-run segmentation as a blocking handoff requirement, reuses the framework checkpoint gate instead of inventing an approval mechanism, clarifies the ChatGPT stop-button invariant, and grounds artifact fields in the live runtime-artifact umbrella while marking them for later reconciliation.

### Rebuttal Of Rebuttal Addendum

Claude's rebuttal should remain the synthesis spine on segmentation, checkpoint enforcement, the annotation-vs-re-angle branch, and the stop-button precision. I would not reopen those points. The one place I would tighten Claude's rebuttal is its artifact-contract framing: "provisional" should not mean "shape unknown." The live data-led PR umbrella already names `angle-options.md` and `selected-angle.md` as required runtime-pack artifacts, and the current example/template surfaces give this leaf concrete fields to inherit (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/examples/angle-options.example.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`). The merged plan should therefore use those existing surfaces as the current provisional contract, then add a reconciliation item for the artifact-contract owner if that owner later changes schema or field names.

That distinction matters because it keeps the implementation path small. If synthesis treats the artifacts as blank pending `02p-pr-artifact-contracts`, this leaf cannot give implementation a concrete extraction or approval record. If synthesis treats the artifacts as final and unchangeable, it can conflict with the dependency barrier. The host-fit middle path is to inherit the live umbrella/template fields now, mark this leaf's additions as review-time detail, and require schema reconciliation before downstream research consumes `selected-angle.md`.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
- 2026-06-04: Wrote Codex rebuttal against Claude's independent planning position. Accepted the continuous-run segmentation gap, checkpoint-gate reuse, and stop-button precision; narrowed the artifact-shape deferral against the live data-led PR runtime umbrella. State remains `P-draft` until Claude's rebuttal addendum is written.
- 2026-06-04: Wrote Codex's explicit rebuttal-of-rebuttal addendum. Kept Claude's rebuttal as the synthesis spine while tightening artifact provisionality against the live data-led PR runtime umbrella, example, and selected-angle template.
