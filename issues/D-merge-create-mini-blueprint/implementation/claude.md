# Position

The implementation brief inherits 14 locked architectural decisions plus five integrated operational tightenings, three decision closures, and one halt-envelope clarification from `planning/plan.md`. None of those rows is amendable at implementation time. The implementation-phase questions are therefore execution-shaped, not decision-shaped: in what order are the 12 deliverables landed, where do fail-fast verification gates sit between steps, how is the existing `dev-build-astro/subroutines/targeted/apply-change.md` reshaped without regressing live consumers, how is the v1 `outputs.deliverable_path == outputs.log_path` convention validated against the live handoff resolver before merge, which of the three `meta-create-skill/kit/*-template.md` files actually emits subroutine folders, and what does the manual smoke-run cover end-to-end.

Claude's recommended implementation direction is the eight-step execution order from the planning-position checklist (`planning/claude.md` `# Recommended Direction`), refined into concrete authoring sub-tasks, three inter-step verification micro-gates, and one explicit hook-validation guarded step for the v1 output convention. The ordering is load-bearing: the shared skeleton at `.claude/skills/_shared/subroutines/targeted/apply-change.md` is the contract every thin wrapper references per `.claude/workflow/skill-shape-contract.md` line 40, so it must land first; `dev-build-astro/subroutines/targeted/apply-change.md` is the legacy precedent that must reshape onto that contract second so the nine retrofit wrappers do not copy the standalone shape; `meta-create-skill` and `_template/subroutines/` come fourth so the framework-staple integration is in place before any documentation pass; the planner `SKILL.md` and the runbook come fifth and sixth so they describe a catalog that already exists; documentation seventh; verification eighth. This sequence respects the host codebase's existing primitive registration patterns and minimizes the window during which the catalog is inconsistent.

Concretely, six implementation-phase risks dominate: (1) regression on live `dev-build-astro` consumers during normalization, especially Step 5B's `plugin_dependency_setup_needed` signal and the `matched_template_classes` output; (2) the v1 output-path convention may not pass hook validation — the implementation phase must verify against the live handoff resolver and `.claude/hooks/` validators before merge per Closure 3; (3) the registry self-test (`bun .claude/hooks/infrastructure/skill-registry.ts selftest`) is a hard gate any frontmatter typo breaks; (4) kit-template fanout requires discovery of which of the three templates emits subroutine folders before edits land, not edits-then-discover; (5) the smoke-run must exercise both the `checkpoint: true` final-audit gate and the parallel-walking machinery from `.claude/workflow/orchestrator/parallel.md`, not just the sequential path; (6) the verify-phase handoff construction step (Tightening 3) requires runbook prose that names exact handoff fields per `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/skills/test-verify/SKILL.md`, and `.claude/skills/test-audit-deliverable/SKILL.md` — under-specification here leaves the orchestrator with an ambiguous payload.

Three implementation-phase detail items remain open and should be resolved during implementation synthesis rather than during execution: (a) the exact text of the kit-template slot once discovery confirms which template owns subroutine-folder scaffolding; (b) whether `_template/subroutines/_example.md` is renamed to `_example-targeted-apply-change.md` or extended in place; (c) the exact wording of the halt-envelope clarification in `mini-blueprint-plan.md`'s `## Halt Semantics` block (one sentence per `planning/plan.md` `## Acceptance Criteria` and the planning rebuttal-of-rebuttal residual nit).

# Recommended Direction

Execute the eight-step order below. Each step lists its concrete artifacts, its inter-step verification micro-gate (where applicable), and the framework anchors it must honor. Steps 1–7 are authoring; step 8 is verification.

**Step 1 — Author the canonical shared skeleton.**
Create `.claude/skills/_shared/subroutines/targeted/apply-change.md`. Frontmatter declares partition (`targeted`), name (`apply-change`), and conventions. Body contains:
- Universal `## Process` steps (load libraries, load principles, read objective, inspect existing artifact, apply focused change, collect affected files, write standard log).
- Canonical log section set (`## Summary`, `## Deliverables`, `## Decisions`, `## Affected Files`, `## Handoff Notes`).
- Canonical output contract (`affected_files` plus parent-declared artifact outputs).
- Halt-code list (`HALT: MISSING_ARTIFACT`, `HALT: AMBIGUOUS_OBJECTIVE`, `HALT: AFFECTED_FILES_UNAVAILABLE`).
- Definition of "focused change" (one bounded edit, no scope-expansion drift).
This is the contract every wrapper consumes per `.claude/workflow/skill-shape-contract.md` line 40 (shared-skeleton authorization). No `_shared/subroutines/README.md` update yet — that lands at end of step 3 once the consumer list is final.

**Step 2 — Normalize `dev-build-astro/subroutines/targeted/apply-change.md` onto the shared skeleton.**
Read the current ~100-line standalone file end-to-end first. Identify universal content (which moves to the shared skeleton at step 1 — already authored) versus Astro-specific content (which stays). Astro-specific content is exactly: Step 5B plugin-dependency-setup signal and its `matched_template_classes` output, skill-specific inputs (`output_path`, `project_name`), Domain notes (Astro project type, `principles-dev.md`, parent libraries). Rewrite the file as a thin wrapper: frontmatter (`name: targeted/apply-change`, `parent_skill: dev-build-astro`, `version`, `description`, inputs, outputs), one-line reference to the shared skeleton, Step 5B preserved verbatim, Domain notes preserved verbatim, `matched_template_classes` output preserved verbatim.

