# Planning Plan — Parallel Execution Mandate

## User Intent Snapshot

**Requested change.** Make `parallelizable: true` + `unit_execution.batching` on a skill's `SKILL.md` frontmatter a non-negotiable runtime contract. The orchestrator must enter the manifest-declared parallel-batch lane (prep → batch waves → gather), and any handoff that would substitute `phases/whole-skill-default` (or otherwise collapse parallel work into one monolithic sequential subagent) must be refused deterministically at handoff-write/spawn time. The mandate applies to every blueprint phase and sub-phase, in Blueprint and Direct mode alike.

**Outcome sought.** Three concentric repairs land together:

1. The two contradicting framework surfaces (`parallel.md` BLOCKING claim and `skill-shape-contract.md` omitted-target local-planning rule) tell one consistent story.
2. The existing PreToolUse enforcement chain (`parallel-execution.ts` rule + `validate-parallel-execution.ts` validator) is hardened so monolithic spawns against a parallel-execution-declared skill cannot leak through any partition (including `phases/*`), through any spawn lane (`Task`/`Skill`/`Agent`), or through a Direct-mode `Skill` invocation that carries no `work.items` block.
3. A single documented per-handoff escape hatch (`options.parallel_override` with `reason`, `authorized_by`, `applies_to_round`) exists for legitimate cross-dependency cases, with structured audit capture whose durability is proved (not assumed) in the implementation pass.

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
- The existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` gate from `userprompt-controls.ts` is preserved unchanged; the new handoff-level override layers on top and does not replace it.
- The repair to the `Skill`-branch coverage gap is **additive, not subtractive**. The existing `work.items`-gated path keeps owning fan-out diagnostics. A new unconditional validation path is added for resolved parallelizable-manifest skills.

**Decision trigger.** Both consultant files contain substantive independent positions plus substantive owned rebuttal addendums (and one user-invoked deeper-debate round). Planning synthesis has rendered this merged `plan.md`. Issue advances to `P-synth` and stays there until the user approves the synthesized plan; then to `I-draft`.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill carries an advisory row for parallelizable skill spawn handoff with `reason_blocking_not_owned: owner created by issue P-draft-parallel-execution-mandate. Promotion criterion: Runtime owner lands when non-batch partitions are refused for `unit_execution.batching` skills and the explicit override surface is audited.`. On promotion (in this issue's own implementation pass), the sibling implementer updates that row to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-parallel-execution.ts`. The row's shape is independently protected by `contracts:verify`, which can emit six structured findings when malformed: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

In scope:

- Reconcile `parallel.md` and `skill-shape-contract.md` so the omitted-target local-planning rule has an explicit carve-out for parallel-execution-declared skills.
- Upgrade `orchestrator.md` runbook trigger map language from advisory ("Read this runbook when...") to mandatory ("Orchestrator MUST enter the parallel-batch lane when...") with a citation to the enforcement rule and its structured block code.
- Close the runtime leak in `validate-parallel-execution.ts` so `phases/whole-skill-default` (or any non-`batch`/`units`/`allowed_prep` partition) is refused against a `unit_execution.batching` skill.
- Close the rule-level code-propagation gap in `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` so the new mandate refusal carries the structured block code `PARALLEL_EXECUTION_MANDATE_VIOLATION` end-to-end, not only as message text under the generic `parallel-required` code.
- Close the Direct-mode `Skill`-branch coverage gap **additively**: the existing `handoff.work.items`-gated path keeps owning fan-out diagnostics; a new unconditional validation path runs whenever the rule has a resolved framework skill manifest with `parallelizable: true` plus `unit_execution.batching`, regardless of whether the handoff carries `work.items`.
- Add the per-handoff escape hatch `options.parallel_override` with `reason`, `authorized_by`, `applies_to_round`, parsed once per rule run inside the hook enforcement lane (not in a new orchestrator component); reconcile with the existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` flow.
- Decide the audit-durability question with one explicit proof step: either confirm `pushNotice` metadata is persisted by the existing `hook-logger`/audit surface, or extend the smallest existing diagnostic/audit surface so the override fields survive in structured form.
- Update `handoff-schema.md` to document the override field and the parallel-batch-lane requirement.
- Add hook tests in `.claude/hooks/tests/` covering the full acceptance matrix below and **wire the new test file into `hooks:selftest`** so `bun run hooks:verify` exercises it.
- Update `.claude/docs/reference-index.md` (`Related Docs` column) for every touched file and every new file.
- Update `.claude/docs/validation.md` to name the new block code and the override surface.
- Add a short explainer to `tamdoma-explain-issue` (or closest explainer surface) so orchestrator runs ground in the mandate before drifting.
- Promote the Phase Contracts advisory row to blocking in the same implementation pass that lands the runtime owner, with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-parallel-execution.ts`.

