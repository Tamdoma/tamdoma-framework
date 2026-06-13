# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `01-contracts`
Issue root: `issues/open/extension-system/01-contracts/02p-blueprint-attach-fields/`
Execution mode: parallel (files-disjoint with `01p-extension-schema` and `03p-state-selection-fields`)

## User Intent Snapshot

Requested change: Add additive blueprint frontmatter fields declaring extension points - where extensions may attach in the phase walk and which extension ids a blueprint allows there.

Outcome sought: A blueprint declares attach points by extension id following the `browser_packs:` additive-field precedent, making the allowlist auditable in the blueprint file itself, while every existing blueprint stays valid completely unchanged.

Why this matters now: Attach declarations are the blueprint half of the contract wave; the runtime selection flow (04p) reads these fields to know what to offer the operator, and walk composition (05p) reads them to know where selected extension phases splice in. Both runtime leaves are barrier-blocked on this contract.

Constraints and exclusions: No edits to any existing blueprint; no id-resolution enforcement (the verification leaf owns it); no orchestrator composition behavior; no self-injection (an extension can never attach to a blueprint that does not list it - operator-locked decision 2).

Decision trigger: The operator locked "blueprints declare attach points by id" during the 2026-06-10 grill, explicitly rejecting auto-discovery and extension self-injection; the schema fields must exist before the runtime wave's barrier lifts.

## Observed Symptom

Blueprints are strictly linear frontmatter `phases:` arrays with no conditional or attach construct, so a blueprint has no way to declare that an optional capability may attach after a given phase. Offering an optional capability today means authoring a second near-duplicate blueprint.

## Expected Behavior

A blueprint declares attach points by extension id following the `browser_packs:` additive-field precedent:

- the new field is optional; blueprints without it validate exactly as before,
- each attach declaration binds a set of allowed extension ids to a named phase boundary in the same blueprint,
- the declaration is an allowlist: only listed ids may ever attach there (no self-injection, no auto-discovery),
- deep enforcement (id resolution against the registry, phase-name existence, duplicate-boundary, empty-list) is delegated to `framework:verify` per the documented `blueprint.schema.yaml` limitation that the validator does not recurse into nested `items:`.

## Scope Of The Leaf

- Additive optional field in `.claude/schemas/blueprint.schema.yaml`, following the schema posture `browser_packs:` already established (optional, additive, kebab-case ids, enforcement-delegation note in the field description).
- Authoring guidance in `.claude/workspaces/global/blueprints/_template.md`: one worked fenced-YAML example of an attach declaration plus the authoring notes a blueprint author needs (where ids come from, what happens when two extensions are offered at the same point).
- Field names and nesting shape are settled in this brief's `## Decision`; they are no longer open.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 2: registry residency; blueprints declare attach points by id; no self-injection, no auto-discovery.
- Decision 6: selection is up-front at blueprint selection with pre-attach-point add/remove - the attach declaration is what makes "the attach point" a well-defined boundary for that gate.
- Decision 8: id resolution and phase-name existence are enforced by blocking `framework:verify` checks, not by the schema validator.
- Decision 11: concept name is **extension**; "plugin" is reserved.

## Findings

Grounding pass across the planning phase established the host-codebase facts the decision rests on:

