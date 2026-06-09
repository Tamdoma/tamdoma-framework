# Implementation Brief

## Inherited Intent Snapshot

Requested change: Reconcile this leaf's execution brief so the post-research ChatGPT-UI QA phase drives `browser-core` to apply the `digital-pr-angles` rule set to the already-built research and emits one `research-qa.md` verdict — reusing every merged contract verbatim.

Execution outcome sought: A precise, execution-grade `implementation/plan.md` that `implement-issue` lands as this reconciliation leaf's durable framework contract without inventing a new prompt file, schema, skill, or code gate; the later campaign runtime QA submission then produces only the existing `research-qa.md` verdict under the run root.

Why this implementation matters now: The workflow needs a separate quality gate that re-checks numbers, sources, and methodology after first-pass research is done. The seeded brief predated planning synthesis and still reads as if a QA-prompt artifact is being authored; executed literally it would create exactly the standalone prompt file the planning non-goals forbid.

Constraints and exclusions: Do not gather first-pass research (`06s`). Do not re-run angle selection (`05s`). Do not draft final copy (`08p`/`09p`/`10p`). Do not redefine `research-qa.md` or bump its schema (the `02p` migration boundary). Do not create a standalone QA-prompt file or `force_load` the library onto `browser-core`. Do not build an automated `status == approved` code gate (deferred to `03p`). Do not define the browser-run manifest/log (leaf `11p`). Do not bypass `browser-core`; drive it only through the Tier-1 connector.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The lowest-complexity path here is zero new files: the QA rules live durably in the `digital-pr-angles` library and the QA prompt is composed at the phase turn.

Execution trigger: This phase produces the reconciled plan now. The live QA run starts later when an operator runs a real campaign, and only once `research-bundle.md`, `selected-angle.md`, and `angle-options.md` exist under that campaign run root.

## Implementation Scope

This is a **reconciliation leaf**, not a build leaf. The deliverables of this phase are the corrected execution plan below and the durable framework contract landed in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Constraints` #1; the browser-core run it describes happens during a later live campaign run, not during issue implementation.

- Reconcile this brief's stale "add/build the QA prompt" wording to the approved planning decision: no new prompt artifact; QA rules are applied at the ChatGPT-UI turn from the `digital-pr-angles` library.
- Land the durable framework QA-check contract in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Constraints` #1.
- Specify how the `pr-research-qa` phase drives the ChatGPT-UI QA submission through the Tier-1 connector `connectors/browser-automation`.
- Specify the QA prompt composed ephemerally at the turn from `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the `digital-pr-angles` library rules.
- Specify the single durable output: a filled `research-qa.md` verdict bound verbatim to the merged template and schema.
- State the blocking gate as it actually exists today (operator checkpoint #3 + `PCC-DLPR-005` + writers' `consumed_research_qa`), with the automated status gate recorded as deferred and unowned.

## Non-Goals

- Do not gather first-pass research (`06s`) or re-run angle selection (`05s`).
- Do not write press release, article, or pitch copy (`08p`/`09p`/`10p`).
- Do not redefine `research-qa.md`, change its schema, or bump its version (the `02p` migration boundary).
- Do not create a standalone QA-prompt file under `templates/runtime-pack/`, and do not repurpose `source-prompt.md` or `filled-prompt.md` (intake / angle-generation artifacts; `filled-prompt.md`'s Dormant Overlay forbids scoring criteria).
- Do not build an automated `status == approved` code gate (deferred to `03p` constraint #1).
- Do not define or persist the browser-run manifest/log (leaf `11p` owns that record).
- Do not call raw/global `browser-core` directly; that is the Tier-3 forbidden lane.

## Deliverables

- This reconciled `implementation/plan.md` (the phase output) describing the ephemeral QA prompt, the connector-driven submission, and the verbatim verdict binding.
- The durable framework contract written into `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Constraints` #1.
- The execution contract for the later campaign run: the `pr-research-qa` phase, driven through `connectors/browser-automation`, composes the QA prompt at the turn and writes one filled `research-qa.md` verdict under the run root.
- An honest blocking-gate description: live enforcement = operator checkpoint #3 + `PCC-DLPR-005` + writers' `consumed_research_qa`; the strict `status` field is the future automated-gate seam, currently unconsumed.

## Browser Lane (Tier-1 connector, not raw browser-core)

The ChatGPT-UI QA submission is framework browser work and must route through the Tier-1 connector `connectors/browser-automation`; raw `node ~/.<runtime>/skills/browser-core/...` calls and any "global browser-core skill" invocation are the Tier-3 forbidden alternative (`.claude/docs/browser-default.md`). The connector exposes the canonical operation surface this phase needs — `navigate`, `click`, `type`, `eval`, `snapshot`, `screenshot`, and related ops — so the mechanics are unchanged; only the entrypoint is fixed to the connector (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`). The blueprint's `skill: browser-core` manifest field names the engine the connector resolves to, not a direct call surface.

