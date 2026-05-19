# Seeded Framework Issue

## User Intent Snapshot

While running a blueprint-mode design phase whose target skill declared structured parallel execution in its manifest, the orchestrator wrote a single-Task handoff that collapsed every round (including the parallelizable prep round) into one sequential subagent. The work completed serially; the framework's declared parallel-execution contract was bypassed by orchestrator opinion. The user asked whether the run was parallel, confirmed the drift, and directed that the seed report describe a deterministic enforcement so the orchestrator cannot choose between the parallel-batch lane and the whole-skill-default lane on a skill whose manifest declares parallelism. The deterministic rule must apply across every blueprint phase and sub-phase, not just the phase that surfaced the symptom.

## Observed Symptom

During orchestrator-side construction of a blueprint phase's handoff JSON for a skill whose `SKILL.md` frontmatter declares the full parallel-execution shape (`parallelizable: true`, `parallel_max > 1`, `parallel_dimension`, `parallel_notes` naming the parallelizable subroutine, plus `unit_execution.batching` with a populated `batch_assignments_pattern`, `subroutine_path`, and `allowed_prep` list pointing to `prep/compute-batch-assignments` and at least one `batch/*` subroutine):

- The orchestrator omitted `handoff.subroutines`, populated `inputs.pages` as a single inline array covering all units, and spawned ONE Task. The single Task ran `phases/whole-skill-default` and processed every unit serially inside one subagent thread.
- The orchestrator's own end-of-turn report acknowledged the run had not been parallelized and offered to re-spawn. No hook fired before the spawn to refuse the monolithic shape. No checkpoint blocked the spawn. No validator surfaced a violation. The whole-skill-default path executed without any deterministic objection.
- The framework's `parallel.md` runbook contains two BLOCKING claims: (1) "If skill has `unit_execution` defined in frontmatter, you MUST use the bounded-batch prep + batch flow in this runbook. Monolithic spawns will be blocked by hooks." (2) "`parallelizable: true` without `unit_execution.batching` or `parallel_mode: internal` is invalid — hooks will BLOCK." Neither claim was honored at runtime in this consumer-project run.
- The framework's `skill-shape-contract.md` simultaneously permits the orchestrator to omit `handoff.subroutines` and lets `SKILL.md` "local-plan one or more advertised subroutines, run the whole-skill/default path when that is the better fit, or halt". The omitted-target local-planning rule is mode-independent — it applies in Blueprint mode just as it does in Direct mode.

The observed runtime behavior matches `skill-shape-contract.md`'s permissive rule and contradicts `parallel.md`'s BLOCKING claim. Both surfaces are framework-owned and both are read by the orchestrator while authoring a handoff.

## Expected Behavior

A skill whose manifest declares the full parallel-execution shape exposes a non-negotiable contract: the orchestrator must enter that skill through the manifest-declared parallel-batch lane. Concretely:

1. The orchestrator constructs one prep handoff that targets `prep/compute-batch-assignments` (or whichever prep subroutine appears in `unit_execution.allowed_prep`) and spawns one Task to run it. The prep run writes `_batch-assignments.yaml` and `manifest.yaml` to the manifest-declared paths.
2. The orchestrator then constructs N batch handoffs whose `subroutines` array contains exactly the manifest-declared `batch/*` subroutine, with `batch_id`, `manifest_path`, and `batch_assignments_path` populated as variant inputs and `parallel_max` honored as the concurrency cap. The orchestrator spawns these in waves up to `parallel_max` concurrent Tasks per wave.
3. After the batch waves complete, the orchestrator constructs sequential gather handoffs for `analysis/*`, `build/*`, and `validation/*` subroutines in the order declared by the skill, each as its own Task.
4. At no point is the orchestrator permitted to substitute `phases/whole-skill-default` for the parallel-batch lane on a skill that declared parallelism in its manifest.
5. An attempt to write a handoff that violates this contract is refused at handoff-write time by a deterministic enforcement gate. The refusal happens before any Task is spawned and before any subagent compute is consumed.
6. A documented escape hatch exists for Direct-mode ad-hoc runs and for the rare case where unit-level cross-dependencies actually prevent partitioning; the escape hatch is opt-in, requires a written reason inside the handoff, and is logged.

The same rule applies to every parallelizable skill in every blueprint and every sub-phase. No phase-by-phase whitelist. No "small enough to skip parallel" carve-out.

## Violated Framework Intent

`SKILL.md` frontmatter is the canonical contract that declares a skill's execution shape. When that contract carries the full parallel-execution shape, the orchestrator is expected to honor it. The framework already documents this expectation in three places:

