# Seeded Framework Issue

Slug: `runtime-mini-blueprint-gap`
Ownership: framework-owned
Date: 2026-05-14

## User Intent Snapshot

The operator wants an operator-invocable framework affordance for executing a multi-phase change against an active workspace without creating a permanent blueprint artifact. The change must flow through the framework's existing orchestration machinery — handoffs, Task spawn, library injection, per-phase logs, state-machine progression, verification gates, and halt runbook — but the multi-phase plan itself must be transient (exists only during one execution, leaves no new file types or folders on disk).

The skill must be a pure planner: it accepts a single freeform operator prompt as input, emits its plan inside its standard execution log, and returns. The orchestrator picks up the plan from the log and walks it phase-by-phase using existing invoke-contract behavior. No new state-machine modes, no new handoff schema fields, no new gate types, no new artifact directories.

## Observed Symptom

When an operator needs to apply a coherent multi-layer change (e.g., add a feature that spans data files, a new component, a new page, plus wiring edits across nav and footer), the framework offers exactly two sanctioned paths and neither fits:

1. A single `targeted/apply-change` invocation on `dev-build-astro` with the entire change crammed into one `objective` field. This works, but: it collapses logically distinct sub-phases (data → component → page → wire → verify) into a single Task with one execution log, one verification pass, and no per-phase state-machine row; the prose objective becomes very long and harder to audit; the operator loses the framework's phase-boundary semantics (per-phase logs, per-phase verify, per-phase halt-and-resume).
2. Authoring a full blueprint via `meta-create-blueprint` and selecting it via `admin-select-blueprint`. This works for project-class playbooks but is far too heavy for a one-off change: it permanently writes a blueprint file under `.claude/workspaces/<pkg>/blueprints/`, requires workspace-package shape compliance, and is not what a transient ad-hoc multi-phase change calls for.

The framework's own vocabulary surface (`framework-overview.md`, `llm-context.md`) presents the hierarchy as `workspace > blueprint > phase > skill > subroutine`, where "phase" is the unit at which the orchestrator writes a handoff, spawns a Task, and verifies an outcome. Today, an operator can reach "phase-level execution" only by accepting blueprint-level permanence. There is no operator-invocable, transient, single-execution path that produces a sequence of phases.

## Expected Behavior

The framework should offer an admin skill the operator can invoke with a single freeform prompt — for example `/admin-design-mini-blueprint <prompt>` — that:

- Resolves the active workspace from existing runtime state (no `output_path`/`project_name` argument required).
- Inspects the active project at the workspace's `artifact_root` to ground its plan in the real codebase.
- Writes a standard execution log at the conventional log path (`.spec/workspaces/<active>/logs/admin/admin-design-mini-blueprint/<date>-<slug>.md`) containing a structured `## Phase Plan` block plus the standard log sections plus a new `## Codebase Findings` section recording the surfaces the planner inspected.
- Returns `DONE` + `Log: <path>` via the standard Task return contract.

After the skill returns, the orchestrator's existing post-Task behavior (read log, verify deliverables, decide next action — `invoke-contract.md` Steps 7–8) must recognize the `## Phase Plan` block in the log, present it to the operator, require a PROCEED authority token (existing User Authority Gate, `invoke-contract.md` Step 4), and then walk the plan phase by phase: one handoff written per phase under the existing `handoffs/` directory, one Task spawned per phase, standard verify-after-each pattern, standard `state-and-modes.md` transitions, standard `halt.md` behavior on failure.

When the last phase verifies, the orchestrator records its standard Recent-Actions row in state.md. Nothing is left to clean up — the only artifacts produced are normal handoffs and logs, indistinguishable from any other Task execution. The transient mini-blueprint exists only inside that one log file's `## Phase Plan` section; it occupies no new directory, no new state-machine field, no new gate type.

## Violated Framework Intent

The framework's `concepts.md`/`framework-overview.md`/`llm-context.md` vocabulary surfaces define a hierarchy in which **phases are the unit at which the orchestrator manages multi-step work**. Skills are deliberately single-outcome (per the three scope gates in `llm-context.md`: direct ask, single outcome, single reason to change), and the orchestrator is the project manager that sequences phases.

That contract holds for execution. It does not hold for **plan production**. Today, multi-phase plans can only be produced by:

- `meta-create-blueprint`, which produces a permanent blueprint artifact at `.claude/workspaces/<pkg>/blueprints/<name>.md`, or
- the orchestrator itself, drafting an ad-hoc objective inline (as happened with this project's attorney-testimonials feature: the orchestrator wrote one handoff with the entire feature scope inside `objective`, bypassing phase boundaries altogether).

Both options violate the spirit of "skills do work, orchestrator orchestrates": permanent blueprints are too heavy for one-off changes, and ad-hoc inline planning by the orchestrator makes the orchestrator do skill-shaped planning work that should belong to a single-outcome planner skill. The missing affordance is **a planner skill whose one outcome is a transient multi-phase plan for one execution** — the same shape contract every other skill obeys, applied to the planning category.

## Why This Is Framework-Owned

This is framework-owned for three reasons:

1. **The fix is entirely inside `.claude/`**: a new admin skill folder (`.claude/skills/admin-design-mini-blueprint/`) and a small orchestrator-runbook addition. No consumer-project file is touched to fix the framework.
2. **The contract defect is framework-vocabulary-level**: the gap is in the hierarchy the framework defines for itself. Consumer projects experience the symptom (no clean way to declare multi-phase ad-hoc work), but the missing abstraction is the framework's responsibility to provide.
3. **The user-intent signal is reproducible across consumers**: every consumer project that grows past initial build into ongoing feature work will hit the same gap. The attorney-testimonials feature on this project is one instance; it is evidence, not scope.

## Broken Systemic Contract

The framework's stated skill/blueprint/phase contract is:

- A **blueprint** is a permanent multi-phase playbook for a project class.
- A **phase** is the orchestrator's unit of multi-step management.
- A **skill** produces exactly one outcome and is single-reason-to-change.
- A **subroutine** is a reusable technique inside a skill.
- The orchestrator owns phase sequencing, handoff writing, Task spawning, and verification.

The defect: there is no skill whose one outcome is "a transient phase plan for one execution against the active workspace". Operators can request multi-phase work only by inflating it to a full blueprint or by deflating it into a single `targeted/apply-change`. The hierarchy lacks a planner-skill tier between subroutine-level focused change and blueprint-level permanent playbook.

A correctly-shaped skill answering this contract gap:

- Passes the three skill-scope gates (direct-ask: operator names it; single outcome: a phase plan; single reason to change: only if multi-phase plan shape evolves).
- Produces standard framework artifacts only (handoff JSON in, execution log out — both at conventional paths).
- Triggers standard orchestrator behavior (invoke-contract Steps 1–8, halt.md on failure).
- Adds no new state-machine modes, schema fields, gate types, or artifact directories.
- Reuses the User Authority Gate (PROCEED) at exactly one new spot: between plan emission and phase-1 spawn.

## Scope Of The Framework Problem

The framework changes required:

1. **New admin skill** at `.claude/skills/admin-design-mini-blueprint/` containing:
   - `SKILL.md` with the standard frontmatter (`name`, `version`, `_schema_version: "3.0.0"`, `description` 40–80 words, `model`, `tools`, `output-type: log`, `workspace`).
   - An input manifest declaring a single required input: `operator_prompt` (string).
   - A `Process` section beginning with `Step 0: Load Handoff (BLOCKING)` per skill conventions.
   - Steps that: (a) resolve the active workspace from runtime state; (b) inspect the active project under the workspace's `artifact_root`; (c) emit the standard execution log with sections `## Summary`, `## Codebase Findings`, `## Phase Plan`, `## Decisions`, `## Handoff Notes`.
   - `## Phase Plan` shape: YAML-like list, each entry containing `phase` (slug), `skill` (controlled skill name), `subroutines` (array of `partition/name` strings), `objective` (block-scalar prose), `checkpoint` (bool).
   - A documented soft preference that code-touching phases route to `dev-build-astro` with appropriate subroutines (chiefly `targeted/apply-change`), without hard enforcement.

2. **Orchestrator-runbook addition** describing how the orchestrator handles a log whose body contains a `## Phase Plan` block. The runbook (new file at `.claude/workflow/orchestrator/mini-blueprint-plan.md`, or a clearly-scoped section appended to `delegation.md` or `invoke-contract.md`) must specify:
   - Parsing the `## Phase Plan` YAML-like block out of the log.
   - Presenting the parsed plan to the operator and requiring a PROCEED authority token before phase 1.
   - Walking the plan: one handoff per phase, written under the existing `handoffs/` path; one Task spawn per phase via the existing invoke-contract; standard verify-after-each per `verification.md`.
   - Standard `halt.md` on any phase failure or HALT; no new halt semantics.
   - State-machine treatment: each phase recorded as a standard Recent-Actions row in `state.md`; no new field, no new mode, no `phase_reset` interaction beyond what already exists.

3. **Naming-convention note (optional)**: `naming-convention.md` declares verb-first slugs and a controlled-verb table. `design` maps to "Plan structure" and is the strict match for this skill's outcome. Adopting it as the verb for this skill (`admin-design-mini-blueprint`) keeps the framework strict to its own convention; no documentation change is required.

Out of scope:

- No new state-machine mode (no "mini-blueprint mode" — execution remains `direct` or `blueprint` exactly as before).
- No new handoff schema fields (each phase's handoff is a normal `handoff-v1` document; the plan-walking orchestrator copies `skill`, `subroutines`, `objective`, and `checkpoint` from each `## Phase Plan` entry into a standard handoff).
- No new artifact directory under `.spec/workspaces/<name>/orchestrator/` (the plan lives in the planner's log; nothing else is created).
- No new gate type (the plan-approval pause reuses the existing User Authority Gate).
- No new library or principle file (the skill loads `_principles/principles-admin.md` if present, or none if the admin category has no principles file, consistent with other admin skills).

## Recommended Direction

The fix is a single new admin skill plus one small orchestrator-runbook addition. Suggested staging:

1. Author the skill following the standard `meta-create-skill` shape: folder, `SKILL.md`, optional `kit/quickref.md`, no subroutines required for v1.
2. Author the orchestrator runbook section/file describing plan-parsing, plan-approval gate, plan-walking, and halt behavior. Treat it as a peer to `delegation.md` so the orchestrator's reading order naturally includes it when a log contains a `## Phase Plan` block.
3. Confirm the skill passes the catalog-registry self-test (`bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint`) and appears in the registry alongside other admin skills.
4. Provide a single canonical example of the produced `## Phase Plan` block in either the skill's `kit/quickref.md` or the new orchestrator runbook so downstream tooling (and the orchestrator itself) has a parseable reference.

The skill should never spawn another skill. The orchestrator owns all per-phase Task spawning. This preserves the framework's "skills do work, orchestrator orchestrates" boundary.

## Acceptance Criteria

A valid implementation satisfies all of:

- An operator-invocable command `/admin-design-mini-blueprint <prompt>` exists and is wired through the standard handoff + Task path (no native `Skill`-tool invocation; canonical Task spawn per `invoke-contract.md`).
- The skill accepts exactly one operator-supplied freeform input (`operator_prompt`) plus framework-resolved workspace context; no `output_path` or `project_name` is required from the operator.
- The skill produces a standard execution log at the conventional path, with `## Summary`, `## Codebase Findings`, `## Phase Plan`, `## Decisions`, `## Handoff Notes`. The `## Phase Plan` block is parseable YAML-like content with per-phase `phase`, `skill`, `subroutines`, `objective`, `checkpoint` fields.
- The orchestrator, on reading a log with `## Phase Plan`, pauses for a single PROCEED authority gate before phase 1.
- On PROCEED, each phase is executed as a normal `handoff-v1` Task spawn against the existing `handoffs/` directory; per-phase verification follows `verification.md`; per-phase state updates follow `state-and-modes.md`.
- On any phase HALT or failure, the standard `halt.md` runbook governs behavior; no new halt semantics.
- No new directories are created under `.spec/` for the mini-blueprint plan itself; the plan is the `## Phase Plan` section of one existing-shape log file and lives nowhere else.
- The skill name `admin-design-mini-blueprint` complies with `naming-convention.md`: lowercase, hyphen-separated, controlled-verb-first, 3 tokens after prefix.
- Registry self-test passes; the skill appears in `reference-index.md` after merge.

## Constraints And Exclusions

- The skill is framework-only. It does not change anything in `website/`, `integrations/`, or any consumer-project surface.
- No retroactive change to existing blueprints, skills, handoff schema, gate types, or state-machine modes.
- The mini-blueprint construct is transient by design. Implementations that persist a separate plan artifact under `.spec/workspaces/<name>/orchestrator/mini-blueprints/` or that introduce a `mini_blueprint:` block in `state.md` frontmatter are out of scope and should be rejected at consult-issue planning time.
- Phase composition is the planner's responsibility; phase-skill whitelisting is a soft documentation preference, not a hard runtime enforcement. The orchestrator must continue to invoke whatever `skill` the parsed plan specifies, provided that skill is registered in the catalog.
- No back-and-forth interview behavior inside the skill. The skill receives the operator's prompt and produces a plan; clarification, if needed, is the orchestrator's plan-approval gate (operator may edit the plan before PROCEED).

## Sanitized Evidence Summary

Trigger event: a consumer project completed a multi-layer feature change (data files, a new presentation component, a new index page, edits to two existing page-data files, edits to two existing page templates, plus a nav-shape change and a footer-link addition). The orchestrator handled it by writing one ad-hoc handoff with the entire scope crammed into a single `objective` and dispatching it through `dev-build-astro` + `targeted/apply-change`. The change succeeded, but the orchestrator had to act as both planner and orchestrator: an inversion of the framework's stated separation of concerns. A correctly-shaped planner skill would have produced a transient phase plan inside its log, and the orchestrator would have walked it phase by phase using its existing invoke-contract behavior. The gap is the missing planner skill, not anything inside the consumer project.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`
- `.claude/skills/admin-select-blueprint/` (referenced as the closest existing operator-invocable wrapper precedent; not fully read)
- `.claude/skills/meta-create-blueprint/` (referenced as the permanent-blueprint authoring counterpart that this skill deliberately is not)
- `.claude/skills/meta-create-skill/` (referenced as the canonical skill-creation entrypoint a future implementer should use)

### Documentation

- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/naming-convention.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/orchestrator/delegation.md`
- `.claude/workflow/orchestrator/halt.md` (referenced; not read in this seed pass)
- `.claude/workflow/orchestrator/verification.md` (referenced; not read in this seed pass)
- `.claude/workflow/orchestrator/state-and-modes.md` (referenced; not read in this seed pass)

### Principles

- None consulted directly. A future implementer should check whether an `admin` principles file exists (none observed at seed time; if one is added the new skill must load it during execution).

### Root Artifacts

- None.

## Doc/Code Tensions

- `naming-convention.md` declares a controlled-verb table and a "verb comes first" hard rule for skill slugs. Live `admin-*` skills frequently use uncontrolled verbs or non-verb-first shapes (`admin-project-init`, `admin-project-status`, `admin-activate-workspace`, `admin-select-blueprint`, `admin-bootstrap-operator-ds`, `admin-fetchmerge`, `admin-pre-update-check`, `admin-schema-sync`). The new skill `admin-design-mini-blueprint` honors the doc strictly (controlled verb `design`, verb-first, 3 tokens) and so is consistent with the doc but inconsistent with the prevailing `admin-*` practice. A future framework-grooming pass may want to either tighten admin-slug enforcement or relax the controlled-verb requirement for the admin category; this seed report does not propose that change, only flags the tension so consult-issue planning can decide whether the new skill's strictness is the new bar or an outlier.
- `handoff-schema.md` says outputs must include `log_path` AND either `deliverable_path` or `deliverable_dir`. `targeted/apply-change` handoffs (e.g., the one used for the attorney-testimonials change in this project's runtime) commonly set `deliverable_dir` to the project root because the subroutine modifies files in place rather than producing a discrete deliverable. The new `admin-design-mini-blueprint` skill produces only a log (no deliverable file). The schema's strict reading would require a `deliverable_dir` placeholder; the skill's `output-type: log` frontmatter is the framework's recognized way to signal log-only output. The schema doc does not yet document how `output-type: log` skills relate to the `outputs.deliverable_path | deliverable_dir` requirement. Consult-issue planning should resolve whether `output-type: log` legitimately exempts the output from carrying a deliverable path, or whether log-only skills should set `deliverable_dir` to the log's directory by convention.

Grounding: .claude/docs/framework-overview.md, .claude/docs/architecture.md, .claude/docs/llm-context.md, .claude/docs/reference-index.md, .claude/docs/naming-convention.md, .claude/workflow/orchestrator.md, .claude/workflow/orchestrator/invoke-contract.md, .claude/workflow/orchestrator/handoff-schema.md, .claude/workflow/orchestrator/delegation.md
