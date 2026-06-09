# Position

Codex's implementation position is that this leaf should first repair the execution brief before anyone executes it. The current `implementation/plan.md` still reads like the older sketch: it says to add or update a QA prompt/subroutine, submit it through ChatGPT UI, save `research-qa.md`, and block final copy phases unless status approves. That is directionally right, but it is not precise enough after planning synthesis because it can accidentally create a new prompt file, a new subroutine, or an automated status gate this leaf does not own.

The lowest-complexity implementation path is a reconciliation-only plan update plus a browser-core QA run contract. The live campaign blueprint already makes `pr-research-qa` a checkpointed `browser-core` phase, and its constraints defer a status-field code gate to `03p-pr-skill-contracts` rather than owning it here. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

No runtime-pack template currently gives this leaf a durable QA-prompt home. `source-prompt.md` captures the operator request, `filled-prompt.md` is the submission-ready angle-generation prompt with a Dormant Overlay that forbids scoring criteria and lead-selection rules, and `research-qa.md` is the verdict output, not a prompt input surface. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/source-prompt.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`

So my position is: do not add a standalone QA prompt file in this leaf. Instead, implementation synthesis should rewrite `implementation/plan.md` so the QA instructions live as the phase execution contract/browser-core handoff text, while the only durable runtime artifact produced by the QA turn is the existing `research-qa.md` verdict. The actual ChatGPT UI submission can still be explicit and repeatable: assemble the prompt from `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the digital-PR library checks, then require the model to emit the existing `research-qa.md` frontmatter and body shape exactly. `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

# Recommended Direction

Rewrite the implementation plan around four workstreams.

First, replace the broad "add or update QA prompt/subroutine" language with a no-new-artifact browser-core run contract. The plan should state that this leaf does not create a `qa-prompt.md`, does not modify `source-prompt.md` or `filled-prompt.md`, and does not install a PR-domain skill. The global `browser-core` skill is already the shared browser automation lane with a unified adapter for `navigate`, `type`, `eval`, `snapshot`, `screenshot`, and related operations, so the QA step can be executed as a UI prompt without a repo-local browser skill. `C:/Users/ijura/.codex/skills/browser-core/SKILL.md`

Second, make the QA prompt assembly concrete. The browser-core handoff text should instruct ChatGPT to consume `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the relevant `digital-pr-angles` library rules. `research-bundle.md` already carries the source ledger, method, findings, limitations, calculation notes, source tiers, and red-flag framing; `selected-angle.md` carries the chosen claim and evidence requirements; `angle-options.md` carries the scorecard and kill-rule scaffold. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`

Third, bind the output to the existing `research-qa.md` contract, not to a new schema. The schema fixes `_schema_version: "1.0.0"`, `status` as exactly `approved`, `revise`, or `blocked`, and `issues_found[]` entries with `severity`, `artifact`, `finding`, and `required_action`; the template already provides `## Verdict`, `## Checks`, and `## Required Repairs`. `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`

Fourth, state the gate honestly. Final copy is blocked today by checkpoint #3, `PCC-DLPR-005`, and the writer templates' required `consumed_research_qa` frontmatter, not by an automated `status == approved` parser inside this leaf. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`

# Risks

The main implementation risk is scope creep disguised as helpfulness. Adding a new prompt artifact, schema field, validation script, or PR-domain skill would cross the planning decision and the artifact-contract ownership boundary. `.claude/workspaces/seo/data-led-pr-campaign/README.md`

The second risk is under-specifying the QA turn. If the plan merely says "check the research," ChatGPT may review prose fluency instead of re-scoring the selected angle, applying kill rules, auditing source tiers, recalculating numbers, and checking proxy boundaries. The digital-PR library already names the scorecard, 80+ approval gate, kill rules, source hierarchy, and red flags this phase must apply. `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-proof-ledger.md`; `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`

The third risk is overstating enforcement. The strict `status` field is useful and future-machine-readable, but this leaf should not claim a runtime code gate exists when the blueprint defers that owner to `03p`. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

# Simpler Alternative

The simpler alternative is to leave `implementation/plan.md` mostly intact and only append the planning synthesis as guidance. I do not recommend that. It would preserve stale language that invites a new prompt file and an automated gate, which are exactly the two traps the planning synthesis resolved.

If time is tight, the smallest acceptable implementation synthesis is a plan-only rewrite: no code, no schema, no template changes, just a precise execution plan that says how browser-core submits the QA prompt, which inputs it consumes, what `research-qa.md` must contain, and how checkpoint #3 carries the decision forward.

# Checklist