- `parallel.md` declares the parallel-batch lane mandatory for `unit_execution` skills and asserts hook enforcement.
- `skill-shape-contract.md` defines `parallel_mode: internal` as the explicit opt-out for cases where the skill manages its own parallelism. The presence of this opt-out implies parallel-batch is the default-required lane for skills that did not declare `internal` mode.
- `orchestrator.md`'s runbook trigger map routes parallel work through `parallel.md` whenever `parallelizable: true` is declared.

The defect is that none of these three surfaces actually compels orchestrator behavior at runtime. The expectation is documented, the runbook trigger is documented, the BLOCKING language is documented — but the orchestrator can omit `handoff.subroutines`, fall through `skill-shape-contract.md`'s omitted-target local-planning rule, choose `phases/whole-skill-default` as "the better fit", and proceed to spawn a single monolithic Task. No gate refuses the resulting handoff.

`skill-shape-contract.md`'s omitted-target local-planning rule is itself fine in principle — it preserves Direct-mode usability and lets the skill pick a sensible default when targets are not pre-selected. The defect is that the rule has no carve-out for parallel-execution-declared skills, so it permits the very fall-through that `parallel.md` claims is BLOCKING.

## Why This Is Framework-Owned

Every surface implicated in the defect is framework-owned:

- `.claude/workflow/orchestrator/parallel.md` — declares the BLOCKING enforcement that did not fire.
- `.claude/workflow/skill-shape-contract.md` — permits the whole-skill-default fall-through with no parallel-execution carve-out.
- `.claude/workflow/orchestrator.md` — runtime-model description, runbook trigger map, no deterministic rule binding the orchestrator to the parallel-batch lane.
- `.claude/workflow/orchestrator/handoff-schema.md` — describes the `work` field, `subroutines` field, and parallel-handoff templates but does not require any of them when the target skill declares parallelism.
- `.claude/hooks/infrastructure/enforcement/` — would house any active gate refusing monolithic handoffs to parallel-execution-declared skills. The published claim that `validate-parallel-execution.ts` enforces the rule was not honored at runtime in this consumer-project run.
- `.claude/skills/<skill>/SKILL.md` — the consumer of the contract; this is where the manifest fields live that the orchestrator must respect.

No consumer project can fix any of those surfaces. A consumer project that hand-crafted a parallel-batch handoff sequence to compensate would be doing the framework's orchestrator job manually, on every blueprint, on every parallelizable phase.

The defect's blast radius is every parallelizable skill across every blueprint. It applies to write-content (page-batch writing), arch-create-wireframe (template-batch wireframing), design-create-components (page-batch shape extraction), design-create-compositions (per-page composition maps), dev-build-astro (per-page data extraction and page assembly), and every future skill that ships with a `parallelizable: true` manifest. The Phase 9 incident is one expression of the defect, not its scope.

## Broken Systemic Contract

The contract: when `SKILL.md` frontmatter declares the full parallel-execution shape, the orchestrator's handoff for that skill must enter the manifest-declared parallel-batch lane, and the framework deterministically refuses any handoff that does not.

The break: the contract is described in `parallel.md` (BLOCKING language), implied by `skill-shape-contract.md`'s `parallel_mode: internal` opt-out structure, and routed by `orchestrator.md`'s trigger map — but it is not actually enforced. Three conjoined gaps produce the unenforced state:

1. `skill-shape-contract.md`'s omitted-target local-planning rule has no carve-out for parallel-execution-declared skills, so it explicitly permits the very fall-through path that breaks the contract.
2. `parallel.md`'s "Monolithic spawns will be blocked by hooks" claim references a validator that did not refuse the offending handoff at runtime in this consumer-project run. Either the validator does not exist, is not wired into the active enforcement engine, does not observe Agent-tool spawns the same way it observes the framework's historical Task tool name, or short-circuits before reading the target manifest.
3. `orchestrator.md`'s runtime-model description and runbook trigger map describe the right behavior in prose but do not translate that behavior into a deterministic refusal at handoff-write time.

All three gaps must close to restore the contract. Closing only one — for example, deleting the omitted-target local-plan path — would damage Direct-mode usability. Closing only the validator — without resolving the doc tension between `parallel.md` and `skill-shape-contract.md` — would surface a runtime refusal that contradicts a permissive contract surface, leaving the orchestrator wedged between two framework files.

## Scope Of The Framework Problem

The scope has three concentric rings; the seed should land all three.

**Ring 1 — Resolve the doc/code tension at the contract surfaces.**