Out of scope:

- Migrating skills that have not yet declared `parallelizable: true`. The mandate is binary on declaration; non-declaring skills are unaffected.
- N-agents-per-unit pattern; `parallel.md` already documents that as deprecated for `unit_execution` skills.
- Step-level (cross-subroutine within one skill) parallelism enforcement.
- Rewriting the consumer-project Phase 9 incident; forward-only.
- Subtractive removal of the existing `work.items`-gated `Skill`-branch path. The fix is additive.
- Building a new orchestrator-side pre-parse component for `options.parallel_override`. The deterministic boundary is the hook rule run.

## Non-Goals

- Adding a new `SKILL.md` manifest field. The existing fields are sufficient.
- Creating a separate `parallel-execution-mandate.ts` rule file when the existing `parallel-execution.ts` rule + validator can carry the new clauses. Reuse the existing surface; do not introduce a parallel enforcement lane.
- Auto-promoting `phases/whole-skill-default` into an opt-in flag on the skill manifest; the carve-out is per-handoff via `options.parallel_override`, not per-skill.
- Auto-resolving genuine cross-unit dependencies. Those are operator decisions; the override surfaces them.
- Removing the existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` gate. It remains a separate one-shot escape valve.

## Deliverables

1. Reconciled framework docs: `parallel.md`, `skill-shape-contract.md`, `orchestrator.md`, `handoff-schema.md`, `validation.md`, and a short note in the explainer surface.
2. Hardened validator: a new positive-shape clause in `validate-parallel-execution.ts` (the function already named `validateUnitExecutionEntries`) that refuses non-`batch`/`units`/allowed-`prep` partitions on parallel-execution-declared skills, with a structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` block code propagated all the way through `pushBlock`.
3. Hardened rule wiring: `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` carries the new structured code end-to-end (preferred: typed `code` field on the validator result; fallback: rule-side branch on validator reason). The `Skill` branch gains a new unconditional invocation path for resolved parallelizable-manifest skills that runs alongside (not in place of) the existing `work.items`-gated path.
4. Handoff-schema extension: `options.parallel_override` (typed object with `reason`, `authorized_by`, `applies_to_round`); validator accepts the override only when all three sub-fields are populated non-empty; parsed once per rule run; structured audit entry written via the existing `hook-logger`/audit path with durability either verified or smallest-patch extended.
5. Test coverage in `.claude/hooks/tests/` covering the full acceptance matrix in `## Detailed Checklist` → `### Tests and verification`, **wired into `hooks:selftest`**.
6. Reference-index update covering every touched file.
7. One short explainer note in `tamdoma-explain-issue`'s grounding pass output (the explainer reads framework docs; the mandate becomes part of the standard grounding set so orchestrator runs see it before drifting).
8. Phase Contracts row promotion from advisory to blocking on `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill, with required literals (`enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, meta-skill upkeep gate `meta-update-skill-subroutines`).

## Inputs Reviewed

- Imported portable seed report: `issues/P-draft-parallel-execution-mandate.md`.
- `.claude/docs/reference-index.md` — required first-lookup surface.
- `.claude/workflow/orchestrator.md` — runtime model + runbook trigger map (line 80, parallel-work trigger row).
- `.claude/workflow/orchestrator/parallel.md` — BLOCKING claims at lines 41, 43, 428–434; bounded-batch protocol.
- `.claude/workflow/orchestrator/handoff-schema.md` — `subroutines`, `work`, and `options` field definitions.
- `.claude/workflow/skill-shape-contract.md` — omitted-target local-planning rule at lines 67–84; the `parallel_mode: internal` opt-out structure.
- `.claude/workflow/orchestrator/state-and-modes.md` — `parallel_override` already listed in the Gate Summary.
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — priority 30 rule wiring; lines 58 and 89 push the generic `parallel-required` code; line 71 guards the `Skill` branch on `handoff.work.items`.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` line 117 — `Agent`→`Task` canonicalization confirmed.
- `.claude/hooks/validation/validate-parallel-execution.ts` — full validator, including `validateUnitExecutionEntries` (lines 264–311) where the partition leak lives.
- `.claude/hooks/infrastructure/hook-logger.ts` — existing audit/notice emission surface; durability question routes through here.
- `.claude/hooks/userprompt/userprompt-controls.ts` — existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` flow at lines 153–156.
- `.claude/skills/design-create-components/SKILL.md` — concrete parallel-execution-declared skill manifest (`parallelizable: true`, `unit_execution.batching`, `allowed_prep`).
- `.claude/skills/design-create-components/subroutines/{prep,batch,phases}/*` — the lane subroutines bypassed by the leak.
- `.claude/workflow/scripts/contracts-verify.ts` — independent enforcement of the Phase Contracts advisory row shape; emits six structured findings when malformed.

