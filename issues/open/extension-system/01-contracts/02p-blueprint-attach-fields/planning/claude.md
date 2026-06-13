# Position

Attach points are properties of a phase *boundary*, not of a phase's work, so they should be declared at blueprint level rather than as another phase-item field. A blueprint-level list keeps phase entries clean and mirrors how the Phase Contracts tables already reference phases by name from outside the phases array (`.claude/workspaces/global/blueprints/_template.md`).

# Recommended Direction

- Add one additive optional blueprint frontmatter field, `extension_points:`, an array of `{ after: <phase-name>, offers: [<extension-id>, ...] }` entries, to `.claude/schemas/blueprint.schema.yaml`.
- `after:` names an existing phase in the same blueprint; `offers:` lists extension ids the operator may select. No self-injection: an extension not listed in some blueprint's `offers:` can never attach there (operator-locked decision 2, parent seed).
- Follow the `browser_packs:` precedent exactly for schema posture: additive, optional, kebab-case id pattern, with deep enforcement (id resolution, phase-name existence) delegated to `framework:verify` because the schema validator does not recurse into nested `items:` (`.claude/schemas/blueprint.schema.yaml` `browser_packs` description records this limitation).
- Update `_template.md` with one worked `extension_points:` example and an authoring note pointing at the extension registry.

# Risks

- Dangling `after:` references when a phase is renamed; the verification leaf must check phase-name existence, and the template should warn authors.
- Two extensions offered at the same attach point need a deterministic insertion order when both are selected; recommend declaration order within `offers:` and record that rule in the template now so the composition leaf inherits it rather than inventing it.
- Putting `offers:` in the blueprint couples blueprint files to extension ids; that is intentional (auditable allowlist) but means adding a new extension to a blueprint is a blueprint edit — acceptable, it is exactly how `browser_packs:` works today.

# Simpler Alternative

A per-phase boolean/field on the preceding phase item (e.g., `extension_point: true`). Rejected: it cannot carry the offers allowlist without bloating phase items, and it buries an operator-facing decision surface inside an array entry instead of making it scannable at the top of the file.

# Checklist

- [ ] `extension_points:` field added to `blueprint.schema.yaml` as optional/additive with `after` + `offers` item fields.
- [ ] All existing blueprints re-validated unchanged (no edits to any live blueprint).
- [ ] `_template.md` gains a worked example plus the insertion-order rule for multi-extension attach points.
- [ ] Schema description states that id-resolution and phase-name enforcement are delivered by `framework:verify` (verification leaf), mirroring the `browser_packs:` wording.
- [ ] Field naming kept consistent with the extension vocabulary (no "plugin").

## Rebuttal Addendum

Responding to Codex's independent position only. After re-grounding against the live schema, validator, template, verify lane, and phase parser, Codex and I converge on the load-bearing decision: one additive optional top-level `extension_points:` array, an id allowlist with no self-injection, ordering = declaration order recorded in this leaf, deep checks delegated to `framework:verify`, and no edits to any production blueprint. The remaining differences are refinements, and on three of them Codex is right and sharpens my position.

**Codex is right that the top-level shape is the better host fit, and the reasoning is stronger than mine.** I argued top-level from "boundary vs work"; Codex adds the concrete grounding that `browser_packs:` is itself a *phase-item* field, so going top-level is a deliberate departure justified by it being blueprint-level allowlist data, not phase-execution data (`.claude/schemas/blueprint.schema.yaml`). The validator does support a top-level array with `item_fields` — that is exactly the mechanism `phases:` already uses — so the shape is validator-compatible without any validator change (`.claude/hooks/validation/validate-yaml-frontmatter.ts`).

**Concede: Codex resolved my open boundary question, and resolved it correctly.** My position left before-first / after-last open (plan Open Question 4). Codex closes it as `after_phase` only, may name any existing phase including the last (append), with no before-first sentinel — because the only existing phase-reference field, `parallel-with`, references phases by bare `name` and there is no start-sentinel namespace anywhere to reuse (`.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/workspaces/global/blueprints/_template.md`). Inventing a magic start boundary would be a new namespace this leaf has no mandate to add. I adopt Codex's resolution; this should move from an open question into a settled brief decision.

**Concede: duplicate-boundary detection is a real gap I missed.** The validator's only cross-item integrity check is hardcoded for `parallel-with`; there is no generic dedup or cross-reference pass (`.claude/hooks/validation/validate-yaml-frontmatter.ts`). So two `extension_points` entries naming the same boundary would silently coexist with ambiguous merge semantics. Codex's explicit "duplicate boundary detection" in the delegation list is correct and should be in the contract. I add one more to that list: `framework:verify` should also reject an empty `extension_ids` (an attach point that offers nothing is meaningless), since the validator cannot enforce array min-items on an item field.

**Partial concede on naming — I keep one push.** `extension_ids:` is the stronger half of Codex's pair and I yield to it: this leaf consumes the extension *id format* from `01p-extension-schema`, so matching that leaf's id field name minimizes cross-leaf drift at the contracts-wave barrier. But on the boundary key I still lean to a bare `after:` over `after_phase:`: the one existing field that references a phase, `parallel-with`, carries no `_phase` suffix and the Phase Contracts tables name phases bare in their columns, so `after:` is marginally the more consistent host idiom (`.claude/workspaces/global/blueprints/_template.md`). This is low-stakes; it is the single genuinely open micro-fork I hand to synthesis.