**Verification micro-gate A (between steps 2 and 3).** Run `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro`. The output must still list `targeted/apply-change` under subroutines with the same inputs and outputs as before normalization. Diff manually against the pre-normalization manifest (capture before step 2 via `> /tmp/dev-build-astro-pre.json`). Run a smoke-grep against `.claude/workspaces/website/blueprints/technical-seo-fix.md` and any handoffs under `.spec/workspaces/website/orchestrator/handoffs/` to confirm references to `dev-build-astro` + `targeted/apply-change` still resolve. Halt step 3 if any drift.

**Step 3 — Author the nine retrofit thin wrappers.**
In alphabetical order: `arch-create-analytics-config`, `arch-create-ia`, `arch-create-wireframe`, `design-create-components`, `design-create-compositions`, `design-create-design-system`, `design-create-mockup`, `write-content`, `write-draft-landing-copy`. Each wrapper is 20–30 lines: frontmatter, one-line shared-skeleton reference, Domain notes. Per-skill inputs and outputs per `planning/plan.md` `## Deliverables` row 5. Each parent SKILL.md `## Subroutines` catalog row is updated in the same commit as the wrapper. At end of step 3, register the new shared skeleton in `.claude/skills/_shared/subroutines/README.md` `## Available Shared Subroutines` table with the row `targeted/apply-change | Focused-change subroutine — apply one bounded edit to the parent skill's artifact class via the canonical shared skeleton | arch-create-ia, arch-create-wireframe, arch-create-analytics-config, design-create-design-system, design-create-components, design-create-compositions, design-create-mockup, write-content, write-draft-landing-copy, dev-build-astro` (Tightening 1).

**Verification micro-gate B (between steps 3 and 4).** Run `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` for each of the 10 parent skills. Each must show `targeted/apply-change` under subroutines. Run `bun run skills:scan` for the 10 parent skill folders. All must pass. Halt step 4 if any fails.

**Step 4 — Framework-staple integration: discover-then-edit on kit templates, then edit `meta-create-skill/SKILL.md` and `_template/subroutines/`.**
Discovery first: read each of `.claude/skills/meta-create-skill/kit/skill-template.md`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`, and `.claude/skills/meta-create-skill/kit/unit-subroutine-template.md` end-to-end. Identify which of the three actually emits subroutine folders during `meta-create-skill` execution; templates that do not emit subroutine folders do not need the slot but must not contradict the convention. After discovery: update only the template(s) that emit subroutine folders with a `targeted/apply-change` slot reference pointing to `.claude/skills/_shared/subroutines/targeted/apply-change.md`. Then update `.claude/skills/meta-create-skill/SKILL.md` so the canonical skill-creation flow treats `targeted/apply-change` as a required default subroutine for artifact-producing categories (`arch-`, `design-`, `dev-`, `write-`) and a permitted optional subroutine for other categories that may participate in mini-blueprint walks. Then update `_template/subroutines/_example-targeted-apply-change.md` (rename the existing `_example.md` if it is generic; extend in place if it already carries a specific shape — implementation synthesis names which).

**Verification micro-gate C (between steps 4 and 5).** Smoke-run `meta-create-skill` against a sandbox `arch-` or `design-` skill. Output must include a `subroutines/targeted/apply-change.md` thin wrapper without operator opt-in. Run `bun run skills:scan` for the kit, the meta-skill, the template, and the sandbox skill. Halt step 5 if any fails.

**Step 5 — Author the new planner skill `admin-design-mini-blueprint`.**
Create `.claude/skills/admin-design-mini-blueprint/SKILL.md` with the locked frontmatter per `planning/plan.md` `## Deliverables` item 1. The `description` field is 40–80 words and explicitly distinguishes "transient one-execution plan inside a log" from "permanent multi-phase playbook" (`meta-create-blueprint`) and "new skill folder" (`meta-create-skill`). The input manifest declares one required `operator_prompt: string`. The `Process` starts with `Step 0: Load Handoff (BLOCKING)` per `.claude/workflow/skill-shape-contract.md` skill conventions. The body documents:
- The fenced YAML `## Phase Plan` shape (Decision 3 verbatim from the locked brief).
- The verify-after-risky-output rule and the always-append-final-audit rule (Decision 10).
- The phase-skill → verify-skill+subroutine mapping table (Decision 11).
- The malformed-plan halt semantics and the inline-YAML-paste edit mechanism (Decisions 12 and 13).
- The parallelization heuristics (Decision 14) citing `.claude/workflow/orchestrator/parallel.md`.
- The soft preference for routing code-touching phases to `dev-build-astro` + `targeted/apply-change` with explicit non-enforcement language.
- The canonical YAML example with verify phases, fork/join cohort via `parallel-with`, and per-phase batching via `work`.
Then create `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` with the canonical YAML example. The skill's output convention follows Closure 3 — emit handoffs with `outputs.deliverable_path == outputs.log_path` matching the live `admin-activate-workspace` precedent.

**Hook-validation guarded step (between substeps of step 5).** Before finalizing the `SKILL.md` output contract, run `bun run hooks:verify` and `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint` against a draft of the file. If hook validation rejects `outputs.deliverable_path == outputs.log_path`, do not invent a new shape; adopt whatever resolution `admin-activate-workspace` uses in production. If hook validation passes, the v1 convention stands and the implementation phase records confirmation under `## Doc/Code Tensions`.

