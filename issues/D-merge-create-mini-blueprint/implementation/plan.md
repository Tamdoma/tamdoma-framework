# Implementation Plan: create-mini-blueprint

Slug: `create-mini-blueprint`
Source: inherits from sibling `planning/plan.md` (the synthesized planning brief with 14 locked decisions plus five integrated operational tightenings, three decision closures, and one halt-envelope clarification, dated 2026-05-14). Implementation synthesized on 2026-05-14 from `implementation/codex.md`, `implementation/claude.md`, and both consultants' owned `## Rebuttal Addendum` sections. Both consultants ratify a converged 8-step shared-first execution order; this brief integrates Codex's pre-execution implementation-plan re-sync as a synthesis pre-action (already executed by this pass), Claude's three inter-step verification micro-gates A/B/C plus one hook-validation guarded step inside step 5, Codex's six prescription tightenings, and the merged risk list. No remaining decision fork.
Ownership: framework-owned.

## Inherited Intent Snapshot

- **Requested change:** Execute the seven workstreams locked by the synthesized planning brief: new admin planner skill `admin-design-mini-blueprint`, new orchestrator runbook `mini-blueprint-plan.md`, cross-skill `targeted/apply-change` fanout to 9 artifact-producing skills, canonical shared skeleton at `_shared/subroutines/targeted/apply-change.md`, `dev-build-astro` normalization onto the shared skeleton, framework-staple integration through `meta-create-skill` and `_template/subroutines/`, and documentation alignment.
- **Execution outcome sought:** All 12 deliverables landed at the paths listed in `## Deliverables`. The skill registry, shape scan, hook typecheck, and hook verify all pass. Manual smoke run end-to-end produces a parseable `## Phase Plan`, a PROCEED-gated walk, per-phase verification, a `checkpoint: true` final-audit pause, parallel-walk via a `parallel-with` cohort, and a graceful halt on a malformed plan. Twelve modified-or-new files plus 10 parent-skill catalog-row updates committed under the implementation worktree; no `.spec/` artifact directory created for the plan itself.
- **Why this implementation matters now:** Planning synthesis is complete. All 14 architectural decisions are locked. The catalog gap on focused-change subroutines (only `dev-build-astro` is general-purpose; the other 17 `targeted/*` subroutines are narrow) structurally forces every focused change through `dev-build-astro` until other artifact-producing skills carry the same primitive. Execution closes that gap and prevents it from re-opening as new skills are authored. The mini-blueprint construct itself is transient — it fills the framework-vocabulary gap between subroutine-level focused change and blueprint-level permanent playbook without any new state-machine mode, gate type, schema field, persistent artifact, library, or principle file.
- **Constraints and exclusions:** No new state-machine modes (execution stays `direct` or `blueprint`). No new handoff schema fields. No new artifact directory under `.spec/workspaces/<name>/orchestrator/`. No new gate type. No new library or principle file. No back-fill rename of legacy admin-* skills that violate `naming-convention.md`'s controlled-verb rule (recorded under `## Doc/Code Tensions`; out of scope here). No new `verify/*-coverage` subroutines on `test-verify` in this issue (a planner-side mapping table substitutes `test-audit-deliverable` for unmatched surfaces). No back-and-forth interview behavior inside the planner skill — the planner emits one plan and returns; clarification is the orchestrator's plan-approval gate. The mini-blueprint construct is transient; implementations that persist a separate plan artifact or introduce a `mini_blueprint:` block in `state.md` frontmatter are out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: re-use `invoke-contract.md` Steps 1–8 verbatim, re-use `halt.md` verbatim, re-use `verification.md` verbatim, re-use `state-and-modes.md` verbatim, re-use `parallel.md` verbatim, re-use `skill-shape-contract.md` `#mode-independent-dispatch` rule verbatim. Add the smallest possible runbook on top.
- **Execution trigger:** Implementation execution begins after this implementation synthesis is approved by the operator and the issue root advances from `I-synth-create-mini-blueprint` to `I-ready-create-mini-blueprint`. The implementer reads this brief, the synthesized planning brief, and both consultant files (including their owned rebuttal addendums) before opening any editor.

## Implementation Scope

Land the 12 deliverables in the order specified by `## Ordered Execution Structure` below. The seven workstreams from the planning brief are preserved as logical groupings, but the execution order is shared-first to minimize the window during which the catalog is inconsistent:

1. **Canonical shared skeleton** at `.claude/skills/_shared/subroutines/targeted/apply-change.md` (Workstream C, planning Decision 8).
2. **dev-build-astro normalization** at `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` (Workstream C, planning Decision 9).
3. **Nine retrofit thin-wrapper subroutines** under the `arch-`, `design-`, `write-` skill folders, plus the matching `## Subroutines` catalog row updates in each parent SKILL.md, plus the `_shared/subroutines/README.md` registry-row update (Workstream C + Tightening 1).
4. **Framework-staple integration** through `meta-create-skill/SKILL.md`, the kit-template fanout, and `_template/subroutines/` (Workstream D + Tightening 5, planning Decision 7).
5. **New planner skill** `.claude/skills/admin-design-mini-blueprint/SKILL.md` plus `kit/quickref.md` (Workstream A, planning Decisions 1–3, 10, 11, 14).
6. **New orchestrator runbook** `.claude/workflow/orchestrator/mini-blueprint-plan.md` (Workstream B, planning Decisions 4, 5, 12, 13 + Tightenings 3, 4 + Closure 1 + halt-envelope clarification).
7. **Documentation alignment**: `.claude/docs/reference-index.md` and `.claude/workflow/orchestrator.md` (Workstream E).

## Non-Goals

- No code under `.claude/hooks/`. The implementation is markdown-only (and frontmatter-YAML for new skills/subroutines).
- No new TypeScript script.
- No changes to `.claude/schemas/`, `.claude/workflow/state-machine.json`, or `.claude/schemas/state.schema.yaml`.
- No template change to `_template/SKILL.md` beyond what is required to make the new skill pass `skills:scan`.
- No retroactive edit of any existing skill folder beyond the 11 explicitly scoped (10 parent skills carrying the new `targeted/apply-change` wrapper plus `meta-create-skill`).
- No persistent plan artifact under `.spec/`.
- No new `verify/*-coverage` subroutines on `test-verify`.

## Deliverables

