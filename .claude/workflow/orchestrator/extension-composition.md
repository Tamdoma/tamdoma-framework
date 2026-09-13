# Extension Composition Runbook

## Scope

Read this when the current blueprint phase carries active extension selections in workspace runtime state.

This runbook owns the runtime composition rule for selected blueprint extensions: effective sequence derivation, attach-point boundary detection, and target-phase contribution merge.

V1 is insert-or-skip only. Inserted phases are ordinary blueprint-shaped phase entries. Extension nesting is forbidden. The composed sequence is derived when needed, never persisted.

This runbook adds no state-machine mode, schema field, gate type, or runtime skill mutation.

## Effective Sequence Derivation

Derive the effective phase sequence as a pure function of the selected blueprint, extension registry manifests, and workspace runtime state:

1. Start with the blueprint `phases[]` in author order.
2. After each blueprint phase `P`, find every `extension_points[]` entry whose `after_phase` equals `P.name`.
3. Read workspace `selected_extension_ids`. If the field is absent or empty, keep the baseline `phases[]` unchanged.
4. For each matching attach point, walk its `extension_ids` allowlist in author order and keep only ids present in `selected_extension_ids`.
5. Resolve each kept id to its extension manifest.
6. Splice each selected extension's `phases[]` after `P`, preserving the allowlist order across extensions and the manifest `phases[]` order inside each extension.
7. Continue walking the next baseline blueprint phase.

The same inputs must produce the same sequence. Do not write the derived sequence into workspace state, handoff JSON, or any composed-walk artifact.

## Attach-Point Boundary Predicate

An attach point has passed only when its `after_phase` phase is complete according to [State And Modes](./state-and-modes.md#phase-completion-state): the execution log is registered, deterministic deliverable verification passes, required shared outputs have promoted, and checkpoint approval has completed when the phase has `checkpoint: true`.

The boundary has not passed when the `after_phase` is active, blocked, failed, awaiting deterministic verification, awaiting shared-output promotion, or waiting on `checkpoint_gate`.

On startup or resume, recompute the boundary from durable workspace state, execution logs, verification gates, shared-promotion evidence, and checkpoint gates. Do not infer that an attach point passed from a selected id or from the presence of an extension manifest.

## Multi-Extension Ordering

Inter-extension order comes from the blueprint attach point's `extension_ids` allowlist, filtered by workspace `selected_extension_ids`.

Intra-extension order comes from the selected manifest's `phases[]` array.

The `02p-blueprint-attach-fields` leaf owns the `extension_ids` field contract. This runbook consumes the field; it does not redefine the schema.

## Contribution Merge

Merge extension contributions only when drafting the target phase handoff through the existing resolver lane described in [Handoff Drafting](./handoff-drafting.md). Do not create a separate contribution artifact or a new handoff field.

For a target phase handoff:

1. Start with the target phase's own `inputs` and the subroutine entries resolved from its `route` key (the skill's `routes:` map; `default` when the phase carries no `route`).
2. Visit selected extensions in the same order used for insertion.
3. Within each selected extension, visit `contributions[]` in manifest order.
4. Apply only contributions whose `target_phase` equals the target phase name.
5. Append contributed `subroutines` after the target phase's resolved route entries.
6. Merge contributed `inputs` into the target phase `inputs` object.
7. Halt on an exact duplicate final `subroutines` entry.
8. On an `inputs` key collision, merge cleanly when both values are identical after YAML parsing (structural equality); halt when the values differ.

