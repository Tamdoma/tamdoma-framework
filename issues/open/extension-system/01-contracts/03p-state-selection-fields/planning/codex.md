# Position

Codex recommends adding two additive workspace-state fields: `selected_extension_ids` as the current selected-id truth, and `extension_selection_log` as a minimal append-only record of pre-attach `add` and `remove` changes. The current state schema already treats workspace runtime state as the hook-readable state surface for fields such as `workflow_state`, `resume_state_path`, `active_batch`, `parallel_execution`, and `last_parallel_group`, so the extension selection contract should stay in that same frontmatter surface instead of introducing a parallel persistence file. `.claude/schemas/state-workspace.schema.yaml`

The selected list should store ids only, never copied registry definitions. That preserves the parent-series boundary: workspace state records operator choice, while the registry and verification leaves own definition shape and id resolution. `issues/open/extension-system.md`

The log is worth including in v1 because the operator-locked flow allows add/remove only before the attach point, and a current list alone cannot explain why an extension disappeared between blueprint selection and composition. Keep the log intentionally small: `action`, `extension_id`, and `recorded_at`, with `recorded_at` using the same ISO8601/datetime convention already validated by the frontmatter validator and resume-state tests. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/tests/test-resume-state-contract.ts`

This leaf should not add selection UX, composition behavior, or registry lookup behavior. It should only define and prove the state contract the later leaves consume.

# Recommended Direction

Use top-level snake_case fields in `.claude/schemas/state-workspace.schema.yaml`:

```yaml
selected_extension_ids:
  type: array
  nullable: true
  description: "Selected extension ids for the active blueprint walk; absent or empty means no extensions selected"
  items:
    type: string

extension_selection_log:
  type: array
  nullable: true
  description: "Append-only pre-attach extension selection changes"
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

Seed both fields as empty arrays in `.claude/workflow/templates/workspace-state-template.md`, because active workspace runtime state is copied from that template when `ensureSpecExists()` creates the workspace execution surfaces. `.claude/workflow/templates/workspace-state-template.md`; `.claude/hooks/infrastructure/ensure-spec-exists.ts`

If `01p-extension-schema` has settled an id regex by implementation time, reuse that pattern for `selected_extension_ids` and `extension_selection_log[].extension_id`. If that contract is not merged yet, keep these fields string-typed and let the contracts-wave barrier plus `06s-verify-gates` close id-resolution after the schema leaf lands.

Add validation proof in the hook tests rather than creating extension-specific hook behavior. The live validator already maps `.spec/workspaces/<workspace>/orchestrator/state.md` to `state-workspace.schema.yaml`; this leaf should prove state files with and without the new fields validate through that lane. `.claude/hooks/validation/validate-yaml-frontmatter.ts`

Add a preservation proof around `advancePhase()` or the nearest existing state rewrite test: write a workspace state containing the new fields, advance the phase, and assert the fields remain byte-present or value-equivalent after the frontmatter rewrite. The current phase advancement path rewrites only `current_phase_index`, `phase`, and `active_skill`, which makes this the right place to prove additive fields survive runtime state mutation. `.claude/hooks/infrastructure/hook-state.ts`; `.claude/hooks/tests/test-phase-advancement.ts`

# Risks

The main risk is over-promising schema enforcement. The existing frontmatter validator validates top-level rules and `item_fields` arrays, while parts of existing schemas also use nested `items:` structures. If implementation finds `selected_extension_ids` is not actually type-checked as an array of strings, the smallest fix is to add a narrow validator fixture and support for the schema form this field uses, not to add extension-specific runtime guards. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/schemas/state-workspace.schema.yaml`

The second risk is treating dangling ids as a state-schema problem. It is not. State cannot know whether a selected id still resolves without reading the registry, and this leaf should not introduce registry coupling into workspace-state validation. The verification leaf should own the dangling-id failure, with this leaf recording only the dependency.

The third risk is log growth or misuse. The log is only for pre-attach selection changes, not a general audit/event stream and not a composed-walk history. Keep it append-only, tiny, and bounded by the later selection-flow rule that refuses changes after the attach point.

# Simpler Alternative

The simpler alternative is `selected_extension_ids` only. It is enough for composition, resume, and crash recovery, because the effective walk can be derived from blueprint plus current state.

Codex does not recommend that alternative for the canonical plan because the operator explicitly preserved pre-attach add/remove. Without a log, removing an extension before its attach point leaves no durable explanation for the selection change, which makes status reporting and resume review weaker for a small saving.

# Checklist

- [ ] Add optional `selected_extension_ids` and `extension_selection_log` fields to `.claude/schemas/state-workspace.schema.yaml`.
- [ ] Keep absent fields valid and define absent or empty `selected_extension_ids` as "no extensions selected."
- [ ] Store extension ids only; do not copy registry definitions, phase lists, contribution maps, or composed sequence data into workspace state.
- [ ] Seed `selected_extension_ids: []` and `extension_selection_log: []` in `.claude/workflow/templates/workspace-state-template.md`.
- [ ] Add a state-frontmatter validation fixture proving an existing workspace state without the fields still validates.
- [ ] Add a state-frontmatter validation fixture proving a workspace state with selected ids and add/remove log entries validates.
- [ ] Add a malformed-value fixture only for the validation surface the implementation actually enforces, so the test does not claim deeper schema recursion than the validator supports.
- [ ] Add a phase-advance or state-rewrite regression proving the new fields survive `advancePhase()` unchanged.
- [ ] Record the dependency that dangling selected ids are rejected by the verification leaf, not by this state contract.
- [ ] Keep new field names and descriptions on the "extension" vocabulary; do not use the reserved "plugin" term.

## Rebuttal Addendum

Claude's position aligns with the important boundaries: workspace state frontmatter is the right durable surface, state stores extension ids rather than copied definitions, the template should seed the empty shape, and an add/remove log is justified by the operator-locked pre-attach selection changes.

The real fork is field shape. Claude recommends a nested `extensions.selected` / `extensions.log` block, which is tidy for readers, but the current live validation lane makes top-level fields the lower-risk contract. The workspace schema already registers runtime additions as top-level fields such as `workflow_state` and `resume_state_path`, and `validateYamlFrontmatter()` validates top-level field rules plus array `item_fields`; it checks object-typed fields as objects but does not recurse through nested object `fields`. `.claude/schemas/state-workspace.schema.yaml`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`

