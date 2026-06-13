# Implementation Brief

Status: Implementation complete in the worktree; QA reviewer pass complete; awaiting lifecycle transition to `C-ready`.

## Inherited Intent Snapshot

- **Requested change:** Add two additive, optional, top-level workspace-state frontmatter fields - `selected_extension_ids` and `extension_selection_log` - to `.claude/schemas/state-workspace.schema.yaml`, seed them empty in the workspace-state template, and prove additive tolerance, live `item_fields` enforcement, and phase-advancement preservation through the existing hook test lanes.
- **Execution outcome sought:** Selected extension ids and their pre-attach add/remove history are durably recordable in workspace state frontmatter (the surface resume, crash recovery, and status already read), with `extension_selection_log` per-entry shape enforced by the existing validator lane and `selected_extension_ids` left writer-owned.
- **Why this implementation matters now:** This is the state half of the contract wave; `04p-selection-flow` writes these fields, `05p-walk-composition` reads them, and the `07s` resume proof reconstructs from them. Both runtime leaves are barrier-blocked on this contract.
- **Constraints and exclusions:** No selection UX, no composition logic, no orchestrator behavior change. No new state file or persistence surface. No validator code path added. No schema or template version bump. No sequence-shaped field. Every existing workspace state must validate unchanged. "extension" vocabulary only; "plugin" reserved.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf reuses the existing `fields:` block, the existing seed template, the existing `item_fields` validation lane, and the existing two test harnesses; it adds no file, module, abstraction, or validator code path.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-ready`), then `implement-issue`.

## Implementation Scope

Four surgical edits to four existing files, plus their proofs - no new file, module, or validator code path:

1. `.claude/schemas/state-workspace.schema.yaml` - two new optional top-level array fields in the existing `fields:` block.
2. `.claude/workflow/templates/workspace-state-template.md` - seed both as empty arrays; `_schema_version` unchanged.
3. `.claude/hooks/tests/test-validate-mode-source.ts` - three validation fixtures (without-fields, with-fields, malformed) pinned to schema version `1.1.0`.
4. `.claude/hooks/tests/test-phase-advancement.ts` - one preservation fixture asserting both fields survive `advancePhase()`.

## Non-Goals

- No selection UX (the runtime wave owns it) and no composition logic.
- No new state file and no new persistence surface; the fields extend the existing workspace-state frontmatter contract only.
- No validator code path: no top-level scalar-array `items:` enforcement, no recursion into nested object `fields:`. The shared validator (`.claude/hooks/validation/validate-yaml-frontmatter.ts`) is read-only for this leaf.
- No schema or template version bump.
- No sequence-shaped field; whether composition materializes is `05p`'s question.
- No per-id format check and no dangling-id (deleted-registry-definition) resolution for `selected_extension_ids` - both belong to `06s-verify-gates`.

## Deliverables

- Two additive optional top-level fields in the workspace-state schema (`selected_extension_ids`, `extension_selection_log` with `item_fields`).
- Empty-array seed for both fields in the workspace-state template.
- Three validation fixtures proving: additive tolerance (without fields), positive `item_fields` enforcement (with complete fields), and live rejection (malformed `action`).
- One phase-advancement preservation fixture.
- Two dependency/tension records carried into this brief (`06s` ownership of id-format/dangling-id; the deliberate schema/template version-gap follow-up).

## Risks

Severity-ordered, each with its grounded tripwire:

1. **Version-pin false-green (highest).** A validation fixture that omits `_schema_version: "1.1.0"` runs through the legacy-compat branch and passes vacuously, proving nothing about the new fields (`.claude/hooks/validation/validate-yaml-frontmatter.ts:214-223`). Tripwire: the malformed fixture must be rejected; if it passes, the version pin is wrong, not the data.
2. **Malformed-fixture rejection field.** The deterministic rejection is the `action` enum (exact-membership, `.claude/hooks/validation/validate-yaml-frontmatter.ts:305-309`), **not** `recorded_at`: the item-level datetime check delegates to `isValidDateTime` -> `Date.parse`, which is lenient and host-dependent (`:184-189`, `:333-337`), so a loosely-parseable bad timestamp would pass green. The malformed fixture's primary assertion is a bad `action` (e.g. `toggle`). A datetime-rejection case is optional and, if added, must use an obviously-unparseable string (e.g. `recorded_at: "not-a-timestamp"`).
3. **Required-by-default item fields.** `action`, `extension_id`, `recorded_at` declare no `required: false`, so each log entry needs all three or the positive fixture self-fails with `extension_selection_log[i].<field>: required field is missing` (`.claude/hooks/validation/validate-yaml-frontmatter.ts:298-302`). The positive fixture must carry complete entries.
4. **Preservation test depends on a blueprint-mode triple.** `advancePhase()` returns null unless the state is `mode: blueprint` with a parseable `blueprint:`, `phase:`, and `current_phase_index:` (`.claude/hooks/infrastructure/hook-state.ts:1396-1400`); the `direct`-mode template will not advance. Reuse the known-good triple the sibling tests use and assert `advancePhase()` returned non-null before asserting field survival.
5. **YAML indentation.** The two new fields sit at the same 2-space indent as `workflow_state`/`resume_state_path`; `item_fields` children follow the existing nesting depth. Mis-indentation would misparse or silently demote the fields. Match the precedent fields exactly.

## Ordered Execution Structure

Execute in order; each step is independently verifiable.

### Step 1 - Schema fields (`.claude/schemas/state-workspace.schema.yaml`)

Insert both fields immediately after `resume_state_path` (after line 28, before `workspace`), keeping the small top-level runtime-state fields together per the planning Decision ("after the existing additive runtime fields"). Use a domain-only comment header `# Extension selection` matching the existing `# Batch tracking` / `# Last parallel execution result` style; do **not** embed the issue number in the schema (the schema records durable runtime concepts, not issue history).

