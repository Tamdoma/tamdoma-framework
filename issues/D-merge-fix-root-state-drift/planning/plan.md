# Planning Plan: Fix Root State Mode Drift

## User Intent Snapshot

**Requested change.** Eliminate the drift between `/.spec/config.md`, `/.spec/orchestrator/state.md` (root activation sentinel), and `/.spec/workspaces/<name>/orchestrator/state.md` (workspace runtime state) on the `mode` field, so the three surfaces can never disagree after the documented init lifecycle (`/admin-project-init` -> `/admin-activate-workspace` -> `/admin-select-blueprint`) runs cleanly. Name exactly one authoritative surface for `mode` in framework docs and live framework surfaces, and remove the redundant write paths.

**Outcome sought.** After a fresh consumer project completes the three init-lifecycle commands, `/admin-project-status` and orchestrator session-resume both report Blueprint mode without any manual edit to `/.spec/orchestrator/state.md`. No file under `/.spec/` carries a `mode:` value that contradicts the authoritative surface. A PreToolUse validator hard-fails on Task spawn when a stale `mode:` field is detected on the root activation sentinel or when workspace `mode:` disagrees with `/.spec/config.md`, with stable error codes that name the field and the files. Legacy consumer projects are auto-migrated on session-start without hard-fail.

**Why this matters now.** The drift was observed live on a fresh project: `/.spec/config.md` and the active workspace runtime state both reported `mode: blueprint`, but the root activation sentinel still reported `mode: direct` (carried verbatim from `.claude/workflow/.spec-template/orchestrator/state.md`). The orchestrator therefore mis-reported the active mode on resume. The defect is framework-owned end to end: every surface, template, and skill involved ships with the framework checkout, and no consumer-app fix can close the gap.

**Constraints and exclusions.**

- No consumer-app fix is part of this issue. The manual root-state edit that worked around the original symptom is excluded from scope and must be reverted by the migration validator after the framework fix lands.
- The fix must not change phase enforcement, `current_phase_index`, `active_skill`, `revision`, parallel-execution semantics, checkpoint-gate behavior, blueprint resolution, workspace activation logic, or `specPath` routing. Only the `mode` field shape and the surrounding write-and-read contract change.
- The fix must be backwards-compatible for existing consumer projects: the migration must accept pre-existing root state files that still carry `mode:` and rewrite them on first encounter after the framework update, never hard-fail the project.
- Naming: the framework term is `mode` (Direct mode and Blueprint mode), per `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md`. Do not introduce alternative terms such as `workflow_state` or `runtime_mode`. `workflow_state` is a distinct field tracking state-machine transitions and is unaffected.

**Decision trigger.** Both consultants converged on Option 1 with no material fork remaining after one rebuttal round plus an explicit round-2 pass. The decision is therefore finalized below without further user escalation.

## Scope

In scope:

- The `mode` field shape, ownership, and write-path across `/.spec/config.md`, `/.spec/orchestrator/state.md` (root activation sentinel), and `/.spec/workspaces/<name>/orchestrator/state.md` (workspace runtime state).
- The init-lifecycle skills `admin-project-init`, `admin-activate-workspace`, and `admin-select-blueprint`, specifically the steps that touch root or workspace state files and the templates they copy.
- The orchestrator startup runbook ordering of reads for `mode` and the doc text that names the source of truth.
- A PreToolUse drift-detection validator that fails loud on Task spawn when the surfaces disagree.
- A migration helper integrated into `ensure-spec-exists.ts` that strips legacy root-sentinel `mode:` on first encounter and logs the correction.
- The state-and-modes runbook and the state-template documentation, so the shape change is reflected in the template and in `state-and-modes.md`.
- The framework state schema at `.claude/schemas/state.schema.yaml`, which currently lists `mode` as a required field for `state.md` and applies one shape to both surfaces. Split into root-state and workspace-state schemas with path-aware routing in `validate-yaml-frontmatter.ts`.
- `admin-project-status` SKILL.md description plus its live runtime path, so both the prose and the implementation read `mode` from `/.spec/config.md`.
- A new workspace-runtime template at `.claude/workflow/templates/workspace-state-template.md` (outside the `.spec-template/` tree that is recursively copied into consumer root `/.spec/`), so the seeding path in `ensure-spec-exists.ts` no longer shares one template across two surfaces.

Out of scope:

- Any consumer-project local cleanup, including the manual root-state edit that was used as the workaround in the observed repro.
- Any change to phase, `current_phase_index`, `active_skill`, `revision`, parallel-execution, or checkpoint-gate semantics.
- Blueprint resolution, workspace activation logic, and `specPath` routing rules. Those are correct as written and only need to keep working under the new field shape.
- Removing workspace `mode:` entirely. Workspace `mode:` is the Blueprint-mode discriminator used by `posttool-task.ts`, `phase-actor.ts`, and several other hook surfaces; it stays as a permanent derived cache of `/.spec/config.md` and is enforced for parity by the drift detector. A future issue may consolidate hook reads onto `/.spec/config.md` if warranted, but that is not part of this fix.