**Step 6 — Author the orchestrator runbook `mini-blueprint-plan.md`.**
Create `.claude/workflow/orchestrator/mini-blueprint-plan.md`. Sections required (per `planning/plan.md` `## Detailed Checklist` Workstream B):
- Plan-parsing section (recognize `## Phase Plan` heading and `yaml` fence; strict mini-schema for plan entries).
- Plan-approval section (single PROCEED authority gate citing `.claude/workflow/orchestrator/invoke-contract.md` Step 4 verbatim).
- Plan-walking section (one handoff per phase, one Task spawn per phase, verify-after-each per `.claude/workflow/orchestrator/verification.md`, Recent-Actions rows per `.claude/workflow/orchestrator/state-and-modes.md`).
- **Verify-phase handoff construction block (Tightening 3).** Concrete step naming exact handoff fields: `test-verify` phases carry `inputs.phase_handoff_path` (and `inputs.previous_phase_handoff_path` when chained); `test-audit-deliverable` phases carry `inputs.target_skill` plus `inputs.deliverable_paths`. Both derived from the just-completed phase's `handoff-v1` path plus its emitted `outputs.deliverable_path`/`deliverable_dir`. Cite `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/skills/test-verify/SKILL.md`, and `.claude/skills/test-audit-deliverable/SKILL.md`.
- **Orchestration-hint expansion block (Tightening 4).** Separate paragraph stating `parallel-with` and `work.items[]` are scheduling hints, never copied verbatim into spawned phase handoffs. `parallel-with: <sibling>` expands into N concurrent normal `handoff-v1` files scheduled as a cohort per `.claude/workflow/orchestrator/parallel.md` cohort pattern; `work: {items, parallel_max}` resolves into one of parallel.md's existing patterns (Approach 1 / 2 / 3) after reading the target skill's manifest. Hard halt-before-walk if `work.items[]` targets a skill without `parallelizable: true` plus matching infrastructure.
- **Empty-subroutines validation block (Closure 1).** Two rules: `subroutines: []` is accepted only as intentional local-planning delegation; non-empty `subroutines` lists are validated against the target skill's on-disk subroutine surface before the orchestrator writes the per-phase handoff. Cite `.claude/workflow/skill-shape-contract.md` `#mode-independent-dispatch`.
- **Per-phase checkpoint semantics.** `checkpoint: true` → `checkpoint_gate`; `checkpoint: false` → auto-advance after deterministic verification.
- **Halt semantics.** Any phase HALT or failure routes through `.claude/workflow/orchestrator/halt.md`. Invalid plan-block configurations halt through the standard halt envelope and surface in standard Recent-Actions rows — they are NOT a new halt class and do not require a new state-machine field. One sentence (residual halt-envelope clarification).
- **Malformed-plan section (Decision 12).** `HALT: PLAN_PARSE_FAILED` with exact reason; recovery options are re-spawn or inline-YAML-paste.
- **Plan-edit-then-PROCEED section (Decision 13).** Inline YAML paste at the gate.
- **Session-crash resume section.** Re-parse the planner's on-disk log at `.spec/workspaces/<active>/logs/admin/admin-design-mini-blueprint/<date>-<slug>.md`; orchestrator consults `state.md` Recent-Actions rows to identify completed phases.
- **Parallel-walking section.** Cite `.claude/workflow/orchestrator/parallel.md` verbatim for `parallel-with` cohort and `work.items[]` batch patterns; do not re-document its rules.

**Step 7 — Documentation alignment.**
Edit `.claude/docs/reference-index.md`:
- Add one row under `## Skills` for `.claude/skills/admin-design-mini-blueprint/` with cross-links to `invoke-contract.md`, `handoff-schema.md`, `verification.md`, `skill-shape-contract.md`, `parallel.md`.
- Add one row under `## Workflow` for `.claude/workflow/orchestrator/mini-blueprint-plan.md` with cross-links to the same.
- Add one row under `## Shared` for `.claude/skills/_shared/subroutines/targeted/apply-change.md` with cross-link to `skill-shape-contract.md`.
- Review rows for the 10 modified parent skills for description and `Related Docs` drift; update where the parent skill now references the shared skeleton.
Edit `.claude/workflow/orchestrator.md`'s `## Runbook Trigger Map` to add one row keyed on `Returned log contains ## Phase Plan block` pointed at `.claude/workflow/orchestrator/mini-blueprint-plan.md`.

**Step 8 — Verification and regression (Workstream F).**
Run in order, halting on first failure:
1. `bun .claude/hooks/infrastructure/skill-registry.ts selftest` — hard gate.
2. `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint` — populated manifest required.
3. `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` for each of the 10 parent skills — `targeted/apply-change` must appear.
4. `bun run skills:scan` for new planner skill, 10 parent skill folders, `meta-create-skill`, `_template/`.
5. `bun run hooks:typecheck` — no incidental TypeScript drift.
6. `bun run hooks:verify` — full hook verification.
7. Manual smoke run end-to-end:
   - Operator invokes `/admin-design-mini-blueprint <prompt>` against a sandbox workspace.
   - Planner emits a `## Phase Plan` with at least three sequential phases (one risky output, one verify, one final audit at `checkpoint: true`).
   - Orchestrator parses the plan, presents it, waits for PROCEED.
   - Orchestrator walks phase 1, runs the verify phase, advances; final audit phase pauses on `checkpoint_gate`.
   - Standard `state.md` Recent-Actions rows are recorded.
   - **Parallel-walk smoke**: emit a separate plan containing two `parallel-with` siblings; orchestrator spawns concurrently per `.claude/workflow/orchestrator/parallel.md` cohort pattern.
   - **Malformed-plan smoke**: corrupt the YAML fence; orchestrator halts with `HALT: PLAN_PARSE_FAILED` per `.claude/workflow/orchestrator/halt.md` envelope.

