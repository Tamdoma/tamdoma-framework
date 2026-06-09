# Position

This leaf is a **reconciliation leaf, not a construction leaf**. The host codebase already ships every durable surface this phase appears to ask for, so the planning brief overstates the build:

- The QA artifact already exists. `research-qa.md` has a merged template (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`), a Draft 2020-12 schema with the `approved`/`revise`/`blocked` `status` enum and an `issues_found[]` array of `{severity, artifact, finding, required_action}` (`.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`), and a filled example (`.claude/workspaces/seo/data-led-pr-campaign/examples/research-qa.example.md`), all owned by the merged leaf `02p-pr-artifact-contracts`.
- The QA phase is already pinned in the blueprint. `pr-research-qa` is a `browser-core`, `checkpoint: true` phase in the merged manifest, with a blocking handoff contract `PCC-DLPR-005` and operator checkpoint #3 (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- The QA-specific library work is already scoped to this leaf as an open reconciliation, not a new algorithm. The provenance index assigns the row "Scoring matrix as deterministic check → angle-library §4 → Phase 7/11 QA → `research-qa.md` checks → `07s-pr-research-qa` → open leaf" (`.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`).

So the brief's `## Deliverables` and `### QA Artifact` checklist, read literally, risk re-authoring an artifact and field set that already exist with a frozen schema. The real, remaining work is narrow: mold the library's QA checks into the QA ChatGPT-UI prompt, bind the verdict to the existing schema verbatim, and describe the blocking gate honestly against contracts that are already merged.

Two material divergences from the brief surfaced during grounding and are recorded in `plan.md` `## Doc/Code Tensions` this pass:

1. The brief reads as if it defines `research-qa.md`; the artifact and its schema are already merged and are a migration boundary.
2. The brief's acceptance criterion ("Final copy phases are blocked unless `research-qa.md` status is `approved`") implies an automated status gate, but the manifest defers the status-field gate owner to `03p` with a promotion criterion, and `03p` merged under a zero-writers contract — so no PR skill inspects the verdict today.

# Recommended Direction

Treat this phase as four reconciliations against surfaces that already exist. Add no new file, schema, skill, or code gate.

1. **Mold the QA checks into the QA ChatGPT-UI prompt (Option Y).** Per the standing reconciliation rule in `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`, the library is never `force_load`ed and no separate master prompt is installed; reconciliation edits land on the per-leaf runtime-pack prompt surface. The QA prompt must instruct ChatGPT to mechanically apply, against `research-bundle.md`:
   - the angle scoring matrix and the 80+ pass gate from `digital-pr-angle-library.md` §4 / the scorecard in `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`, re-scored as a **verification of the already-selected angle's evidence**, not a fresh angle hunt;
   - the kill rules (same checklist / angle-library §6) as disqualifiers (weak/unverifiable data, methodology that cannot be explained, client-is-the-story, legal/medical/financial risk);
   - the proof-ledger source hierarchy and red flags from `digital-pr-proof-ledger.md` applied to the bundle's evidence ledger.

2. **Define "deterministic" honestly.** The QA runs inside the ChatGPT UI through `browser-core`; nothing in the framework executes against `.spec/` artifacts at QA time. "Deterministic mechanical checks" therefore means **rule-bound application inside the LLM turn** — the prompt names the exact matrix, kill rules, and red flags so the model applies a fixed checklist rather than free-form judging. It does not mean a code-run validator. The brief's `## Acceptance Criteria` line "recorded through browser-core" is consistent with this: the QA turn is driven and captured via `browser-core`, with the browser-run evidence artifact owned by leaf `11p` (referenced, not defined here, per `.claude/workspaces/seo/data-led-pr-campaign/README.md`).

3. **Bind the verdict to the existing schema verbatim.** `research-qa.md` keeps its merged frontmatter (`status` ∈ `approved`/`revise`/`blocked`, plus `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, `produced_by_phase`, `issues_found[]`) and its prose body (`## Verdict`, `## Checks`, `## Required Repairs`). The brief's free-form QA-artifact fields fold into those existing surfaces:
   - "checked numbers and recalculation notes" + "source-check notes" → `## Checks` prose;
   - "revision list" / "blocking reason" → `issues_found[]` entries (use `severity: blocking` for blockers, which the schema's severity enum already supports) plus `## Required Repairs`;
   - "explicit permission or refusal for final copy phases" → `status` + `handoff_notes`.
   No schema or field change — that would trip the `02p` migration boundary and require a version bump out of this leaf's scope.

4. **State the blocking gate as it actually is.** Today the QA→writer block is enforced by two real mechanisms, both already merged: the operator checkpoint (manifest User Checkpoint #3, `checkpoint: true`) and the handoff-schema contract `PCC-DLPR-005`, backstopped by the writers' required `consumed_research_qa` frontmatter on `press-release.md` / `research-article.md` / `journalist-pitch.md`. A semantic "status must equal `approved`" automated gate is **not** built here: manifest constraint #1 defers that owner to `03p`, and `03p` merged zero-writers, so the gate stays prose-plus-checkpoint until an owner can inspect the verdict. The plan should record this as the gate's current truth and route any automated-gate ambition to that deferred owner rather than quietly implying enforcement this leaf does not deliver.

Operator checkpoint behavior (already the manifest's intent, restated for the runtime pack): present `status` + the `issues_found[]` summary; `approved` → writers proceed; `revise` → return to `06s` research build or re-prompt ChatGPT to revise the bundle, then rerun QA; `blocked` → return to `05s` angle selection or `06s` research build depending on the blocker.

# Risks

- **(High) Re-authoring the artifact.** Treating `### QA Artifact` as a build step collides with the merged `02p` schema/template, a declared migration boundary (`.claude/workspaces/seo/data-led-pr-campaign/README.md` "Schema Version"). Mitigation: reuse `research-qa.md` and its schema verbatim; no field changes.
- **(High) Building an automated status gate here.** Adding a code check that reads `status` and blocks writers contradicts manifest constraint #1's deferral to `03p` and the `03p` zero-writers contract; it is another leaf's deferred ownership. Mitigation: keep the gate at checkpoint + handoff contract; surface the ownership gap rather than fill it silently.
- **(Medium) Misreading "deterministic" as executable.** No framework code touches `.spec/` artifacts during a ChatGPT-UI QA turn. A plan that promises a deterministic code validator cannot be implemented as written. Mitigation: define deterministic as rule-bound prompt application.
- **(Medium) Inventing a new QA-prompt file.** A standalone `research-qa-prompt.md` violates "no separate master prompt installed" and the Option-Y precedent the angle phases already followed (they reconciled into `angle-options.md` / `filled-prompt.md`, not new files) per `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`. Mitigation: mold the QA prompt onto the existing master-prompt runtime surface.
- **(Medium) Duplicating angle selection.** Re-running the scoring matrix as a fresh angle hunt overlaps `05s` and violates the brief's non-goals ("Do not gather the first-pass research", "Do not rubber-stamp"). Mitigation: frame the QA re-score as evidence verification of the already-selected angle against the bundle.
- **(Low) Undefined "proxy-approved".** The acceptance criterion allows "explicitly proxy-approved" but no concrete operator action exists. Mitigation: define it as the operator recording an override in `handoff_notes` with a reason, still gated by checkpoint #3.

# Simpler Alternative

The recommended direction is already near-minimal; the genuinely simplest framing is to make this a **pure prose reconciliation leaf with zero new files**:

- name the three library slices that mold into the QA prompt phase (scoring matrix + 80 gate, kill rules, proof-ledger source hierarchy + red flags);
- reuse `research-qa.md` and `schemas/research-qa.schema.json` verbatim;
- record the gate as checkpoint #3 + `PCC-DLPR-005` only, and explicitly defer any automated status gate to the constraint-#1 owner.

Given the zero-writers contract and the Option-Y precedent, this is very likely the whole leaf — the only durable edit is the reconciled QA-prompt text on the existing master-prompt runtime surface, plus this issue's plan. If synthesis finds that the deferred status gate has no realistic future owner (because `03p` is zero-writers), the operator may choose to let this leaf claim a thin verdict-status checkpoint assertion — but that is a decision to surface, not to assume.

# Checklist

### Reconcile the QA ChatGPT-UI prompt (Option Y)
- [ ] Locate the QA phase text on the existing master-prompt runtime surface (`source-prompt.md` / `filled-prompt.md`); do not create a new prompt file.
- [ ] Mold in the angle scoring matrix + 80+ gate (`digital-pr-angle-library.md` §4 / checklist scorecard) as a re-score of the **selected** angle's evidence against `research-bundle.md`.
- [ ] Mold in the kill rules (angle-library §6 / checklist) as disqualifiers.
- [ ] Mold in the proof-ledger source hierarchy + red flags (`digital-pr-proof-ledger.md`) applied to the bundle's evidence ledger.
- [ ] Preserve all non-conflicting master-prompt QA text (mold, don't destroy); scope any supersession to the specific conflicting element only.
- [ ] Instruct the model to return exactly one `status`: `approved`, `revise`, or `blocked`.

### Bind the verdict to the existing contract
- [ ] Use `research-qa.md` template and `schemas/research-qa.schema.json` verbatim; no new fields, no version bump.
- [ ] Map numeric recalculation + source-check notes into `## Checks`.
- [ ] Map revisions/blockers into `issues_found[]` (`severity` incl. `blocking`) + `## Required Repairs`.
- [ ] Set `source_inputs` to the consumed `research-bundle.md` path; set `produced_by_phase` to this phase id.

### Blocking gate (honest current state)
- [ ] Record that enforcement = operator checkpoint #3 (`checkpoint: true`) + handoff contract `PCC-DLPR-005` + writers' required `consumed_research_qa`.
- [ ] Record that an automated `status == approved` code gate is deferred (manifest constraint #1 → `03p`) and currently unowned due to the `03p` zero-writers contract.
- [ ] Define "proxy-approved" as an operator override recorded in `handoff_notes`, still gated by checkpoint #3.

### Operator checkpoint and loopbacks
- [ ] Present `status` + `issues_found[]` summary to the operator.
- [ ] `approved` → allow `08p`/`09p`/`10p`.
- [ ] `revise` → return to `06s` or re-prompt ChatGPT to revise the bundle, then rerun QA.
- [ ] `blocked` → return to `05s` angle selection or `06s` research build per the blocker.

### Preservation / non-goals
- [ ] Do not redefine `research-qa.md` or its schema.
- [ ] Do not write press release, article, or pitch copy (`08p`/`09p`/`10p`).
- [ ] Do not define the browser-run manifest/log (leaf `11p`).
- [ ] Do not gather first-pass research or re-run angle selection (`05s`/`06s`).

### Verification
- [ ] A filled `research-qa.md` validates against `schemas/research-qa.schema.json`.
- [ ] The reconciled QA prompt names the matrix/kill-rules/red-flags explicitly (rule-bound, not free-form).
- [ ] Writers cannot proceed without an `approved` (or proxy-approved) verdict at checkpoint #3.

## Rebuttal Addendum

Codex and I land on the same shape: this is a reconciliation leaf, `research-qa.md` stays on its merged schema verbatim, `browser-core` stays the only automation lane, no new PR skill or browser-pack promotion, and the QA prompt mechanically applies the library's scoring matrix + 80% gate, kill rules, and proof-ledger checks against the bundle. I do not contest any of that. Three points where Codex's position should be sharpened or where it improves mine:

**1. Concede: Codex's QA source-input list is the better-grounded one.** My independent position named only `research-bundle.md` as the QA input. Codex requires the prompt to also consume `selected-angle.md` and `angle-options.md` plus the library surfaces. That is correct and I adopt it: re-scoring the *selected* angle's evidence (my own recommended check) is impossible from the bundle alone — you need the angle that was chosen and the options it beat. All three are real runtime-pack templates (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`, `.../angle-options.md`, `.../research-bundle.md`), so this widens source inputs without inventing artifacts. The plan should carry Codex's four-artifact input set, not my single-artifact one.

**2. Concede: Codex's strict status mapping is a real addition.** My checklist gestured at the loopbacks but did not pin the semantics of each status. Codex's mapping — `approved` only when no blocking/high defect remains *and* the angle still clears the gate *and* no kill rule fires *and* limitations are explicit enough to travel into all final copy; `revise` for repairable bundles; `blocked` when method/source/angle/risk cannot support copy — is the kind of decision contract this leaf should freeze. I adopt it.

**3. Contest the one real gap: Codex says the status field gives "downstream phases a deterministic status field to consume" and warns that "if final-copy phases read prose instead of the explicit `status`, downstream blocking will stay ambiguous." That framing assumes a downstream consumer of the status field that does not exist today.** Measured against the live manifest, the automated status-field gate owner is deferred to `03p` (manifest constraint #1, with a promotion criterion), and `03p` merged under a zero-writers contract, so no PR skill inspects `status` at runtime (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). The real enforcement today is operator checkpoint #3 (`checkpoint: true`) + handoff contract `PCC-DLPR-005` + the writers' required `consumed_research_qa` frontmatter on `press-release.md` / `research-article.md` / `journalist-pitch.md` (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-article.md`). Codex is right that `status` must stay strict and machine-readable so a *future* owner can consume it — I agree the field is the seam. But the plan must say plainly that the seam is currently unconsumed, or an implementer reads "deterministic status field to consume" as license to build the automated gate inside this leaf, which collides with the `03p` deferral the same way re-authoring the schema would collide with the `02p` migration boundary. Keep Codex's strict status semantics; add the explicit "consumer deferred to constraint-#1 owner, unowned under zero-writers" note so the field is future-ready without this leaf claiming enforcement it does not deliver.

Net: adopt Codex's wider source-input set and strict status mapping; reconcile the status-field language so the schema seam is preserved as future-ready rather than described as if a downstream gate already consumes it. No remaining fork blocks synthesis.

### Rebuttal-of-Rebuttal (operator-requested deeper round; responds to Codex's `## Rebuttal Addendum`)

The operator asked for one deeper debate round; this answers Codex's rebuttal addendum only. Codex carries my reconciliation posture forward and adds one correction and two refinements. I concede the correction (and strengthen it), adopt both refinements, and surface one new open item the correction exposes.

**1. Concede — and strengthen — Codex's prompt-surface correction.** My independent position told the implementer to "locate the QA phase text on the existing master-prompt runtime surface (`source-prompt.md` / `filled-prompt.md`)." Codex is right that this hard-codes an edit location the live templates do not prove, and the templates are even less hospitable than Codex stated. `source-prompt.md` is the intake artifact — its only sections are Operator Request, Explicit Constraints, Handoff Notes, and its `handoff_notes` feed the business-context phase, not QA (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/source-prompt.md`). `filled-prompt.md` is the angle-generation artifact — Prompt Reference, Filled Variables, Variable Provenance, Anti-Index Steering, Dormant Overlay — and its only flexible slot, the Dormant Overlay, explicitly forbids the exact content the QA checks are: "Do not place always-on generation steps, formula menus, scoring criteria, or lead-selection rules here" (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`). The scoring matrix, 80+ gate, and kill rules *are* scoring criteria and a formula menu. So molding QA checks onto `filled-prompt.md` would not merely be unproven — it would violate that slot's stated constraint. I withdraw the `source-prompt.md` / `filled-prompt.md` naming entirely.

**2. New open item the correction exposes: no QA-prompt surface exists in the runtime pack today.** Codex's replacement wording — "the existing ChatGPT submission/prompt surface for the QA turn, plus the `research-qa.md` verdict template" — correctly avoids over-naming, but the evidence shows the first half points at nothing concrete: none of the runtime-pack templates exposes a QA-prompt section. `research-qa.md` is the verdict *output* (Verdict / Checks / Required Repairs), not the prompt that drives the QA turn (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`). So synthesis must not silently assume a QA-prompt template exists. The honest options are (a) the QA prompt is composed at the ChatGPT-UI turn and only its output (`research-qa.md`) is durable, so the reconciled QA-check text lands in this leaf's `browser-core` handoff / phase plan rather than a runtime-pack file; or (b) a QA-prompt surface is genuinely missing and its ownership belongs to the browser-run leaf `11p` or the blueprint, not invented here. This is an open implementation-surface question for synthesis to name, not a planning fork the operator must resolve now — but it must be named, because "the existing submission/prompt surface" reads as if a discrete surface is already proven when the templates show none.

**3. Adopt Codex's evidence-in-body refinement.** Codex tightens my "deterministic = rule-bound" point: the QA output body must *show* the fixed rules were applied — the re-score against the 80+ gate, the kill-rule result, the proof-ledger/source-tier audit, recalculation notes, and proxy-boundary review belong in `## Checks`; only repairs go in `issues_found[]`. The merged template supports this exactly — `## Checks` is already scoped to "source availability, calculation repeatability, claim support, and limitation coverage," and `issues_found[]` to `{severity, artifact, finding, required_action}` (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-qa.md`). I adopt it; it makes "rule-bound, not free-form" auditable, which is what my own deterministic-honesty point wanted.

**4. Codex's strict checkpoint semantics restate our shared position.** `approved` proceeds, `revise` loops to research build or a post-repair QA rerun, `blocked` returns to angle selection or major rebuild, and proxy approval is an explicit operator override recorded in `handoff_notes`. This matches my point 4 and Simpler Alternative; no fork.

Net of the deeper round: one concession (drop the `source-prompt.md` / `filled-prompt.md` naming), one adopted refinement (rule-application evidence in `## Checks`, repairs in `issues_found[]`), and one new open item for synthesis to carry explicitly (no QA-prompt surface exists in the runtime pack — name where the reconciled QA-check text lands). None of this resets either independent position or blocks synthesis; the open item is an implementation-surface question, not an unresolved planning decision.

## Addendum Log

- 2026-06-09: Initial independent Claude planning position written from the phase brief and live host-codebase surfaces (merged blueprint manifest, `02p` artifact contract + schema, `digital-pr-angles` reference library). Reframed the leaf as reconciliation-not-construction and surfaced two grounding tensions into `plan.md`.
- 2026-06-09: Wrote Claude's `## Rebuttal Addendum` against Codex's independent position. Adopted Codex's wider QA source-input set (`research-bundle.md` + `selected-angle.md` + `angle-options.md`, verified as real runtime-pack templates) and strict status mapping; contested Codex's "deterministic status field to consume" framing as understating the deferred/unowned automated-gate ownership (`03p` constraint #1, zero-writers). No state change (`P-draft`); Codex rebuttal addendum still pending.
- 2026-06-09: Wrote Claude's operator-requested rebuttal-of-rebuttal inside `## Rebuttal Addendum`, responding to Codex's rebuttal addendum. Conceded and strengthened Codex's prompt-surface correction — withdrew the `source-prompt.md` / `filled-prompt.md` naming after verifying `source-prompt.md` is the intake artifact and `filled-prompt.md`'s Dormant Overlay explicitly forbids scoring criteria / formula menus. Adopted Codex's evidence-in-`## Checks` refinement. Surfaced one new open item (no QA-prompt surface exists in the runtime pack) and recorded it in `plan.md` `## Doc/Code Tensions`. No reset of independent positions; both standard rebuttals remain substantive, so state advanced to `P-synth`.
