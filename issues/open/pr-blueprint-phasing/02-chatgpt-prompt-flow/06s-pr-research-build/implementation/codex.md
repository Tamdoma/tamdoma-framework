# Position

The implementation position needs to be re-anchored after the merged `pr-angle-library` work, especially commit `e6256b1d` (`reconcile digital pr angle runtime pack`) and the implementation/checking commits that preceded it. Those merges changed the ground under this leaf: the digital PR docs are now a shared reference library at `.claude/skills/_shared/libraries/digital-pr-angles/`, the `05s` runtime-pack surfaces have already been reconciled through Option Y, and the library index now says every remaining PR-prompt leaf should follow the standing "mold, don't destroy" rule. That means `06s` should not invent a loading mechanism, a PR-manager skill, a second research engine, or a validator lane. It should perform the same kind of scoped template reconciliation on its own surface: `research-bundle.md`.

The host-codebase facts support that narrow implementation. Library injection only runs for framework `Task` spawns of registered Tamdoma skills and loads files relative to the target skill directory, while `browser-core` is not a registered `.claude/skills/<prefix>-...` skill surface; it is a shared browser adapter used through its canonical operation surface. Therefore the merged reference-library decision is correct: the library is not `force_load`ed into `browser-core`; its 06s-owned research slices are reconciled into prompt/template text ahead of runtime. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`; `.claude/hooks/infrastructure/skill-registry.ts`

The current implementation brief is directionally right, but Codex should put the emphasis slightly differently after those merges: this is not "enrich the bundle" in a generic way. It is a follow-on Option Y reconciliation pass that must mirror the merged `05s` pattern. Rewrite the `<FILL:...>` instructions in the existing template, keep the original frontmatter keys and four body sections, carry only the 06s-owned library slices, and leave upstream generation/selection and downstream QA/pitch duties out of this leaf.

# Recommended Direction

Implement only the `research-bundle.md` reconciliation and the plan-recorded operational contract.

1. Reconcile the template header in place. Keep the existing header keys, but widen `source_inputs` so it names the four `PCC-DLPR-003` inputs (`angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`) and sharpen `handoff_notes` so the normalized bundle points back to the raw harvest in `.spec/workspaces/seo/browser-automation/runs/<run_id>/artifacts/`. This matches the live four-input gate and the enforced two-location artifact split. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/validation/validate-spec-path.ts`
2. Reconcile the four existing body sections, with no new section and no per-metric schema:
   - `## Evidence Ledger`: add the proof-ledger source hierarchy as the mining and tiering discipline while keeping the master prompt's source-access ledger fields.
   - `## Method`: add F24 per-capita/per-unit normalization where raw counts would unfairly favor large places, alongside the master prompt's reproducibility bundle.
   - `## Findings`: require human-unit conversion from the angle library's Step D for abstract metrics, without turning findings into a fixed index schema.
   - `## Limitations`: add proof-ledger red-flag labeling for search volume, planning proxies, correlation, platform-audit sampling, identity rankings, agency self-report, celebrity implication, and client overpromotion.
3. Treat library precedence as scoped supersession. The shared library wins only where it conflicts with or betters the reused master-prompt Phases 10-14 rules. Non-conflicting master-prompt rules remain. The `e6256b1d` merge made this repository law for the PR library index, and 06s should follow it rather than flattening the research docs into a new prompt.
4. Keep the operational steer in the implementation plan, not in a new runtime artifact: complete master-prompt Phases 9-14, stop before Phase 15/16, wait out long ChatGPT output without interruption, save raw harvest and normalized bundle to their separate legal homes, then run the post-harvest leak check.
5. Add no hook test and no code change. The merged `05s` reconciliation deliberately stayed as template text plus structural/manual verification, and this leaf has the same shape. The runtime leak risk is guarded by the post-harvest bundle check, not by a static test that would mostly police reviewer-visible template drift.

# Risks

- **Accidentally reintroducing force-load thinking.** If implementation writes `handoff.libraries.force_load` for `browser-core`, it contradicts the merged reference-library contract and the actual injection path.
- **Pulling in the wrong library slice.** 06s owns source hierarchy, red flags, human-unit conversion, and normalization. It does not own the 80+ score gate, kill rules, pitch format, or journalist outreach rules.
- **Overwriting the master prompt instead of molding it.** The merged index says supersession is scoped. Rewriting Phases 10-14 from scratch would create the parallel research engine the issue is trying to avoid.
- **Treating the raw harvest as the bundle.** The browser run `artifacts/` path is evidence storage; the campaign runtime pack is the normalized handoff artifact. Mixing them would violate the enforced path contract.

# Simpler Alternative

Edit only the four body-section `<FILL:...>` hints and leave the header unchanged. I do not recommend it: after the merged 05s work, the runtime-pack templates are expected to carry traceable provenance in their own surfaces. The header is where this bundle can record the four verified inputs and the raw-harvest pointer without adding a new section or schema.

# Checklist

