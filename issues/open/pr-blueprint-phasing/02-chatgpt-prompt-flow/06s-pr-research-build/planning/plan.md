# Planning Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/06s-pr-research-build/`

## User Intent Snapshot

Requested change: Plan the research-build phase that prompts ChatGPT in the UI to research the operator-approved PR angle thoroughly and produce the initial findings bundle.

Outcome sought: A complete `research-bundle.md` containing sources, methods, calculations or proxy analysis, findings, limitations, and source-access notes before any QA or final drafting begins.

Why this matters now: The live run showed that final copy can appear before the research and calculations are actually complete unless research is its own phase.

Constraints and exclusions: Do not write final press release, article, or journalist pitch copy. Do not require every campaign to be an index. Do not use a deterministic universal calculator.

Decision trigger: The plan is ready when implementation can run the research prompt, save the findings bundle, and hand it to the next ChatGPT UI QA phase.

## Scope

- Steer the existing ChatGPT conversation to complete the master prompt's research phases (Phases 9-14) for the operator-approved angle and STOP before headlines/press-release phases.
- Bind the inbound handoff to the live `pr-research-build` browser-core gate rather than a single named artifact.
- Harvest the raw ChatGPT research response into the browser run's `artifacts/` evidence path.
- Normalize the harvested research into the campaign runtime-pack `research-bundle.md` using the existing template sections.
- Support variable data-led PR methods (rankings, comparisons, access gaps, forecasts, risk analyses, trend syntheses, seasonal hooks) by keeping the bundle method-agnostic in findings shape while holding fixed transparency sections.
- Stop before QA and final deliverable drafting.

## Non-Goals

- Do not double-check or judge the research in this phase; that belongs to `07s-pr-research-qa`.
- Do not render final copy (press release, article, or pitch).
- Do not create a universal scoring model or per-metric field schema.
- Do not author a second research-instruction system that re-specifies the master prompt's ledger, reproducibility bundle, or calculation gate.
- Do not promote the bundle into any `deliverables/` root; pack promotion stays with leaves `11p-pr-browser-core-recording` and `12s-pr-pack-promotion`.

## Deliverables

- A research-build continuation steer that references the master prompt's Phases 9-14 by number and stops before Phase 15 (headlines) / Phase 16 (press release).
- The harvested raw ChatGPT research response saved under `.spec/workspaces/seo/browser-automation/runs/<run_id>/artifacts/`.
- The normalized `research-bundle.md` written to `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, filling the existing runtime-pack template: shared header (`_schema_version`, `status`, `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, `produced_by_phase`) plus `## Evidence Ledger`, `## Method`, `## Findings`, `## Limitations`.
- A read-only browser-core monitor-and-harvest recipe (dry-run stage) that waits out the long Phase 13 response without interrupting it.
- A post-harvest boundary check that the bundle contains no press-release / article / pitch sections.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md` — the master prompt; owns Phases 9-14, the source access ledger, the reproducibility bundle, the calculation gate, and the proxy/blocked-data rules.
- `issues/pr-blueprint-phasing/pr-blueprint-phasing.md` — the seed; the single-prompt run's premature-final-copy failure is the root cause this leaf must guard.
- `selected-angle.md` contract from the angle checkpoint leaf (`05s-pr-angle-checkpoint`).
- Operator correction that calculations matter but vary by PR angle.
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` — confirms `pr-research-build`, `pr-research-qa [checkpoint]`, and the final-copy phases are separate browser-core phases.
- `.claude/workspaces/seo/data-led-pr-campaign/README.md` — confirms the campaign runtime-pack home and that the QA verdict is a separate artifact.
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md` — the existing bundle template (header + four body sections).
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateDataLedPrResearchBuildHandoff` / `PCC-DLPR-003`: the four-input handoff gate.
- `.claude/hooks/validation/validate-spec-path.ts` — `browser-automation/runs/<run-id>/` admits only `manifest.json` / `log.md` / `artifacts/.+`; `data-led-pr-campaign/<client_slug>/<run_id>/.+` is the accepted runtime-pack pattern.
- `.claude/hooks/tests/test-workspace-state-scoping.ts` — the `pr-research-build` handoff fixture splits `deliverable_dir` (campaign pack) from `ideation_evidence_path` (browser-run manifest).