- The blueprint schema already supports a top-level array with `item_fields` - that is the exact mechanism `phases:` uses - so a new top-level array field needs no validator change (`.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`).
- `browser_packs:` is a *phase-item* array field whose description delegates pack-id resolution to `framework:verify` because the validator does not recurse into nested `items:` (`.claude/schemas/blueprint.schema.yaml`). Going top-level is therefore a deliberate departure justified by attach data being blueprint-level allowlist data, not phase-execution data.
- The validator's item-field type checks cover string/enum/boolean/object/datetime only - there is no array case - and its single cross-item integrity pass is hardcoded for `parallel-with` (builds the phase-name set from item `name`s and rejects unknown targets). There is no generic dedup, array-min-items, or cross-reference pass (`.claude/hooks/validation/validate-yaml-frontmatter.ts:325-352`). So a top-level `extension_points` array gets presence-only validation; every deeper guarantee is `framework:verify` territory.
- `framework:verify` already owns the phase-reference resolver: it builds `phaseNames` from `phases[].name` and emits `unknown-phase` findings for unresolved references, including bare `parallel-with` (`.claude/workflow/scripts/contracts-verify.ts:551,685-705,854`). The `after_phase` existence and duplicate-boundary checks extend this existing resolver rather than inventing a new one.
- `parseBlueprintPhases()` returns a per-phase view that reads only phase-item fields, so a top-level `extension_points:` is not reachable through it; the runtime leaves that consume attach data must read full blueprint frontmatter (`.claude/hooks/infrastructure/phase-actor.ts`).
- `_template.md` is excluded from schema validation and already follows the convention that minimal structural stubs live in frontmatter while richer worked examples sit in fenced `yaml` blocks (`.claude/workspaces/global/blueprints/_template.md`).

## Judge Synthesis

Both consultants converged on the load-bearing architecture: one additive optional **top-level** `extension_points:` array, an id allowlist with no self-injection, declaration-order insertion at a shared boundary, deep checks delegated to `framework:verify`, and no edits to any production blueprint. The disagreements were refinements, resolved here on host-codebase evidence rather than authorship:

- **Field placement (top-level vs per-phase-item).** Both landed on top-level. The stronger grounding is Codex's: `browser_packs:` is itself a phase-item field, so going top-level is a justified departure because attach data is a blueprint-level allowlist, not phase-execution data. Claude's "boundary vs work" framing reaches the same place. **Top-level wins.**
- **Boundary key (`after` vs `after_phase`).** Settled to `after_phase` after the operator-requested deeper round. The "verifier habit" argument is neutral - the verifier already resolves *suffix-less* phase references (`parallel-with`) against `phaseNames`, so a suffix earns nothing there. But `after_phase` still wins on structural asymmetry: `parallel-with` is an intra-`phases`-array reference (a phase naming a sibling from inside the array), so its bare form is contextually obvious; `extension_points` is a top-level field whose items are not phases and whose reference points back *into* the phases array from outside. The host's one cross-namespace reference, `invokes_blueprint`, names its target type precisely because it crosses. The explicit key earns its keep at the cross-structure boundary. **`after_phase` wins.**
- **Allowlist key (`offers` vs `extension_ids`).** Settled to `extension_ids`. This leaf defines the stored machine contract that later leaves consume, and the existing schema names the stored thing directly (`browser_packs`, `subroutines`, `invokes_blueprint`) rather than the operator-facing UI verb. It also matches the id field this leaf consumes from `01p-extension-schema`, minimizing cross-leaf drift at the contracts barrier. **`extension_ids` wins.**
- **Multi-extension ordering.** Recorded here, not deferred: when the operator selects several extensions at one boundary, they splice in `extension_ids` declaration order. This hands `05p-walk-composition` one inherited deterministic rule and keeps selection from inventing a second ordering surface.
- **Boundary range.** `after_phase` may name any existing phase including the last (append); no before-first sentinel in this contract wave. There is no existing start-anchor namespace to reuse, and inventing a magic start boundary is out of this leaf's mandate.
- **Verifier scope.** Both positions agreed the verify lane is load-bearing. The delegated check set is: id pattern + registry resolution, `after_phase` existence, duplicate `after_phase` (duplicate-boundary) rejection, and empty `extension_ids` rejection.

## Decision

Add one additive optional **top-level** blueprint frontmatter field, `extension_points:`, to `.claude/schemas/blueprint.schema.yaml`, shaped as an array of items with two required fields:

```yaml
extension_points:                        # optional; blueprints without it validate unchanged
  - after_phase: content-writing-execution   # required string; names any existing phase, incl. the last
    extension_ids:                           # required array of kebab-case extension ids
      - local-reputation-pack
      - faq-expansion
```

- **Schema posture** mirrors `browser_packs:` exactly: optional, additive, the nested `extension_ids` items carry the kebab-case id pattern `^[a-z][a-z0-9-]*$`, and the field description states that id resolution, `after_phase` existence, duplicate-boundary detection, and empty-`extension_ids` rejection are delivered by `bun run framework:verify`, not the YAML validator.
- **Boundary rule:** `after_phase` is the only boundary key; it may name any existing phase including the last (append semantics defined later by `05p`); no before-first attach point in this contract wave.
- **Ordering rule:** selected extensions at one boundary compose in `extension_ids` declaration order; this rule is recorded here so `05p-walk-composition` inherits it.
- **No self-injection / no auto-discovery:** an extension id absent from a blueprint's `extension_ids` can never attach there (operator-locked decision 2).
- **Template:** `_template.md` gets one fenced-YAML worked example (not a live frontmatter declaration, so fake ids never read as production-owned) plus authoring notes covering where ids come from and the declaration-order rule.
- **No production blueprint is edited;** the fixture blueprint that actually uses the field belongs to `07s-fixture-extension`.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the extension id format the `extension_ids` lists reference. (Files-disjoint: this leaf only needs the id *format*, not the schema file itself; if the leaves land in either order the id pattern must be reconciled at the contracts-wave barrier.)
- Provides to `04p-selection-flow`: the field the up-front ask iterates over. **Note:** `extension_points` is top-level, so it is not reachable via `parseBlueprintPhases()`; `04p` must read full blueprint frontmatter (`.claude/hooks/infrastructure/phase-actor.ts`).
- Provides to `05p-walk-composition`: the `after_phase` boundary the composition rule splices at, plus the inherited `extension_ids` declaration-order rule. `05p` must also read full blueprint frontmatter, not the per-phase view, and must define append semantics when `after_phase` names the final phase.
- Provides to `06s-verify-gates`: the field whose checks it owns - id pattern + registry resolution, `after_phase` existence (extends the existing `phaseNames`/`unknown-phase` resolver), duplicate `after_phase` rejection, and empty `extension_ids` rejection.

## Recommended Direction

Implement as a schema-and-template contract update only: add the optional top-level `extension_points:` array with `after_phase` + `extension_ids` item fields and a delegation-note description to `blueprint.schema.yaml`, then document the authoring shape, ordering rule, and boundary rule with one fenced worked example in `_template.md`. Everything load-bearing beyond presence is enforced by `framework:verify` in `06s`.

## Resolved Planning Questions

The four questions this brief opened are now settled (see `## Judge Synthesis` for the reasoning):

1. Field placement -> **top-level** `extension_points:` array.
2. Field naming -> **`after_phase`** (boundary key) and **`extension_ids`** (allowlist key).
3. Multi-extension ordering -> **`extension_ids` declaration order**, recorded here for `05p` to inherit.
4. Boundary range -> **`after_phase` may name any existing phase including the last; no before-first sentinel.**

## Detailed Checklist

### Schema (`.claude/schemas/blueprint.schema.yaml`)

- [ ] Add top-level `extension_points:` under `fields:` as `type: array`, `required: false`, `min_items` omitted (presence-only; an absent field stays valid).
- [ ] Give it `item_fields.after_phase`: `type: string`, required, description naming it as a reference to an existing phase in the same blueprint.
- [ ] Give it `item_fields.extension_ids`: `type: array`, required, with `items.type: string` and `items.pattern: "^[a-z][a-z0-9-]*$"` (kebab-case id pattern, mirroring `browser_packs`).
- [ ] Write the field description to delegate to `framework:verify`: id resolution/registry, `after_phase` existence, duplicate `after_phase`, and empty `extension_ids` - mirroring the `browser_packs:` delegation wording, and noting the validator does not recurse into nested `items:`.
- [ ] Use "extension" vocabulary only; the word "plugin" must not appear.

