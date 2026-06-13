# Position

Codex recommends a top-level optional `extension_points:` field on blueprint frontmatter, where each item names the attach boundary with `after_phase:` and lists the allowed extension ids with `extension_ids:`. This keeps the blueprint's phase walk linear while adding an explicit allowlist beside it, rather than making optional extension behavior look like another property of the phase's own skill execution. `.claude/schemas/blueprint.schema.yaml`; `.claude/docs/llm-context.md`

The top-level shape is the better host-codebase fit even though `browser_packs:` is a phase-item field: browser packs are resources a phase invokes, while extension points are boundaries in the whole blueprint walk. Phase Contracts already use phase names as the vocabulary for cross-phase promises, and `contracts-verify.ts` resolves those names against the blueprint's phase list, so `after_phase:` follows an existing reference style instead of introducing a new boundary id namespace. `.claude/workspaces/global/blueprints/_template.md`; `.claude/docs/concepts.md`; `.claude/workflow/scripts/contracts-verify.ts`

The schema patch should stay deliberately shallow: `extension_points` is optional, each item requires `after_phase` and `extension_ids`, and the field descriptions state that extension id resolution, duplicate boundary detection, and phase-name existence are enforced by `framework:verify`. The current YAML validator supports top-level array `item_fields`, but nested item patterns and cross-reference checks are already handled by TypeScript verification for `browser_packs:` because the validator does not recurse into nested `items:`. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`

Use this authoring shape:

```yaml
extension_points:
  - after_phase: content-writing-execution
    extension_ids:
      - local-reputation-pack
      - faq-expansion