# Risks

1. **dev-build-astro normalization regression.** Step 2 reshapes a live, consumed subroutine. `.claude/workspaces/website/blueprints/technical-seo-fix.md` (and any handoffs under `.spec/workspaces/website/orchestrator/handoffs/`) reference `dev-build-astro` + `targeted/apply-change`. If Step 5B's `plugin_dependency_setup_needed` signal or `matched_template_classes` output is dropped, the existing `phases/plugin-dependency-setup` chaining breaks (`.claude/skills/dev-build-astro/SKILL.md`). Mitigation: verification micro-gate A captures the pre-normalization manifest and diffs it; the smoke-run in step 8 covers a live Astro consumer path.

2. **Hook validation may reject `outputs.deliverable_path == outputs.log_path`.** Closure 3 names this as the v1 default, but the live handoff resolver and `.claude/hooks/infrastructure/` validators determine whether it actually passes (`.claude/workflow/orchestrator/handoff-schema.md`). The hook-validation guarded step in Step 5 catches this before the convention is locked. If it fails, the implementation phase adopts whatever resolution `admin-activate-workspace` uses in production (verified at planning grounding: `admin-activate-workspace/SKILL.md` declares `output-type: log` and `outputs` are not explicitly declared in the manifest body — implementation must trace how the orchestrator resolves its `deliverable_path` today).

3. **Registry self-test brittleness.** Any frontmatter typo in any of the 12 new or modified frontmatter blocks (planner skill, 9 retrofit wrappers, normalized dev-build-astro wrapper, `_template/subroutines/_example-targeted-apply-change.md`) blocks the registry (`.claude/hooks/infrastructure/skill-registry.ts selftest`). Mitigation: verification micro-gates A, B, and C run the manifest probe per parent skill incrementally rather than waiting for step 8; this localizes any typo to the immediately previous edit batch.

4. **Kit-template discovery deferred risks edit-then-discover ordering.** If the implementation phase edits all three kit templates without first confirming which one emits subroutine folders, two of the three edits may be unnecessary or actively wrong. Mitigation: step 4 explicitly orders discovery-first via end-to-end reads of all three templates, then edits the one (or two) that actually emit subroutine folders.

5. **Smoke-run coverage gap on parallel walking.** Step 8's smoke-run includes a dedicated parallel-walk smoke against `parallel-with` cohorts. If the smoke-run only exercises the sequential path, parallel.md's machinery is untested in this issue and the framework ships a planner that emits `parallel-with` and `work.items[]` blocks the orchestrator may not walk correctly. Mitigation: the smoke-run plan in step 8 is explicit about including both a sequential plan with `checkpoint: true` final audit and a separate plan with a `parallel-with` cohort.

6. **Verify-phase handoff construction under-specification.** Without the Tightening 3 prose in `mini-blueprint-plan.md` step 6, the orchestrator's verify-phase handoff payload is ambiguous and the runbook is incomplete. Implementation must not collapse step 6's "Verify-phase handoff construction block" into a sentence; it is a multi-paragraph block naming exact handoff fields per skill (`.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-audit-deliverable/SKILL.md`).

7. **Description-field length on the planner skill.** Decision 1 lock requires 40–80 words distinguishing transient one-execution plan from permanent blueprint and new skill folder. Writing this in fewer than 40 words trivializes the boundary; writing more than 80 drifts. Mitigation: implementation authoring drafts the description against a word-count check before committing.

8. **`_template/subroutines/` rename vs extend ambiguity.** Implementation must decide whether to rename `_template/subroutines/_example.md` to `_example-targeted-apply-change.md` or to extend it in place. The decision is non-trivial: if `_example.md` is currently used by other generic example flows, a rename breaks those; if it is targeted, an extension dilutes its purpose. Implementation synthesis should resolve this before step 4 begins by reading the file and any references in `meta-create-skill` and `_template/SKILL.md`.

# Simpler Alternative

The simpler implementation execution alternative is to batch all artifact writing into one parallel pass — shared skeleton, 10 thin wrappers, planner skill, runbook, and documentation simultaneously — then run verification at the end. Zero inter-step micro-gates; one large commit. This alternative is wrong for three reasons:

1. **Verification micro-gates A, B, and C are early-failure detectors that localize regressions.** Without them, a frontmatter typo or a dev-build-astro normalization regression surfaces only at step 8, after every other artifact has been written against an inconsistent catalog. The cost of unwinding is much higher than the cost of running incremental manifest probes (`.claude/hooks/infrastructure/skill-registry.ts manifest <skill>` per skill takes seconds).

2. **The shared skeleton is load-bearing.** Every thin wrapper references it via the one-line reference per `.claude/workflow/skill-shape-contract.md` line 40. Writing wrappers before the skeleton means writing references to a file that does not exist yet — the registry self-test will reject the wrappers. The dependency forces step 1 first regardless of how the rest of the implementation is sequenced.

