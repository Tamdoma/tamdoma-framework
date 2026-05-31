# Position

Codex's implementation position is that this leaf should implement the planning decision by tightening the existing `data-led-pr-campaign` blueprint and umbrella artifact contracts, not by creating a new PR-domain runtime, new browser pack, or bespoke business-data reader. The inherited planning brief is authoritative on the anti-index and prompt-body constraints, but the seeded implementation brief is stale in two places: it still says "runtime pack" as if all artifacts belong in a browser run folder, and it says to resolve variables from `.spec/shared/business/` directly instead of through `business_data_path`.

The smallest host-codebase fit is to keep campaign artifacts in the existing SEO campaign runtime root, `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, because that umbrella already owns `source-prompt.md`, `business-context.md`, downstream angle/research/copy artifacts, shared runtime headers, and placeholder-free runtime requirements. Browser preflight evidence should live in, or reference, the browser automation evidence lane, `.spec/workspaces/seo/browser-automation/runs/<browser_run_id>/`, because the browser-pack docs reserve that dry-run home for exploratory browser automation evidence rather than the whole campaign handoff pack (`.claude/docs/browser-packs.md`). This keeps the framework's `.spec/workspaces/<name>/` runtime ownership model intact (`.claude/docs/architecture.md`).

I would treat this as an implementation-plan correction before synthesis: prompt text, variable provenance, filled prompt, and blocked-preflight campaign state belong with the campaign runtime artifacts; tab snapshots, browser session metadata, and ChatGPT login/model preflight evidence belong with the browser run evidence and are linked from the campaign artifacts. That split preserves the planning intent while matching the live umbrella contract.

# Recommended Direction

Update `.claude/workspaces/seo/data-led-pr-campaign/README.md` so `pr-prompt-intake` explicitly produces `source-prompt.md`, `business-context.md`, a variable-provenance ledger, `filled-prompt.md`, optional `blocked-preflight.md`, and references to any browser preflight run evidence. Keep the required shared frontmatter fields from `runtime-artifact-header.schema.json`; if extra artifact-specific fields are needed, add them only to the relevant templates instead of changing the shared schema unless the implementation truly needs schema enforcement.

Update the runtime templates under `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/` rather than inventing another template directory. `source-prompt.md` should record the resolved prompt source path, sha256, byte size, and whether `.temp/pr-prompt.md` or `issues/pr-blueprint-phasing/source-pr-prompt.md` was used. `business-context.md` should record the filled core identity and optional context with provenance. New templates should cover `filled-prompt.md`, variable provenance, and blocked preflight if those artifacts do not already exist.

Keep the master prompt body immutable. Fill the `VARIABLES TO FILL IN` block, carry anti-index framing through `PREFERRED CAMPAIGN STYLE`, `CONSTRAINTS`, and `OPTIONAL EXAMPLES I DISLIKE`, and preserve the dormant bounded overlay as a clearly delimited `filled-prompt.md` appendage only when the recorded trigger fires. Do not edit `issues/pr-blueprint-phasing/source-pr-prompt.md`, do not write back to `.temp/pr-prompt.md`, and do not alter Phase 7 scoring weights.

Resolve client context through `business_data_path` plus `.claude/skills/_shared/business-data-discovery.md`: structural discovery first, semantic fallback second, then client website/public web only for missing variables. `.spec/shared/business/` is the canonical shared business root, but the implementation should consume it through the handoff lane rather than a hard-coded reader (`.claude/docs/architecture.md`). Preserve zero-hit per-category behavior; HALT only when core identity remains unresolved after all approved tiers.

For ChatGPT readiness, keep the browser work read-only and route it through the framework browser lane. The default for agent-driven browser work is `connectors/browser-automation`, with `browser_packs:` only when a registered pack already matches the workflow (`.claude/docs/browser-default.md`). The phase can still be expressed as a `browser-core` phase in the current blueprint spine, but the implementation contract should name canonical operations and evidence files, not raw browser-core shellouts or a new pack. Logged-out state writes a blocked-preflight artifact and HALTs to the operator; no credential or login automation is introduced because live pack credential allowlisting is empty in v1 (`.claude/docs/browser-pack-authoring.md`).

Update `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` only where the manifest currently underspecifies the `pr-prompt-intake -> pr-angle-review` handoff. The change should name produced/consumed artifact references in the Phase Contracts table and phase prose without embedding prompt content in the manifest. Blueprint phase sequencing, checkpoint placement, hard deliverable roots, and later browser-pack promotion remain out of scope.

# Risks

1. The implementation brief currently points at the wrong artifact shape. If synthesis follows it literally, the prompt and business context may end up under browser automation runs instead of the existing campaign runtime pack, making downstream angle/research artifacts less coherent.
2. A hard-coded `.spec/shared/business/` reader would fork the framework's `business_data_path` convention and skip existing discovery rules. The handoff validator already treats `business_data_path` as the framework input for shared business data, so this leaf should stay on that lane (`.claude/workflow/orchestrator.md`).
3. Browser readiness can drift into login automation if the contract is not explicit. The browser docs allow canonical operations and evidence capture, but credential-bearing pack use is not invokable yet (`.claude/docs/browser-pack-authoring.md`).
4. The anti-index overlay can become a second prompt if implementation stores it as a master-prompt change. The safe form is a run-local `filled-prompt.md` appendage with provenance and a trigger note.
5. Placeholder scanning may fail later if new runtime templates are not clearly exempt as templates while examples/runtime outputs are placeholder-free. The existing umbrella already draws that boundary, so reuse it.

# Simpler Alternative

If the team wants the absolute smallest implementation, do not add schema fields. Update only the README artifact contract, add the missing runtime templates, and tighten the blueprint handoff prose/Phase Contract rows. Leave enforcement to later skill-contract leaves, but make the artifact names and provenance fields concrete enough that `pr-angle-review` can consume the filled prompt deterministically.

# Checklist

- [ ] Treat the synthesized planning brief as inherited authority, but rewrite the implementation plan's stale "runtime pack" and direct `.spec/shared/business/` language during implementation synthesis.
- [ ] Keep campaign artifacts under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- [ ] Keep browser preflight evidence under `.spec/workspaces/seo/browser-automation/runs/<browser_run_id>/` or link to that evidence from the campaign runtime artifact.
- [ ] Update the umbrella README to name `source-prompt.md`, `business-context.md`, variable provenance, `filled-prompt.md`, browser preflight evidence, and blocked-preflight behavior.
- [ ] Add or update runtime templates in `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/`.
- [ ] Preserve shared runtime header compatibility unless a schema version bump is truly required.
- [ ] Fill variables through `business_data_path` discovery, then approved web fallback, with provenance per variable.
- [ ] HALT only for unresolved core identity or logged-out ChatGPT state, and write blocked-preflight evidence.
- [ ] Keep anti-index steering in variables by default; attach the bounded overlay only inside `filled-prompt.md` when the recorded trigger fires.
- [ ] Verify the source prompt body is byte-identical after snapshotting; only the filled variable block and optional run-local overlay may differ.
- [ ] Keep browser work on canonical connector operations; add no login automation and no browser pack.
- [ ] Run `bun run framework:verify` after the implementation, plus targeted placeholder checks against runtime examples if templates or examples change.

## Rebuttal Addendum

Claude's independent implementation position is right on the biggest inherited risk: the current `implementation/plan.md` is a stale seed and must be rewritten against the synthesized planning decision before execution. I agree with its core safeguards: use `business_data_path`, keep the anti-index steering in the variable block first, preserve the dormant overlay trigger, avoid login automation, and do not create a browser pack for this leaf.

My main disagreement is with Claude's artifact-placement conclusion. It says "all output" should land in `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/`, but the live SEO umbrella already defines a campaign runtime root at `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` for source prompt, context, angle selection, research evidence, QA verdict, draft artifacts, browser-run references, and orchestration notes. It also already ships `templates/runtime-pack/source-prompt.md` and `templates/runtime-pack/business-context.md`, so those names are not invented by the stale seed brief; they are current host-codebase primitives. Browser-pack docs reserve `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/` for exploratory browser automation evidence, not for the whole PR campaign runtime pack (`.claude/docs/browser-packs.md`). The safer synthesis is split ownership: campaign prompt/context/fill artifacts under the campaign runtime root, ChatGPT tab/session/preflight evidence under the browser automation run root, linked from the campaign artifact (`.claude/docs/architecture.md`).

I also agree with Claude that no standalone PR skill should be authored from this leaf, because no `pr-*` skill exists in this checkout and leaf `03p-pr-skill-contracts` still owns that contract. But that same evidence cuts against making "subroutines on the wave-1-named PR skill" the default implementation shape today. Until leaf 03 lands, the concrete host primitives this leaf can safely tighten are the existing `data-led-pr-campaign` blueprint and umbrella artifact contract. If synthesis wants to mention future subroutines, it should phrase them as binding to the accepted skill contract once available, not as a prerequisite for this leaf and not as a reason to move campaign artifacts into browser automation storage (`.claude/workflow/skill-shape-contract.md`).

Claude's contract-gating point is still useful and should be carried forward narrowly: do not freeze a new skill id, new handoff names beyond existing blueprint phase names, or new browser-run manifest/log schemas owned by leaf 11. But the existing umbrella has already defined enough artifact vocabulary to implement prompt intake without waiting on missing issue folders: `source-prompt.md`, `business-context.md`, runtime headers, placeholder boundaries, and browser-run references are live surfaces. Treating those as unusable because the old leaf folder is no longer materialized would turn normal merged-issue cleanup into a blocker, even though the accepted framework files are present.

For synthesis, I recommend merging Claude's caution with Codex's placement correction: rewrite the implementation plan to consume the approved planning decision, update the campaign runtime artifact contract and templates, keep browser evidence in the browser evidence lane, and add only the minimum blueprint handoff prose/Phase Contract tightening needed for `pr-prompt-intake -> pr-angle-review`. Verification should include `bun run framework:verify`, prompt byte-identity checks, placeholder absence for runtime outputs, provenance completeness, blocked-preflight behavior, and a canonical-ops-only browser preflight check.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-05-29: Wrote Codex's independent implementation position. It recommends implementing prompt intake by tightening the existing SEO campaign runtime artifact contract and blueprint handoff, preserving the planning anti-index decision, using `business_data_path`, and splitting campaign artifacts from browser preflight evidence.
- 2026-05-29: Wrote Codex's implementation rebuttal. It accepts Claude's stale-seed and contract-gating warnings, but rejects moving all intake artifacts under browser automation runs because the live SEO umbrella already owns the campaign runtime root and current `source-prompt.md` / `business-context.md` templates.
