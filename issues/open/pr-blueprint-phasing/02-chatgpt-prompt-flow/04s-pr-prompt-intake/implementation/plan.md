# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the approved prompt-intake phase — reference the immutable master prompt for a client run, fill its variable block from client business data with provenance, carry anti-index framing (title/framing variety, not removal of index analysis) through the sanctioned variable fields, and confirm read-only ChatGPT readiness.

Execution outcome sought: A run that references the immutable master prompt with a content digest, fills the `VARIABLES TO FILL IN` block with per-variable provenance, carries anti-index steering through the sanctioned fields, captures read-only ChatGPT precondition evidence in the hook-accepted browser-run lane, and emits the hook-valid handoff leaf `05s-pr-angle-checkpoint` consumes.

Why this implementation matters now: Prompt input-quality controls must exist before campaign ideation starts; the Good Gene Medical run proved the prompt works but needed manual steering off crowded index angles.

Constraints and exclusions: Do not edit the master-prompt body, including its Phase 7 scoring weights. Do not automate ChatGPT login or author any credential op. Do not invent business facts. Do not unilaterally edit the `01p`-owned blueprint manifest, the `02p`-owned umbrella README/templates, or the `03p`-owned spec-path / verification lane; escalate insufficiency as a coordinated migration in the owning leaf.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after the wave-1 dependency barrier (phase-01 leaves `01p`/`02p`/`03p`) is materialized and satisfied — see `## Status` below.

## Status

- Status: Unblocked at the framework level (operator-directed direct patch, 2026-06-02). Awaiting execution approval at `I-synth`.
- Resolved: The campaign runtime root `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` is now an accepted write pattern in `validate-spec-path.ts`, and the distinct `filled-prompt.md` artifact is registered in the umbrella (`schemas/filled-prompt.schema.json` at `1.0.0` composing the shared header + `prompt_snapshot` digest, plus the runtime-pack table row and migration note). Both were patched directly on the live framework surfaces by operator choice rather than via materialized phase-01 issues.
- Residual (ownership debt, operator-accepted): the `03p`-owned spec-path / verification lane and the `02p`-owned umbrella change were made outside materialized `01p`/`02p`/`03p` issue folders, so they are not lifecycle-tracked; the integration leaf should reconcile them. The `01p` blueprint manifest was deliberately not edited (out of chosen scope), so naming the intake artifacts and confirming the PCC-DLPR-002 handoff field set against `validate-handoff-schema` remains an execution-time check. The leaf-`11` browser-run schema should also be confirmed before the precondition-evidence reference is treated as final.

## Implementation Scope

- Reference the master prompt and prove immutability with a content digest (path, sha256, byte size); never embed the body.
- Resolve business data through the `business_data_path` discovery lane with web fallback and per-variable provenance.
- Fill the `VARIABLES TO FILL IN` block; carry anti-index framing through the three sanctioned fields; pre-specify the dormant bounded overlay.
- Capture read-only ChatGPT precondition evidence in the browser-run lane and reference it from the intake artifact set.
- Emit the PCC-DLPR-002 handoff leaf 05 consumes.

## Non-Goals

- Do not edit the master-prompt body or its Phase 7 virality weights.
- Do not automate login or author any credential op.
- Do not unilaterally edit `01p`/`02p`/`03p` surfaces (manifest, umbrella README, runtime-pack templates, spec-path validator); changes to those contracts belong to their owning leaves with an explicit version bump + migration note.
- Do not write intake artifacts to the campaign runtime root until the `03p` spec-path pattern exists.
- Do not promote a browser pack; pack promotion is owned by leaves `11`/`12`.

## Deliverables (per run)

- Immutable prompt-snapshot reference plus digest: resolved source path, sha256, byte size, snapshot timestamp. The master-prompt body is referenced, not embedded.
- `business-context.md`: normalized client facts (offer, audience, geography, constraints) with per-variable provenance tagged by source tier (shared truth | website research | web search).
- `filled-prompt.md`: master text + filled `VARIABLES TO FILL IN` block + a clearly delimited, dormant anti-index overlay. This is a distinct artifact per the approved planning model; formalizing its template + frontmatter schema in the umbrella is `02p`-owned (see `## Status`).
- Read-only ChatGPT precondition evidence referenced under `.spec/workspaces/seo/browser-automation/runs/<run-id>/` (`manifest.json` / `log.md`, leaf-`11` schema) — referenced, not defined by this leaf.
- A resumable blocked-preflight record on any HALT.
- The `data-led-pr-campaign-prompt-intake-angle-review-handoff` (PCC-DLPR-002), shaped to pass `validate-handoff-schema`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Judge Synthesis And Decision