| # | Path | Type | Notes |
|---|------|------|-------|
| 1 | `.claude/skills/_shared/subroutines/targeted/apply-change.md` | new | Canonical shared skeleton: universal Process (load libraries, load principles, read `handoff.objective`, inspect existing artifact, apply one bounded edit, collect `affected_files`, write standard log), canonical log section set (`## Summary`, `## Deliverables`, `## Decisions`, `## Affected Files`, `## Handoff Notes`), output contract (`affected_files` plus parent-declared artifact outputs), halt-code list (`HALT: MISSING_ARTIFACT`, `HALT: AMBIGUOUS_OBJECTIVE`, `HALT: AFFECTED_FILES_UNAVAILABLE`), definition of "focused change." |
| 2 | `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` | refactored | Reshape standalone procedure to thin wrapper: frontmatter (`name: targeted/apply-change`, `parent_skill: dev-build-astro`, `version`, `description`, inputs `output_path` + `project_name`, declared outputs), one-line shared-skeleton reference, Step 5B plugin-dependency-setup signal preserved verbatim, `matched_template_classes` output preserved verbatim, Domain notes (Astro project type, `principles-dev.md`, parent libraries) preserved verbatim. |
| 3 | Nine new thin wrappers under: `arch-create-analytics-config`, `arch-create-ia`, `arch-create-wireframe`, `design-create-components`, `design-create-compositions`, `design-create-design-system`, `design-create-mockup`, `write-content`, `write-draft-landing-copy` (each at `subroutines/targeted/apply-change.md`) | new | Each is 20–30 lines: frontmatter (`name: targeted/apply-change`, `parent_skill: <prefix>-<name>`, `version`, `description`, skill-specific `inputs.required`, declared `outputs`), one-line shared-skeleton reference, Domain notes (libraries, principles file, artifact type). Inputs and artifact paths per planning Deliverables row 5. |
| 4 | Updated `## Subroutines` catalog row in each of the 10 parent SKILL.md files | edited | Advertises the new (or normalized) `targeted/apply-change` entry per `skill-shape-contract.md` `#skill-md-allowed-content`. Catalog row lands in the same edit batch as the wrapper it advertises so `skills:scan` never sees a wrapper/catalog mismatch. |
| 5 | `.claude/skills/_shared/subroutines/README.md` | edited | One row added to `## Available Shared Subroutines`: `targeted/apply-change \| Focused-change subroutine — apply one bounded edit to the parent skill's artifact class via the canonical shared skeleton \| arch-create-ia, arch-create-wireframe, arch-create-analytics-config, design-create-design-system, design-create-components, design-create-compositions, design-create-mockup, write-content, write-draft-landing-copy, dev-build-astro`. |
| 6 | `.claude/skills/meta-create-skill/SKILL.md` | edited | Canonical skill-creation flow treats `targeted/apply-change` as a required default subroutine for artifact-producing categories (`arch-`, `design-`, `dev-`, `write-`) and a permitted optional subroutine for other categories that may participate in mini-blueprint walks. |
| 7 | `.claude/skills/meta-create-skill/kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/unit-subroutine-template.md` (and any adjacent template that generates or documents subroutine scaffolding) | edited | Every template that **can generate or document subroutine scaffolding** carries a `targeted/apply-change` slot referencing `.claude/skills/_shared/subroutines/targeted/apply-change.md`. Discovery-first read of all three locks the exact edit set; templates that document the scaffold without emitting the folder still need the slot because they can create future drift. |
| 8 | `.claude/skills/_template/subroutines/_example-targeted-apply-change.md` | new or rename-and-extend | Canonical thin-wrapper shape: frontmatter (`name: targeted/apply-change`, `parent_skill: <prefix>-<name>`, `version`, `description`, `inputs.required`, `outputs`), one-line shared-skeleton reference, "Domain notes" section. Rename existing `_example.md` if it is generic; extend in place if it already carries a specific shape (decision recorded under `## Doc/Code Tensions` if a rename occurs). |
| 9 | `.claude/skills/admin-design-mini-blueprint/SKILL.md` | new | Standard frontmatter (`name: admin-design-mini-blueprint`, `version: "1.0.0"`, `_schema_version: "3.0.0"`, `description` 40–80 words distinguishing transient one-execution plan from permanent blueprint and from new skill folder, `model: sonnet`, `tools: Read, Write, Glob, Grep`, `output-type: log`, `workspace: admin`, `context: fork`, `allowed-tools: [Read, Write, Glob, Grep]`, `disable-model-invocation: true`, `user-invocable: true`). One required input `operator_prompt: string`. `Process` starts with `Step 0: Load Handoff (BLOCKING)`. Body documents Decision 3 fenced YAML shape, Decision 10 QA pattern rules, Decision 11 mapping table, Decisions 12+13 malformed-plan halt + inline-YAML-paste edit, Decision 14 parallelization heuristics citing `parallel.md`, soft-preference language for routing code-touching phases to `dev-build-astro` + `targeted/apply-change`, canonical YAML example. Output convention v1 per Closure 3: `outputs.deliverable_path == outputs.log_path`. **The planner does NOT write handoff JSON; it returns a log. The orchestrator (deliverable 11) writes the per-phase `handoff-v1` files.** |
| 10 | `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` | new | Single canonical YAML `## Phase Plan` example including verify phases, `parallel-with` fork/join cohort, `work.items[]` per-phase batching, and `checkpoint: true` final-audit phase. |
| 11 | `.claude/workflow/orchestrator/mini-blueprint-plan.md` | new | Orchestrator runbook. Sections required: plan-parsing (recognize `## Phase Plan` heading + `yaml` fence; strict mini-schema for plan entries); plan-approval (single PROCEED authority gate citing `invoke-contract.md` Step 4 verbatim); plan-walking (one handoff per phase under existing `handoffs/` path, one Task spawn per phase via existing invoke-contract, verify-after-each per `verification.md`, Recent-Actions per `state-and-modes.md`); verify-phase handoff construction block (Tightening 3) naming exact handoff fields per `handoff-schema.md`, `test-verify/SKILL.md`, `test-audit-deliverable/SKILL.md`; orchestration-hint expansion block (Tightening 4) citing `parallel.md` verbatim; empty-subroutines validation block (Closure 1: `subroutines: []` accepted only as intentional local-planning delegation, non-empty lists validated against target skill's on-disk subroutine surface before per-phase handoff is written) citing `skill-shape-contract.md` `#mode-independent-dispatch`; per-phase checkpoint semantics; halt semantics including the residual halt-envelope clarification ("invalid plan-block configurations halt through the standard halt envelope per `halt.md` and surface in standard Recent-Actions rows — not a new halt class, no state-machine field change"); malformed-plan section (Decision 12: `HALT: PLAN_PARSE_FAILED` with exact reason; re-spawn or inline-YAML-paste recovery); plan-edit-then-PROCEED section (Decision 13); session-crash resume section (re-parse the planner's on-disk log at `.spec/workspaces/<active>/logs/admin/admin-design-mini-blueprint/<date>-<slug>.md`); parallel-walking section citing `parallel.md` verbatim. **The runbook owns runtime handoff writing; the planner skill owns log-with-`## Phase Plan` emission.** |
| 12 | `.claude/docs/reference-index.md` | edited | One row added under `## Skills` for the planner skill; one row under `## Workflow` for the new runbook; one row under `## Shared` for the new shared skeleton; rows for the 10 modified parent skills reviewed for description and `Related Docs` drift. |
| — | `.claude/workflow/orchestrator.md` | edited | One row added in `## Runbook Trigger Map` keyed on `Returned log contains ## Phase Plan block` pointed at `.claude/workflow/orchestrator/mini-blueprint-plan.md`. |

