# Planning Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/07s-pr-research-qa/`

## User Intent Snapshot

Requested change: Plan the explicit ChatGPT UI QA phase that runs after research is complete and prompts ChatGPT to double-check all numbers, sources, calculations, and research logic.

Outcome sought: A `research-qa.md` verdict that approves, revises, or blocks the research bundle before final PR, article, or pitch drafting.

Why this matters now: The operator wanted a phase after research where ChatGPT is prompted in the UI to verify the research and calculations, because every PR angle can require a different method.

Constraints and exclusions: QA must happen after `research-bundle.md` exists. QA must run in the ChatGPT UI through `browser-core`. QA must not write final copy. QA must reuse the already-merged `research-qa.md` artifact and schema verbatim — no new artifact, schema bump, PR-domain skill, code gate, or standalone QA-prompt file.

Decision trigger: The plan is ready when implementation can prompt ChatGPT to inspect the research bundle (and the selected angle it was built for) and block final deliverables unless QA approves at the operator checkpoint.

## Scope

- Reconcile the existing QA surfaces, not build new ones. This is a reconciliation leaf over already-merged contracts.
- Mold the digital-PR library QA checks (angle scoring matrix + 80+ gate, kill rules, proof-ledger source hierarchy + red flags) into the ChatGPT-UI QA prompt as rule-bound checks against the research bundle and the selected angle.
- Have the QA prompt consume `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the relevant `digital-pr-angles` reference-library surfaces.
- Bind the QA verdict to the merged `research-qa.md` template and schema verbatim: one `status` of `approved`, `revise`, or `blocked`, with the rule-application evidence in `## Checks` and the repair list in `issues_found[]`.
- Present the QA `status` plus the `issues_found[]` summary to the operator before final deliverable production.

## Non-Goals