3. **dev-build-astro normalization is the migration risk.** The 9 retrofit wrappers are new — they cannot regress anything because they did not exist before. dev-build-astro's normalization, by contrast, reshapes an existing subroutine with live consumers. Putting it second (immediately after the shared skeleton lands) means the normalized shape sets the bar for every subsequent wrapper, and verification micro-gate A catches any regression before the rest of the catalog is touched.

A second simpler implementation alternative is to skip step 8's parallel-walk smoke and rely on `.claude/workflow/orchestrator/parallel.md` plus the registry self-test as sufficient verification. Rejected because parallel.md's cohort machinery is non-trivial and the planner emits `parallel-with` blocks from v1 per Decision 14; a smoke-run that never exercises the cohort path leaves parallel walking untested in this issue. The cost of running one extra smoke plan is one operator turn; the cost of shipping untested parallel-walk behavior is operator-time on the first real plan that uses it.

A third simpler alternative is to defer the `_template/subroutines/_example-targeted-apply-change.md` and the kit-template fanout to a follow-up issue and ship only the planner skill, the runbook, the shared skeleton, and the 10 wrappers. Rejected because the framework-staple integration (Decision 7) is what prevents the catalog gap from re-opening as new skills are authored. Without `meta-create-skill` defaulting to the slot and without `_template/` carrying the canonical shape, the next skill author hits exactly the gap the operator's consumer-project test surfaced. The integration is small-cost (one to three template files plus one `SKILL.md` edit plus one example file) and high-value (prevents structural regression of the catalog).

# Checklist

### Pre-execution (before step 1)

- [ ] Implementation synthesis has resolved (a) the exact text of the kit-template slot, (b) whether `_template/subroutines/_example.md` is renamed or extended, (c) the exact wording of the halt-envelope clarification sentence.
- [ ] Capture the pre-normalization `dev-build-astro` manifest: `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro > /tmp/dev-build-astro-pre.json` (or equivalent) so step 2's verification micro-gate A has a diff target.
- [ ] Confirm no in-flight `.spec/workspaces/<name>/orchestrator/state.md` row references a paused phase using `dev-build-astro` + `targeted/apply-change`. If one exists, the normalization must coordinate with the paused state.

### Step 1 — Canonical shared skeleton

- [ ] Create `.claude/skills/_shared/subroutines/targeted/apply-change.md` with universal Process, canonical log section set, output contract, halt-code list, focused-change definition.
- [ ] No `_shared/subroutines/README.md` update yet (deferred to end of step 3).

### Step 2 — dev-build-astro normalization

- [ ] Read `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` end-to-end before editing.
- [ ] Rewrite as thin wrapper: frontmatter, one-line skeleton reference, Step 5B preserved verbatim, `matched_template_classes` output preserved verbatim, Domain notes preserved verbatim.
- [ ] Verification micro-gate A: `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro` matches pre-capture diff; references in `.claude/workspaces/website/blueprints/technical-seo-fix.md` and any live handoffs still resolve.

### Step 3 — Nine retrofit thin wrappers

- [ ] `.claude/skills/arch-create-analytics-config/subroutines/targeted/apply-change.md` (analytics config; `principles-arch.md`).
- [ ] `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md` (IA markdown; `principles-arch.md`).
- [ ] `.claude/skills/arch-create-wireframe/subroutines/targeted/apply-change.md` (wireframe; `principles-arch.md`).
- [ ] `.claude/skills/design-create-components/subroutines/targeted/apply-change.md` (component library; `principles-design.md`).
- [ ] `.claude/skills/design-create-compositions/subroutines/targeted/apply-change.md` (composition map; `principles-design.md`).
- [ ] `.claude/skills/design-create-design-system/subroutines/targeted/apply-change.md` (design tokens; `principles-design.md`).
- [ ] `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md` (mockup HTML; `principles-design.md`).
- [ ] `.claude/skills/write-content/subroutines/targeted/apply-change.md` (content deliverable; `principles-write.md`).
- [ ] `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md` (landing copy; `principles-write.md`).
- [ ] Each parent SKILL.md `## Subroutines` catalog row updated to advertise the new entry.
- [ ] Register the new shared skeleton in `.claude/skills/_shared/subroutines/README.md` `## Available Shared Subroutines` table (Tightening 1).
- [ ] Verification micro-gate B: `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` for each of the 10 parent skills; `bun run skills:scan` for the 10 parent skill folders.

### Step 4 — Framework-staple integration

- [ ] Discovery: read `.claude/skills/meta-create-skill/kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/unit-subroutine-template.md` end-to-end.
- [ ] Identify the template(s) that emit subroutine folders during `meta-create-skill` execution.
- [ ] Update only those templates with a `targeted/apply-change` slot referencing the shared skeleton.
- [ ] Update `.claude/skills/meta-create-skill/SKILL.md` so canonical flow emits `targeted/apply-change` as required default for `arch-`/`design-`/`dev-`/`write-` categories.
- [ ] Update `.claude/skills/_template/subroutines/_example-targeted-apply-change.md` (rename existing or extend in place per implementation-synthesis decision).
- [ ] Verification micro-gate C: smoke-run `meta-create-skill` against a sandbox `arch-` or `design-` skill; output includes `subroutines/targeted/apply-change.md` thin wrapper without operator opt-in.

### Step 5 — Planner skill

