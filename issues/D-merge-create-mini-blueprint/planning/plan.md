# Planning Plan: create-mini-blueprint

Slug: `create-mini-blueprint`
Source: imported from portable seeded framework issue report at `issues/P-draft-create-mini-blueprint.md` (seed slug `runtime-mini-blueprint-gap`). Materially refined through operator interview on 2026-05-14; **synthesized on 2026-05-14** after one rebuttal round plus one operator-requested rebuttal-of-rebuttal round. 14 architectural decisions locked; Codex's five operational tightenings, three decision closures, and Claude's halt-envelope clarification integrated as workstream/acceptance-criteria detail under those decisions (none of which amend the 14 decisions themselves). See `## Locked Decisions` for the integrated current state and `## Addendum Log` for the decision trail.
Ownership: framework-owned.

## User Intent Snapshot

- **Requested change:** Add an operator-invocable framework affordance that lets an operator declare a transient multi-phase change against the active workspace without authoring a permanent blueprint artifact and without collapsing the change into a single `targeted/apply-change` invocation. The affordance must be **deeply framework-context-aware** — it knows real framework paths, real conventions, exact vocabulary, real lifecycle, real handoff schema, real invoke contract — the same way the `seed-issue` / `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` skill series is framework-aware. It must also embed the framework's standard QA pattern (per-phase `test-verify` after risky output + final domain-audit phase) into every emitted plan.
- **Outcome sought:** A single new admin skill plus a small orchestrator-runbook addition that lets the operator type one freeform prompt; the planner emits a YAML-fenced `## Phase Plan` block inside its standard execution log; the orchestrator presents the plan, gates on PROCEED, then walks the plan phase-by-phase through its existing invoke-contract behavior with per-phase verification and a final audit phase. The mini-blueprint construct is transient by design — it lives only inside the planner's one log file, occupies no new directory, no new state-machine field, no new gate type, no new schema. Additionally, this issue establishes a framework-staple: every artifact-producing skill ships a `targeted/apply-change` subroutine following one canonical shared-skeleton shape so the planner is meaningfully multi-skill from v1.
- **Why this matters now:** Every consumer project that grows past initial build into ongoing feature work hits the same gap. The framework's stated hierarchy — `workspace > blueprint > phase > skill > subroutine` — promises phase-level execution as the orchestrator's unit of multi-step management. Today an operator can only reach phase-level execution by accepting blueprint-level permanence, or by deflating multi-layer work into a single `targeted/apply-change` `objective`. A real consumer-project test the operator ran also surfaced that current planner-shaped behavior routes every focused change through `dev-build-astro` because that is the only catalog skill with a general surgical-edit subroutine — empirically confirmed by scanning the 18 existing `targeted/*` subroutines (only `dev-build-astro/subroutines/targeted/apply-change.md` is general; the rest are narrow). Until other artifact-producing skills carry an equivalent primitive, multi-skill planning collapses.
- **Constraints and exclusions:**
  - No new state-machine modes (execution stays `direct` or `blueprint`).
  - No new handoff schema fields (each phase's handoff is a normal `handoff-v1` document; the orchestrator copies `skill`, `subroutines`, `objective`, `checkpoint` verbatim from each plan entry).
  - No new artifact directory under `.spec/workspaces/<name>/orchestrator/` (the plan lives in the planner's log; nothing else is created).
  - No new gate type (plan-approval reuses the existing User Authority Gate; per-phase pauses reuse the existing `checkpoint_gate`).
  - No new library or principle file (`.claude/skills/_principles/principles-admin.md` does not exist — verified at planning grounding — and is not added).
  - No new `verify/*-coverage` subroutines on `test-verify` in this issue (a planner-side mapping table substitutes `test-audit-deliverable` for unmatched surfaces; the catalog gap is a future-issue fix).
  - No back-fill rename of legacy admin-* skills that already violate `naming-convention.md`'s controlled-verb rule.
  - No back-and-forth interview behavior inside the skill — the planner emits one plan and returns; clarification, if needed, is the orchestrator's plan-approval gate (operator pastes a replacement YAML block or re-spawns).
  - The mini-blueprint construct is transient. Implementations that persist a separate plan artifact or introduce a `mini_blueprint:` block in `state.md` frontmatter are out of scope.
- **Decision trigger:** All 14 architectural decisions locked via operator interview. Codex and Claude refreshed independent planning positions and exchanged rebuttal addendums (plus one operator-requested rebuttal-of-rebuttal round). Synthesis on 2026-05-14 integrated Codex's five operational tightenings (shared-subroutines README registration; stale-count cleanup; verify-handoff construction; parallel/work as orchestration hints; meta-create-skill kit templates), three decision closures (empty-`subroutines: []` semantics; plan-edit mechanism mirrors Decision 13; `outputs.deliverable_path == outputs.log_path` as v1 default with implementation-phase hook-validation verification), and Claude's halt-envelope clarification (invalid plan-block configurations halt through the standard halt envelope per `.claude/workflow/orchestrator/halt.md`, not as a new halt class) into the brief. Both consultants ratify the merged result; no remaining decision fork requires user escalation.

## Scope

This issue ships seven workstreams:

1. **New admin planner skill** at `.claude/skills/admin-design-mini-blueprint/` containing `SKILL.md` and optional `kit/quickref.md`. The planner is deeply framework-context-aware: cites `reference-index.md`, knows `invoke-contract.md` Step 4 PROCEED semantics, knows `handoff-schema.md` field tiers, knows `skill-shape-contract.md`'s `#mode-independent-dispatch` rule, knows `verification.md`'s `checkpoint_gate` behavior, knows `naming-convention.md`'s controlled-verb table, reuses every existing primitive verbatim. No new framework concepts may be invented.
2. **New orchestrator runbook** at `.claude/workflow/orchestrator/mini-blueprint-plan.md`, a dedicated peer to `delegation.md` / `invoke-contract.md` / `verification.md` / `halt.md` / `state-and-modes.md`. The runbook describes plan-parsing, plan-approval, plan-walking, halt routing, malformed-plan fallback, and plan-edit-then-PROCEED behavior, citing every existing primitive verbatim.
3. **Cross-skill targeted-edit fanout.** A general-purpose `targeted/apply-change` subroutine is added to every artifact-producing skill so the planner is meaningfully multi-skill from v1. Without this, the planner is structurally forced to route every focused change through `dev-build-astro`. New subroutines on `arch-create-ia`, `arch-create-wireframe`, `arch-create-analytics-config`, `design-create-design-system`, `design-create-components`, `design-create-compositions`, `design-create-mockup`, `write-content`, `write-draft-landing-copy`. The 9 new subroutines plus the existing `dev-build-astro` subroutine all conform to one canonical shared-skeleton shape.
4. **Canonical shared skeleton** at `.claude/skills/_shared/subroutines/targeted/apply-change.md`. One canonical Process (load libraries, load principles, read objective, inspect existing artifact, apply focused change, collect affected files, write standard log with `## Affected Files`), one canonical log section set, one canonical output contract, one canonical halt-code list. All thin per-skill wrappers reference this skeleton per `.claude/workflow/skill-shape-contract.md` line 40.
5. **dev-build-astro normalization.** The existing `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` (currently a complete ~100-line standalone file) is refactored to the thin-wrapper shape. Its universal Process content moves into the new shared skeleton; the dev-astro file retains its Astro-specific Step 5B plugin-dependency-setup signal (with `matched_template_classes` output), its skill-specific inputs (`output_path`, `project_name`), and its Domain notes (Astro project type, `principles-dev.md`, parent libraries). Existing in-repo blueprints, handoffs, and orchestrator runbook references to `dev-build-astro` `targeted/apply-change` must continue to resolve correctly post-normalization.
6. **Framework-staple integration.** Update `.claude/skills/meta-create-skill/SKILL.md` so the canonical skill-creation flow emits `targeted/apply-change` as a required default subroutine for artifact-producing categories (`arch-`, `design-`, `dev-`, `write-`) and a permitted optional subroutine for other categories. Update `.claude/skills/_template/subroutines/` to ship `_example-targeted-apply-change.md` (or rename the existing `_example.md`) carrying the canonical shape so future skill authors copy the slot when they bootstrap a new skill.
7. **Documentation alignment.** Update `.claude/docs/reference-index.md`: add a row under `## Skills` for the new planner skill, a row under `## Workflow` for the new runbook, a row under `## Shared` for the new shared skeleton, and review the 9 modified parent skills' rows for description and `Related Docs` drift. Update `.claude/workflow/orchestrator.md`'s `## Runbook Trigger Map` with a new row keyed on `Returned log contains ## Phase Plan block`.

## Non-Goals

- No changes to consumer-project surfaces (`website/`, `integrations/`, etc.).
- No changes to the `handoff-v1` schema, `state-machine.json`, `state.schema.yaml`, or any existing gate type.
- No new persistent plan artifact under `.spec/`.
- No new `verify/*-coverage` subroutines on `test-verify` (the planner uses `test-audit-deliverable` as a substitute when no matching `verify/*` exists; a future issue authors the missing subroutines).
- No back-fill rename of existing admin-* skills that violate `naming-convention.md`'s controlled-verb rule. That tension is recorded under `## Doc/Code Tensions` for a future framework-grooming pass; this issue does not own it.
- No replacement of `meta-create-blueprint` or `admin-select-blueprint`. The new skill is additive — it sits between subroutine-level focused change and blueprint-level permanent playbook.
- No multi-skill mini-blueprint suite (e.g., `mini-blueprint-plan`, `mini-blueprint-approve`, `mini-blueprint-walk`). One planner skill plus one orchestrator runbook is the locked shape.
- No state.md frontmatter additions for in-flight mini-blueprint walks. Resume after session crash works via re-parsing the planner's on-disk log.

## Deliverables

1. `.claude/skills/admin-design-mini-blueprint/SKILL.md` — standard frontmatter (`name: admin-design-mini-blueprint`, `version: "1.0.0"`, `_schema_version: "3.0.0"`, `description` 40–80 words distinguishing transient one-execution plan from permanent blueprint, `model: sonnet`, `tools: Read, Write, Glob, Grep`, `output-type: log`, `workspace: admin`, `context: fork`, `allowed-tools: [Read, Write, Glob, Grep]`, `disable-model-invocation: true`, `user-invocable: true`), one input manifest declaring a single required `operator_prompt` (string), and a `Process` beginning with `Step 0: Load Handoff (BLOCKING)`. Body documents the YAML-fenced `## Phase Plan` shape, the verify-after-risky-output rule, the always-append-final-audit rule, the canonical YAML example with verify phases and final audit, and the phase-skill → verify-skill+subroutine mapping table. **Output convention (v1, per Closure 3):** the skill emits handoffs with `outputs.deliverable_path == outputs.log_path`, matching the live `admin-activate-workspace` precedent for `output-type: log` skills; implementation phase verifies against the live handoff resolver and hook validation before merge (see `## Doc/Code Tensions`).
2. `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` — single canonical example of the produced `## Phase Plan` block including per-phase verify entries and the final audit phase.
3. `.claude/workflow/orchestrator/mini-blueprint-plan.md` — orchestrator runbook covering plan parsing, plan-approval (one PROCEED gate per `invoke-contract.md` Step 4), plan walking (one handoff per phase under the existing `handoffs/` path, one Task spawn per phase via the existing invoke-contract, standard verify-after-each per `verification.md`, `checkpoint_gate` for `checkpoint: true` entries), strict halt-to-operator on malformed plan, inline-YAML-paste plan-edit-then-PROCEED at the gate, standard `halt.md` on any phase HALT, standard Recent-Actions row recording per `state-and-modes.md`, and session-crash resume via re-parse of the planner's on-disk log.
4. `.claude/skills/_shared/subroutines/targeted/apply-change.md` — canonical shared skeleton. Universal Process steps, canonical log section set, output contract (`affected_files` plus parent-declared artifact outputs), halt-code list, definition of "focused change."
5. Nine new thin-wrapper `targeted/apply-change` subroutines, one per artifact-producing skill:
   - `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md`
   - `.claude/skills/arch-create-wireframe/subroutines/targeted/apply-change.md`
   - `.claude/skills/arch-create-analytics-config/subroutines/targeted/apply-change.md`
   - `.claude/skills/design-create-design-system/subroutines/targeted/apply-change.md`
   - `.claude/skills/design-create-components/subroutines/targeted/apply-change.md`
   - `.claude/skills/design-create-compositions/subroutines/targeted/apply-change.md`
   - `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md`
   - `.claude/skills/write-content/subroutines/targeted/apply-change.md`
   - `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md`
   Each wrapper carries frontmatter (`name`, `parent_skill`, `version`, `description`, skill-specific `inputs.required`, declared `outputs`), a one-line reference to the shared skeleton, and a short "Domain notes" section specifying libraries, principles file, and artifact type.
6. `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` — refactored to the thin-wrapper shape. Astro-specific Step 5B plugin-dependency-setup signal and `matched_template_classes` output preserved; universal Process content removed (moved to shared skeleton).
7. Updated `## Subroutines` catalog rows in each of the 10 parent SKILL.md files (9 retrofit + dev-build-astro) advertising the `targeted/apply-change` entry so subroutine-scanning surfaces them to the planner.
8. `.claude/skills/meta-create-skill/SKILL.md` and **kit templates** (Tightening 5) updated so the canonical skill-creation flow treats `targeted/apply-change` as a required default subroutine for artifact-producing categories (`arch-`, `design-`, `dev-`, `write-`) and a permitted optional subroutine for other categories that participate in mini-blueprint walks. The kit templates that own subroutine-folder scaffolding — `.claude/skills/meta-create-skill/kit/skill-template.md`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`, and `.claude/skills/meta-create-skill/kit/unit-subroutine-template.md` — are reviewed and updated where they emit subroutine folders so future skills inherit the targeted-wrapper convention without operator opt-in. (Verified at synthesis: the kit folder contains these three plus `feature-subroutine-template.md`, `quickref-template.md`, `contracts-template.md`, and `orchestration.md`.)
9. `.claude/skills/_template/subroutines/_example-targeted-apply-change.md` (or existing `_example.md` renamed/extended) carrying the canonical thin-wrapper shape so future skill authors copy the slot.
10. `.claude/skills/_shared/subroutines/README.md` (Tightening 1) — registry table updated with a new row for `targeted/apply-change`: description ("Focused-change subroutine — apply one bounded edit to the parent skill's artifact class via the canonical shared skeleton."), parent-skill list (the 10 parent skills), and `Used By` column populated. Relying only on `reference-index.md` would skip local shared-subroutine discovery for skill authors reading the `_shared/` folder directly.
11. `.claude/docs/reference-index.md` — new rows under `## Skills` (new planner skill), `## Workflow` (new runbook), `## Shared` (new shared skeleton); reviewed rows for the 10 modified parent skills.
12. `.claude/workflow/orchestrator.md` — new row in `## Runbook Trigger Map` keyed on `Returned log contains ## Phase Plan block`.

## Inputs Reviewed

- Imported portable seed report at `issues/P-draft-create-mini-blueprint.md`.
- Framework vocabulary surfaces: `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`.
- Framework lookup map: `.claude/docs/reference-index.md`.
- Naming and shape contracts: `.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`.
- Orchestrator runbooks: `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/delegation.md`, `.claude/workflow/orchestrator/halt.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/orchestrator/state-and-modes.md`.
- Live precedent surfaces: `.claude/skills/admin-activate-workspace/SKILL.md` (existing `output-type: log` shape), `.claude/skills/admin-select-blueprint/SKILL.md` (operator-invocable wrapper precedent), `.claude/skills/meta-create-blueprint/SKILL.md` (permanent-blueprint authoring counterpart), `.claude/skills/meta-create-skill/SKILL.md` (canonical skill-creation entrypoint), `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` (the focused-change subroutine precedent and normalization target).
- Real blueprints for the QA pattern: `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/workspaces/global/blueprints/_template.md`, `.claude/workspaces/website/blueprints/technical-seo-fix.md` — all confirm the verify-after-risky-output + final-audit pattern.
- Subroutine-shape grounding: `.claude/skills/_shared/subroutines/` partition layout; `.claude/workflow/skill-shape-contract.md` line 40 (subroutines may include shared procedure).
- Principles surface: confirmed no `.claude/skills/_principles/principles-admin.md` exists; the new skill loads no required principles file.
- Targeted subroutine catalog: 18 existing `targeted/*` subroutines scanned; only `dev-build-astro/subroutines/targeted/apply-change.md` is general-purpose. Others (`design-bootstrap-image-slots/targeted/{regenerate-manifest-only,regenerate-svg-only}`, `dev-anonymize-dom/targeted/css-classes-only-diagnostic`, `write-pbn-content/targeted/page-kind-*`) are narrow.

## Findings

1. **The framework vocabulary surface itself documents the gap.** `.claude/docs/llm-context.md` line 13 states the hierarchy `Workspace > Blueprint > Phase > Skill > Subroutine`; lines 22–28 enforce three skill-scope gates. A planner-skill tier between subroutine-level focused change and blueprint-level permanent playbook does not exist. The seed report's claim is therefore framework-vocabulary accurate.
2. **The orchestrator already has every primitive needed to walk a parsed plan.** `invoke-contract.md` Steps 1–8 cover skill choice, input resolution, disk verification, User Authority Gate, handoff write, Task spawn, verification, and state advancement. `halt.md` covers per-phase HALT response. `verification.md` covers deterministic deliverable verification and the `checkpoint_gate` / auto-advance split. `state-and-modes.md` covers Recent-Actions rows. No new orchestrator primitive is needed.
3. **`skill-shape-contract.md` mode-independent dispatch is decisive evidence for the "no new mode" constraint.** The contract: "The discriminator for dispatch behavior is the presence and non-emptiness of `handoff.subroutines`, not `handoff.mode`." Mode governs workspace resolution, deliverable paths, and downstream verification context — not dispatch. Walking a transient plan in `direct` or `blueprint` mode produces identical dispatch semantics.
4. **`output-type: log` is a live, shipped pattern.** `admin-activate-workspace/SKILL.md` declares it today and the orchestrator already writes handoffs for it. The new planner skill follows the same precedent.
5. **Naming-convention strictness is the right call here even though shipped admin-* slugs do not honor it.** `admin-design-mini-blueprint` honors `naming-convention.md`'s verb-first rule and controlled-verb table (`design` = "Plan structure"). The new skill becomes the bar; the legacy admin-* drift is a separate framework-grooming concern.
6. **The catalog is one-skill-deep on surgical edits.** Of 18 existing `targeted/*` subroutines, only `dev-build-astro/subroutines/targeted/apply-change.md` is general-purpose. Until other artifact-producing skills carry an equivalent primitive, the planner is structurally forced to route every focused change through `dev-build-astro` — which is what the operator's consumer-project test surfaced. The wide cross-skill fanout fixes this; the framework-staple integration prevents the same gap from re-opening as new skills are authored.
7. **Real shipped blueprints embed the QA pattern explicitly.** `.claude/workspaces/website/blueprints/local-business-website.md` shows verify-after-each (`content-writing-verify` → `development-foundation-verify` → `development-render-verify`) plus a final domain audit (`seo-validation` with `test-audit-technical-seo`). `_template.md` and `landing-pages` blueprints follow the same pattern. The framework standard for QA is therefore verify-after-risky-output + final-audit, and mini-blueprint plans must mirror it.
8. **`test-verify`'s `verify/*-coverage` catalog is incomplete relative to artifact-producing skills.** Existing coverage: `verify/content-extraction-coverage`, `verify/content-writing-coverage`, `verify/component-coverage`, `verify/render-coverage`. Missing coverage for IA, wireframe, design-system, composition, mockup, analytics, landing-copy. The planner uses `test-audit-deliverable` as a per-phase substitute for unmatched surfaces; a future issue authors the missing `verify/*` subroutines and swaps them in.
9. **`skill-shape-contract.md` line 40 explicitly authorizes shared-skeleton subroutines.** "Subroutines may include shared procedure by reading `_shared/subroutines/<partition>/<name>.md`." The canonical shared skeleton + thin wrappers shape is the contract-blessed pattern; no contract change is required to adopt it.

## Locked Decisions

All 14 architectural axes are now locked via operator interview on 2026-05-14. Each decision below carries its anchor and a brief rationale; see `## Addendum Log` for the full decision trail. Synthesis on 2026-05-14 integrated Codex's five operational tightenings, three decision closures, and Claude's halt-envelope clarification as workstream/acceptance-criteria detail under these decisions — none amend the 14 decisions themselves.

1. **"Deeply embedded" semantics**: deeply framework-context-aware (knows real paths, conventions, vocabulary, lifecycle), NOT a multi-skill suite. The `tamdoma-*` issue-series variants are the embodiment of this depth.
2. **Skill suite shape**: keep the seed's shape exactly. One planner skill + one orchestrator runbook + two doc edits. No new state-machine modes, gates, schemas, hooks, libraries, or principles. All new work is depth-of-framework-awareness inside that surface.
3. **Plan-block format**: fenced ```yaml code block under the `## Phase Plan` heading. Top-level `phases:` key with a non-empty list. Each entry carries required fields in canonical order: `phase` (slug), `skill`, `subroutines` (may be empty), `objective` (block scalar `|`), `checkpoint` (bool). Two optional fields are also supported per Decision 14: `parallel-with: <sibling-phase-slug>` (fork/join cohort) and `work: {items: [...], parallel_max: <int>}` (per-phase batching against a `parallelizable: true` skill). JSON fence and markdown bullet list rejected.
4. **PROCEED semantics**: one User Authority Gate at plan-acceptance (per `invoke-contract.md` Step 4); per-phase `checkpoint_gate` for entries with `checkpoint: true` (per `verification.md` lines 14–15, `state-and-modes.md` line 24). `checkpoint: false` entries auto-advance after deterministic deliverable verification passes. No new gate type.
5. **Runbook placement**: new dedicated peer file at `.claude/workflow/orchestrator/mini-blueprint-plan.md`, cross-linked from `orchestrator.md`'s `## Runbook Trigger Map`. Appended sections in `invoke-contract.md` or `delegation.md` rejected — those runbooks stay focused on single-skill invocation and owner-lookup respectively.
6. **Cross-skill targeted-edit fanout**: in scope this issue. Nine new `targeted/apply-change` subroutines on `arch-create-ia`, `arch-create-wireframe`, `arch-create-analytics-config`, `design-create-design-system`, `design-create-components`, `design-create-compositions`, `design-create-mockup`, `write-content`, `write-draft-landing-copy`. Each parent SKILL.md `## Subroutines` catalog updated.
7. **Framework-staple integration**: `targeted/apply-change` becomes a standing framework convention. `meta-create-skill/SKILL.md` updated so the canonical skill-creation flow emits it for artifact-producing categories. `_template/subroutines/_example-targeted-apply-change.md` ships the canonical shape so future skill authors copy the slot.
8. **Canonical subroutine shape**: one shared canonical skeleton at `.claude/skills/_shared/subroutines/targeted/apply-change.md` plus thin per-skill wrappers (frontmatter + one-line reference + Domain notes). Fully-independent-per-skill duplication and contract-doc-plus-per-skill-Process hybrid rejected. The pattern is contract-blessed by `skill-shape-contract.md` line 40.
9. **dev-build-astro normalization**: in scope this issue. The existing standalone subroutine is refactored to the thin-wrapper shape. Universal Process moves to shared skeleton; dev-astro retains its Astro-specific Step 5B plugin-dependency-setup signal, `matched_template_classes` output, skill-specific inputs (`output_path`, `project_name`), and Domain notes. Framework ends this issue with one consistent pattern — 10 thin wrappers all referencing the same shared skeleton.
10. **QA aggressiveness**: full framework pattern. The planner inserts a `test-verify` (or substitute) phase immediately after every risky output phase with `checkpoint: false`, and appends a final domain-audit phase (`test-audit-deliverable` general, or `test-audit-technical-seo` / `test-review-code` domain-specific) with `checkpoint: true` so the operator reviews the audit report before sign-off. Lighter "final audit only" and "planner-judged" options rejected.
11. **Verify-catalog gap resolution**: no new `verify/*-coverage` subroutines on `test-verify` in this issue. The planner uses an explicit phase-skill → verify-skill+subroutine mapping table:
    - `dev-build-astro` with `phases/data-extraction` or `phases/content-extraction` → `test-verify` + `verify/content-extraction-coverage`
    - `write-content` or `write-pbn-content` → `test-verify` + `verify/content-writing-coverage`
    - `dev-build-astro` with `phases/component-build` → `test-verify` + `verify/component-coverage`
    - `dev-build-astro` with `phases/page-assembly` → `test-verify` + `verify/render-coverage`
    - `arch-create-ia`, `arch-create-wireframe`, `arch-create-analytics-config`, `design-create-design-system`, `design-create-compositions`, `design-create-mockup`, `write-draft-landing-copy`, or `dev-build-astro` with `targeted/apply-change` → `test-audit-deliverable` (substitute)
    - final audit (always last) → `test-audit-deliverable` (general) or `test-audit-technical-seo` / `test-review-code` (domain-specific), `checkpoint: true`
    This mapping is encoded in `SKILL.md` and the runbook quickref. A future issue that authors the missing `verify/*-coverage` subroutines swaps substitute entries to matching `verify/*-coverage` entries without touching the planner contract.
12. **Malformed-plan fallback**: strict halt-to-operator. The orchestrator surfaces `HALT: PLAN_PARSE_FAILED` with the exact reason and presents two recovery options: (a) re-spawn `admin-design-mini-blueprint` with clarification notes appended to the original prompt, or (b) operator pastes a corrected fenced YAML block inline. No silent best-effort parse, no auto-skip of malformed entries, no partial walk, no auto-respawn without operator authority.
13. **Plan edit-then-PROCEED**: inline YAML paste at the plan-approval gate. The operator may type PROCEED (accept verbatim), `SPAWN OVERRIDE: NO PROCEED` (bypass next spawn confirmation), or paste a replacement fenced ```yaml block. The orchestrator parses any pasted YAML block as the replacement plan, runs the same strict mini-schema validation, and re-prompts for PROCEED against the replacement. No new edit-state surface; `RESPAWN <notes>` alternative rejected.
14. **Parallelization and batching in plan-block schema**: the plan-entry schema supports two optional fields that mirror blueprint frontmatter convention so the orchestrator can run independent work concurrently. **`parallel-with: <sibling-phase-slug>`** marks two phases as a fork/join cohort — the orchestrator spawns both simultaneously per `.claude/workflow/orchestrator/parallel.md`'s `parallel-with` cohort pattern. **`work: {items: [...], parallel_max: <int>}`** marks a single phase as batchable across multiple independent items — the orchestrator spawns up to `parallel_max` concurrent Tasks against the same skill per parallel.md's "One Handoff Per Unit" or "Batch Handoff with `deliverable_dir`" patterns. The planner identifies parallelization opportunities using parallel.md's criteria: skip when tasks depend on each other's outputs, when shared resource contention is expected, when fewer than 3 items, or when the target skill is `parallelizable: false`. **The orchestrator MUST honor the target skill's parallelization capabilities verbatim** — `work.items[]` requires the target skill to declare `parallelizable: true` plus either `unit_execution.batching` or `parallel_mode: internal` (per parallel.md "Parallelizable Skills: Required Infrastructure"); if the target skill lacks this infrastructure, the orchestrator halts and asks the operator to either remove the `work` block or pick a different skill. Cross-phase verify barriers (the join in fork/join) follow parallel.md's existing semantics: a non-`parallel-with` phase after a cohort acts as the join point and waits for all cohort members to complete before spawning. The planner's `SKILL.md` documents these heuristics and the runbook `mini-blueprint-plan.md` cites parallel.md verbatim for the walking loop.

**Canonical YAML example** (embedded in `SKILL.md` and the runbook quickref). Shows sequential phases, the QA pattern, fork/join cohort via `parallel-with`, and per-phase batching via `work`:

```yaml
phases:
  - phase: extract-attorney-data
    skill: dev-build-astro
    subroutines:
      - targeted/apply-change
    objective: |
      Add src/data/attorneys.ts with the three
      attorney records sourced from CONTENT.md.
    checkpoint: false

  - phase: build-testimonial-component
    skill: dev-build-astro
    subroutines:
      - targeted/apply-change
    objective: |
      Create src/components/AttorneyTestimonial.astro
      consuming the new data file.
    checkpoint: false
    parallel-with: extract-attorney-data       # fork/join cohort with extract phase

  - phase: foundation-verify
    skill: test-verify
    subroutines:
      - verify/content-extraction-coverage
      - verify/component-coverage
    objective: |
      Verify the new data file and the new
      component are coherent before assembly.
    checkpoint: false                          # join point for the cohort above

  - phase: update-page-ctas
    skill: write-content
    subroutines: []
    objective: |
      Update the CTA copy block on each listed
      page to reference the new testimonial set.
    work:                                      # per-phase batching
      items: [about, services, contact]
      parallel_max: 3
    checkpoint: false

  - phase: render-verify
    skill: test-verify
    subroutines:
      - verify/render-coverage
    objective: |
      Verify the rendered pages contain the new
      component and the build passed.
    checkpoint: false

  - phase: final-audit
    skill: test-audit-deliverable
    subroutines: []
    objective: |
      Full deliverable QA before sign-off.
    checkpoint: true
```

## Detailed Checklist

### Workstream A — New admin planner skill `admin-design-mini-blueprint`

- [ ] Create `.claude/skills/admin-design-mini-blueprint/SKILL.md` with the locked frontmatter (see `## Deliverables` item 1).
- [ ] Declare input manifest with one required input: `operator_prompt` (string).
- [ ] `Process` starts with `Step 0: Load Handoff (BLOCKING)` per skill conventions; subsequent steps resolve active workspace from runtime state, inspect the active project at the workspace's `artifact_root`, and emit the standard execution log.
- [ ] Body documents the locked `## Phase Plan` YAML-fenced shape (Decision 3) verbatim.
- [ ] Body documents the verify-after-risky-output rule and the always-append-final-audit rule (Decision 10).
- [ ] Body documents the phase-skill → verify-skill+subroutine mapping table (Decision 11) as an explicit lookup the planner consults.
- [ ] Body documents the malformed-plan halt semantics and the inline-YAML-paste edit mechanism so the planner's emitted log explicitly anticipates the orchestrator's halt-and-edit behavior (Decisions 12 and 13).
- [ ] Body documents the planner's soft preference for routing code-touching phases to `dev-build-astro` + `targeted/apply-change`, with explicit non-enforcement language.
- [ ] Body documents the parallelization heuristics (Decision 14): emit `parallel-with` between two phases when they have no input dependency and no shared writes; emit `work: {items, parallel_max}` when one phase produces multiple independent items AND the target skill declares `parallelizable: true` + matching infrastructure (`unit_execution.batching` or `parallel_mode: internal`). Cite `.claude/workflow/orchestrator/parallel.md` as the authoritative criteria source. Document the verify-barrier convention: a non-`parallel-with` phase after a cohort acts as the join point per parallel.md.
- [ ] Author `kit/quickref.md` with the canonical YAML example (Decision 3) including verify phases and final audit.
- [ ] `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint` returns a populated manifest.
- [ ] `bun run skills:scan` passes for the new skill folder.

### Workstream B — New orchestrator runbook `mini-blueprint-plan.md`

- [ ] Create `.claude/workflow/orchestrator/mini-blueprint-plan.md`.
- [ ] Plan-parsing section: how to recognize the `## Phase Plan` heading and the `yaml` fence, with the strict mini-schema for plan entries.
- [ ] Plan-approval section: present the parsed plan, require a PROCEED authority token before phase 1, anchor to `invoke-contract.md` Step 4 verbatim.
- [ ] Plan-walking section: one handoff per phase under the active workspace's existing `handoffs/` path; one Task spawn per phase via the existing invoke-contract; standard verify-after-each per `verification.md`; standard Recent-Actions row per `state-and-modes.md`.
- [ ] **Tightening 3 — verify-phase handoff construction.** The runbook must specify, as a concrete step, how the orchestrator constructs the verify-phase `handoff-v1`: `test-verify` phases carry `inputs.phase_handoff_path` pointing at the just-completed phase's handoff (and `inputs.previous_phase_handoff_path` when chained across multiple risky-output phases); `test-audit-deliverable` phases carry `inputs.target_skill` (the manifest name of the audited skill) plus `inputs.deliverable_paths` (derived from the just-completed phase's `outputs.deliverable_path` or `outputs.deliverable_dir`). Cite `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/skills/test-verify/SKILL.md`, and `.claude/skills/test-audit-deliverable/SKILL.md` inline. Without this step the mapping table (Decision 11) leaves the handoff payload under-specified.
- [ ] **Tightening 4 — orchestration-hint expansion for `parallel-with` and `work.items[]`.** The runbook must state, as a separate paragraph in the plan-walking section, that these are scheduling hints, not handoff payload fields. `parallel-with: <sibling>` expands into N concurrent normal `handoff-v1` files scheduled as a cohort per `.claude/workflow/orchestrator/parallel.md`'s cohort pattern; `work: {items, parallel_max}` resolves into one of parallel.md's existing patterns (Approach 1: one handoff per unit; Approach 2: batch handoff with `deliverable_dir`; Approach 3: prep/batch/finalize) after the runbook reads the target skill's manifest. Neither field is copied verbatim into any spawned phase's `handoff-v1` payload — the schema rejects them. The runbook cites parallel.md verbatim and does not re-document the cohort/batch rules.
- [ ] **Empty-subroutines semantics (Closure 1).** The runbook's plan-validation block must state two complementary rules: (a) `subroutines: []` is accepted only as an intentional local-planning delegation (the target skill's own planner runs); (b) any non-empty `subroutines` list must be validated against the target skill's on-disk subroutine surface before the orchestrator writes the per-phase handoff. Cite `.claude/workflow/skill-shape-contract.md` `#mode-independent-dispatch` (which establishes `handoff.subroutines` as the dispatch discriminator).
- [ ] Per-phase checkpoint semantics: `checkpoint: true` plan entries map to `checkpoint_gate`; `checkpoint: false` entries auto-advance.
- [ ] Halt semantics: any phase HALT or failure routes through `halt.md`; no new halt code. **Halt-envelope clarification (synthesis residual):** invalid plan-block configurations (parse failure, schema violation, parallel-target mismatch, unknown skill, unknown subroutine) halt through the standard halt envelope per `.claude/workflow/orchestrator/halt.md` and surface in the same Recent-Actions row machinery as any other halt — they are NOT a new halt class and do not require a new state-machine field.
- [ ] Malformed-plan section (Decision 12): `HALT: PLAN_PARSE_FAILED` with the exact reason; operator picks re-spawn or inline-YAML-paste. The halt itself is a standard halt envelope (see above).
- [ ] Plan-edit-then-PROCEED section (Decision 13): inline YAML paste at the gate.
- [ ] Session-crash resume section: re-parse the planner's on-disk log at `.spec/workspaces/<active>/logs/admin/admin-design-mini-blueprint/<date>-<slug>.md`; orchestrator consults `state.md` Recent-Actions rows to identify completed phases.
- [ ] Parallel-walking section (Decision 14): when a plan entry carries `parallel-with: <sibling>`, the orchestrator spawns the entry and the sibling concurrently per parallel.md's `parallel-with` cohort pattern; when a plan entry carries `work: {items, parallel_max}`, the orchestrator spawns up to `parallel_max` concurrent Tasks per parallel.md's "Approach 1: One Handoff Per Unit" or "Approach 2: Batch Handoff" pattern (skill choice depends on whether the target declares `unit_execution.batching`). Cite parallel.md verbatim; do not re-document its rules. Halt-to-operator if `work.items[]` is present but the target skill lacks `parallelizable: true` plus matching infrastructure.
- [ ] Cite `invoke-contract.md` Step 4, `verification.md` lines 14–15, `state-and-modes.md` line 24, `halt.md`, `parallel.md` (parallel-with, work.items, bounded batching), and `skill-shape-contract.md` `#mode-independent-dispatch` inline at the relevant sections.
- [ ] Update `orchestrator.md` `## Runbook Trigger Map` with a new row keyed on `Returned log contains ## Phase Plan block` pointed at the new runbook.

