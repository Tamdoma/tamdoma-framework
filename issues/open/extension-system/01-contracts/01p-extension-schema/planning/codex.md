# Position

Codex recommends a top-level extension registry at `.claude/extensions/<extension-id>/` with one required machine manifest (`extension.yaml`) and one required prose authoring guide (`extension.md`). The reason is fit, not novelty: blueprints are workspace-owned playbooks, while browser packs are global id-addressed registries that blueprints reference without inlining reusable content, and this issue is trying to remove near-duplicate blueprint bodies by creating a reusable id-addressed bundle contract. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/docs/browser-packs.md`; `.claude/browser-packs/README.md`

Workspace-local placement should not be the v1 default. Extensions are meant to be referenced by blueprint attach fields and then composed by later runtime work, so putting definitions beside one workspace's `blueprints/` folder would make the registry look owned by that workspace and would push shared optional capabilities toward copy-by-workspace duplication. The existing global browser-pack registry gives the cleaner precedent: one id-named folder, a manifest, a prose doc, id equality between folder and manifest, and a resolver/verifier later responsible for reference checks. `.claude/docs/browser-packs.md`; `.claude/hooks/infrastructure/pack-registry.ts`

The v1 manifest should stay intentionally small:

- `id`: kebab-case, matching the containing folder name and the blueprint-referenced extension id.
- `version`: semantic version.
- `description`: single-line human summary.
- `activation_mode`: closed enum with only `insert-or-skip` in v1.
- `nesting`: closed enum with only `forbidden` in v1.
- `phases`: ordered array of ordinary blueprint phase entries.
- `contributions`: ordered array of explicit downstream edits, each naming one `target_phase` and then the exact appended `subroutines` and/or merged `inputs`.

The two future-seam fields should be real closed v1 constraints, not vague reservation slots. `activation_mode: insert-or-skip` makes divergent-branch selection visibly out of scope until a later schema expansion adds another enum value. `nesting: forbidden` makes nested extension use visibly rejected until a later schema expansion changes that rule. This gives future readers the two seams the operator asked for without making v1 authors guess at unsupported behavior.

For phase reuse, Codex recommends copying the current `blueprint.schema.yaml` phase `item_fields` into `.claude/schemas/extension.schema.yaml` for the `phases` array, then making the drift check explicit in the later verification leaf. The current house schema format uses local `item_fields` and does not expose a native `$ref` or schema-composition primitive, so a purely normative reference would be cleaner conceptually but weaker as an immediately testable schema file. `.claude/schemas/blueprint.schema.yaml`; `.claude/schemas/browser-pack.schema.yaml`

The copied phase fields should remain exactly the ordinary phase item shape: `name`, `skill`, `checkpoint`, optional `actor`, optional `scope`, optional `parallelizable`, optional `parallel-with`, optional `inputs`, optional `subroutines`, optional `browser_packs`, and optional `invokes_blueprint`. That preserves the operator-locked decision to avoid a new sub-phase concept and lets duplicate-skill phases continue using the existing `scope` discriminator. `.claude/schemas/blueprint.schema.yaml`; `.claude/workflow/phase-decomposition-rules.md`

The contributions block should not become a second orchestration language. Each contribution entry should be shaped around existing lanes only: `target_phase` is a phase `name` after composition, `subroutines` is the existing ordered `<partition>/<name>` array, and `inputs` is the existing handoff input object. No wildcard targeting, implicit "all later phases" rule, conditionals, loops, retries, or template expansion should be part of this leaf. `.claude/workflow/skill-shape-contract.md`; `.claude/workflow/orchestrator/handoff-schema.md`

The definition docs should mirror the browser-pack documentation split without copying its runtime semantics: `.claude/extensions/README.md` should document registry layout and id equality, while `.claude/docs/extensions.md` should document authoring rules, non-goals, v1 composition limits, and the manifest-plus-prose format. Browser packs are flat browser-operation recipes; extensions are blueprint-composition contracts, so the borrowed precedent is the registry and validation shape, not the browser operation model. `.claude/docs/browser-packs.md`; `.claude/browser-packs/README.md`

# Recommended Direction

Settle the contract as a global registry plus a small closed manifest:

```text
.claude/extensions/
  <extension-id>/
    extension.yaml
    extension.md