## Ordered Execution Structure

This is the contract the later live campaign run executes; it is not performed during this framework implementation pass.

1. **Precondition.** Confirm `research-bundle.md` (from `06s`), `selected-angle.md`, and `angle-options.md` (from `05s`) exist under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`. All three are hard inputs — QA cannot re-score the *selected* angle from the bundle alone.
2. **Compose the QA prompt at the turn (ephemeral).** Build the prompt from the library rules: re-score the selected angle's evidence against the scoring matrix + 80+ gate and apply the kill rules as disqualifiers (`digital-pr-angle-library.md`); audit the evidence ledger against the source hierarchy, tiers, access notes, unresolved markers, and red flags (`digital-pr-proof-ledger.md`); recalculate or sanity-check every number, denominator, ranking, formula, weight, proxy boundary, and human-unit conversion. The prompt is never loaded from a runtime-pack file and is not persisted.
3. **Submit through the connector.** Drive the ChatGPT-UI submission through `connectors/browser-automation` (Tier 1). Wait for completion without stopping generation; re-prompt "continue"/"resume" on truncation using the same operation surface.
4. **Write the verdict verbatim to contract.** Fill `research-qa.md` under the run root from the `templates/runtime-pack/research-qa.md` skeleton with no structural change: keep `_schema_version: "1.0.0"`; set `status` ∈ `approved`/`revise`/`blocked`; `source_inputs` = the consumed input paths (bundle, selected-angle, angle-options, and the cited library surfaces); `produced_by_phase: pr-research-qa`; fill `client_slug`, `run_id`, `handoff_notes`; map repairs into `issues_found[]` of `{severity, artifact, finding, required_action}` with `severity: blocking` for blockers. Validate against `schemas/research-qa.schema.json`; no new field, no version bump.
5. **Show the work in `## Checks`; repairs in `issues_found[]`.** `## Checks` visibly carries the re-score vs the 80+ gate, the kill-rule outcome, the ledger/source-tier audit, recalculation notes, and proxy-boundary review. `issues_found[]` + `## Required Repairs` carry only the machine-readable repair list.
6. **Enforce the gate as it actually exists.** Live blocking = operator checkpoint #3 (`checkpoint: true`) + handoff contract `PCC-DLPR-005` (enforced by the `validate-handoff-schema` hook) + the writers' required `consumed_research_qa` frontmatter on `press-release.md`/`research-article.md`/`journalist-pitch.md`. Do not build an automated `status == approved` code gate; record it as deferred to `03p` constraint #1 and currently unowned under the `03p` zero-writers contract. Keep `status` strict and machine-readable as the future seam, and state plainly it is unconsumed today.
7. **Present + loop back.** Surface `status` + the `issues_found[]` summary to the operator at checkpoint #3. `approved` (or operator proxy-approval recorded as an override in `handoff_notes`) → release `08p`/`09p`/`10p`; `revise` → return to `06s` (or re-prompt ChatGPT to revise the bundle) then rerun QA; `blocked` → return to `05s` angle selection or `06s` research build per the blocker.

