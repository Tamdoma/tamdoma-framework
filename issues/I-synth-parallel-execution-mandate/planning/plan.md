# Planning Plan — Parallel Execution Mandate

## User Intent Snapshot

**Requested change.** Make `parallelizable: true` + `unit_execution.batching` on a skill's `SKILL.md` frontmatter a non-negotiable runtime contract. The orchestrator must enter the manifest-declared parallel-batch lane (prep → batch waves → gather), and any handoff that would substitute `phases/whole-skill-default` (or otherwise collapse parallel work into one monolithic sequential subagent) must be refused deterministically at handoff-write/spawn time. The mandate applies to every blueprint phase and sub-phase, in Blueprint and Direct mode alike.

**Outcome sought.** Three concentric repairs land together:

1. The two contradicting framework surfaces (`parallel.md` BLOCKING claim and `skill-shape-contract.md` omitted-target local-planning rule) tell one consistent story.
2. The existing PreToolUse enforcement chain (`parallel-execution.ts` rule + `validate-parallel-execution.ts` validator) is hardened so monolithic spawns against a parallel-execution-declared skill cannot leak through any partition (including `phases/*`).
3. A single documented per-handoff escape hatch (`options.parallel_override` with `reason`, `authorized_by`, `applies_to_round`) exists for legitimate cross-dependency cases, with audit-log capture.

**Why this matters now.** The defect's blast radius is every parallelizable skill across every blueprint: `write-content`, `arch-create-wireframe`, `design-create-components`, `design-create-compositions`, `dev-build-astro`, and every future skill that ships with `parallelizable: true` plus `unit_execution.batching`. The seed surfaced in a Phase 9 `design-create-components` run; without the fix, the next parallelizable phase on any consumer project will continue to silently serialize despite the framework's stated BLOCKING enforcement claim.

**Constraints and exclusions.**

- Direct-mode usability for skills that do NOT declare parallel execution is preserved as-is. The `skill-shape-contract.md` omitted-target local-planning rule remains intact for that population.
- `phases/whole-skill-default` is not deprecated. It remains valid for ad-hoc/Direct-mode runs of skills whose manifest does not declare parallel execution, and behind an explicit `options.parallel_override` for the rare collapsed-mode case.
- No retroactive enforcement on existing deliverables. The mandate is forward-only.
- No phase-by-phase whitelist or "small skill" carve-out. The mandate is binary on the manifest declaration.
- No new manifest fields on `SKILL.md`. The existing `parallelizable`, `parallel_max`, `parallel_dimension`, `parallel_notes`, `unit_execution`, `parallel_mode` fields are sufficient to detect applicability.
- The opt-out is a handoff field, not a manifest field.
- Step-level parallelism (concurrent different subroutines within one skill run) stays advisory and out of scope.
- The mandate is a deterministic walk of structured fields; no LLM judgment.

**Decision trigger.** Both consultant files must contain substantive independent positions plus substantive owned rebuttal addendums; planning synthesis then renders the merged `plan.md`. Issue advances to `P-synth` only when this is true.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill carries an advisory row for parallelizable skill spawn handoff with `reason_blocking_not_owned: owner created by issue P-draft-parallel-execution-mandate. Promotion criterion: Runtime owner lands when non-batch partitions are refused for `unit_execution.batching` skills and the explicit override surface is audited.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-parallel-execution.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

In scope:

- Reconcile `parallel.md` and `skill-shape-contract.md` so the omitted-target local-planning rule has an explicit carve-out for parallel-execution-declared skills.
- Upgrade `orchestrator.md` runbook trigger map language from advisory ("Read this runbook when...") to mandatory ("Orchestrator MUST enter the parallel-batch lane when...") with a citation to the enforcement rule.
- Close the runtime leak in `validate-parallel-execution.ts` so `phases/whole-skill-default` (or any non-`batch`/`units`/`allowed_prep` partition) is refused against a `unit_execution.batching` skill.
- Add the per-handoff escape hatch `options.parallel_override` with `reason`, `authorized_by`, `applies_to_round` and audit-log capture; reconcile with the existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` flow.
- Update `handoff-schema.md` to document the override field and the parallel-batch-lane requirement.
- Add hook tests in `.claude/hooks/tests/` covering the six acceptance cases.
- Update `.claude/docs/reference-index.md` (`Related Docs` column) for every touched file and every new file.
- Add a short explainer to `tamdoma-explain-issue` (or closest explainer surface) so orchestrator runs ground in the mandate before drifting.

