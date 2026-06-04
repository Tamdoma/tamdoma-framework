# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the approved prompt-intake phase — reference the immutable master prompt for a client run, fill its variable block from client business data with provenance, carry anti-index framing (title/framing variety, not removal of index analysis) through the sanctioned variable fields, and confirm read-only ChatGPT readiness.

Execution outcome sought: A run that references the immutable master prompt with a content digest, fills the `VARIABLES TO FILL IN` block with per-variable provenance, carries anti-index steering through the sanctioned fields, captures read-only ChatGPT precondition evidence in the hook-accepted browser-run lane, and emits the hook-valid handoff leaf `05s-pr-angle-checkpoint` consumes.

Why this implementation matters now: Prompt input-quality controls must exist before campaign ideation starts; the Good Gene Medical run proved the prompt works but needed manual steering off crowded index angles.

Constraints and exclusions: Do not edit the master-prompt body, including its Phase 7 scoring weights. Do not automate ChatGPT login or author any credential op. Do not invent business facts. Do not unilaterally edit the `01p`-owned blueprint manifest, the `02p`-owned umbrella README/templates, or the `03p`-owned spec-path / verification lane; escalate insufficiency as a coordinated migration in the owning leaf.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after the wave-1 dependency barrier (phase-01 leaves `01p`/`02p`/`03p`) is materialized and satisfied — see `## Status` below.

## Status

- Status: C-fix repair complete at the contract level. The operator-approved repair for the Codex and Claude review findings is to rescope this leaf to the delivered contract-scaffolding surface, not to add an out-of-scope PR-domain producer.
- Resolved: The campaign runtime root `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` is now an accepted write pattern in `validate-spec-path.ts`, and the distinct `filled-prompt.md` artifact is registered in the umbrella (`schemas/filled-prompt.schema.json` at `1.0.0` composing the shared header + `prompt_snapshot` digest, plus the runtime-pack table row and migration note). Both were patched directly on the live framework surfaces by operator choice rather than via materialized phase-01 issues.
- Residual (ownership debt, operator-accepted): the `03p`-owned spec-path / verification lane and the `02p`-owned umbrella change were made outside materialized `01p`/`02p`/`03p` issue folders, so they are not lifecycle-tracked; the integration leaf should reconcile them. The `01p` blueprint manifest was deliberately not edited (out of chosen scope), so naming the intake artifacts and confirming the PCC-DLPR-002 handoff field set against `validate-handoff-schema` remains an execution-time check. The leaf-`11` browser-run schema should also be confirmed before the precondition-evidence reference is treated as final.

## Implementation Scope

- Verify the prompt-intake runtime pack home is hook-accepted for `source-prompt.md`, `business-context.md`, and `filled-prompt.md` under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- Verify the read-only browser evidence reference lane remains hook-accepted under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.
- Verify the PCC-DLPR-002 angle-review handoff can carry `source_prompt_path`, `business_context_path`, `filled_prompt_path`, and `precondition_evidence_path` through `validate-handoff-schema`.
- Keep the already-registered umbrella artifacts in scope as contract scaffolding only: `filled-prompt.schema.json`, `templates/runtime-pack/filled-prompt.md`, README registration, and the `validate-spec-path.ts` runtime-pack pattern.
- Defer actual per-run prompt filling, provenance completion, ChatGPT readiness checking, blocked-preflight writing, and artifact production to runtime execution or the owning PR-domain producer leaf.

## Non-Goals

- Do not edit the master-prompt body or its Phase 7 virality weights.
- Do not automate login or author any credential op.
- Do not add a new PR-domain producer skill in this leaf; the live blueprint still assigns `pr-prompt-intake` to `browser-core` and records the PR-domain skill gap.
- Do not add further unilateral edits to `01p`/`02p`/`03p` surfaces. The prior direct patch to the `02p` umbrella and `03p` validator is operator-accepted ownership debt already recorded in `## Status` and `## Doc/Code Tensions`.
- Do not promote a browser pack; pack promotion is owned by leaves `11`/`12`.

## Deliverables (contract scaffolding)

