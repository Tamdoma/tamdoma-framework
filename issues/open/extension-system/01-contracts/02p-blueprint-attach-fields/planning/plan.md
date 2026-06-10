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

- the new fields are optional; blueprints without them validate exactly as before,
- each attach declaration binds a set of allowed extension ids to a named phase boundary in the same blueprint,
- the declaration is an allowlist: only listed ids may ever attach there (no self-injection, no auto-discovery),
- deep enforcement (id resolution against the registry, phase-name existence) is delegated to `framework:verify` per the documented `blueprint.schema.yaml` limitation that the validator does not recurse into nested `items:`.

## Scope Of The Leaf

- Additive optional fields in `.claude/schemas/blueprint.schema.yaml`, following the schema posture `browser_packs:` already established (optional, additive, kebab-case ids, enforcement-delegation note in the field description).
- Authoring guidance in `.claude/workspaces/global/blueprints/_template.md`: one worked example of an attach declaration plus the authoring notes a blueprint author needs (where ids come from, what happens when two extensions are offered at the same point).
- The exact field names and nesting shape are settled in leaf planning, not pre-decided here.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 2: registry residency; blueprints declare attach points by id; no self-injection, no auto-discovery.
- Decision 6: selection is up-front at blueprint selection with pre-attach-point add/remove - the attach declaration is what makes "the attach point" a well-defined boundary for that gate.
- Decision 8: id resolution and phase-name existence are enforced by blocking `framework:verify` checks, not by the schema validator.
- Decision 11: concept name is **extension**; "plugin" is reserved.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the extension id format the attach declarations reference. (Files-disjoint: this leaf only needs the id *format* documented there, not the schema file itself; if the leaves land in either order the id pattern must be reconciled at the contracts-wave barrier.)
- Provides to `04p-selection-flow`: the field the up-front ask iterates over.
- Provides to `05p-walk-composition`: the attach-point boundary the composition rule splices at.
- Provides to `06s-verify-gates`: the field whose ids check (a) resolves and whose phase references check (a) validates.

## Recommended Direction

Additive optional fields binding blueprint-level allowed-extension declarations to named attach-point phase boundaries, never self-injection, with the exact field names settled in leaf planning.

## Open Questions For Planning

Consultants must resolve these in their positions; they are deliberately unsettled in this brief:

1. Field placement: blueprint-level list (attach declarations as a top-level frontmatter field referencing phases by name) versus per-phase-item field (a marker on the phase entry the extension attaches after)? The answer must argue from how `browser_packs:` and the Phase Contracts tables already reference phases.
2. Field naming: names that read naturally next to `phases:` and `browser_packs:` and keep the extension vocabulary.
3. Multi-extension ordering: when one attach point offers several extensions and the operator selects more than one, what deterministic insertion order does the declaration imply, and is that rule recorded here (so 05p inherits it) or deferred to 05p entirely?
4. Whether an attach declaration may name the boundary *before* the first phase or *after* the last phase, or only interior boundaries.

## Acceptance Criteria

- [ ] `blueprint.schema.yaml` accepts blueprints with and without the new fields.
- [ ] Every existing blueprint in the repo validates unchanged - proven by running the existing validation lane over the live blueprint set with zero edits.
- [ ] The new field descriptions state that id resolution and phase-name existence are enforced by `framework:verify`, mirroring the `browser_packs:` delegation wording.
- [ ] `_template.md` documents the authoring shape with one worked example, including the multi-extension ordering rule (or an explicit pointer to where 05p will define it).
- [ ] No existing blueprint file is edited.
- [ ] The word "plugin" appears nowhere in the new fields, descriptions, or template guidance.

## Constraints And Exclusions

No id-resolution enforcement here (the verification leaf owns it) and no orchestrator composition behavior. No existing blueprint edits - the fixture blueprint that actually uses these fields belongs to `07s-fixture-extension`. Divergent-branch choice semantics are out of scope; the declaration shape only needs to not preclude them (parent seed decision 1).

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/docs/browser-packs.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