Out of scope:

- Migrating skills that have not yet declared `parallelizable: true`. The mandate is binary on declaration; non-declaring skills are unaffected.
- N-agents-per-unit pattern; `parallel.md` already documents that as deprecated for `unit_execution` skills.
- Step-level (cross-subroutine within one skill) parallelism enforcement.
- Rewriting the consumer-project Phase 9 incident; forward-only.

- Phase Contracts refresh: `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill owns the advisory Phase Contracts row for parallelizable skill spawn handoff; promotion waits on `owner created by issue P-draft-parallel-execution-mandate` with `Promotion criterion: Runtime owner lands when non-batch partitions are refused for `unit_execution.batching` skills and the explicit override surface is audited.`

## Non-Goals

- Adding a new `SKILL.md` manifest field. The existing fields are sufficient.
- Creating a separate `parallel-execution-mandate.ts` rule file when the existing `parallel-execution.ts` rule + validator can carry the new clauses. Reuse the existing surface; do not introduce a parallel enforcement lane.
- Auto-promoting `phases/whole-skill-default` into an opt-in flag on the skill manifest; the carve-out is per-handoff via `options.parallel_override`, not per-skill.
- Auto-resolving genuine cross-unit dependencies. Those are operator decisions; the override surfaces them.

## Deliverables

1. Reconciled framework docs: `parallel.md`, `skill-shape-contract.md`, `orchestrator.md`, `handoff-schema.md`, and a short note in the explainer surface.
2. Hardened validator: a new positive-shape clause in `validate-parallel-execution.ts` (the function already named `validateUnitExecutionEntries`) that refuses non-`batch`/`units`/allowed-`prep` partitions on parallel-execution-declared skills, with a structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` block code.
3. Handoff-schema extension: `options.parallel_override` (typed object with `reason`, `authorized_by`, `applies_to_round`); validator accepts the override only when all three sub-fields are populated; audit-log entry written via existing `hook-logger`/audit log path.
4. Test coverage in `.claude/hooks/tests/`: monolithic + parallel-execution skill → refused; correct parallel-batch handoff → accepted; valid override → accepted; non-parallelizable skill + monolithic → unaffected; Direct-mode + no override → refused; Direct-mode + non-parallelizable skill → unaffected.
5. Reference-index update covering every touched file.
6. One short explainer note in `tamdoma-explain-issue`'s grounding pass output (the explainer reads framework docs; the mandate becomes part of the standard grounding set so orchestrator runs see it before drifting).

## Inputs Reviewed

- Imported portable seed report: `issues/P-draft-parallel-execution-mandate.md`.
- `.claude/docs/reference-index.md` — required first-lookup surface.
- `.claude/workflow/orchestrator.md` — runtime model + runbook trigger map (lines 80, parallel-work trigger row).
- `.claude/workflow/orchestrator/parallel.md` — BLOCKING claims at lines 41, 43, 428–434; bounded-batch protocol.
- `.claude/workflow/orchestrator/handoff-schema.md` — `subroutines`, `work`, and `options` field definitions.
- `.claude/workflow/skill-shape-contract.md` — omitted-target local-planning rule at lines 67–79; the `parallel_mode: internal` opt-out structure.
- `.claude/workflow/orchestrator/state-and-modes.md` — `parallel_override` already listed in the Gate Summary.
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — priority 30 rule wiring.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` line 117 — `Agent`→`Task` canonicalization confirmed.
- `.claude/hooks/validation/validate-parallel-execution.ts` — full validator, including `validateUnitExecutionEntries` (lines 264–311) where the leak lives.
- `.claude/hooks/userprompt/userprompt-controls.ts` — existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` flow at lines 153–156.
- `.claude/skills/design-create-components/SKILL.md` — concrete parallel-execution-declared skill manifest (`parallelizable: true`, `unit_execution.batching`, `allowed_prep`).
- `.claude/skills/design-create-components/subroutines/{prep,batch,phases}/*` — the lane subroutines bypassed by the leak.