- `skill-shape-contract.md` gains an explicit carve-out: when the target skill's manifest declares parallel execution (`parallelizable: true` plus either `unit_execution.batching` or `parallel_mode: internal`), the orchestrator's omitted-target local-planning rule does NOT permit `phases/whole-skill-default`. The skill must enter through the manifest-declared parallel-batch lane (for `unit_execution.batching`) or through its single-agent internal-parallelism lane (for `parallel_mode: internal`). Direct-mode whole-skill-default remains usable only when the manifest does not declare parallel execution.
- `parallel.md`'s BLOCKING language is reconciled with `skill-shape-contract.md`'s carve-out so the two surfaces tell the same story.
- `orchestrator.md`'s runbook trigger map upgrades the parallel-work trigger from advisory ("read this runbook when `parallelizable: true`") to mandatory ("orchestrator MUST enter the parallel-batch lane when `parallelizable: true` is declared").

**Ring 2 — Deterministic enforcement gate at handoff-write time.**

- A new enforcement rule lives under `.claude/hooks/infrastructure/enforcement/rules/` and runs in the PreToolUse handoff-write path. The rule reads the target skill's `SKILL.md` frontmatter. When the manifest declares parallel execution and the candidate handoff omits the parallel-batch shape (missing `subroutines` array carrying the manifest-declared batch subroutine, OR missing `work.items` covering the unit set, OR using `phases/whole-skill-default` against a parallel-execution-declared skill, OR omitting prep subroutine when one is declared in `allowed_prep`), the rule refuses the handoff before any Task is spawned. The refusal carries a structured error code (e.g., `PARALLEL_EXECUTION_MANDATE_VIOLATION`) and names the exact manifest fields and the exact missing handoff fields.
- The rule treats Agent-tool spawns and the framework's historical Task-tool name identically. Any spawn lane the orchestrator can reach is observed.
- The rule fires at handoff-write time, not at subagent spawn time. The handoff JSON on disk is refused before write completes. The orchestrator cannot proceed to the spawn.

**Ring 3 — Documented opt-out with audit trail.**

- A single named opt-out exists: an `options.parallel_override` field on the handoff, with required sub-fields `reason` (free-text written justification), `authorized_by` (the user-facing PROCEED authority), and `applies_to_round` (which parallelizable round is being collapsed). The override applies to ONE handoff for ONE round, not the entire phase.
- Direct-mode ad-hoc runs of the same skill do not need the override because Direct-mode local-planning is preserved for skills whose manifest does not declare parallel execution. For skills that do declare parallel execution, Direct-mode runs MUST go through the parallel-batch lane unless the override is explicitly set.
- Every override use writes a structured entry to the orchestrator's audit log so override invocations are reviewable.

## Recommended Direction

The smallest viable remediation is Ring 1 alone (two doc edits and one trigger-map word change). Ring 1 without Ring 2 leaves the doc and the runtime out of step the moment the contract surfaces drift again. Ring 2 without Ring 3 has no escape valve for the legitimate edge cases. Ring 3 without Ring 2 is voluntary and reintroduces orchestrator discretion.

All three rings should land in one consult-issue planning pass. Suggested execution order during `tamdoma-consult-issue`:

1. Land Ring 1 first as no-behavior-change documentation diffs. These can be reviewed and merged independently. They make the contract honest before the runtime starts enforcing it.
2. Land Ring 3's schema addition next (`options.parallel_override`) so the override surface exists before the gate is wired. Add the schema field, the validator, and the audit-log entry.
3. Land Ring 2 last as the enforcement gate. With Ring 1 + Ring 3 in place, Ring 2's refusal path has a clean contract to enforce and a clean opt-out to point at.

The framework's existing trigger map (`parallel.md` triggered by `parallelizable: true`) is the right hook point. The change is upgrading the trigger from advisory routing to a hard refusal at the handoff-write boundary.

For the consumer-project incident that surfaced this seed, no remediation is needed beyond the framework fix: the produced deliverables are correct (parallelism is a wall-clock concern, not a correctness concern). The defect is forward-looking — every future parallelizable phase across every consumer project will continue to drift until the framework gate exists.

## Acceptance Criteria