## Review Addendum

Implementation synthesis (2026-06-09) merged both substantive independent positions and both rebuttal addendums. The two consultants converged on the execution shape; synthesis locked three points and finalized the decision with no operator fork:

- **Plan-first deliverable (both landed, with implementation correction).** This phase produces the reconciled `implementation/plan.md`, not a performed QA run. The live browser-core submission happens later during a real campaign run after upstream campaign phases have produced run-root inputs. Claude's execution-grade checklist is adopted as this plan's runtime contract, not a same-pass action.
- **Browser lane bound to the Tier-1 connector (both landed after rebuttal).** Codex's independent position used "global `browser-core` skill" shorthand citing the out-of-repo `.codex` skills tree; against the host codebase that names the Tier-3 forbidden lane. The plan binds the QA submission to `connectors/browser-automation` (Tier 1); the connector exposes the same canonical operations, so mechanics are identical and only the entrypoint label is corrected (`.claude/docs/browser-default.md`). Codex adopted this correction in its rebuttal.
- **Option (a) locked (both landed).** The QA prompt is composed ephemerally at the ChatGPT-UI turn; only `research-qa.md` is durable at campaign runtime; the durable framework QA-check contract lives in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Constraints` #1, with this phase plan as the runtime reference. Option (b) — a QA-prompt surface owned by `11p`/blueprint — is ruled out by the live runtime pack (no template exposes a QA-prompt section; `research-qa.md` is verdict-only). Both positions' evidence supports (a); neither argued (b).
- **Reuse contract (both landed).** Wider four-artifact inputs (`research-bundle.md` + `selected-angle.md` + `angle-options.md` + the `digital-pr-angles` library), strict `approved`/`revise`/`blocked` status, evidence shown in `## Checks`, and the honest gate (checkpoint #3 + `PCC-DLPR-005` + `consumed_research_qa`, automated gate deferred to `03p`) all match the planning synthesis and are carried verbatim.

Implementation correction (2026-06-09): a prior Codex implementation attempt treated the absent run-root artifacts as an issue-implementation blocker. That was wrong. The missing `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` files are a precondition for the later campaign QA run, not for landing this framework reconciliation leaf.

### Review - Claude

- Last review date: 2026-06-09
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8), current session
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified both prior C-fix documentation-coherence fixes are repaired. The plan now records `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Constraints` #1 as the durable contract home across `Implementation Scope`, `Deliverables`, the Option (a) bullet, and `Done Means`; blueprint constraint #1 now reads as the Tier-1 `connectors/browser-automation` entrypoint to the `browser-core` engine and no longer contradicts constraint #3. Implementation remains substantively correct, reuses the merged `research-qa` template/schema verbatim with no prompt artifact/schema bump/code gate, and the browser-default gates stay clean (`default-browser-policy` 0/968, `browser-default-chain` 3/3). No open findings.

#### Fix Checklist
- [x] Plan records where the durable QA-check contract actually landed. The deliverable is the contract written into `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Constraints` #1; `Implementation Scope`, `Deliverables`, `Done Means`, and the Option (a) bullet now name the blueprint landing with this phase plan as the runtime reference.
  - [x] Add a `Deliverables` line naming the blueprint `## Constraints` #1 landing as the durable framework contract.
  - [x] Add an `Implementation Scope` bullet for the blueprint-constraint edit.
  - [x] Correct the Option (a) bullet and `Done Means` so the contract's home reads as the blueprint constraint (phase plan / handoff being the runtime reference), so plan and implementation agree.
- [x] Resolve the "lane" contradiction the new blueprint constraint #1 introduced against constraint #3. Constraint #1 now routes QA through the Tier-1 `connectors/browser-automation` entrypoint to the `browser-core` engine named in constraint #3, removing the second-lane reading.
  - [x] Rephrase blueprint constraint #1 so the connector reads as the Tier-1 entrypoint that resolves to the `browser-core` engine named in constraint #3, removing the second-"lane" reading.

