# Position

Codex recommends implementing this leaf as a small framework-owned artifact contract pack under `.claude/workspaces/seo/data-led-pr-campaign/`, not as executable deliverable production. The framework already separates framework software under `.claude/`, mutable runtime state under `.spec/`, and real workspace artifacts under the root workspace folder, so this leaf should define those boundaries rather than generate client files itself (`.claude/docs/architecture.md`).

The live SEO workspace uses `default_artifact_root: seo/` and `default_planning_root: .spec/workspaces/seo/`, which matches the planning decision: runtime handoffs live under `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/`, while hard client-facing PR files land under `seo/deliverables/pr/` (`.claude/docs/framework-overview.md`). The `data-led-pr-campaign` umbrella does not exist yet in this worktree, so implementation should create it as the minimal sibling artifact folder beside `blueprints/`, following the framework's workspace package model (`.claude/docs/llm-context.md`).

Do not update `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` in this leaf unless leaf `01p-pr-blueprint-manifest` has already created it. The manifest is absent in the current worktree, and the implementation brief already says references from the manifest are conditional. Creating a manifest placeholder here would cross issue ownership.

# Recommended Direction

Create the umbrella folder with a compact contract shape:

- `.claude/workspaces/seo/data-led-pr-campaign/README.md` as the index for the blueprint-specific domain artifacts.
- `.claude/workspaces/seo/data-led-pr-campaign/contracts/artifact-map.md` as the authoritative contract for runtime paths, hard deliverable paths, artifact names, required fields, and verification expectations.
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/` with copyable markdown skeletons for the runtime handoff artifacts named in the planning decision.

The contract should make the runtime pack concrete:

- `source-prompt.md`
- `business-context.md`
- `angle-options.md`
- `selected-angle.md`
- `research-bundle.md`
- `research-qa.md`
- `press-release.md`
- `research-article.md`
- `journalist-pitch.md`
- `browser-run-manifest.json` and `browser-run-log.md` as referenced artifacts whose schema is owned by leaf 11

Each runtime markdown template should include the shared fields from the planning synthesis: `status`, `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, and `produced_by_phase`. For markdown artifacts consumed downstream, the template should also include the framework metadata boundary so renderable copy remains separable from producer-internal notes; that aligns this contract with the existing markdown deliverable convention and deterministic downstream consumption model (`.claude/docs/validation.md`).

The hard deliverable contract should name exactly these file patterns:

- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf`
- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md`
- `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`
- `seo/deliverables/pr/{client}-journalist-pitch-mm-dd-yyyy.md`

The hard folder rules should be explicit: all four hard files are client-prefixed, the press-release `.md` is a render source plus archival copy, the runtime `run_id` preserves history, and no browser logs, research scratch, or raw calculation bundles belong in `seo/deliverables/pr/`. Placeholder scanning should be a mandatory pre-write or pre-promotion gate for all final markdown and PDF-render-source content, with final implementation ownership deferred to leaf `03p` as the planning synthesis decided (`.claude/docs/validation.md`).

For verification, keep this leaf to deterministic file and text checks: confirm the umbrella contract files exist, confirm the contract names the approved runtime and hard paths, scan the contract pack for accidental unresolved placeholders outside intentional template examples, confirm no blueprint manifest was created or modified unless it already existed, and run `bun run framework:verify` after touching framework-owned files.

# Risks

- The implementation brief is currently less specific than the planning synthesis. If execution follows only the brief, it may create a vague README without enough contract detail for downstream phases.
- Creating JSON schemas now would look stricter, but it risks inventing parser obligations before leaf `03p` decides the verifier and skill-contract owner. Markdown contracts and templates are enough for this leaf.
- Individual runtime templates can create many small files. That is acceptable here because downstream skills need stable artifact names, but the templates should stay skeletal and avoid embedding phase behavior.
- Updating the blueprint manifest from this leaf would be tempting once the umbrella exists, but the current worktree has no `data-led-pr-campaign.md` manifest. That update belongs to leaf `01p` or a later integration pass.

# Simpler Alternative

If the peer consultant wants an even smaller patch, Codex can accept a single `README.md` plus `contracts/artifact-map.md` with inline template snippets instead of separate files under `templates/runtime-pack/`. I do not prefer that shape because the named runtime artifacts are the core purpose of this leaf, and copyable skeleton files make the contract easier for downstream phases to consume without adding executable complexity.

# Checklist

- [ ] Create `.claude/workspaces/seo/data-led-pr-campaign/` as a sibling umbrella folder under the SEO workspace package.
- [ ] Add `README.md` that states the umbrella owns data-led PR campaign contract artifacts, not the blueprint manifest and not client deliverable generation.
- [ ] Add `contracts/artifact-map.md` with the canonical runtime path `.spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/`.
- [ ] Add `contracts/artifact-map.md` with the canonical hard deliverable root `seo/deliverables/pr/`.
- [ ] Name all runtime artifacts from the planning decision, including browser-run artifacts as leaf-11-owned references.
- [ ] Name all four hard deliverable filename patterns with `{client}-` prefixes.
- [ ] State that press-release `.md` is an allowed render source plus archival copy, not scratch.
- [ ] Require the shared runtime fields: `status`, `source_inputs`, `handoff_notes`, `client_slug`, `run_id`, and `produced_by_phase`.
- [ ] Require `angle-options.md`, `selected-angle.md`, `research-bundle.md`, `research-qa.md`, final markdown artifacts, and `press-release.md` to carry their planning-approved artifact-specific minimums.
- [ ] Include `styling_source` provenance on the press-release artifact and defer halt mechanics to leaf `08p`.
- [ ] Require placeholder scanning before hard deliverable write or promotion and defer implementation ownership to leaf `03p`.
- [ ] Preserve the no-universal-calculation-schema constraint.
- [ ] Do not create or edit `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` unless it already exists.
- [ ] Verify the contract pack is under `.claude/workspaces/seo/data-led-pr-campaign/`, not under `.claude/workspaces/seo/blueprints/`.
- [ ] Run targeted path/name scans for `.spec/workspaces/seo/data-led-pr-campaign`, `seo/deliverables/pr`, `{client}-press-release`, `{client}-research-article`, and `{client}-journalist-pitch`.
- [ ] Run `bun run framework:verify` after framework file changes.