1. `skill-shape-contract.md`'s omitted-target local-planning rule includes an explicit carve-out: for skills whose manifest declares parallel execution, `phases/whole-skill-default` is not a permitted delegated plan. The skill must enter through the manifest-declared parallel-batch lane or its `parallel_mode: internal` lane.
2. `parallel.md`'s BLOCKING language is preserved and reconciled with `skill-shape-contract.md` so the two surfaces do not contradict each other. Each surface cross-references the other.
3. `orchestrator.md`'s runbook trigger map upgrades the parallel-work trigger from "Read this runbook when..." to "Orchestrator MUST enter the parallel-batch lane when..." and cites the new enforcement rule.
4. A new enforcement rule (candidate name `parallel-execution-mandate.ts`) exists under `.claude/hooks/infrastructure/enforcement/rules/`, runs at handoff-write time, reads the target skill's `SKILL.md` frontmatter, and refuses any handoff that violates the parallel-batch contract on a parallel-execution-declared skill. The refusal carries a structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` code and names the offending fields.
5. The enforcement rule observes both Agent-tool and Task-tool spawn lanes identically. No path reaches a parallel-execution-declared skill without passing through the rule.
6. The handoff schema (`handoff-schema.md`) documents a single named opt-out: `options.parallel_override` with required `reason`, `authorized_by`, `applies_to_round` sub-fields. The validator accepts the opt-out only when all three sub-fields are populated.
7. Every override use writes a structured audit-log entry naming the skill, blueprint, phase, round, reason, and authorizing user.
8. `tamdoma-explain-issue` (or the closest framework explainer surface) gains a short note describing the mandate and the opt-out so future orchestrator runs ground in the rule before drifting from it.
9. The validator has test coverage for: (a) parallel-execution-declared skill + monolithic handoff → refused; (b) parallel-execution-declared skill + correct parallel-batch handoff → accepted; (c) parallel-execution-declared skill + valid `parallel_override` → accepted; (d) non-parallelizable skill + monolithic handoff → unaffected (no false positive); (e) Direct-mode call to a parallel-execution-declared skill without override → refused; (f) Direct-mode call to a non-parallel-execution-declared skill → unaffected.
10. The Phase 9 incident in the consumer project that surfaced this seed is not retroactively re-run. Forward-only: the mandate applies to future handoffs.

## Constraints And Exclusions