```

Ordering should be defined here, not deferred to walk composition: when the operator selects multiple extensions at the same attach boundary, the selected extensions splice in the order they appear in `extension_ids`. That gives `05p-walk-composition` one inherited deterministic rule and keeps selection from inventing a second ordering surface later.

Attach boundaries should be `after_phase` only, and the named phase may be any existing phase, including the last phase. Do not add a before-first sentinel in this leaf; there is no current phase-name anchor for it, and a magic start boundary would be a new namespace that the existing Phase Contracts model does not use. `.claude/docs/framework-overview.md`; `.claude/docs/concepts.md`

# Recommended Direction

Implement the leaf as a schema-and-template contract update:

1. Add optional top-level `extension_points:` to `.claude/schemas/blueprint.schema.yaml`.
2. Give it array `item_fields` for `after_phase` and `extension_ids`.
3. Put the enforcement delegation in the field description: extension id pattern and registry resolution, `after_phase` existence, and duplicate `after_phase` entries are checked by `framework:verify`.
4. Update `.claude/workspaces/global/blueprints/_template.md` with a worked fenced YAML example and authoring notes, not a live template frontmatter declaration that would make fake extension ids look production-owned.
5. State the ordering rule in the template: selected extensions at one boundary follow `extension_ids` order.
6. State the boundary rule in the template: attach after any existing named phase, including the last; no before-first attach point in this contract wave.

# Risks

- A top-level field means later runtime code cannot get all attach data from `parseBlueprintPhases()` alone; selection and composition will need to read the full blueprint frontmatter. That is acceptable because attach points are blueprint-level allowlist data, not phase execution data. `.claude/hooks/infrastructure/phase-actor.ts`
- The schema language cannot enforce extension id element patterns, id resolution, duplicate boundaries, or `after_phase` existence by itself. The browser-pack precedent already accepts this split when `framework:verify` owns the load-bearing reference check. `.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`
- Allowing `after_phase` on the final phase makes append-only extensions possible, but it also means `05p-walk-composition` must define append semantics clearly. This is still simpler than a separate `end` sentinel because the anchor remains an ordinary phase name. `.claude/docs/concepts.md`
- If future divergent-branch semantics need user-defined ordering or mutually exclusive extension groups, this field only leaves room for that later; it should not solve those semantics in this leaf.

# Simpler Alternative

The simplest patch is a per-phase optional array such as `allowed_extension_ids:` under each phase item. It would mirror `browser_packs:` mechanically and let `parseBlueprintPhases()` carry the field with a small parser update. `.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/tests/test-browser-packs-phase-field.ts`

Codex does not recommend that as the primary plan because it hides a blueprint-level allowlist inside phase execution entries, makes the ordering rule less visible to the operator-facing selection flow, and weakens the Phase Contracts-style habit of naming cross-phase relationships by phase name. The top-level list is still a small additive schema change, but it better represents "this blueprint permits these extensions after this phase" as a blueprint contract.

# Checklist

- [ ] Add optional top-level `extension_points:` to `.claude/schemas/blueprint.schema.yaml`.
- [ ] Define `extension_points[].after_phase` as a required string naming an existing blueprint phase.
- [ ] Define `extension_points[].extension_ids` as a required array of extension ids, with the kebab-case id expectation documented in the description.
- [ ] Keep the schema descriptions explicit that `framework:verify` owns id pattern enforcement, registry resolution, duplicate boundary detection, and `after_phase` existence checks.
- [ ] Avoid editing any production blueprint frontmatter in this leaf.
- [ ] Add a fenced worked example to `.claude/workspaces/global/blueprints/_template.md` using `extension_points`, `after_phase`, and `extension_ids`.
- [ ] Document that selected extensions at the same attach boundary compose in `extension_ids` order.
- [ ] Document that `after_phase` may name the final phase and that before-first attachment is out of scope for this contract.
- [ ] Ensure the new schema/template text uses "extension" only and does not introduce "plugin" wording.
- [ ] Verify existing blueprints remain valid unchanged with the current validation lane after the schema/template edit.

## Rebuttal Addendum

Claude's position strongly confirms the important architectural choice: attach points belong at blueprint level, not inside individual phase entries, and declaration order should govern same-boundary insertion when multiple selected extensions attach there. Codex agrees with that shared direction because extension selection is an auditable blueprint allowlist and Phase Contracts already use phase names as the cross-phase reference vocabulary. `.claude/workspaces/global/blueprints/_template.md`; `.claude/docs/concepts.md`; `.claude/workflow/scripts/contracts-verify.ts`

The main disagreement is field naming. Claude proposes `{ after, offers }`; Codex still recommends `{ after_phase, extension_ids }`. `after_phase` is more explicit about the reference target and matches the live verifier habit of checking phase-name references against the blueprint's `phases` array, while `after` is terse enough to need surrounding prose every time it appears. `.claude/workflow/scripts/contracts-verify.ts`; `.claude/schemas/blueprint.schema.yaml`

`extension_ids` is likewise clearer than `offers` for a machine contract. "Offers" describes the operator-facing selection experience, but this leaf is defining the stored allowlist surface that later leaves consume. The existing schema descriptions already use direct structural names such as `browser_packs`, `subroutines`, and `invokes_blueprint`, and they describe registry or call-target semantics in prose rather than hiding them behind UI language. `.claude/schemas/blueprint.schema.yaml`; `.claude/docs/browser-packs.md`

Codex would therefore merge Claude's strongest points into the final plan while keeping Codex's names: top-level `extension_points`, item-level `after_phase`, item-level `extension_ids`, declaration-order insertion, and verification-owned id/phase resolution. That is the smallest synthesis that preserves Claude's blueprint-level model without making the eventual runtime readers translate vague field names back into the contract terms the rest of the framework already uses.

### Rebuttal Of Rebuttal

Claude's rebuttal usefully narrows the debate. Codex accepts the added precision that `framework:verify` should reject empty `extension_ids`, that duplicate `after_phase` entries need verifier-owned rejection, and that `04p-selection-flow` plus `05p-walk-composition` must read full blueprint frontmatter instead of relying on `parseBlueprintPhases()`. The validator only performs shallow `item_fields` checks and `parseBlueprintPhases()` only carries phase-item fields, so those are real downstream contract notes rather than style preferences. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/infrastructure/phase-actor.ts`

The remaining disagreement is still the boundary key. Claude argues for `after:` by analogy to `parallel-with` and Phase Contracts' bare phase names, but those examples do not quite transfer. `parallel-with` lives inside a phase item, where the surrounding `phases:` entry supplies the phase context; `extension_points` is top-level, so each item needs to say what namespace its reference belongs to without leaning on local phase-entry context. `.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/infrastructure/phase-actor.ts`

Phase Contracts also favor role-explicit columns rather than terse relation words: `produced_by`, `consumed_by`, and `blocks_at_target` are checked against the phase-name set by `contracts-verify.ts`. `after_phase` follows that pattern better than `after` because it names both the relationship and the referenced namespace in the stored contract. `.claude/workspaces/global/blueprints/_template.md`; `.claude/workflow/scripts/contracts-verify.ts`

So Codex's second-round position is: adopt Claude's concessions and extra verifier requirements, but keep `after_phase`. The final synthesis should not treat this as a large architectural fork; it is a readability and downstream-parser precision choice, and the host-codebase evidence still slightly favors the explicit key.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Codex independent planning position written from `planning/plan.md` and grounded live blueprint/schema surfaces.
- 2026-06-13: Codex rebuttal addendum written against Claude's independent planning position.
- 2026-06-13: Codex rebuttal-of-rebuttal addendum written against Claude's rebuttal addendum after explicit operator request.