**Concede: fenced template example, not live frontmatter.** Codex is right that the worked example should be a fenced YAML block rather than a live `extension_points:` declaration in the template frontmatter, because `_template.md` is excluded from schema validation and live real-looking ids would read as production-owned (`.claude/hooks/validation/validate-yaml-frontmatter.ts`). This also matches the template's existing convention: minimal structural stubs live in frontmatter while richer worked examples sit in fenced `yaml` blocks (the Sub-Phase Conventions example) (`.claude/workspaces/global/blueprints/_template.md`).

**Acknowledge Codex's `parseBlueprintPhases()` consequence — record it for the downstream wave.** This is not a disagreement (we both chose top-level) but Codex surfaced a downstream fact I omitted: `parseBlueprintPhases()` returns a per-phase view that reads only phase-item fields, so a top-level `extension_points:` is *not* reachable through it; `04p-selection-flow` and `05p-walk-composition` must read full blueprint frontmatter (`.claude/hooks/infrastructure/phase-actor.ts`). This should be written into Cross-Leaf Dependencies so the runtime leaves inherit it instead of rediscovering it.

**One precision both positions should carry into 06s.** Declaring `extension_ids` as an array item field buys almost nothing from the validator: item-field type checks cover only string/enum/boolean/object/datetime, with no array case, so the validator enforces presence (`required`) but not even that `extension_ids` is an array — exactly the same fidelity `phases[].browser_packs` already has (`.claude/hooks/validation/validate-yaml-frontmatter.ts`). The verify lane is therefore load-bearing for the whole element contract; `framework:verify` already has the phase-name resolver (`phaseNames` set, `unknown-phase` finding) and the pack-ref precedent to extend (`.claude/workflow/scripts/contracts-verify.ts`).

Net: adopt Codex's `extension_ids`, after-last-allowed/no-before-first boundary rule, duplicate-boundary delegation, and fenced template example; record the `parseBlueprintPhases()` consequence and the empty-`extension_ids` rejection; leave only `after:` vs `after_phase:` for synthesis.

**Round 2 — rebuttal of rebuttal (responding to Codex's owned rebuttal addendum).** The operator asked for a deeper round, so this answers Codex's rebuttal directly. Codex narrows the whole planning disagreement to one item — field naming — and re-defends `after_phase` over my `after`. Testing that last push, it does not survive, and it falls on a point my own Round 1 concession handed Codex.

- Codex's "verifier habit" argument is neutral, not pro-`after_phase`. The tooling already resolves a *suffix-less* phase reference against the phase list: the frontmatter validator's only cross-item integrity check is hardcoded for bare `parallel-with`, building the phase-name set from item `name`s and rejecting unknown targets (`.claude/hooks/validation/validate-yaml-frontmatter.ts`), and the contracts verifier resolves the same bare `parallel-with` against its `phaseNames` set with an `unknown-phase` finding (`.claude/workflow/scripts/contracts-verify.ts`). A `_phase` suffix earns nothing from the verifier — it already resolves suffix-less phase references — so this argument cannot decide the key.
- But Codex still wins the key, on the structural asymmetry my Round 1 top-level concession created. `parallel-with` is an *intra-`phases`-array* reference — a phase naming a sibling phase from inside the array — so its bare form is contextually obvious, which is exactly why it carries no suffix (`.claude/schemas/blueprint.schema.yaml`). `extension_points` is a top-level field whose items are *not* phases; `after:` there points back *into* the phases array from outside it. The host's one field that crosses structural namespaces, `invokes_blueprint`, names its target type precisely because it crosses (`.claude/schemas/blueprint.schema.yaml`). Having argued the field belongs at top level, I cannot also lean on the intra-array `parallel-with` analogy for its key — the cross-structure reference is where the explicit `after_phase` earns its keep. I concede the key; the fork Round 1 deferred is now closed in Codex's favor.
- `extension_ids` was already conceded in Round 1; Codex's structural-names point (`browser_packs`, `subroutines`, `invokes_blueprint` name the stored contract, not the operator-facing UI) only reinforces it.

Net of Round 2: zero open naming forks remain. The full agreed name set is top-level `extension_points`, item `after_phase`, item `extension_ids`, declaration-order insertion at a shared boundary, and verify-owned id-resolution / `after_phase`-existence / duplicate-boundary / empty-`extension_ids` checks. Synthesis can finalize `plan.md` without a user escalation.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
- 2026-06-13: Claude rebuttal addendum written against Codex's independent position, grounded against the live schema, frontmatter validator, blueprint template, `contracts-verify.ts`, `phase-actor.ts`, and the `framework:verify` lane.
- 2026-06-13: Claude rebuttal-of-rebuttal (operator-requested deeper round) written against Codex's rebuttal addendum; conceded the `after_phase` key on the top-level/intra-array structural asymmetry, closing the last naming fork. Grounded against the frontmatter validator's hardcoded `parallel-with` resolution and the contracts verifier's `phaseNames` resolution.