### Review - Codex

- Last review date: 2026-06-09
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No required fixes on re-check. Claude's two prior documentation-coherence findings are repaired: the plan names the blueprint constraint as the durable framework contract home, and the blueprint now treats `connectors/browser-automation` as the Tier-1 entrypoint to the named `browser-core` engine.

#### Fix Checklist
- [x] No required fixes.

## Regression Checklist

### Preconditions
- [ ] `research-bundle.md`, `selected-angle.md`, and `angle-options.md` exist under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` before the QA run.

### Compose + submit (no new file, no force_load)
- [ ] No QA-prompt template is created under `templates/runtime-pack/`, and the library is not `force_load`ed onto `browser-core`.
- [ ] The QA prompt is composed at the phase turn from the library rules and treated as ephemeral; only `research-qa.md` is durable.
- [ ] The scoring matrix + 80+ gate is applied as a re-score of the **selected** angle's evidence (`digital-pr-angle-library.md` §4).
- [ ] The kill rules are applied as disqualifiers — weak/unverifiable data, unexplainable methodology, client-is-the-story, legal/medical/financial risk (`digital-pr-angle-library.md`).
- [ ] The proof-ledger source hierarchy + red flags are applied against the bundle's evidence ledger (`digital-pr-proof-ledger.md`).
- [ ] The submission is driven through `connectors/browser-automation` (Tier 1); never via raw/global `browser-core` (`.claude/docs/browser-default.md`).
- [ ] Generation is allowed to complete; continue/resume is re-prompted on truncation.

### Bind the verdict verbatim
- [ ] `research-qa.md` is filled under the run root from the merged skeleton; `_schema_version: "1.0.0"`, no new fields, no version bump.
- [ ] `status` ∈ `approved`/`revise`/`blocked`; `source_inputs` = bundle + selected-angle + angle-options + cited library surfaces; `produced_by_phase: pr-research-qa`; `client_slug`, `run_id`, `handoff_notes` filled.
- [ ] `## Checks` carries the re-score vs 80+ gate, kill-rule result, ledger/source-tier audit, recalculation notes, and proxy-boundary review.
- [ ] Every required repair maps into `issues_found[]` (`severity` incl. `blocking`, `artifact`, `finding`, `required_action`) plus `## Required Repairs`.
- [ ] The filled artifact validates against `schemas/research-qa.schema.json`.