```yaml
  # Extension selection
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

Do **not** add either field to `required_fields` (lines 5-11); do **not** add `items:` to `selected_extension_ids` (the validator keys per-entry checks off `item_fields` only - `.claude/hooks/validation/validate-yaml-frontmatter.ts:284` - so `items:` would be inert); do **not** bump `version:` (line 2).

### Step 2 - Seed template (`.claude/workflow/templates/workspace-state-template.md`)

Add two lines to the frontmatter, after `resume_state_path: null` (line 7):

```yaml
selected_extension_ids: []
extension_selection_log: []
```

Leave `_schema_version: "1.0.0"` (line 2) unchanged. Seeded states stay below `1.1.0` and continue validating through legacy-compat, so the existing "workspace state template validates" test stays green and no version reconciliation leaks into this leaf.

### Step 3 - Validation fixtures (`.claude/hooks/tests/test-validate-mode-source.ts`)

Add three tests alongside the existing template-validation test. Each calls `validateYamlFrontmatter` against a `.spec/workspaces/<name>/orchestrator/state.md` path so the workspace schema is selected, carries the schema's required base fields (`mode`, `phase`, `active_agent`, `blocked`, `last_updated`), and pins `_schema_version: "1.1.0"` so field validation actually runs:

- **without fields** (`1.1.0`, valid base fields, neither new field present) -> allowed. Proves the fields are optional at the enforcing layer, not merely tolerated via legacy-compat.
- **with fields** (`1.1.0`, `selected_extension_ids: ["ext-alpha"]`, one `add` and one `remove` `extension_selection_log` entry, each carrying all three item fields) -> allowed. Exercises the `item_fields` lane positively. Entries must be complete (item fields are required-by-default).
- **malformed log entry** (`1.1.0`, one log entry with `action: toggle`) -> rejected; assert the message contains `extension_selection_log[0].action: must be one of [add, remove]` (`.claude/hooks/validation/validate-yaml-frontmatter.ts:305-309`). Proves the enforcement is live.

Do **not** add a malformed-`selected_extension_ids` fixture (that enforcement intentionally does not exist in this leaf).

### Step 4 - Preservation proof (`.claude/hooks/tests/test-phase-advancement.ts`)

Add one test using the existing workspace-state write helper and the known-good blueprint-mode advancement setup the sibling tests use (`mode: blueprint`, a parseable `blueprint:`/`phase:`/`current_phase_index:` triple). Write the two new fields in flow style so they survive on a single line:

```
selected_extension_ids: ["ext-alpha"]
extension_selection_log: [{action: add, extension_id: ext-alpha, recorded_at: "2026-06-13T10:00:00Z"}]
```

Call `advancePhase()`, assert it returned non-null and advanced, then read the rewritten file and assert it still contains both field lines verbatim. This is structurally guaranteed today because `advancePhase()` rewrites only `current_phase_index`/`phase`/`active_skill` by regex and never re-serializes the frontmatter (`.claude/hooks/infrastructure/hook-state.ts:1424-1431`); the test guards a future refactor of that path.

### Step 5 - Verify

- `bun .claude/hooks/tests/test-validate-mode-source.ts`
- `bun .claude/hooks/tests/test-phase-advancement.ts`
- `bun run hooks:selftest` (required proof set; acceptance calls for existing hook self-tests to pass)
- `bun run hooks:typecheck` (additional verification; the touched tests are TypeScript)

## Review Addendum

2026-06-13 QA reviewer pass:

- [x] Confirmed the implementation stayed scoped to the four planned files and did not modify validator/runtime code.
- [x] Confirmed schema/template changes match the synthesized contract: optional top-level extension fields, empty template seeds, no version bump, no issue-numbered schema comment, and extension vocabulary only.
- [x] Checked for existing `.spec/**/state.md` files in the implementation worktree; none were present, and the workspace-state template validation remains green.
- [x] Reran the focused validation and phase-advancement tests in the implementation worktree.
- [x] Reran hook typecheck in the implementation worktree.
- [ ] Full `bun run hooks:selftest` remains red because of an unrelated ambient browser-pack documentation/schema parity failure: `.claude/skills/_shared/subroutines/connectors/browser-automation.md` publishes `render_pdf`, while the browser-pack schema/test surfaces are unchanged by this issue.

## Regression Checklist

### Workstream A - Schema fields
- [x] `selected_extension_ids` added after `resume_state_path`: `type: array`, `nullable: true`, writer-owned description, **no** `items:`, **no** `item_fields`.
- [x] `extension_selection_log` added: `type: array`, `nullable: true`, `item_fields` = `action` (enum `["add","remove"]`), `extension_id` (string), `recorded_at` (datetime, ISO8601).
- [x] Neither field added to `required_fields`; `version:` left at `1.1.0`; no validator `items:`/format code path added.
- [x] Domain-only `# Extension selection` comment; no issue number embedded.
- [x] "extension" vocabulary only; "plugin" appears in neither field name nor description.

