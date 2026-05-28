# Implementation Brief

## Inherited Intent Snapshot

Requested change: Materialize the artifact-contract surfaces for the data-led PR campaign blueprint.

Execution outcome sought: A contract document set under `.claude/workspaces/seo/data-led-pr-campaign/` defines the runtime handoff pack, the hard client deliverables, the minimum-field contract, the placeholder gate, and the cross-leaf ownership map — by mirroring the live `satellite-network/` umbrella, not by inventing a new layout.

Why this implementation matters now: Downstream prompt, copy, and browser phases need a shared file contract before they can safely exchange outputs; the live run failed because plausible copy was produced before calculations and source checks were complete.

Constraints and exclusions: Do not implement final deliverable generation, renderer, or extraction code here. Do not define the blueprint manifest (leaf `01p`), the browser-run schema (leaf 11), or the design-system halt mechanics (leaf `08p`). Do not introduce a universal calculation schema. Do not change unrelated SEO blueprint contracts.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf is a materialization exercise — copy the proven `satellite-network/` shape rather than design a new one.

Execution trigger: Start after the operator approves this synthesized brief and the issue advances `I-synth -> I-ready`.

## Implementation Scope

- Create the umbrella folder `.claude/workspaces/seo/data-led-pr-campaign/` as a sibling to `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (per `meta-create-blueprint` §2.2 Pure-Manifest Convention), mirroring the live `satellite-network/` umbrella one-for-one in folder vocabulary.
- Ship a contract document set: `README.md` (canonical prose contract), `schemas/` (two committed-but-declarative Draft 2020-12 schemas), `templates/runtime-pack/` (nine markdown skeletons), `examples/` (three filled, placeholder-free samples).
- Reference — never redefine — the manifest `.md` (leaf `01p`) and the browser-run artifacts (leaf 11).

## Non-Goals

- No renderer, extraction, or deliverable-generation code; contract documents only.
- No client deliverables written in this leaf.
- No blueprint manifest authored or edited (leaf `01p`); reference only.
- No browser-run schema (leaf 11) and no design-system halt schema or branch (leaf `08p`).
- No universal calculation schema; `research-bundle` fields stay structural (ledger/method/limitations), never a fixed calculator.
- No placeholder-scanner owner chosen here (leaf `03p`); this leaf states the gate as a precondition and names the most on-point reuse surface for awareness only.

## Deliverables

- `.claude/workspaces/seo/data-led-pr-campaign/README.md` — the single canonical prose contract.
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/runtime-artifact-header.schema.json` — shared YAML frontmatter header.
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json` — narrows the QA verdict; composes the header base via `allOf` + `$ref`.
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/` — nine markdown skeletons.
- `.claude/workspaces/seo/data-led-pr-campaign/examples/` — three filled, placeholder-free examples that validate against the schemas.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Every primitive this leaf needs already exists in the host: umbrella placement (`meta-create-blueprint` §2.2), internal layout (`satellite-network/`), schema dialect (live Draft 2020-12 schemas), and the two declared roots (`seo` `manifest.yaml`). Reuse all four; add nothing the host does not already model.

## Risks

- **Slug coupling with leaf `01p`.** The umbrella folder name must equal the manifest slug. Mitigation: pin `data-led-pr-campaign` now (planning already standardized on it); leaf `01p` references this name.
- **Schema scope creep over prose artifacts.** Over-schematizing inherently-prose bodies would pin shapes the non-goal forbids. Mitigation: schemas validate only frontmatter (shared header + QA verdict); bodies are templates; `research-bundle` fields stay structural.
- **Template fill-tokens tripping a future scan.** Mitigation: templates sit under `.claude/workspaces/`, outside both scanned trees (`seo/deliverables/pr/` and the runtime pack), and use an explicit `<FILL: ...>` convention disjoint from the `[bracketed]` reject-list; document both facts in the README.
- **`framework:verify` may not cover workspace-umbrella JSON.** Invalid schema/example JSON could ship silently. Mitigation: an explicit JSON-parse + frontmatter-validate-against-schema step (ajv or equivalent) in execution, independent of whether `framework:verify` walks this path.
- **Poaching leaf 11 or leaf `08p`.** Defining the browser-run schema or the DS-halt branch here breaks `files_disjoint`. Mitigation: reference-only for browser-run; `styling_source` provenance field only for design-system, with the inherited regression line corrected to match.
- **`_schema_version` discipline.** `1.0.0` sets a migration boundary; any later field/enum/path-semantics change needs a version bump + migration note (the `satellite-network/README.md` Schema Version rule). Mitigation: state the rule in this README too.

## Ordered Execution Structure

