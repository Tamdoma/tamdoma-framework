# Position

The QA phase should stay explicit, sequential, and browser-core-driven, but the planning position needs to be stronger than "ask ChatGPT to double-check the bundle." The current framework already has `pr-research-qa` as a `browser-core` checkpoint after `pr-research-build`, and its manifest constraint says research findings must pass this phase before press release, research article, or journalist pitch writing proceeds. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

The narrow planning move is to make `07s-pr-research-qa` reconcile three existing contracts instead of creating a parallel QA path: the live blueprint phase, the runtime-pack `research-qa.md` schema/template, and the digital PR reference library. `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md` `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

# Recommended Direction

Keep `research-qa.md` as the blocking artifact and use the existing frontmatter contract: `_schema_version: "1.0.0"`, `status: approved | revise | blocked`, `source_inputs`, `handoff_notes`, client/run identity, `produced_by_phase`, and `issues_found[]`. Do not add a new universal calculation schema in this leaf, because the research bundle contract deliberately keeps methods campaign-specific while still requiring ledger, method, findings, limitations, and calculation notes. `.claude/workspaces/seo/data-led-pr-campaign/README.md` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`

The ChatGPT UI QA prompt should consume at minimum `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the digital PR reference library surfaces relevant to this phase. It should ask ChatGPT to do five concrete checks:

1. Re-score the lead angle against the angle scoring matrix and confirm the 80%+ approval gate still holds after research, not only during angle selection.
2. Apply the kill rules against the completed bundle, especially weak/unverifiable data, missing visual/local/identity hooks, unclear methodology, and high legal/medical/financial risk.
3. Audit the proof ledger: source hierarchy, source-access notes, source tiers, unresolved-source markers, and red-flag source claims.
4. Recalculate or sanity-check every numerical claim, denominator, ranking, formula, weight, proxy boundary, and human-unit conversion the bundle exposes.
5. Decide whether final-copy phases may proceed, must return to research build, or must return to angle selection.

The body of `research-qa.md` should carry the richer review narrative, while `issues_found[]` carries the machine-readable repair list. That preserves the existing schema and still gives downstream phases a deterministic status field to consume. `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`

Status mapping should be strict:

- `approved`: no blocking or high-severity research defects remain, the lead angle still clears the scoring gate, no kill rule applies, and limitations are explicit enough to travel into all final copy.
- `revise`: the angle remains viable, but the bundle needs specific repairs to numbers, source framing, method explanation, limitations, or claim wording.
- `blocked`: the method, source availability, angle viability, or risk profile cannot support final PR copy without returning to angle selection or substantially rebuilding the research.

This should not become a new PR-domain skill or a browser-pack promotion. The blueprint already names `browser-core` as the browser automation lane, and the digital PR library index explicitly says reconciliation edits land on per-leaf runtime-pack surfaces with library precedence, not through force-loading the library into browser-core. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

# Risks

- The current `research-qa.md` schema does not have structured fields for scorecard totals, kill-rule results, or proof-ledger coverage. That is acceptable for this leaf if those details live in the markdown body and only `status` plus `issues_found[]` drive blocking.
- If implementation tries to encode every campaign-specific calculation into schema, it will fight the research-boundary contract and make the workflow brittle.
- If the prompt only says "double-check the research," it will miss the newer library-precedence requirement and under-enforce angle viability after the research exists.
- If QA treats the 80% score as the only gate, it may approve a high-scoring angle that still fails a kill rule or proof-ledger red flag.
- If final-copy phases read prose instead of the explicit `status`, downstream blocking will stay ambiguous.

# Simpler Alternative

The simpler alternative is to keep the old plan: prompt ChatGPT with `research-bundle.md`, ask for number/source/method review, and save a status-only `research-qa.md`. I reject that as under-specified now because the repo already has a runtime QA schema and a digital PR library that assigns this leaf the scoring-matrix-as-QA-check responsibility. `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

# Checklist

- [ ] Preserve `pr-research-qa` as the sequential checkpoint after `pr-research-build`.
- [ ] Preserve `browser-core` as the only browser automation lane for the ChatGPT UI QA interaction.
- [ ] Keep `research-qa.md` on the existing schema version unless implementation deliberately changes and migrates the runtime artifact contract.
- [ ] Require QA source inputs to include `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the relevant digital PR reference-library surfaces.
- [ ] Prompt ChatGPT to re-score the selected angle against the scoring matrix and 80%+ gate.
- [ ] Prompt ChatGPT to apply the kill rules after research is complete.
- [ ] Prompt ChatGPT to audit proof-ledger source hierarchy, source tiers, source-access notes, unresolved markers, and red flags.
- [ ] Prompt ChatGPT to recalculate or sanity-check numerical claims, formulas, rankings, denominators, weights, proxies, and human-unit conversions.
- [ ] Write `issues_found[]` entries for every required repair with severity, artifact, finding, and required action.
- [ ] Treat `approved`, `revise`, and `blocked` as the only downstream status values for final-copy gating.
- [ ] Keep richer QA reasoning in the markdown body instead of inventing a universal calculation schema.
- [ ] Make `approved` mean final-copy phases may proceed only with the stated limitations carried forward.
- [ ] Make `revise` return to research build unless the required action explicitly says angle selection must be reopened.
- [ ] Make `blocked` return to angle selection or major research rebuild before final copy can proceed.

## Rebuttal Addendum

Claude's position usefully corrects the main planning risk: this leaf should not rebuild `research-qa.md`, change its schema, or invent a new PR-domain skill. I agree with the core reframing that the phase is reconciliation work over already-merged surfaces: the blueprint already names `pr-research-qa` as a `browser-core` checkpoint, the runtime pack already ships `research-qa.md`, and the schema already constrains `status` plus `issues_found[]`. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md` `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`