- [ ] Create `.claude/skills/admin-design-mini-blueprint/SKILL.md` with locked frontmatter, 40–80 word description, one required `operator_prompt` input, `Step 0: Load Handoff (BLOCKING)`.
- [ ] Body documents Decision 3 (fenced YAML shape), Decision 10 (QA pattern rules), Decision 11 (mapping table), Decisions 12 and 13 (malformed-plan halt + inline-YAML-paste edit), Decision 14 (parallelization heuristics citing `.claude/workflow/orchestrator/parallel.md`), the soft preference language, the canonical YAML example with verify phases, fork/join cohort, and per-phase batching.
- [ ] Hook-validation guarded step: `bun run hooks:verify` against a draft of the skill; `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint`. If `outputs.deliverable_path == outputs.log_path` is rejected, adopt `admin-activate-workspace`'s production resolution.
- [ ] Create `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` with the canonical YAML example.

### Step 6 — Orchestrator runbook

- [ ] Create `.claude/workflow/orchestrator/mini-blueprint-plan.md`.
- [ ] Plan-parsing section.
- [ ] Plan-approval section citing `.claude/workflow/orchestrator/invoke-contract.md` Step 4.
- [ ] Plan-walking section citing `.claude/workflow/orchestrator/verification.md` and `.claude/workflow/orchestrator/state-and-modes.md`.
- [ ] Verify-phase handoff construction block (Tightening 3) naming exact handoff fields per `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-audit-deliverable/SKILL.md`.
- [ ] Orchestration-hint expansion block (Tightening 4) citing `.claude/workflow/orchestrator/parallel.md`.
- [ ] Empty-subroutines validation block (Closure 1) citing `.claude/workflow/skill-shape-contract.md` `#mode-independent-dispatch`.
- [ ] Per-phase checkpoint semantics.
- [ ] Halt semantics block including the halt-envelope clarification sentence (residual) citing `.claude/workflow/orchestrator/halt.md`.
- [ ] Malformed-plan section (Decision 12).
- [ ] Plan-edit-then-PROCEED section (Decision 13).
- [ ] Session-crash resume section.
- [ ] Parallel-walking section citing `.claude/workflow/orchestrator/parallel.md` verbatim.

### Step 7 — Documentation alignment

- [ ] `.claude/docs/reference-index.md` row under `## Skills` for the planner skill.
- [ ] `.claude/docs/reference-index.md` row under `## Workflow` for the new runbook.
- [ ] `.claude/docs/reference-index.md` row under `## Shared` for the new shared skeleton.
- [ ] `.claude/docs/reference-index.md` rows reviewed for the 10 modified parent skills for description and `Related Docs` drift.
- [ ] `.claude/workflow/orchestrator.md` `## Runbook Trigger Map` row keyed on `Returned log contains ## Phase Plan block`.
- [ ] No drift introduced in `.claude/docs/framework-overview.md` or `.claude/docs/llm-context.md`.

### Step 8 — Verification and regression

- [ ] `bun .claude/hooks/infrastructure/skill-registry.ts selftest` passes.
- [ ] `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-design-mini-blueprint` returns a populated manifest.
- [ ] `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` shows `targeted/apply-change` for each of the 10 parent skills.
- [ ] `bun run skills:scan` passes for the new planner skill, 10 parent skill folders, `meta-create-skill`, `_template/`.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes.
- [ ] Sequential-walk smoke: planner emits a 3+ phase plan; orchestrator parses, presents, gates on PROCEED, walks one phase end-to-end, runs verify, pauses on final-audit `checkpoint_gate`; Recent-Actions rows recorded.
- [ ] Parallel-walk smoke: planner emits a plan with a `parallel-with` cohort; orchestrator spawns concurrently per `.claude/workflow/orchestrator/parallel.md`.
- [ ] Malformed-plan smoke: corrupt the YAML fence; orchestrator halts with `HALT: PLAN_PARSE_FAILED` per the standard halt envelope; standard Recent-Actions row recorded.

### Post-execution (after step 8)

- [ ] `.claude/docs/reference-index.md` row count under `## Skills` increases by exactly one; under `## Workflow` by exactly one; under `## Shared` by exactly one.
- [ ] No `.spec/` artifact directory was created for the plan itself.
- [ ] `## Doc/Code Tensions` in `planning/plan.md` is updated with the hook-validation outcome from step 5's guarded step (confirmation that `outputs.deliverable_path == outputs.log_path` passes, or the adopted alternate resolution).
- [ ] Issue advances `I-ready-create-mini-blueprint` → `C-ready-create-mini-blueprint` once execution completes; checking begins via `tamdoma-check-issue`.

## Rebuttal Addendum

Claude reviewed Codex's refreshed independent implementation position (the `# Position`, `# Recommended Direction`, `# Risks`, `# Simpler Alternative`, and `# Checklist` sections in `implementation/codex.md`). Per the `tamdoma-consult-issue` `## Standard Review Sequence` step 4, Codex's owned `## Rebuttal Addendum` was not read while writing this rebuttal (it remains a placeholder at the time of this writing; the constraint stands regardless).

Codex's position is substantively converged with Claude's on the 8-step shared-first execution order, on the six dominant implementation-time risks (six in each list, mostly overlapping with different framing), on the verify-then-final-audit QA spine, on the orchestration-hint semantics for `parallel-with` and `work.items[]`, and on the hook-validation requirement for the v1 `outputs.deliverable_path == outputs.log_path` convention. Both positions reject any state-machine-mode, handoff-schema, gate-type, hook, or persistent-artifact addition, matching the 14 operator-locked decisions inherited from `planning/plan.md`. The rebuttal therefore focuses on one substantive new item Codex contributes that Claude's independent position missed, two execution-philosophy differences worth resolving at synthesis, and one runbook-prose refinement that should land in the implementation deliverable.