## Non-Goals

- Renaming `mode` to anything else.
- Refactoring `state.md` frontmatter beyond removing the `mode:` line from the root sentinel.
- Splitting `state.md` into multiple files.
- Changing how `admin-project-status` reports other fields (phase, blueprint, active skill).
- Touching the workspace state's `mode:` write path; `admin-select-blueprint` Step 5 already writes it correctly through `specPath('orchestrator', 'state.md')`.
- Building a parallel "startup validator" surface. Enforcement reuses existing PreToolUse hooks; migration reuses `ensure-spec-exists.ts`.

## Deliverables

- A single, named source of truth for `mode` declared in `.claude/workflow/orchestrator/state-and-modes.md` and `.claude/workflow/orchestrator/startup.md`: `/.spec/config.md`.
- Updated `.claude/workflow/.spec-template/orchestrator/state.md` with `mode:` removed.
- New `.claude/workflow/templates/workspace-state-template.md` carrying the workspace-shape frontmatter (`mode:`, `blueprint:`, `phase:`, `current_phase_index:`, `active_skill:`, `revision:`, `workflow_state:`).
- Updated `.claude/workflow/templates/state-template.md` so the root-state YAML example does not include `mode:`; a labeled workspace-state sibling example is added.
- Updated `.claude/hooks/infrastructure/ensure-spec-exists.ts`: workspace seeding sources from the new workspace template; a legacy-`mode:` stripper runs on first encounter and logs to `/.spec/learnings/corrections.md`.
- Split state schema: `.claude/schemas/state-root.schema.yaml` (no `mode`) and `.claude/schemas/state-workspace.schema.yaml` (includes `mode`).
- Updated `.claude/hooks/validation/validate-yaml-frontmatter.ts` `getSchemaForPath()` with path-aware routing for `state.md` that runs BEFORE the basename `SCHEMA_MAP` check.
- New `.claude/hooks/validation/validate-mode-source.ts` drift detector, registered as a PreToolUse rule on Task spawn following the pattern of `validate-phase-sequence.ts` and `validate-state-transition.ts`. Stable error codes: `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD`, `MODE_DRIFT_WORKSPACE_VS_CONFIG`.
- Updated `admin-project-init`, `admin-activate-workspace`, and `admin-select-blueprint` SKILL.md files with explicit `Owns: ... / Does not write: ...` declarations for each `mode`-bearing surface they touch.
- Updated `admin-project-status` SKILL.md description and Process section naming the read order; verified runtime path (orchestrator inline or delegate) follows the same order.
- Tests under `.claude/hooks/tests/`: `test-validate-mode-source.ts`, `test-migrate-mode-source.ts`.
- Reference-index parity update at `.claude/docs/reference-index.md` for the new validator file and the two new schema files.
- Doc sweep across `.claude/docs/concepts.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/architecture.md` for stale `mode` source-of-truth wording.

## Inputs Reviewed