That means a nested `extensions` block is acceptable only if the implementation also extends the validator and fixtures to prove nested `selected` and `log` item values are actually checked. Without that extra validator work, the nested shape can look schema-governed while malformed inner values slip through. Top-level `selected_extension_ids` plus `extension_selection_log` fits the existing schema style better, lets the log use the validator's existing `item_fields` lane, and avoids extension-specific runtime guards.

I agree with Claude that the simpler selected-list-only variant is defensible but weaker. The log should stay because the issue brief explicitly needs a durable pre-attach add/remove history, and both positions keep it small enough to avoid becoming a general event stream. I also agree that dangling ids belong to the verification leaf, not this state-schema leaf, because workspace state cannot resolve registry existence by itself.

For synthesis, Codex should keep the two-field top-level shape unless the merged plan deliberately budgets nested-object validator recursion. Either way, the implementation checklist must include template validation, a with-fields validation fixture, and a state rewrite preservation test, because `advancePhase()` rewrites selected frontmatter fields by regex and should prove unrelated additive fields survive unchanged. `.claude/workflow/templates/workspace-state-template.md`; `.claude/hooks/tests/test-validate-mode-source.ts`; `.claude/hooks/infrastructure/hook-state.ts`

### Rebuttal Of Rebuttal

Claude's second-round rebuttal resolves the main disagreement rather than reopening it: the nested `extensions` block should be dropped, and the flat `selected_extension_ids` plus `extension_selection_log` shape is the better fit for the live validation lane.

I accept Claude's validator-honesty tightening. The earlier illustrative `items:` line under `selected_extension_ids` should not be treated as an enforced contract, because `validateYamlFrontmatter()` currently validates top-level field rules and array `item_fields`, but it does not enforce scalar array `items`. `.claude/hooks/validation/validate-yaml-frontmatter.ts`

The synthesis should therefore state the enforcement boundary plainly: `extension_selection_log` can get real per-entry validation through top-level `item_fields`; `selected_extension_ids` is the writer-owned current-selection list, with id format and dangling-id resolution deferred to the contracts-wave verification leaf unless synthesis deliberately budgets generic scalar-array `items` support. That keeps this leaf additive and avoids smuggling a validator enhancement into a state-field contract.

I also agree the schema-version mismatch should be named, but not allowed to hijack the leaf. The seed template currently stamps `_schema_version: "1.0.0"` while `state-workspace.schema.yaml` declares `version: "1.1.0"`, so synthesis should require explicit template validation after adding the empty fields and should decide whether this leaf updates the template version or records that existing compatibility behavior remains out of scope. `.claude/workflow/templates/workspace-state-template.md`; `.claude/schemas/state-workspace.schema.yaml`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`

Net: keep the flat fields, keep the log, drop or mark the scalar `items:` claim as documentation-only, test the log through `item_fields`, test the expected selected-list shape through a positive fixture, and keep malformed selected-id format checks in `06s-verify-gates` unless a separate validator enhancement is intentionally in scope.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Codex independent planning position added from the phase brief and grounded workspace-state surfaces.
- 2026-06-13: Codex planning rebuttal added against Claude's independent position.
- 2026-06-13: Codex second-round rebuttal added against Claude's rebuttal refinement.