## Findings

**F1. The validator exists and runs; the runtime leak is one missing partition clause.**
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

**F7. The override field couples to the existing audit/log path, but durability is an open evidence question.**
`hook-logger` already emits structured `pushBlock`/`pushNotice` records. The override consumption path can `pushNotice('parallel-mandate-override', ...)` with the structured fields. However, `RuleResult.notices` currently stores only `code` and `message`. The implementation pass must either prove that emitted hook-log metadata is the accepted audit trail (and that stdout capture is durable enough for the audit deliverable), or extend the smallest existing diagnostic/audit surface so the override fields survive in structured form. This is not a re-architecture; it is one proof step before claiming the deliverable.

**F8. The structured block code does not currently propagate end-to-end.**
`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` at lines 58 and 89 pushes every block under the generic code `'parallel-required'`, regardless of the validator's message text or any internal classification. Acceptance criterion #4 ("structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` payload") cannot be satisfied by edits confined to `validate-parallel-execution.ts`. The preferred host-codebase-fit fix is a typed `code` field on the validator result that the rule maps onto `pushBlock`'s code argument; the fallback is a rule-side branch on the validator's reason. The typed-field shape is preferred because `parallel-execution.ts` is already a generic adapter from validator result to `pushBlock`; string-matching on messages would make the new code less durable and harder to test cleanly.

**F9. Direct-mode `Skill` invocation can bypass the validator entirely.**
At `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` line 71, the `Skill` branch runs the validator only when `(handoff?.work as Record<string, unknown>)?.items` is truthy. A Direct-mode `Skill` invocation that resolves to a parallelizable `unit_execution.batching` skill but carries no `work.items` (or carries an empty `items` array) bypasses the validator. The mandate is binary on the manifest declaration, so this guard contradicts the stated intent. The repair is additive: keep the existing `work.items`-gated path for fan-out diagnostics, add a new unconditional validation path that runs whenever the rule has a resolved framework skill manifest with `parallelizable: true` plus `unit_execution.batching`.

