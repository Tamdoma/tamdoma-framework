# Implementation Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/06s-pr-research-build/`

## Inherited Intent Snapshot

Requested change: Implement the research-build phase that steers ChatGPT to complete the master prompt's research (Phases 9–14) for the operator-approved angle and harvests a normalized `research-bundle.md`, reconciling the two 06s-owned `digital-pr-angles` library slices into the bundle under library precedence.

Execution outcome sought: A reconciled `research-bundle.md` runtime-pack template whose four sections and header encode the source hierarchy, per-capita normalization, human-unit conversion, and red-flag labeling, plus an operational steer/harvest contract recorded in this plan — with no parallel research engine, no new artifact schema, and no code change.

Why this implementation matters now: The live single-prompt run produced final copy before research/calculations were complete; research-build must be its own stop-and-harvest boundary, and the merged `pr-angle-library` now requires this leaf to reconcile its two owned slices into the research surface.

Constraints and exclusions: Do not write final press release, article, or pitch copy. Do not run the QA prompt here. Do not build a universal calculator or per-metric schema. Do not add a new bundle section or self-status/publishability field. Do not `force_load` the library (reference only). Do not modify `validate-handoff-schema.ts`, `validate-spec-path.ts`, or `browser-core`.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after implementation synthesis is approved execution-ready (`I-ready`).

## Implementation Scope