### Template (`.claude/workspaces/global/blueprints/_template.md`)

- [ ] Add one fenced ```yaml worked `extension_points:` example (not live template frontmatter).
- [ ] Document the declaration-order rule for multiple extensions at one boundary.
- [ ] Document that `after_phase` may name the final phase (append) and that before-first attachment is out of scope for this wave.
- [ ] Add an authoring note pointing at where extension ids come from (the registry / `01p` id format).

### Verification (proof, not new enforcement code here)

- [ ] Run the existing validation lane over the live blueprint set and confirm zero edits are required and every blueprint still validates.
- [ ] Confirm a blueprint *with* a well-formed `extension_points:` validates, and that the validator enforces presence of `after_phase` and `extension_ids` but (by design) not their deep correctness.
- [ ] Record that deep correctness is exercised by `06s-verify-gates`, not this leaf.

### Preservation constraints

- [ ] No existing blueprint file is edited.
- [ ] No change to `phases:`, `browser_packs:`, `subroutines:`, or any other existing field.
- [ ] No validator code change (the top-level-array mechanism already exists).

## Acceptance Criteria

- [ ] `blueprint.schema.yaml` accepts blueprints with and without `extension_points:`.
- [ ] Every existing blueprint in the repo validates unchanged - proven by running the existing validation lane over the live blueprint set with zero edits.
- [ ] `extension_points[].after_phase` is a required string and `extension_points[].extension_ids` is a required array carrying the kebab-case id pattern on its items.
- [ ] The field description states that id resolution, `after_phase` existence, duplicate-boundary detection, and empty-`extension_ids` rejection are enforced by `framework:verify`, mirroring the `browser_packs:` delegation wording.
- [ ] `_template.md` documents the authoring shape with one fenced worked example, the `extension_ids` declaration-order rule, and the after-last/no-before-first boundary rule.
- [ ] No existing blueprint file is edited.
- [ ] The word "plugin" appears nowhere in the new field, descriptions, or template guidance.

## Constraints And Exclusions

No id-resolution enforcement here (the verification leaf owns it) and no orchestrator composition behavior. No existing blueprint edits - the fixture blueprint that actually uses these fields belongs to `07s-fixture-extension`. Divergent-branch choice semantics are out of scope; the declaration shape only needs to not preclude them (parent seed decision 1). Append semantics for `after_phase` on the final phase are named here but defined by `05p-walk-composition`.

## Done Means

`blueprint.schema.yaml` carries an optional top-level `extension_points:` array with `after_phase` + `extension_ids` item fields and a verify-delegation description, `_template.md` documents the authoring shape with a fenced example and the ordering + boundary rules, every existing blueprint still validates unchanged, and the runtime/verify leaves have an unambiguous, named contract to consume.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/infrastructure/phase-actor.ts`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/docs/browser-packs.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed. The validator's presence-only fidelity for array item fields and its single hardcoded `parallel-with` cross-item check are a documented limitation already accepted by the `browser_packs:` precedent, not a doc-versus-code mismatch; the deep checks ride on `framework:verify` exactly as the schema description states.

## Addendum Log

- 2026-06-10: Leaf materialized from parent seed `issues/open/extension-system.md`.
- 2026-06-13: Planning synthesis written. Resolved all four open questions on host-codebase evidence: top-level `extension_points:`, item `after_phase`, item `extension_ids`, `extension_ids` declaration-order insertion, after-last-allowed/no-before-first boundary, and the `framework:verify` delegated check set (id resolution, `after_phase` existence, duplicate-boundary, empty-`extension_ids`). Confirmed against `validate-yaml-frontmatter.ts:325-352` and `contracts-verify.ts:551,685-705,854`.
