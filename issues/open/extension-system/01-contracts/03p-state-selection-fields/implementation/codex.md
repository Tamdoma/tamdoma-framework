# Position

Codex recommends implementing this leaf as a narrow contract change: add the two selected-extension fields to the existing workspace state schema, seed the empty shape in the workspace state template, and prove validation plus phase-advancement preservation through the existing hook test lanes. The workspace runtime state is already the hook-readable state surface for active phase and recovery fields, so adding selected extension ids there follows the existing source-of-truth split instead of creating a second persistence surface. `.claude/workflow/orchestrator/state-and-modes.md`; `.claude/schemas/state-workspace.schema.yaml`

The current `implementation/plan.md` is still scaffold text even though lifecycle state is `I-draft`. That is a brief-quality problem, not a blocker for this independent consultant pass: the synthesized `planning/plan.md` now contains the real execution contract, and implementation synthesis should rewrite `implementation/plan.md` from that decision before `implement-issue` runs. `issues/open/extension-system/01-contracts/03p-state-selection-fields/planning/plan.md`

The implementation should not add validator behavior. The validator already enforces top-level scalar rules and array `item_fields`, but it does not enforce scalar array `items:` and it only checks object fields as objects, so this leaf should use the existing `item_fields` lane for `extension_selection_log` and leave `selected_extension_ids` writer-owned with id-format and dangling-id checks deferred to `06s-verify-gates`. `.claude/hooks/validation/validate-yaml-frontmatter.ts`

It should also leave the schema/template version mismatch alone. The workspace schema is `1.1.0`, while the seed template still stamps `_schema_version: "1.0.0"`; current validation intentionally enters compatibility mode for older workspace state files, so tests that need real field enforcement must pin their fixture state to `_schema_version: "1.1.0"` rather than relying on the template fixture. `.claude/schemas/state-workspace.schema.yaml`; `.claude/workflow/templates/workspace-state-template.md`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`

# Recommended Direction

First, implementation synthesis should expand `implementation/plan.md` from the planning decision, because execution should not proceed from a placeholder brief. The expanded plan should preserve the planning decisions exactly: flat top-level `selected_extension_ids` and `extension_selection_log`, no `items:` on `selected_extension_ids`, no validator code changes, no version bump, and no selection UX or composition behavior. `issues/open/extension-system/01-contracts/03p-state-selection-fields/planning/plan.md`

Then make the code change in three small edits:

1. Add `selected_extension_ids` and `extension_selection_log` as optional top-level fields in `.claude/schemas/state-workspace.schema.yaml`, near the existing runtime recovery fields. `extension_selection_log` should use `item_fields` for `action`, `extension_id`, and `recorded_at`; `selected_extension_ids` should have no `items:` or `item_fields`. `.claude/schemas/state-workspace.schema.yaml`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`
2. Add `selected_extension_ids: []` and `extension_selection_log: []` to `.claude/workflow/templates/workspace-state-template.md`, keeping `_schema_version: "1.0.0"` unchanged. `.claude/workflow/templates/workspace-state-template.md`
3. Add tests in the existing hook test lanes rather than creating a new harness. `test-validate-mode-source.ts` already copies `state-workspace.schema.yaml` into a temp project and validates workspace state content, so it is the smallest home for the validation fixtures. `test-phase-advancement.ts` already writes workspace `state.md`, runs `advancePhase()`, and reads the resulting frontmatter, so it is the smallest home for the preservation fixture. `.claude/hooks/tests/test-validate-mode-source.ts`; `.claude/hooks/tests/test-phase-advancement.ts`

The validation fixtures should include a current-version state without the new fields, a current-version state with both new fields populated, and a current-version malformed `extension_selection_log` entry that fails on either `action` or `recorded_at`. The existing template validation can continue proving template compatibility, but because the template is version `1.0.0`, it should not be treated as proof that the new `item_fields` rules ran. `.claude/hooks/tests/test-validate-mode-source.ts`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`

The phase-advancement fixture should write both new fields into workspace state, call `advancePhase()`, and assert the YAML blocks survive unchanged while `current_phase_index`, `phase`, and `active_skill` update. This matches the implementation reality: `advancePhase()` rewrites only those targeted fields by regex and does not reserialize frontmatter. `.claude/hooks/infrastructure/hook-state.ts`; `.claude/hooks/tests/test-phase-advancement.ts`

# Risks

The main execution risk is accidentally treating the placeholder implementation brief as authoritative. If `implementation/plan.md` is not synthesized first, the implementer may miss the planning decisions around no validator changes, no schema version bump, and the deliberate lack of `selected_extension_ids` item enforcement. `issues/open/extension-system/01-contracts/03p-state-selection-fields/implementation/plan.md`; `issues/open/extension-system/01-contracts/03p-state-selection-fields/planning/plan.md`

A second risk is writing a false-positive validation test. Any fixture using `_schema_version: "1.0.0"` validates through compatibility mode, so it can prove backward compatibility but cannot prove the new `extension_selection_log.item_fields` rules are live. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/workflow/templates/workspace-state-template.md`