### Workstream C — Canonical shared skeleton + cross-skill fanout

- [ ] Author `.claude/skills/_shared/subroutines/targeted/apply-change.md`: universal Process steps (load libraries, load principles, read objective, inspect existing artifact, apply focused change, collect affected files, write log), canonical log section set (`## Summary`, `## Deliverables`, `## Decisions`, `## Affected Files`, `## Handoff Notes`), output contract (`affected_files` plus parent-declared artifact outputs), halt-code list, definition of "focused change."
- [ ] For each artifact-producing skill below, author a thin-wrapper `subroutines/targeted/apply-change.md` carrying frontmatter (`name: targeted/apply-change`, `parent_skill`, `version`, `description`, skill-specific `inputs.required`, declared `outputs`), a one-line include reference to `_shared/subroutines/targeted/apply-change.md`, and a "Domain notes" section specifying libraries, principles file, and artifact type:
  - [ ] `arch-create-ia` — IA markdown deliverable; `ia_path` + `objective`; `principles-arch.md`.
  - [ ] `arch-create-wireframe` — wireframe deliverable; `wireframe_path` + `objective`; `principles-arch.md`.
  - [ ] `arch-create-analytics-config` — analytics config deliverable; `analytics_config_path` + `objective`; `principles-arch.md`.
  - [ ] `design-create-design-system` — design tokens; `design_system_path` + `objective`; `principles-design.md`.
  - [ ] `design-create-components` — component library; `component_library_path` + `objective`; `principles-design.md`.
  - [ ] `design-create-compositions` — composition map; `composition_map_path` + `objective`; `principles-design.md`.
  - [ ] `design-create-mockup` — mockup HTML; `mockup_path` + `objective`; `principles-design.md`.
  - [ ] `write-content` — content deliverable; `content_path` + `objective`; `principles-write.md`.
  - [ ] `write-draft-landing-copy` — landing copy; `landing_copy_path` + `objective`; `principles-write.md`.