The single-extension append and input-collision authoring rule lives in [Extensions](../../docs/extensions.md#contribution-merge). Keep that page as the authoring contract and this section as the multi-extension runtime merge order.

The final `subroutines` array is the handoff's selected-target array. Its ordered, verbatim execution semantics come from [Skill Shape Contract](../skill-shape-contract.md#blueprint-phase-target-encoding) and [Mode-Independent Dispatch](../skill-shape-contract.md#mode-independent-dispatch), and the field is defined in [Handoff JSON Schema](./handoff-schema.md).

## Merged-Array Validation

Before writing the target handoff, validate the merged `subroutines` array against the same on-disk and verbatim-carry contracts used for ordinary blueprint phases:

- every selected entry must resolve to an on-disk target accepted by the target skill's subroutine catalog
- the final array must be carried into `handoff.subroutines` without reordering, filtering, or substitution
- omitted or empty arrays continue to delegate local planning to the target skill

[Mini-Blueprint Plan Runbook](./mini-blueprint-plan.md#subroutine-validation) is precedent for validating planned arrays before handoff writing. Static dangling-reference enforcement for extension manifests belongs to `06s-verify-gates`.

## Resume

Startup and resume recompute composition from the selected blueprint, extension registry manifests, and workspace runtime state. Existing workspace state, Recent Actions, handoffs, verification gates, shared-promotion evidence, and checkpoint gates decide which baseline and inserted phases are complete.

Resume does not add a new mode, gate type, or composed-sequence field.

## Checkpoint And Verification Phases

Inserted phases use the ordinary phase lifecycle. A selected extension phase with `checkpoint: true` sets the same checkpoint gate as any blueprint-authored checkpoint phase; see [Phase Lifecycle](../../docs/phase-lifecycle.md#checkpoints).

Semantic checks for an extension bundle are ordinary inserted verification phases, usually `test-verify` phases placed by the extension manifest. Verification phase placement follows [Phase Decomposition Rules](../phase-decomposition-rules.md#verification-phase-insertion).

## Worked Example

This example is illustrative and fixture-shaped. It is not a registry fixture; the real registry fixture is owned by `07s-fixture-extension`.

Baseline blueprint fragment:

```yaml
phases:
  - name: collect-data
    skill: test-verify
    checkpoint: false
  - name: render-report
    skill: test-audit-backlink-portfolio
    checkpoint: true
    route: review
extension_points:
  - after_phase: collect-data
    extension_ids:
      - search-console-handoff
```

Illustrative extension, matching the example in [Extensions](../../docs/extensions.md#illustrative-example):

```yaml
id: search-console-handoff
activation_mode: insert-or-skip
nesting: forbidden
phases:
  - name: search-console-evidence
    skill: test-verify
    checkpoint: false
    actor: skill
    scope: evidence-capture
contributions:
  - target_phase: render-report
    subroutines:
      - report/render-client-report
    inputs:
      search_console_evidence_path: .spec/workspaces/seo/deliverables/search-console/evidence.json
```

Not selected:

1. Start with `collect-data`, `render-report`.
2. After `collect-data`, find the attach point.
3. Read `selected_extension_ids: []`.
4. Filter `extension_ids` to an empty list.
5. Resolve no manifests.
6. Splice no phases.
7. Continue to `render-report`.

Effective sequence: `collect-data`, `render-report`.

Selected:

```yaml
selected_extension_ids:
  - search-console-handoff
```

1. Start with `collect-data`, `render-report`.
2. After `collect-data`, find the attach point.
3. Read `selected_extension_ids` containing `search-console-handoff`.
4. Filter `extension_ids` to `search-console-handoff`.
5. Resolve the `search-console-handoff` manifest.
6. Splice manifest `phases[]` after `collect-data`.
7. Continue to `render-report`.

Effective sequence: `collect-data`, `search-console-evidence`, `render-report`.

When drafting `render-report`, merge the selected contribution into the ordinary `handoff-v1` shape:

```json
{
  "$schema": "handoff-v1",
  "mode": "blueprint",
  "skill": "test-audit-backlink-portfolio",
  "phase": "render-report",
  "subroutines": [
    "phases/whole-skill-review",
    "report/render-client-report"
  ],
  "inputs": {
    "search_console_evidence_path": ".spec/workspaces/seo/deliverables/search-console/evidence.json"
  }
}
```

The contributed subroutine is indistinguishable from a blueprint-declared selected target after the merge because the final handoff array is the execution contract.

## Forward Verification Handoff

`06s-verify-gates` encodes blocking checks for:

- attach points that reference missing `after_phase` names
- missing or dangling extension ids
- selected ids that do not resolve
- duplicate final `subroutines` entries after contribution merge
- contributed `inputs` key collisions with differing values (identical values after YAML parsing dedupe cleanly)
- invalid merged `subroutines` targets

This runbook remains the authoritative human-readable runtime contract.

## Non-Goals

- No admin-select-blueprint or operator-surface change.
- No extension-selection flow or schema change; hooks derive the effective sequence through the shared resolver.
- No new handoff field.
- No persisted composed-sequence state field.
- No nesting, divergent branch behavior, or runtime skill mutation.