## Rebuttal Addendum

Claude's core implementation shape is well grounded: the `satellite-network/` umbrella is the right live precedent for this leaf, and it confirms that `.claude/workspaces/seo/data-led-pr-campaign/` may contain README prose, templates, examples, and narrowly scoped schemas as framework-owned domain artifacts rather than executable runtime output (`.claude/docs/architecture.md`). I agree with Claude that the implementer should mirror that vocabulary more explicitly than my first pass did: `README.md`, `templates/`, and `examples/` are a better host-codebase fit than a custom `contracts/` folder if the goal is to follow the existing SEO umbrella shape.

I also agree with Claude's correction to the inherited implementation brief: the regression line saying "The design-system absence branch is explicit and blocking" should not survive synthesis as written. The approved planning decision keeps only `styling_source` provenance in this leaf and defers halt mechanics to leaf `08p`; keeping the blocking branch here would re-expand scope that planning intentionally cut.

Where I still diverge is the default schema set. Claude is right that live `satellite-network` schemas use Draft 2020-12, `tamdoma.local` IDs, `_schema_version`, snake_case fields, and `additionalProperties: false`; if implementation adds schemas, it should follow that dialect exactly. But this leaf's strongest contract is path, artifact inventory, and minimum frontmatter fields. The planning synthesis explicitly defers verifier ownership to leaf `03p` and browser-run schema ownership to leaf 11, so this leaf should not create a schema suite that implies enforcement before those leaves decide the enforcement lane (`.claude/docs/validation.md`). I can accept Claude's two-schema compromise only if synthesis phrases it as optional narrow machine-readable contract material: `runtime-artifact-header.schema.json` and `research-qa.schema.json`, no final-artifact schema, no browser-run schema, no calculation schema, and no design-system halt schema.

The safer merged direction is therefore: mirror `satellite-network/` for placement and folder vocabulary, use `README.md` as the canonical prose contract, ship nine runtime templates and a few placeholder-free examples, and allow at most two small Draft 2020-12 schemas for the shared runtime header and QA verdict. The README should remain the authoritative owner map for neighboring leaves, and verification for this leaf should prove the files exist, examples are placeholder-free, JSON parses if schemas are present, the manifest is not created by this leaf, and `bun run framework:verify` still passes.

### Rebuttal Of Rebuttal

Claude's rebuttal fairly tightens the remaining disagreement. I withdraw my earlier preference for a separate `contracts/artifact-map.md`: `meta-create-blueprint` allows contracts in umbrella folders, but the live `satellite-network/README.md` is the canonical prose contract for its umbrella, so this leaf should follow that host precedent and keep the contract in one README rather than splitting authority across two prose files (`.claude/docs/framework-overview.md`).

I also accept two minimal schemas plus three filled examples as the default implementation direction, not merely an optional expansion. The deciding point is not that schemas are intrinsically better; it is that the only live SEO umbrella already ships `schemas/` and `examples/`, and the proposed schemas validate only the shared frontmatter header plus the research QA verdict instead of prose bodies or calculations. That keeps the contract machine-checkable where it matters while preserving the planning non-goal against a universal calculation schema (`.claude/docs/validation.md`).

The important guardrail for synthesis is wording: these schemas are declarative contract artifacts, not a new verifier owner and not a runtime parser mandate. Leaf `03p` still decides the enforcement lane, leaf 11 still owns browser-run schema shape, and leaf `08p` still owns design-system halt behavior. With that guardrail, Claude's narrowed schema-and-example position is the better host-codebase fit.

The merged implementation direction I would now synthesize is: create `.claude/workspaces/seo/data-led-pr-campaign/README.md` as the canonical contract; add `schemas/runtime-artifact-header.schema.json` and `schemas/research-qa.schema.json`; add `templates/runtime-pack/` for the nine runtime markdown skeletons; add three filled placeholder-free examples; keep `styling_source` as provenance only; reference the absent manifest without creating it; and verify JSON parsing/example validation, placeholder-free examples, no accidental manifest creation, and `bun run framework:verify`.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-05-28: Initial independent Codex implementation position written from the implementation brief, inherited planning synthesis, framework docs, and live SEO workspace precedents.
- 2026-05-28: Implementation rebuttal written. Accepted Claude's `satellite-network/` umbrella precedent and design-system scope correction, while limiting schemas to optional narrow header/QA contract material so verifier, browser-run, calculation, and design-system halt ownership stay with their planned leaves.
- 2026-05-28: Implementation rebuttal-of-rebuttal written. Accepted Claude's narrowed schema/example argument as the default host-codebase fit, dropped the separate `contracts/artifact-map.md` preference, and preserved the guardrail that schemas remain declarative contract artifacts while enforcement ownership stays with leaf `03p`.