**F10. The override should be parsed inside the hook rule run, not in a new orchestrator component.**
There is no separate orchestrator-side parse step that could pre-validate `options.parallel_override` before the rule fires. The deterministic boundary is the hook rule/validator path that already receives the parsed handoff payload. "Parse once" means "parse once per rule run" — colocated with consumption inside `validate-parallel-execution.ts` or its caller in `parallel-execution.ts`. This avoids inventing a new orchestrator pre-parse component.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill carries an advisory row for parallelizable skill spawn handoff with `reason_blocking_not_owned: owner created by issue P-draft-parallel-execution-mandate. Promotion criterion: Runtime owner lands when non-batch partitions are refused for `unit_execution.batching` skills and the explicit override surface is audited.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: hook`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-parallel-execution.ts`. The row shape is independently protected by `contracts:verify`'s six structured findings (unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion). Meta-skill upkeep gate: meta-update-skill-subroutines.

## Decision Framing

The framework already owns every contract surface implicated in the defect. Both consultants converged on the same shape: docs reconcile first (Ring 1, no behavior change), the validator partition clause plus structured block-code propagation plus additive `Skill`-branch coverage land second (Ring 2, the runtime teeth), and the per-handoff override surface stages third with audit-durability proof (Ring 3). The seed report's proposal of a parallel `parallel-execution-mandate.ts` rule file is rejected by both consultants on host-codebase-fit grounds: one validator per concern, wired through `engine.ts`, with priority numbers reflecting layering.

The deeper-debate round resolved four convergence points without leaving any user-decision fork:

- **Structured block code propagation.** Typed `code` field on the validator result is preferred over rule-side message-string matching, because `parallel-execution.ts` is already a generic adapter from validator result to `pushBlock`. The fallback (rule-side branch on validator reason) is acceptable if the typed-field path turns out to need broader validator-result refactoring than the implementation pass can absorb.
- **Direct-mode `Skill`-branch repair.** Framed additively: preserve the existing `work.items`-gated path for fan-out diagnostics; add a new unconditional validation path for resolved parallelizable-manifest skills. Subtractive removal of the existing guard is explicitly rejected because it would run fan-out diagnostics on handoffs that never claimed a work block.
- **Override parse location.** Colocated with consumption inside the hook enforcement lane; "parse once" means "parse once per rule run," not a new orchestrator pre-parse component.
- **Phase Contracts row obligation.** Additive deliverable, not a substitute for the runtime fix. The advisory row stays advisory until promotion lands in this issue's own implementation pass; `contracts:verify`'s six findings are the live enforcement signal that protects the row's shape during that interval.

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, and meta-skill upkeep gate `meta-update-skill-subroutines`.

## Detailed Checklist

### Ring 1 — Doc reconciliation (no behavior change)

- [ ] **`.claude/workflow/skill-shape-contract.md`** — add an explicit carve-out under the `## External-Control Boundary and Dispatch Contract` section (anchor `#omitted-target-local-planning`). The carve-out says: when the target skill's manifest declares parallel execution (`parallelizable: true` plus either `unit_execution.batching` or `parallel_mode: internal`), the local-planning rule does NOT permit `phases/whole-skill-default`. The skill must enter through the manifest-declared parallel-batch lane (`unit_execution.batching`) or its single-agent internal-parallelism lane (`parallel_mode: internal`). Cross-reference `parallel.md` and the enforcement rule.
- [ ] **`.claude/workflow/orchestrator/parallel.md`** — preserve the existing BLOCKING language; add a cross-reference back to `skill-shape-contract.md`'s carve-out so the two surfaces tell one story. Reconcile the wording at lines 41 and 428–434 to point at the new carve-out and the new `options.parallel_override` escape hatch.
- [ ] **`.claude/workflow/orchestrator.md`** — change the runbook trigger map row for the parallel-work trigger from "Read this runbook when..." to "Orchestrator MUST enter the parallel-batch lane when `parallelizable: true` is declared." Cite the new enforcement clause's block code (`PARALLEL_EXECUTION_MANDATE_VIOLATION`).
- [ ] **`.claude/workflow/orchestrator/handoff-schema.md`** — document the parallel-batch lane requirement under the parallel-execution section; document `options.parallel_override` with its required sub-fields under the advanced/compatibility fields tier; cross-link to `parallel.md` and `skill-shape-contract.md`.

### Ring 2 — Deterministic runtime refusal (the runtime teeth)