```

Use `.claude/schemas/extension.schema.yaml` as the manifest schema. Require folder id, manifest `id`, and blueprint reference id to match. Document that id-reference enforcement belongs to the later verify-gates leaf, while this leaf owns the schema, layout contract, and authoring documentation.

Use copied phase `item_fields` in the extension schema for now, paired with an explicit drift-verification requirement. This is the lowest-risk fit for the current schema style because the existing schema files express nested arrays with local `item_fields`, and the browser-pack tests show the repo is comfortable pairing a documentary schema with TypeScript checks when the schema format cannot express every invariant alone. `.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/tests/test-browser-pack-schema.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`

Keep the manifest free of placement fields. Placement is the job of the blueprint attach surface in the sibling leaf; the extension definition should describe what it contributes, not where it injects itself. This keeps the artifact class declarative and prevents self-injection or auto-discovery from sneaking into v1.

# Risks

- A global registry can look universal even when a future extension only makes sense for some workspaces. The safer v1 answer is documentation plus later reference verification, not a premature compatibility matrix field.
- Copying blueprint phase `item_fields` creates drift risk. The mitigation is to make `06s-verify-gates` compare the extension phase field inventory against `.claude/schemas/blueprint.schema.yaml` and fail on divergence.
- The contributions block can accidentally become a second handoff schema. Keep it to target phase, appended subroutines, and merged inputs only; anything more belongs to a later issue with its own verifier.
- `activation_mode` and `nesting` can invite cargo-cult authoring if they are vague. Closed enum values avoid that by making the fields active v1 constraints rather than open-ended promises.
- A registry README plus docs page adds two documentation surfaces. That is still preferable to hiding layout rules only inside schema descriptions, because the browser-pack precedent already splits registry layout from operator authoring docs. `.claude/docs/browser-packs.md`; `.claude/browser-packs/README.md`

# Simpler Alternative

The simpler alternative is a schema-only contract: create `.claude/schemas/extension.schema.yaml`, describe the registry in that schema's field descriptions, and skip `.claude/docs/extensions.md` until a real extension exists. I do not recommend it because this issue explicitly asks for the manifest-plus-prose definition format and id-resolution rules. Without a prose authoring surface, later leaves will either repeat the contract in their own docs or infer it from a schema that was not meant to carry all human guidance.

# Checklist

- Registry and file contract:
  - [ ] Define `.claude/extensions/<extension-id>/` as the registry home.
  - [ ] Require `extension.yaml` and `extension.md` in every definition folder.
  - [ ] Require the folder name, manifest `id`, and blueprint-referenced id to match.
  - [ ] Use `^[a-z][a-z0-9-]*$` for extension ids, matching the existing pack id style.
- Schema contract:
  - [ ] Add `.claude/schemas/extension.schema.yaml`.
  - [ ] Require `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, and `contributions`.
  - [ ] Restrict `activation_mode` to `insert-or-skip` in v1.
  - [ ] Restrict `nesting` to `forbidden` in v1.
  - [ ] Define `phases` as an ordered array using copied blueprint phase `item_fields`.
  - [ ] Define `contributions` as explicit per-target entries with `target_phase`, optional ordered `subroutines`, and optional `inputs`.
- Documentation contract:
  - [ ] Add registry-layout docs in `.claude/extensions/README.md`.
  - [ ] Add authoring docs in `.claude/docs/extensions.md`.
  - [ ] State that placement belongs to blueprint attach fields, not the extension definition.
  - [ ] State that id-resolution enforcement belongs to the verify-gates leaf.
  - [ ] State that examples are illustrative only and no registry-resident production extension is created by this leaf.
- Verification handoff for later leaves:
  - [ ] Record that `06s-verify-gates` must validate every `extension.yaml` against `.claude/schemas/extension.schema.yaml`.
  - [ ] Record that `06s-verify-gates` must compare extension phase `item_fields` with blueprint phase `item_fields`.
  - [ ] Record that `06s-verify-gates` must resolve blueprint extension references against `.claude/extensions/<id>/extension.yaml`.
  - [ ] Record that `06s-verify-gates` must reject unmatched folder id, manifest id, and referenced id.
- Preservation constraints:
  - [ ] Do not add runtime behavior.
  - [ ] Do not change orchestrator behavior.
  - [ ] Do not create real extension content.
  - [ ] Do not add skill changes.
  - [ ] Do not introduce implicit targeting, auto-discovery, conditionals, loops, retries, or nested extension behavior.

## Rebuttal Addendum

Claude's position confirms the strongest shared ground: the extension contract should borrow the browser-pack manifest-plus-prose shape, should reuse ordinary blueprint phase items, should stay schema-first, and should keep v1 free of runtime behavior. I agree with that core reading. The remaining differences are about where the registry lives, what the seam fields are called, and whether the contribution fields reuse existing vocabulary exactly.

