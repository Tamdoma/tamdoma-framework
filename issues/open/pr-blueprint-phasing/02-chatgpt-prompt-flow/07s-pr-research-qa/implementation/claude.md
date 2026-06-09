# Position

This is the execution of a **reconciliation leaf**, not a build leaf, and the inherited planning synthesis (`planning/plan.md`, approved at `I-draft`) already froze every contract this phase touches. The implementation job is therefore: drive the `pr-research-qa` browser-core phase so an agent applies the `digital-pr-angles` rule set to the already-built research, and write one filled `research-qa.md` verdict under the run root — adding no new file, schema, or gate.

The one item planning left open — *where the reconciled QA-check text lands* — resolves decisively against the live host codebase, and the resolution is the spine of this position:

1. **`browser-core` has no prompt-template input.** Framework browser work routes through the shared connector `connectors/browser-automation`, whose canonical operations are `navigate/click/type/eval/snapshot/...`; the prompt an operator submits into ChatGPT is composed at the phase turn, never loaded from a runtime-pack file (`.claude/docs/browser-default.md`).
2. **There is no QA-prompt artifact to edit, and adding one would breach a merged boundary.** The runtime pack ships ten templates and none is a QA-prompt; `research-qa.md` is verdict-only (`## Verdict`/`## Checks`/`## Required Repairs`) (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`). The whole `templates/runtime-pack/` umbrella is owned by merged leaf `02p` and declared a migration boundary, so introducing a QA-prompt skeleton there is both a non-goal and a contract break (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
3. **Leaf 11 owns the only durable record of the browser turn**, not this leaf — `browser-run-manifest.json` / `browser-run-log.md` schema and ownership belong to leaf 11 (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). So this phase drives `browser-core` but does not define or persist the interaction record itself.

Putting those together: the QA-check rules already live durably in the `digital-pr-angles` reference library (scoring matrix + 80 gate, kill rules, proof-ledger source hierarchy + red flags). The `pr-research-qa` agent, running browser-core, composes the ChatGPT-UI QA prompt **at the turn** by applying those library rules to `research-bundle.md`, `selected-angle.md`, and `angle-options.md`, and the only durable output is the filled `research-qa.md`. The durable record of *which* rules were applied is that verdict's `## Checks` body plus its `source_inputs` frontmatter — not a separate prompt file. This is exactly Option Y reconciled onto the per-leaf runtime surface (the phase turn) with library precedence, at the lowest net complexity: zero new files.

One inherited-staleness flag the implementer must not miss: the current `implementation/plan.md` body still predates the planning synthesis — its scope line "Add or update the QA prompt/subroutine" and ordered step 2 "Build QA prompt" read as if a prompt artifact is being authored. That brief must be reconciled to the approved planning decision (no new prompt file; rules applied at the turn) during implementation synthesis, before execution begins.

# Recommended Direction

Execute the phase as a thin browser-core verdict run bound verbatim to the merged contract:

- **Precondition.** Confirm the upstream runtime artifacts exist under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`: `research-bundle.md` (from `06s`), and `selected-angle.md` + `angle-options.md` (from `05s` angle selection). QA cannot re-score the *selected* angle from the bundle alone, so all three are hard inputs (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
- **Compose the QA prompt at the turn (ephemeral).** Apply the library rules as rule-bound instructions: re-score the selected angle's evidence against the scoring matrix + 80 gate and apply the kill rules as disqualifiers (`.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`); audit the evidence ledger against the source hierarchy, tiers, access notes, unresolved markers, and red flags (`.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-proof-ledger.md`); recalculate or sanity-check every number, denominator, ranking, formula, weight, proxy boundary, and human-unit conversion.
- **Submit through the connector, not raw browser-core.** Drive the ChatGPT-UI submission through `connectors/browser-automation` (Tier 1); raw `browser-core.mjs` calls are a forbidden alternative under the default-browser precedence (`.claude/docs/browser-default.md`). Wait for completion without stopping generation; re-prompt "continue"/"resume" on truncation using the same operation surface.
- **Write the verdict verbatim to contract.** Fill `research-qa.md` under the run root from the `templates/runtime-pack/research-qa.md` skeleton with no structural change: keep `_schema_version: "1.0.0"`, set `status` ∈ `approved`/`revise`/`blocked`, `source_inputs` = the consumed input paths (bundle, selected-angle, angle-options, and the cited library surfaces), `produced_by_phase: pr-research-qa`, `client_slug`, `run_id`, `handoff_notes`, and `issues_found[]` of `{severity, artifact, finding, required_action}` with `severity: blocking` for blockers (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`). Validate the filled file against `schemas/research-qa.schema.json`; no new field, no version bump.
- **Show the work in `## Checks`, repairs in `issues_found[]`.** `## Checks` must visibly carry the re-score vs the 80 gate, the kill-rule outcome, the ledger/source-tier audit, recalculation notes, and proxy-boundary review; `issues_found[]` + `## Required Repairs` carry only the machine-readable repair list.
- **Enforce the gate as it actually exists.** Live blocking = operator checkpoint #3 (`checkpoint: true`) + the handoff contract `PCC-DLPR-005` (enforced by the `validate-handoff-schema` hook) + the writers' required `consumed_research_qa` frontmatter on `press-release.md`/`research-article.md`/`journalist-pitch.md` (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, `.claude/workspaces/seo/data-led-pr-campaign/README.md`). Do not build an automated `status == approved` code gate: that owner is deferred to `03p` constraint #1 and currently unowned under the `03p` zero-writers contract (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). Keep `status` strict/machine-readable as the future seam and say plainly it is unconsumed today.
- **Present + loop back.** Surface `status` + the `issues_found[]` summary to the operator at checkpoint #3. `approved` (or operator proxy-approval recorded as an override in `handoff_notes`) → release `08p`/`09p`/`10p`; `revise` → return to `06s` (or re-prompt ChatGPT to revise the bundle) then rerun QA; `blocked` → return to `05s` angle selection or `06s` research build per the blocker.