- Reconcile the runtime-pack output template `research-bundle.md` (body four sections + header) with the three 06s-owned library slices under scoped library precedence (mold, don't destroy).
- Record the operational contract — continuation steer, no-stop monitor-and-harvest recipe, two-location save, post-harvest leak check — in this implementation plan as the execution behavior the browser-core worker follows.

## Non-Goals

- No new runtime-pack template, no new bundle section, no per-metric field schema, no self-status field.
- No change to the handoff validator, spec-path validator, or `browser-core`.
- No new hook test (mirrors the merged 05s reconciliation, which added none; the runtime post-harvest leak check guards the real risk).
- No final-copy production; no QA; no pack promotion (stays with 11p/12s).

## Deliverables

- Reconciled `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md` (the single durable artifact).
- This implementation plan's operational steer/harvest contract (Ordered Execution Structure below).

## Merged Decision (synthesis)

Both implementation consultants converged with no open fork across one independent round, one rebuttal round each, and an operator-requested deeper rebuttal-of-rebuttal round. The leaf is a documentation-and-template reconciliation, not a code change, because the enforceable contracts already exist: the four-input gate `validateDataLedPrResearchBuildHandoff` / `PCC-DLPR-003` (`.claude/hooks/validation/validate-handoff-schema.ts:821`, inputs at `:814`) and the two-location write rules (`validate-spec-path.ts:187` for the campaign pack; `manifest.json`/`log.md`/`artifacts/.+` for the browser run). `browser-core` is a generic ops adapter that never reads the pack, so the only durable surface 06s owns is the output template `research-bundle.md`.

Resolved points:
- **Single-file execution diff (deeper round).** At `implement-issue` time the only repository file edited is `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`. This plan is the operational contract, not part of the execution patch; recording the steer/no-stop/two-location/leak-check contract here is a synthesis deliverable (already satisfied below), not a second edited file. If the implementer finds these operational steps drifted from the live gate/path contracts at execution time, refreshing this plan first is allowed — but the post-harvest leak check stays a live regression item regardless of any such refresh.
- **Single surface, both layers.** Reconcile `research-bundle.md` body *and* header. Codex's header sharpening is adopted: enumerate all four `PCC-DLPR-003` inputs in the `source_inputs` hint and require an explicit raw-harvest `artifacts/` pointer in `handoff_notes`, so the two-location split is visible inside the artifact, not only in the plan.
- **Steer in plan prose, reconstructable from inputs.** The continuation steer and no-stop recipe are execution behavior recorded here, not a new template (no installed master prompt). The steer is phrased as reconstructable from the four verified inputs; the live conversation thread is an optimization, never a dependency.
- **No new hook test.** Codex withdrew the static template-section test: it would guard template-file drift (a reviewed, low-probability diff), not the runtime copy-leak the phase exists to prevent. The correctly-layered guard is the post-harvest leak check, promoted here to an explicit regression item.
- **Scoped library precedence.** Library wins only where it conflicts with or betters the reused master-prompt Phases 10–14 rules; additive elsewhere; never a blanket override.

## Ordered Execution Structure

1. **Inbound gate.** Confirm the live `pr-research-build` browser-core handoff carries the four `PCC-DLPR-003` inputs (`angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`), each existing on disk and listed in `verified_inputs`. No validator change — the gate already enforces this.
2. **Reconcile `research-bundle.md` header.** Widen the `source_inputs` `<FILL:>` hint to enumerate the four inputs that produced the bundle; sharpen `handoff_notes` to require a pointer to the raw-harvest `browser-automation/runs/<run_id>/artifacts/` file. Leave `_schema_version`, `status`, `client_slug`, `run_id`, `produced_by_phase` as-is.
3. **Reconcile `## Evidence Ledger` hint.** Carry the proof-ledger source hierarchy as the data-source-mining precedence order (official public data > FOI/public records > academic/government datasets > anonymized client first-party > platform audits with sampling limits > search/social trends framed as demand-not-behavior > surveys last); require each ledger entry to note its tier. Library precedence over any conflicting master-prompt mining order; the master prompt's source-access ledger fields stay.
4. **Reconcile `## Method` hint.** Add per-capita / per-unit normalization (F24) as the discipline applied when a raw count would unfairly favor large places, alongside the reused master-prompt reproducibility bundle (formula, weights, unit of analysis, inclusion/exclusion, top/bottom results, sanity checks). Keep method-agnostic — no per-metric schema.
5. **Reconcile `## Findings` hint.** Require human-unit conversion (Step D) for any abstract metric a finding produces; keep findings shape method-agnostic.
6. **Reconcile `## Limitations` hint.** Carry the proof-ledger red-flag labeling discipline: search volume = interest not behavior; planning proxy ≠ forecast; no correlation-as-causation; platform-audit sampling limits stated; identity-ranking caveats; no agency self-report as external proof; no implied celebrity endorsement; client not overpromoted. Framing rules — not the ≥80 scoring gate (that rides 07s).
7. **Record the continuation steer (operational).** Steer the existing ChatGPT conversation to complete master-prompt Phases 9–14 for the approved angle, referencing the prompt's own phase numbers; STOP before Phase 15 (headlines) / Phase 16 (press release). Phrase the steer as reconstructable from the four verified inputs; reuse the live thread only as an optimization when open.
8. **Record the no-stop monitor-and-harvest recipe (operational).** Read-only ops only: wait out the long Phase 13 response including "continue generating" continuations, then snapshot/extract. Never cancel/interrupt a running response; no credential/login-automation op. Keep at dry-run stage (pack promotion deferred to 11p/12s).
9. **Two-location save (operational).** Raw harvested response → `.spec/workspaces/seo/browser-automation/runs/<run_id>/artifacts/`; normalized `research-bundle.md` → `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`. Never write `research-bundle.md` directly under `browser-automation/runs/<run-id>/` or any `deliverables/` root.
10. **Post-harvest leak check (operational, the boundary guard).** After harvest, verify the bundle holds no press-release / website-article / journalist-pitch sections; re-steer or HALT if the boundary leaked.
11. **Verify.** Structural read of the reconciled template; `bun run hooks:typecheck`; `bun run hooks:verify`; `bun issues/.scripts/lifecycle.ts --audit-bridge`. All green.

## Concrete Target Surfaces

- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md` — the only file edited.
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md` (§2 Step D, F24) and `digital-pr-proof-ledger.md` (source hierarchy, red flags) — reference source for the reconciliation; not edited.
- `.claude/hooks/validation/validate-handoff-schema.ts` / `validate-spec-path.ts` — read-only confirmation the gate/paths already hold.

## Regression Checklist

- [ ] `research-bundle.md` still has exactly the four canonical body sections (`## Evidence Ledger`, `## Method`, `## Findings`, `## Limitations`) and the original header keys — no new section, no per-metric schema, no self-status field.
- [ ] Library precedence is scoped (supersede only on conflict/betterment); reused master-prompt ledger/reproducibility/calc-gate/proxy/blocked rules remain intact.
- [ ] Post-harvest leak check is recorded as the runtime boundary guard; no press-release/article/pitch content can survive in the bundle.
- [ ] Steer is reconstructable from the four verified inputs; the live thread is not a dependency.
- [ ] No change to `validate-handoff-schema.ts`, `validate-spec-path.ts`, or `browser-core`.
- [ ] `hooks:typecheck`, `hooks:verify`, and `lifecycle --audit-bridge` all green.

## Rollout Notes

This phase may produce a blocked research bundle when data is unavailable; a blocked-data status naming the specific inaccessible source is a valid result, not an error, and routes to operator decision or angle revision rather than final copy. The reconciliation is a template-hint edit only; no runtime migration residue.

## Done Means

- `research-bundle.md` is reconciled (body + header) with the three 06s-owned library slices under scoped library precedence, with no new section/schema.
- The operational steer/harvest/leak-check contract is recorded in this plan.
- The existing hook suite and lifecycle audit stay green; `07s-pr-research-qa` can consume the bundle.
- Both implementation consultants have written independent positions and rebuttal addendums, and synthesis records one converged decision with no open fork.

## Framework Anchors

### Skills

- `browser-core` global skill (mechanical ops; never reads the pack)

### Documentation

- `.claude/docs/reference-index.md` (grounding index)
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Live Framework Surfaces

- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md` / `filled-prompt.md` (merged 05s reconciliation pattern mirrored here)
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/validation/validate-spec-path.ts`
- `.claude/hooks/tests/test-workspace-state-scoping.ts`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `.claude/skills/_shared/libraries/digital-pr-angles/` (reference library: `digital-pr-angle-library.md`, `digital-pr-proof-ledger.md`, `INDEX.md`)
- `issues/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- `.claude/docs/browser-packs.md` describes a generic per-run home for browser-flow artifacts that does not match this blueprint's enforced paths; `validate-spec-path.ts` admits only `manifest.json`/`log.md`/`artifacts/.+` under `browser-automation/runs/<run-id>/`, and campaign artifacts live under `data-led-pr-campaign/<client_slug>/<run_id>/`. The two-location split follows the enforced paths, not the generic doc. (Confirmed against `validate-spec-path.ts:187`.)

## Addendum Log

- 2026-05-27: Implementation brief seeded after explicit QA split.
- 2026-06-06: Implementation synthesis. Advanced from the old seed to the converged execution brief: single durable surface (`research-bundle.md`, body + header) reconciling the three 06s-owned library slices under scoped library precedence; operational steer/no-stop-harvest/two-location-save/post-harvest-leak-check recorded as plan prose (reconstructable from verified inputs); no code change (gate/paths already enforced); no new hook test (Codex withdrew the static template test in favor of the runtime leak check). Both consultants converged with no open fork.
- 2026-06-06: Re-synthesis folding the refreshed + operator-requested deeper rebuttal-of-rebuttal rounds. No new fork. Added the single-file execution-diff resolved point: the only repository file edited at execution is `research-bundle.md`; this plan is the operational contract, not a second edit. Both consultants reclassified "record the operational contract in `implementation/plan.md`" from a second execution edit to a verify-the-plan-is-current precondition, bounded by the rider that the post-harvest leak check stays an explicit regression item regardless of any execution-time plan refresh. Header provenance confirmed symmetric (all four `PCC-DLPR-003` inputs). Decision unchanged; phase remains `I-synth` pending operator approval to advance to `I-ready`.