## Findings

**F1. The validator exists and runs; the runtime leak is one missing clause.**
`.claude/hooks/validation/validate-parallel-execution.ts` is loaded by `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` at priority 30. The rule's `appliesTo.tools` is `['Task', 'Skill']`; `normalize.ts:117` canonicalizes `Agent`→`Task` so all three spawn lanes are observed identically. When the target skill declares `parallelizable: true` plus `unit_execution.batching`, the validator routes into `validateUnitExecutionEntries`. That function has clauses for three partitions: `batch/*` (requires `batch_id`, `manifest_path`, `batch_assignments_path` inputs), `units/*` (requires `unit_spec_path`), and `prep/*` (must be in `allowed_prep`). No clause refuses `phases/*` against a `unit_execution.batching` skill, so a handoff whose `subroutines: ["phases/whole-skill-default"]` against `design-create-components` passes the rule and the spawn proceeds. The Phase 9 incident is one expression of this leak.

**F2. Document tension is real and orthogonal to the runtime leak.**
`parallel.md` lines 41 and 428–434 declare monolithic spawns BLOCKED. `skill-shape-contract.md` lines 67–84 permit the orchestrator to omit `handoff.subroutines`, hand target choice back to `SKILL.md`, and let `SKILL.md` "run the whole-skill/default path when that is the better fit." Two framework files give contradictory rulings on the same handoff shape. Even after F1 is fixed, the doc tension survives unless `skill-shape-contract.md` gains an explicit carve-out for parallel-execution-declared skills.

**F3. `orchestrator.md`'s runbook trigger map understates the contract.**
Line 80 reads "Read this runbook when `work.items.length >= 3` or `parallelizable: true`." This is advisory phrasing. `parallel.md` itself uses BLOCKING language. The advisory framing in `orchestrator.md` is the third-surface drift that lets the orchestrator treat the parallel-batch lane as discretionary.

**F4. A per-handoff override surface does not yet exist.**
`parallel_override` exists in `state-and-modes.md` as a Gate, and `userprompt-controls.ts` accepts a session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` from UserPromptSubmit. That surface is a one-shot, session-level escape valve consumed inside the validator. It is not a per-handoff, written-justification, audit-logged surface. Ring 3's `options.parallel_override` is genuinely new and complements the existing session-level override without duplicating it.

**F5. Blueprint-phase encoding is part of the contract surface.**
`skill-shape-contract.md` lines 104–106 say "Blueprint phases encode exact selected targets with `subroutines:` as an ordered array. When that array is non-empty, the orchestrator must carry it verbatim into the spawned handoff." If a blueprint phase YAML declares `subroutines: ["phases/whole-skill-default"]` against a parallel-execution-declared skill, the orchestrator currently does carry it verbatim. The validator must also refuse blueprint phases that pre-encode a non-parallel-batch lane against a parallel-execution-declared skill, or at least refuse the resulting handoff so the leak cannot launder through blueprint authoring.

**F6. The fix vector is the existing rule, not a new file.**
The seed report proposes a new rule file named `parallel-execution-mandate.ts` under `.claude/hooks/infrastructure/enforcement/rules/`. Host-codebase fit favors extending the existing `parallel-execution.ts` rule + `validate-parallel-execution.ts` validator: they already own the priority slot (30), already observe both spawn lanes, already read the same frontmatter, already plumb through the override flow, and already ship as a wired rule via `engine.ts`. A new file would duplicate that wiring and create a parallel enforcement path. The mandate's new clause belongs inside `validateUnitExecutionEntries` as a positive-shape check, with the block code `PARALLEL_EXECUTION_MANDATE_VIOLATION` for the structured error.

**F7. The override field couples cleanly to the existing audit/log path.**
`hook-logger` already emits structured `pushBlock`/`pushNotice` records. The override consumption path can `pushNotice('parallel-mandate-override', ...)` with the structured fields the audit log already supports. No new logging primitive is required.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill carries an advisory row for parallelizable skill spawn handoff with `reason_blocking_not_owned: owner created by issue P-draft-parallel-execution-mandate. Promotion criterion: Runtime owner lands when non-batch partitions are refused for `unit_execution.batching` skills and the explicit override surface is audited.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-parallel-execution.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Decision Framing