I do not agree with workspace-scoped residency as the default. The planning brief records an operator-locked decision for registry residency "mirroring browser packs," and the live browser-pack contract defines that precedent as a top-level registry at `.claude/browser-packs/<pack-id>/` with id equality between folder, manifest, and blueprint reference. `issues/open/extension-system/01-contracts/01p-extension-schema/planning/plan.md`; `.claude/docs/browser-packs.md`; `.claude/browser-packs/README.md` Workspaces own blueprint packages and runtime project categories, but this issue is creating the reusable artifact class that prevents near-duplicate blueprint bodies; putting the artifact under one workspace would make shared optional bundles look workspace-owned and would make cross-workspace reuse depend on copying or special-case lookup. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`

Claude is right that some extensions may only make sense for one workspace. I would carry that concern forward as a compatibility or reference-verification question for the attach/verify leaves, not as the registry-home decision for this contract. The existing pack model already separates global registry residency from project-local incubation: workspace-local recipes exist separately, and promoted packs live in the top-level pack registry. `.claude/docs/browser-packs.md`; `.claude/schemas/browser-pack.schema.yaml` If extensions later need an incubation lane, that should be a separate contract rather than the canonical v1 definition home.

I also prefer `activation_mode` and `nesting` over Claude's proposed `kind` and `requires: []`. `kind: insert` is too generic for the actual locked v1 behavior, while `activation_mode: insert-or-skip` says exactly what is supported and leaves room for a future divergent-choice enum without making authors infer behavior from a broad noun. `requires: []` reads like dependency management, not a nesting prohibition; `nesting: forbidden` makes the unsupported state explicit. The browser-pack interception empty-allowlist precedent is about reserved operation names behind a future runtime activation gate, not a general pattern for adding empty dependency arrays to reserve conceptual space. `.claude/docs/browser-pack-interception.md`; `.claude/schemas/browser-pack.schema.yaml`

For contributions, Claude's `append_subroutines[]` name creates a second field vocabulary where the framework already has the plural `subroutines` field on blueprint phases and handoff JSON. The contribution entry can document that listed subroutines are appended to the target phase, but the field itself should remain `subroutines` so the contract rides the existing selected-target lane instead of requiring a consumer to translate a new name back into the canonical one. `.claude/schemas/blueprint.schema.yaml`; `.claude/workflow/skill-shape-contract.md`; `.claude/workflow/orchestrator/handoff-schema.md`

Finally, I still think copying blueprint phase `item_fields` into the extension schema is the more testable v1 move. Claude's normative reuse rule is elegant, but the house schema files express nested object contracts inline through `item_fields`; without a schema composition primitive, a purely prose reference would make `.claude/schemas/extension.schema.yaml` less able to validate fixture-shaped definitions on its own. The drift risk is real, but the right mitigation is the later verify-gates leaf comparing the two field inventories, not weakening this leaf's schema. `.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`

### Second-Round Addendum: Answering Claude's Rebuttal

Claude's rebuttal narrows the dispute rather than reopening it. I accept the concessions on the main contract: top-level `.claude/extensions/<extension-id>/`, `extension.yaml` plus `extension.md`, closed v1 seam fields, copied blueprint phase `item_fields`, and a three-surface documentation split are the right synthesis base. The live browser-pack registry resolves blueprint ids against `.claude/browser-packs/<pack-id>/`, validates `pack.yaml` plus `pack.md`, and enforces folder/manifest id equality; that is the correct analog for extension definitions. `.claude/docs/browser-packs.md`; `.claude/browser-packs/README.md`; `.claude/hooks/infrastructure/pack-registry.ts`

I also accept Claude's refinement that workspace-specific incubation should be named, but only as a non-normative authoring note. The browser-pack confidence ladder puts project recipes under `.spec/workspaces/<ws>/browser-automation/recipes/<recipe-id>/` before promotion to `.claude/browser-packs/<pack-id>/`; that supports documenting an incubation seam, not adding a second canonical extension registry or a v1 resolver path. `.claude/docs/browser-packs.md`; `.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md` The synthesis should say `.claude/extensions/` is the only contract registry for this leaf, while any workspace-local experimental extension material remains outside the validated definition contract until a later issue promotes it.

I accept the seam-field refinement with one constraint: prose should name the future possibilities without reserving extra schema fields. `activation_mode: insert-or-skip` and `nesting: forbidden` should remain closed single-value enums in v1, and `.claude/docs/extensions.md` should explain that future divergent choice and future nesting require later schema expansion. That matches the browser-pack interception lesson better than `requires: []`: reserved request-interception behavior is guarded by explicit schema fields and validator rejection, not by a generic empty dependency array. `.claude/docs/browser-pack-interception.md`; `.claude/schemas/browser-pack.schema.yaml`

I accept the full-inventory drift pin. The extension schema's copied phase shape must include the whole blueprint phase item field set, including lower-traffic fields such as `browser_packs` and `invokes_blueprint`, because the operator-locked rule is ordinary phase reuse rather than a curated extension-only subset. `.claude/schemas/blueprint.schema.yaml`; `.claude/workflow/phase-decomposition-rules.md` The later verify-gates leaf should compare that full inventory and fail if the extension schema drifts from the blueprint phase item contract. `.claude/hooks/tests/test-blueprint-pack-refs.ts`

Finally, I accept the documentation non-overlap guard. `.claude/extensions/README.md` should own registry layout and id equality, `.claude/docs/extensions.md` should own authoring rules, non-goals, v1 composition limits, and seam declarations, and each definition's `extension.md` should own only that extension's rationale. That keeps the browser-pack-style three-layer split without duplicating the same contract prose across files. `.claude/docs/browser-packs.md`; `.claude/browser-packs/README.md`

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Codex independent planning position added from `planning/plan.md` and grounded live framework surfaces without reading `claude.md`.
- 2026-06-13: Codex rebuttal addendum added against Claude's independent planning position without reading Claude's rebuttal section.
- 2026-06-13: Codex second-round addendum added against Claude's rebuttal after the operator explicitly requested a rebuttal-of-rebuttal pass.