### Workstream B - Seed template
- [x] `selected_extension_ids: []` and `extension_selection_log: []` added after `resume_state_path: null`.
- [x] `_schema_version: "1.0.0"` left unchanged.

### Workstream C - Validation proof
- [x] without-fields fixture at `1.1.0` with required base fields -> allowed.
- [x] with-fields fixture at `1.1.0` (ids + complete add/remove entries) -> allowed.
- [x] malformed-`action` fixture at `1.1.0` -> rejected; message asserts the enum error.
- [x] No malformed-`selected_extension_ids` fixture.

### Workstream D - Preservation proof
- [x] Blueprint-mode state carrying both new fields (flow style) survives `advancePhase()` verbatim; test asserts `advancePhase()` returned non-null first.

### Preservation constraints
- [x] Every existing workspace state validates unchanged.
- [x] No new persistence surface and no new state file.
- [x] No sequence-shaped field added.
- [x] `advancePhase()` and hook runtime behavior unchanged.
- [ ] `bun run hooks:selftest` and `bun run hooks:typecheck` pass.

## Rollout Notes

Additive, optional, and behind the version gate for template-seeded states - zero blast radius on existing workspaces. No migration: absent fields read as "no extensions selected," and existing states already validate via legacy-compat. Nothing to roll back beyond the four edits.

## Done Means

The workspace-state schema carries two additive optional top-level fields and the template seeds them empty; `extension_selection_log` per-entry shape is enforced by the existing validator lane and proven live by a malformed-`action` rejection fixture at `1.1.0`; `selected_extension_ids` is documented as writer-owned with format deferred to `06s`; both fields survive `advancePhase()` unchanged; every existing state still validates; and the hook self-tests pass - all with no version bump and no new validator code.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/workflow/templates/workspace-state-template.md`
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/hooks/tests/test-validate-mode-source.ts`
- `.claude/hooks/tests/test-phase-advancement.ts`

## Doc/Code Tensions

- `.claude/workflow/templates/workspace-state-template.md` stamps `_schema_version: "1.0.0"` while `.claude/schemas/state-workspace.schema.yaml` declares `version: "1.1.0"`. Confirmed against `validate-yaml-frontmatter.ts:214-223`: freshly-seeded states fall below the current version and enter the legacy-compat branch, which skips all field validation. The new fields' enforcement is therefore dormant for template-seeded states until the version gap is reconciled; this leaf records the gap and deliberately leaves reconciliation out of scope (operator opt-in #2 in `planning/plan.md`).
- Existing schema blocks (`active_batch`, `parallel_execution`, `last_parallel_group`) declare nested `fields:`/`items:` that the validator does not enforce (`validate-yaml-frontmatter.ts:267-271, 284`). The schema text implies deeper validation than the lane provides; this leaf avoids the same trap by dropping the decorative `items:` on `selected_extension_ids`.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Implementation synthesis written from the approved `planning/plan.md` decision plus both implementation consultant positions and rebuttals. Both consultants converged on the full execution shape; synthesis resolved three cosmetic micro-forks on evidence (domain-only `# Extension selection` comment with no issue number; placement immediately after `resume_state_path`; verification proof set = targeted tests + `hooks:selftest`, with `hooks:typecheck` as additional). Carried Claude's three rebuttal points: malformed fixture rejects on the `action` enum (not `recorded_at`, since `Date.parse` is lenient), positive log entries must be complete, and this brief is synthesized before execution. Line citations re-confirmed against the live validator and `advancePhase` this turn.
- 2026-06-13: QA reviewer pass completed in the implementation worktree. Focused validation, phase-advancement, and typecheck verification passed; full `hooks:selftest` remains blocked by an unrelated browser-pack documentation/schema parity failure outside this issue's changed files.