- Hook-accepted runtime pack paths for the prompt-intake artifact names under the SEO workspace campaign root.
- Hook-accepted browser-run evidence reference path under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.
- A regression test proving the runtime pack and browser evidence paths pass `validate-spec-path.ts` under the active `seo` workspace.
- A regression test proving a PCC-DLPR-002-shaped angle-review handoff validates with filled prompt and evidence references.
- Existing umbrella registration for `filled-prompt.md`: schema, runtime-pack template, README artifact row, schema-version row, and migration note.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Current Decision

The implementation consultant synthesis below is retained as historical context. It is superseded by the 2026-06-03 Codex and Claude review findings and by the operator-approved C-fix repair.

Decision: rescope this leaf to the contract-scaffolding work that was actually delivered and verified. The leaf proves the prompt-intake runtime pack path is hook-accepted, keeps the `filled-prompt.md` umbrella schema/template/README contract registered, and verifies a PCC-DLPR-002-shaped handoff can carry the expected prompt-intake references. Runtime artifact production remains deferred to the campaign runtime execution path or the owning future PR-domain producer leaf.

## Historical Judge Synthesis And Decision

Both consultants converged on the spine and the rebuttal round closed most remaining gaps. Settled, evidence-resolved positions:

1. **Artifact set — adopt the approved planning model (toward Codex; Claude conceded its own minimization).** The run produces a referenced+digested prompt snapshot, `business-context.md` for normalized facts with per-variable provenance, and a *distinct* `filled-prompt.md` for the submission-ready surface, plus a blocked-preflight record on HALT. Folding the filled prompt into `business-context.md` was Claude's independent over-minimization; the approved planning `plan.md` already enumerates `filled-prompt.md` plus a provenance ledger as run-folder deliverables, and the implementation phase executes that decision rather than relitigating it.
2. **Ownership discipline — bind to contracts, do not edit upstream surfaces (toward Claude; held against Codex).** Codex's edit spine updated the `01p`-owned manifest and `02p`-owned README and added a `02p`-schema runtime-pack template. Leaf `04s` is a wave-2 consumer behind the dependency barrier; the umbrella's Ownership Boundaries table requires required-field / path-semantic changes to carry a version bump + migration note in the owning leaf. The phase-01 tracking gap means no owning issue exists to carry that bump, so `04s` editing those surfaces would be an unversioned change to hook-adjacent contracts. `04s` binds to the contracts as-is and emits the existing PCC-DLPR-002 handoff; insufficiency is escalated as a coordinated `01p`/`02p`/`03p` migration.
3. **Browser precondition — split ownership (toward Codex, refined).** `pr-campaign-preflight` owns login/session readiness (it is the manifest's checkpoint phase ahead of intake). Intake consumes that confirmed session, performs only a bounded read-only confirmation if needed, and records the per-run evidence in the hook-accepted `browser-automation/runs/<run-id>/` lane — referenced, not defined, because the browser-run schema is leaf-`11`-owned. No credential op, no login automation.
4. **Placement — the headline, resolved on evidence.** The umbrella README declares the campaign runtime root as the home for campaign runtime state and separates it from the browser-evidence lane. But the live `validate-spec-path.ts` does **not** accept that root, so it has no hook-valid home today. The browser-run lane is the only accepted run-artifact path and is the wrong home for prompt/context state (it is leaf-`11`'s browser-evidence lane, per the README's separation). The two facts together mean there is no hook-valid home that also respects the ownership model until leaf `03p` adds the spec-path pattern. The disciplined, framework-fit resolution is therefore **not** to improvise an interim lane but to bind to the umbrella runtime root as the eventual home and record this leaf as Blocked on phase-01 (see `## Status`). Browser precondition evidence is the one artifact class that already has a hook-valid home (the browser-run lane) and may be written there independently of the block.
5. **Carried forward from planning (converged, unchanged):** immutable per-run snapshot with digest; `business_data_path` discovery-lane resolution with per-category "proceed without, do not HALT" and a scoped core-identity HALT; anti-index steering through `PREFERRED CAMPAIGN STYLE` / `CONSTRAINTS` / `OPTIONAL EXAMPLES I DISLIKE` with index/ranking analysis preserved as a method; the dormant bounded overlay pre-specified and evidence-gated at leaf `05s`; no master-prompt-body edits and no Phase 7 weight changes.

Historical decision (superseded): the prior synthesis treated this leaf as a thin runtime filler. The current C-fix repair supersedes that with the contract-scaffolding scope recorded in `## Current Decision`.

## Risks

- **Producer gap.** This leaf verifies contract scaffolding but does not produce runtime prompt-intake artifacts. Mitigation: keep runtime artifact production deferred to campaign runtime execution or the owning future PR-domain producer leaf.
- **Ownership debt.** The operator-directed direct patch already touched the `02p` umbrella and `03p` validator without materialized owning issue folders. Mitigation: keep that debt recorded here and leave reconciliation to the integration leaf.
- **Hook-enforced handoff.** PCC-DLPR-002 is a blocking contract enforced by `validate-handoff-schema`; a non-matching handoff fails at the hook. Mitigation: shape the handoff to the schema and verify the hook passes.
- **Browser-run schema not yet defined.** The browser-run lane accepts the path, but leaf-`11` owns the `manifest.json` / `log.md` schema and is un-materialized. Mitigation: reference the evidence; do not define the browser-run schema in this leaf.
- **Prompt-source drift.** `.temp/pr-prompt.md` is the live source but absent here; the committed snapshot may diverge. Mitigation: record which source + its sha256, and warn on disagreement.
- **Overlay over-enforcement.** A default-on or written-back overlay would violate prompt immutability. Mitigation: keep it dormant, delimited, evidence-gated at `05s`, never written to `.temp/pr-prompt.md` or `source-pr-prompt.md`.

## Verified Execution Structure

1. Confirm the `seo` workspace runtime state and validate representative campaign runtime pack paths for `source-prompt.md`, `business-context.md`, and `filled-prompt.md`.
2. Confirm the browser evidence reference lane accepts `.spec/workspaces/seo/browser-automation/runs/<run-id>/manifest.json`.
3. Confirm the PCC-DLPR-002 angle-review handoff shape validates with prompt-intake artifact references and `business_data_path`.
4. Defer master-prompt immutability proof, per-variable provenance completeness, ChatGPT readiness evidence, and blocked-preflight writing until a producer/run exists.

## Historical Ordered Execution Structure (superseded)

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
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Clean re-check. The implementation branch and already-landed scaffold surfaces satisfy the rescoped contract-scaffolding plan; runtime producer behavior remains explicitly deferred.

#### Fix Checklist
- [x] Implement or explicitly rescope the prompt-intake runtime deliverable contract before merge.
  - [x] Rescoped `## Implementation Scope`, `## Deliverables`, `## Regression Checklist`, and `## Done Means` to the operator-approved narrowed contract.
  - [x] Deferred producer-only checks for prompt snapshot immutability, per-variable provenance completeness, and blocked-preflight writing until a producer/run exists.
  - [x] Retained regression coverage for the hook-accepted runtime pack paths and PCC-DLPR-002 handoff shape.
- [x] Confirm the current worktree patch does not edit the master prompt, `.temp/pr-prompt.md`, credential/login automation, or `01p`/`02p`/`03p`-owned surfaces.
- [x] Confirm the current worktree patch verifies the campaign runtime root and browser evidence path through `validate-spec-path.ts`.
- [x] Confirm the current worktree patch verifies a PCC-DLPR-002-shaped handoff through `validate-handoff-schema.ts`.
- [x] Re-run verification for the rescoped contract: focused workspace-state tests, hook typecheck, contracts verification, worktree diff check, and lifecycle audit-bridge.

### Review - Claude

- Last review date: 2026-06-03
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Claude re-check of the applied C-fix repair confirms every prior finding is resolved: the plan is rescoped to contract scaffolding (Scope, Deliverables, Regression Checklist, Done Means), the false "phase-01 materialized and run" clause is gone, and the ownership-debt annotation is present. The `worktree-pr-prompt-intake` branch re-verifies clean (hooks:typecheck clean, 13/13 workspace-state-scoping tests pass including both new prompt-intake tests, contracts: ok). No open required-fix items remain across either reviewer subsection.

#### Fix Checklist
- [x] Reconcile the plan's per-run production claims with the delivered contract-scaffolding scope (same gap Codex raised, sharpened toward rescope).
  - [x] Rescoped `## Implementation Scope`, `## Deliverables`, `## Regression Checklist`, and `## Done Means` to the operator-approved narrowed contract: contract artifacts plus regression tests, with per-run production behavior deferred to runtime execution or the owning producer leaf.
  - [x] Moved the run-time behavioral regression items out of this leaf's completion checklist and recorded them as producer/run responsibilities.
  - [x] Corrected `## Done Means` so it no longer claims phase-01 was materialized and run; the unblock path is the operator-directed direct patch recorded in `## Status` / `## Doc/Code Tensions` / `## Addendum Log`.
- [x] Annotate the Regression Checklist item "No `01p`/`02p`/`03p`-owned surface is edited from this leaf" to point at the operator-accepted ownership debt (the `02p` README/schema/template and `03p` `validate-spec-path.ts` edits landed via the direct patch in commit `4725fd57`), so the item is not read as "those surfaces were never touched".
- [x] Confirmed clean: `filled-prompt.schema.json` matches the sibling `research-qa.schema.json` composition convention (allOf header `$ref`, `additionalProperties: false` made safe by full local field redeclaration, required `prompt_snapshot` digest with a `^[a-f0-9]{64}$` sha256 and integer `byte_size`); `templates/runtime-pack/filled-prompt.md` frontmatter matches the schema; README registration is complete with a migration note.
- [x] Confirmed clean: the worktree tests in `test-workspace-state-scoping.ts` cover runtime-pack spec-path acceptance (`source-prompt.md` / `business-context.md` / `filled-prompt.md` under the campaign runtime root) and a PCC-DLPR-002-shaped handoff through `validate-handoff-schema`; `hooks:typecheck` clean and `contracts:verify` ok in the control checkout.

## Regression Checklist

- [x] Prompt body immutability remains out of this leaf's runtime scope; the worktree patch does not edit `.temp/pr-prompt.md` or `issues/open/pr-blueprint-phasing/source-pr-prompt.md`.
- [x] `.temp/pr-prompt.md` is never overwritten by a run.
- [x] Per-variable provenance completion is deferred to the runtime producer/run that fills `filled-prompt.md`.
- [x] The HALT/blocked-preflight record is deferred to the runtime producer/run that performs ChatGPT readiness or core-identity checks.
- [x] No credential / login-automation op is authored.
- [x] The campaign runtime root is accepted by `validate-spec-path.ts` for prompt-intake runtime-pack paths.
- [x] No further `01p`/`02p`/`03p`-owned surface is edited from this leaf; the already-landed `02p` umbrella and `03p` validator direct patch remains operator-accepted ownership debt.
- [x] The PCC-DLPR-002 handoff passes `validate-handoff-schema`.

## Rollout Notes

This leaf prepares and verifies the prompt-intake contract scaffolding only. It executes no live campaign and writes no per-run prompt-intake artifacts; runtime artifact production belongs to the campaign run or the owning future PR-domain producer leaf.

## Done Means

- The implementation plan is rescoped to contract scaffolding and no longer claims this leaf produces per-run prompt-intake artifacts.
- `validate-spec-path.ts` accepts representative prompt-intake runtime-pack paths and the browser evidence reference path under the active `seo` workspace.
- The PCC-DLPR-002-shaped angle-review handoff validates with filled prompt and evidence references.
- The `filled-prompt.md` umbrella schema/template/README contract remains registered, with the operator-directed direct patch recorded as ownership debt.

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
- The implementation brief's earlier per-run producer language diverged from the live blueprint, which assigns `pr-prompt-intake` to `browser-core` and records the PR-domain skill gap. Resolved 2026-06-03 by rescoping this leaf to contract scaffolding and deferring producer/run behavior.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-06-02: Codex implementation pass recorded the live source-prompt path tension discovered during grounding.
- 2026-06-02: Synthesized the implementation brief. Verified against the live `validate-spec-path.ts` that the campaign runtime root is hook-blocked (confirming the rebuttal finding independently of authorship). Adopted the approved planning artifact model (distinct `filled-prompt.md` + provenance), held ownership discipline (no `04s` edits to `01p`/`02p`/`03p` surfaces), split browser-precondition ownership (preflight owns login; intake references read-only evidence in the hook-accepted browser-run lane), and bound the eventual artifact home to the umbrella runtime root. Recorded the leaf as Blocked on phase-01 materialization (`03p` spec-path pattern + `02p` filled-prompt schema). No master-prompt-body edits, no Phase 7 weight changes.
- 2026-06-02: Operator chose to clear the block by patching the live framework surfaces directly (rather than materialize phase-01). Added the campaign runtime-root pattern to `.claude/hooks/validation/validate-spec-path.ts`; added `schemas/filled-prompt.schema.json` (`1.0.0`, composes the shared header + required `prompt_snapshot` digest) and `templates/runtime-pack/filled-prompt.md`; registered both in the umbrella README (Artifacts + Schema Version tables, migration note, runtime-pack row). Verified: `hooks:typecheck` clean, path golden tests pass, runtime-root pattern functional check passes, `contracts:verify` ok. The `01p` blueprint manifest was not touched (out of chosen scope). Leaf stays `I-synth` awaiting execution approval; ownership debt (changes outside materialized `01p`/`02p`/`03p` issues) recorded under `## Status`.
- 2026-06-03: Codex / Codex (GPT-5) contract review found the implementation branch regression-only: `test-workspace-state-scoping.ts` verifies runtime paths and a PCC-DLPR-002-shaped handoff, but no production prompt-intake path or run artifacts satisfy `## Deliverables (per run)` / `## Done Means`. Routed review to `C-fix`.
- 2026-06-03: Claude / claude-opus-4-8 contract re-review of the `worktree-pr-prompt-intake` branch. Confirmed Codex's C-fix verdict and the regression-only characterization, and independently confirmed the framework surfaces verify clean (the `filled-prompt` schema matches the `research-qa` composition convention; `hooks:typecheck` clean and `contracts:verify` ok; the two new tests cover runtime-pack spec-path acceptance and a PCC-DLPR-002-shaped handoff). Sharpened the repair toward rescoping the plan to the delivered contract-scaffolding scope rather than building an out-of-scope producer skill, flagged the run-time behavioral regression items as un-exercisable in this leaf, the false "phase-01 materialized and run" Done-Means clause, and the loose "no owned-surface edited" wording given the operator-accepted direct patch. Composed target `C-fix` equals current phase, so this is a no-write hold (no transition). Observed that the worktree `state.yaml` shows `I-ready` while the control checkout shows `C-fix`.
- 2026-06-03: Codex / Codex (GPT-5) C-fix implementation pass applied the operator-approved rescope requested after Codex and Claude review findings. Updated implementation scope, deliverables, regression checklist, rollout notes, done means, review checklists, and doc/code tensions to match the delivered contract-scaffolding surface: runtime-pack path acceptance, `filled-prompt` umbrella registration, and PCC-DLPR-002 handoff validation. Runtime producer behavior remains deferred.
- 2026-06-03: Codex / Codex (GPT-5) clean contract re-check found no remaining findings against the rescoped contract-scaffolding plan. Verified the `worktree-pr-prompt-intake` patch adds only regression coverage for hook-accepted prompt-intake runtime pack paths and a PCC-DLPR-002-shaped handoff, with no prompt-body, credential/login, or additional `01p`/`02p`/`03p` surface edits. Verification passed: focused workspace-state tests, `hooks:typecheck`, `contracts:verify` (`contracts: ok` with existing unrelated backlink-portfolio warnings), worktree diff check, and lifecycle audit-bridge. Composed target remains `C-ready`; no transition was run.
- 2026-06-03: Claude / claude-opus-4-8 clean contract re-check after the C-fix repair (control root `C-ready`). Confirmed against the live `plan.md` that the rescope resolved every Claude finding (Scope/Deliverables/Regression/Done Means narrowed to contract scaffolding, false "phase-01 materialized and run" clause removed, ownership-debt annotation present) and re-ran verification on `worktree-pr-prompt-intake`: `hooks:typecheck` clean, 13/13 workspace-state-scoping tests pass including both new prompt-intake tests, `contracts: ok` (remaining warnings belong to the unrelated `test-audit-backlink-portfolio` skill). Reconciled against Codex's concurrent clean re-check; both reviewer subsections are now clean with no open items. Composed target `C-ready` equals current phase, so this is a no-write hold (no transition); the leaf is merge-ready and awaits operator approval. Worktree mirror `state.yaml` still shows `I-ready` versus the authoritative control root `C-ready`.