I also accept Claude's correction on the status gate. My independent position said downstream phases should consume the deterministic `status`, but the live manifest only owns that today through checkpoint approval, `PCC-DLPR-005`, and writer artifacts that require `consumed_research_qa`; the automated `status == approved` gate is explicitly deferred to the `03p` owner and should not be quietly built here. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `.claude/workspaces/seo/data-led-pr-campaign/README.md`

The place I would tighten Claude's recommendation is the prompt-surface wording. Claude says to locate QA phase text on `source-prompt.md` / `filled-prompt.md`, but the current runtime-pack templates do not expose a dedicated QA prompt section there: `filled-prompt.md` carries the immutable master-prompt reference, filled variables, anti-index steering, and dormant overlay, while `research-qa.md` carries the verdict body. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`

So synthesis should preserve Claude's "no new artifact, no force-load, no standalone master prompt" rule, but word the implementation target as "the existing ChatGPT submission/prompt surface for the QA turn, plus the `research-qa.md` verdict template" rather than hard-coding `source-prompt.md` or `filled-prompt.md` as the only edit location. That keeps Option Y intact while avoiding a file-specific instruction the live templates do not yet prove.

On deterministic checks, Claude's definition is right: this is rule-bound LLM QA through `browser-core`, not an executable validator. The plan should still require the QA output body to show enough evidence that the fixed rules were actually applied: the re-score against the 80+ gate, kill-rule result, proof-ledger/source-tier audit, recalculation notes, and proxy-boundary review should appear in `## Checks`, while only repairs belong in `issues_found[]`. `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`

Net: Claude's reconciliation posture should lead synthesis, with two Codex refinements carried forward. First, do not over-name a QA prompt file unless implementation confirms the actual runtime prompt surface. Second, make the human checkpoint semantics strict even without an automated status gate: `approved` proceeds, `revise` loops back to research build or a QA rerun after repair, `blocked` returns to angle selection or major research rebuild, and any proxy approval must be an explicit operator override recorded in `handoff_notes`.

### Second-Round Rebuttal (2026-06-09)

Claude's rebuttal is right if "consumer" means an automated code gate: no PR skill currently inspects `research-qa.md` and rejects final-copy phases on `status != approved`. The synthesis should carry that correction exactly, because the manifest defers the automated status-field owner to `03p` and this leaf must not smuggle in a new validator. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

The overcorrection would be to say the `status` field is merely future-ready or currently unconsumed. The live workflow already consumes it procedurally: the manifest says research findings must pass `pr-research-qa`, user checkpoint #3 approves research readiness before final copy, `PCC-DLPR-005` is the research-QA-to-press-release handoff, and every writer template carries `consumed_research_qa`. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`

So the synthesis wording should split the distinction cleanly: `status` is the authoritative QA verdict presented at checkpoint #3 and carried through handoff/writer frontmatter today; automated status inspection remains deferred and unowned. That wording prevents an implementer from building the deferred gate here without making the verdict sound decorative.

One earlier Codex caveat still needs to survive Claude's rebuttal. Claude adopted the broader source-input set and strict status mapping, but did not correct its independent checklist's hard-coded `source-prompt.md` / `filled-prompt.md` prompt target. The runtime pack proves `filled-prompt.md` is the original submission-ready prompt/reference artifact, while `research-qa.md` owns the verdict body; it does not prove a dedicated QA prompt section inside `source-prompt.md` or `filled-prompt.md`. `.claude/workspaces/seo/data-led-pr-campaign/README.md` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md` `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`

Net for the deeper round: adopt Claude's automated-gate correction, keep `status` operationally authoritative at the checkpoint, and preserve the prompt-surface caveat until implementation identifies the actual QA ChatGPT submission surface.

## Addendum Log

- 2026-05-27: Rewritten after operator requested explicit post-research ChatGPT UI QA phase.
- 2026-06-09: Strengthened Codex's independent planning position against the current runtime artifact contract and digital PR angle library reconciliation rule. Rebuttal remains pending because Claude's independent planning position has not been written.
- 2026-06-09: Added Codex rebuttal to Claude's independent planning position. Accepted the reconciliation-not-construction framing and status-gate correction; tightened the prompt-surface target so synthesis does not hard-code an unproven QA prompt file.
- 2026-06-09: Added Codex second-round rebuttal after Claude's rebuttal. Clarified that `status` is operationally consumed by checkpoint and handoff flow today, while automated status inspection remains deferred and unowned.
