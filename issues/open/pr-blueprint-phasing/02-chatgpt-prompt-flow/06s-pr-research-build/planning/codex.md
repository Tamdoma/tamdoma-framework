# Position

Research build should remain its own sequential issue before QA. The previous combined research/QA shape was conceptually close, but it still allowed one phase to both produce and judge the research. Splitting them gives the workflow a cleaner chain: selected angle -> research bundle -> ChatGPT UI QA -> final deliverables.

The live framework surface now gives this phase a concrete placement contract: `pr-research-build` is a `browser-core` phase in the SEO `data-led-pr-campaign` blueprint, runtime evidence belongs under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, and hard PR deliverables remain outside this phase under `seo/deliverables/pr/`. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`

# Recommended Direction

Create a fixed research-build prompt that runs in ChatGPT UI through the `browser-core` phase and consumes the operator-approved angle handoff. Its output should be the runtime-pack `research-bundle.md`, not final copy. The prompt should force ChatGPT to pick the method that fits the approved angle, gather sources, disclose source access, run calculations or proxy analysis, and structure findings for downstream review.

The method must remain flexible. Some campaigns will produce an index or ranking. Others may produce a trend comparison, access gap, seasonal risk analysis, affordability contrast, or data-backed myth-busting angle. The stable requirement is not one formula; it is a source ledger, declared method, visible calculations or proxy logic, limitations, and structured findings.

Implementation planning should bind the research-build handoff to the existing hook contract instead of inventing a parallel gate. The handoff validator already requires `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, and `ideation_evidence_path`, and each required input must be present in `verified_inputs` for the `pr-research-build` browser-core handoff. `.claude/hooks/validation/validate-handoff-schema.ts`

The bundle shape should reuse the existing runtime template: shared artifact header, `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, `produced_by_phase`, then `Evidence Ledger`, `Method`, `Findings`, and `Limitations`. If the implementation needs richer tables, it should fill those sections with structured content rather than add a second artifact or a universal calculation schema. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`

# Risks

- If research build remains bundled with QA, ChatGPT may defend its own work instead of producing clean evidence for a later challenge.
- If research build also drafts copy, weak findings may become polished prose before anyone checks the numbers.
- If the method is too rigid, the blueprint will keep forcing "index" stories even when another data-led angle is stronger.
- If implementation ignores the existing handoff validator and runtime-pack template, the phase may produce a plausible markdown file that downstream hooks and QA cannot reliably consume.
- If `research-bundle.md` records only narrative findings, QA will have to reverse-engineer source access, method choice, and calculations from prose.

# Simpler Alternative

Keep one `research-qa` issue that both researches and audits. I reject that now because the operator explicitly wants QA after research is done, inside the ChatGPT UI.

# Checklist

- [ ] Research-build handoff uses the existing `pr-research-build` browser-core phase.
- [ ] Handoff inputs include `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, and `ideation_evidence_path`.
- [ ] Required handoff inputs are also listed in `verified_inputs`.
- [ ] Research prompt consumes the selected angle and its evidence requirements.
- [ ] Research prompt saves `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/research-bundle.md`.
- [ ] Bundle uses the runtime-pack header and the existing `Evidence Ledger`, `Method`, `Findings`, and `Limitations` sections.
- [ ] Bundle includes source ledger, method, findings, calculations/proxies, limitations, and blocked-data notes where support is not available.
- [ ] No final copy is produced.
- [ ] QA remains a separate next issue.

## Detailed Planning Notes

The research build prompt should make ChatGPT slow down. It should ask what evidence would make the story publishable before asking for findings. It should force the model to name source types, identify ideal data, record what was actually accessible, and separate true calculations from proxy reasoning.

This phase should also preserve "failed research" as a valid outcome. If the selected angle cannot be supported by accessible data, the bundle should say so and name the blockers. That gives the QA phase something to inspect and gives the operator a clean decision point rather than a thin but confident draft.

The output should be structured enough for another prompt to interrogate. Tables are useful here: sources table, variable table, calculation table, findings table, limitations table. Narrative context is allowed, but the QA phase should not have to reverse-engineer the numbers from paragraphs.

The existing artifact contract deliberately avoids a universal calculation schema, so the research-build plan should not add one. The better contract is section-level completeness: every campaign must show source access, method, findings, limitations, and calculation or proxy logic in the runtime bundle, while allowing the exact method to follow the approved angle.

I would keep the browser rule from earlier phases: do not stop ChatGPT while it is thinking. Research can take time, and the correct behavior is to continue watching or ask it to resume if it appears truncated.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written after explicit QA split.
- 2026-06-05: Strengthened Codex position against the live SEO PR blueprint, runtime-pack template, and research-build handoff validator.