**Endorsement — implementation-plan re-sync at synthesis is a load-bearing pre-execution step Claude omitted.** Codex's `# Position` paragraph 3 and `# Recommended Direction` step 1 correctly identify that the current `implementation/plan.md` carries pre-synthesis residue and must be rewritten during implementation synthesis before execution begins. Specifically: line 4 declares "Source: inherits from `issues/P-draft-create-mini-blueprint/planning/plan.md`" (stale prefix — issue is now `I-draft-`); line 10 declares "Two new files in `.claude/`" and the deliverables table lists five rows; line 11 declares "Implementation cannot proceed until those forks are resolved at synthesis time" (planning synthesis is complete as of 2026-05-14); line 14 declares "Execution trigger: Implementation begins after `consult-issue` has produced `issues/I-ready-create-mini-blueprint/`" while the implementation phase is at `I-draft-` and consultant work is still active. Claude's independent position treated the implementation brief as inherited and execution-ready, which is wrong — it inherits the planning brief's *decisions* but its own *body* still reads like a pre-synthesis stub. Synthesis must rewrite `implementation/plan.md` to inherit the 12-deliverable scope, the seven workstreams, and the full acceptance criteria from the synthesized `planning/plan.md`, scrub the stale fragments, and update the `Source:` line to point at the current issue-root path. This becomes the canonical execution contract; Claude's eight-step execution direction and Codex's nine-step execution direction both feed into it as the `## Ordered Execution Structure` section. The rebuttal therefore adopts Codex's pre-execution step as a synthesis prerequisite, ahead of all eight authoring steps.

**Defense — Claude's inter-step verification micro-gates (A, B, C) and the hook-validation guarded step inside step 5 are load-bearing fail-fast mechanisms that should survive synthesis.** Codex's `# Recommended Direction` runs verification entirely at the end (steps 1–9 are authoring; the `# Checklist` then enumerates registry self-test, manifest, scan, typecheck, verify, and one smoke at the bottom). Claude's position interleaves three manifest-probe micro-gates plus one hook-validation step between authoring batches. This is not a stylistic preference — it is a regression-localization strategy. Concretely: (a) Verification micro-gate A (between steps 2 and 3) catches `dev-build-astro` normalization regressions before the 9 retrofit wrappers are authored, so any regression is bound to one file edit rather than fanning out across ten; (b) Verification micro-gate B (between steps 3 and 4) catches per-wrapper frontmatter typos before the kit-template fanout begins, so the catalog is known-good before `meta-create-skill` is updated to default-emit the slot; (c) Verification micro-gate C (between steps 4 and 5) catches `meta-create-skill` integration regressions before the planner skill is authored; (d) The hook-validation guarded step inside step 5 catches a hook rejection of `outputs.deliverable_path == outputs.log_path` against a draft of the planner `SKILL.md` before the v1 convention is locked into the runbook prose at step 6. Without these micro-gates, a frontmatter typo or a hook rejection surfaces only at step 8 of the verify-at-end sequence, after every dependent artifact has been written against an inconsistent catalog. The cost of running `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` per skill at gate B is seconds; the cost of unwinding the kit-template fanout because the catalog is broken is hours. Synthesis should integrate these four micro-gates into the merged execution structure as explicit fail-fast points between authoring batches; Codex's verify-at-end list then becomes the *final* verification batch at step 8, not the only verification.

**Endorsement — Codex's runbook-prose refinement on `subroutines` validation strengthens Closure 1.** Codex's `# Recommended Direction` step 7 frames the runbook's `subroutines` handling as: "carry non-empty `subroutines` verbatim, delegate empty or omitted `subroutines` to SKILL.md local planning with a real objective." This is a useful refinement of the locked Closure 1 ("`subroutines: []` is accepted only as intentional local-planning delegation; any non-empty `subroutines` list must be validated against the target skill's on-disk subroutine surface before the orchestrator writes the per-phase handoff" — `planning/plan.md` `## Acceptance Criteria`). Codex names the two paths explicitly: non-empty list → validate against target-skill subroutine surface → carry verbatim into the per-phase `handoff-v1`; empty or omitted → delegate to the target skill's own `Step 1` planner (the target skill's `SKILL.md` Process picks subroutines internally from `handoff.objective`). Both behaviors are already correct per `.claude/workflow/skill-shape-contract.md` `#mode-independent-dispatch`, but Codex's explicit naming helps the implementer not collapse the two paths. Synthesis should adopt Codex's framing in the runbook step 6 deliverable.

**Endorsement — Codex's risk 1 (implementation-plan drift) and risk 6 (shallow QA) should join Claude's six risks for the merged risk list.** Risk 1 maps onto the implementation-plan re-sync endorsement above and is the highest-severity execution risk in either position — a worker following the current stale brief would ship five deliverables and pass a narrow smoke test while failing the synthesized planning contract on seven other deliverables. Synthesis should record it as the first item in the merged risk list. Risk 6 (shallow QA if only registry checks run) is implicit in Claude's smoke-run plan but Codex names it explicitly: shape scanning + registry manifest checks + hook typecheck/verify + a manual end-to-end smoke covering parse, PROCEED, one walked phase, verify handoff construction, and Recent-Actions state update. This explicit naming should land in the merged verification structure so an implementer does not skip the manual smoke once the automated checks pass.