- [ ] Rewrite `implementation/plan.md` before execution so it matches the synthesized planning contract.
- [ ] Remove or narrow "add/update QA prompt/subroutine" wording so it cannot authorize a standalone QA prompt file, a PR-domain skill, or a new schema.
- [ ] Choose the operator-composed/browser-core handoff lane for this leaf: durable instructions in the implementation plan or phase handoff, durable output in `research-qa.md`.
- [ ] State explicitly that `source-prompt.md` and `filled-prompt.md` are not the QA prompt landing surface.
- [ ] Require the browser-core QA prompt to consume `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the relevant `digital-pr-angles` library files.
- [ ] Require the prompt to re-score the selected angle against the scorecard and 80+ gate.
- [ ] Require the prompt to apply kill rules as disqualifiers.
- [ ] Require the prompt to audit source hierarchy, source tiers, unresolved markers, sampling limits, and red flags.
- [ ] Require the prompt to recalculate or sanity-check formulas, weights, denominators, rankings, human-unit conversions, and proxy boundaries.
- [ ] Require the output to use the existing `research-qa.md` frontmatter and body structure exactly.
- [ ] Put evidence of the checks in `## Checks`; put required repairs in `issues_found[]` and `## Required Repairs`.
- [ ] Preserve `status` semantics exactly: `approved`, `revise`, or `blocked`.
- [ ] Define live blocking as operator checkpoint #3 plus `PCC-DLPR-005` plus downstream `consumed_research_qa` fields.
- [ ] State that automated `status == approved` enforcement remains deferred to `03p` and is not implemented by this leaf.
- [ ] Verification: inspect the rewritten implementation plan for absence of new artifact/schema/code-gate instructions.
- [ ] Verification: confirm every asserted runtime artifact path exists in the runtime pack.
- [ ] Verification: confirm the planned `research-qa.md` frontmatter conforms to `research-qa.schema.json`.
- [ ] Verification: confirm downstream writer templates still require `consumed_research_qa`.

## Rebuttal Addendum

Claude's independent implementation position is right to tighten my browser lane wording. My independent position used "global `browser-core` skill" as shorthand because the campaign manifest names `skill: browser-core`, but the host-codebase browser policy is stricter than that shorthand: framework browser work must route through `connectors/browser-automation` as the Tier 1 entrypoint, and raw browser-core adapter calls are forbidden alternatives unless a documented exception exists. `.claude/docs/browser-default.md`; `.claude/skills/_shared/subroutines/connectors/browser-automation.md`

So I adopt Claude's correction for synthesis: the execution brief should say this is a `browser-core` blueprint phase driven through the shared connector surface, not a direct call to the global browser-core script. That change strengthens the plan rather than changing its shape, because the connector still exposes the same canonical operations needed for the ChatGPT UI turn while keeping engine choice inside the shared browser automation layer. `.claude/skills/_shared/subroutines/connectors/browser-automation.md`

I also agree with Claude's resolution of the open prompt-surface item. The QA prompt should be composed ephemerally at the phase turn from `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the `digital-pr-angles` library checks; no `qa-prompt.md` should be added, and neither `source-prompt.md` nor `filled-prompt.md` should be repurposed. The runtime pack defines `source-prompt.md` as intake, `filled-prompt.md` as angle-generation prompt material whose Dormant Overlay forbids scoring criteria, and `research-qa.md` as the verdict output. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/source-prompt.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`

Where I would keep synthesis careful is the word "execute." In the consult workflow, this pass should not perform a live campaign QA run; it should repair `implementation/plan.md` into an execution-grade contract so the later `implement-issue` pass can run it. Claude's own position names the same stale-plan hazard: the current brief still says "Add or update the QA prompt/subroutine" and "Build QA prompt," which can be read as authorizing a new durable prompt artifact. The implementation synthesis should rewrite those lines before any runtime work begins.

I also agree that leaf 11 owns any browser-run manifest or browser-run log schema. This leaf may drive the ChatGPT UI through the connector during execution, but its durable output remains the filled `research-qa.md`; durable evidence of what was checked belongs in `source_inputs`, `## Checks`, `issues_found[]`, and `## Required Repairs`, not in a new browser-recording artifact or a schema invented here. `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`

My synthesized recommendation is therefore: adopt Claude's connector-first browser lane, keep my plan-first reconciliation sequencing, and make the implementation brief explicit that this leaf creates no new prompt file, no schema bump, no status parser, no PR-domain skill, and no browser-run artifact. The later execution should compose the QA prompt at the ChatGPT UI turn, require visible rule application in `## Checks`, write the existing `research-qa.md` contract verbatim, and describe live blocking as checkpoint #3 plus `PCC-DLPR-005` plus downstream `consumed_research_qa`, with automated `status == approved` enforcement still deferred to `03p`. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/journalist-pitch.md`

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-09: Codex wrote the initial independent implementation position. Recommended a plan-first reconciliation that keeps QA instructions in the browser-core phase handoff/implementation plan, produces only the existing `research-qa.md` artifact, and leaves automated status gating to the deferred `03p` owner.
- 2026-06-09: Codex wrote its `## Rebuttal Addendum` against Claude's independent implementation position. Adopted the connector-first browser lane correction (`connectors/browser-automation` as Tier 1), preserved plan-first reconciliation before runtime execution, and kept the durable output limited to the existing `research-qa.md` verdict.
