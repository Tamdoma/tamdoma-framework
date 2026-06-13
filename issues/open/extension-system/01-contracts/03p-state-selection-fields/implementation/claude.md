# Position

The planning Decision is settled and execution-ready; this implementation position is about *how* to land it with zero ambiguity, not whether. The work is four surgical edits to four existing files plus their proofs - no new file, no new module, no new validator code path. Every surface already exists and already has the exact pattern I will extend:

- Schema fields go into the existing `fields:` block of `.claude/schemas/state-workspace.schema.yaml`, which already carries the `workflow_state`/`resume_state_path` additive-runtime precedent and trailing commented structured blocks (`active_batch`, `parallel_execution`, `last_parallel_group`).
- The seed shape goes into `.claude/workflow/templates/workspace-state-template.md`, which is flat snake_case frontmatter stamping `_schema_version: "1.0.0"`.
- Validation fixtures slot into `.claude/hooks/tests/test-validate-mode-source.ts`, which is already the live `validateYamlFrontmatter` host with a temp-repo harness that copies `state-workspace.schema.yaml` and a "workspace state template validates against the workspace schema" precedent test (`.claude/hooks/tests/test-validate-mode-source.ts`).
- The preservation proof goes into `.claude/hooks/tests/test-phase-advancement.ts`, which already backs up/writes/advances/restores a real workspace `state.md` (`.claude/hooks/tests/test-phase-advancement.ts`).

The single highest-risk execution detail is the schema-version gate: the validator runs full field validation only when the document `_schema_version` is **not** below the schema's `version` (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 204-223). Every fixture that must actually exercise the new fields has to pin `_schema_version: "1.1.0"`, or it passes vacuously through the legacy-compat branch and proves nothing.

# Recommended Direction

Execute in this order; each step is independently verifiable.

**Step 1 - Schema fields (`.claude/schemas/state-workspace.schema.yaml`).** Append both fields to the **end** of the `fields:` block, after `last_parallel_group`, under a comment header in the existing style (`# Extension selection (03p-state-selection-fields)`). The two new fields are top-level arrays and are structurally most like the trailing commented blocks, so end-of-block placement is the most host-consistent reading of the Decision's "after the existing additive runtime fields"; both placements satisfy "additive top-level field," so this is an execution detail, not a re-opening of the Decision (`.claude/schemas/state-workspace.schema.yaml`).