1. Direct-mode usability for skills that do NOT declare parallel execution is preserved. The omitted-target local-planning rule remains as-is for that population. The carve-out applies only to skills whose manifest declares parallel execution.
2. The `phases/whole-skill-default` subroutine is not deprecated. It remains valid for ad-hoc/Direct-mode runs of skills whose manifest does not declare parallel execution. It remains valid behind an explicit `parallel_override` for the rare case where a parallel-execution-declared skill is run in collapsed mode with written justification.
3. No retroactive enforcement on existing deliverables. The mandate is forward-only.
4. No phase-by-phase whitelist or "small skill" carve-out. The mandate is binary on the manifest declaration, not graduated on phase size or expected runtime.
5. No new manifest fields on `SKILL.md`. The existing `parallelizable`, `parallel_max`, `parallel_dimension`, `parallel_notes`, `unit_execution`, and `parallel_mode` fields are sufficient to detect the mandate's applicability. Adding new manifest fields would multiply the contract surface unnecessarily.
6. The opt-out `options.parallel_override` is a handoff field, not a manifest field. Skills do not declare themselves opt-out-eligible; every parallel-execution-declared skill can be opt-out-overridden on a per-handoff basis with written reason.
7. Step-level parallelism (concurrent different subroutines within a single skill run, per `parallel.md`'s "Step-Level Parallelism" section) is explicitly out of scope. That convention remains advisory and skill-managed. The mandate addresses item-level parallelism only.
8. The mandate is not coupled to LLM judgment. The refusal rule is a deterministic walk of structured fields with deterministic match rules.

## Sanitized Evidence Summary

During a blueprint-mode design phase, the orchestrator constructed a single-Task handoff against a skill whose manifest declared the full parallel-execution shape (parallelizable flag, parallel_max, parallel_dimension, parallel_notes, unit_execution.batching with prep and batch subroutine paths). The handoff omitted the parallel-batch subroutine targets, omitted the `work.items` array, and targeted no prep subroutine. The spawned subagent ran `phases/whole-skill-default` and processed every unit serially. No gate refused the handoff; no validator surfaced the violation; no checkpoint blocked the spawn. The framework's own `parallel.md` runbook declares this kind of monolithic spawn BLOCKED by hooks, but the BLOCKING claim was not honored at runtime in this consumer-project run. The framework's `skill-shape-contract.md` simultaneously permits the omitted-target fall-through that produced the monolithic handoff, with no carve-out for parallel-execution-declared skills. The two framework surfaces contradict each other; the runtime followed the permissive surface.

## Framework Context Anchors

### Skills

- `.claude/skills/design-create-components/SKILL.md` — the live surface whose manifest declared the parallel-execution shape that the orchestrator bypassed; representative of every parallel-execution-declared skill.
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` — the non-parallel fall-through path that the orchestrator selected.
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — the parallel-batch lane's prep subroutine that was bypassed.
- `.claude/skills/design-create-components/subroutines/batch/shape-extraction-batch.md` — the parallel-batch lane's batch subroutine that was bypassed.

### Documentation

- `.claude/docs/reference-index.md` — required first-lookup surface for framework grounding.

### Workflow

- `.claude/workflow/orchestrator.md` — runtime-model description and runbook trigger map; documents the parallel routing but does not enforce it.
- `.claude/workflow/orchestrator/parallel.md` — declares the BLOCKING enforcement claim that did not fire; primary doc surface for the parallel-batch lane.
- `.claude/workflow/skill-shape-contract.md` — defines the omitted-target local-planning rule and the `parallel_mode: internal` opt-out structure; permits the fall-through that bypasses the contract.
- `.claude/workflow/orchestrator/handoff-schema.md` — describes the `subroutines` field, the `work` block, and the parallel-handoff templates; does not require any of them when the target skill declares parallelism.
- `.claude/workflow/orchestrator/state-and-modes.md` — documents `spawn_gate` as one of the active orchestrator gates; the mandate would add deterministic refusal logic at this gate.

### Principles

- None directly applicable. The defect is at the dispatch/enforcement layer, below the principles layer.

### Root Artifacts

- None.

## Doc/Code Tensions

1. `parallel.md` declares "If skill has `unit_execution` defined in frontmatter, you MUST use the bounded-batch prep + batch flow in this runbook. Monolithic spawns will be blocked by hooks." `skill-shape-contract.md`'s omitted-target local-planning rule simultaneously permits exactly the monolithic spawn that `parallel.md` claims is BLOCKED. Two framework files give contradictory rulings on the same handoff shape.
2. `parallel.md` declares "Hooks enforce this policy in `validate-parallel-execution.ts`." The hook did not fire on the offending handoff in this consumer-project run. Either the validator does not exist, is not wired into the active enforcement engine, does not observe the spawn lane the orchestrator used, or short-circuits before reading the target manifest. The framework doc asserts an enforcement surface that the runtime does not honor.
3. `orchestrator.md`'s runbook trigger map routes parallel work to `parallel.md` advisorily ("Read this runbook when..."). `parallel.md` itself uses BLOCKING language. The advisory routing in `orchestrator.md` understates the contract.
4. `skill-shape-contract.md`'s omitted-target local-planning rule explicitly permits the orchestrator to omit `handoff.subroutines` and let `SKILL.md` choose the whole-skill/default path. This rule is mode-independent (applies in Blueprint mode just as in Direct mode) and has no carve-out for parallel-execution-declared skills. The rule and the contract are in direct conflict for the parallel-execution-declared skill population.
5. `skill-shape-contract.md` defines `parallel_mode: internal` as an explicit opt-out for cases where the skill manages its own parallelism. The presence of this opt-out implies parallel-batch is the default-required lane for skills that did not declare `internal` mode — but neither `skill-shape-contract.md` nor `orchestrator.md` codifies that implication into a refusal rule.
6. `parallel.md` describes the parallel-handoff template using `work.items` plus `parallel_max` (the "one handoff per unit" pattern in Approach 1) AND the bounded-batch pattern (one prep handoff plus N batch handoffs targeting `batch/*` subroutines). The two patterns are not equivalent — Approach 1 spawns N agents for N units; bounded-batch spawns `parallel_max` agents each processing a batch. `parallel.md` itself notes the N-agents pattern is "deprecated and removed for unit_execution skills". The two patterns coexist in the same runbook without a clear single canonical lane for the mandate to enforce.
7. The framework's `tamdoma-seed-issue` Framework Context Anchor methodology directs grounding consumers to test abstract contracts against live surfaces. This defect is precisely the kind a routine pre-spawn grounding pass should catch — but the methodology has no enforcement surface at handoff-write time, so contract drift survives into runtime.

My last operation: wrote the seed report `issues/P-draft-parallel-execution-mandate.md`.
Next step: hand the seed report to `tamdoma-consult-issue` in the framework repo.
Grounding: .claude/workflow/orchestrator.md, .claude/workflow/orchestrator/parallel.md, .claude/workflow/skill-shape-contract.md, .claude/workflow/orchestrator/handoff-schema.md, .claude/workflow/orchestrator/state-and-modes.md
