# Seeded Issue

## User Intent Snapshot

**Requested change:** When a satellite-network foundation config schema advances its `_schema_version` const (here: the model pivot that removed the `fake_business` site type and introduced `partner_business` with a mandatory, operator-supplied `entity_intake` block), the framework must either migrate the live workspace network-config consumers forward or detect the version/body mismatch at the boundary where the schema changed — not leave it latent until an arbitrary downstream phase happens to validate.

**Outcome sought:** A running network whose config was authored against an older model is never carried silently across a schema pivot. Either a migration brings it forward, or a deterministic gate flags the non-conformance at the moment the schema advances, so the operator learns about it as a migration decision rather than as a late-phase HALT.

**Why this matters now:** A completed 10-site network (built and audited green end to end) reached its pre-approval observability phase and the status-report preflight HALTed on `INVALID_NETWORK_CONFIG`. The config carries `_schema_version: "0.5.0"` (matching the schema const) while its body still uses the retired `fake_business` taxonomy the network was actually built on. The schema had pivoted the site-type model days after the network's foundation-init, and nothing reconciled the live config in between.

## Observed Symptom

The pre-approval status-report preflight validated the live network config against the current foundation schema and failed hard: `strategy.site_type_distribution` must have required property `partner_business` and must not have additional properties (it has `fake_business`); and multiple `sites[].site_type` values (`fake_business`) are not in the schema's enum (`partner_business | info_or_blog | review_or_comparison | local_qa`). The config's own `_schema_version` equals the schema's `const`, asserting conformance the body does not have. The failure appeared for the first time at a late, read-only observability phase — every prior producing/consuming phase had proceeded without surfacing it.

## Expected Behavior

A config whose `_schema_version` matches the schema `const` should structurally conform to that schema, and the framework should guarantee that invariant at the boundary where the schema version advances. When a foundation schema bumps its version const in a way that renames or removes enum values or adds required sub-objects, the update flow should either (a) run a migration that brings every live workspace network-config forward and re-stamps it, or (b) block with an explicit reconciliation instruction naming each non-conforming live config. A stamped-but-non-conforming config should be impossible to carry silently.

## Violated Intent

- `_schema_version` is meant to signal "this config conforms to that schema version, or it needs migration." Here it equals the const while the body violates the schema, so the field asserts a conformance that is false and no check contradicts it.
- The framework's update-reconciliation contract is meant to keep live runtime state consistent with structural framework changes (renamed skills, renumbered phases, changed schemas). A foundation config-schema model pivot is exactly such a structural change, yet the live network-config consumer was not in the reconciliation surface.
- The mismatch is meant to be a migration decision surfaced when the schema changes; instead it became a latent defect that surfaced arbitrarily far downstream, at an observability phase unrelated to the taxonomy.

## Why This Is Systemic

The defect is in a shared contract, not one config. Any workspace whose network config predates a foundation-schema version bump reproduces it by construction: the config keeps whatever `_schema_version` it was last stamped with, the schema const moves, and there is no migration or boundary gate that couples the two. Because the config is git-ignored runtime state, version control cannot surface the drift either. The blast radius is every phase that reads the config after the pivot; the first one that validates against the current schema HALTs, and which phase that is depends on incidental validation coverage rather than on the change itself. The recurrence comes from the missing migration/detection coupling, not from operator action.

## Broken Systemic Contract

Two coupled promises are broken. First, `_schema_version` promises "matches const ⇒ conforms," but the system permits a stamped-conforming version over a non-conforming body with no detection. Second, the framework-update reconciliation promises that a structural framework change reconciles live runtime state or blocks with an explicit instruction; a foundation config-schema model pivot changed required keys and enum membership without migrating or flagging the live network-config consumers, so a completed network silently fell out of conformance and only a downstream HALT revealed it.

## Scope Of The Problem

In scope (systemic): the coupling between a foundation config-schema version bump and the live network-config consumers — a migration path and/or a deterministic boundary gate that guarantees `_schema_version == const ⇒ structural conformance`, and that a schema pivot either migrates existing live configs or blocks with a per-config reconciliation instruction.

Out of scope: authoring real `entity_intake` identity data for any specific network (an operator data decision, never framework-fabricated); the specific `fake_business → partner_business` semantic redesign itself (a product decision); the downstream operator-design-system bootstrap gap the same run also hit (tracked separately); any change to how the status-report skill renders once its inputs are valid.

## Recommended Direction

- Add a migration step to the framework-update flow that, on a foundation config-schema version bump, walks every live workspace network-config, applies the declared field/enum migration (or halts on a field that cannot be mechanically migrated, such as newly-required operator-supplied data), and re-stamps `_schema_version` only after the body conforms.
- Where a bump introduces a required operator-supplied object (for example `entity_intake`) that the framework must not fabricate, the migration halts that config with an explicit instruction that names the missing operator data, rather than leaving a stamped-but-invalid config.
- Add a cheap boundary assertion: whenever a config is loaded, if `_schema_version` equals the current const, it must validate against the current schema; a stamped-but-invalid config is a hard, early error naming the version/body divergence — not a late per-phase surprise.

## Acceptance Criteria

- A foundation config-schema version bump that renames/removes an enum value or adds a required sub-object cannot leave an existing live network-config both stamped at the new version and structurally invalid.
- The framework-update flow either migrates each live network-config forward (re-stamping only after conformance) or halts with an instruction that names each non-conforming config and the specific fields at issue.
- Loading a config whose `_schema_version` equals the current const but whose body fails validation produces a hard, early error identifying the divergence, at the config-load boundary rather than at an incidental downstream phase.
- A required operator-supplied field introduced by a bump is never auto-populated by the framework; the migration halts and requests it.

## Constraints And Exclusions

- Do not fabricate operator-supplied identity data to force a migration through; halt and request it.
- Do not weaken the downstream schema validation to accept legacy bodies; the fix is migration/detection at the version boundary, not permissiveness at the consumer.
- Do not couple this to the specific `fake_business`/`partner_business` product decision beyond using it as the triggering example.

## Sanitized Evidence Summary

A completed satellite network's pre-approval observability phase HALTed because the live network config carried a `_schema_version` equal to the current schema const while its body used a site-type taxonomy the schema had since removed. The schema pivoted the site-type model days after the network's foundation-init, and no migration or boundary gate reconciled the git-ignored live config in between, so a stamped-but-non-conforming config was carried across every intervening phase and only surfaced at the first phase that happened to validate config against the current schema.

## Grounding Anchors

- .claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json
- .claude/skills/cast-satellite-status-report/scripts/preflight.ts
- .claude/skills/admin-factory-update/SKILL.md

## Doc/Code Tensions

- The schema's `_schema_version` description states "A value other than this schema's const means the config needs migration," implying that a value equal to the const means no migration is needed. The observed config equals the const yet needs migration, so the field's stated contract is not enforced anywhere.
- `admin-factory-update` documents reconciliation of live workspace runtime `state.md` (skills renamed, phases renumbered, schemas synced) but does not enumerate live workspace network-config artifacts as a reconciliation surface, so a foundation config-schema model pivot has no documented consumer-migration step.