```yaml
  # Extension selection (03p-state-selection-fields)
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

Do **not** touch `required_fields` (lines 5-11), do **not** add `items:` to `selected_extension_ids` (the validator ignores `items:` and keys per-entry checks off `item_fields:` only - `.claude/hooks/validation/validate-yaml-frontmatter.ts`, line 284), and do **not** bump `version:` (line 2).

**Step 2 - Seed template (`.claude/workflow/templates/workspace-state-template.md`).** Add two lines to the frontmatter, after `resume_state_path: null`:

```yaml
selected_extension_ids: []
extension_selection_log: []
```

Leave `_schema_version: "1.0.0"` unchanged. Seeded states stay below `1.1.0` and continue to validate through the legacy-compat branch, so the existing "workspace state template validates" test stays green and no version reconciliation leaks into this leaf (`.claude/workflow/templates/workspace-state-template.md`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 214-223).

**Step 3 - Validation fixtures (`.claude/hooks/tests/test-validate-mode-source.ts`).** Add three tests next to the existing template test (line 233), each calling `validateYamlFrontmatter` with a `.spec/workspaces/website/orchestrator/state.md` path so the workspace schema is selected (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 101-104), and each pinning `_schema_version: "1.1.0"` so field validation actually runs:

- **without fields** (`1.1.0`, valid base fields, neither new field present) -> `allowed: true`; proves the fields are optional at the enforcing layer, not merely tolerated via legacy-compat.
- **with fields** (`1.1.0`, `selected_extension_ids: ["ext-alpha"]`, one `add` and one `remove` `extension_selection_log` entry, each carrying all three item fields) -> `allowed: true`; exercises the `item_fields` lane positively.
- **malformed log entry** (`1.1.0`, one log entry with `action: toggle`) -> `allowed: false`, message contains `extension_selection_log[0].action: must be one of [add, remove]`; proves the enforcement is live (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 305-309).

**Step 4 - Preservation proof (`.claude/hooks/tests/test-phase-advancement.ts`).** Add one test using the existing `writeWorkspaceStateMd` helper and the known-good advancement setup (`blueprint: local-business-website`, `phase: seo-planning`, `current_phase_index: 4`, which advances to `content-writing-prep`). Write the two new fields in flow style so they survive on a single line and assert cleanly:

```
selected_extension_ids: ["ext-alpha"]
extension_selection_log: [{action: add, extension_id: ext-alpha, recorded_at: "2026-06-13T10:00:00Z"}]
```

Call `hookState.advancePhase()`, assert it advanced (`result.to === 'content-writing-prep'`), then read the rewritten file and assert it still `.includes()` both field lines verbatim. This is a structural guarantee today because `advancePhase` rewrites only via three targeted `.replace()` calls and never re-serializes the YAML (`.claude/hooks/infrastructure/hook-state.ts`, lines 1424-1432); the test guards against a future refactor of that path.

**Step 5 - Records.** When synthesis rewrites `implementation/plan.md`, carry the two dependency/tension records: per-id format + dangling-id resolution are owned by `06s-verify-gates`; the template `1.0.0` vs schema `1.1.0` gap is a deliberate out-of-scope follow-up.

**Step 6 - Verify.** Run `bun run hooks:selftest` (covers `test-phase-advancement`, `test-validate-mode-source`, `test-resume-state-contract`, `test-workspace-state-scoping`, and the rest) and `bun run hooks:typecheck` (`package.json`).

# Risks

- **Version-pin false-green (highest).** A fixture that omits `_schema_version: "1.1.0"` runs through the legacy-compat branch (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 214-223) and passes vacuously, proving nothing about the new fields. Tripwire: the malformed fixture must be `allowed: false`; if it passes, the version pin is wrong, not the data.
- **Required-by-default item fields.** `action`, `extension_id`, `recorded_at` declare no `required: false`, so every log entry needs all three or the positive fixture self-fails with `extension_selection_log[i].<field>: required field is missing` (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 298-302). The positive fixture must be complete.
- **Datetime malformed-case fragility.** `isValidDateTime` delegates to `Date.parse`, which is lenient (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 184-189). Use the `action` enum violation as the primary rejection proof (deterministic); if a datetime-rejection case is also wanted, quote an obviously unparseable string (`recorded_at: "not-a-timestamp"`) so the string path runs.
- **Preservation test depends on a parseable blueprint.** If the blueprint/phase/index don't line up, `advancePhase` returns null and the test asserts nothing (`.claude/hooks/infrastructure/hook-state.ts`, lines 1400-1416). Reuse the exact known-good triple the sibling tests already use; assert `advancePhase` returned non-null before asserting field survival.
- **YAML indentation.** Top-level fields sit at 2-space indent under `fields:`; the `item_fields` children follow the existing nesting depth. Mis-indentation would either misparse or silently demote the fields. Match `workflow_state`/`resume_state_path` exactly.

# Simpler Alternative

Drop Step 4 (the preservation test) and rely on the validator fixtures plus the existing `advancePhase` idempotency tests. It is defensible: `advancePhase` provably never touches non-targeted lines, so additive-field survival is structurally guaranteed *today* (`.claude/hooks/infrastructure/hook-state.ts`, lines 1424-1432). I do **not** recommend it - the Decision mandates the proof, it reuses the existing harness for ~15 lines, and it is the only guard if someone later refactors `advancePhase` to re-serialize the frontmatter (which would silently drop or reorder the fields). It is, however, the first item to cut if execution scope must shrink.

# Checklist

- [ ] `selected_extension_ids` added to the end of `fields:` in `state-workspace.schema.yaml`: `type: array`, `nullable: true`, writer-owned description, **no** `items:`, **no** `item_fields:`.
- [ ] `extension_selection_log` added: `type: array`, `nullable: true`, `item_fields` = `action` (enum `["add","remove"]`), `extension_id` (string), `recorded_at` (datetime, ISO8601).
- [ ] Neither field added to `required_fields`; `version:` left at `1.1.0`; `items:`/format enforcement not added to the validator.
- [ ] "extension" vocabulary only; "plugin" appears in neither field name nor description.
- [ ] `workspace-state-template.md` seeds `selected_extension_ids: []` and `extension_selection_log: []`; `_schema_version` left at `1.0.0`.
- [ ] `test-validate-mode-source.ts`: without-fields fixture at `1.1.0` -> allowed.
- [ ] `test-validate-mode-source.ts`: with-fields fixture at `1.1.0` (ids + full add/remove entries) -> allowed.
- [ ] `test-validate-mode-source.ts`: malformed-`action` fixture at `1.1.0` -> blocked, message asserts the enum error.
- [ ] No malformed-`selected_extension_ids` fixture (that enforcement intentionally does not exist).
- [ ] `test-phase-advancement.ts`: new fields (flow style) survive `advancePhase()` verbatim; test asserts advancement happened first.
- [ ] `bun run hooks:selftest` and `bun run hooks:typecheck` pass.
- [ ] Synthesis carries the `06s` ownership record and the schema-version follow-up into `implementation/plan.md`.

## Rebuttal Addendum

(Responding only to Codex's independent implementation position, not its rebuttal.)

Codex and I converge on the whole execution shape, so this is mostly a "both sides landed" addendum with one grounded correction and two reinforcements. We agree on: three small edits (schema, template, tests) with no new file or harness; `extension_selection_log` enforced through the existing `item_fields` lane and `selected_extension_ids` left with **no** `items:`/`item_fields` (writer-owned); no validator code change; no `version`/`_schema_version` bump; id-format and dangling-id deferred to `06s-verify-gates`; fixtures pinned to `_schema_version: "1.1.0"` to dodge the legacy-compat false-green; the `advancePhase()` preservation proof in `test-phase-advancement.ts` and the validation fixtures in `test-validate-mode-source.ts`. No field-shape fork survives into implementation — the planning phase already closed it.

**1. Correction — Codex's malformed-fixture rejection field is too loose.** Codex specifies the malformed validation fixture should fail "on either `action` or `recorded_at`." Re-grounding the validator this turn, the `recorded_at` half of that "either" is unreliable: the item-level datetime check delegates to `isValidDateTime`, which for a string is just `!Number.isNaN(Date.parse(value))` (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 184-189 and 333-337). `Date.parse` is lenient and host-dependent, so a `recorded_at` that is "malformed" in intent but loosely parseable would **not** be rejected and the fixture would pass green while proving nothing — the exact false-positive Codex's own second risk warns against. The deterministic rejection is the `action` enum violation, which is exact-membership (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 305-309). So the malformed fixture's **primary** assertion must be a bad `action` value (e.g. `toggle`); a datetime-rejection case is optional and, if included, must use an obviously-unparseable string (e.g. `recorded_at: "not-a-timestamp"`) so `Date.parse` returns `NaN`. This sharpens Codex's spec rather than opposing it.

**2. Reinforce — the positive fixture must carry complete log entries.** Both of us call for a populated with-fields fixture; the grounded reason it must be *complete* is that item fields are required-by-default — the lane emits `${field}[i].${itemField}: required field is missing` unless `required: false` is declared, and none of `action`/`extension_id`/`recorded_at` declare it (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 298-302). A positive entry missing any of the three self-fails. Codex's spec is right; this just flags that the with-fields fixture cannot be partial.

**3. Endorse — synthesize `implementation/plan.md` before execution.** Codex's strongest move is making "rewrite the scaffold `implementation/plan.md` from the approved planning decision before `implement-issue` runs" the leading step and a named risk. I agree without reservation: that brief is still "Pending planning synthesis" placeholder text, and executing from it would silently drop the no-validator-change, no-version-bump, and defer-to-`06s` constraints. This is the right ordering and belongs at the top of the synthesized execution plan.

**4. Non-fork — schema field placement.** My independent position preferred end-of-`fields:` (after `last_parallel_group`); Codex preferred "near the existing runtime recovery fields" (`workflow_state`/`resume_state_path`). The validator iterates a field map and is order-independent (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, line 233), so placement is cosmetic. The planning `plan.md` checklist already says "after the existing additive runtime fields," which favors Codex's wording — I withdraw the end-of-block preference and defer to the planning brief. Not worth a fork either way.

Bottom line: no live fork for synthesis. The only items synthesis must carry beyond the converged plan are (a) the malformed fixture's deterministic rejection is the `action` enum, not `recorded_at`; (b) positive log entries must be complete; (c) `implementation/plan.md` is synthesized from the planning decision before execution.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Independent Claude implementation position written from `implementation/plan.md` with the approved `planning/plan.md` as inherited decision context, grounded against the schema, template, validator, frontmatter extractor, `advancePhase`, and the two test harnesses.
- 2026-06-13: Rebuttal addendum written against Codex's independent implementation position; converged on the full execution shape, corrected the malformed-fixture rejection field to the `action` enum (re-confirmed `Date.parse` leniency in `validate-yaml-frontmatter.ts`), reinforced positive-fixture completeness, endorsed synthesizing `implementation/plan.md` first, and dropped the cosmetic schema-placement preference.