### Gate + checkpoint (honest current state)
- [ ] Live enforcement is recorded as operator checkpoint #3 (`checkpoint: true`) + `PCC-DLPR-005` (validate-handoff-schema hook) + writers' `consumed_research_qa`.
- [ ] No automated `status == approved` code gate is built (deferred to `03p` constraint #1; currently unowned).
- [ ] `proxy-approved` is defined as an operator override recorded in `handoff_notes`, still gated by checkpoint #3.
- [ ] `status` + `issues_found[]` summary is presented to the operator at checkpoint #3.

### Loopbacks
- [ ] `approved` → release `08p`/`09p`/`10p`, carrying stated limitations forward.
- [ ] `revise` → return to `06s` / re-prompt ChatGPT to revise the bundle, then rerun QA.
- [ ] `blocked` → return to `05s` angle selection or `06s` research build per the blocker.

### Preservation / non-goals
- [ ] `research-qa.md` and its schema are not redefined (the `02p` migration boundary).
- [ ] The browser-run manifest/log is not defined here (leaf `11p`).
- [ ] No first-pass research is gathered and angle selection is not re-run (`05s`/`06s`).
- [ ] No press release, article, or pitch copy is written (`08p`/`09p`/`10p`).

### Verification
- [ ] A filled `research-qa.md` validates against `schemas/research-qa.schema.json`.
- [ ] The composed QA prompt names the matrix / kill-rules / red-flags explicitly (rule-bound, not free-form).
- [ ] `## Checks` visibly shows the re-score, kill-rule result, ledger audit, and recalculation notes; `issues_found[]` carries only repairs.
- [ ] No new prompt file, schema bump, code gate, or browser-run artifact was created by this phase.
- [ ] The submission path resolves through `connectors/browser-automation`, not a raw browser-core call.
- [ ] Writers cannot proceed without an `approved` (or proxy-approved) verdict at checkpoint #3.

## Rollout Notes

This phase is sequential by design in the live campaign: it depends on the research build (`06s`) and angle selection (`05s`) and gates all final-copy phases (`08p`/`09p`/`10p`). The framework change is plan-only at this stage; no campaign runtime artifact is written by issue implementation. The single durable runtime output of the later campaign run is `research-qa.md`; the QA prompt itself is ephemeral by design, so the durable proof of what was checked is the verdict's `## Checks` body plus its `source_inputs` frontmatter.

## Done Means

- The reconciled `implementation/plan.md` (this file) describes the ephemeral QA prompt, the Tier-1 connector submission, the verbatim verdict binding, and `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Constraints` #1 as the durable framework contract home, with no instruction that authorizes a new prompt file, schema bump, code gate, or browser-run artifact.
- The later campaign run's contract is execution-grade: preconditions, compose/submit, verbatim verdict, honest gate, and loopbacks are all specified.
- `research-qa.md` (when produced by the later campaign run) validates against `schemas/research-qa.schema.json` and its `status` is actionable.
- Downstream final-copy phases require QA approval at operator checkpoint #3.

## Grounding Anchors

- `.claude/docs/browser-default.md`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/source-prompt.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-proof-ledger.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

## Doc/Code Tensions

- Stale seeded brief vs approved planning decision (resolved at this synthesis): the prior body's scope line "Add or update the QA prompt/subroutine" and ordered step "Build QA prompt" predated planning synthesis and read as authorizing a standalone prompt artifact. Resolved contract: no new prompt file; the QA rules are composed at the ChatGPT-UI turn from the `digital-pr-angles` library, and only `research-qa.md` is durable.
- Browser lane wording vs host precedence (resolved at this synthesis): the prior anchor "`browser-core` global skill" and Codex's "global browser-core skill" shorthand name the Tier-3 forbidden lane under the host policy. Resolved contract: the QA submission routes through the Tier-1 connector `connectors/browser-automation`; the blueprint's `skill: browser-core` field names the engine the connector resolves to, confirmed against `.claude/docs/browser-default.md` (Tier-1 connector, Tier-3 forbidden raw calls, shared canonical operation surface).
- Framework implementation vs campaign QA run (resolved at implementation): the phrase "later run" was too ambiguous and incorrectly led Codex to treat absent run-root campaign artifacts as an issue blocker. Resolved contract: `implement-issue` lands this reconciliation leaf's durable plan; the live `pr-research-qa` browser submission happens only when an operator runs a real data-led PR campaign with run-root artifacts.

## Addendum Log

- 2026-05-27: Rewritten after explicit QA split.
- 2026-06-09: Claude wrote its initial independent implementation position (`implementation/claude.md`), grounded against the live `browser-core` connector contract, the merged blueprint manifest, and the `02p` runtime-pack umbrella. Resolved the planning open item toward Option (a): the reconciled QA-check text is composed at the ChatGPT-UI turn from the `digital-pr-angles` library, with only `research-qa.md` durable — no new prompt file, schema bump, code gate, or browser-run artifact. Flagged this seeded brief's "build the QA prompt" wording for reconciliation at implementation synthesis. No state change (`I-draft`); Codex independent implementation position still pending.
- 2026-06-09: Claude wrote its `## Rebuttal Addendum` (`implementation/claude.md`) against Codex's independent implementation position. Affirmed the shared reconciliation shape; contested one host-grounded divergence (Codex's "global browser-core skill" lane is the Tier-3 forbidden path — bind the QA submission to the Tier-1 connector `connectors/browser-automation` per `.claude/docs/browser-default.md`); conceded Codex's plan-first deliverable framing (this phase produces the reconciled `implementation/plan.md`, not a performed run); locked the carried-forward open item to Option (a). No state change (`I-draft`); Codex rebuttal addendum still pending.
- 2026-06-09: Codex wrote its `## Rebuttal Addendum` (`implementation/codex.md`) against Claude's independent implementation position. Adopted Claude's browser-lane correction (route the QA submission through `connectors/browser-automation`, not a direct global browser-core call); agreed on Option (a) (ephemeral QA prompt, only `research-qa.md` durable); and kept synthesis careful about the word "execute" (this pass repairs the plan; the live run happens later). With both substantive independent positions and both substantive rebuttal addendums on disk, the rebuttal round is complete.
- 2026-06-09: Implementation synthesis pass — merged both independent positions and both rebuttal addendums into this brief. Reconciled the stale "add/build the QA prompt" body to the approved planning decision (no new prompt file; rules applied at the turn); bound the browser lane to the Tier-1 connector `connectors/browser-automation` (raw/global browser-core is the Tier-3 forbidden lane, confirmed against `.claude/docs/browser-default.md`); locked the carried-forward open item to Option (a); adopted the plan-first deliverable framing (this phase outputs the reconciled plan; the live campaign run happens later when an operator runs a real campaign). No unresolved fork. State advanced `I-draft -> I-synth` pending operator approval to mark execution-ready.
- 2026-06-09: Codex implementation correction removed the mistaken blocker framing from the prior implementation attempt. `implement-issue` lands this framework reconciliation leaf's durable contract; absent `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` artifacts are a precondition for the future live campaign QA run, not for completing this issue.
- 2026-06-09: Codex performed contract review with GPT-5 Codex (current session). No required fixes found; review result is merge-ready, awaiting operator approval. State held at `C-ready`.
- 2026-06-09: Claude performed contract review with Claude Opus 4.8 (claude-opus-4-8, current session). Confirmed the implementation lands the QA-check contract in the blueprint, reuses the merged `research-qa` template/schema verbatim, adds no prompt/schema/code-gate artifact, and passes `default-browser-policy` (0/968) and `browser-default-chain` (3/3); `contracts:verify` fails only on pre-existing unrelated `landing-pages`/`website` image-coverage findings (none touch `data-led-pr-campaign.md`). Raised two required documentation-coherence fixes: the plan never records the blueprint `## Constraints` #1 as the deliverable's home, and blueprint constraint #1 contradicts constraint #3 on "lane" wording. State advanced `C-ready -> C-fix`.
- 2026-06-09: Codex repaired Claude's two `C-fix` findings. The plan now records `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Constraints` #1 as the durable framework contract home across scope, deliverables, Option (a), and Done Means; the blueprint now names `connectors/browser-automation` as the Tier-1 entrypoint to the `browser-core` engine rather than a second browser lane. QA reviewer pass found no remaining issues.
- 2026-06-09: Codex performed contract re-check with GPT-5 Codex (current session). No required fixes found; Claude's checklist remains fully checked, targeted browser/blueprint/lifecycle tests passed, and `contracts:verify` still fails only on unrelated landing/website image-coverage contracts. State held at `C-ready`; merge-ready, awaiting operator approval.
- 2026-06-09: Claude performed contract re-check with Claude Opus 4.8 (claude-opus-4-8, current session). Verified both prior `C-fix` findings are repaired against the live surfaces: the plan records the blueprint `## Constraints` #1 as the durable contract home across `Implementation Scope`, `Deliverables`, Option (a), and `Done Means`; blueprint constraint #1 reads as the Tier-1 `connectors/browser-automation` entrypoint to the `browser-core` engine with constraint #3 unchanged; `default-browser-policy` (0/968) and `browser-default-chain` (3/3) re-run clean. Flipped the `Review - Claude` verdict to merge-ready. Composed target over both present reviewer subsections is merge-ready; current phase already `C-ready`, so held without a transition. Merge-ready, awaiting operator approval.