## Findings

- Research build and research QA must be separate phases, and the blueprint manifest already enforces that cross-phase separation structurally.
- The master prompt is the research-content engine. This leaf's only genuinely new work is the in-phase stop boundary and the harvest contract; the bundle's internal rigor (ledger, reproducibility, calc gate, proxy/blocked rules) is reused from the master prompt verbatim, not re-specified.
- Artifacts split across two enforced locations: raw harvest under the browser run's `artifacts/`, normalized bundle in the campaign runtime pack. A bare `research-bundle.md` under `browser-automation/runs/<run-id>/` would be rejected by `validateSpecPath`.
- The bundle reuses the existing four-section template. Inventing a new section list (including an "open questions for QA" or "preliminary publishability self-status" field) is itself the parallel-path smell; the QA verdict is a separate artifact with its own `approved`/`revise`/`blocked` status.
- The inbound contract is four `verified_inputs`, not one artifact: `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`, each present on disk and listed in `verified_inputs`, or `PCC-DLPR-003` fails.
- The phase must be reconstructable from those verified artifacts. Same-conversation continuation is a worthwhile optimization when the thread is live, but never a dependency.
- The bundle stays method-agnostic in findings shape while holding the template's fixed transparency sections; a per-metric schema is the forbidden universal calculator.
- "Failed research" — a blocked-data outcome naming the specific inaccessible source — is a valid result, not an error.

## Judge Synthesis

Both consultants ran the same host-codebase scan and, after one independent round, one rebuttal round each, and an operator-requested deeper rebuttal-of-rebuttal round, converged on a single shape. There is no open fork left to escalate.

The merged decision treats this leaf as a **thin stop-and-harvest boundary over the master prompt's existing research engine**, landing into the **two enforced live locations** with the **existing runtime-pack template** as the container:

- **Engine vs container.** `source-pr-prompt.md` owns the research content (Phases 9-14, source access ledger, reproducibility bundle, calculation gate, proxy/blocked-data rules). The runtime-pack `research-bundle.md` template is the container the harvested content normalizes into. The ledger maps to `## Evidence Ledger`; the reproducibility bundle and calculation notes map to `## Method`; findings and proxy/blocked labels map to `## Findings` and `## Limitations`. This leaf re-declares none of it.
- **Two-location artifact split (validator-backed).** Raw harvested ChatGPT response → `.spec/workspaces/seo/browser-automation/runs/<run_id>/artifacts/` (the only legal home for a free filename in the run folder). Normalized `research-bundle.md` → `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`. This is confirmed by `validate-spec-path.ts` and by the `deliverable_dir` vs `ideation_evidence_path` split in `test-workspace-state-scoping.ts`.
- **Inbound gate.** Bind to the live four-input handoff (`angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`) with each listed in `verified_inputs`; do not invent a parallel gate.
- **In-phase boundary mechanism (the one residual both sides agreed to keep).** The blueprint manifest separates phases, but it does not stop a single research-build turn from running long into copy. So the plan keeps the operational guard: a stop-before-Phase-15 steer inside the research-build turn plus a post-harvest leak check that the bundle holds no press-release / article / pitch sections; re-steer or HALT if it leaked.
- **No-stop invariant.** Browser-core ops are read-only monitor-and-harvest: wait out the long Phase 13 response (including "continue generating" continuations), then snapshot/extract. Author no op that cancels or interrupts a running response, and no credential/login-automation op.
- **Continuation is an optimization, not a dependency.** Default to running from the verified artifacts; reuse the live conversation thread only when it is still open.

Where both sides landed (no fork): no universal calculator; method-agnostic findings shape over fixed transparency sections; "failed research" is a valid blocked outcome; the no-stop invariant on the long calculation response; reuse of the four-section template; the four-input handoff gate; the two-location split.

