# Position

Implement this leaf as a narrow prompt-intake contract refinement over the existing `seo` workspace PR surfaces, not as a new PR-domain skill, a browser pack, or a parallel runtime. The repo already has the `data-led-pr-campaign` blueprint skeleton, runtime artifact umbrella, shared runtime header schema, examples, and runtime-pack templates under `.claude/workspaces/seo/`; this leaf should tighten the `pr-prompt-intake` phase and its runtime artifacts so the approved planning decision has a concrete handoff into `pr-angle-review` / leaf `05s-pr-angle-checkpoint`.

The main implementation correction is artifact placement. The campaign runtime pack belongs under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, while the ChatGPT/browser readiness evidence belongs under `.spec/workspaces/seo/browser-automation/runs/<run-id>/` and should be referenced from the campaign runtime pack. The framework docs distinguish workspace runtime state from hard deliverables and identify `.spec/workspaces/<name>/` as the canonical home for workspace runtime state (`.claude/docs/architecture.md`). Browser dry runs specifically live under `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/`, and project recipes or global packs come later only after promotion criteria are met (`.claude/docs/browser-packs.md`, `.claude/docs/browser-project-overlays.md`).

The source prompt path needs one live-path normalization before implementation. The planning and implementation briefs refer to `issues/pr-blueprint-phasing/source-pr-prompt.md`, but the checked-in prompt snapshot is currently `issues/open/pr-blueprint-phasing/source-pr-prompt.md`; `.temp/pr-prompt.md` is absent in this checkout, so the deterministic fallback path is the live `issues/open/...` artifact for now. This does not change the approved behavior: use `.temp/pr-prompt.md` first when present, otherwise snapshot the preserved issue-source prompt, record source path, byte size, and sha256, and never mutate either source.

# Recommended Direction

Use the existing PR blueprint and artifact contract as the implementation spine:

1. Update `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` so `pr-prompt-intake` explicitly produces the filled prompt, variable provenance, prompt snapshot metadata, ChatGPT precondition evidence reference, and any blocked-preflight record consumed by `pr-angle-review`.
2. Update `.claude/workspaces/seo/data-led-pr-campaign/README.md` so the runtime pack contract names the prompt-intake artifacts that this phase owns. Keep hard PR deliverables under `seo/deliverables/pr/`; do not move prompt-intake runtime state into hard deliverables (`.claude/docs/architecture.md`).
3. Reshape `templates/runtime-pack/source-prompt.md` so it records the immutable prompt snapshot contract: resolved source path, sha256, byte size, snapshot timestamp, and a body section for the copied prompt text.
4. Add or reshape a prompt-intake runtime artifact for the filled prompt and provenance. My preferred shape is a new `filled-prompt.md` template with standard runtime frontmatter, sections for `VARIABLES TO FILL IN`, per-variable provenance, anti-index steering values, optional bounded overlay state, and downstream handoff notes. This is clearer than overloading `business-context.md` because leaf 05 consumes a ready-to-submit prompt, not just normalized client facts.
5. Keep `business-context.md` focused on resolved client facts and source tiers. It can feed `filled-prompt.md`, but it should not become the only ledger for the submission-ready prompt.
6. Add a small precondition evidence contract that references `.spec/workspaces/seo/browser-automation/runs/<run-id>/manifest.json` and `log.md` rather than pretending the browser evidence is part of the campaign runtime pack itself. The spec-path validator already accepts workspace browser run manifests/logs under that run path, which makes this fit the existing enforcement lane (`.claude/hooks/validation/validate-spec-path.ts`).
7. Keep ChatGPT readiness read-only: `open_tab`, `navigate`, `wait_for_selector`, `snapshot`, and optional visible model-picker inspection are enough. Do not author login automation or credential-bearing pack ops; the browser pack credential allowlist is empty in v1 (`.claude/docs/browser-pack-authoring.md`).
8. Keep anti-index enforcement inside the filled prompt artifact: populate `PREFERRED CAMPAIGN STYLE`, `CONSTRAINTS`, and `OPTIONAL EXAMPLES I DISLIKE`; preserve index/ranking analysis as a method; keep the bounded overlay dormant unless recorded evidence licenses it.
9. Add placeholder-free examples or update existing examples only if the changed templates need a concrete demonstration to make verification meaningful. Do not expand this leaf into final copywriting examples.

# Risks

- If `source-prompt.md` remains only a summary template, the master prompt can drift from the runtime artifact and leaf 05 will not have reproducible prompt provenance.
- If `filled-prompt.md` is not a distinct runtime artifact, the implementation will blur business-context normalization with the actual ChatGPT submission surface.
- If browser precondition evidence is stored only in the PR campaign runtime pack, it will bypass the existing browser dry-run path accepted by the framework's browser overlay and spec-path contracts.
- If the live-path mismatch for `source-pr-prompt.md` is left unresolved in implementation prose, an executor may fail the fallback branch even though the prompt snapshot exists.
- If the bounded overlay is implemented as default-on text or written back to the source prompt, the implementation will violate the planning decision's immutable-prompt constraint.

# Simpler Alternative

Only update the blueprint phase prose and README handoff language, leaving the templates unchanged. I do not recommend that as the main path because the current runtime templates do not yet expose a submission-ready filled prompt or a clear variable-provenance ledger. Without those files, leaf 05 would still infer the intake contract from prose.

# Checklist