- [ ] **`.claude/hooks/validation/validate-parallel-execution.ts`** — extend `validateUnitExecutionEntries`. When `fm.unit_execution.batching` is configured on a `parallelizable: true` skill (or any skill with `unit_execution.batching` declared), the entries array must contain only `batch/*` targets, valid `units/*` targets (per the existing unit-spec contract), or explicit `allowed_prep` targets. Any partition outside that allowlist — `phases/*` in particular — is refused. The validator emits a structured result carrying the code `PARALLEL_EXECUTION_MANDATE_VIOLATION` along with the offending subroutine target and the manifest fields that govern the mandate.
- [ ] **`.claude/hooks/validation/validate-parallel-execution.ts`** (or `.claude/hooks/types/index.ts`) — add a typed `code` field to the validator result shape so the new mandate code can flow through to the rule layer. This is preferred over rule-side message-string matching. If the typed-field shape turns out to need broader validator-result refactoring, the fallback is a rule-side branch on the validator's reason; that fallback must still produce the same end-to-end `PARALLEL_EXECUTION_MANDATE_VIOLATION` block code.
- [ ] **`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`** lines 58 and 89 — map the new validator-result code onto `pushBlock`'s code argument so the structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` survives end-to-end. The generic `parallel-required` code continues to apply to non-mandate parallel-execution refusals.
- [ ] **`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`** line 71 — repair the `Skill`-branch coverage gap **additively**. Keep the existing `(handoff?.work as Record<string, unknown>)?.items`-gated invocation path for fan-out diagnostics. Add a new unconditional validation path that runs whenever the rule has a resolved framework skill manifest with `parallelizable: true` plus `unit_execution.batching`, regardless of whether `handoff.work.items` exists. Do not subtract the existing guard.
- [ ] **`.claude/hooks/validation/validate-parallel-execution.ts`** — wire the `options.parallel_override` consumption path. Parse `options.parallel_override` once per rule run, colocated with consumption inside the validator (or its caller in `parallel-execution.ts`). When all three sub-fields (`reason`, `authorized_by`, `applies_to_round`) are present and non-empty, the new mandate check is bypassed for that handoff. When the override object is present but any of the three sub-fields are missing or empty, the override is rejected (success-shaped error handling is explicitly forbidden) and the mandate check still fires. The session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` flow continues to exist for the existing one-shot use case; the new handoff-level override takes precedence when both are present.
- [ ] **`.claude/hooks/types/index.ts`** (or the matching types file) — add the typed shape for `options.parallel_override`.
- [ ] **Audit-log capture — durability proof step.** When an override is consumed, emit a notice (`pushNotice`) carrying `skill`, `blueprint`, `phase`, `applies_to_round`, `reason`, `authorized_by`, `gateId`. The implementer must then prove durability: either confirm that the existing `hook-logger`/audit log writer captures notice metadata in structured form (and document the path), or extend the smallest existing diagnostic/audit surface so the override fields survive in structured form. Stdout-only capture without persistence is not acceptable evidence for the deliverable.

### Ring 3 — Handoff opt-out surface (the documented escape hatch)

- [ ] **`.claude/workflow/orchestrator/handoff-schema.md`** — add `options.parallel_override` to the Advanced/Compatibility Fields table with the three required sub-fields documented, an example handoff illustrating the override usage, and a paragraph clarifying that override applies to ONE handoff for ONE round (not the entire phase).
- [ ] **`.claude/schemas/`** — extend the handoff schema definition surface in the same edit pass; the schema already validates `options`. The override shape is validated only when present; absence is fine.
- [ ] **`.claude/docs/validation.md`** — add a short paragraph naming the new block code (`PARALLEL_EXECUTION_MANDATE_VIOLATION`), the override surface, and the audit durability path so operators reading the validation system page see them.

### Tests and verification

- [ ] **`.claude/hooks/tests/test-parallel-execution-mandate.ts`** (new file in the existing tests folder) — covers the full acceptance matrix:
  - (a) parallelizable skill + monolithic handoff (`phases/whole-skill-default`) → REFUSED with `result.blocks[].code === 'PARALLEL_EXECUTION_MANDATE_VIOLATION'`.
  - (b) parallelizable skill + correct parallel-batch handoff (`prep/compute-batch-assignments` then `batch/shape-extraction-batch`) → ACCEPTED.
  - (c) parallelizable skill + monolithic handoff + valid `options.parallel_override` (all three sub-fields populated) → ACCEPTED, audit notice written with structured fields.
  - (d) parallelizable skill + monolithic handoff + invalid `options.parallel_override` (any sub-field missing or empty) → REFUSED.
  - (e) non-parallelizable skill + monolithic handoff → UNAFFECTED (no false positive; existing behavior preserved).
  - (f) Direct-mode (`Skill` tool) call to a parallelizable skill **without `handoff.work.items`** → REFUSED via the new unconditional `Skill`-branch path. Explicitly proves F9 is closed.
  - (g) Direct-mode (`Skill` tool) call to a parallelizable skill with `handoff.work.items` present → REFUSED via the existing (preserved) path, also carrying the structured mandate code.
  - (h) Direct-mode call to a non-parallelizable skill → UNAFFECTED.
  - (i) `Agent` spawn lane against a parallelizable skill with monolithic handoff → REFUSED (proves `normalize.ts:117` canonicalization + the new clause cover the `Agent` lane identically).
- [ ] **Wire the new test file into `hooks:selftest`** so `bun run hooks:verify` actually exercises it. A test file dropped into `.claude/hooks/tests/` is not auto-discovered; the wiring step is explicit.
- [ ] **`bun run hooks:typecheck`** — must pass.
- [ ] **`bun run hooks:verify`** — must pass with the new test wired in.
- [ ] **`bun .claude/hooks/tests/test-batch-prep-enforcement.ts`** — must continue passing; the new clause must not regress existing batch-prep enforcement.
- [ ] **`bun .claude/hooks/tests/test-manifest-enforcement-batch.ts`** — must continue passing.
- [ ] **`bun run skills:scan`** (if applicable) — no skill-shape regressions.
- [ ] **`bun run contracts:verify`** — must pass with the advisory Phase Contracts row in place during implementation, and again with the blocking row after promotion.

### Reference-index and explainer

- [ ] **`.claude/docs/reference-index.md`** — update the `Related Docs` column for every touched file. Add the new test file under `## Hooks`. Add `## Hooks` row for the validator path if it is not already row-keyed there.
- [ ] **`tamdoma-explain-issue` explainer surface** — add a short note that the mandate exists, that parallelizable skills must enter through the manifest-declared parallel-batch lane, and that the documented opt-out is `options.parallel_override`. This is one paragraph; do not duplicate `parallel.md` content.