The only earlier divergences both fully resolved: bundle placement (Claude's original generic-run-folder path was not just wrong but would be rejected by the validator — adopted Codex's campaign-pack home), bundle shape (collapsed — reusing the existing template satisfies both Codex's stable-anchor concern and Claude's anti-schema-creep concern), and continuation (demoted from requirement to optimization).

## Decision

Adopt the thin stop-and-harvest boundary with the two-location artifact split and the existing runtime-pack template, gated by the live four-input handoff and guarded by the in-phase stop steer plus post-harvest leak check. This is the lowest-net-complexity path that satisfies the seed's root cause without introducing a parallel research engine, a parallel gate, or a new artifact schema. No unresolved fork remains; the phase is awaiting operator approval to advance to implementation planning.

## Library Reconciliation (06s-owned slices)

The merged `pr-angle-library` issue relocated the PR research to the reference library `.claude/skills/_shared/libraries/digital-pr-angles/` and assigns this leaf two slices to reconcile (per that library's `INDEX.md` provenance map, both marked "open leaf"). The library is reference/provenance only — never `force_load`ed; reconciliation lands in-prompt on this leaf's research surfaces under the standing **mold, don't destroy / library precedence** rule (supersede the reused master-prompt content only where it genuinely conflicts or is bettered; additive everywhere else; the supersession is scoped to the conflicting element, never a blanket override).

- **Source hierarchy → data-source mining + `## Evidence Ledger` (proof-ledger; backs Phases 10–11).** The master prompt's source-access ledger records what was used; the library adds the preference order for what to mine first when multiple sources exist: official public data/schedules > FOI/public records > academic/government datasets > anonymized-aggregated client first-party > platform audits (with sampling limits) > search/social trends (framed as demand/interest, not behavior) > surveys last. Library precedence where this conflicts with the master prompt's source-mining order; each `## Evidence Ledger` entry notes its tier.
- **Human-unit conversion + per-capita normalization → `## Findings` + `## Method` (angle-library Step D / F24; backs Phase 6 framing and Phase 13 findings).** Any abstract metric in findings must also be expressed in a human unit (library Step D); where a raw count would unfairly favor large places, normalize per capita / per unit (library F24). Applied only when the angle's method produces such metrics — method-agnostic, no per-metric schema.
- **Red flags → `## Limitations` + harvest labeling (proof-ledger).** Mandatory labeling/caveat discipline applied during harvest/normalize: search volume = interest, not behavior; planning proxy ≠ forecast; no correlation-as-causation; platform-audit sampling limits stated; identity rankings caveated; no agency self-report as external proof; no implied celebrity endorsement; client not overpromoted in framing. These are framing rules here, not a scoring gate — the angle scoring matrix as a deterministic ≥80 check rides `07s-pr-research-qa`, per the same `INDEX.md` map.

## Dependencies

- Inbound: the four verified inputs produced by `05s-pr-angle-checkpoint` and the upstream intake/ideation phases, enforced by the `pr-research-build` browser-core handoff.
- Outbound: `research-bundle.md` is the single artifact `07s-pr-research-qa` consumes; QA and final-copy phases cannot run until it exists with real or explicitly-blocked findings.
- Pack promotion stays with `11p-pr-browser-core-recording` and `12s-pr-pack-promotion`; this leaf remains a dry-run recipe.

## Detailed Checklist

### Inbound contract
- [ ] Bind the inbound gate to the live `pr-research-build` browser-core handoff; require `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, and `ideation_evidence_path`.
- [ ] Require each of the four inputs to exist on disk and be listed in `verified_inputs`, matching `validateDataLedPrResearchBuildHandoff` / `PCC-DLPR-003`.
- [ ] Resolve the active run folder and the filled-prompt artifact as recovery context for a resumable continuation.

### Research continuation steer
- [ ] Default to continuing the live ChatGPT conversation when the thread is open; otherwise reconstruct the steer from the verified artifacts (continuation is an optimization, not a dependency).
- [ ] Restate the approved angle and operator constraints from the selected-angle input.
- [ ] Instruct completion of master-prompt Phases 9-14 for the angle (research question, data-source mining, originality re-check, methodology, execute/simulate analysis, findings extraction), referencing the prompt's own phase numbers rather than restating method.
- [ ] Require the master prompt's source access ledger (source name, publisher, exact page/file, direct URL or retrievable identifier, access date, variables used, substitutions).
- [ ] Require the master prompt's reproducibility bundle (formula, weights, unit of analysis, inclusion/exclusion rules, top/bottom results, sanity checks) when numbers are produced.
- [ ] Apply the library source hierarchy (proof-ledger) as the precedence order for data-source mining: official public data > FOI/public records > academic/government datasets > anonymized client first-party > platform audits (sampling limits stated) > search/social trends (framed as demand, not behavior) > surveys last; library precedence where it conflicts with the master prompt's source-mining order.
- [ ] Require human-unit conversion (library Step D) for any abstract metric in findings, and per-capita/per-unit normalization (library F24) wherever a raw count would unfairly favor large places; apply only when the angle's method produces such metrics (method-agnostic, no per-metric schema).
- [ ] Instruct an explicit STOP before Phase 15 (headlines) and Phase 16 (press release); produce no press release, article, or pitch copy.

### Calculation / proxy / blocked-data (reused from the master prompt)
- [ ] Produce calculated findings where source data is accessible.
- [ ] Use the closest defensible public proxy when an ideal source is blocked; label proxy findings as proxy.
- [ ] Never fill placeholders; record a blocked-data status naming the specific source/file when no defensible proxy exists.
- [ ] Run the master prompt's Phase 13 sanity checks on top/bottom results as part of producing findings (not as a separate QA pass).

### Artifact placement (two enforced locations)
- [ ] Save the raw harvested ChatGPT research response under `.spec/workspaces/seo/browser-automation/runs/<run_id>/artifacts/` (the only legal free-filename home in the run folder).
- [ ] Write the normalized `research-bundle.md` to `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- [ ] Do not write `research-bundle.md` directly under `browser-automation/runs/<run-id>/` (rejected by `validateSpecPath`) or under any `deliverables/` root.

### Research bundle artifact (reuse the existing template)
- [ ] Fill the runtime-pack template's shared header: `_schema_version`, `status`, `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, `produced_by_phase`.
- [ ] Fill the existing body sections only: `## Evidence Ledger`, `## Method`, `## Findings`, `## Limitations`. Add no new section list.
- [ ] Map the master prompt's ledger → `## Evidence Ledger`; reproducibility bundle + calculation notes → `## Method`; findings + proxy/blocked labels → `## Findings` and `## Limitations`.
- [ ] Keep findings method-agnostic in shape; add no per-metric field template.
- [ ] Apply the proof-ledger red flags as mandatory labeling discipline when filling `## Findings` / `## Limitations`: search volume = interest not behavior; planning proxy ≠ forecast; no correlation-as-causation; platform-audit sampling limits stated; identity rankings caveated; no agency self-report as external proof; no implied celebrity endorsement; client not overpromoted. Framing rules here, not the ≥80 scoring gate (that rides `07s`).
- [ ] Carry no self-status / publishability field; the QA verdict is a separate artifact (`approved`/`revise`/`blocked`).

### Browser-core monitor-and-harvest
- [ ] Specify read-only ops only: wait for the long-running Phase 13 response to finish (including "continue generating" continuations) → snapshot → extract research output. Canonical ops only.
- [ ] Author no op that cancels, interrupts, or stops a running ChatGPT response (no-stop invariant).
- [ ] Author no credential / login-automation op (empty v1 `{ secret_env }` allowlist).
- [ ] Keep the recipe at dry-run stage; defer pack promotion to leaves 11 / 12.

### Boundary verification and outbound handoff
- [ ] After harvest, verify the bundle contains no press-release / website-article / journalist-pitch sections; re-steer or HALT if the boundary leaked.
- [ ] State the outbound contract: `research-bundle.md` is the single artifact `07s-pr-research-qa` consumes; QA and final-copy phases cannot run until it exists with real or explicitly-blocked findings.

## Acceptance Criteria

- The inbound contract binds to the four-input `pr-research-build` handoff and `verified_inputs`, not a single named artifact.
- The normalized `research-bundle.md` exists in the campaign runtime pack before research QA starts; the raw harvest exists under the browser run's `artifacts/`.
- The bundle fills the existing runtime-pack template (header + four sections) with no new section list and no self-status field.
- The bundle supports non-index PR formats; findings shape varies by method while transparency sections stay fixed.
- Calculations/proxies are explained enough for the separate QA prompt to review, reusing the master prompt's rules.
- The in-phase stop steer and post-harvest leak check are specified, and no final deliverable copy is produced in this phase.

## Done Means

- Planning defines the research-build continuation steer, the two-location artifact contract, the template reuse, the four-input inbound gate, the no-stop monitor-and-harvest recipe, and the in-phase boundary mechanism.
- Both consultants have written independent positions and rebuttal addendums, the operator-requested deeper round is complete, and synthesis records one converged decision with no open fork.

## Framework Anchors

### Skills

- None consulted during the synthesis grounding pass.

### Documentation

- `.claude/docs/reference-index.md` (grounding index)
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Live Framework Surfaces

- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/validation/validate-spec-path.ts`
- `.claude/hooks/tests/test-workspace-state-scoping.ts`

### Root Artifacts

- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `issues/pr-blueprint-phasing/pr-blueprint-phasing.md`

## Doc/Code Tensions

- The operator wants calculations but not a deterministic universal calculator. Resolved contract: research must calculate or synthesize according to the approved angle's method, reusing the master prompt's calculation gate; the separate QA phase checks that work. The bundle stays method-agnostic in findings shape with fixed transparency sections.
- `.claude/docs/browser-packs.md` describes a generic per-run home for browser-flow artifacts, which does not match this blueprint's enforced paths. `validate-spec-path.ts` admits only `manifest.json` / `log.md` / `artifacts/.+` under `browser-automation/runs/<run-id>/`, and campaign artifacts live in the `data-led-pr-campaign/<client_slug>/<run_id>/` runtime pack. The two-location split in this plan follows the enforced paths, not the generic doc.
- The operator-supplied PR library docs currently live in the issue leaf, but framework library injection (`library-injection.ts`) only loads files from the target skill directory via `context_loading` or `handoff.libraries.force_load`. Resolved against the merged `03p-pr-skill-contracts` zero-writers contract (recovered at git `1b19a769^`): no PR-domain / writing skill exists or will be created — the framework orchestrates, extracts, and renders while ChatGPT authors and reasons. The one approved new skill is `dev-build-press-release-document` (a PDF renderer deferred to `08p`), not an angle skill. Therefore the durable home is `_shared/libraries/digital-pr-angles/` as a reference library (merged issue `pr-angle-library`). The earlier `force_load`-onto-browser-core plan is invalid — `browser-core` is outside the skill registry, so `library-injection.ts` cannot reach it — and is superseded: the 06s-owned slices are reconciled in-prompt onto this leaf's research surfaces under library precedence (mold, don't destroy), not injected. No PR-manager reasoning skill is warranted; it would duplicate GPT + operator + `07s` judgment and lose conversation context. `_shared` also keeps the door open to a future headless direct-API angle skill with zero migration. The docs stay recorded as research source inputs.

## Addendum Log

- 2026-05-27: Added after operator requested an explicit ChatGPT UI QA phase after research.
- 2026-06-05: Synthesized planning after both independent positions, both rebuttal addendums, and an operator-requested deeper rebuttal-of-rebuttal round. The debate converged with no open fork. Adopted the thin stop-and-harvest boundary over the master prompt's research engine; the two-location artifact split (raw harvest → browser run `artifacts/`, normalized `research-bundle.md` → campaign runtime pack), backed by `validate-spec-path.ts` and `test-workspace-state-scoping.ts`; reuse of the existing four-section runtime-pack template; the four-input `pr-research-build` handoff gate (`PCC-DLPR-003`); the in-phase stop steer plus post-harvest leak check as the retained boundary mechanism; and the no-stop monitor-and-harvest invariant with same-conversation continuation demoted to an optimization. Recorded the `browser-packs.md` doc/code tension.
- 2026-06-05 (context save before operator compaction): Resolved the library-placement design dialogue with the operator. DECISIONS: (1) Placement model = "Split by function" — the three docs slice into generation/selection, research/extraction, and pitch, each loaded at the phase where its work happens. (2) Loading mechanism = shared + `force_load` from `_shared/libraries/digital-pr-angles/`; this is forced (not merely preferred) by the merged `03p-pr-skill-contracts` zero-writers contract (no PR-domain skill exists by design; recovered at git `1b19a769^`). (3) No PR-manager reasoning skill — the browser-core worker is the library user, in two modes (compose-into-ChatGPT-prompt for generation; apply-during-harvest for extraction); a separate framework reasoning skill would duplicate GPT + operator + `07s` and lose conversation context. FUNCTIONAL SPLIT: generation/selection (JT01–09 triggers, F01–F25 formulas, scoring matrix + ≥80 gate, operator angle-menu format, kill rules) → upstream `pr-prompt-intake` (04) prompt content + `pr-angle-review` (05); research/extraction (extraction algorithm Steps A–E, human-unit conversion Step D, per-capita normalization F24, source hierarchy, red flags) → `pr-research-build` (06s); pitch (beat-fit, short-pitch/subject-line JT09, pitch output format) → `pr-journalist-pitch` (10p); the ≥80 mechanical threshold rides `07s` deterministic QA checks. NOTE: the bulk (generation/selection) seats UPSTREAM of 06s, not downstream — only the extraction slice is native to 06s. PENDING (not yet built, awaiting operator go-ahead): create the three slice files under `_shared/libraries/digital-pr-angles/`, and record the `force_load` wiring into the 06s plan plus the intake and journalist-pitch slices. STATE: leaf remains `P-synth` (synthesis complete; no transition).
- 2026-06-06: SUPERSEDED MECHANISM. The PR-library docs now live at `.claude/skills/_shared/libraries/digital-pr-angles/` (reference library; see issue `pr-angle-library`). Decision (2) above — `force_load` from `_shared/libraries/digital-pr-angles/` onto browser-core handoffs — is invalid: `browser-core` is outside the skill registry, so `library-injection.ts` cannot reach it. It is superseded by reconciling the angle research directly into the prompt surfaces (library precedence); the library is reference/provenance only, not injected. The functional-split map (which phase owns which research) still stands, but the loading mechanism changes from injection to in-prompt reconciliation. This leaf reconciles its own research/extraction phase (source hierarchy, red flags, human-unit conversion) against the reference library in its own planning. No state change (`P-synth`).
- 2026-06-06: Reconciled the two 06s-owned library slices (now that `pr-angle-library` is merged) ahead of implementation planning, added the `## Library Reconciliation (06s-owned slices)` section and matching checklist items. Mapping: proof-ledger source hierarchy → data-source-mining precedence order + `## Evidence Ledger` tiering; angle-library human-unit conversion (Step D) + per-capita normalization (F24) → `## Findings` framing + `## Method` discipline; proof-ledger red flags → `## Limitations` / harvest labeling (framing rules, not the ≥80 scoring gate, which rides `07s`). All applied as scoped library-precedence supersession over the reused master-prompt Phases 10–14, additive elsewhere; library stays reference-only (no `force_load`). Cleaned the stale `force_load` text in `## Doc/Code Tensions`. Advancing `P-synth` → implementation planning.
