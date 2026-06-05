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

Claude is right that this leaf should not invent a second research engine. The source prompt already carries the research-question, source-mining, methodology, analysis, findings, calculation-gate, proxy, and blocked-data instructions, so implementation should treat the research-build prompt as a boundary and harvesting steer over the approved-angle conversation rather than a wholesale replacement for Phases 9-14.

I would incorporate that insight into the plan, with one correction: the harvested `research-bundle.md` should stay in the live data-led PR campaign runtime pack, not move to the generic browser dry-run folder. The SEO PR contract defines `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` as the runtime handoff pack and lists `research-bundle.md` as a required runtime artifact there; browser-run manifests are separate evidence references, not the bundle's home. `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/hooks/validation/validate-spec-path.ts`

The same distinction appears in the handoff tests: `pr-research-build` writes `deliverable_dir` to `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, while `ideation_evidence_path` points to `.spec/workspaces/seo/browser-automation/runs/<run_id>/manifest.json`. That supports a merged contract where raw ChatGPT/browser evidence can live under `browser-automation/runs/`, but the downstream QA artifact remains the campaign runtime-pack `research-bundle.md`. `.claude/hooks/tests/test-workspace-state-scoping.ts`

I also would not loosen the bundle shape as far as Claude's simpler alternative suggests. The current runtime template already gives a small method-agnostic section contract: frontmatter plus `Evidence Ledger`, `Method`, `Findings`, and `Limitations`. Keeping those anchors does not create a universal calculator; it gives QA stable places to inspect variable methods without reverse-engineering a pasted transcript. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`

The synthesis should therefore combine the positions this way: use a continuation steer that references the master prompt's Phases 9-14 and stops before final-copy phases; harvest raw response evidence into the browser run evidence path; write the normalized `research-bundle.md` into the data-led PR campaign runtime pack; require the existing handoff inputs and `verified_inputs`; and preserve the no-final-copy boundary before research QA.

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal lands in the right place after checking the live surfaces: the remaining synthesis job is no longer a broad fork between our positions, but a wording pass that preserves the strongest boundary controls without weakening the existing framework contracts.

I accept Claude's refined stop-boundary point. The manifest already separates `pr-research-build`, checkpointed `pr-research-qa`, and the final-copy phases, so the plan should not describe this leaf as inventing the whole phase separation. It should describe this leaf as enforcing the in-phase stop: complete the source prompt's Phases 9-14, harvest the research, and verify the harvested bundle does not contain press-release, article, or journalist-pitch sections before handing off. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

I also accept the no-stop monitor-and-harvest constraint as an implementation requirement, with one scoping note: it belongs in the browser-core behavior for the long research/calculation response, not in the artifact schema. The phase may wait, continue a truncated response, snapshot, and extract; it should not cancel or interrupt ChatGPT while Phase 13-style calculation work is still running. The recorded browser evidence can stay under `browser-automation/runs/`, while the normalized QA-facing artifact remains the runtime-pack `research-bundle.md`. `.claude/docs/browser-packs.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`

The only correction I would keep against Claude's refined position is on continuation language. Same-conversation continuation is a useful tactic when the browser thread is still live, but it must stay optional. The live handoff validator and regression test make the phase artifact-driven: `pr-research-build` is valid only when the four required inputs exist and are listed in `verified_inputs`, and the output directory is the data-led PR campaign runtime pack. That means implementation can reconstruct the research prompt from verified artifacts without depending on volatile ChatGPT conversation memory. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/tests/test-workspace-state-scoping.ts`

So my final position after the rebuttal round is narrower: synthesize Claude's stop/leak/no-stop controls into the plan, but keep Codex's placement, template, and handoff contract as the authoritative spine. The master prompt is the research-content engine; the runtime-pack template is the container; the handoff validator is the phase gate; and same-conversation continuation is an optimization, not an invariant.

## Addendum Log

- 2026-05-27: Initial Codex planning position written after explicit QA split.
- 2026-06-05: Strengthened Codex position against the live SEO PR blueprint, runtime-pack template, and research-build handoff validator.
- 2026-06-05: Added Codex rebuttal against Claude's planning position, accepting the continuation-boundary insight while preserving the live runtime-pack and handoff-validator contract.
- 2026-06-05: Added Codex rebuttal-of-rebuttal addendum, accepting Claude's refined stop/leak/no-stop controls while keeping the artifact-driven runtime-pack and handoff-validator spine.
