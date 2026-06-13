# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `01-contracts`
Issue root: `issues/open/extension-system/01-contracts/03p-state-selection-fields/`
Execution mode: parallel (files-disjoint with `01p-extension-schema` and `02p-blueprint-attach-fields`)

## User Intent Snapshot

Requested change: Add additive workspace state frontmatter fields recording which extension ids the operator selected and the pre-attach-point add/remove changes made to that selection.

Outcome sought: Selected extension ids and their change history are durably recorded in workspace state frontmatter - the surface resume, crash recovery, and status reporting already read - so a composed walk is reconstructible from blueprint plus state at any session boundary.

Why this matters now: Selection durability is the state half of the contract wave. The selection flow (04p) writes these fields, walk composition (05p) derives the effective sequence from them, and the resume proof in the integration leaf (07s) depends on them being the single durable record. Both runtime leaves are barrier-blocked on this contract.

Constraints and exclusions: No selection UX (the runtime wave owns it), no composition logic, no orchestrator behavior. Fields must be additive: every existing workspace state file validates unchanged.

Decision trigger: The operator locked "selections recorded in workspace state frontmatter via additive `state-workspace.schema.yaml` fields" during the 2026-06-10 grill (decision 7), choosing state frontmatter over alternative homes; the fields must exist before the runtime wave's barrier lifts.

## Observed Symptom

Workspace runtime state cannot record which optional capabilities the operator selected. Without a durable selection record, a composed walk could not survive resume or crash recovery - the orchestrator would have no way to know, in a fresh session, that the operator said "yes" to an offered extension.

## Expected Behavior

Selected extension ids and their add/remove history are durably recorded in workspace state frontmatter and readable by resume, status, and walk composition:

- absent fields mean "no extensions selected" so every existing state file stays valid,
- the recorded selection is the single source of selection truth - the registry stays the single source of *definition* truth (ids only in state, never copied definitions),
- recorded selections round-trip losslessly through whatever parse/write path the hooks already use for workspace state.

## Scope Of The Leaf

- Additive top-level fields in `.claude/schemas/state-workspace.schema.yaml`, following the precedent of prior additive runtime fields (`workflow_state`, `resume_state_path`) that extended the workspace state contract without breaking hook runtime checks.
- The matching workspace state seed template update (`.claude/workflow/templates/workspace-state-template.md`) so freshly seeded workspaces carry the empty shape.
- A round-trip and validation proof: a state file carrying the new fields parses, validates, and re-emits losslessly through the existing state read/write lane, and existing hook self-tests still pass.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 7: selections live in workspace state frontmatter via additive `state-workspace.schema.yaml` fields.
- Decision 6: add/remove is allowed strictly before the attach point - the state contract must be able to represent a selection that changed before its phases ran.
- Decision 2: state records extension *ids*; definitions stay registry-resident.
- Decision 11: concept name is **extension**; "plugin" is reserved.

## Inputs Reviewed

- `planning/claude.md` - Claude's independent position (nested `extensions.{selected,log}` block) plus two rebuttal rounds.
- `planning/codex.md` - Codex's independent position (flat top-level `selected_extension_ids` + `extension_selection_log`) plus two rebuttal rounds.
- Grounded live surfaces: `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/workflow/templates/workspace-state-template.md`, `.claude/hooks/infrastructure/hook-state.ts`.

## Findings

Grounded against the live validation and state-rewrite surfaces during synthesis:

- The frontmatter validator iterates only top-level `schema.fields` (`validate-yaml-frontmatter.ts:233`). For `type: object` it checks only that the value is an object and never recurses into a declared nested `fields:` block (`validate-yaml-frontmatter.ts:267-271`). The existing `active_batch`, `parallel_execution`, and `last_parallel_group` blocks confirm this: their nested `fields:`/`items:` are documentation-only and enforce nothing (`state-workspace.schema.yaml`).
- A `type: array` field is per-entry validated only through the `rules.item_fields` branch (`validate-yaml-frontmatter.ts:284`). A top-level array declared with `items:` and no `item_fields` gets **no** check at all - not even "is it an array." So a scalar `items: { type: string }` on `selected_extension_ids` would be decorative.
- The validation loop is keyed on schema fields, not frontmatter keys, so unknown frontmatter keys are never rejected. Additive fields therefore validate unchanged whether or not they are added to the schema; adding them is what lets `extension_selection_log` reach the enforcing `item_fields` lane.
- `advancePhase()` rewrites frontmatter by targeted regex `.replace()` on `current_phase_index`, `phase`, and `active_skill` only; it never re-serializes the YAML (`hook-state.ts:1387-1428`). Additive fields are therefore preserved byte-for-byte today; a preservation test guards against a future refactor of that rewrite path, not a present bug.
- The seed template stamps `_schema_version: "1.0.0"` while the schema declares `version: "1.1.0"`. Freshly-seeded states are therefore below the current version and fall into the validator's legacy-compatibility branch, which returns no errors and skips field validation entirely (`validate-yaml-frontmatter.ts:214-223`). Consequence: the new fields' validation (including the log's `item_fields` enforcement) is dormant for template-seeded states until that version gap is reconciled - which is out of this additive leaf's scope.

## Judge Synthesis

Both consultants converged across the load-bearing decisions; one narrow fork and one residual remain, both resolved on evidence below.

**Field home and shape - converged on flat top-level fields.** Claude opened with a nested `extensions.{selected,log}` block and Codex opened with flat top-level `selected_extension_ids` + `extension_selection_log`. Claude's first rebuttal withdrew the nested block after grounding the validator: a nested block's inner values get zero enforcement (the validator does not recurse), and enforcing them would mean teaching the validator to recurse - new runtime behavior this leaf forbids. Flat top-level fields also match every existing runtime field and the template's flat frontmatter. Codex's second rebuttal confirmed the convergence. **Decision: flat top-level `selected_extension_ids` and `extension_selection_log`.**

**Keep the log - converged.** Both rejected the selected-ids-only simpler alternative as defensible but weaker: decision 6 allows pre-attach add/remove, and a current list alone cannot explain why an extension disappeared before its phases ran. The log stays, kept small (`action`, `extension_id`, `recorded_at`) and append-only, never a general event stream. `recorded_at` reuses the existing ISO8601/datetime convention (Open Question #3 resolved).

**Decorative `items:` - converged.** Codex's original block wrote `selected_extension_ids` with `items: { type: string }`; the validator ignores `items:`, so it implies enforcement that does not exist. Codex accepted Claude's tightening. **Decision: drop the `items:` line; the field's description states it is writer-owned with format deferred to `06s`.**

**Fork - does this leaf type-enforce `selected_extension_ids` (Open Question #4)?** This is the only real fork. Enforcing selected ids as an array of strings would require a new top-level scalar-array code path in the shared validator (the `items:` form is unenforced today), touching every schema. Claude argued defer to `06s`; Codex's second rebuttal landed on the same default ("keep malformed selected-id format checks in `06s-verify-gates` unless a separate validator enhancement is intentionally in scope"). Evidence favors defer on three grounds: the scope bar is additive tolerance, not new enforcement; `06s-verify-gates` already owns id *resolution* and id *format* is the same family of check (DRY); a generic `items:` enhancement is a framework-wide validator change inside a contracts leaf whose job is additive fields (YAGNI/Systems). The flagged inversion - the secondary log field fully enforced while the primary id list is not - is real but acceptable, because state-schema validation structurally cannot resolve registry existence anyway, and co-locating format with resolution at `06s` keeps one home for one concern. **Decision: defer; this leaf adds no validator code path. `selected_extension_ids` is the writer-owned current-selection list; per-id format and dangling-id resolution belong to `06s` (Open Question #2 resolved).**

**Residual - schema-version mismatch.** Both consultants asked synthesis to settle whether this leaf bumps the version. Bumping the template to `1.1.0` would flip every freshly-seeded state out of legacy-compat and into full field validation - a behavior change with blast radius across all existing fields, beyond an additive leaf's mandate. **Decision: this leaf does not bump the schema or template version.** The mismatch is recorded in `## Doc/Code Tensions` and as a follow-up. The validation fixtures must therefore pin a state file to the current schema version `1.1.0` to actually exercise the new-field validation (a template-seeded `1.0.0` state validates trivially via legacy-compat and proves only additive tolerance, not enforcement).

**Preservation-test home - non-fork.** Codex named both `test-phase-advancement.ts` and `test-validate-mode-source.ts`. They host different proofs: the `advancePhase()` survival test belongs in `test-phase-advancement.ts`; the with/without/malformed validation fixtures belong in the frontmatter-validator test lane.

## Decision

Add two additive, optional, top-level fields to `.claude/schemas/state-workspace.schema.yaml`, mirroring the `workflow_state`/`resume_state_path` precedent:

```yaml
  selected_extension_ids:
    type: array
    nullable: true
    description: "Selected extension ids for the active blueprint walk; absent or empty means no extensions selected. Writer-owned current-selection list; per-id format and dangling-id resolution are verified by 06s-verify-gates, not by this validator lane."

  extension_selection_log:
    type: array
    nullable: true
    description: "Append-only pre-attach extension selection changes (decision 6); not a general event stream or composed-walk history"
    item_fields:
      action:
        type: enum
        values: ["add", "remove"]
      extension_id:
        type: string
      recorded_at:
        type: datetime
        format: "ISO8601"
```

Seed both as empty arrays in `.claude/workflow/templates/workspace-state-template.md` (`selected_extension_ids: []`, `extension_selection_log: []`); leave `_schema_version` unchanged. `extension_selection_log` gets real per-entry enforcement through the existing `item_fields` lane; `selected_extension_ids` is writer-owned with format deferred to `06s`. No validator code is added or changed.

### Residual Options (operator opt-in; not blocking approval)

Both are deliberate scope additions the operator may fold in before approving; neither is required for this leaf's acceptance, and the conservative additive defaults above stand otherwise:

1. **Write-time type guarantee on `selected_extension_ids`** - requires a general scalar-array `items:` enhancement to the shared validator (framework-wide, affects every schema). Default: not in scope; format stays at `06s`.
2. **Activate field validation for freshly-seeded states** - requires reconciling `_schema_version` (template -> `1.1.0`), which un-skips legacy-compat for *all* fields and carries its own regression surface. Default: not in scope; recorded as follow-up.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the extension id format the recorded selections use. (Files-disjoint; reconciled at the contracts-wave barrier like 02p. If the id regex is settled by implementation time, `06s` reuses it; this leaf keeps the fields string-typed.)
- Provides to `04p-selection-flow`: the fields the selection ask and the add/remove surface write.
- Provides to `05p-walk-composition`: the fields the composition rule reads to derive the effective sequence.
- Provides to `07s-fixture-extension`: the durable record the resume proof reconstructs from.
- Hands to `06s-verify-gates`: per-id format validation and dangling-id (deleted-registry-definition) resolution for `selected_extension_ids`.

## Detailed Checklist

### Workstream A - Schema fields (`.claude/schemas/state-workspace.schema.yaml`)

- [ ] Add `selected_extension_ids` as a top-level `type: array`, `nullable: true`, with the writer-owned description above; **no** `items:` and **no** `item_fields`.
- [ ] Add `extension_selection_log` as a top-level `type: array`, `nullable: true`, with `item_fields`: `action` (enum `["add","remove"]`), `extension_id` (string), `recorded_at` (datetime, ISO8601).
- [ ] Place both after the existing additive runtime fields, snake_case, matching the `workflow_state`/`resume_state_path` precedent.
- [ ] Do **not** add either field to `required_fields` (additive optional; absent means none).
- [ ] Confirm "extension" vocabulary only; the word "plugin" appears nowhere in field names or descriptions.

### Workstream B - Seed template (`.claude/workflow/templates/workspace-state-template.md`)

- [ ] Add `selected_extension_ids: []` and `extension_selection_log: []` to the frontmatter.
- [ ] Leave `_schema_version: "1.0.0"` unchanged (version reconciliation is out of scope per Decision).

### Workstream C - Validation proof (frontmatter-validator test lane)

- [ ] Fixture: an existing workspace state **without** the new fields validates unchanged (additive tolerance).
- [ ] Fixture: a workspace state **with** populated `selected_extension_ids` and `add`/`remove` `extension_selection_log` entries, pinned to schema version `1.1.0`, validates (so field validation actually runs and `item_fields` is exercised).
- [ ] Fixture: a **malformed** `extension_selection_log` entry (bad `action` enum value or non-datetime `recorded_at`), at version `1.1.0`, is **rejected** - proves the `item_fields` lane is live.
- [ ] Do **not** add a malformed-`selected_extension_ids` fixture (that enforcement intentionally does not exist in this leaf).
- [ ] Record the known consequence: a template-seeded `1.0.0` state validates via legacy-compat with field validation skipped.

### Workstream D - Preservation proof (`test-phase-advancement.ts`)

- [ ] Write a workspace state carrying both new fields, run `advancePhase()`, assert both fields survive unchanged (guards a future refactor of the regex rewrite path).

### Workstream E - Dependency records

- [ ] Record that per-id format of `selected_extension_ids` and dangling-id resolution are owned by `06s-verify-gates`, not this leaf.
- [ ] Record the schema-version mismatch (template `1.0.0` vs schema `1.1.0`) as a deliberate out-of-scope follow-up.

### Preservation constraints

- [ ] Every existing workspace state validates unchanged.
- [ ] No new persistence surface and no new state file - the fields extend the existing frontmatter contract only.
- [ ] No sequence-shaped field is added (05p owns whether composition materializes).
- [ ] `advancePhase()` and hook runtime behavior are unchanged.

## Acceptance Criteria

- [ ] `state-workspace.schema.yaml` accepts state files with and without the new fields.
- [ ] Every existing workspace state file validates unchanged.
- [ ] `extension_selection_log` per-entry `item_fields` enforcement is proven live by a malformed-entry rejection fixture at schema version `1.1.0`.
- [ ] `selected_extension_ids` is documented as writer-owned with format deferred to `06s`; no `items:`/format enforcement is added to the validator.
- [ ] `workspace-state-template.md` seeds `selected_extension_ids: []` and `extension_selection_log: []`; `_schema_version` is unchanged.
- [ ] The new fields survive `advancePhase()` unchanged, proven by a phase-advancement fixture.
- [ ] Existing hook self-tests pass with the new fields present.
- [ ] The word "plugin" appears nowhere in the new fields or descriptions.
- [ ] The schema-version mismatch (template `1.0.0` vs schema `1.1.0`) is recorded as an out-of-scope follow-up; this leaf bumps no version.

## Constraints And Exclusions

No selection UX (the runtime wave owns it) and no composition logic. No new state file, no new persistence surface - the fields extend the existing workspace state frontmatter contract only. The effective composed sequence is never persisted here or anywhere in state; whether composition derives per-step or materializes is 05p's question, but this leaf must not pre-empt it by adding a sequence-shaped field. No validator code path is added; no schema or template version bump.

## Done Means

Workspace state can durably record selected extension ids plus a small append-only pre-attach add/remove log as additive top-level schema fields, seeded empty in the template. The log's per-entry shape is enforced by the existing validator lane; selected-id format is deferred to `06s`. Every existing state still validates, and the fields survive phase advancement - all proven by fixtures, with no version bump and no new validator code.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/workflow/templates/workspace-state-template.md`
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/docs/framework-overview.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `.claude/workflow/templates/workspace-state-template.md` stamps `_schema_version: "1.0.0"` while `.claude/schemas/state-workspace.schema.yaml` declares `version: "1.1.0"`. Confirmed against `validate-yaml-frontmatter.ts:214-223`: freshly-seeded states fall below the current version and enter the legacy-compatibility branch, which skips all field validation. The new fields' enforcement is therefore dormant for template-seeded states until the version gap is reconciled; this leaf records the gap and deliberately leaves reconciliation out of scope.
- Existing schema blocks (`active_batch`, `parallel_execution`, `last_parallel_group`) declare nested `fields:`/`items:` that the validator does not enforce (`validate-yaml-frontmatter.ts:267-271, 284`). The schema text implies deeper validation than the lane provides; this leaf avoids the same trap by dropping the decorative `items:` on `selected_extension_ids`.

## Addendum Log

- 2026-06-10: Planning brief materialized from the parent seed during series materialization.
- 2026-06-13: Claude and Codex independent positions written, then one rebuttal round, then an operator-requested round-2 rebuttal-of-rebuttal.
- 2026-06-13: Planning synthesis written. Converged on flat top-level `selected_extension_ids` + `extension_selection_log` (with `item_fields`), log kept, decorative `items:` dropped, id-format and dangling-id resolution deferred to `06s`, `advancePhase()` preservation test in `test-phase-advancement.ts`. Resolved the validator-enforcement fork toward defer; recorded the schema-version mismatch as an out-of-scope follow-up. Two operator opt-ins recorded (validator scalar-array enhancement; `_schema_version` reconciliation); neither blocks approval.