# Risks

- **Ephemeral prompt ⇒ reproducibility leak.** Because the QA prompt is composed at the turn and not persisted as a file, the only durable proof of what was checked is `research-qa.md`. If `## Checks` is thin or `source_inputs` omits the library surfaces, the verdict becomes an unverifiable rubber-stamp. Mitigation: make a populated `## Checks` (re-score, kill-rule, ledger audit, recalculation) and a complete `source_inputs` list hard acceptance gates, not optional prose.
- **Verdict-artifact pollution.** A natural error is to dump the QA prompt text or the full rule set into `research-qa.md`, turning a verdict artifact into a prompt artifact. `research-qa.md` must hold only `## Verdict`/`## Checks`/`## Required Repairs`; the prompt stays ephemeral (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`).
- **Recording-scope creep into leaf 11.** The regression line "browser-core records the QA interaction" can tempt the implementer to define a browser-run manifest/log here; that schema and ownership are leaf 11's (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). This leaf drives the browser and references the recording at most — it does not define it.
- **Gate-honesty regression.** Treating `status` as if a runtime consumer enforces it (it does not) would silently overstate the guarantee. The block is checkpoint #3 + `PCC-DLPR-005` + `consumed_research_qa`; the code gate is deferred (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- **Stale implementation brief executed verbatim.** The seeded `implementation/plan.md` still says "build the QA prompt," which contradicts the approved planning decision. Executing it literally would create the very standalone prompt file the planning non-goals forbid. Mitigation: reconcile the brief at implementation synthesis first.
- **Schema-boundary breach.** Any urge to add a "qa_prompt" or scoring field to the frontmatter trips the `02p` migration boundary (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). Reuse verbatim.

# Simpler Alternative

The minimal end of this design is to drop even the notion of a documented "QA-check spec" and rely entirely on the library as the rule source: the phase agent reads `digital-pr-angle-library.md` + `digital-pr-proof-ledger.md`, applies them to the three inputs at the ChatGPT-UI turn, and writes `research-qa.md`. That is essentially the recommended direction with nothing added — and it is correct.

The tempting-but-wrong simpler path is to make QA fully operator-discretionary: let the operator type any QA prompt they like at checkpoint #3, with `research-qa.md` as the only contract. Reject it — it discards the rule-bound determinism (matrix + 80 gate, kill rules, proof-ledger) the planning brief made a hard acceptance criterion, and reduces QA to prose-quality vibes. Keep the rule-binding; keep it ephemeral.

# Checklist

## Preconditions
- [ ] Confirm `research-bundle.md`, `selected-angle.md`, and `angle-options.md` exist under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- [ ] Reconcile the stale `implementation/plan.md` body (scope "Add or update the QA prompt/subroutine"; step 2 "Build QA prompt") to the approved planning decision at implementation synthesis before execution.

## Compose + submit (no new file, no force_load)
- [ ] Do not create a QA-prompt template under `templates/runtime-pack/` and do not `force_load` the library onto `browser-core`.
- [ ] Compose the QA prompt at the phase turn from the library rules; treat the prompt as ephemeral, with only `research-qa.md` durable.
- [ ] Mold in the scoring matrix + 80 gate as a re-score of the **selected** angle's evidence (`digital-pr-angle-library.md` §4).
- [ ] Mold in the kill rules as disqualifiers — weak/unverifiable data, unexplainable methodology, client-is-the-story, legal/medical/financial risk (`digital-pr-angle-library.md`).
- [ ] Mold in the proof-ledger source hierarchy + red flags against the bundle's evidence ledger (`digital-pr-proof-ledger.md`).
- [ ] Submit through `connectors/browser-automation` (Tier 1); never via raw `browser-core.mjs` (`.claude/docs/browser-default.md`).
- [ ] Wait for completion without stopping generation; re-prompt continue/resume on truncation.

## Bind the verdict verbatim
- [ ] Fill `research-qa.md` under the run root from the `templates/runtime-pack/research-qa.md` skeleton; keep `_schema_version: "1.0.0"`, no new fields, no version bump.
- [ ] Set `status` ∈ `approved`/`revise`/`blocked`; `source_inputs` = bundle + selected-angle + angle-options + cited library surfaces; `produced_by_phase: pr-research-qa`; fill `client_slug`, `run_id`, `handoff_notes`.
- [ ] Populate `## Checks` with the re-score vs 80 gate, kill-rule result, ledger/source-tier audit, recalculation notes, and proxy-boundary review.
- [ ] Map every required repair into `issues_found[]` (`severity` incl. `blocking`, `artifact`, `finding`, `required_action`) plus `## Required Repairs`.
- [ ] Validate the filled artifact against `schemas/research-qa.schema.json`.

## Gate + checkpoint (honest current state)
- [ ] Record live enforcement = operator checkpoint #3 (`checkpoint: true`) + `PCC-DLPR-005` (validate-handoff-schema hook) + writers' `consumed_research_qa`.
- [ ] Do not build the automated `status == approved` code gate (deferred to `03p` constraint #1; currently unowned).
- [ ] Define `proxy-approved` as an operator override recorded in `handoff_notes`, still gated by checkpoint #3.
- [ ] Present `status` + `issues_found[]` summary to the operator at checkpoint #3.

## Loopbacks
- [ ] `approved` → release `08p`/`09p`/`10p`, carrying stated limitations forward.
- [ ] `revise` → return to `06s` / re-prompt ChatGPT to revise the bundle, then rerun QA.
- [ ] `blocked` → return to `05s` angle selection or `06s` research build per the blocker.

## Preservation / non-goals
- [ ] Do not redefine `research-qa.md` or its schema (the `02p` migration boundary).
- [ ] Do not define the browser-run manifest/log (leaf 11).
- [ ] Do not gather first-pass research or re-run angle selection (`05s`/`06s`).
- [ ] Do not write press release, article, or pitch copy (`08p`/`09p`/`10p`).

## Verification
- [ ] A filled `research-qa.md` validates against `schemas/research-qa.schema.json`.
- [ ] The composed QA prompt names the matrix / kill-rules / red-flags explicitly (rule-bound, not free-form).
- [ ] `## Checks` visibly shows the re-score, kill-rule result, ledger audit, and recalculation notes; `issues_found[]` carries only repairs.
- [ ] No new prompt file, no schema bump, no code gate, no browser-run artifact was created by this phase.
- [ ] Writers cannot proceed without an `approved` (or proxy-approved) verdict at checkpoint #3.

## Rebuttal Addendum

Measured against Codex's independent implementation position, we converge on the spine and diverge on exactly one grounded point — the browser execution lane — plus one framing correction I concede to Codex.

**Where we land together (no fork).** Codex and I independently reached the same execution shape: no standalone QA-prompt file, no new schema field, no PR-domain skill, no automated `status == approved` gate in this leaf; the QA-check rules live as the phase's execution-contract / browser-core handoff text, and the only durable runtime artifact is the existing `research-qa.md` verdict bound verbatim to its merged template and schema (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`). Codex's four-artifact input set (`research-bundle.md` + `selected-angle.md` + `angle-options.md` + the `digital-pr-angles` library), its strict `approved`/`revise`/`blocked` semantics, and its honest gate (checkpoint #3 + `PCC-DLPR-005` + writers' `consumed_research_qa`, automated gate deferred to `03p`) match the planning synthesis and my own position. None of that is contested.

**Contest (host-grounded): Codex's browser lane names the forbidden raw surface, not the connector.** Codex's recommended direction says the QA step "can be executed as a UI prompt without a repo-local browser skill" via "the global `browser-core` skill ... a unified adapter," citing `C:/Users/ijura/.codex/skills/browser-core/SKILL.md`. Two problems against the host codebase. First, that citation sits outside the host repo — it is the user's `.codex` runtime skills tree, not a `.claude/` surface — so it is not the host contract the Standard Review Sequence requires the recommendation to be grounded in. Second, and decisively, the host's own precedence rule classifies a direct "global browser-core skill" call as the **Tier-3 forbidden alternative**: framework browser work must route through the Tier-1 connector `connectors/browser-automation`, and "raw `node ~/.<runtime>/skills/browser-core/...` calls" are explicitly forbidden (`.claude/docs/browser-default.md`). The operation surface Codex lists — `navigate`, `type`, `eval`, `snapshot`, `screenshot` — is in fact the *connector's* canonical surface, so the two positions reach identical mechanics; only the lane label differs. The implementation plan must instruct the executor to drive the ChatGPT-UI QA turn through `connectors/browser-automation` (Tier 1), not "the global browser-core skill," or it hands the executor a forbidden Tier-3 path (`.claude/docs/browser-default.md`). Keep Codex's mechanics; correct the lane citation to the host connector.

**Concede: Codex scopes this phase's deliverable better than I did.** My independent position framed the work as "execute the phase as a thin browser-core verdict run" with an execution-grade checklist. Codex frames the deliverable as a *reconciliation-only plan rewrite*, and that is the more lifecycle-accurate framing. We are in implementation planning (`I-draft → I-synth → I-ready`); the output of this phase is the reconciled `implementation/plan.md`, not a performed QA run. The actual browser-core submission happens later, at `implement-issue` after `I-ready`. My checklist is the right *content* for that plan, but Codex is correct that this phase produces the corrected plan rather than the run. I adopt Codex's plan-first deliverable framing and treat my checklist as the plan's execution contract, not a same-pass action.

**Minor: Codex leaves the open item as a choice; the evidence already closes it.** Codex's checklist says "choose the operator-composed/browser-core handoff lane for this leaf: durable instructions in the implementation plan or phase handoff, durable output in `research-qa.md`." That description *is* my Option (a). Codex never argues for option (b) (a new QA-prompt surface owned by `11p`/blueprint), and its own grounding — no runtime-pack template exposes a QA-prompt section, and `research-qa.md` is verdict-only (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`) — rules (b) out for this leaf. So we are not actually split: synthesis should lock Option (a) (QA prompt composed at the turn, ephemeral; only `research-qa.md` durable; instructions in this leaf's phase plan / handoff), which both positions' evidence supports.

Net: adopt Codex's plan-first deliverable framing; correct the one grounded divergence by binding the browser lane to the Tier-1 connector `connectors/browser-automation` rather than a raw/global `browser-core` skill call (`.claude/docs/browser-default.md`); lock the carried-forward open item to Option (a), which both independent positions support. No fork remains for the operator to resolve; the stale `implementation/plan.md` body still must be reconciled at synthesis before execution.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-09: Claude wrote its initial independent **implementation** position. Grounded against the live `browser-core` connector contract (no prompt-template input), the merged blueprint manifest (`pr-research-qa` = browser-core/checkpoint, `PCC-DLPR-005`, deferred status gate), and the `02p` runtime-pack umbrella (verdict-only `research-qa.md`, leaf-11-owned browser-run record). Resolved the planning open item toward Option (a): QA-check text composed at the ChatGPT-UI turn from the `digital-pr-angles` library, only `research-qa.md` durable — no new prompt file. Flagged the stale seeded `implementation/plan.md` body for reconciliation at implementation synthesis. State stays `I-draft`; Codex independent implementation position still pending.
- 2026-06-09: Claude wrote its `## Rebuttal Addendum` against Codex's independent implementation position. Affirmed the shared execution shape (reconciliation; no new prompt file / schema / skill / code gate; only `research-qa.md` durable; wider inputs; strict status; honest gate). Contested one host-grounded divergence — Codex's "global browser-core skill" lane (cited from the out-of-repo `.codex` skills tree) is the Tier-3 forbidden path; the implementation plan must bind the QA submission to the Tier-1 connector `connectors/browser-automation` (`.claude/docs/browser-default.md`). Conceded Codex's plan-first deliverable framing (this phase produces the reconciled `implementation/plan.md`, not a performed run). Locked the carried-forward open item to Option (a). No state change (`I-draft`); Codex rebuttal addendum still pending.