- [ ] Update each parent skill's `## Subroutines` catalog row advertising the new `targeted/apply-change` entry per `skill-shape-contract.md` `#skill-md-allowed-content`.
- [ ] Normalize `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` to the thin-wrapper shape (Decision 9). Preserve its Astro-specific Step 5B plugin-dependency-setup signal and `matched_template_classes` output as Domain notes; universal Process moves to the shared skeleton.
- [ ] Verify dev-build-astro's `plugin_dependency_setup_needed` signal and `matched_template_classes` output survive the normalization. Existing live consumers must not regress.
- [ ] Verify all in-repo blueprints, handoffs, and orchestrator runbook references to `dev-build-astro` `targeted/apply-change` still resolve correctly post-normalization.
- [ ] **Tightening 1 — register the new shared skeleton in `.claude/skills/_shared/subroutines/README.md`.** Add one row to the `## Available Shared Subroutines` table with `targeted/apply-change | Focused-change subroutine — apply one bounded edit to the parent skill's artifact class via the canonical shared skeleton | arch-create-ia, arch-create-wireframe, arch-create-analytics-config, design-create-design-system, design-create-components, design-create-compositions, design-create-mockup, write-content, write-draft-landing-copy, dev-build-astro`. This row is the local discovery surface for skill authors reading the `_shared/` folder directly; `reference-index.md` alone is not enough.