Both consultants converged on the spine and the rebuttal round closed most remaining gaps. Settled, evidence-resolved positions:

1. **Artifact set — adopt the approved planning model (toward Codex; Claude conceded its own minimization).** The run produces a referenced+digested prompt snapshot, `business-context.md` for normalized facts with per-variable provenance, and a *distinct* `filled-prompt.md` for the submission-ready surface, plus a blocked-preflight record on HALT. Folding the filled prompt into `business-context.md` was Claude's independent over-minimization; the approved planning `plan.md` already enumerates `filled-prompt.md` plus a provenance ledger as run-folder deliverables, and the implementation phase executes that decision rather than relitigating it.
2. **Ownership discipline — bind to contracts, do not edit upstream surfaces (toward Claude; held against Codex).** Codex's edit spine updated the `01p`-owned manifest and `02p`-owned README and added a `02p`-schema runtime-pack template. Leaf `04s` is a wave-2 consumer behind the dependency barrier; the umbrella's Ownership Boundaries table requires required-field / path-semantic changes to carry a version bump + migration note in the owning leaf. The phase-01 tracking gap means no owning issue exists to carry that bump, so `04s` editing those surfaces would be an unversioned change to hook-adjacent contracts. `04s` binds to the contracts as-is and emits the existing PCC-DLPR-002 handoff; insufficiency is escalated as a coordinated `01p`/`02p`/`03p` migration.
3. **Browser precondition — split ownership (toward Codex, refined).** `pr-campaign-preflight` owns login/session readiness (it is the manifest's checkpoint phase ahead of intake). Intake consumes that confirmed session, performs only a bounded read-only confirmation if needed, and records the per-run evidence in the hook-accepted `browser-automation/runs/<run-id>/` lane — referenced, not defined, because the browser-run schema is leaf-`11`-owned. No credential op, no login automation.
4. **Placement — the headline, resolved on evidence.** The umbrella README declares the campaign runtime root as the home for campaign runtime state and separates it from the browser-evidence lane. But the live `validate-spec-path.ts` does **not** accept that root, so it has no hook-valid home today. The browser-run lane is the only accepted run-artifact path and is the wrong home for prompt/context state (it is leaf-`11`'s browser-evidence lane, per the README's separation). The two facts together mean there is no hook-valid home that also respects the ownership model until leaf `03p` adds the spec-path pattern. The disciplined, framework-fit resolution is therefore **not** to improvise an interim lane but to bind to the umbrella runtime root as the eventual home and record this leaf as Blocked on phase-01 (see `## Status`). Browser precondition evidence is the one artifact class that already has a hook-valid home (the browser-run lane) and may be written there independently of the block.
5. **Carried forward from planning (converged, unchanged):** immutable per-run snapshot with digest; `business_data_path` discovery-lane resolution with per-category "proceed without, do not HALT" and a scoped core-identity HALT; anti-index steering through `PREFERRED CAMPAIGN STYLE` / `CONSTRAINTS` / `OPTIONAL EXAMPLES I DISLIKE` with index/ranking analysis preserved as a method; the dormant bounded overlay pre-specified and evidence-gated at leaf `05s`; no master-prompt-body edits and no Phase 7 weight changes.

Decision: Implement intake as a thin filler of the umbrella with the artifact set above, the browser precondition evidence in the hook-accepted run lane, and the PCC-DLPR-002 handoff. The leaf cannot reach execution-ready (`I-ready`) until phase-01 is materialized and run, because its artifact home is hook-blocked and the fix is upstream-owned. Recommended next action is to materialize and run phase-01 (`01p`/`02p`/`03p`) before `04s` execution. An operator may override to ship `04s` now by authorizing an interim hook-valid home under `browser-automation/runs/<run-id>/artifacts/`, but that forks placement from the umbrella model and is not recommended.

## Risks

- **Hook-blocked artifact home.** Writing intake artifacts to the campaign runtime root fails at `validate-spec-path.ts`, not at review. Mitigation: treat the `03p` spec-path pattern as a hard precondition; verify with a representative write before treating placement as settled.
- **Unilateral upstream edits.** Editing the `01p` manifest / `02p` README / runtime-pack templates from `04s` is an unversioned change to hook-adjacent contracts with no owning issue to carry the migration note. Mitigation: bind to contracts; escalate insufficiency as a coordinated phase-01 migration.
- **Hook-enforced handoff.** PCC-DLPR-002 is a blocking contract enforced by `validate-handoff-schema`; a non-matching handoff fails at the hook. Mitigation: shape the handoff to the schema and verify the hook passes.
- **Browser-run schema not yet defined.** The browser-run lane accepts the path, but leaf-`11` owns the `manifest.json` / `log.md` schema and is un-materialized. Mitigation: reference the evidence; do not define the browser-run schema in this leaf.
- **Prompt-source drift.** `.temp/pr-prompt.md` is the live source but absent here; the committed snapshot may diverge. Mitigation: record which source + its sha256, and warn on disagreement.
- **Overlay over-enforcement.** A default-on or written-back overlay would violate prompt immutability. Mitigation: keep it dormant, delimited, evidence-gated at `05s`, never written to `.temp/pr-prompt.md` or `source-pr-prompt.md`.

## Ordered Execution Structure

> All artifact-placement steps are gated on the `## Status` unblock conditions. Execute only after phase-01 is materialized and the `03p` spec-path pattern accepts the campaign runtime root.

1. Resolve the prompt source: `.temp/pr-prompt.md` first, deterministic fallback to `issues/open/pr-blueprint-phasing/source-pr-prompt.md`; record which source was used.
2. Record the immutable digest (path, sha256, byte size, snapshot timestamp); warn when the two known sources disagree. Reference the body; do not embed it.
3. Resolve client context via `business_data_path` + `.claude/skills/_shared/business-data-discovery.md` (structural Glob/Read, then semantic-search), then client-website research, then public web search; tag per-variable provenance.
4. Preserve per-category "zero-hit → proceed without, do not HALT"; HALT to the operator only on unresolved core identity (name, website, description, industry) and write a resumable blocked-preflight record.
5. Fill the `VARIABLES TO FILL IN` block into `filled-prompt.md`; carry anti-index framing through `PREFERRED CAMPAIGN STYLE` / `CONSTRAINTS` / `OPTIONAL EXAMPLES I DISLIKE`; keep index/ranking analysis a permitted method; pre-specify the dormant overlay in place, evidence-gated at `05s`.
6. Consume the preflight-confirmed ChatGPT session; where intake touches the browser, use canonical `browser-core` ops only (navigate + snapshot), logged-out HALT, no credential op; record read-only precondition evidence in `.spec/workspaces/seo/browser-automation/runs/<run-id>/` and reference it from the intake set.
7. Emit the PCC-DLPR-002 handoff (filled prompt + `business-context.md` + normalized brief + open assumptions + precondition-evidence reference); verify `validate-handoff-schema` passes.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-03
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The committed branch adds useful regression coverage for the prompt-intake runtime paths and PCC-DLPR-002-shaped handoff, but it does not implement the runtime prompt-intake deliverables required by this plan.

#### Fix Checklist
- [ ] Implement or explicitly rescope the prompt-intake runtime deliverable contract before merge.
  - [ ] Produce or implement the production path for the prompt snapshot reference and digest, `business-context.md`, `filled-prompt.md`, read-only precondition evidence reference, and PCC-DLPR-002 handoff described under `## Deliverables (per run)` and `## Done Means`.
  - [ ] Verify master-prompt body immutability in the produced `filled-prompt.md` snapshot, including zero body-byte changes outside the allowed variable block and dormant overlay.
  - [ ] Verify every filled variable carries source-tier provenance.
  - [ ] Verify unresolved core identity or logged-out ChatGPT writes a resumable blocked-preflight record.
  - [ ] If the intended implementation scope is regression-only, update this plan's `## Implementation Scope`, `## Deliverables (per run)`, `## Regression Checklist`, and `## Done Means` to remove the runtime deliverable claims and record the operator-approved narrowed contract.
- [x] Confirm the current worktree patch does not edit the master prompt, `.temp/pr-prompt.md`, credential/login automation, or `01p`/`02p`/`03p`-owned surfaces.
- [x] Confirm the current worktree patch verifies the campaign runtime root and browser evidence path through `validate-spec-path.ts`.
- [x] Confirm the current worktree patch verifies a PCC-DLPR-002-shaped handoff through `validate-handoff-schema.ts`.

## Regression Checklist

- [ ] The master-prompt body is unchanged in the snapshot and in `filled-prompt.md` (diff proves zero body bytes changed).
- [x] `.temp/pr-prompt.md` is never overwritten by a run.
- [ ] Per-variable provenance is complete: every filled variable is tagged with its source tier.
- [ ] The HALT path (unresolved core identity or logged-out ChatGPT) writes a resumable blocked-preflight record.
- [x] No credential / login-automation op is authored.
- [ ] Intake artifacts are not written to the campaign runtime root while `validate-spec-path.ts` blocks it.
- [x] No `01p`/`02p`/`03p`-owned surface is edited from this leaf.
- [x] The PCC-DLPR-002 handoff passes `validate-handoff-schema`.

## Rollout Notes

This phase only prepares prompt-reference, client-context, and filled-prompt artifacts plus read-only precondition evidence; it executes no live campaign, so it is safe to implement before the deliverable leaves once the phase-01 dependency barrier is satisfied. Until then the leaf is Blocked: the unblock path is upstream phase-01 work, not local rework here.

## Done Means

- Intake produces the prompt snapshot reference + digest, `business-context.md` with provenance, `filled-prompt.md`, and referenced precondition evidence according to the umbrella contract.
- The handoff into `05s-pr-angle-checkpoint` is the hook-valid PCC-DLPR-002 (filled prompt + precondition evidence + normalized brief).
- All `## Status` unblock conditions are met (phase-01 materialized and run; `03p` spec-path pattern in place; `02p` filled-prompt schema registered).

## Framework Anchors

### Skills

- `browser-core` global skill.
- `.claude/skills/_shared/business-data-discovery.md` — the business-data resolution lane the intake consumes.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `issues/open/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- The implementation brief's root-artifact path said `issues/pr-blueprint-phasing/source-pr-prompt.md`, but the live snapshot is under `issues/open/pr-blueprint-phasing/source-pr-prompt.md`; normalize the fallback to the live path while keeping `.temp/pr-prompt.md` first-preference when present.
- The umbrella declares the campaign runtime root `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` as the home for campaign runtime state. The live `validate-spec-path.ts` originally did not accept that path; resolved 2026-06-02 by adding the runtime-pack pattern to the validator (operator-directed direct patch, made outside a materialized `03p` issue).
- The approved planning `plan.md` placed run artifacts under `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/`, but both implementation independent positions drifted to the campaign runtime root. Synthesis binds the eventual home to the umbrella runtime root (per the README ownership model) and routes only browser precondition evidence to the hook-accepted browser-run lane.
- Phase-01 leaves `01p`/`02p`/`03p` exist as live framework surfaces (manifest, umbrella README, validator) but were never materialized as `state.yaml`-tracked issue folders, so their acceptance and the migration notes their changes require are not lifecycle-tracked. Recorded for the integration leaf.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-06-02: Codex implementation pass recorded the live source-prompt path tension discovered during grounding.
- 2026-06-02: Synthesized the implementation brief. Verified against the live `validate-spec-path.ts` that the campaign runtime root is hook-blocked (confirming the rebuttal finding independently of authorship). Adopted the approved planning artifact model (distinct `filled-prompt.md` + provenance), held ownership discipline (no `04s` edits to `01p`/`02p`/`03p` surfaces), split browser-precondition ownership (preflight owns login; intake references read-only evidence in the hook-accepted browser-run lane), and bound the eventual artifact home to the umbrella runtime root. Recorded the leaf as Blocked on phase-01 materialization (`03p` spec-path pattern + `02p` filled-prompt schema). No master-prompt-body edits, no Phase 7 weight changes.
- 2026-06-02: Operator chose to clear the block by patching the live framework surfaces directly (rather than materialize phase-01). Added the campaign runtime-root pattern to `.claude/hooks/validation/validate-spec-path.ts`; added `schemas/filled-prompt.schema.json` (`1.0.0`, composes the shared header + required `prompt_snapshot` digest) and `templates/runtime-pack/filled-prompt.md`; registered both in the umbrella README (Artifacts + Schema Version tables, migration note, runtime-pack row). Verified: `hooks:typecheck` clean, path golden tests pass, runtime-root pattern functional check passes, `contracts:verify` ok. The `01p` blueprint manifest was not touched (out of chosen scope). Leaf stays `I-synth` awaiting execution approval; ownership debt (changes outside materialized `01p`/`02p`/`03p` issues) recorded under `## Status`.
- 2026-06-03: Codex / Codex (GPT-5) contract review found the implementation branch regression-only: `test-workspace-state-scoping.ts` verifies runtime paths and a PCC-DLPR-002-shaped handoff, but no production prompt-intake path or run artifacts satisfy `## Deliverables (per run)` / `## Done Means`. Routed review to `C-fix`.