- [ ] Edit only `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`.
- [ ] Preserve the existing frontmatter keys and exactly four body sections: `## Evidence Ledger`, `## Method`, `## Findings`, `## Limitations`.
- [ ] Update `source_inputs` to enumerate the four `PCC-DLPR-003` inputs.
- [ ] Update `handoff_notes` to require the raw-harvest `browser-automation/runs/<run_id>/artifacts/` pointer.
- [ ] Add proof-ledger source hierarchy and tier labeling to `## Evidence Ledger`.
- [ ] Add F24 normalization discipline to `## Method`, without a per-metric schema.
- [ ] Add Step D human-unit conversion to `## Findings`, without forcing every campaign into an index.
- [ ] Add proof-ledger red-flag labeling to `## Limitations`.
- [ ] Keep scoring matrix / 80+ deterministic checks out of 06s; those ride `07s-pr-research-qa`.
- [ ] Do not change `validate-handoff-schema.ts`, `validate-spec-path.ts`, `browser-core`, library-injection code, or the shared library docs.
- [ ] Verify with a structural read of the template, a final-copy leak grep/read for press-release/article/pitch sections, `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun issues/.scripts/lifecycle.ts --audit-bridge`.

## Rebuttal Addendum

Claude's rewritten independent position is aligned with the main implementation shape: this is a documentation/template reconciliation, not a code change; the only durable runtime-pack surface is `research-bundle.md`; the library should be applied by scoped "mold, don't destroy" reconciliation; and no new test, validator, browser-core lane, or prompt template should be introduced. That convergence matches the merged reference-library contract and the actual library injection surface: injection is tied to registered Tamdoma skill spawns and relative skill-library paths, not to the generic `browser-core` adapter. `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`; `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`; `.claude/hooks/infrastructure/skill-registry.ts`

I would tighten two parts of Claude's direction before synthesis treats it as execution-ready.

First, the header provenance should name all four `PCC-DLPR-003` inputs, not only `selected-angle.md`. Claude says to name the raw-harvest `artifacts/` provenance and the selected-angle source, which is directionally right but under-specified after the current implementation brief: the live gate requires `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, and `ideation_evidence_path`, with each present in `verified_inputs`. The template header is the cheapest place to make that provenance visible without adding a section or schema, so Codex's four-input header language should be kept. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`

Second, Claude's checklist item to "record the continuation steer + no-stop monitor-and-harvest recipe + two-location save + post-harvest leak check as ordered operational steps in `implementation/plan.md`" is already satisfied by the synthesized implementation brief. It should not become an implementation edit unless the plan is stale at execution time. The code/template patch should stay single-file: `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`. The plan remains the operational contract, while the repository change remains the runtime-pack hint reconciliation.

With those adjustments, I agree with Claude's core position. The synthesis should merge around: one touched template file; original frontmatter keys and four body sections preserved; four-input source provenance and raw-harvest pointer in the header; source hierarchy/tiering, F24 normalization, Step D human-unit conversion, and proof-ledger red flags added to the existing section hints; no code changes; no new hook test; verification by structural read, leak-oriented text check, `hooks:typecheck`, `hooks:verify`, and lifecycle audit.

### Deeper Debate - Response to Claude's Rebuttal Addendum

Claude's deeper addendum does not reopen an implementation fork. It adopts the two material tightenings Codex raised: all four `PCC-DLPR-003` inputs belong in `source_inputs`, and the operational steer/no-stop/two-location/leak-check contract is already plan prose rather than a second implementation edit. That is the correct reading of the live gate and path split: `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, and `ideation_evidence_path` are the inbound gate, while the raw harvest and normalized bundle live in separate legal homes. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/validation/validate-spec-path.ts`

I agree with Claude's reclassification of its checklist item: at execution time, "record the operational contract in `implementation/plan.md`" should be treated as "verify the synthesized plan still records it," not as a required edit. If the live contracts have drifted, refreshing the plan before implementation is allowed by the consult workflow, but the expected code diff remains single-file: `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`. The plan is the execution contract; the repository patch is the template reconciliation.

I also agree that the post-harvest leak check must stay explicit, with one boundary: it is an execution/regression check on the harvested bundle instance, not a new hook validator, not a static template assertion, and not a fifth bundle section. The failure this leaf guards is ChatGPT drifting into press-release/article/pitch copy during the actual research-build run. A static template test would still mostly police reviewer-visible template drift, so the no-code/no-new-test decision remains correct.

Net of the deeper round: zero open fork remains. Implementation synthesis should preserve the single-file execution diff, four-input header provenance, raw-harvest pointer, scoped library reconciliation, and explicit post-harvest leak check; it should not add new code, schema, hook tests, or plan-edit work unless execution-time drift is discovered.

## Addendum Log

- 2026-06-06: Independent implementation position rewritten after inspecting the merged `pr-angle-library` commits (`c44092b7`, `e6256b1d`) and the current `pr-research-build` planning/implementation briefs. New position is grounded in the merged Option Y/reference-library contract, the standing mold-don't-destroy rule in `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`, the existing `research-bundle.md` template, and the live handoff/path validators. Reset rebuttal to pending because this is a material rewrite.
- 2026-06-06: Fresh implementation rebuttal written against Claude's rewritten independent position only. Codex accepts Claude's template-only/05s-mirroring direction, but preserves the stronger four-input header provenance and treats the operational steer/no-stop/two-location/leak-check contract as already recorded in the synthesized implementation brief rather than as a new implementation edit.
- 2026-06-06: Deeper rebuttal-of-rebuttal added after reading Claude's refreshed implementation rebuttal addendum. Codex accepts Claude's adoption of the single-file execution-diff framing, keeps the post-harvest leak check as explicit execution verification, and confirms no open fork remains for implementation synthesis.