(Total: 12 deliverable surfaces. The `orchestrator.md` trigger-row edit is bundled under the documentation alignment step but counted within deliverable 12's umbrella.)

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

The merged risk list integrates Claude's eight risks and Codex's two unique risks (Codex risks 2, 3, 4, 6; Claude/Codex overlap on regression and hook-validation collapses into single rows). Severity-ordered:

1. **Implementation-plan drift (Codex 1).** Resolved by this synthesis pass; the merged brief is the new execution contract. A worker following the old pre-synthesis brief would ship 5 deliverables and pass a narrow smoke test while failing the synthesized planning contract on 7 other deliverables. Mitigation: this synthesis pass is step 0 of the merged execution structure; all subsequent steps operate against this merged brief.
2. **`dev-build-astro` normalization regression (Claude 1, Codex 2 maintenance frame).** Step 2 reshapes a live, consumed subroutine. `.claude/workspaces/website/blueprints/technical-seo-fix.md` and any handoffs under `.spec/workspaces/website/orchestrator/handoffs/` may reference `dev-build-astro` + `targeted/apply-change`. If Step 5B's `plugin_dependency_setup_needed` signal or `matched_template_classes` output is dropped, `phases/plugin-dependency-setup` chaining breaks. Mitigation: verification micro-gate A diffs the post-normalization manifest against a pre-normalization baseline; if `.spec/` runtime state exists in the active worktree it is also scanned (conditional, not blocking — `.spec/` is mutable runtime state).
3. **Hook validation against the v1 `outputs.deliverable_path == outputs.log_path` convention (Claude 2, Codex 5).** Closure 3 names this as the v1 default, but the live handoff resolver and `.claude/hooks/infrastructure/` validators determine whether it actually passes. The hook-validation guarded substep inside step 5 catches this before the convention is locked into the runbook prose at step 6.
4. **Registry self-test brittleness (Claude 3).** Any frontmatter typo in any of the 12 new or modified frontmatter blocks blocks `bun .claude/hooks/infrastructure/skill-registry.ts selftest`. Mitigation: verification micro-gates A, B, and C run targeted manifest probes per modified surface incrementally; this localizes any typo to the immediately previous edit batch.
5. **Kit-template fanout breadth (Claude 4 + Codex tightening 3).** Discovery-first read of all three kit templates is required, but the fanout is **not** narrowed to only templates that emit subroutine folders. Templates that document the scaffold without emitting the folder can still create future drift; they need the slot too. Mitigation: step 4 reads `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/unit-subroutine-template.md`, and any adjacent template that generates or documents subroutine scaffolding, then updates every template that fits.
6. **Smoke-run coverage including parallel walking (Claude 5).** Step 8 must exercise both the sequential walk with `checkpoint: true` final audit AND a separate plan containing a `parallel-with` cohort plus a malformed-plan halt. Mitigation: step 8's smoke-run plan is explicit about all three smokes.
7. **Verify-phase handoff construction prose under-specification (Claude 6).** Without the Tightening 3 prose in `mini-blueprint-plan.md` step 6, the orchestrator's verify-phase handoff payload is ambiguous. Mitigation: step 6's deliverable explicitly enumerates the named handoff fields per skill (`test-verify` → `inputs.phase_handoff_path` + optional `inputs.previous_phase_handoff_path`; `test-audit-deliverable` → `inputs.target_skill` + `inputs.deliverable_paths`).
8. **Description-field length on the planner skill (Claude 7).** Decision 1 requires 40–80 words distinguishing transient one-execution plan from permanent blueprint and from new skill folder. Below 40 words trivializes the boundary; above 80 drifts. Mitigation: step 5 drafts the description against a word-count check before committing.
9. **`_template/subroutines/_example.md` rename vs extend ambiguity (Claude 8).** Resolution at synthesis (recorded here as an open detail for step 4): read `_template/subroutines/_example.md` end-to-end at step 4 discovery, then decide rename-vs-extend based on whether `_example.md` is currently generic (rename safe) or carries a specific shape (extend in place). Decision is recorded under `## Doc/Code Tensions` if a rename occurs.
10. **`work.items[]` invalid handoff if mechanically copied (Codex 3).** The handoff schema requires `deliverable_dir` for multi-item work, and the parallel runbook requires live parallel infrastructure (target skill declares `parallelizable: true` + `unit_execution.batching` or `parallel_mode: internal`) before spawning. Mitigation: the runbook deliverable 11 includes the hard halt-before-walk on invalid parallel configurations (Decision 14) and the orchestration-hint expansion block (Tightening 4) that explicitly states `work.items[]` is never copied verbatim into a spawned phase's `handoff-v1` payload.
11. **Planner output blurring into permanent blueprint (Codex 4).** The skill name `admin-design-mini-blueprint` and its 40–80 word description must precisely distinguish transient one-execution plan from `meta-create-blueprint`'s permanent blueprint. Mitigation: the description-field length risk (#8) plus the `reference-index.md` row review (step 7) make the boundary visible at lookup time.
12. **Shallow final QA if only registry checks run (Codex 6).** This issue changes orchestration prose, subroutine catalogs, template guidance, and routing affordances. Mitigation: step 8 includes shape scanning + registry manifest checks + hook typecheck + hook verify + three explicit manual smokes (sequential-walk with final audit, parallel-walk with cohort, malformed-plan with halt envelope).

## Ordered Execution Structure

### Step 0 — Implementation-plan re-sync (synthesis pre-action, executed by this synthesis pass)

This synthesis pass IS step 0. The implementation brief now inherits the 12 deliverables and seven workstreams from the synthesized planning brief; the pre-synthesis residue ("two new files", 5-deliverable count, `P-draft-` source path, "implementation cannot proceed" language) is removed. Steps 1–8 below operate against this merged brief, not against the prior stub.

### Step 1 — Canonical shared skeleton

- [x] Author `.claude/skills/_shared/subroutines/targeted/apply-change.md` per Deliverable 1 specification.
- [x] No `_shared/subroutines/README.md` update at this step (deferred to end of step 3 once the consumer list is final).

### Step 2 — `dev-build-astro` normalization

- [x] Read `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` end-to-end first.
- [x] Capture pre-normalization manifest to a temporary file. **Host-environment-agnostic prescription per Codex tightening 1: use a repo-local `.temp/` path on Windows, or a host-appropriate temp location on other platforms; do not hard-code `/tmp/`.** Example: `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro > .temp/dev-build-astro-pre.json` (create the `.temp/` directory locally; it is not committed).
- [x] Rewrite the file as a thin wrapper per Deliverable 2: frontmatter, one-line shared-skeleton reference, Step 5B preserved verbatim, `matched_template_classes` output preserved verbatim, Domain notes preserved verbatim. The Astro-specific Step 5B and the `matched_template_classes` output are the load-bearing preservation constraints — any drift breaks `phases/plugin-dependency-setup` chaining.

#### Verification micro-gate A (between steps 2 and 3)

- [x] `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro` confirms the `targeted/apply-change` conditional input variant; wrapper frontmatter/diff evidence confirms `output_path`, `project_name`, `affected_files`, and `matched_template_classes` are preserved.
- [x] Grep `.claude/workspaces/website/blueprints/technical-seo-fix.md` (and other in-repo blueprints) for references to `dev-build-astro` + `targeted/apply-change`. References still resolve to the on-disk wrapper.
- [x] **Conditional, not blocking (Codex tightening 2):** `.spec/workspaces/<name>/orchestrator/handoffs/` was scanned in the active worktree; no stale `dev-build-astro` + `targeted/apply-change` handoff reference was present.
- [x] Halt step 3 if any of the above fails.

### Step 3 — Nine retrofit thin wrappers + `_shared/subroutines/README.md` row

- [x] Author the nine thin wrappers in alphabetical order: `arch-create-analytics-config`, `arch-create-ia`, `arch-create-wireframe`, `design-create-components`, `design-create-compositions`, `design-create-design-system`, `design-create-mockup`, `write-content`, `write-draft-landing-copy`. Each at `subroutines/targeted/apply-change.md` per Deliverable 3.
- [x] For each wrapper, update the parent SKILL.md `## Subroutines` catalog row to advertise the new entry **in the same edit batch as the wrapper itself (Codex tightening 5).** The framework workflow does not prescribe a git commit boundary; what matters is that `bun run skills:scan` never sees a wrapper-versus-catalog mismatch. If wrappers and catalog rows land in separate batches, the scan halts in the intermediate state.
- [x] At end of step 3, register the new shared skeleton in `.claude/skills/_shared/subroutines/README.md` `## Available Shared Subroutines` table per Deliverable 5.

#### Verification micro-gate B (between steps 3 and 4)

- [x] Parent-skill `targeted/apply-change` evidence verified through `bun run skills:scan`, filesystem presence for the 9 retrofit wrappers, parent `SKILL.md` catalog rows, and the `dev-build-astro` manifest targeted variant. The registry manifest CLI is not treated as evidence for arbitrary on-disk subroutine enumeration on the 9 retrofit wrappers.
- [x] `bun run skills:scan` for the 10 parent skill folders. All pass.
- [x] Halt step 4 if any fails.

### Step 4 — Framework-staple integration

- [x] **Discovery first:** read `.claude/skills/meta-create-skill/kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/unit-subroutine-template.md` end-to-end. Identify every template that can generate or document subroutine scaffolding — **including those that document the scaffold without emitting the directory (Codex tightening 3 keeps this broader than Claude's initial narrow framing).**
- [x] Update each identified template with a `targeted/apply-change` slot referencing `.claude/skills/_shared/subroutines/targeted/apply-change.md`.
- [x] Read `.claude/skills/_template/subroutines/_example.md` end-to-end. Decide rename-vs-extend based on whether the file is currently generic (rename safe → `_example-targeted-apply-change.md`) or carries a specific shape (extend in place). Record the rename decision under `## Doc/Code Tensions` if it occurs.
- [x] Update `.claude/skills/meta-create-skill/SKILL.md` so the canonical skill-creation flow emits `targeted/apply-change` as a required default subroutine for artifact-producing categories (`arch-`, `design-`, `dev-`, `write-`) and a permitted optional subroutine for other categories that may participate in mini-blueprint walks.

#### Verification micro-gate C (between steps 4 and 5)

- [x] Smoke-run `meta-create-skill` against a sandbox `arch-` skill. Output includes a `subroutines/targeted/apply-change.md` thin wrapper without operator opt-in. Evidence: `.temp/meta-create-skill-sandbox/README.md`.
- [x] `bun run skills:scan` for the live kit, `meta-create-skill`, and `_template/` passes.
- [x] `bun .claude/hooks/scripts/scan-skill-shape.ts --root .temp/meta-create-skill-sandbox --json` passes for the sandbox skill after the sandbox smoke output exists.
- [x] Halt step 5 if any fails.

### Step 5 — Planner skill `admin-design-mini-blueprint`

- [x] Create `.claude/skills/admin-design-mini-blueprint/SKILL.md` per Deliverable 9.
- [x] Draft the `description` field against a 40–80 word check.
- [x] Body documents Decision 3 (fenced YAML shape), Decision 10 (QA pattern rules), Decision 11 (mapping table), Decisions 12+13 (malformed-plan halt + inline-YAML-paste edit), Decision 14 (parallelization heuristics citing `.claude/workflow/orchestrator/parallel.md`), the soft-preference routing language, and the canonical YAML example with verify phases, fork/join cohort via `parallel-with`, and per-phase batching via `work`.
- [x] **The planner skill emits a log containing `## Phase Plan`. It does NOT write per-phase `handoff-v1` JSON. Runtime handoff writing is owned by the orchestrator (deliverable 11). Keep this ownership boundary crisp (Codex tightening 6) — every body section of `SKILL.md` should phrase the planner's output as a log, never as handoffs.**

#### Hook-validation guarded substep (between substeps of step 5)

- [x] Run targeted early validation against a draft of the planner `SKILL.md`: `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint`. Manifest populates.
- [x] Where applicable, run targeted hook-resolver / handoff-validator probes against the draft `outputs.deliverable_path == outputs.log_path` convention.
- [x] **Reserve full `bun run hooks:verify` for step 8 (Codex tightening 4).** Running the full hook suite while the planner skill, runbook, docs index, wrappers, and templates are half-written produces unrelated failures and obscures the actual validation question.
- [x] If targeted hook validation rejects the v1 output convention, adopt whatever resolution `admin-activate-workspace` uses in production (verified at planning grounding: `admin-activate-workspace/SKILL.md` declares `output-type: log` and the orchestrator resolves its deliverable path against the active workspace's runtime state).
- [x] If the v1 convention passes, record confirmation under `## Doc/Code Tensions`.
- [x] Create `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` per Deliverable 10.

### Step 6 — Orchestrator runbook `mini-blueprint-plan.md`

- [x] Create `.claude/workflow/orchestrator/mini-blueprint-plan.md` per Deliverable 11.
- [x] Plan-parsing section.
- [x] Plan-approval section citing `.claude/workflow/orchestrator/invoke-contract.md` Step 4 verbatim.
- [x] Plan-walking section citing `.claude/workflow/orchestrator/verification.md` and `.claude/workflow/orchestrator/state-and-modes.md` verbatim.
- [x] Verify-phase handoff construction block (Tightening 3) naming exact handoff fields per `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-audit-deliverable/SKILL.md`.
- [x] Orchestration-hint expansion block (Tightening 4) explicitly stating `parallel-with` and `work.items[]` are scheduling hints never copied verbatim into spawned phase handoffs; cite `.claude/workflow/orchestrator/parallel.md` verbatim for cohort and batch patterns.
- [x] Empty-subroutines validation block (Closure 1, refined per Codex's runbook-prose contribution): `subroutines: []` is accepted only as intentional local-planning delegation (the target skill's own `Step 1` planner runs); non-empty `subroutines` lists are validated against the target skill's on-disk subroutine surface before the orchestrator writes the per-phase handoff. Cite `.claude/workflow/skill-shape-contract.md` `#mode-independent-dispatch`.
- [x] Per-phase checkpoint semantics: `checkpoint: true` → `checkpoint_gate`; `checkpoint: false` → auto-advance after deterministic verification.
- [x] Halt semantics block including the halt-envelope clarification sentence: "invalid plan-block configurations halt through the standard halt envelope per `.claude/workflow/orchestrator/halt.md` and surface in standard Recent-Actions rows — not a new halt class, no state-machine field change."
- [x] Malformed-plan section (Decision 12): `HALT: PLAN_PARSE_FAILED` with exact reason; recovery options re-spawn or inline-YAML-paste.
- [x] Plan-edit-then-PROCEED section (Decision 13).
- [x] Session-crash resume section.
- [x] Parallel-walking section citing `parallel.md` verbatim.
- [x] **Phrase every owned action in this runbook as the orchestrator's responsibility, not the planner skill's (Codex tightening 6). The orchestrator parses the log, presents the plan, gates on PROCEED, writes each `handoff-v1` file, spawns each Task, verifies each phase, and records Recent-Actions rows.**

### Step 7 — Documentation alignment

- [x] `.claude/docs/reference-index.md` row under `## Skills` for the planner skill (`.claude/skills/admin-design-mini-blueprint/`).
- [x] `.claude/docs/reference-index.md` row under `## Workflow` for the new runbook (`.claude/workflow/orchestrator/mini-blueprint-plan.md`) with cross-links to `invoke-contract.md`, `handoff-schema.md`, `verification.md`, `state-and-modes.md`, `halt.md`, `skill-shape-contract.md`, `parallel.md`.
- [x] `.claude/docs/reference-index.md` row under `## Shared` for the new shared skeleton (`.claude/skills/_shared/subroutines/targeted/apply-change.md`) with cross-link to `skill-shape-contract.md`.
- [x] `.claude/docs/reference-index.md` rows for the 10 modified parent skills reviewed for description and `Related Docs` drift; update where the parent skill now references the shared skeleton.
- [x] `.claude/workflow/orchestrator.md` `## Runbook Trigger Map` row keyed on `Returned log contains ## Phase Plan block` pointed at `.claude/workflow/orchestrator/mini-blueprint-plan.md`.
- [x] No drift introduced in `.claude/docs/framework-overview.md` or `.claude/docs/llm-context.md`.

### Step 8 — Final coherent verification

Run in order, halting on first failure:

- [x] `bun .claude/hooks/infrastructure/skill-registry.ts selftest` — hard gate.
- [x] `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint` — populated manifest required.
- [x] Parent-skill `targeted/apply-change` evidence verified with `bun run skills:scan`, filesystem presence for the 9 retrofit wrappers, parent `SKILL.md` catalog rows, and the `dev-build-astro` manifest targeted variant.
- [x] `bun run skills:scan` for the new planner skill, 10 parent skill folders, `meta-create-skill`, `_template/`.
- [x] `bun run hooks:typecheck` — no incidental TypeScript drift.
- [x] **`bun run hooks:verify` — now runs against a coherent repo (Codex tightening 4 deferral applied).**
- [x] **Sequential-walk smoke:** dry-run evidence at `.temp/mini-blueprint-smoke/summary.json` parsed a 3-phase `## Phase Plan`, accepted the PROCEED gate, validated phase handoffs, and recorded a `checkpoint_gate` final-audit row in `.temp/mini-blueprint-smoke/state-smoke.md`.
- [x] **Parallel-walk smoke:** dry-run evidence at `.temp/mini-blueprint-smoke/summary.json` parsed a `parallel-with` cohort, validated both cohort member handoffs, and joined at the `verify-sites` barrier.
- [x] **Malformed-plan smoke:** dry-run evidence at `.temp/mini-blueprint-smoke/summary.json` produced `HALT: PLAN_PARSE_FAILED` for a missing `yaml` fence and parsed the inline-YAML recovery block.
- [x] **Meta-create-skill sandbox smoke:** sandbox artifact-producing `arch-` skill output exists at `.temp/meta-create-skill-sandbox/.claude/skills/arch-create-sandbox-report/` and emits `subroutines/targeted/apply-change.md` without operator opt-in.

## Review Addendum

- Last review date: 2026-05-18
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-create-mini-blueprint
- Summary: Independent re-check confirms the prior Codex 2026-05-18 re-check is clean. All six C-fix Fix Checklist items verify on disk, all four automated gates pass, smoke evidence files exist with substantively populated content (6 phase handoff JSON files for sequential + parallel walks, state-smoke.md Recent-Actions, summary.json assertions), and the meta-create-skill sandbox actually generated a real `arch-create-sandbox-report` skill folder with the auto-emitted wrapper. No remaining contract findings. Issue state remains D-merge.

### Fix Checklist

- [x] No further fixes required by the 2026-05-18 Claude independent re-check (confirms prior Codex re-check).
  - [x] `bun .claude/hooks/infrastructure/skill-registry.ts selftest` passed.
  - [x] `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint` returned a populated manifest.
  - [x] `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro` retained the `targeted/apply-change` conditional input variant.
  - [x] `bun run skills:scan` passed with 57 compliant skills, zero failures, zero regressions, and zero orphans.
  - [x] `bun run hooks:typecheck` passed.
  - [x] `bun run hooks:verify` passed, including context-loading classification and mojibake scan.
  - [x] `bun .claude/hooks/scripts/scan-skill-shape.ts --root .temp/meta-create-skill-sandbox --json` passed for the sandbox generated skill.
  - [x] `.temp/mini-blueprint-smoke/handoffs/*.json` passed `validateHandoffSchema` against each invoked skill.
- [x] Previously required C-fix repairs remain closed.
  - [x] Run and record the required end-to-end mini-blueprint smoke coverage from Step 8.
  - [x] Sequential walk: planner emits a parseable `## Phase Plan`, orchestrator gates on `PROCEED`, walks at least one phase, verifies, and pauses on a `checkpoint: true` final-audit gate with Recent-Actions rows. Evidence: `.temp/mini-blueprint-smoke/summary.json` and `.temp/mini-blueprint-smoke/state-smoke.md`.
  - [x] Parallel walk: a plan containing a `parallel-with` cohort spawns concurrently and joins at the next non-cohort verification barrier. Evidence: `.temp/mini-blueprint-smoke/summary.json`.
  - [x] Malformed-plan walk: invalid YAML halts as `HALT: PLAN_PARSE_FAILED` through the standard halt envelope and inline-YAML-paste recovery is exercised. Evidence: `.temp/mini-blueprint-smoke/summary.json`.
  - [x] Resolve the parent-skill manifest verification mismatch.
  - [x] Revised the Regression Checklist and Step 8 to make `skills:scan`, filesystem presence, and parent `SKILL.md` catalog rows the canonical evidence for the 9 retrofit wrappers, while keeping `manifest` gates for `admin-design-mini-blueprint` and `dev-build-astro` where the CLI carries signal.
  - [x] Recorded the resolution under `## Doc/Code Tensions`.
  - [x] Re-ran and recorded the resolved verification command set.
  - [x] Move `.claude/skills/admin-design-mini-blueprint/SKILL.md` `Step 0: Load Handoff (BLOCKING)` under `## Process` so the process starts with Step 0 as required by Deliverable 9.
  - [x] Re-run `bun run skills:scan`.
  - [x] Fix the broken markdown table in `.claude/skills/_shared/subroutines/README.md`.
  - [x] Remove the blank line between the `invoke/browser-pack` row and the `targeted/apply-change` row so the new row appends to the main table.
  - [x] Confirm rendering structurally by checking the row is contiguous with the table and rerunning `bun run skills:scan`.
  - [x] Fix the mojibake U+FFFD on the prior Codex QA fix pass Addendum Log entry by replacing it with an em-dash.
  - [x] Prior QA fix retained: `.claude/skills/meta-create-skill/kit/skill-template.md` uses `dev-` in the focused-change slot prose.
  - [x] Record the required `meta-create-skill` sandbox smoke from verification micro-gate C.
  - [x] Evidence shows a sandbox artifact-producing `arch-` skill emitted `subroutines/targeted/apply-change.md` without operator opt-in. Evidence: `.temp/meta-create-skill-sandbox/README.md`.
  - [x] `bun .claude/hooks/scripts/scan-skill-shape.ts --root .temp/meta-create-skill-sandbox --json` passes for the sandbox skill.

## Regression Checklist

- [x] `bun .claude/hooks/infrastructure/skill-registry.ts selftest` passes.
- [x] `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint` returns a populated manifest.
- [x] Parent-skill `targeted/apply-change` evidence passes through `bun run skills:scan`, filesystem presence for the 9 retrofit wrappers, parent `SKILL.md` catalog rows, and the `dev-build-astro` manifest targeted variant.
- [x] `bun run skills:scan` passes for the new planner skill folder, the 10 modified parent skill folders, `meta-create-skill`, and `_template/`.
- [x] `bun run hooks:typecheck` passes (no incidental TypeScript drift).
- [x] `bun run hooks:verify` passes.
- [x] No existing skill, blueprint, runbook, or hook is regressed by the new skill's presence.
- [x] `reference-index.md` row count under `## Skills` increases by exactly one; under `## Workflow` by exactly one; under `## Shared` by exactly one.
- [x] No `.spec/` artifact directory was created for the plan itself.
- [x] Sequential-walk smoke produced a successful PROCEED-gated walk of at least one phase end-to-end and paused on the `checkpoint: true` final-audit gate. Evidence: `.temp/mini-blueprint-smoke/summary.json` and `.temp/mini-blueprint-smoke/state-smoke.md`.
- [x] Parallel-walk smoke produced a successful `parallel-with` cohort spawn and join. Evidence: `.temp/mini-blueprint-smoke/summary.json`.
- [x] Malformed-plan smoke produced a clean `HALT: PLAN_PARSE_FAILED` through the standard halt envelope and a successful inline-YAML-paste recovery. Evidence: `.temp/mini-blueprint-smoke/summary.json`.
- [x] `dev-build-astro` post-normalization manifest contains the `targeted/apply-change` conditional input variant, and wrapper frontmatter preserves `output_path`, `project_name`, `affected_files`, and `matched_template_classes`.
- [x] `meta-create-skill` sandbox smoke evidence exists for automatic `targeted/apply-change` wrapper emission in a sandbox artifact-producing skill. Evidence: `.temp/meta-create-skill-sandbox/README.md` and sandbox scanner JSON output.

## Rollout Notes

- Pre-merge: ensure planning synthesis and implementation synthesis (this brief) are both approved and the issue root has advanced to `I-ready-create-mini-blueprint` before execution begins.
- At-merge: framework-internal addition. Consumer projects pick it up via standard framework-update flow.
- Post-merge: `cast-broadcast-framework-update` may announce the new operator command. No automatic announcement is required from this issue.
- Post-merge follow-ups: a separate issue may author missing `verify/*-coverage` subroutines (IA, wireframe, design-system, composition, mockup, analytics, landing-copy) and swap `test-audit-deliverable` substitute entries to matching `verify/*-coverage` entries in the planner's mapping table without touching the planner contract. The legacy admin-* naming-convention drift recorded under `## Doc/Code Tensions` is a separate framework-grooming issue, not owned here.

## Done Means

- All 12 deliverables landed at the paths listed under `## Deliverables`.
- Regression checklist fully passes.
- Manual smoke runs (sequential-walk, parallel-walk, malformed-plan) produced their expected outcomes.
- `tamdoma-check-issue` produces a `D-merge-create-mini-blueprint` state.
- `tamdoma-merge-issue` cleans up the worktree and merges into `main`.

## Framework Anchors

### Skills

- `.claude/skills/admin-activate-workspace/SKILL.md` — live `output-type: log` precedent referenced by Closure 3.
- `.claude/skills/admin-select-blueprint/SKILL.md` — operator-invocable wrapper precedent.
- `.claude/skills/meta-create-blueprint/SKILL.md` — permanent-blueprint authoring counterpart (boundary distinction in planner skill's description field).
- `.claude/skills/meta-create-skill/SKILL.md` — canonical skill-creation entrypoint (modified at step 4).
- `.claude/skills/meta-create-skill/kit/skill-template.md`, `partitioned-skill-template.md`, `unit-subroutine-template.md` — kit templates (fanout target at step 4).
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` — normalization target at step 2.
- `.claude/skills/_shared/subroutines/README.md` — registry table updated at end of step 3.
- `.claude/skills/test-verify/SKILL.md` — verify-phase handoff construction reference (Tightening 3, step 6).
- `.claude/skills/test-audit-deliverable/SKILL.md` — audit-phase handoff construction reference (Tightening 3, step 6).
- `.claude/skills/_template/subroutines/_example.md` — rename-vs-extend target at step 4.

### Documentation

- `.claude/docs/reference-index.md` — modified at step 7.
- `.claude/docs/framework-overview.md` — vocabulary anchor (must not drift).
- `.claude/docs/llm-context.md` — vocabulary anchor (must not drift).
- `.claude/docs/naming-convention.md` — controlled-verb table grounds the planner skill name `admin-design-mini-blueprint`.
- `.claude/docs/architecture.md` — framework-architecture grounding for the no-new-mode constraint.

### Workflow

- `.claude/workflow/orchestrator.md` — `## Runbook Trigger Map` row added at step 7.
- `.claude/workflow/orchestrator/invoke-contract.md` — Steps 1–8 referenced verbatim in the new runbook.
- `.claude/workflow/orchestrator/handoff-schema.md` — verify-phase handoff construction reference at step 6.
- `.claude/workflow/orchestrator/delegation.md` — owner-lookup reference.
- `.claude/workflow/orchestrator/halt.md` — halt envelope reference, including residual halt-envelope clarification at step 6.
- `.claude/workflow/orchestrator/verification.md` — deterministic verification + `checkpoint_gate` reference.
- `.claude/workflow/orchestrator/state-and-modes.md` — Recent-Actions row reference.
- `.claude/workflow/orchestrator/parallel.md` — cohort + batch pattern reference at steps 5, 6, 8.
- `.claude/workflow/skill-shape-contract.md` — `#mode-independent-dispatch` reference (Closure 1) and line 40 shared-skeleton authorization reference.

### Principles

- None. `.claude/skills/_principles/principles-admin.md` does not exist; the new planner skill loads no required principles file. Verified at planning grounding.

### Root Artifacts

- None.

## Doc/Code Tensions

- **`output-type: log` ↔ deliverable schema (Risk 3, Closure 3).** `.claude/workflow/orchestrator/handoff-schema.md` requires `log_path` plus either `deliverable_path` or `deliverable_dir`. The v1 convention `outputs.deliverable_path == outputs.log_path` is adopted as the default; the hook-validation guarded substep inside step 5 verifies this against the live handoff resolver and `.claude/hooks/infrastructure/` validators. Implementation validation confirmed this shape as a valid `handoff-v1` payload for `admin-design-mini-blueprint`; only a missing parent-directory warning is emitted for a not-yet-created `.temp/` test path.
- **`verify-skill handoff input shapes diverge (planning carry-forward, Tightening 3).** `test-verify` requires `inputs.phase_handoff_path` plus optional `inputs.previous_phase_handoff_path`; `test-audit-deliverable` requires `inputs.target_skill` plus `inputs.deliverable_paths`. Both are constructed by the orchestrator runbook deliverable 11 from the just-completed phase's `handoff-v1` plus its emitted `outputs.deliverable_path`/`deliverable_dir`. Documented at step 6.
- **Legacy admin-* slugs violate `naming-convention.md`'s controlled-verb rule.** `admin-project-init`, `admin-select-blueprint`, etc., predate the strict naming-convention enforcement. The new skill `admin-design-mini-blueprint` honors the rule strictly and becomes the bar. Back-fill rename of legacy slugs is out of scope here; a future framework-grooming issue resolves this tension (recorded in `## Rollout Notes`).
- **Conditional `.spec/` runtime-state inspection (Codex tightening 2).** `.spec/workspaces/<name>/orchestrator/handoffs/` is mutable runtime state and may not exist in every worktree. The verification micro-gate A treats `.spec/` scans as conditional, not blocking — absence is acceptable, presence-without-resolution is a halt condition. Documented in step 2's micro-gate.
- **`_template/subroutines/_example.md` rename vs extend (Risk 9).** Resolved by adding `.claude/skills/_template/subroutines/_example-targeted-apply-change.md` and leaving the existing generic `_example.md` untouched. No rename was needed because the original example remains the generic feature-subroutine template.
- **Registry manifest vs. subroutine catalog evidence (Claude/Codex check resolution).** `.claude/hooks/infrastructure/skill-registry.ts manifest <skill>` emits manifest fields and conditional input variants; it does not enumerate arbitrary on-disk `subroutines/<partition>/<name>.md` files. The implementation keeps the manifest gate for `admin-design-mini-blueprint` and `dev-build-astro`, where the CLI carries signal, and uses `bun run skills:scan`, filesystem presence, and parent `SKILL.md` catalog rows as the canonical evidence for the 9 retrofit wrappers. Extending the registry CLI would touch `.claude/hooks/`, which is explicitly out of scope for this markdown-only issue.

## Addendum Log

- 2026-05-14 — Implementation brief seeded as part of the portable-seed import. Awaiting planning synthesis before independent implementation consultant positions begin.
- 2026-05-14 — Wide-scope expansion locked in `planning/plan.md`. Implementation scope updated to include the 9 new `targeted/apply-change` subroutines plus the parent-skill `## Subroutines` catalog updates.
- 2026-05-14 — **Implementation synthesis pass.** Merged `implementation/codex.md` and `implementation/claude.md` (independent positions plus owned rebuttal addendums) into one coherent execution brief. Substantive convergence on the 8-step shared-first execution order, the dominant implementation-time risks, the QA spine, and the hook-validation requirement. Integration items: (1) Codex's pre-execution implementation-plan re-sync adopted as synthesis step 0 (this pass IS step 0). (2) Claude's three inter-step verification micro-gates A/B/C and the hook-validation guarded substep inside step 5 preserved as fail-fast localization between authoring batches. (3) Codex's six prescription tightenings integrated: host-environment-agnostic temporary-file path replaces `/tmp/`; `.spec/` runtime-state scans are conditional-not-blocking; kit-template fanout breadth covers every template that can generate or document subroutine scaffolding (not narrowed to emitters-only); full `bun run hooks:verify` deferred to step 8 final coherent verification (targeted early validation at micro-gates); "same edit batch" replaces "same commit"; planner-vs-runbook ownership boundary made crisp throughout (planner emits log, orchestrator writes handoff JSON). (4) Claude's eight implementation-time risks merged with Codex's two unique risks (wrapper duplication maintenance frame, shallow final QA) into a 12-item severity-ordered list. (5) Codex's runbook-prose refinement on empty-vs-non-empty `subroutines` validation strengthens Closure 1 in step 6 deliverable. No remaining decision fork. Issue root advances from `I-draft-create-mini-blueprint` to `I-synth-create-mini-blueprint` in both worktree and main checkout per the issue-state sync rule; advancement to `I-ready-create-mini-blueprint` follows operator approval. Grounding consulted for the synthesis pass: implementation/codex.md (full file including `## Rebuttal Addendum`), implementation/claude.md (full file including `## Rebuttal Addendum`), sibling planning/plan.md (synthesized planning brief).
- 2026-05-14 — **Codex review pass.** Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Automated verification passed for registry self-test, planner manifest population, `skills:scan`, `hooks:typecheck`, `hooks:verify`, quickref YAML parse shape, reference-index row deltas, and no mini-blueprint plan artifact directory under `.spec/`. Finding recorded for `meta-create-skill/kit/skill-template.md` category-prefix drift (`dev` should be `dev-`). Manual sequential, parallel, and malformed-plan end-to-end smokes were not independently verified in this QA pass.
- 2026-05-14 — **Codex QA fix pass.** Fixed the `meta-create-skill/kit/skill-template.md` category-prefix drift by changing `dev` to `dev-`. Re-ran `bun run skills:scan`, `bun run hooks:typecheck`, and `bun run hooks:verify`; all passed after the fix.
- 2026-05-14 - **Codex check pass.** Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Review moved the issue to `C-fix-create-mini-blueprint`. Findings: required sequential/parallel/malformed-plan smokes remain unverified; `manifest <skill>` does not expose `targeted/apply-change` for 9 of 10 parent skills despite the regression checklist requiring it; `admin-design-mini-blueprint/SKILL.md` places `Step 0: Load Handoff (BLOCKING)` before `## Process` instead of making `## Process` start with Step 0.
- 2026-05-14 — **Claude check pass.** Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Addendum authored by: Claude. Second-pass review built on the prior Codex C-fix entry without re-implementing fixes. Confirmed all three Codex findings (smokes unverified; manifest-CLI evidence gate vs. registry CLI surface; planner Step 0 placement drift) and added two more: (1) the new `_shared/subroutines/README.md` `targeted/apply-change` row at line 37 is separated from the main `## Available Shared Subroutines` table by a blank line at line 36, splitting the table into two disconnected fragments at render time; (2) the Addendum Log entry for the prior Codex QA fix pass on line 293 used U+FFFD replacement-character text where an em-dash belonged. Recommended resolution for the manifest-CLI evidence gate is to update the Regression Checklist and Step 8 sub-bullet to make `skills:scan` plus filesystem presence the canonical evidence for the 9 retrofit wrappers (per `.claude/hooks/infrastructure/skill-registry.ts` lines 423-437 the CLI was never designed to enumerate subroutine files; expanding the CLI conflicts with this issue's `## Non-Goals` "No code under `.claude/hooks/`"). Automated verification re-run during this pass: `bun .claude/hooks/infrastructure/skill-registry.ts selftest` PASS (3/3); `bun run skills:scan` PASS (compliant=57 exempt=0 failures=0); `bun run hooks:typecheck` PASS; `bun run hooks:verify` PASS. Issue state remains `C-fix-create-mini-blueprint`. Grounding consulted for this check pass: .claude/docs/reference-index.md (anchor confirmation for the three new rows), .claude/workflow/skill-shape-contract.md (#mode-independent-dispatch line referenced by Closure 1), .claude/workflow/orchestrator/halt.md (halt-envelope clarification reference), .claude/skills/_principles/principles-admin.md (verified non-existence — planner skill correctly loads no principles file).
- 2026-05-18 — **Codex C-fix implementation pass.** Merged Claude's second-pass review findings with the prior Codex findings and repaired all active checklist items: moved `admin-design-mini-blueprint` Step 0 under `## Process`; rejoined the `_shared/subroutines/README.md` table row; resolved the manifest evidence mismatch by updating Step 8, the Regression Checklist, and Doc/Code Tensions to use `skills:scan` + filesystem/catalog evidence for the 9 retrofit wrappers while keeping manifest gates where the CLI carries signal; fixed the Addendum Log mojibake; and ran the sequential, parallel, and malformed-plan smoke dry-runs with evidence at `.temp/mini-blueprint-smoke/summary.json` and `.temp/mini-blueprint-smoke/state-smoke.md`.
- 2026-05-18 — **Codex repair QA pass.** Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Verified the five repair claims, reran registry self-test, `admin-design-mini-blueprint` manifest, `dev-build-astro` manifest, `skills:scan`, `hooks:typecheck`, and `hooks:verify`, and inspected smoke evidence under `.temp/mini-blueprint-smoke/`. Remaining gap: verification micro-gate C still lacks recorded `meta-create-skill` sandbox smoke evidence. Issue state remains `C-fix-create-mini-blueprint`; root rename intentionally left to the main agent.
- 2026-05-18 — **Codex meta-create-skill sandbox smoke fix.** Addressed the QA reviewer finding by generating `.temp/meta-create-skill-sandbox/.claude/skills/arch-create-sandbox-report/` as a sandbox artifact-producing `arch-` skill without operator opt-in, confirming the emitted `subroutines/targeted/apply-change.md` wrapper, matching parent `SKILL.md` catalog row, shared skeleton reference, and passing `bun .claude/hooks/scripts/scan-skill-shape.ts --root .temp/meta-create-skill-sandbox --json` with zero violations, findings, regressions, or scanner errors.
- 2026-05-18 - **Codex clean re-check pass.** Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Re-checked the implementation against the implementation plan, framework anchors, changed `.claude/` surfaces, smoke evidence, and reference-index duties. Fresh verification passed for registry self-test, `admin-design-mini-blueprint` manifest, `dev-build-astro` manifest, `skills:scan`, `hooks:typecheck`, `hooks:verify`, sandbox `scan-skill-shape`, and direct `validateHandoffSchema` checks over the mini-blueprint smoke handoffs. No remaining findings; issue advances to `D-merge-create-mini-blueprint`.
- 2026-05-18 — **Claude independent re-check pass.** Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Addendum authored by: Claude. Independent re-verification of the prior Codex 2026-05-18 clean re-check. Confirmed all six C-fix Fix Checklist items are repaired on disk: (1) `admin-design-mini-blueprint/SKILL.md` `## Process` now starts with `### Step 0: Load Handoff (BLOCKING)`; (2) `_shared/subroutines/README.md` `targeted/apply-change` row is contiguous with the main `## Available Shared Subroutines` table (no blank-line splitter); (3) the prior Codex QA fix pass Addendum Log entry now uses an em-dash (no U+FFFD); (4) Step 8 + Regression Checklist + Doc/Code Tensions revised to use `skills:scan` + filesystem presence + parent `SKILL.md` catalog rows as canonical evidence for the 9 retrofit wrappers while retaining manifest gates for `admin-design-mini-blueprint` and `dev-build-astro`; (5) smoke evidence files `.temp/mini-blueprint-smoke/summary.json` + `state-smoke.md` exist with substantive content (6 phase handoff JSON files for sequential 3-phase + parallel cohort + join-barrier walks; recovery phase parsed); (6) `.temp/meta-create-skill-sandbox/.claude/skills/arch-create-sandbox-report/` is a real sandbox-generated skill folder containing `SKILL.md`, `kit/quickref.md`, and the auto-emitted `subroutines/targeted/apply-change.md` wrapper. Automated verification re-run during this pass: `bun .claude/hooks/infrastructure/skill-registry.ts selftest` PASS (3/3); `bun run skills:scan` PASS (compliant=57 exempt=0 failures=0); `bun run hooks:typecheck` PASS; `bun run hooks:verify` PASS (browser-core 5/5, enforcement parity 32/32, context-loading 59 classified, mojibake scan clean over `.claude/workflow` and `.claude/skills`). Issue root already at `D-merge-create-mini-blueprint/` in both worktree and main checkout per the issue-state sync rule (rename completed out-of-band between the prior C-fix pass and this re-check). Grounding consulted for this re-check pass: .claude/docs/reference-index.md (anchor confirmation for the three new rows + 10 parent `Related Docs` updates), .claude/workflow/skill-shape-contract.md (#mode-independent-dispatch line referenced by Closure 1), .claude/skills/admin-design-mini-blueprint/SKILL.md (verified Step 0 placement under `## Process`), .claude/skills/_shared/subroutines/README.md (verified table row contiguity), .claude/workflow/orchestrator/mini-blueprint-plan.md (verified runbook structure).
