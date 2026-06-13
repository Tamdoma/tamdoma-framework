# Position

Codex recommends a contract-only implementation pass that turns the planning synthesis into three durable framework surfaces: `.claude/schemas/extension.schema.yaml`, `.claude/extensions/README.md`, and `.claude/docs/extensions.md`. The implementation should not add registry runtime, hook enforcement, blueprint attach fields, production extension content, skill behavior, or composition walking in this leaf.

The active implementation brief is still a scaffold, so this position treats the approved planning synthesis as the operative contract and keeps the implementation plan rewrite for the later synthesis pass. The sibling planning brief is already explicit enough to implement from: it resolves the registry home, manifest shape, phase reuse mechanism, contribution merge semantics, documentation split, and downstream enforcement ownership. (`issues/open/extension-system/01-contracts/01p-extension-schema/planning/plan.md`)

The new schema should follow the existing house YAML schema shape: top-level `required_fields`, `fields`, nested `item_fields`, string patterns, and enum `values`. (`.claude/schemas/blueprint.schema.yaml`; `.claude/schemas/browser-pack.schema.yaml`) The extension phase entry should copy the current blueprint phase field inventory exactly: `name`, `skill`, `checkpoint`, `actor`, `scope`, `parallelizable`, `parallel-with`, `inputs`, `subroutines`, `browser_packs`, and `invokes_blueprint`. (`.claude/schemas/blueprint.schema.yaml`)

The registry documentation should mirror the browser-pack split without copying its runtime machinery: a top-level registry folder with one id-named directory per definition, a raw YAML manifest plus prose doc inside each definition, and id equality between directory name, manifest `id`, and later blueprint references. (`.claude/docs/browser-packs.md`; `.claude/browser-packs/README.md`) This leaf should deliberately avoid adding an extension registry module or hook test because the planning synthesis assigns resolution and enforcement to `06s-verify-gates`, while this leaf only defines the contract.

# Recommended Direction

Implement the lowest-complexity durable contract:

1. Add `.claude/schemas/extension.schema.yaml`.
   - Required fields: `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, `contributions`.
   - `id` pattern: `^[a-z][a-z0-9-]*$`.
   - `version` pattern: `^[0-9]+\\.[0-9]+\\.[0-9]+$`.
   - `activation_mode` enum: `["insert-or-skip"]`.
   - `nesting` enum: `["forbidden"]`.
   - `phases` is an ordered array with `item_fields` copied verbatim from blueprint phases.
   - `contributions` is an ordered array whose entries require `target_phase` and may carry ordered `subroutines` plus `inputs`.

2. Add `.claude/extensions/README.md`.
   - Own only the registry layout and id-equality contract.
   - State that every definition directory contains `extension.yaml` and `extension.md`.
   - Point to `.claude/schemas/extension.schema.yaml` and `.claude/docs/extensions.md`.
   - Avoid restating the merge contract, phase field inventory, or authoring guide prose.

3. Add `.claude/docs/extensions.md`.
   - Own the authoring rules and non-goals.
   - Explain `extension.yaml` as raw YAML and `extension.md` as per-definition rationale.
   - Document that extension phases reuse ordinary blueprint phase entries.
   - Document v1 seams: `activation_mode: insert-or-skip` and `nesting: forbidden`.
   - Document contribution merge semantics: subroutines append after the target phase's own array in `contributions[]` order, and input key collisions are composition errors.
   - State that placement belongs to the blueprint attach leaf, walking belongs to the composition leaf, and enforcement belongs to verify gates.
   - State that workspace-specific incubation is deferred and that any example is illustrative only.

4. Verify with focused checks.
   - Parse the new schema with `js-yaml`.
   - Compare `fields.phases.item_fields` keys against `blueprint.schema.yaml` phase item field keys.
   - Validate a synthetic in-memory example manifest against the documented required fields, id pattern, version pattern, enum values, phase field presence, and contribution field shapes.
   - Confirm the reserved vocabulary term does not appear in the new schema or new docs.
   - Run `bun run framework:verify` after the files are in place unless the implementation pass records a concrete blocker.

# Risks

- The implementation plan file has not yet been synthesized, so a later implementation synthesis should rewrite it before execution. Writing code from the scaffold alone would lose the planning decisions.
- The copied phase field inventory can drift from `blueprint.schema.yaml`; this leaf should cross-check it during implementation and leave the permanent drift check to `06s-verify-gates`.
- The existing frontmatter validator does not automatically apply arbitrary new schema files; that is fine for this leaf, but it means the implementation should not claim runtime enforcement. (`.claude/hooks/validation/validate-yaml-frontmatter.ts`)
- Documentation duplication is easy here. Keep `.claude/extensions/README.md` as registry layout only and `.claude/docs/extensions.md` as authoring semantics only.

# Simpler Alternative

The simpler acceptable path is schema plus two docs plus local synthetic validation only. Do not copy `pack-registry.ts`, do not add extension reference resolution, and do not wire a new framework verification test in this leaf. Those would make this contract leaf absorb the verify-gates leaf.

# Checklist

- [ ] Confirm `.claude/schemas/extension.schema.yaml`, `.claude/extensions/`, and `.claude/docs/extensions.md` are absent before creating them.
- [ ] Create `.claude/schemas/extension.schema.yaml` in the same YAML schema style as the existing framework schemas.
- [ ] Copy the full 11-field blueprint phase `item_fields` inventory into `fields.phases.item_fields`.
- [ ] Add `contributions.item_fields.target_phase`, optional `subroutines`, and optional `inputs` using the canonical `subroutines` field name.
- [ ] Add `.claude/extensions/README.md` with only layout, id-equality, manifest/doc filenames, and links to the schema and authoring doc.
- [ ] Add `.claude/docs/extensions.md` with authoring rules, non-goals, v1 seams, contribution merge semantics, downstream ownership, and deferred incubation.
- [ ] Check that the new schema and docs contain no reserved vocabulary term.
- [ ] Run a local `js-yaml` parse and synthetic-manifest validation for the new schema contract.
- [ ] Compare extension phase item fields against blueprint phase item fields and fail the check on any missing or extra field.
- [ ] Run `bun run framework:verify` or record the exact failure if an unrelated pre-existing issue blocks it.
- [ ] Inspect `git --no-pager diff -- .claude/schemas/extension.schema.yaml .claude/extensions/README.md .claude/docs/extensions.md` for scope creep before handoff.

## Rebuttal Addendum

Claude's independent implementation position is directionally right and improves my initial pass in two places the synthesis should adopt.

First, the implementation should update `.claude/docs/reference-index.md` for the new schema, registry folder, and authoring doc. I framed the contract as three durable extension surfaces, but the configured grounding model uses the reference index as the first lookup map, and the existing index already catalogs comparable browser-pack registry, docs, and schema surfaces. (`.claude/docs/reference-index.md`; `.claude/browser-packs/README.md`; `.claude/docs/browser-packs.md`; `.claude/schemas/browser-pack.schema.yaml`) Treat the index edit as catalog maintenance, not as a fourth normative extension contract surface.

Second, Claude is right that "copy the blueprint phase fields" should mean shape-faithful copying, not blind prose copying. The blueprint phase `inputs` description is explicitly blueprint-mode handoff prose, and `browser_packs` names the pack registry and pack-specific verify wiring, so carrying those descriptions unchanged into `extension.schema.yaml` would make false extension-schema claims. (`.claude/schemas/blueprint.schema.yaml`) The implementation plan should say: preserve the 11-field inventory plus machine-relevant shape (`type`, `required`, `pattern`, enum `values`, nested `items`), neutralize blueprint-only descriptions, and hand 06s a drift check over inventory plus schema shape rather than prose identity.

I also accept Claude's "documentary until 06s" warning. The current frontmatter validator maps known file classes and blueprint paths to schemas; it does not auto-discover every new schema file. (`.claude/hooks/validation/validate-yaml-frontmatter.ts`) Browser-pack validation is wired through a specific test and registry helper, so extension validation remains by local parse/fixture inspection in this leaf until `06s-verify-gates` wires the real gate. (`.claude/hooks/tests/test-browser-pack-schema.ts`; `.claude/docs/browser-packs.md`)

The one point I would narrow is the illustrative example. An inline example in `.claude/docs/extensions.md` is acceptable if it stays small, explicitly illustrative, and owns no normative contract. It should not become a fourth doc, a real `.claude/extensions/<id>/` definition, or a reason to wire verifier behavior in this leaf. Synthetic validation can still be the execution check; the doc example is optional polish unless the implementation synthesis chooses to make it part of the authoring doc.

So the merged implementation posture should be: keep the contract-only three-surface core, add reference-index rows, write the schema as shape-faithful instead of prose-verbatim, explicitly state enforcement is deferred to 06s, and avoid any registry runtime, hook wiring, blueprint attach fields, composition walking, or registry-resident fixture content.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Initial Codex implementation position written from the synthesized planning decision and live schema/documentation surfaces; peer implementation position intentionally unread.
- 2026-06-13: Codex rebuttal added against Claude's independent implementation position; accepted reference-index maintenance, shape-faithful phase-field copying, and the documentary-until-06s warning while keeping the leaf contract-only.