### Workstream D — Framework-staple integration

- [ ] `.claude/skills/meta-create-skill/SKILL.md` updated so the canonical skill-creation flow treats `targeted/apply-change` as a required default subroutine for artifact-producing categories (`arch-`, `design-`, `dev-`, `write-`) and a permitted optional subroutine for other categories that may participate in mini-blueprint walks.
- [ ] Meta-skill's Process step that emits per-skill subroutines is updated; its `## Subroutines` catalog row reflects the new default.
- [ ] **Tightening 5 — kit-template fanout.** Review and update the kit templates that own subroutine-folder scaffolding so future skills created through `meta-create-skill` inherit the targeted-wrapper convention without ad-hoc shapes:
  - [ ] `.claude/skills/meta-create-skill/kit/skill-template.md` — if it emits subroutine folders, add the `targeted/apply-change` slot referencing `.claude/skills/_shared/subroutines/targeted/apply-change.md`.
  - [ ] `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — same review.
  - [ ] `.claude/skills/meta-create-skill/kit/unit-subroutine-template.md` — same review.
  - [ ] Confirm which of the three actually emits subroutine folders during `meta-create-skill` execution; templates that do not emit subroutine folders do not need the slot but must not contradict the convention.
- [ ] `.claude/skills/_template/subroutines/_example-targeted-apply-change.md` added (or `_example.md` renamed/extended) carrying the canonical thin-wrapper shape: frontmatter (`name: targeted/apply-change`, `parent_skill: <prefix>-<name>`, `version`, `description`, `inputs.required`, `outputs`), one-line shared-skeleton reference, "Domain notes" section.
- [ ] Smoke run: `meta-create-skill` against a fresh `arch-`/`design-`/`dev-`/`write-` skill produces a `targeted/apply-change` subroutine without operator opt-in.

### Workstream E — Documentation alignment

- [ ] `.claude/docs/reference-index.md` adds `.claude/skills/admin-design-mini-blueprint/` row under `## Skills`.
- [ ] `.claude/docs/reference-index.md` adds `.claude/workflow/orchestrator/mini-blueprint-plan.md` row under `## Workflow` with cross-links to `invoke-contract.md`, `handoff-schema.md`, `verification.md`, `state-and-modes.md`, `halt.md`, `skill-shape-contract.md`.
- [ ] `.claude/docs/reference-index.md` adds `.claude/skills/_shared/subroutines/targeted/apply-change.md` row under `## Shared` with cross-links to `skill-shape-contract.md`.
- [ ] `.claude/docs/reference-index.md` rows for the 10 modified parent skills (`arch-create-ia`, `arch-create-wireframe`, `arch-create-analytics-config`, `design-create-design-system`, `design-create-components`, `design-create-compositions`, `design-create-mockup`, `write-content`, `write-draft-landing-copy`, `dev-build-astro`) reviewed for description and `Related Docs` drift.
- [ ] No drift introduced in `framework-overview.md` or `llm-context.md` (the locked decisions do not contradict their vocabulary; verify by re-reading both surfaces).