### Phase Contracts row promotion

- [ ] **`.claude/workspaces/global/blueprints/_template.md`** plus every blueprint hard-pinning a parallelizable skill — promote the parallelizable skill spawn handoff Phase Contracts row from advisory to blocking in the same implementation pass that lands the runtime owner. Required literals: `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, meta-skill upkeep gate `meta-update-skill-subroutines`.
- [ ] **`bun run contracts:verify`** — confirm the promoted row passes without emitting any of the six structured findings (unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion).

## Acceptance Criteria

1. `skill-shape-contract.md`'s omitted-target local-planning rule (anchor `#omitted-target-local-planning`) carries an explicit carve-out: for skills whose manifest declares parallel execution, `phases/whole-skill-default` is not a permitted delegated plan. The skill must enter the manifest-declared parallel-batch lane or its `parallel_mode: internal` lane. The carve-out cross-references `parallel.md` and the new enforcement clause.
2. `parallel.md`'s BLOCKING language is preserved and cross-referenced with `skill-shape-contract.md`; both surfaces tell one story.
3. `orchestrator.md`'s parallel-work trigger row is upgraded from advisory phrasing to mandatory phrasing and cites the new block code (`PARALLEL_EXECUTION_MANDATE_VIOLATION`).
4. The hardening in `validate-parallel-execution.ts` refuses any handoff that would invoke a `phases/*` (or other non-`batch`/`units`/allowed-`prep`) partition on a `unit_execution.batching` skill. The refusal carries a structured `PARALLEL_EXECUTION_MANDATE_VIOLATION` code that survives end-to-end through `parallel-execution.ts` and shows up at `result.blocks[].code` — not just in message text.
5. The refusal applies identically to the `Task`, `Skill`, and `Agent` spawn lanes (the existing `normalize.ts` canonicalization is verified by test case (i)).
6. The Direct-mode `Skill`-branch coverage gap is closed additively: a Direct-mode `Skill` invocation that resolves to a parallelizable `unit_execution.batching` skill is refused even when `handoff.work.items` is absent or empty (test case (f) passes), while handoffs that do carry `work.items` continue to receive the existing fan-out diagnostics (test case (g) passes).
7. `handoff-schema.md` documents `options.parallel_override` with required `reason`, `authorized_by`, `applies_to_round`; the validator accepts the override only when all three sub-fields are present and non-empty; invalid overrides are rejected (test case (d) passes).
8. Each override use writes a structured audit entry naming `skill`, `blueprint`, `phase`, `applies_to_round`, `reason`, `authorized_by`, and `gateId` when available. Durability is proved by the implementation pass: either the existing `hook-logger`/audit writer captures notice metadata in structured form (documented), or the smallest existing diagnostic/audit surface is extended so the fields survive in structured form.
9. `tamdoma-explain-issue` (or the closest explainer) carries a short note describing the mandate and the opt-out.
10. The new test file in `.claude/hooks/tests/` covers all nine acceptance cases (a)-(i) listed above, is wired into `hooks:selftest`, and passes via `bun run hooks:verify`.
11. The Phase 9 incident in the consumer project is not retroactively re-run. Forward-only.
12. `reference-index.md` is updated for every touched file in the same pass.
13. `.claude/docs/validation.md` names the new block code, the override surface, and the audit durability path.
14. Phase Contracts row promotion: `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill carries a blocking parallelizable skill spawn handoff row with `enforced_by: hook`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-parallel-execution.ts`, meta-skill upkeep gate `meta-update-skill-subroutines`. `bun run contracts:verify` passes without emitting any of the six structured findings.