The framework already owns every contract surface implicated in the defect. The question is whether to remediate by adding a new enforcement lane (the seed report's Ring 2 proposal) or by hardening the existing one (the host-codebase-fit reading of F1 and F6). Both consultant positions should evaluate that fork explicitly. Synthesis weighs the answer against the six review lenses (QA, Systems, Security, Scale, Intent, DRY) and against the framework's existing infrastructure pattern: one validator per concern, wired through `engine.ts`, with priority numbers reflecting layering.

The doc reconciliation (Ring 1) is the no-behavior-change starting move. Ring 3's schema addition stages the override surface before Ring 2's hardened refusal cites it. Ring 2 lands last with the runtime teeth.

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Detailed Checklist

### Ring 1 — Doc reconciliation (no behavior change)

- [ ] **`.claude/workflow/skill-shape-contract.md`** — add an explicit carve-out under the `## External-Control Boundary and Dispatch Contract` section (anchor `#omitted-target-local-planning`). The carve-out says: when the target skill's manifest declares parallel execution (`parallelizable: true` plus either `unit_execution.batching` or `parallel_mode: internal`), the local-planning rule does NOT permit `phases/whole-skill-default`. The skill must enter through the manifest-declared parallel-batch lane (`unit_execution.batching`) or its single-agent internal-parallelism lane (`parallel_mode: internal`). Cross-reference `parallel.md` and the enforcement rule.
- [ ] **`.claude/workflow/orchestrator/parallel.md`** — preserve the existing BLOCKING language; add a cross-reference back to `skill-shape-contract.md`'s carve-out so the two surfaces tell one story. Reconcile the wording at lines 41 and 428–434 to point at the new carve-out and the new `options.parallel_override` escape hatch.
- [ ] **`.claude/workflow/orchestrator.md`** — change the runbook trigger map row for the parallel-work trigger from "Read this runbook when..." to "Orchestrator MUST enter the parallel-batch lane when `parallelizable: true` is declared." Cite the new enforcement clause's block code.
- [ ] **`.claude/workflow/orchestrator/handoff-schema.md`** — document the parallel-batch lane requirement under the parallel-execution section; document `options.parallel_override` with its required sub-fields under the advanced/compatibility fields tier; cross-link to `parallel.md` and `skill-shape-contract.md`.

### Ring 2 — Deterministic runtime refusal (the runtime teeth)

- [ ] **`.claude/hooks/validation/validate-parallel-execution.ts`** — extend `validateUnitExecutionEntries`. When `fm.unit_execution.batching` is configured on a `parallelizable: true` skill (or any skill with `unit_execution.batching` declared), the entries array must contain at least one `batch/*` target OR an allowed-`prep/*` target. Any partition outside `batch/*`, `units/*`, and the explicit `allowed_prep` set is refused with a structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` block code. The message names the offending subroutine target and the manifest fields that govern the mandate.
- [ ] **`.claude/hooks/validation/validate-parallel-execution.ts`** — wire the `options.parallel_override` consumption path. When `handoff.options.parallel_override` is present and all three sub-fields (`reason`, `authorized_by`, `applies_to_round`) are populated non-empty, the new mandate check is bypassed for that handoff. The session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` flow continues to exist for the existing one-shot use case; the new handoff-level override takes precedence when both are present.
- [ ] **`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`** — no rule-file restructuring required; the existing rule already pipes `handoff` into the validator. Confirm the validator's structured-error payload propagates through `pushBlock` with the new code.
- [ ] **`.claude/hooks/types/index.ts`** (or the matching types file) — add the typed shape for `options.parallel_override`.
- [ ] **Audit-log capture** — when an override is consumed, emit a notice (`pushNotice`) carrying `skill`, `blueprint`, `phase`, `applies_to_round`, `reason`, `authorized_by`, `gateId`. Confirm the existing audit log captures notice entries; if it captures only blocks, add the notice channel to the audit log writer in the smallest viable patch.

### Ring 3 — Handoff opt-out surface (the documented escape hatch)

- [ ] **`.claude/workflow/orchestrator/handoff-schema.md`** — add `options.parallel_override` to the Advanced/Compatibility Fields table with the three required sub-fields documented, an example handoff illustrating the override usage, and a paragraph clarifying that override applies to ONE handoff for ONE round (not the entire phase).
- [ ] **`.claude/schemas/`** — extend the handoff schema definition surface in the same edit pass; the schema already validates `options`. The override shape is validated only when present; absence is fine.
- [ ] **`.claude/docs/validation.md`** — add a short paragraph naming the new block code and the override surface so operators reading the validation system page see them.

### Tests and verification

- [ ] **`.claude/hooks/tests/test-parallel-execution-mandate.ts`** (new file in the existing tests folder) — six cases:
  - (a) parallelizable skill + monolithic handoff (`phases/whole-skill-default`) → REFUSED with `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
  - (b) parallelizable skill + correct parallel-batch handoff (`prep/compute-batch-assignments` then `batch/shape-extraction-batch`) → ACCEPTED.
  - (c) parallelizable skill + monolithic handoff + valid `options.parallel_override` (all three sub-fields populated) → ACCEPTED, audit notice written.
  - (d) non-parallelizable skill + monolithic handoff → UNAFFECTED (no false positive; existing behavior preserved).
  - (e) Direct-mode call to a parallelizable skill without override → REFUSED (mandate applies regardless of mode).
  - (f) Direct-mode call to a non-parallelizable skill → UNAFFECTED.
- [ ] **`bun run hooks:typecheck`** — must pass.
- [ ] **`bun run hooks:verify`** — must pass.
- [ ] **`bun .claude/hooks/tests/test-batch-prep-enforcement.ts`** — must continue passing; the new clause must not regress existing batch-prep enforcement.
- [ ] **`bun .claude/hooks/tests/test-manifest-enforcement-batch.ts`** — must continue passing.
- [ ] **`bun run skills:scan`** (if applicable) — no skill-shape regressions.

### Reference-index and explainer

- [ ] **`.claude/docs/reference-index.md`** — update the `Related Docs` column for every touched file. Add the new test file under `## Hooks`. Add `## Hooks` row for the validator path if it is not already row-keyed there.
- [ ] **`tamdoma-explain-issue` explainer surface** — add a short note that the mandate exists, that parallelizable skills must enter through the manifest-declared parallel-batch lane, and that the documented opt-out is `options.parallel_override`. This is one paragraph; do not duplicate `parallel.md` content.

## Acceptance Criteria

1. `skill-shape-contract.md`'s omitted-target local-planning rule (anchor `#omitted-target-local-planning`) carries an explicit carve-out: for skills whose manifest declares parallel execution, `phases/whole-skill-default` is not a permitted delegated plan. The skill must enter the manifest-declared parallel-batch lane or its `parallel_mode: internal` lane. The carve-out cross-references `parallel.md` and the new enforcement clause.
2. `parallel.md`'s BLOCKING language is preserved and cross-referenced with `skill-shape-contract.md`; both surfaces tell one story.
3. `orchestrator.md`'s parallel-work trigger row is upgraded from advisory phrasing to mandatory phrasing and cites the new block code.
4. The hardening in `validate-parallel-execution.ts` refuses any handoff that would invoke a `phases/*` (or other non-`batch`/`units`/allowed-`prep`) partition on a `unit_execution.batching` skill, with structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` payload naming the offending entries and manifest fields.
5. The refusal applies identically to the `Task`, `Skill`, and `Agent` spawn lanes (the existing `normalize.ts` canonicalization is verified by test).
6. `handoff-schema.md` documents `options.parallel_override` with required `reason`, `authorized_by`, `applies_to_round`; the validator accepts the override only when all three sub-fields are present and non-empty.
7. Each override use writes a structured audit-log entry naming `skill`, `blueprint`, `phase`, `applies_to_round`, `reason`, `authorized_by`.
8. `tamdoma-explain-issue` (or the closest explainer) carries a short note describing the mandate and the opt-out.
9. The new test file in `.claude/hooks/tests/` covers all six acceptance cases listed above and passes via `bun run hooks:verify`.
10. The Phase 9 incident in the consumer project is not retroactively re-run. Forward-only.
11. `reference-index.md` is updated for every touched file in the same pass.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Done Means

- All checklist items closed.
- `bun run hooks:typecheck` and `bun run hooks:verify` both pass.
- The six-case test file is wired into the verify lane (added to the test list scripts/test files load) and passes.
- A reviewer can read `parallel.md`, `skill-shape-contract.md`, and `orchestrator.md` end-to-end and find no remaining contradiction on the parallel-batch-lane question.
- A reviewer can read `handoff-schema.md` and find the override field documented with at least one example.
- The reference index audit shows zero drift on touched files.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill, parallelizable skill spawn handoff, `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/design-create-components/SKILL.md` — concrete parallel-execution-declared manifest; the example consumer surface whose Phase 9 run surfaced the seed.
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` — the fall-through target that the orchestrator selected and that the runtime leak allowed.
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — the prep lane the orchestrator must enter.
- `.claude/skills/design-create-components/subroutines/batch/shape-extraction-batch.md` — the batch lane the orchestrator must enter after prep.
- `.claude/skills/write-content/SKILL.md` — additional in-scope skill whose manifest declares the same shape; representative population.
- `.claude/skills/arch-create-wireframe/SKILL.md`, `.claude/skills/design-create-compositions/SKILL.md`, `.claude/skills/dev-build-astro/SKILL.md` — additional in-scope skills.

### Documentation

- `.claude/docs/reference-index.md` — required first-lookup surface for framework grounding.
- `.claude/docs/llm-context.md` — vocabulary anchor.
- `.claude/docs/framework-overview.md` — vocabulary anchor; intent grounding.
- `.claude/docs/validation.md` — gate listing and validation tier description; add the new block code mention.

### Workflow

- `.claude/workflow/orchestrator.md` — runbook trigger map (line 80); requires the advisory→mandatory edit.
- `.claude/workflow/orchestrator/parallel.md` — primary doc surface for the parallel-batch lane; BLOCKING claims at lines 41, 43, 428–434; cross-reference target.
- `.claude/workflow/skill-shape-contract.md` — omitted-target local-planning rule at lines 67–84; carve-out target.
- `.claude/workflow/orchestrator/handoff-schema.md` — `subroutines`/`work`/`options` field definitions; documentation target for the override surface.
- `.claude/workflow/orchestrator/state-and-modes.md` — gate summary already lists `parallel_override`; clarify the new handoff-level override is layered on top of the existing session-level gate.

### Principles

- None directly applicable. The defect is at the dispatch/enforcement layer, below the principles layer. No `_principles/*` file is changed.

### Root Artifacts

- None.

### Hooks (additional anchor category specific to this issue)

- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — priority-30 rule wiring; no rule-file restructuring needed.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` line 117 — `Agent`→`Task` canonicalization; covered by an explicit test.
- `.claude/hooks/validation/validate-parallel-execution.ts` — `validateUnitExecutionEntries` (lines 264–311) is the function the new clause extends.
- `.claude/hooks/userprompt/userprompt-controls.ts` lines 153–156 — existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`; the new handoff-level override layers on top, does not replace.
- `.claude/hooks/tests/` — the new test file lives here alongside `test-batch-prep-enforcement.ts` and `test-manifest-enforcement-batch.ts`.

## Doc/Code Tensions

1. **`parallel.md` vs `skill-shape-contract.md`.** `parallel.md` declares "If skill has `unit_execution` defined in frontmatter, you MUST use the bounded-batch prep + batch flow in this runbook. Monolithic spawns will be blocked by hooks." `skill-shape-contract.md` permits the orchestrator to omit `handoff.subroutines` and let `SKILL.md` "run the whole-skill/default path when that is the better fit." Two framework files give contradictory rulings on the same handoff shape. Resolution (Ring 1): `skill-shape-contract.md` gains an explicit carve-out for parallel-execution-declared skills; `parallel.md` cross-references the carve-out.
2. **`parallel.md` BLOCKING claim vs runtime behavior.** `parallel.md` lines 41 and 428–434 declare monolithic spawns BLOCKED. The validator exists and observes both spawn lanes (`normalize.ts:117` canonicalizes `Agent`→`Task`), but `validateUnitExecutionEntries` has no clause for `phases/*` partitions, so a handoff with `subroutines: ["phases/whole-skill-default"]` against a `unit_execution.batching` skill is not refused. Resolution (Ring 2): close the leak inside `validateUnitExecutionEntries`.
3. **`orchestrator.md` advisory phrasing vs `parallel.md` BLOCKING phrasing.** Line 80 of `orchestrator.md` says "Read this runbook when..." while `parallel.md` itself uses BLOCKING language. The advisory framing in `orchestrator.md` understates the contract. Resolution (Ring 1): upgrade the row to mandatory phrasing and cite the block code.
4. **Two override surfaces, one missing.** `state-and-modes.md` lists `parallel_override` as a Gate and `userprompt-controls.ts` consumes a session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`. There is no per-handoff, written-justification override field. Resolution (Ring 3): add `options.parallel_override` with required sub-fields, layered on top of the existing session-level surface.
5. **`skill-shape-contract.md` `parallel_mode: internal` opt-out implies a default-required lane that is not codified.** Line 64 documents `parallel_mode: internal` as an explicit opt-out for skills that manage their own parallelism — but the implication that parallel-batch is the default-required lane for skills that did not declare `internal` is not codified into a refusal rule. Resolution (Ring 1 + Ring 2): the carve-out documents the implication; the validator clause enforces it.
6. **`parallel.md` co-documents two patterns without one canonical lane.** Approach 1 (one handoff per unit) and bounded-batch (one prep + N batch handoffs) coexist in the same runbook; the runbook itself notes the N-agents pattern is "deprecated and removed for unit_execution skills." Resolution (no doc edit needed; reaffirm during synthesis): for `unit_execution.batching` skills, the bounded-batch pattern is the only valid lane.

## Addendum Log

- Imported portable seed report from `issues/P-draft-parallel-execution-mandate.md` on 2026-05-20.
- Grounding pass confirmed the validator exists, the rule wires it at priority 30, `Agent` is canonicalized to `Task` at `normalize.ts:117`, and the runtime leak is one missing clause in `validateUnitExecutionEntries` rather than a missing validator. This finding sharpens Ring 2 from "create a new file" to "extend the existing function."

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