### Workstream F — Verification and regression

- [ ] `bun .claude/hooks/infrastructure/skill-registry.ts selftest` passes.
- [ ] `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint` returns a populated manifest.
- [ ] `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` returns the new subroutine for every modified parent skill (10 skills).
- [ ] `bun run skills:scan` passes for the new planner skill folder, the 10 modified parent skill folders, `meta-create-skill`, and `_template/`.
- [ ] `bun run hooks:typecheck` passes (no source TypeScript changes expected; verify no incidental drift).
- [ ] `bun run hooks:verify` passes.
- [ ] Manual smoke (sandbox or live workspace): operator invokes `/admin-design-mini-blueprint <prompt>`, planner emits a `## Phase Plan` with verify phases and a final audit; orchestrator parses, presents, waits for PROCEED; walk advances one phase end-to-end; per-phase verify phase runs (real `test-verify` for content/component/render surfaces, `test-audit-deliverable` substitute otherwise); final-audit phase pauses on `checkpoint_gate`; standard Recent-Actions rows recorded.

## Acceptance Criteria

A valid implementation satisfies all of:

- An operator-invocable command `/admin-design-mini-blueprint <prompt>` exists and is wired through the standard handoff + Task path (no native `Skill` tool invocation; canonical Task spawn per `invoke-contract.md`).
- The skill accepts exactly one operator-supplied freeform input (`operator_prompt`); workspace context resolves from runtime state.
- The skill produces a standard execution log at the conventional path with sections `## Summary`, `## Codebase Findings`, `## Phase Plan`, `## Decisions`, `## Handoff Notes`. The `## Phase Plan` block is fenced YAML matching the canonical shape.
- Every plan the planner emits embeds the framework's QA pattern: per-phase verify after every risky output phase using the locked mapping table, plus a final audit phase with `checkpoint: true`.
- The orchestrator, on reading a log with `## Phase Plan`, pauses for a single PROCEED authority gate before phase 1. On PROCEED, each phase is executed as a normal `handoff-v1` Task spawn; per-phase verification follows `verification.md`; per-phase state updates follow `state-and-modes.md`.
- On `checkpoint: true` plan entries, the orchestrator pauses on the existing `checkpoint_gate` between phase verification and the next phase spawn.
- On malformed plan: orchestrator emits `HALT: PLAN_PARSE_FAILED` and presents re-spawn / inline-paste recovery options.
- On plan edit at the gate: orchestrator accepts an inline fenced YAML replacement and re-validates.
- On any phase HALT or failure: standard `halt.md` runbook governs behavior; no new halt semantics.
- No new directories are created under `.spec/` for the plan itself; the plan lives only in the planner's log.
- The skill name `admin-design-mini-blueprint` complies with `naming-convention.md` (lowercase, hyphen-separated, controlled-verb-first, 3 tokens after prefix).
- The planner emits plans that opportunistically use `parallel-with` and `work.items[]` for independent work, following parallel.md's criteria. When a `work.items[]` block targets a skill without `parallelizable: true` plus matching infrastructure, the orchestrator halts and asks the operator to remove the `work` block or pick a different skill.
- **Tightening 3 — verify-phase handoff payload.** Each verify-phase `handoff-v1` carries `inputs.phase_handoff_path` (and `inputs.previous_phase_handoff_path` when chained) for `test-verify`, or `inputs.target_skill` plus `inputs.deliverable_paths` for `test-audit-deliverable`, both derived from the just-completed phase's handoff and emitted `outputs.deliverable_path`/`deliverable_dir`. Per `.claude/workflow/orchestrator/handoff-schema.md` and the respective skill manifests.
- **Tightening 4 — orchestration-hint expansion.** The orchestrator treats `parallel-with` and `work.items[]` as scheduling hints, not handoff payload fields. They are expanded into N concurrent normal `handoff-v1` files (cohort) or one of parallel.md's batch patterns (per-unit / batch / prep-batch-finalize) after manifest inspection. They are never copied verbatim into a spawned phase's `handoff-v1` payload.
- **Halt-envelope clarification (synthesis residual).** Invalid plan-block configurations halt through the standard halt envelope per `.claude/workflow/orchestrator/halt.md` and surface in standard Recent-Actions rows — not as a new halt class and not as a new state-machine field.
- **Closure 1 — empty/non-empty `subroutines` semantics.** `subroutines: []` is accepted only as intentional local-planning delegation. Any non-empty `subroutines` list is validated against the target skill's on-disk subroutine surface before the orchestrator writes the per-phase handoff.
- **Closure 3 — output-path v1 default.** `admin-design-mini-blueprint` emits handoffs with `outputs.deliverable_path == outputs.log_path` (matching the live `admin-activate-workspace` precedent). Implementation phase verifies against the live handoff resolver and hook validation before merge; if hook validation flags this convention, the implementation phase adopts whatever resolution `admin-activate-workspace` uses in production.
- All 10 modified parent skills (9 retrofit + dev-build-astro normalized) carry a thin-wrapper `targeted/apply-change` subroutine referencing `.claude/skills/_shared/subroutines/targeted/apply-change.md` and advertising the entry in their `## Subroutines` catalog.
- `.claude/skills/_shared/subroutines/README.md` registers the new shared skeleton in its `## Available Shared Subroutines` table.
- `meta-create-skill` produces a `targeted/apply-change` subroutine by default when bootstrapping a fresh artifact-producing skill, and the kit templates that emit subroutine folders (`kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/unit-subroutine-template.md` — whichever apply) carry the slot.
- `_template/subroutines/` ships an example carrying the canonical thin-wrapper shape.
- Registry self-test passes; the new planner skill and the new shared skeleton appear in `reference-index.md` after merge.