A third risk is scope creep into the shared validator. Adding scalar-array `items:` enforcement would be a framework-wide validator change, and this leaf's planning decision explicitly chose not to do that. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `issues/open/extension-system/01-contracts/03p-state-selection-fields/planning/plan.md`

# Simpler Alternative

The simpler alternative is schema and template edits only, relying on the existing hook selftest to catch broad regressions. Codex does not recommend that path because the acceptance criteria require a direct proof that the log's `item_fields` validation is live and that the new frontmatter survives phase advancement.

A second simpler alternative is to add only `selected_extension_ids` and skip the log. Planning already rejected that: the operator-locked contract allows pre-attach add/remove changes, and the log is the durable explanation of those changes. `issues/open/extension-system/01-contracts/03p-state-selection-fields/planning/plan.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis so it is execution-grade and no longer says "Pending planning synthesis."
- [ ] Add optional top-level `selected_extension_ids` to `.claude/schemas/state-workspace.schema.yaml` without `items:` and without `item_fields`.
- [ ] Add optional top-level `extension_selection_log` to `.claude/schemas/state-workspace.schema.yaml` with `item_fields` for `action`, `extension_id`, and `recorded_at`.
- [ ] Add empty `selected_extension_ids: []` and `extension_selection_log: []` entries to `.claude/workflow/templates/workspace-state-template.md`, leaving `_schema_version: "1.0.0"` unchanged.
- [ ] Extend `.claude/hooks/tests/test-validate-mode-source.ts` with current-version workspace state fixtures for absent fields, valid populated fields, and malformed log rejection.
- [ ] Extend `.claude/hooks/tests/test-phase-advancement.ts` with a preservation test that keeps both new fields unchanged across `advancePhase()`.
- [ ] Run `bun .claude/hooks/tests/test-validate-mode-source.ts`.
- [ ] Run `bun .claude/hooks/tests/test-phase-advancement.ts`.
- [ ] Run `bun run hooks:selftest` before marking implementation complete, because acceptance calls for existing hook self-tests to pass.
- [ ] Confirm the new schema/template text uses "extension" vocabulary only.

## Rebuttal Addendum

Claude's implementation position gets the core execution shape right: schema and template only for product changes, validation proof in `test-validate-mode-source.ts`, preservation proof in `test-phase-advancement.ts`, no new files, and no validator code path. The strongest point is the schema-version warning: fixtures that are meant to exercise `extension_selection_log.item_fields` must pin `_schema_version: "1.1.0"`, because older workspace state frontmatter exits through compatibility mode before field rules run. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/schemas/state-workspace.schema.yaml`

Codex would tighten three execution details before synthesis turns this into the canonical implementation brief.

First, Claude's phrase "execution-ready" is too strong for the current lifecycle posture. The control-root state is still `I-draft`, and `implementation/plan.md` is still a scaffold that says "Pending planning synthesis"; the next durable step is implementation synthesis, not `implement-issue`. `issues/open/extension-system/state.yaml`; `issues/open/extension-system/01-contracts/03p-state-selection-fields/implementation/plan.md`

Second, I would not append an issue-numbered schema comment such as `# Extension selection (03p-state-selection-fields)`. The schema already carries durable runtime concepts, not issue history, and the repo's documentation guidance favors current-state knowledge over changelog residue. If a comment is useful, keep it domain-only (`# Extension selection`) or omit it; the field names and descriptions are already clear. `.claude/schemas/state-workspace.schema.yaml`

Third, I still prefer placing the two schema fields next to `workflow_state` and `resume_state_path`, matching the planning decision and the seed template placement after `resume_state_path: null`. Claude's end-of-`fields:` placement would still validate, so this is not a blocking fork, but adjacent placement keeps all small top-level runtime state fields together and avoids burying selection state after the large nested tracking blocks. `issues/open/extension-system/01-contracts/03p-state-selection-fields/planning/plan.md`; `.claude/schemas/state-workspace.schema.yaml`; `.claude/workflow/templates/workspace-state-template.md`

I agree with Claude's test specifics with one small framing adjustment: `bun run hooks:typecheck` is a reasonable extra verification because the touched tests are TypeScript, but the implementation contract should still name the targeted tests plus `bun run hooks:selftest` as the required proof set. `package.json`

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Codex independent implementation position written from the placeholder implementation brief plus the synthesized planning decision and live state/schema/validator/test surfaces.
- 2026-06-13: Codex rebuttal added against Claude's independent implementation position. Codex agrees on the no-validator-change implementation path, current-version validation fixtures, and phase-advancement preservation test; it tightens lifecycle wording, schema comment style, schema field placement, and verification framing.