- Do not gather the first-pass research here (`06s`).
- Do not re-run angle selection as a fresh angle hunt (`05s`); the QA re-score verifies the already-selected angle's evidence.
- Do not write press release, article, or pitch copy (`08p`/`09p`/`10p`).
- Do not redefine `research-qa.md`, change its schema, or bump its version (the `02p` migration boundary).
- Do not build an automated `status == approved` code gate (deferred to the `03p` constraint-#1 owner).
- Do not create a standalone QA-prompt file or `force_load` the library onto `browser-core`.
- Do not rubber-stamp fluent research prose.

## Deliverables

- A reconciled QA ChatGPT-UI prompt that mechanically applies the library's scoring matrix + 80+ gate, kill rules, and proof-ledger checks against the research bundle and selected angle (landing surface resolved at implementation — see `## Decision`, open item).
- A `research-qa.md` verdict bound to the merged template/schema verbatim, carrying the rule-application evidence in `## Checks` and the repair list in `issues_found[]`.
- An operator research-QA approval checkpoint that gates the final-copy phases.
- A revision or blocked reason list (as `issues_found[]` entries plus `## Required Repairs`) when QA does not approve.

## Inputs Reviewed

- `research-bundle.md` contract from `06s-pr-research-build`.
- Merged `research-qa.md` template (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`) and schema (`.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`), owned by merged leaf `02p-pr-artifact-contracts`.
- Merged blueprint manifest (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`): `pr-research-qa` as a `browser-core`, `checkpoint: true` phase with handoff contract `PCC-DLPR-005` and operator checkpoint #3.
- `digital-pr-angles` reference library (`.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`, `pr-angle-agent-checklist.md`, `digital-pr-angle-library.md`, `digital-pr-proof-ledger.md`).
- Runtime-pack prompt surfaces (`source-prompt.md`, `filled-prompt.md`) and the selected-angle/options templates (`selected-angle.md`, `angle-options.md`).
- Operator correction requesting a QA phase in the ChatGPT UI.
- `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`.

## Findings

- QA is separate from research build (`06s`) and from final drafting (`08p`/`09p`/`10p`).
- Every durable surface this phase needs already exists: the `research-qa.md` template/schema are merged (`02p`), the QA phase is pinned in the blueprint as a `browser-core` checkpoint, and the QA-specific library work is an open reconciliation row in the library provenance index. The real work is molding, binding, and honest gate description — not construction.
- "Deterministic mechanical checks" means rule-bound application inside the ChatGPT-UI LLM turn (the prompt names the exact matrix, kill rules, and red flags), driven and captured through `browser-core`. It does not mean a code-run validator; nothing in the framework executes against `.spec/` artifacts at QA time.
- The QA prompt must consume the selected angle and its options, not just the bundle: re-scoring the *selected* angle's evidence is impossible from the bundle alone.
- The status field is the correct future seam for an automated gate, but it has no runtime consumer today — the automated gate owner is deferred to `03p`, which merged zero-writers. Live enforcement is the operator checkpoint plus the handoff contract plus the writers' `consumed_research_qa` frontmatter.
- No runtime-pack template currently exposes a QA-prompt section; where the reconciled QA-check text lands is an implementation-surface question, not a planning decision.

## Judge Synthesis

Both consultants independently reached the same core reframing — this is a reconciliation leaf over merged surfaces — and the two rebuttal rounds (including one operator-requested deeper round) resolved every fork on evidence. The merged decisions:

- **Reconciliation, not construction (both landed).** Reuse `research-qa.md` and its schema verbatim; add no new artifact, schema bump, PR-domain skill, or code gate. Folding the brief's free-form QA-artifact fields into the merged `## Verdict`/`## Checks`/`## Required Repairs` body and `issues_found[]` avoids tripping the `02p` migration boundary.
- **Wider QA source inputs (Codex's set adopted).** Claude's independent position named only `research-bundle.md`; Codex required `selected-angle.md` and `angle-options.md` plus library surfaces, and Claude conceded — re-scoring the selected angle needs the angle and the options it beat. All are real runtime-pack templates.
- **Strict status mapping (Codex's adopted).** `approved`/`revise`/`blocked` get exact, frozen semantics (see `## Acceptance Criteria`), which Claude adopted over its looser gesture.
- **Status gate stated honestly (Claude's correction, Codex conceded).** Codex's "deterministic status field to consume" implied a downstream consumer that does not exist; the automated gate is deferred to `03p` (constraint #1) and `03p` merged zero-writers. The status field stays strict and machine-readable as a *future* seam, but the plan states plainly the seam is currently unconsumed and live enforcement is checkpoint #3 + `PCC-DLPR-005` + `consumed_research_qa`. Codex accepted this in its rebuttal.
- **"Deterministic" defined + evidence in body (merged).** Deterministic = rule-bound prompt application via `browser-core`, not an executable validator (Claude); and the QA body must *show* the rules were applied — the re-score, kill-rule result, proof-ledger/source-tier audit, recalculation notes, and proxy-boundary review belong in `## Checks`, with only repairs in `issues_found[]` (Codex). Both adopted.
- **Prompt surface not hard-coded (Codex's correction, Claude conceded and strengthened).** Claude's independent position named `source-prompt.md` / `filled-prompt.md` as the QA-prompt edit location. The live templates disprove that: `source-prompt.md` is the intake artifact, and `filled-prompt.md`'s only flexible slot (the Dormant Overlay) explicitly forbids "scoring criteria, formula menus, lead-selection rules" — exactly what the QA checks are. The naming is withdrawn, and the deeper round surfaced that no runtime-pack template exposes a QA-prompt section at all. This becomes the one carried-forward open implementation item (see `## Decision`).

## Decision

Plan `07s-pr-research-qa` as a pure reconciliation leaf. Concretely:

1. **Reuse the merged QA artifact verbatim.** `research-qa.md` keeps its merged frontmatter (`_schema_version: "1.0.0"`, `status` ∈ `approved`/`revise`/`blocked`, `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, `produced_by_phase`, `issues_found[]` of `{severity, artifact, finding, required_action}`) and its prose body (`## Verdict`, `## Checks`, `## Required Repairs`). No schema or field change; no version bump.
2. **Consume the wider source-input set.** The QA prompt reads `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the relevant `digital-pr-angles` library surfaces.
3. **Apply the library QA checks as rule-bound prompt instructions** against the bundle and the selected angle: re-score the selected angle's evidence against the scoring matrix + 80+ gate; apply the kill rules as disqualifiers; audit the proof-ledger source hierarchy, tiers, access notes, unresolved markers, and red flags; recalculate or sanity-check every number, denominator, ranking, formula, weight, proxy boundary, and human-unit conversion.
4. **Show the work in `## Checks`; put repairs in `issues_found[]`.** The QA body must carry the re-score result, kill-rule outcome, ledger/source-tier audit, recalculation notes, and proxy-boundary review; `issues_found[]` (with `severity: blocking` for blockers) plus `## Required Repairs` carry the machine-readable repair list.
5. **State the blocking gate as it actually is.** Live enforcement = operator checkpoint #3 (`checkpoint: true`) + handoff contract `PCC-DLPR-005` + the writers' required `consumed_research_qa` frontmatter on `press-release.md`/`research-article.md`/`journalist-pitch.md`. The status field stays strict and machine-readable as the future seam, with an explicit note that the automated `status == approved` gate is deferred to the `03p` constraint-#1 owner and currently unowned under the `03p` zero-writers contract. `proxy-approved` = an operator override recorded in `handoff_notes`, still gated by checkpoint #3.
6. **Keep `browser-core` as the only automation lane** and honor Option Y: the library is never `force_load`ed and no separate master prompt is installed; reconciliation edits land on per-leaf runtime surfaces with library precedence.

Open item carried into implementation (not a planning blocker): **no runtime-pack template exposes a QA-prompt section today.** Implementation must resolve where the reconciled QA-check text lands — either (a) it is operator-composed at the ChatGPT-UI turn with only the `research-qa.md` output durable and the QA-check instructions living in this leaf's `browser-core` handoff / phase plan, or (b) a QA-prompt surface is added under the ownership of the browser-run leaf `11p` or the blueprint. This is an implementation-surface choice, not an unresolved planning fork; both consultants agree it does not block synthesis. Planning is awaiting approval.

## Dependencies

- Upstream: `06s-pr-research-build` (produces `research-bundle.md`), `05s` angle selection (produces `selected-angle.md`/`angle-options.md`) — both must exist before QA runs.
- Contract owners: `02p-pr-artifact-contracts` (merged — `research-qa.md` template + schema migration boundary), `03p-pr-skill-contracts` (merged zero-writers — deferred automated-gate owner).
- Downstream: `08p`/`09p`/`10p` writers consume the approved verdict via `consumed_research_qa`; browser-run evidence artifact owned by `11p`.

## Detailed Checklist

### Reconcile the QA ChatGPT-UI prompt (Option Y, rule-bound)
- [ ] Do not create a new QA-prompt file and do not `force_load` the library onto `browser-core`.
- [ ] Resolve the QA-check landing surface (open implementation item): operator-composed at the UI turn with the instructions in this leaf's `browser-core` handoff/phase plan, vs. a surface owned by `11p`/blueprint. Do not hard-code `source-prompt.md` or `filled-prompt.md` (intake / angle-generation artifacts; `filled-prompt.md`'s Dormant Overlay forbids scoring criteria).
- [ ] Require the QA source inputs to be `research-bundle.md`, `selected-angle.md`, `angle-options.md`, and the relevant `digital-pr-angles` library surfaces.
- [ ] Mold in the angle scoring matrix + 80+ gate (`digital-pr-angle-library.md` §4 / checklist scorecard) as a re-score of the **selected** angle's evidence against the bundle.
- [ ] Mold in the kill rules (angle-library §6 / checklist) as disqualifiers (weak/unverifiable data, unexplainable methodology, client-is-the-story, legal/medical/financial risk).
- [ ] Mold in the proof-ledger source hierarchy + red flags (`digital-pr-proof-ledger.md`) applied to the bundle's evidence ledger.
- [ ] Preserve all non-conflicting existing QA/prompt text (mold, don't destroy); scope any supersession to the specific conflicting element only.
- [ ] Instruct the model to return exactly one `status`: `approved`, `revise`, or `blocked`.

### Bind the verdict to the existing contract
- [ ] Use the merged `research-qa.md` template and `schemas/research-qa.schema.json` verbatim; no new fields, no version bump.
- [ ] Show the rule-application evidence in `## Checks`: the angle re-score vs the 80+ gate, the kill-rule result, the proof-ledger/source-tier audit, recalculation/sanity-check notes, and proxy-boundary review.
- [ ] Map every required repair into `issues_found[]` (`severity` incl. `blocking`, `artifact`, `finding`, `required_action`) plus `## Required Repairs`.
- [ ] Set `source_inputs` to the consumed input paths; set `produced_by_phase` to this phase id.
- [ ] Record any operator proxy-approval as an explicit override in `handoff_notes`.

### Blocking gate (honest current state)
- [ ] Record that live enforcement = operator checkpoint #3 (`checkpoint: true`) + handoff contract `PCC-DLPR-005` + writers' required `consumed_research_qa`.
- [ ] Record that the automated `status == approved` code gate is deferred (manifest constraint #1 → `03p`) and currently unowned under the `03p` zero-writers contract; keep the status field strict/machine-readable as the future seam and state plainly it is currently unconsumed.
- [ ] Define `proxy-approved` as an operator override recorded in `handoff_notes`, still gated by checkpoint #3.

### Operator checkpoint and loopbacks
- [ ] Present `status` + the `issues_found[]` summary to the operator at checkpoint #3.
- [ ] `approved` → allow `08p`/`09p`/`10p` to proceed, with stated limitations carried forward.
- [ ] `revise` → return to `06s` research build or re-prompt ChatGPT to revise the bundle, then rerun QA.
- [ ] `blocked` → return to `05s` angle selection or `06s` research build per the blocker.

### Preservation / non-goals
- [ ] Do not redefine `research-qa.md` or its schema.
- [ ] Do not write press release, article, or pitch copy (`08p`/`09p`/`10p`).
- [ ] Do not define the browser-run manifest/log (leaf `11p`).
- [ ] Do not gather first-pass research or re-run angle selection (`05s`/`06s`).

### Verification
- [ ] A filled `research-qa.md` validates against `schemas/research-qa.schema.json`.
- [ ] The reconciled QA prompt names the matrix / kill-rules / red-flags explicitly (rule-bound, not free-form).
- [ ] `## Checks` visibly shows the re-score, kill-rule result, ledger audit, and recalculation notes; `issues_found[]` carries only repairs.
- [ ] Writers cannot proceed without an `approved` (or proxy-approved) verdict at checkpoint #3.

## Acceptance Criteria

- Final copy phases are blocked unless `research-qa.md` `status` is `approved` or explicitly proxy-approved (operator override in `handoff_notes`), enforced at operator checkpoint #3 + `PCC-DLPR-005` + `consumed_research_qa`.
- QA is performed after first-pass research exists, consuming the bundle plus the selected angle and its options.
- QA runs in the ChatGPT UI and is driven/captured through `browser-core`.
- QA applies the scoring matrix + 80+ gate, kill rules, and proof-ledger checks as rule-bound checks and shows the evidence in `## Checks`; it checks numbers and research, not just prose quality.
- Status semantics are strict:
  - `approved`: no blocking/high-severity research defect remains, the selected angle still clears the scoring gate, no kill rule fires, and limitations are explicit enough to travel into all final copy.
  - `revise`: the angle remains viable but the bundle needs specific repairs to numbers, source framing, method explanation, limitations, or claim wording.
  - `blocked`: the method, source availability, angle viability, or risk profile cannot support final copy without returning to angle selection or substantially rebuilding the research.
- The merged `research-qa.md` artifact and schema are reused verbatim — no new artifact, schema bump, PR-domain skill, code gate, or standalone QA-prompt file.

## Done Means

- Planning defines the ChatGPT-UI QA prompt reconciliation, the verbatim verdict binding, and the honest blocking-gate contract.
- Both consultants have written substantive independent positions and rebuttal addendums, and synthesis has merged them into this brief.
- The one open implementation-surface item (where the reconciled QA-check text lands) is recorded for the implementation phase.

## Grounding Anchors

- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/source-prompt.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-proof-ledger.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

## Doc/Code Tensions

- The workflow originally bundled research and audit. The operator clarified that QA must happen after research is done in the ChatGPT UI. Resolved contract: `06s-pr-research-build` produces the bundle; `07s-pr-research-qa` double-checks it.
- Cross-phase library input (forward note, recorded 2026-06-06): the operator-supplied PR library docs carry an angle scoring matrix with a ≥80 approval gate, kill rules, and proof-ledger red flags / source hierarchy that this QA phase should apply as **deterministic mechanical checks** against `research-bundle.md` (score the bundle's angle against the matrix, apply kill rules, flag red-flag sources) — not as new copy or a new scoring algorithm. The docs now live at `.claude/skills/_shared/libraries/digital-pr-angles/` as a reference library (see `INDEX.md`); the earlier `force_load`-onto-`browser-core` plan is invalid (`browser-core` is outside the skill registry, so `library-injection.ts` cannot reach it) and is superseded by Option Y: reconcile the QA checks onto the per-leaf runtime surface with library precedence.
- Artifact already merged (recorded 2026-06-09, Claude planning grounding pass): the brief's QA-artifact fields read as if defining `research-qa.md`, but the artifact is already merged by leaf `02p-pr-artifact-contracts` — fixed template (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`), Draft 2020-12 schema with the `approved`/`revise`/`blocked` `status` enum and `issues_found[]` of `{severity, artifact, finding, required_action}` (`.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`), and a filled example. The README declares the schema a migration boundary. Resolved contract: this leaf reuses the merged artifact and schema verbatim, folding the brief's free-form QA-artifact fields into the existing `## Verdict`/`## Checks`/`## Required Repairs` body and `issues_found[]`; it does not redefine the artifact or bump the schema.
- Status gate deferred and unowned (recorded 2026-06-09, Claude planning grounding pass): the acceptance criterion "Final copy phases are blocked unless `research-qa.md` status is `approved`" implies an automated status gate, but the merged blueprint manifest (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`) defers the status-field gate owner to `03p-pr-skill-contracts` (constraint #1, with a promotion criterion) while pinning the live block as operator checkpoint #3 (`checkpoint: true`) plus handoff contract `PCC-DLPR-005`. Per the recorded `03p` zero-writers contract, no PR skill inspects the verdict, so the automated status gate is currently unowned. Resolved contract: this leaf records the block as checkpoint #3 + `PCC-DLPR-005` + the writers' required `consumed_research_qa` frontmatter, and routes any automated-gate ambition to the deferred constraint-#1 owner rather than building it here.
- No QA-prompt surface in the runtime pack (recorded 2026-06-09, Claude rebuttal-of-rebuttal grounding pass): both independent positions assumed the reconciled QA-check text lands on an existing prompt template, but no runtime-pack template exposes a QA-prompt section. `source-prompt.md` is the intake artifact (Operator Request / Explicit Constraints / Handoff Notes feeding business-context), `filled-prompt.md` is the angle-generation artifact whose only flexible slot — the Dormant Overlay — explicitly forbids "scoring criteria, formula menus, lead-selection rules," and `research-qa.md` is the verdict output (Verdict / Checks / Required Repairs), not a prompt (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/source-prompt.md`, `.../filled-prompt.md`, `.../research-qa.md`). Resolved direction: do not hard-code a QA-prompt file; synthesis names the QA-check landing surface as an open implementation question — operator-composed at the ChatGPT-UI turn with only the `research-qa.md` output durable, vs. a surface owned by `11p`/blueprint — rather than assuming a runtime-pack prompt template exists.

## Addendum Log

- 2026-05-27: Rewritten after operator requested explicit post-research ChatGPT UI QA phase.
- 2026-06-06: Recorded the cross-phase PR-library QA slice (angle scoring ≥80 gate, kill rules, proof-ledger red flags / source hierarchy as deterministic checks) as input for the independent planning positions. No `_shared/` slice files built; no handoff edits; no state change (`P-draft`).
- 2026-06-06: SUPERSEDED MECHANISM. The PR-library docs now live at `.claude/skills/_shared/libraries/digital-pr-angles/` (reference library; see issue `pr-angle-library`). The earlier `force_load`-onto-browser-core plan is invalid — `browser-core` is outside the skill registry, so `library-injection.ts` cannot reach it — and is superseded: the angle research is reconciled directly into the prompt surfaces (library precedence). This leaf reconciles its own QA phase against the reference library in its own planning. No state change (`P-draft`).
- 2026-06-09: Claude wrote its initial independent planning position (`planning/claude.md`), reframing the leaf as reconciliation-not-construction against the merged `02p` artifact/schema, the merged blueprint manifest, and the `digital-pr-angles` reference library. Recorded two grounding tensions in `## Doc/Code Tensions` (artifact already merged; automated status gate deferred/unowned). No state change (`P-draft`); Codex independent position still pending.
- 2026-06-09: Claude wrote its `## Rebuttal Addendum` against Codex's independent position — adopted Codex's wider QA source-input set and strict status mapping, contested the "deterministic status field to consume" framing as understating the deferred/unowned automated-gate ownership. No state change (`P-draft`); Codex rebuttal addendum still pending for synthesis.
- 2026-06-09: Codex wrote its `## Rebuttal Addendum` against Claude's independent position (accepted the reconciliation framing and status-gate correction; tightened the prompt-surface target so synthesis does not hard-code an unproven QA prompt file). With both substantive independent positions and both substantive rebuttal addendums on disk, state advanced `P-draft -> P-synth`.
- 2026-06-09: Claude wrote an operator-requested rebuttal-of-rebuttal in `planning/claude.md` against Codex's rebuttal addendum — conceded and strengthened the prompt-surface correction (dropped the `source-prompt.md` / `filled-prompt.md` naming after verifying `filled-prompt.md`'s Dormant Overlay forbids scoring criteria), adopted the evidence-in-`## Checks` refinement, and surfaced a new tension: no QA-prompt surface exists in the runtime pack, so synthesis must name where the reconciled QA-check text lands. Both standard rebuttal addendums remain substantive; state stays `P-synth`.
- 2026-06-09: Synthesis pass — merged both independent positions and both rebuttal rounds into this brief. Adopted the reconciliation framing, Codex's wider source-input set and strict status mapping, Claude's honest status-gate description, the merged "deterministic = rule-bound + evidence in `## Checks`" definition, and the withdrawal of the hard-coded prompt-surface naming. One open implementation-surface item carried forward (where the reconciled QA-check text lands). No unresolved planning fork. State stays `P-synth` pending operator approval to begin implementation planning.