## Done Means

- All checklist items closed.
- `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run contracts:verify` all pass.
- The nine-case test file is wired into `hooks:selftest` and passes; in particular, test case (a) demonstrates that `result.blocks[].code === 'PARALLEL_EXECUTION_MANDATE_VIOLATION'` (not the generic `parallel-required`).
- A reviewer can read `parallel.md`, `skill-shape-contract.md`, and `orchestrator.md` end-to-end and find no remaining contradiction on the parallel-batch-lane question.
- A reviewer can read `handoff-schema.md` and find the override field documented with at least one example.
- A reviewer can read `validation.md` and see the new block code, the override surface, and the audit durability path named.
- The reference index audit shows zero drift on touched files.
- The Phase Contracts row on every named blueprint is blocking, with the required literals, and `contracts:verify` emits zero structured findings against the row's shape.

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
- `.claude/docs/validation.md` — gate listing and validation tier description; add the new block code, override surface, and audit durability path.

### Workflow

- `.claude/workflow/orchestrator.md` — runbook trigger map (line 80); requires the advisory→mandatory edit.
- `.claude/workflow/orchestrator/parallel.md` — primary doc surface for the parallel-batch lane; BLOCKING claims at lines 41, 43, 428–434; cross-reference target.
- `.claude/workflow/skill-shape-contract.md` — omitted-target local-planning rule at lines 67–84; carve-out target.
- `.claude/workflow/orchestrator/handoff-schema.md` — `subroutines`/`work`/`options` field definitions; documentation target for the override surface.
- `.claude/workflow/orchestrator/state-and-modes.md` — gate summary already lists `parallel_override`; clarify the new handoff-level override is layered on top of the existing session-level gate.
- `.claude/workflow/scripts/contracts-verify.ts` — independent enforcement of the Phase Contracts row shape; the six structured findings are the live signal that protects the advisory row during implementation and the blocking row after promotion.

### Principles

- None directly applicable. The defect is at the dispatch/enforcement layer, below the principles layer. No `_principles/*` file is changed.

### Root Artifacts

- None.

### Hooks (additional anchor category specific to this issue)

- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — priority-30 rule wiring; lines 58 and 89 push the generic `parallel-required` block code (the code-propagation gap); line 71 guards the `Skill` branch on `handoff.work.items` (the Direct-mode coverage gap).
- `.claude/hooks/infrastructure/enforcement/normalize.ts` line 117 — `Agent`→`Task` canonicalization; covered by explicit test case (i).
- `.claude/hooks/validation/validate-parallel-execution.ts` — `validateUnitExecutionEntries` (lines 264–311) is the function the new clause extends; the validator result shape gains a typed `code` field (or fallback rule-side branch).
- `.claude/hooks/infrastructure/hook-logger.ts` — existing audit/notice emission surface; durability question routes through here.
- `.claude/hooks/userprompt/userprompt-controls.ts` lines 153–156 — existing session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`; the new handoff-level override layers on top, does not replace.
- `.claude/hooks/types/index.ts` — typed shapes for `options.parallel_override` and the validator-result `code` field.
- `.claude/hooks/tests/` — the new test file lives here alongside `test-batch-prep-enforcement.ts` and `test-manifest-enforcement-batch.ts`; wiring into `hooks:selftest` is explicit.

## Doc/Code Tensions

1. **`parallel.md` vs `skill-shape-contract.md`.** `parallel.md` declares "If skill has `unit_execution` defined in frontmatter, you MUST use the bounded-batch prep + batch flow in this runbook. Monolithic spawns will be blocked by hooks." `skill-shape-contract.md` permits the orchestrator to omit `handoff.subroutines` and let `SKILL.md` "run the whole-skill/default path when that is the better fit." Two framework files give contradictory rulings on the same handoff shape. Resolution (Ring 1): `skill-shape-contract.md` gains an explicit carve-out for parallel-execution-declared skills; `parallel.md` cross-references the carve-out.
2. **`parallel.md` BLOCKING claim vs runtime behavior (partition leak).** `parallel.md` lines 41 and 428–434 declare monolithic spawns BLOCKED. The validator exists and observes both spawn lanes (`normalize.ts:117` canonicalizes `Agent`→`Task`), but `validateUnitExecutionEntries` has no clause for `phases/*` partitions, so a handoff with `subroutines: ["phases/whole-skill-default"]` against a `unit_execution.batching` skill is not refused. Resolution (Ring 2): close the leak inside `validateUnitExecutionEntries`.
3. **`orchestrator.md` advisory phrasing vs `parallel.md` BLOCKING phrasing.** Line 80 of `orchestrator.md` says "Read this runbook when..." while `parallel.md` itself uses BLOCKING language. The advisory framing in `orchestrator.md` understates the contract. Resolution (Ring 1): upgrade the row to mandatory phrasing and cite the block code.
4. **Two override surfaces, one missing.** `state-and-modes.md` lists `parallel_override` as a Gate and `userprompt-controls.ts` consumes a session-level `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`. There is no per-handoff, written-justification override field. Resolution (Ring 3): add `options.parallel_override` with required sub-fields, layered on top of the existing session-level surface, parsed once per rule run.
5. **`skill-shape-contract.md` `parallel_mode: internal` opt-out implies a default-required lane that is not codified.** Line 64 documents `parallel_mode: internal` as an explicit opt-out for skills that manage their own parallelism — but the implication that parallel-batch is the default-required lane for skills that did not declare `internal` is not codified into a refusal rule. Resolution (Ring 1 + Ring 2): the carve-out documents the implication; the validator clause enforces it.
6. **`parallel.md` co-documents two patterns without one canonical lane.** Approach 1 (one handoff per unit) and bounded-batch (one prep + N batch handoffs) coexist in the same runbook; the runbook itself notes the N-agents pattern is "deprecated and removed for unit_execution skills." Resolution (no doc edit needed; reaffirm during synthesis): for `unit_execution.batching` skills, the bounded-batch pattern is the only valid lane.
7. **Rule-level block code propagation gap.** `parallel-execution.ts` lines 58 and 89 push every block under the generic `'parallel-required'` code, regardless of the validator's internal classification. Acceptance criterion #4 cannot be satisfied without making the validator result carry a typed `code` field (preferred) or branching the rule on validator reason (fallback). Resolution (Ring 2): typed-field propagation through `pushBlock`.
8. **Direct-mode `Skill`-branch coverage gap.** `parallel-execution.ts` line 71 guards the `Skill` branch on `handoff.work.items`, so a Direct-mode `Skill` invocation that resolves to a parallelizable skill but carries no `work.items` bypasses the validator. Resolution (Ring 2): additive new unconditional validation path for resolved parallelizable-manifest skills, with the existing `work.items`-gated path preserved for fan-out diagnostics.
9. **Override audit durability is unverified.** `RuleResult.notices` currently stores only `code` and `message`. Whether `pushNotice` metadata survives into a durable structured audit record is open. Resolution (Ring 2): explicit proof step in the implementation pass — confirm the existing surface persists structured fields, or extend the smallest existing surface to make it so.
10. **Override parse-location ambiguity.** No separate orchestrator-side pre-parse component exists, and inventing one would expand scope. Resolution (Ring 2/Ring 3): "parse once" means "parse once per rule run," colocated with consumption inside `validate-parallel-execution.ts` or its caller in `parallel-execution.ts`.

## Addendum Log

- Imported portable seed report from `issues/P-draft-parallel-execution-mandate.md` on 2026-05-20.
- Grounding pass confirmed the validator exists, the rule wires it at priority 30, `Agent` is canonicalized to `Task` at `normalize.ts:117`, and the runtime leak is one missing clause in `validateUnitExecutionEntries` rather than a missing validator. This finding sharpened Ring 2 from "create a new file" to "extend the existing function."
- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-24: Planning synthesis. Merged Codex's two technical refinements (structured block-code propagation through `parallel-execution.ts` lines 58/89; Direct-mode `Skill`-branch coverage gap at line 71) into Ring 2 as named checklist items. Adopted Claude's additive framing for the `Skill`-branch repair (preserve `work.items`-gated path; add unconditional path). Preserved Claude's Phase Contracts row obligation as an additive deliverable (Ring "Phase Contracts row promotion"). Pinned override parse location to "once per rule run inside the hook enforcement lane" (no new orchestrator component). Made override audit durability an explicit proof step rather than an assumed property. Added findings F8 (code propagation), F9 (Direct-mode `Skill`-branch), F10 (parse-location). Added doc/code tensions #7-#10. Added test cases (d), (g), (i). No user decision fork remains; awaiting approval to advance to `I-draft`.