- `issues/P-synth-fix-root-state-drift/seed-report.md` (imported portable seed report; canonical source artifact).
- `issues/P-synth-fix-root-state-drift/planning/claude.md` (Claude's independent planning position plus owned rebuttal addendums round 1 and round 2).
- `issues/P-synth-fix-root-state-drift/planning/codex.md` (Codex's independent planning position plus owned rebuttal addendum and second-round response).
- `.claude/docs/reference-index.md` (top-level docs index; consulted for Skills, Documentation, Workflow, Schemas, Hooks sections).
- `.claude/docs/llm-context.md` (vocabulary surface).
- `.claude/docs/framework-overview.md` (vocabulary surface and init-lifecycle narrative; control-plane vs runtime separation).
- `.claude/docs/architecture.md` (ownership model).
- `.claude/docs/validation.md` (enforcement-layer doc; PreToolUse and PostToolUse hooks as the canonical surfaces).
- `.claude/workflow/orchestrator.md` (orchestrator contract).
- `.claude/workflow/orchestrator/startup.md` (resume-gate read order; explicitly reads `/.spec/config.md` first for `mode`).
- `.claude/workflow/orchestrator/state-and-modes.md` (names Blueprint and Direct modes; silent on source of truth today).
- `.claude/workflow/templates/state-template.md` (documents root state shape; includes `mode:` example).
- `.claude/workflow/.spec-template/orchestrator/state.md` (ships `mode: direct` as templated default).
- `.claude/workflow/.spec-template/config.md` (ships `mode: direct`).
- `.claude/skills/admin-project-init/SKILL.md`, `admin-activate-workspace/SKILL.md`, `admin-select-blueprint/SKILL.md`, `admin-project-status/SKILL.md`.
- `.claude/schemas/state.schema.yaml`.
- `.claude/hooks/infrastructure/paths.ts` (`specPath`, `rootSpecPath`).
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` (shared-template seeding path; `copyFolderSync` recursive copy of `.spec-template/` into root `/.spec/`).
- `.claude/hooks/posttool/posttool-task.ts` (workspace `mode:` reader and Blueprint-mode discriminator).
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` (`SCHEMA_MAP` basename routing; `getSchemaForPath()`).
- `.claude/hooks/validation/validate-phase-sequence.ts`, `validate-state-transition.ts` (PreToolUse Task-spawn enforcement pattern).

## Findings

1. **Three named surfaces today can carry `mode`.** Verified against `.claude/workflow/.spec-template/config.md` line 4, `.claude/workflow/.spec-template/orchestrator/state.md` line 4, and the runtime equivalent that `admin-select-blueprint` writes through `specPath('orchestrator', 'state.md')` (which routes to workspace state when a workspace is active, per `.claude/hooks/infrastructure/paths.ts` line 152). No skill in the documented init lifecycle ever updates the root sentinel's `mode:` after `admin-project-init` materialized it.
2. **`startup.md` already treats `/.spec/config.md` as authoritative for `mode`.** Line 25 explicitly reads `/.spec/config.md` first and confirms `mode: blueprint`. The resume gate then reads the root sentinel for `workspace:` and the workspace state for `blueprint`, `phase`, `current_phase_index`. The doc-level intent already aligns with the decision.
3. **`state-and-modes.md` is silent on the source of truth.** It names the modes and the gate summary, but does not declare which named surface owns `mode`. This silence is what licenses the root sentinel to carry a stale `mode:` value indefinitely.
4. **`state-template.md` documents `mode:` on the root state's YAML frontmatter.** This is the documentation surface that licenses the redundant field. Both the doc and the live `.spec-template/orchestrator/state.md` must change together.
5. **`state.schema.yaml` requires `mode` as a state-file field.** Line 5 lists `mode` in `required_fields` with `default: blueprint`. The schema applies to `state.md` frontmatter today; both surfaces share one schema.
6. **`admin-project-status` SKILL.md description is underspecified.** Line 3 says "Display current project status from state.md including mode" without naming which file. The live runtime path must be verified separately because the SKILL.md is only 21 lines and likely delegates to the orchestrator or another runtime reader.
7. **No existing hook enforces `mode` parity.** A grep of `.claude/hooks/validation/*.ts` finds no validator that compares `mode` across the three surfaces.
8. **`specPath` routing is correct as written.** The routing is correct; the field shape is the defect.
9. **Shared-template seeding is the highest-severity implementation constraint.** `ensure-spec-exists.ts` lines 87-122 use the single template `.claude/workflow/.spec-template/orchestrator/state.md` to seed both surfaces: line 94 copies the entire `.spec-template/` tree (including this file) recursively into root `/.spec/` via `copyFolderSync`, and line 113 copies the same template file to seed the lazy workspace runtime state. A naive `mode:` deletion would remove the field from both surfaces and break the Blueprint-mode discriminator in `posttool-task.ts` line 307 (which is fed by the regex on line 125). The decision below resolves this by splitting the templates and placing the workspace template outside the `.spec-template/` tree.
10. **Schema routing has a hard prerequisite.** `validate-yaml-frontmatter.ts` lines 51-56 map by basename, and lines 89-95 check basename first. Both `/.spec/orchestrator/state.md` and `/.spec/workspaces/<name>/orchestrator/state.md` route to the same schema today. The schema split therefore requires path-aware routing in `getSchemaForPath()` to land BEFORE the basename match.
11. **Migration burden is real but bounded.** Every existing consumer project that ran `admin-project-init` before this fix has a root state file with `mode:` baked in. The migration helper accepts those files and strips the `mode:` line on first encounter via `ensure-spec-exists.ts`, without hard-failing the project.

## Synthesis Judgment

Both consultants independently chose Option 1 (drop `mode:` from the root sentinel; name `/.spec/config.md` authoritative) and rejected Option 2 (keep `mode:` plus parity hook). Both grounded the choice in three shared live-framework facts: the resume gate already reads `/.spec/config.md` first; the documented ownership boundary separates control plane from runtime; the root sentinel's `mode:` field has no owner in the current skill chain.

The rebuttal round produced three concrete technical corrections from Codex, all of which Claude accepted in round 2:

- **B1 file placement.** Claude's initial placement at `.claude/workflow/.spec-template/orchestrator/workspace-state.md` would have leaked into consumer root `/.spec/orchestrator/workspace-state.md` via `copyFolderSync`. The correct placement is `.claude/workflow/templates/workspace-state-template.md`, alongside the existing template registry (`state-template.md`, `handoff-template.md`, `skill-log-template.md`, `batch-manifest-template.yaml`) which is not copied wholesale into consumer state. The synthesis accepts the corrected placement.
- **Validator integration points.** "Startup validator" risked specifying a policy with no guaranteed runtime caller. The drift detector is registered as a PreToolUse rule on Task spawn (following `validate-phase-sequence.ts`/`validate-state-transition.ts`). The migration helper is integrated into `ensure-spec-exists.ts`, which is the existing startup-adjacent pre-operation path. The synthesis accepts both integration points.
- **Schema-split routing prerequisite.** The schema split requires path-aware routing in `validate-yaml-frontmatter.ts` `getSchemaForPath()` that runs before the basename `SCHEMA_MAP` check. The synthesis accepts this as a hard prerequisite of the schema split.

The only Round 1 fork was Fork 1 (workspace `mode:` long-term role). Codex's round-2 response explicitly withdrew the transitional framing and accepted Claude's "permanent derived runtime cache" framing on the same host-codebase grounds Claude cited (the planning brief's no-phase-enforcement-change constraint). The synthesis records workspace `mode:` as a permanent derived runtime cache of `/.spec/config.md`, enforced for parity by the drift detector. A future issue may consolidate the hook reads if appetite emerges; this issue does not pre-stage that refactor.

No real fork remains. `## Decision` below is final and ready for approval.

## Decision

Adopt **Option 1** with the corrections above. The merged contract:

1. **Source of truth.** `/.spec/config.md` is the single authoritative source of truth for `mode`. The root activation sentinel at `/.spec/orchestrator/state.md` does not carry `mode:`. The workspace runtime state at `/.spec/workspaces/<name>/orchestrator/state.md` carries a permanent derived `mode:` runtime cache that mirrors `/.spec/config.md` for the active workspace; it is enforced for parity by the drift detector on every Task spawn.
2. **Root sentinel shape.** `_schema_version`, `_created_with`, `last_updated`, `workspace`. No `mode`. No `phase`. No `active_skill`.
3. **Workspace runtime state shape.** All current fields, including `mode`, `blueprint`, `phase`, `current_phase_index`, `active_skill`, `revision`, `workflow_state`, `parallel_execution`.
4. **Template split (B1, revised placement).** New `.claude/workflow/templates/workspace-state-template.md` holds the workspace-shape frontmatter. The old `.claude/workflow/.spec-template/orchestrator/state.md` drops `mode:` and keeps only the minimal root shape. `ensure-spec-exists.ts` line 105 routes workspace seeding to the new file via `resolveInClaude('workflow', 'templates', 'workspace-state-template.md')`.
5. **Schema split.** `.claude/schemas/state-root.schema.yaml` and `.claude/schemas/state-workspace.schema.yaml`. `validate-yaml-frontmatter.ts` `getSchemaForPath()` is extended with path-aware routing for `state.md` BEFORE the basename `SCHEMA_MAP` check.
6. **Drift detector.** `.claude/hooks/validation/validate-mode-source.ts`, registered as a PreToolUse rule on Task spawn. Hard-fails with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` when the root sentinel still carries `mode:`, and with `MODE_DRIFT_WORKSPACE_VS_CONFIG` when workspace `mode:` disagrees with `/.spec/config.md`.
7. **Migration.** Integrated into `ensure-spec-exists.ts`. On first encounter, if the root sentinel carries `mode:`, the helper strips it and rewrites the file in place, appending a one-line entry to `/.spec/learnings/corrections.md` recording the rewrite and the original value. Never hard-fails. Idempotent on a clean root.
8. **Init-lifecycle SKILL.md ownership declarations.** Each of `admin-project-init`, `admin-activate-workspace`, and `admin-select-blueprint` gets an explicit `Owns: ... / Does not write: ...` block naming the `mode`-bearing surfaces it touches and the surfaces it must not write.
9. **`admin-project-status` disambiguation.** SKILL.md description names which file it reads for `mode` (`/.spec/config.md`), which for `workspace:` (root sentinel), and which for `blueprint`/`phase`/`active_skill` (workspace runtime via `specPath`, root fallback when no workspace). A Process section lists the read order verbatim. The live runtime reader is grepped for and confirmed to follow the same order.
10. **Docs sweep.** `state-and-modes.md` gets a new `## Source Of Truth` section. `startup.md` line 25 wording is tightened. `state-template.md` example is updated and gets a labeled workspace-state sibling. `reference-index.md` is updated for the new validator file and the two new schema files. Vocabulary surfaces (`concepts.md`, `framework-overview.md`, `llm-context.md`, `architecture.md`) are swept for stale `mode` source-of-truth wording.

This decision is ready to approve. The next durable step is `/tamdoma-implement-issue` on this synthesized planning brief; the issue prefix will then advance to `I-draft`.

## Detailed Checklist

### Workstream A — Source-of-truth contract declaration

- [ ] Add a `## Source Of Truth` section to `.claude/workflow/orchestrator/state-and-modes.md` naming `/.spec/config.md` authoritative for `mode`, stating that the root sentinel does not carry `mode:`, and stating that workspace `mode:` is a permanent derived cache.
- [ ] Update `.claude/workflow/orchestrator/startup.md` line 25 to read `Read /.spec/config.md — the authoritative source of truth for mode — and confirm mode: blueprint.` Sweep adjacent prose for any wording that implies the root activation sentinel carries `mode`.

### Workstream B — Template and seeding-path split

- [ ] Remove the `mode:` line from `.claude/workflow/.spec-template/orchestrator/state.md`. Keep `workspace:` and the schema header fields.
- [ ] Create `.claude/workflow/templates/workspace-state-template.md` carrying the workspace-shape frontmatter (`mode:`, `blueprint:`, `phase:`, `current_phase_index:`, `active_skill:`, `revision:`, `workflow_state:`, and the other current workspace-state fields).
- [ ] Update `.claude/hooks/infrastructure/ensure-spec-exists.ts` line 105: set `templateStatePath = resolveInClaude('workflow', 'templates', 'workspace-state-template.md')` when seeding workspace runtime state. Verify the root-bootstrap `copyFolderSync` path at line 94 is unaffected because the new template lives outside `.spec-template/`.
- [ ] Update `.claude/workflow/templates/state-template.md` so the YAML root example does not include `mode:`; add a clearly-labeled workspace-state sibling example.

### Workstream C — Schema split with path-aware routing

- [ ] Split `.claude/schemas/state.schema.yaml` into `state-root.schema.yaml` and `state-workspace.schema.yaml`. Root schema fields: `_schema_version`, `_created_with`, `last_updated`, `workspace`. Workspace schema fields: existing set including `mode`.
- [ ] Update `.claude/hooks/validation/validate-yaml-frontmatter.ts` `getSchemaForPath()` (lines 89-95) so path-aware routing for `state.md` runs BEFORE the basename `SCHEMA_MAP` lookup (lines 51-56). Route `/.spec/orchestrator/state.md` -> `state-root.schema.yaml`; route `/.spec/workspaces/*/orchestrator/state.md` -> `state-workspace.schema.yaml`.
- [ ] Grep the framework for references to `state.schema.yaml`; split or route as needed. If implementation discovers disproportionate external references that make the split too heavy, fall back to one schema with `mode` demoted to `optional_fields` plus a path-conditional rule. The split is the preferred contract; the conditional single schema is the explicit fallback.

### Workstream D — Init-lifecycle skill contracts

- [ ] Update `admin-project-init` SKILL.md Step 2 and terminal-state signal list: "Copies `.claude/workflow/.spec-template/orchestrator/state.md` byte-for-byte to `/.spec/orchestrator/state.md`. The template does not carry `mode:`; this skill never writes `mode:` to any file. `/.spec/config.md` carries the authoritative `mode` value and starts at `mode: direct` from `.claude/workflow/.spec-template/config.md`."
- [ ] Update `admin-activate-workspace` SKILL.md Step 6 and acceptance criteria: "Writes only `workspace:` to the root activation sentinel. Does not write `mode:` to any surface."
- [ ] Update `admin-select-blueprint` SKILL.md Step 4 and acceptance criteria: "Flips `/.spec/config.md` to `mode: blueprint`. This is the only authoritative `mode` write in the init lifecycle." Update Step 5 and acceptance criteria: "Writes blueprint execution state (including the derived `mode: blueprint` runtime cache) through `specPath('orchestrator', 'state.md')`, which resolves to the active workspace runtime state. Does not write `mode:` to the root activation sentinel."
- [ ] Add an explicit `Owns: ... / Does not write: ...` block to the acceptance criteria of each of the three init-lifecycle skills.

### Workstream E — `admin-project-status` disambiguation

- [ ] Update `.claude/skills/admin-project-status/SKILL.md` description to name which file it reads for `mode` (`/.spec/config.md`), which file it reads for `workspace:` (root activation sentinel), and which file it reads for `blueprint`/`phase`/`current_phase_index`/`active_skill` (workspace runtime via `specPath`, root fallback when no workspace).
- [ ] Add a short Process section listing the read order verbatim, mirroring the resume-gate order in `.claude/workflow/orchestrator/startup.md`.
- [ ] Grep the framework for the live runtime reader of `/admin-project-status`-style status reporting (orchestrator inline, delegate, subroutine, or script). Confirm it follows the documented read order. If it bypasses the order, update the runtime reader, not only the SKILL.md prose.

### Workstream F — Drift detector

- [ ] Add `.claude/hooks/validation/validate-mode-source.ts` registered as a PreToolUse rule on Task spawn, following the pattern of `validate-phase-sequence.ts` and `validate-state-transition.ts`.
- [ ] Validator behavior: read `/.spec/orchestrator/state.md`, `/.spec/workspaces/<active>/orchestrator/state.md` when a workspace is active, and `/.spec/config.md`. Hard-fail with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` if the root sentinel still carries a `mode:` key; hard-fail with `MODE_DRIFT_WORKSPACE_VS_CONFIG` if workspace `mode:` disagrees with `/.spec/config.md`. Each error message names the field, both file paths, the offending values, and the documented migration path.
- [ ] Register the validator in the existing enforcement engine.
- [ ] Add `.claude/hooks/tests/test-validate-mode-source.ts` covering: (a) clean fresh init (no drift), (b) drifted legacy root with stale `mode:`, (c) workspace vs config mismatch, (d) workspace-active vs no-workspace cases.

### Workstream G — Migration helper

- [ ] Extend `.claude/hooks/infrastructure/ensure-spec-exists.ts` with a legacy-`mode:` detector and stripper. On first encounter, if `/.spec/orchestrator/state.md` carries a `mode:` key, strip it, rewrite the file in place, and append a one-line entry to `/.spec/learnings/corrections.md` recording the rewrite and the original value.
- [ ] Confirm idempotency: a clean root is a no-op; a freshly migrated root is a no-op on the next call.
- [ ] Add `.claude/hooks/tests/test-migrate-mode-source.ts` covering: (a) legacy root with `mode: direct` and `/.spec/config.md` saying `mode: blueprint`, (b) idempotency on a clean root, (c) no-op on a freshly migrated root, (d) preservation of every other root-state field across the rewrite.

### Workstream H — Hook-reader coverage and grep sweeps

- [ ] Grep `.claude/hooks/` and `.claude/skills/` for `state.md.*mode` and `mode.*state.md`. Re-point stragglers at `/.spec/config.md` if any explicitly anchor `mode` reads to the root sentinel.
- [ ] Verify each named hook surface against the chosen contract: `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`, parallel default-subroutine inference, post-task progression in `.claude/hooks/posttool/posttool-task.ts`, and hook-state progression. Each must continue to read workspace `mode:` correctly under the new template shape (the workspace template still carries `mode:`, so behavior is preserved).
- [ ] Grep framework for references to `state.schema.yaml`; split or route as needed.

### Workstream I — Reference-index and documentation parity

- [ ] Update `.claude/docs/reference-index.md` for the new validator file (`validate-mode-source.ts`), the two new schema files (`state-root.schema.yaml`, `state-workspace.schema.yaml`), and the new template (`workspace-state-template.md`). Required by the framework's index-maintenance rule.
- [ ] Sweep `.claude/docs/concepts.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/architecture.md` for any prose that names the root activation sentinel as the `mode` source; update or remove that wording.

### Workstream J — Verification

- [ ] Run `bun run hooks:typecheck` after every TypeScript change.
- [ ] Run `bun run framework:verify` to confirm the broader framework verification pass still passes.
- [ ] Run the new validator tests under `.claude/hooks/tests/`.
- [ ] Manual end-to-end on a fresh sandbox project: `/admin-project-init` -> `/admin-activate-workspace test` -> `/admin-select-blueprint <bp>`. Confirm `/.spec/orchestrator/state.md` has no `mode:` key; confirm `/.spec/workspaces/test/orchestrator/state.md` has `mode: blueprint`; confirm `/admin-project-status` and orchestrator session-resume both report Blueprint mode; confirm a hand-rolled legacy state file with `mode: direct` triggers `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` on Task spawn and is healed by the migration helper on next `ensure-spec-exists.ts` call.

## Acceptance Criteria

- [ ] After running `/admin-project-init` -> `/admin-activate-workspace <ws>` -> `/admin-select-blueprint <bp>` on a fresh project, `/admin-project-status` and orchestrator session-resume both report Blueprint mode without any manual edit to `/.spec/orchestrator/state.md`.
- [ ] No file under `/.spec/` carries a `mode:` value that contradicts `/.spec/config.md`.
- [ ] `.claude/workflow/orchestrator/state-and-modes.md` and `.claude/workflow/orchestrator/startup.md` both name `/.spec/config.md` as the single authoritative source for `mode`, and that source matches the file actually written by `admin-select-blueprint`.
- [ ] A PreToolUse Task-spawn validator hard-fails when stale `mode:` drift is detected anywhere in `/.spec/` after blueprint selection, with stable error codes that name the field and the files.
- [ ] The three init-lifecycle SKILL.md files state explicitly which `mode`-bearing surfaces they own and which they must not write.
- [ ] `.claude/schemas/state-root.schema.yaml` and `.claude/schemas/state-workspace.schema.yaml` exist and are routed by path in `validate-yaml-frontmatter.ts`. `bun run hooks:typecheck` and `bun run framework:verify` both pass.
- [ ] `admin-project-status` SKILL.md and its live runtime reader both follow the documented read order.
- [ ] `.claude/docs/reference-index.md` is updated for the new validator file, the new schema files, and the new workspace template.
- [ ] The migration helper accepts pre-existing root state files that still carry `mode:` and rewrites them on first encounter, without behavioral regressions, logging the original value to `/.spec/learnings/corrections.md`.
- [ ] The workspace-runtime template `.claude/workflow/templates/workspace-state-template.md` does NOT appear in consumer root `/.spec/` after `/admin-project-init`. (Guard against the placement risk that motivated the B1 revision.)

## Done Means

- All three init-lifecycle skills, the orchestrator runbooks, the templates, the state schemas, `admin-project-status`, the drift detector, and the migration helper all agree on `/.spec/config.md` as the single authoritative source for `mode`.
- A fresh consumer project completing the documented init lifecycle never carries a stale `mode:` on any `/.spec/` surface, and no unintended workspace-template artifact appears under root `/.spec/`.
- An existing consumer project upgrading to this framework version is auto-migrated on first encounter, with no hard-fail on the legacy field.
- The framework's verification scripts (`bun run hooks:typecheck`, `bun run framework:verify`) and the new validator tests all pass.

## Framework Anchors

### Skills

- `.claude/skills/admin-project-init/SKILL.md` — Step 2 copies `/.spec/orchestrator/state.md` byte-for-byte from `.claude/workflow/.spec-template/orchestrator/state.md`. Terminal-state signal list does not name `mode`-ownership today; this fix adds an explicit `Owns / Does not write` declaration.
- `.claude/skills/admin-activate-workspace/SKILL.md` — Step 6 writes only `workspace:` to the root activation sentinel; never writes `mode:`. Acceptance criteria gain an explicit no-`mode`-write rule.
- `.claude/skills/admin-select-blueprint/SKILL.md` — Step 4 writes `mode: blueprint` to `/.spec/config.md`; Step 5 writes blueprint execution state through `specPath('orchestrator', 'state.md')`, which routes to the workspace runtime state when a workspace is active. Acceptance criteria gain an explicit ownership block.
- `.claude/skills/admin-project-status/SKILL.md` — Description today says "from state.md including mode" without naming which `state.md`. This fix names `/.spec/config.md` for `mode` and the workspace runtime via `specPath` for `blueprint`/`phase`/`active_skill`. Live runtime reader must be confirmed to follow the same order.

### Documentation

- `.claude/docs/reference-index.md` — Top-level docs index; updated to include the new validator file, the two new schema files, and the new workspace template.
- `.claude/docs/llm-context.md` — Vocabulary surface.
- `.claude/docs/framework-overview.md` — Vocabulary surface and init-lifecycle narrative; control-plane vs runtime separation.
- `.claude/docs/architecture.md` — Names `/.spec/orchestrator/` as the root activation sentinel and `/.spec/workspaces/<name>/orchestrator/` as the workspace runtime state.
- `.claude/docs/validation.md` — Names the framework's documented enforcement layers (PreToolUse and PostToolUse hooks plus dedicated validation rules).
- `.claude/docs/concepts.md` — Swept for stale `mode` source-of-truth wording.

### Workflow

- `.claude/workflow/orchestrator.md` — Lists the init commands and the runbook trigger map; references `state-and-modes.md`.
- `.claude/workflow/orchestrator/startup.md` — Resume procedure reads `/.spec/config.md` first for `mode` (line 25); line wording tightened by this fix.
- `.claude/workflow/orchestrator/state-and-modes.md` — Gains a new `## Source Of Truth` section.
- `.claude/workflow/templates/state-template.md` — Root example loses `mode:`; gains a labeled workspace-state sibling.
- `.claude/workflow/templates/workspace-state-template.md` — New file; holds the workspace-shape frontmatter; placed outside `.spec-template/` so it does not leak into consumer root `/.spec/` via the recursive `copyFolderSync` at `ensure-spec-exists.ts` line 94.
- `.claude/workflow/.spec-template/orchestrator/state.md` — Loses the `mode:` line; keeps `workspace:` and schema header fields.
- `.claude/workflow/.spec-template/config.md` — Unchanged; remains the authoritative `mode` surface in the consumer project.

### Principles

- None consulted for this planning pass. No principles file in `.claude/skills/_principles/` governs state-file shape or mode-field ownership.

### Root Artifacts

- `.claude/schemas/state.schema.yaml` — Split into `state-root.schema.yaml` and `state-workspace.schema.yaml` by this fix.
- `.claude/hooks/infrastructure/paths.ts` — `specPath()` and `rootSpecPath()` semantics confirmed correct; no change required.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` — Lines 87-122 are the shared-template seeding path; workspace seeding is repointed at the new workspace template; legacy-`mode:` stripper is added to the same module as the migration path.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `getSchemaForPath()` extended with path-aware routing for `state.md` before the basename `SCHEMA_MAP` check.
- `.claude/hooks/validation/validate-phase-sequence.ts`, `validate-state-transition.ts` — Established pattern that the new drift detector follows for PreToolUse Task-spawn registration.
- `.claude/hooks/validation/validate-mode-source.ts` — New file by this fix.
- `.claude/hooks/posttool/posttool-task.ts` — Reads workspace `mode:` at line 113 and uses it at line 307 as the Blueprint-mode discriminator; behavior preserved by keeping `mode:` in the workspace template.

## Doc/Code Tensions

- `.claude/workflow/orchestrator/startup.md` line 25 names `/.spec/config.md` operationally authoritative for `mode`, but `.claude/workflow/.spec-template/orchestrator/state.md` and the root state file copied from it still declare a `mode:` field. **Resolved term:** the `mode` source of truth is `/.spec/config.md`. The root activation sentinel does not carry `mode`. The merged plan removes the field from the template and root sentinel.
- `.claude/workflow/templates/state-template.md` shows a `mode: blueprint` example in the root-state YAML frontmatter, implying the root state carries `mode`. **Resolved term:** the doc is updated alongside the runtime template.
- `.claude/skills/admin-select-blueprint/SKILL.md` acceptance criteria never mention the root activation sentinel's `mode` field. **Resolved term:** root sentinel ownership is now declared explicitly by the merged plan: `admin-select-blueprint` writes `mode: blueprint` to `/.spec/config.md` and to workspace runtime state via `specPath`; it does not write to the root sentinel.
- `.claude/skills/admin-project-status/SKILL.md` says "from state.md including mode" without naming which `state.md`. **Resolved term:** the merged plan names `/.spec/config.md` for `mode` and the workspace runtime via `specPath` (root fallback when no workspace) for `blueprint`/`phase`/`active_skill`, and requires the live runtime reader to follow the same order.
- `.claude/schemas/state.schema.yaml` lists `mode` in `required_fields` and applies one shape to both root sentinel and workspace state. **Resolved term:** the schema is split into `state-root.schema.yaml` (no `mode`) and `state-workspace.schema.yaml` (includes `mode`), with path-aware routing in `validate-yaml-frontmatter.ts` `getSchemaForPath()` before the basename `SCHEMA_MAP` check. Conditional single schema is documented as the explicit fallback.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` lines 87-122 use one template to seed two surfaces with different shapes. **Resolved term:** workspace seeding is repointed at the new `.claude/workflow/templates/workspace-state-template.md`, placed outside the recursively-copied `.spec-template/` tree.
- `.claude/docs/validation.md` documents PreToolUse and PostToolUse hooks as the enforcement layers; "startup validator" was ambiguous. **Resolved term:** the drift detector is a PreToolUse rule on Task spawn following the existing `validate-phase-sequence.ts`/`validate-state-transition.ts` pattern; migration is integrated into `ensure-spec-exists.ts`.

## Addendum Log

- Imported from `issues/P-draft-fix-root-state-drift/seed-report.md` on 2026-05-14. Carried forward the report's user intent snapshot, observed symptom, expected behavior, violated framework intent, broken systemic contract, recommended direction, scope, constraints, and acceptance criteria; reshaped into the canonical planning brief structure.
- Rewritten on 2026-05-14 under the `tamdoma-consult-issue` framework-anchor methodology. Added `## Framework Anchors` (grouped by Skills, Documentation, Workflow, Principles, Root Artifacts) and expanded `## Doc/Code Tensions` with resolved terms. Vocabulary checked against `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md`: all uses of `mode`, `Blueprint mode`, `Direct mode`, `root activation sentinel`, `workspace runtime state`, `init lifecycle`, and `control plane` align with the framework's published vocabulary.
- Synthesized on 2026-05-14 from `planning/claude.md` (Claude's independent position plus rebuttal addendums round 1 and round 2) and `planning/codex.md` (Codex's independent position plus rebuttal addendum and second-round response). Both consultants converged on Option 1 in their independent positions. The rebuttal round produced three concrete technical corrections from Codex (B1 file placement, validator integration points, schema-split path-aware routing prerequisite), all of which Claude accepted in round 2. The only Round 1 material fork — workspace `mode:` long-term role — was resolved in Codex's round-2 response when Codex accepted Claude's "permanent derived runtime cache" framing on host-codebase grounds (the planning brief's no-phase-enforcement-change constraint). No real fork remains; `## Decision` is final and ready for approval. The brief was rewritten in place to integrate the synthesis: `## Decision Framing` was removed (the framing is now resolved into `## Decision`), `## Synthesis Judgment` was added, `## Detailed Checklist` was reshaped into ten workstreams (A-J) reflecting the merged contract, and `## Acceptance Criteria` plus `## Deliverables` were tightened to match. Framework grounding for the synthesis: `.claude/docs/reference-index.md`, `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/validation.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/templates/state-template.md`.