**Framing — Codex's 9-step synthesis spine and Claude's 8-step execution spine describe the same execution path at different granularities.** Codex's step 1 (implementation-plan re-sync) is a synthesis pre-action that Claude missed; Codex's steps 2–9 collapse onto Claude's steps 1–7 plus the final verification batch. The most useful merge for `implementation/plan.md` `## Ordered Execution Structure` is: (0) Implementation synthesis rewrites `implementation/plan.md` to inherit the 12 deliverables and seven workstreams from the synthesized `planning/plan.md`; (1–8) Claude's authoring + verification micro-gate sequence executes; final smoke covers parallel walking and malformed-plan halt per Claude's step 8. Codex's checklist provides a clean cross-check on synthesis-pass coverage for the merged `## Detailed Checklist` rows. Both spines are preserved into the synthesized brief without conflict.

**No remaining decision fork.** Both consultants ratify the 14 locked decisions, the five integrated tightenings, and the three integrated closures from the synthesized planning brief. Both agree on the shared-first execution order (shared skeleton → dev-build-astro normalization → 9 retrofit wrappers + README registration → meta-create-skill + kit/template fanout → planner SKILL.md → orchestrator runbook → documentation → final verification). Both agree on the hook-validation requirement for the v1 output convention. Both agree on the orchestration-hint semantics for `parallel-with` and `work.items[]`. Synthesis should merge Codex's pre-execution implementation-plan re-sync into the merged `## Ordered Execution Structure` as step 0; integrate Claude's three inter-step verification micro-gates and the hook-validation guarded step as fail-fast points between authoring batches; adopt Codex's `subroutines` validation refinement into the orchestrator-runbook step-6 deliverable prose; and produce a merged risk list that includes Codex's implementation-plan-drift risk and shallow-QA risk alongside Claude's six finer-grained risks. The merged brief is execution-grade and unblocked. Issue root should advance from `I-draft-create-mini-blueprint` to `I-synth-create-mini-blueprint` in both worktree and main checkout per the issue-state sync rule once both rebuttal addendums are substantive.

## Addendum Log

- 2026-05-14 — Placeholder file created during portable-seed import.

- 2026-05-14 — **Wrote Claude's independent implementation position.** Read inherited `planning/plan.md` (synthesized brief with 14 locked decisions plus integrated tightenings and closures) and `implementation/plan.md` (seeded execution brief). Did not read `implementation/codex.md` per `tamdoma-consult-issue` `## Standard Review Sequence` step 2 ("do not read codex.md"). Position recommends executing the eight-step order from Claude's planning recommendation, refined with three verification micro-gates (A between steps 2 and 3, B between steps 3 and 4, C between steps 4 and 5) and one hook-validation guarded step inside step 5 against the v1 `outputs.deliverable_path == outputs.log_path` convention. Identified six implementation-time risks (dev-build-astro regression; hook validation on the v1 output convention; registry self-test brittleness; kit-template discovery-first ordering; smoke-run coverage including parallel walking; verify-phase handoff construction prose under-specification) and named three implementation-phase open detail items (kit-template slot text; `_template/subroutines/` rename-vs-extend; halt-envelope clarification sentence wording) for implementation synthesis to resolve before execution begins. Grounding consulted for this independent position: .claude/skills/admin-activate-workspace/SKILL.md (live `output-type: log` precedent referenced by Closure 3), .claude/skills/_shared/subroutines/README.md (Tightening 1 deliverable target — confirmed table shape and column conventions).

- 2026-05-14 — **Wrote Claude's owned implementation rebuttal addendum** against Codex's refreshed independent implementation position (`# Position`, `# Recommended Direction`, `# Risks`, `# Simpler Alternative`, `# Checklist` in `implementation/codex.md`). Did not read Codex's owned `## Rebuttal Addendum` while writing this rebuttal per `tamdoma-consult-issue` `## Standard Review Sequence` step 4 (Codex's owned addendum was a placeholder at the time of this writing; the constraint stands regardless). Outcome: substantive convergence on the 8-step shared-first execution order, the dominant implementation-time risks, the QA spine, and the hook-validation requirement. One substantive new item endorsed (Codex's pre-execution `implementation/plan.md` re-sync to inherit 12 deliverables, seven workstreams, and full acceptance criteria from the synthesized planning brief — Claude's independent position missed this; the implementation brief still carries stale "two new files" / "5 deliverables" / "P-draft-" source / "implementation cannot proceed" language from pre-synthesis seeding). One execution-philosophy defense recorded (Claude's three inter-step verification micro-gates A/B/C plus the hook-validation guarded step inside step 5 are load-bearing fail-fast localization mechanisms that should survive synthesis as explicit fail-fast points between authoring batches; Codex's verify-at-end list then becomes the final verification batch at step 8). One runbook-prose refinement endorsed (Codex's explicit naming of the `subroutines: []` delegation path versus non-empty validation path strengthens Closure 1 in the runbook step-6 deliverable). Two of Codex's risks endorsed for the merged risk list (implementation-plan drift as the highest-severity execution risk; shallow QA if only registry checks run). No remaining decision fork. Grounding consulted: implementation/codex.md (Codex's independent position only; owned rebuttal addendum not read), .claude/workflow/skill-shape-contract.md (#mode-independent-dispatch — endorsement of Codex's `subroutines` validation framing).