1. Confirm the blueprint slug is `data-led-pr-campaign`; pin the umbrella folder name to it so it matches leaf `01p`'s future manifest.
2. Create `.claude/workspaces/seo/data-led-pr-campaign/` with `schemas/`, `templates/runtime-pack/`, and `examples/` subfolders (the `runtime-pack/` grouping mirrors the live `satellite-network/per-site-template/` named-folder idiom).
3. Write the two schemas (Draft 2020-12, `$schema`, `tamdoma.local` `$id` under `schemas/seo/data-led-pr-campaign/`, `title`, `additionalProperties:false`, explicit `required`, `_schema_version` const `1.0.0`, snake_case fields):
   - `schemas/runtime-artifact-header.schema.json` — required `_schema_version`, `status`, `source_inputs` (array), `handoff_notes`, `client_slug` (pattern `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`), `run_id`, `produced_by_phase`.
   - `schemas/research-qa.schema.json` — `allOf` + `$ref` the header base, narrow `status` to `enum:["approved","revise","blocked"]`, add `issues_found` (array).
4. Write the nine `templates/runtime-pack/*.md` skeletons (frontmatter header + section scaffold + `<FILL: ...>` tokens): `source-prompt`, `business-context`, `angle-options`, `selected-angle`, `research-bundle`, `research-qa`, `press-release`, `research-article`, `journalist-pitch`.
5. Write the three `examples/*.example.md` as filled, placeholder-free samples whose frontmatter validates against the schemas: `angle-options`, `research-bundle`, `research-qa`.
6. Write `README.md` last so its Artifacts table and path references match what actually shipped.
7. Add the manifest back-reference only if leaf `01p`'s `data-led-pr-campaign.md` already exists; otherwise ship the umbrella anyway and let leaf `01p` add the reference in its own implementation. Do not block.
8. Verify: JSON parses; example frontmatter validates against the schemas; no `[bracketed]` tokens in any example; README paths match schema `$id`s; runtime tree (`.spec/...`) and hard tree (`seo/deliverables/pr/`) are documented as physically separate.
9. Run `bun run framework:verify`; confirm whether it covers workspace-umbrella JSON. If it does not, the explicit example-validation step in (8) is the real gate.

## Review Addendum

- Last review date: 2026-05-28
- Checked by agent: Claude ("check codex implementation again")
- Checker LLM: Claude (Opus 4.8 session)
- Addendum authored by: Claude
- Issue state: D-merge-02p-pr-artifact-contracts
- Summary: Independent re-check concurs with Codex's clean verdict. Re-listed the 15-file umbrella (1 README, 2 schemas, 9 runtime-pack templates, 3 examples), re-ran ajv validation of all three example frontmatters against the committed schemas (cross-file `$ref` resolves; all VALID), and re-confirmed placeholder-free examples, the reference-index +1 row, the physically separate runtime/hard trees, `styling_source` provenance-only, and the excluded neighboring-leaf surfaces. No required fixes; issue stays at `D-merge`.

### Fix Checklist

- [x] No required fixes found.

Residual non-blocking notes (carried, not fixes): `framework:verify` does not walk this umbrella's JSON (its SEO coverage is `test:satellite-network-blueprint` only), so the ajv example check is the de facto gate until leaf `03p` binds a verifier; `runtime-artifact-header.schema.json` duplicates its top-level `properties`/`required` in its `$defs/runtime_artifact_header`, and `research-qa.schema.json` re-declares the base fields locally alongside its `allOf` `$ref` (necessary so `additionalProperties:false` sees them — correct, but it makes the `allOf` redundant); final-artifact templates hardcode `placeholder_scan: clear` rather than a `<FILL: ...>` token.

## Regression Checklist

- [x] Existing SEO runtime folders and the live `satellite-network/` umbrella are not modified.
- [x] The contract does not require a fixed index/ranking output.
- [x] Hard deliverables are not stored only in `.spec`; the canonical hard root is `seo/deliverables/pr/`.
- [x] The press-release artifact requires a `styling_source` provenance field; design-system halt behavior is owned by leaf `08p` and is NOT implemented or branched here.
- [x] No universal calculation schema is introduced.
- [x] No browser-run schema (leaf 11) or manifest (leaf `01p`) is authored by this leaf.

## Rollout Notes

This contract is a prerequisite for the prompt, copy, and browser phases. It can ship before those skills exist; the README marks enforcement as advisory (declarative schemas, no verifier bound here) until leaf `03p` decides the enforcement lane. The umbrella may ship before leaf `01p`'s manifest lands; the manifest back-reference is added by whichever leaf runs second.

## Done Means

- The umbrella exists at `.claude/workspaces/seo/data-led-pr-campaign/` with `README.md`, two schemas, nine `templates/runtime-pack/` skeletons, and three examples.
- The contract names every required runtime artifact and every `{client}-`-prefixed hard deliverable, with the shared header and artifact-specific minimum fields.
- All schema/example JSON parses; example frontmatter validates against the schemas; no `[bracketed]` placeholder tokens remain in any example.
- README path references match the schema `$id`s and the planning canonical paths; the runtime tree and the hard tree are documented as physically separate.
- `bun run framework:verify` has been run.