## Done Means

- All 12 deliverables landed at the paths listed under `## Deliverables`.
- Workstream F verification commands all pass.
- A manual smoke run produced a parseable `## Phase Plan` with verify phases and final audit, a successful PROCEED-gated walk, and standard `state.md` Recent-Actions rows.
- `reference-index.md` includes the new rows; the 10 modified parent skills' rows have no drift.
- `consult-issue` ends in `D-merge-create-mini-blueprint` after `check-issue` review.

## Framework Anchors

### Skills

- `.claude/skills/admin-activate-workspace/SKILL.md` — live `output-type: log` precedent shape.
- `.claude/skills/admin-select-blueprint/SKILL.md` — operator-invocable wrapper precedent.
- `.claude/skills/meta-create-blueprint/SKILL.md` — permanent-blueprint authoring counterpart this skill deliberately is not.
- `.claude/skills/meta-create-skill/SKILL.md` — canonical skill-creation entrypoint; Workstream D modifies it for framework-staple integration.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` — focused-change subroutine precedent; Workstream C normalizes it.
- `.claude/skills/_template/SKILL.md` and `.claude/skills/_template/subroutines/` — Workstream D modifies the template.
- `.claude/skills/_shared/subroutines/` — Workstream C adds the new `targeted/` partition with the canonical skeleton.
- `.claude/skills/_principles/principles-arch.md`, `_principles/principles-design.md`, `_principles/principles-write.md`, `_principles/principles-dev.md` — loaded by the thin-wrapper subroutines per parent skill category.
- `.claude/skills/test-verify/SKILL.md` and its `subroutines/verify/*-coverage.md` catalog — referenced by the planner's mapping table for verify-phase choice.
- `.claude/skills/test-audit-deliverable/SKILL.md` — used as verify substitute and as the default final-audit skill.
- `.claude/skills/test-audit-technical-seo/SKILL.md`, `test-review-code/SKILL.md` — domain-specific final-audit alternatives.
- Real shipped blueprints for the QA pattern: `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/workspaces/global/blueprints/_template.md`.

### Documentation

- `.claude/docs/framework-overview.md` — workspace > blueprint > phase > skill > subroutine hierarchy.
- `.claude/docs/llm-context.md` — three skill-scope gates and the execution hierarchy.
- `.claude/docs/reference-index.md` — required first-lookup surface; mandatory edit target for new and modified rows.
- `.claude/docs/naming-convention.md` — controlled-verb table and verb-first hard rule.
- `.claude/docs/architecture.md` — zone boundaries between `.claude/`, `.spec/`, and root deliverable folders.

### Workflow

- `.claude/workflow/orchestrator.md` — orchestrator entrypoint; gains a new runbook trigger row.
- `.claude/workflow/orchestrator/invoke-contract.md` — Steps 1–8; Step 4 PROCEED gate reused for plan-approval and `checkpoint_gate`.
- `.claude/workflow/orchestrator/handoff-schema.md` — `handoff-v1` schema; every plan-walked phase produces a normal `handoff-v1` document.
- `.claude/workflow/orchestrator/delegation.md` — peer to the new runbook.
- `.claude/workflow/orchestrator/halt.md` — re-used unchanged for per-phase HALT routing.
- `.claude/workflow/orchestrator/verification.md` — re-used unchanged for verify-after-each and `checkpoint_gate` semantics.
- `.claude/workflow/orchestrator/state-and-modes.md` — Recent-Actions rows and `checkpoint_gate` semantics re-used unchanged.
- `.claude/workflow/orchestrator/parallel.md` — re-used unchanged for `parallel-with` cohort, `work.items[]` per-unit spawning, and bounded-batch execution. Mini-blueprint runbook cites it verbatim; no rules re-documented.
- `.claude/workflow/orchestrator/batching.md` — emergency fallback for oversized single deliverables; cited by mini-blueprint runbook for the rare batchable-single-output case.
- `.claude/workflow/phase-decomposition-rules.md` — informs the planner's decision on when to split a phase into sub-phases (e.g., when target skill has `unit_execution` prep/batch/finalize lifecycle).
- `.claude/workflow/skill-shape-contract.md` — mode-independent dispatch supports "no new mode"; line 40 authorizes the shared-skeleton subroutine pattern.

### Principles

- None added in this issue. `.claude/skills/_principles/principles-admin.md` does not exist and is not authored. Existing `_principles/principles-arch.md`, `principles-design.md`, `principles-write.md`, `principles-dev.md` are loaded by the thin-wrapper subroutines through the shared skeleton.

### Root Artifacts

- None.

## Doc/Code Tensions

- **Naming-convention strictness vs. shipped admin-* slugs.** `naming-convention.md` declares a controlled-verb table and a verb-first hard rule. Live admin-* skills frequently violate this (`admin-project-init`, `admin-project-status`, `admin-activate-workspace`, `admin-select-blueprint`, `admin-bootstrap-operator-ds`, `admin-fetchmerge`, `admin-pre-update-check`, `admin-schema-sync`). The new skill `admin-design-mini-blueprint` honors the doc strictly. A future framework-grooming pass may tighten admin-slug enforcement or relax the controlled-verb requirement for the admin category; this issue does not propose that change.
- **`output-type: log` vs. `handoff-schema.md`'s `deliverable_path | deliverable_dir` requirement.** `handoff-schema.md` says outputs must include `log_path` AND either `deliverable_path` or `deliverable_dir`. `admin-activate-workspace` is a live, shipped `output-type: log` skill the orchestrator writes handoffs for. Synthesis adopted **`outputs.deliverable_path == outputs.log_path` as the v1 default** (Closure 3) — the planner's log IS the single deliverable, since the transient plan lives inside that log. Implementation phase verifies this default against the live handoff resolver and hook validation before merge; if the live resolver expects a different convention, implementation adopts whatever `admin-activate-workspace` uses in production.
- **Verify-skill handoff input shapes diverge across `test-verify` and `test-audit-deliverable`.** `test-verify` consumes `inputs.phase_handoff_path` (and sometimes `inputs.previous_phase_handoff_path`) to chain coverage analysis; `test-audit-deliverable` consumes `inputs.target_skill` plus `inputs.deliverable_paths` to audit a specific artifact set. Decision 11's mapping table chooses the verify-phase skill; Tightening 3 binds the input-shape construction. The mini-blueprint runbook is the boundary that translates one phase's outputs into the verify phase's inputs. Implementation writes the prose; planning locks the requirement.
- **Mode-independent dispatch in `skill-shape-contract.md` vs. "no new mode" framing.** The contract's mode-independent dispatch rule directly supports the "no new state-machine mode" constraint: `handoff.mode` does not govern dispatch, so walking a transient plan in `direct` or `blueprint` mode produces identical dispatch semantics. The runbook cites this anchor.
- **`test-verify` catalog incompleteness vs. universal QA application.** Decision 11 explicitly accepts that mini-blueprint phases touching IA, wireframes, design system, compositions, analytics, and landing copy use `test-audit-deliverable` as a verify substitute today; a future issue authors the missing `verify/*-coverage` subroutines. The planner's mapping table is the abstraction boundary that lets the swap happen without contract change.
- **`skill-shape-contract.md` line 40 shared-procedure pattern usage.** The line explicitly authorizes subroutines to include shared procedure from `_shared/subroutines/<partition>/<name>.md`, but the framework's existing usage is limited. This issue exercises the pattern at scale (10 thin wrappers) and may surface implementation-time questions about how `bun run skills:scan` and the registry handle thin-wrapper subroutines.

## Addendum Log

- 2026-05-14 — Imported from portable seed report `issues/P-draft-create-mini-blueprint.md` (seed slug `runtime-mini-blueprint-gap`). Issue root created at `issues/P-draft-create-mini-blueprint/`. Both planning consultant files seeded with placeholder structure. Claude's independent planning position drafted; Codex independent planning position pending.

- 2026-05-14 — Issue root mirrored to primary main checkout at `D:/Code/Tamdoma/tamdoma-framework/issues/P-draft-create-mini-blueprint/` to establish the sync baseline per the consult-issue active-worktree rule. Future content edits go to the worktree; only prefix renames apply to both.

- 2026-05-14 — Codex independent planning position written into `planning/codex.md`. Both initial independent planning positions now on disk; rebuttal round still pending. Codex's position substantively converges with Claude's on shape, name, plan format, runbook placement, PROCEED semantics, malformed-plan fallback, and plan-edit-then-PROCEED, and adds a v1 implementation preference to set `outputs.deliverable_path` equal to `outputs.log_path` for `admin-design-mini-blueprint`.

- 2026-05-14 — **Operator interview started**. The operator clarified "deeply embedded" as **deeply framework-context-aware** (knows real paths, real conventions, exact framework vocabulary, real lifecycle, real handoff schema, real invoke contract), pointing at the `seed-issue` / `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` / `explain-issue` skill series as the embodiment of that depth.

- 2026-05-14 — **Shape lock (operator decision)**. The seed's exact shape is confirmed: one planner skill + one orchestrator runbook + two documentation edits. No new directories, modes, gates, schemas, hooks, libraries, or principles. All new work is depth-of-framework-awareness inside that surface.

- 2026-05-14 — **Plan-block format locked (operator decision)**. Fenced ```yaml block under `## Phase Plan`. Schema: `phases:` list with each entry carrying `phase`, `skill`, `subroutines`, `objective`, `checkpoint`.

- 2026-05-14 — **PROCEED semantics locked (operator decision)**. One User Authority Gate at plan-acceptance + per-phase `checkpoint_gate` for entries with `checkpoint: true`. No new gate type.

- 2026-05-14 — **Wide-scope expansion locked (operator decision)**. Nine new `targeted/apply-change` subroutines on artifact-producing skills. Empirical grounding: of 18 existing `targeted/*` subroutines, only `dev-build-astro/subroutines/targeted/apply-change.md` is general-purpose.

- 2026-05-14 — **Runbook placement locked (operator decision)**. New dedicated peer runbook at `.claude/workflow/orchestrator/mini-blueprint-plan.md`. Appended-section options rejected.

- 2026-05-14 — **`targeted/apply-change` becomes a framework staple (operator directive)**. Scope expands to update `meta-create-skill/SKILL.md` and `_template/subroutines/` so future skills inherit the convention automatically. The subroutine is general-purpose, not domain-narrow.

- 2026-05-14 — **Canonical subroutine shape locked (operator decision)**. One shared canonical skeleton at `.claude/skills/_shared/subroutines/targeted/apply-change.md` + thin per-skill wrappers. Pattern is contract-blessed by `skill-shape-contract.md` line 40.

- 2026-05-14 — **dev-build-astro normalization in scope (operator decision)**. Existing standalone subroutine refactored to thin-wrapper; universal Process moves to shared skeleton; dev-astro retains Astro-specific Step 5B plugin-dependency-setup signal and `matched_template_classes` output.

- 2026-05-14 — **QA pattern research (operator directive)**. Real shipped blueprints (e.g., `local-business-website.md`) confirm the verify-after-risky-output + final-audit pattern. Mini-blueprint plans must embody it.

- 2026-05-14 — **QA aggressiveness locked (operator decision)**. Full framework pattern: per-phase `test-verify` after every risky output phase + final domain-audit phase with `checkpoint: true`.

- 2026-05-14 — **Verify-coverage gap resolution locked (operator decision)**. No new `verify/*-coverage` subroutines on `test-verify` in this issue. The planner uses `test-audit-deliverable` as a per-phase verify substitute when no matching `verify/*-coverage` exists. A planner-side phase-skill → verify-skill+subroutine mapping table is encoded in `SKILL.md` and the runbook quickref so the swap can happen later without contract change.

- 2026-05-14 — **Forks 4 and 5 locked (operator decision)**. Fork 4 (malformed-plan fallback) resolved to strict halt-to-operator with recovery options. Fork 5 (plan-edit-then-PROCEED) resolved to inline YAML paste at the PROCEED gate. All 13 architectural axes are now locked.

- 2026-05-14 — **Parallelization and batching in plan schema locked (operator decision)**. The operator directed that mini-blueprint plans must be able to use the framework's parallelization and batching machinery when the orchestrator deems it necessary for faster results — especially for big work. Empirical grounding from `.claude/workflow/orchestrator/parallel.md`: the framework already supports two parallel patterns — (a) `parallel-with: <sibling>` in phase frontmatter for fork/join cohorts (e.g., `local-business-website.md` uses this for `development-data-extraction` + `development-component-build`); (b) `work: {items: [...], parallel_max: <int>}` in handoffs for per-phase batching against `parallelizable: true` skills with `unit_execution.batching` or `parallel_mode: internal` infrastructure. Both patterns are added as optional fields on plan-block entries (Decision 14). The planner emits them based on parallel.md's criteria (no input dependency, no shared writes, items >= 3 for batch, target-skill capability). The orchestrator's mini-blueprint runbook cites parallel.md verbatim for the walking loop; no parallel rules are re-documented. Cross-phase verify barriers (the join point in fork/join) follow parallel.md's existing semantics. Halt-to-operator when `work.items[]` is present but the target skill lacks parallelization infrastructure. Canonical YAML example updated to demonstrate both forms.

- 2026-05-14 — **plan.md fully integrated rewrite**. The body sections (Scope, Non-Goals, Deliverables, Findings, Locked Decisions, Detailed Checklist, Acceptance Criteria, Done Means, Framework Anchors, Doc/Code Tensions) are rewritten to reflect all 14 locked decisions as the canonical brief. The addendum log is preserved as the decision trail. Claude's independent planning position in `planning/claude.md` is also rewritten in this pass to reflect the locked brief; both consultants' rebuttal addendums remain pending. Codex will receive this updated brief to refresh its independent planning position from scratch.

Grounding: .claude/docs/reference-index.md, .claude/docs/framework-overview.md, .claude/docs/llm-context.md, .claude/docs/naming-convention.md, .claude/docs/architecture.md, .claude/workflow/skill-shape-contract.md, .claude/workflow/orchestrator.md, .claude/workflow/orchestrator/invoke-contract.md, .claude/workflow/orchestrator/handoff-schema.md, .claude/workflow/orchestrator/delegation.md, .claude/workflow/orchestrator/halt.md, .claude/workflow/orchestrator/verification.md, .claude/workflow/orchestrator/state-and-modes.md, .claude/skills/admin-activate-workspace/SKILL.md, .claude/skills/admin-select-blueprint/SKILL.md, .claude/skills/meta-create-blueprint/SKILL.md, .claude/skills/meta-create-skill/SKILL.md, .claude/skills/dev-build-astro/subroutines/targeted/apply-change.md, .claude/workspaces/website/blueprints/local-business-website.md, .claude/workspaces/landing-pages/blueprints/advertising-landing-page.md, .claude/workspaces/global/blueprints/_template.md

- 2026-05-14 — **Planning synthesis pass complete.** Issue root advanced from `P-draft-create-mini-blueprint` to `P-synth-create-mini-blueprint` (already synced across worktree and main checkout). Synthesizer read `planning/plan.md`, `planning/claude.md` (including rebuttal addendum and rebuttal-of-rebuttal addendum), and `planning/codex.md` (including rebuttal addendum). Judged both consultant positions through the six review lenses (QA, Systems, Security, Scale, Intent, DRY) plus host-codebase fit plus framework-intent fit; authorship was not weighed. **Outcome:** the 14 operator-locked architectural decisions stay verbatim; Codex's five operational tightenings, three decision closures, and Claude's halt-envelope clarification land as integration detail under those decisions. No remaining decision fork.
  - Tightening 1 (`_shared/subroutines/README.md` registry row) integrated into Deliverable 10 and Workstream C checklist.
  - Tightening 2 (stale "13 axes" → "14 axes" cleanup) applied across the header, intent snapshot, `## Locked Decisions` intro, and Addendum Log.
  - Tightening 3 (verify-phase handoff input shapes for `test-verify` vs `test-audit-deliverable`) integrated into Workstream B checklist, `## Acceptance Criteria`, and `## Doc/Code Tensions` (new entry).
  - Tightening 4 (orchestration-hint expansion semantics for `parallel-with` and `work.items[]`) integrated into Workstream B checklist and `## Acceptance Criteria`.
  - Tightening 5 (meta-create-skill kit-template fanout) integrated into Deliverable 8 and Workstream D checklist; verified that `meta-create-skill/kit/` contains `skill-template.md`, `partitioned-skill-template.md`, `unit-subroutine-template.md` plus four siblings.
  - Closure 1 (empty `subroutines: []` semantics + non-empty validation) integrated into Workstream B checklist and `## Acceptance Criteria`.
  - Closure 2 (plan-edit mechanism mirrors Decision 13) was already locked; no rewrite needed.
  - Closure 3 (`outputs.deliverable_path == outputs.log_path` as v1 default) integrated into Deliverable 1, `## Acceptance Criteria`, and `## Doc/Code Tensions`; implementation-phase hook-validation verification preserved as a live risk.
  - Halt-envelope clarification (invalid plan-block configurations halt through the standard halt envelope per `halt.md`) integrated into Workstream B checklist and `## Acceptance Criteria`.
  - Deliverable count updated from 11 to 12; Done Means updated to match.
  - Claude's 8-step implementation order is carried forward verbatim into `implementation/plan.md` `## Ordered Execution Structure` at implementation-phase kickoff; Codex's 11-item synthesis preferences served as the cross-check against synthesis-pass coverage for this brief.

  Grounding for the synthesis pass: .claude/docs/reference-index.md, .claude/docs/framework-overview.md, .claude/docs/llm-context.md, .claude/workflow/skill-shape-contract.md, .claude/workflow/orchestrator.md, .claude/workflow/orchestrator/invoke-contract.md, .claude/workflow/orchestrator/handoff-schema.md, .claude/workflow/orchestrator/halt.md, .claude/workflow/orchestrator/verification.md, .claude/workflow/orchestrator/parallel.md, .claude/workflow/orchestrator/state-and-modes.md, .claude/skills/_shared/subroutines/README.md, .claude/skills/meta-create-skill/kit/, .claude/skills/admin-activate-workspace/SKILL.md, .claude/skills/test-verify/SKILL.md, .claude/skills/test-audit-deliverable/SKILL.md.