- [ ] Normalize the source-prompt fallback in implementation text to the live artifact path: `issues/open/pr-blueprint-phasing/source-pr-prompt.md`.
- [ ] Confirm `.temp/pr-prompt.md` remains first-preference when present and is never overwritten.
- [ ] Update `pr-prompt-intake` in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` to name prompt snapshot metadata, filled prompt, variable provenance, precondition evidence, and blocked-preflight output.
- [ ] Update the `Prompt Intake -> Angle Review` handoff so leaf 05 consumes `filled-prompt.md` plus precondition evidence, not vague normalized-brief prose.
- [ ] Update `.claude/workspaces/seo/data-led-pr-campaign/README.md` runtime-pack table to include the prompt-intake artifact(s) this phase owns.
- [ ] Reshape `templates/runtime-pack/source-prompt.md` around immutable source path, sha256, byte size, snapshot time, and copied prompt body.
- [ ] Add `templates/runtime-pack/filled-prompt.md` with standard runtime frontmatter and sections for filled variables, provenance, anti-index fields, optional overlay state, and handoff notes.
- [ ] Keep `business-context.md` as client-fact normalization, with source tiers that feed the filled prompt.
- [ ] Add a precondition evidence reference contract that points to `.spec/workspaces/seo/browser-automation/runs/<run-id>/manifest.json` and `log.md`.
- [ ] Preserve the runtime artifact header schema version unless the implementation adds required frontmatter fields; bump only if schema shape changes.
- [ ] Keep browser operations read-only and canonical; no credential ops, no login automation, no pack promotion.
- [ ] Preserve the master prompt body byte-for-byte in the snapshot and prove the filled prompt changes only the variable block plus any evidence-gated overlay.
- [ ] Run targeted verification for changed contracts, then run `bun run framework:verify` if the implementation touches blueprint contracts, schemas, hooks, or package scripts.

## Rebuttal Addendum

Claude is right about one important placement correction: prompt-intake artifacts should live in the existing campaign runtime root under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, with browser-run evidence referenced separately when it exists. That is the better host-codebase fit because the SEO umbrella already defines that campaign runtime root, while browser dry runs have their own workspace-local lane under `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/` (`.claude/workspaces/seo/data-led-pr-campaign/README.md`, `.claude/docs/browser-project-overlays.md`). My independent position already separated campaign runtime state from browser evidence, but I would narrow it further: `source-prompt.md`, `business-context.md`, and any ready prompt artifact belong in the campaign runtime root; only the read-only browser evidence belongs in the browser-automation run root.

I disagree with Claude's stronger claim that the implementation must not create or name a distinct filled-prompt artifact. The planning decision's consumed artifact is "the filled prompt plus precondition evidence," and the master prompt has a concrete `VARIABLES TO FILL IN` block that must be filled with provenance before leaf 05 can review angles. The current umbrella templates only contain `source-prompt.md` as operator request / constraints / handoff notes and `business-context.md` as client facts / boundaries / evidence opportunities; neither template currently represents the submission-ready prompt surface (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/source-prompt.md`, `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/business-context.md`). Squeezing the ready-to-submit prompt into `business-context.md` would blur normalized facts with the actual ChatGPT prompt, which makes the leaf 05 handoff less auditable, not more aligned.

Claude also overreads the manifest's "never embedded inline" constraint. That constraint says the source prompt is never embedded inline in the blueprint manifest body, not that a runtime artifact can never carry an immutable prompt snapshot or a filled submission surface. The same manifest says runtime state lives under `.spec/workspaces/seo/`, while the README says runtime markdown artifacts are copied or adapted by downstream leaves and must be placeholder-free before completion (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, `.claude/workspaces/seo/data-led-pr-campaign/README.md`). A runtime `filled-prompt.md` integrated into that umbrella is not a parallel runtime path; it is the smallest clear artifact that makes the approved planning contract checkable.

I would accept a synthesis compromise on filename ownership: if the merged plan wants to avoid adding a new required runtime artifact before the umbrella contract is updated, then `source-prompt.md` must be reshaped to contain a clearly labeled "Filled Prompt For Submission" section plus prompt source digest, and `business-context.md` must carry per-variable provenance. But the execution contract still needs an explicit ready prompt surface. A reference digest plus normalized facts alone does not prove the variable block was filled, that anti-index steering was inserted into the sanctioned fields, or that leaf 05 is reviewing the same prompt the operator will submit.

On browser readiness, Claude is right that `pr-campaign-preflight` owns the setup checkpoint, but the implementation brief still requires prompt intake to carry read-only ChatGPT readiness evidence or a logged-out HALT. The clean reconciliation is: preflight establishes the session and output roots; intake consumes that handoff, performs only a bounded read-only confirmation if needed, and records either the evidence reference or a blocked-preflight record. No credential op, no login automation, and no browser pack promotion belong in this leaf (`.claude/docs/browser-pack-authoring.md`, `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

The synthesis should therefore adopt Claude's runtime-root correction and handoff-schema emphasis, but not Claude's "two artifacts only" ceiling. The execution plan should require an umbrella-owned, hook-valid handoff directory under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, with a clearly inspectable filled prompt surface, variable provenance, source digest, optional dormant overlay state, browser evidence reference when applicable, and blocked status details when the phase HALTs (`.claude/hooks/validation/validate-handoff-schema.ts`).

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-02: Added Codex's independent implementation position after live `I-draft` state was confirmed.
- 2026-06-02: Added Codex's implementation rebuttal addendum responding to Claude's independent implementation position.