## Implementation QA Addendum

2026-05-28 reviewer pass found no contract findings. Verified the umbrella file set contains one README, two schemas, nine runtime-pack templates, and three examples; all template frontmatter parses; all example frontmatter validates against the committed schemas; the examples have no bracketed placeholder findings; the manifest path remains absent; no diff touches `satellite-network/`, `seo/manifest.yaml`, or the future `blueprints/data-led-pr-campaign.md`; README keeps `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` separate from `seo/deliverables/pr/`; `styling_source` is provenance-only; no browser-run schema, manifest, universal calculation schema, renderer, extractor, or client deliverable was introduced.

## Framework Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md` — §2.1 Placement Metadata Contract and §2.2 Pure-Manifest Convention.
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md` — named as the most on-point reuse surface for the placeholder gate; owner choice deferred to leaf `03p`.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `.claude/workspaces/seo/satellite-network/` — live umbrella precedent: ships `README.md`, six committed `schemas/*.schema.json`, three `examples/*.example.json`, and a named `per-site-template/` skeleton folder.
- `.claude/workspaces/seo/manifest.yaml` — declares `default_artifact_root: seo/` and `default_planning_root: .spec/workspaces/seo/`, the two roots this leaf's paths sit under.

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-05-28: Implementation synthesis. Merged both independent positions plus both rebuttal rounds (incl. the operator-requested deeper round) into one execution brief with no remaining fork: umbrella mirrors `satellite-network/` (README + `schemas/` + `templates/runtime-pack/` + `examples/`); README is the single canonical prose contract (no separate `contracts/` file); two committed-but-declarative Draft 2020-12 schemas (shared frontmatter header + QA verdict) with no verifier bound here (enforcement -> leaf `03p`, browser-run schema -> leaf 11, DS halt -> leaf `08p`); nine `templates/runtime-pack/` skeletons; three filled, placeholder-free examples; `styling_source` provenance only. Rewrote the stale `## Regression Checklist` design-system line from "absence branch is explicit and blocking" to a `styling_source`-field requirement with halt owned by leaf `08p`. Awaiting operator approval to advance `I-synth -> I-ready`.
- 2026-05-28: Review pass. Checked by agent: Codex; Checker LLM: Codex (GPT-5-based session); Addendum authored by: Codex. Found no contract findings after validating template frontmatter, example schema conformance, placeholder cleanliness, reference-index coverage, and path/ownership exclusions; advanced issue to `D-merge`.
- 2026-05-28: Independent contract review. Checked by agent: Claude ("check codex implementation"). Second, independent pass over the shipped umbrella against this brief: confirmed the file set (1 `README.md`, 2 committed Draft 2020-12 schemas, 9 `templates/runtime-pack/` skeletons, 3 filled examples), re-validated all three example frontmatters against the committed schemas with ajv (cross-file `$ref` resolves; all VALID), confirmed the `.claude/docs/reference-index.md` row, and confirmed the runtime tree (`.spec/...`) and hard tree (`seo/deliverables/pr/`) are documented as physically separate with `styling_source` provenance-only and no browser-run/manifest/calculation/renderer scope. Concur with the clean verdict and the `D-merge` advance; no items route to `C-fix`. Residual non-blocking notes: `framework:verify` does not walk this umbrella's JSON (its SEO coverage is `test:satellite-network-blueprint` only), so the ajv example check is the de facto gate until leaf `03p` binds a verifier; `runtime-artifact-header.schema.json` repeats its top-level `properties`/`required` and its `$defs/runtime_artifact_header` block verbatim (the top level could `allOf` + `$ref` the `$def`); final-artifact templates hardcode `placeholder_scan: clear` rather than a `<FILL: ...>` token.
- 2026-05-28: Independent contract re-check (operator-requested "check codex implementation again"). Checked by agent: Claude. Re-listed the 15-file umbrella, re-ran ajv validation of all three example frontmatters against the committed schemas (cross-file `$ref` resolves; all VALID), and re-confirmed placeholder-free examples, the `.claude/docs/reference-index.md` +1 row, the separate runtime (`.spec/...`) and hard (`seo/deliverables/pr/`) trees, `styling_source` provenance-only, and the excluded neighboring-leaf surfaces. Verified the Duplicate-State Guard: exactly one `02p` root (`D-merge-02p-pr-artifact-contracts`) in both the worktree and the main checkout, with `SERIES.md` and `planning/plan.md` already synced. Refreshed the active `## Review Addendum` to this pass (Codex's prior pass remains in this log). Concur with the clean verdict; issue stays at `D-merge`; no items route to `C-fix`. Residual non-blocking notes unchanged from the prior pass, plus one observation: `research-qa.schema.json` re-declares the base fields locally alongside its `allOf` `$ref` so `additionalProperties:false` resolves correctly — correct behavior, but it makes the `allOf` redundant.
