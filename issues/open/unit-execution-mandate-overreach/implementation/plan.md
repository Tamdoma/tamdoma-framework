# Implementation Brief - unit-execution-mandate-overreach

## Inherited Intent Snapshot

- **Requested change**: Stop a skill-level `unit_execution.batching` capability declaration from forcing every dispatch through the bounded-batch lane. Fire the mandate only when the dispatch itself carries unit evidence.
- **Execution outcome sought**: Shipped blueprint phases with omitted or authored non-batch subroutines dispatch without `options.parallel_override`, while work that actually carries units remains subject to the existing batch, unit, and allowed-prep enforcement.
- **Why this implementation matters now**: The current hook makes a compatibility override—and its required `authorized_by` field—the routine path through first-party blueprint phases that contain no unit inventory.
- **Constraints and exclusions**: Implement planning decisions D1-D12 without changing the batching policy, the `parallel_mode: internal` control plane, item-count thresholds, override authority semantics, manifests, schemas, or shipped blueprints.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Planning synthesis was approved with `approved, move the issue`; implementation begins after this synthesized plan passes the slot A fidelity audit.

## Scope

1. Add the D2 dispatch-unit-evidence predicate to `.claude/hooks/validation/validate-parallel-execution.ts` and apply it after subroutine resolution but before the existing zero-entry and per-entry mandate branches (D1-D5).
2. Repair stale expectations and add the catalog, signal, state-inference, and five-blueprint regression fence in the existing parallel-execution test surfaces (D2-D5, D7, D10-D11).
3. Reconcile the mandate carve-out, parallel runbook, and handoff controller obligation with the corrected runtime boundary (D9, D12).
4. Measure and report the applicable TypeScript and Agent Markdown advisory quality constraints without widening the behavioral patch (D8, D10-D11).

## Non-Goals

- Refactoring the surrounding parallel validator, changing `validateParallelWorkItems`, or redesigning its existing private positional API.
- Changing the fired-gate admission set, required batch inputs, `unit_spec_path` validation, override notice, or zero-entry violation.
- Adding a mixed-selection rule, direct-target allowlist, manifest field, schema field, or new exported validator API.
- Editing first-party skill manifests, production subroutines, shipped blueprints, or `package.json`.
- Defining who may supply `authorized_by` or changing its structural validation.
- Fixing the sibling output-declaration or intra-phase-dependency issues.

## Deliverables

- A narrow validator change implementing the four D2 signals and explicit non-signals.
- Updated mandate fixtures, a shipped-catalog reachability fence, representative partition negatives, reserved-key drift checks, state-derived target coverage, and five-blueprint phase-shape coverage.
- Corrected contract prose in `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/parallel.md`, and `.claude/workflow/orchestrator/handoff-schema.md`.
- A completed advisory quality self-check for the modified TypeScript and Agent Markdown surfaces.

## Inputs Reviewed

- `planning/plan.md` decisions D1-D12 and execution checklist W1-W6.
- `implementation/a.md` and `implementation/b.md`, including both round-1 rebuttals.
- `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, and `.claude/docs/framework-overview.md`.
- `.claude/hooks/validation/validate-parallel-execution.ts`.
- `.claude/hooks/infrastructure/enforcement/engine.ts`, `rules/handoff-schema.ts`, and `rules/parallel-execution.ts`.
- `.claude/hooks/validation/validate-handoff-schema.ts` and `.claude/hooks/infrastructure/subroutine-registry.ts`.
- `.claude/hooks/infrastructure/phase-actor.ts` and `.claude/hooks/infrastructure/blueprint-resolution.ts`.
- `.claude/hooks/tests/test-parallel-execution-mandate.ts`, `test-batch-prep-enforcement.ts`, and `test-parallel-with-phase-flow.ts`.
- `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/parallel.md`, and `.claude/workflow/orchestrator/handoff-schema.md`.
- The seven live `unit_execution` skill manifests and subroutine trees, plus the five shipped blueprint frontmatter phase lists named by planning D10-D11.
- `package.json` script registration for the focused fixtures and four required verification commands.
- `advisory-quality-standards.md` from the consult-issue skill.

## Findings

- `validateUnitExecutionEntries` resolves explicit or state-inferred subroutines before its zero-entry refusal and per-entry loop. This is the existing point where the D2 predicate can classify the resolved dispatch once and return early when the mandate does not apply (`.claude/hooks/validation/validate-parallel-execution.ts#validateUnitExecutionEntries`).
- The existing per-entry `allowedUnitExecutionPartition` expression includes `allowedPrep`. It cannot be reused for D2 signal 4 because `allowed_prep` is an admission rule inside an already-fired gate, not evidence that fires the gate (`.claude/hooks/validation/validate-parallel-execution.ts#validateUnitExecutionEntries`).
- The enforcement adapter removes non-string and blank work items before calling the validator, while `validateParallelWorkItems` filters falsy entries again. Signal 1 must therefore mean at least one truthy item, not raw array length (`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts#workItemsFromHandoff`, `.claude/hooks/validation/validate-parallel-execution.ts#validateParallelWorkItems`).
- Reserved input signals use key-presence semantics. A supplied `unit_spec_path` or `batch_assignments_path`, including a malformed blank value, fires the gate so the existing lane-specific validation produces the diagnostic rather than accidentally classifying the dispatch as direct (`.claude/hooks/validation/validate-parallel-execution.ts#validateBatchInputs`, `#hasUnitSpecPath`).
- Handoff schema validation runs before parallel execution (priority 20 before priority 30) and already owns selected-target syntax and existence checks. The new predicate must trust that boundary rather than duplicate it (`.claude/hooks/infrastructure/enforcement/engine.ts#RULE_PRIORITIES`, `.claude/hooks/validation/validate-handoff-schema.ts#validateSubroutineEntries`, `.claude/hooks/infrastructure/subroutine-registry.ts#subroutineFileExists`).
- Existing mandate cases `(a)`, `(f)`, and `(i)` encode the policy D5 removes and must reverse to an allowed/no-mandate-block result. Cases `(c)` and `(d)` must gain non-empty `work.items` or they cease to test override behavior because a no-evidence dispatch no longer enters the mandate (`.claude/hooks/tests/test-parallel-execution-mandate.ts`).
- `test-parallel-with-phase-flow.ts` does not call `validateParallelExecution`; it cannot verify D3's post-resolution predicate placement. `test-batch-prep-enforcement.ts` is the existing state-inference fixture surface and is the smallest place for a temp-only fired/not-fired inference pair (`.claude/hooks/tests/test-parallel-with-phase-flow.ts`, `.claude/hooks/tests/test-batch-prep-enforcement.ts#blueprint-mode-default-subroutine-inference`).
- `parseBlueprintPhases` is the existing normalized phase reader. Package-qualified references resolve without ambient-workspace ambiguity because `resolveBlueprint` routes them directly through package resolution (`.claude/hooks/infrastructure/phase-actor.ts#parseBlueprintPhases`, `.claude/hooks/infrastructure/blueprint-resolution.ts#resolveBlueprint`).
- `loadSubroutineInputs` and `resolveSubroutinePath` are the existing subroutine frontmatter/path readers and should power the reserved-key drift guard rather than a second parser (`.claude/hooks/infrastructure/subroutine-registry.ts`).
- The settled catalog baseline is seven `unit_execution` skills and 96 two-level subroutine files: 8 `batch/*`, 16 `units/*`, and 72 non-batch. The positive sweep must cover all 96; the no-unit-evidence reachability assertion applies to all 72 non-batch entries.
- `validateBlueprintSubroutineCoupling` does not exist under `.claude/hooks/`. The contract-boundary point is grounded by `validateSubroutineEntries` and `subroutineFileExists` instead.

## Judge Synthesis

Both slots agree on the runtime change: one private closed predicate, evaluated over resolved entries, followed by an early return that leaves the fired path untouched. They also agree on presence semantics for the two reserved input keys, truthy-item semantics for `work.items`, the `allowed_prep` non-signal trap, the stale mandate fixtures, the expected `parallel-unknown` warning, registry-backed catalog inspection, package-qualified blueprint parsing, and the documentation surfaces.

The remaining differences after round 1 do not change observable dispatch behavior or policy, so `orchestrator.rebuttal_rounds: auto` resolves implementation round 2 to **not required**.

The implementation-shape differences are resolved as follows:

1. **Keep the narrow call-surface change.** Add `workItems` to the private `validateUnitExecutionEntries` parameter list and update its two callers. Do not collapse the function into a `ValidateParallelParams`-based refactor. The existing signature is wider than the advisory threshold, but preserving the fired-path field accesses and minimizing the behavioral diff outweighs a surrounding cleanup in this bug fix. Record the signature-width exception in the quality self-check.
2. **Use a named predicate without duplicating downstream normalization.** `dispatchCarriesUnitEvidence` remains a private single-call-site helper because it names the issue's central closed policy boundary. Signal 1 can use an equivalent truthy-item query such as `workItems?.some(Boolean) === true`; it need not copy the downstream filtered array or modify `validateParallelWorkItems`. Record the deliberate single-use helper exception in the quality self-check.
3. **Use full positive coverage and partition-level negative pairing.** Sweep all 96 shipped subroutines with lane-correct inputs and assert all 72 non-batch entries are admitted without unit evidence. Pair one representative from each distinct non-batch partition with non-empty `work.items`, then retain the focused D2/D4 negative matrix. Repeating the same negative for all 72 files adds I/O without covering a new branch.
4. **Use the canonical blueprint parser with deterministic references.** Call `parseBlueprintPhases` with `seo/technical-seo-audit`, `website/local-business-website`, `website/ecommerce-website`, `website/national-brand-website`, and `landing-pages/advertising-landing-page`. Skip non-skill phases such as `skill: manual`, preserve ordered targets, and treat absent `subroutines` as the omitted-target case.
5. **Add one real state-inference proof.** Extend the existing temp-root state-inference test surface with a temp-only phase whose resolved `batch/*` or `units/*` target fires signal 4 without `work.items`, plus a non-batch mirror that does not fire. Merely running `test-parallel-with-phase-flow.ts` or the current allowed-prep fixture does not prove this ordering.

## Decision

Planning decisions D1-D12 remain the only active decision IDs. This implementation applies them as follows:

- **D1-D5 — Dispatch evidence boundary**: add `dispatchCarriesUnitEvidence(handoffInputs, workItems, entries)` with exactly four signal classes: a truthy non-empty work inventory, presence of `unit_spec_path`, presence of `batch_assignments_path`, or a resolved `batch/*`/`units/*` entry. Evaluate after `resolveParallelEntries`; return `{ allowed: true }` before the zero-entry branch when false.
- **D4, D8, D12 — Fired-path preservation**: leave the existing zero-entry mandate violation, batch input checks, unit-spec check, allowed-prep admission, per-entry refusal, override validation/notice, internal-parallel path, all-batch short-circuit, and item-count policy behavior unchanged.
- **D6-D7 — No second authority**: add no direct-target allowlist or mixed-selection predicate. Do not reference `allowed_prep` when deciding whether the gate fires.
- **D9 — Contract reconciliation**: describe the same four signals and explicit non-signals in the durable carve-out, restore the override to exceptional status in the runbook, and state in the handoff schema that a real unit inventory belongs in `work.items`.
- **D10-D11 — Regression proof without production catalog edits**: assert the live seven-skill catalog, all 96 lane-shaped dispatches, all 72 no-evidence non-batch admits, the focused fired-gate negatives, state-derived signal 4, and all affected phases of the five shipped blueprints as authored.

### Applicable advisory quality constraints

- **TypeScript**: keep the new helper at cyclomatic complexity at most 10, cognitive complexity at most 15 when measured, nesting at most 4, and body size at most 50 lines. Add no unused export, dependency, or test-only production API. Record the pre-existing/modified `validateUnitExecutionEntries` function-size and signature-width measurements and justify any threshold exception rather than refactoring beyond scope.
- **DRY and elegance**: reuse `parseBlueprintPhases`, `loadSubroutineInputs`, `resolveSubroutinePath`, and existing test helpers. Do not add a second frontmatter parser, duplicate target validation, or re-inline a single-source contract constant. The private single-use predicate is justified by its current role as the named closed mandate boundary, not by a hypothetical future consumer.
- **Agent Markdown**: preserve anchors, machine-parsed identifiers, block codes, field names, and override fields byte-for-byte where their contract does not change. Remove contradictory blanket mandate prose rather than duplicating a second explanation. Keep heading levels valid and the examples consistent with the rewritten rule.
- **Execution speed**: enumerate the bounded 96-file catalog once per fixture run, avoid nested repeated parsing where one loaded inventory can be reused, and record the mandate fixture wall time. No timing budget exists, so report that fact rather than inventing a performance pass threshold.

## Dependencies

- No execution dependency on the sibling `output-declaration-unrepresentable` or `intra-phase-dependency-undispatchable` issues. They remain separate because they change different contracts.
- The implementation fidelity audit is owned by slot A and must return `faithful` before the auto implementation-synthesis gate can advance the issue to `I-ready`.

## Detailed Checklist

### W1 — Repair and extend the focused mandate contract tests

- [ ] Rewrite cases `(a)`, `(f)`, and `(i)` in `.claude/hooks/tests/test-parallel-execution-mandate.ts` to assert no mandate block for `phases/whole-skill-default` with no unit evidence; do not make them green by adding an override. Basis: D1, D5. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-execution-mandate.ts`.
- [ ] Add non-empty `work.items` to cases `(c)` and `(d)` so valid and invalid `options.parallel_override` fixtures still enter the fired gate and continue proving D4/D12 notice and refusal behavior. Basis: D4, D12. Verify: the mandate test command asserts the valid notice metadata and invalid-override mandate block.
- [ ] Preserve cases `(b)`, `(g)`, `(j)`, and `(k)` as fired-gate/internal-mode baselines except for naming or helper changes required by the expanded fixture. Basis: D4, D8. Verify: the mandate test command passes and the diff shows no weakened expected code.
- [ ] Add focused cases for each D2 signal: non-empty `work.items`; present `unit_spec_path`; present `batch_assignments_path`; `batch/*`; and `units/*`. Include blank reserved-key values to prove key presence fires the gate while the existing lane check owns the resulting diagnostic. Basis: D2, D4. Verify: the mandate test command checks the expected mandate, batch-input, or unit-spec result for each case.
- [ ] Add explicit non-signal cases for `manifest_path`, `allowed_prep` membership, omitted/empty `subroutines`, and blank-only `work.items`. Basis: D2, D5-D6. Verify: the mandate test command admits each no-evidence dispatch and preserves the expected `parallel-unknown` warning where the public validator falls through to item-count policy.
- [ ] Add mixed ordered target cases, including `prep/variant-planner` plus two `validation/*` entries without unit evidence and a direct target mixed into a fired batch/unit dispatch. Basis: D4, D7, D10. Verify: the first is admitted and the fired mixed cases are refused by the existing per-entry admission loop.

### W2 — Implement the dispatch evidence boundary

- [ ] Add private `dispatchCarriesUnitEvidence(handoffInputs, workItems, entries)` immediately before `validateUnitExecutionEntries`. Build signal 4 directly from `isBatchSubroutine(entry)` and the `units` partition; do not call or reproduce `allowedUnitExecutionPartition` and do not inspect `fm`, `manifest_path`, manifest patterns, scope, or prompt prose. Basis: D1-D2, D6. Verify: `bun run hooks:typecheck` and inspection of the helper body against the closed signal list.
- [ ] Give work items the same effective non-empty semantics as the adapter/downstream counter and give both reserved keys `!== undefined` presence semantics. Basis: D2. Verify: focused blank-work-item and blank-reserved-key cases in W1 pass under the mandate test command.
- [ ] Add `workItems` to `validateUnitExecutionEntries` and thread `params.workItems` from `validateNonParallelizableSkill` and `validateUnitExecutionGate`; do not collapse the existing parameter surface. Basis: D3, D8. Verify: `bun run hooks:typecheck` and `git --no-pager diff -- .claude/hooks/validation/validate-parallel-execution.ts`.
- [ ] Evaluate the predicate after `resolveParallelEntries` and its invalid-selection return, then return `{ allowed: true }` when false before the `entries.length === 0` branch. Basis: D1, D3, D5. Verify: focused omitted-target tests plus the state-inference pair in W3.
- [ ] Keep the fired zero-entry branch, loop, `validateBatchInputs`, `hasUnitSpecPath`, `isAllowedPrepSubroutine`, `parallelOverrideNotice`, and `hasValidParallelOverride` behavior unchanged. Basis: D4, D12. Verify: the W1 negative matrix and `git --no-pager diff -- .claude/hooks/validation/validate-parallel-execution.ts`.
- [ ] Keep `validateInternalParallelSkill`, `validateBatchedParallelSkill`, the all-batch short-circuit, mixed-mode refusal, `missing-batch-infrastructure`, and `validateParallelWorkItems` unchanged. Basis: D8. Verify: `git --no-pager diff -- .claude/hooks/validation/validate-parallel-execution.ts` and `bun run hooks:selftest`.
- [ ] Add the requested comment at `validateNonParallelizableSkill`'s `parallelOverride: null` argument, stating only that the no-override asymmetry is deliberate and out of this issue's scope. Basis: D3. Verify: diff inspection confirms no behavior or promised follow-up was added.

### W3 — Add catalog, state-inference, and blueprint regression fences

- [ ] Discover every `.claude/skills/*/SKILL.md` declaring `unit_execution` and assert the set equals the settled seven-skill set; then enumerate each settled skill's two-level `subroutines/<partition>/<name>.md` files from disk. Basis: D10-D11. Verify: the mandate test command asserts seven skills and 96 total files.
- [ ] Assert the exact catalog split of 8 `batch/*`, 16 `units/*`, and 72 non-batch entries. Dispatch every entry through `validateParallelExecution` with lane-correct inputs: batch keys for `batch/*`, `unit_spec_path` for `units/*`, unit evidence for allowed prep, and no unit evidence for every non-batch entry. Basis: D4-D6, D10-D11. Verify: the mandate test command reports all 96 admits and exactly 72 no-evidence non-batch admits.
- [ ] Do not assert absence of warnings for no-evidence non-batch admits; their `parallel-unknown` warning is expected downstream behavior. Basis: D5, D8. Verify: the public-validator sweep asserts `allowed === true` without suppressing or reclassifying the warning.
- [ ] Select one real target from every distinct non-batch partition in the catalog and pair it with non-empty `work.items`, asserting `PARALLEL_EXECUTION_MANDATE_CODE`. Basis: D2, D4, D11. Verify: the mandate test command asserts the representative partition set and one refusal per member.
- [ ] Use `loadSubroutineInputs` and `resolveSubroutinePath` to assert that `unit_spec_path` is declared only by `units/*`, and `batch_assignments_path` only by `batch/*` or listed `allowed_prep` entries in the seven-skill catalog. Fail with the skill, target, and offending key. Basis: D2, D11. Verify: the mandate test command passes the key-drift guard.
- [ ] Extend the existing temp-root state-inference fixture surface with a temp-only phase whose inferred `batch/*` or `units/*` entry fires signal 4 without `work.items`, and a non-batch mirror that remains outside the gate. Do not alter a shipped blueprint. Basis: D3, D11. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-batch-prep-enforcement.ts`.
- [ ] Parse the five affected blueprints with package-qualified `parseBlueprintPhases` references. Skip `skill: manual`, preserve ordered `subroutines`, exercise absent targets as omitted-target dispatches, and assert the exact covered phase-name set per blueprint. Basis: D7, D10-D11. Verify: the mandate test command admits all affected phase shapes with no override and no production blueprint changes.
- [ ] Keep `.claude/hooks/tests/test-parallel-with-phase-flow.ts` passing but do not cite it as mandate coverage. Basis: D3, D8. Verify: `bun run hooks:selftest`.

### W4 — Reconcile contract prose

- [ ] Rewrite `.claude/workflow/skill-shape-contract.md#parallel-execution-mandate-carve-out` around the four D2 signals and explicit non-signals. State that allowed prep is admission inside a fired gate and name the residual no-evidence direct-dispatch amplification hole. Preserve the separate `parallel_mode: internal` paragraph. Basis: D1-D2, D6, D8-D9. Verify: inspect the section for all four signals, the non-signals, the residual hole, and no blanket refused-partition list.
- [ ] Update every blanket statement in `.claude/workflow/orchestrator/parallel.md` that says a `unit_execution` declaration alone mandates batching or makes the override the normal compatibility path. Keep the bounded-batch instructions strict for real unit inventories and preserve the internal-parallel rules. Basis: D1, D8-D9, D12. Verify: search the file for `unit_execution`, `MUST`, `only compatibility path`, and `parallel_override`; no remaining sentence promotes capability to per-dispatch obligation.
- [ ] Add one sentence in `.claude/workflow/orchestrator/handoff-schema.md#parallel-execution` stating that a real unit inventory belongs in `work.items`. Leave the `subroutines` and `options.parallel_override` field rows unchanged. Basis: D9, D12. Verify: inspect the section and `git --no-pager diff -- .claude/workflow/orchestrator/handoff-schema.md`.
- [ ] Verify `skill-shape-contract.md#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, and the handoff-schema `subroutines` row are correct without edits. Basis: D5, D9. Verify: diff inspection plus `bun run contracts:verify`.
- [ ] Use `validateSubroutineEntries` and `subroutineFileExists` when naming the existing target-validation boundary; do not cite the non-existent `validateBlueprintSubroutineCoupling`. Basis: D9. Verify: `grep -R -n "validateBlueprintSubroutineCoupling" .claude/hooks .claude/workflow` returns no newly introduced citation.
- [ ] Re-check `.claude/docs/reference-index.md` row for `validate-parallel-execution.ts`; leave it unchanged if its broad summary remains accurate. Basis: D9. Verify: `bun run contracts:verify` and diff inspection.

### W5 — Preserve out-of-scope surfaces

- [ ] Produce no diff under `.claude/schemas/`, the seven production `SKILL.md` manifests or subroutine trees, or the five production blueprint files. Basis: D6, D10. Verify: `git --no-pager diff -- .claude/schemas .claude/skills .claude/workspaces` contains no issue-authored changes.
- [ ] Produce no `package.json` change and no new test file; extend the already registered fixtures. Basis: D10-D11. Verify: `git --no-pager diff -- package.json` is empty and the new coverage runs through `hooks:selftest`.
- [ ] Leave `authorized_by`, override structure, and override notice metadata unchanged. Basis: D12. Verify: W1 override cases pass and the validator diff does not alter `hasValidParallelOverride` or `parallelOverrideNotice`.

### W6 — Advisory quality self-check

- [ ] Inventory every modified TypeScript function and Agent Markdown section. Measure cyclomatic complexity, maximum nesting, physical function length, and declared parameter count manually or with already-installed tooling; measure cognitive complexity and maintainability index only with a compatible analyzer, otherwise record `not measured` with the reason. Basis: D8, D10-D11. Verify: the implementation notes contain reproducible methods, values, thresholds, and smallest remedies or justified exceptions.
- [ ] Record the signature-width exception for `validateUnitExecutionEntries` and the single-call-site-helper exception for `dispatchCarriesUnitEvidence`; do not “fix” either through an out-of-scope refactor. Basis: D2-D4, D8. Verify: the quality self-check names both current-contract reasons.
- [ ] Check for unused imports/helpers, duplicated target/frontmatter parsing, clone families, excessive nesting, information-free comments, and changed Agent Markdown contradictions. Basis: D8-D11. Verify: `bun run hooks:typecheck`, `bun run hooks:verify`, and the written quality self-check.
- [ ] Record the mandate fixture command's wall time and bounded inventory size, state that no timing budget exists, and inspect the new loops for repeated parsing that can be hoisted. Basis: D11. Verify: the quality self-check reports command, workload, wall time, no-budget status, and hot-loop result.
- [ ] Add no dependency solely for advisory measurement. Basis: D8, D10. Verify: `git --no-pager diff -- package.json bun.lock` is empty.

### W7 — Verification sequence

- [ ] Run `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-execution-mandate.ts`. Basis: D2-D12. Verify: exit code 0.
- [ ] Run `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-batch-prep-enforcement.ts`. Basis: D3-D4, D11. Verify: exit code 0.
- [ ] Run `bun run hooks:typecheck`. Basis: D1-D12. Verify: exit code 0.
- [ ] Run `bun run hooks:selftest`. Basis: D3-D4, D8, D11. Verify: exit code 0 and both expanded fixtures execute.
- [ ] Run `bun run hooks:verify`. Basis: D1-D12. Verify: exit code 0.
- [ ] Run `bun run contracts:verify`. Basis: D9-D11. Verify: exit code 0.
- [ ] Inspect `git --no-pager diff` for scope, preservation constraints, stale baseline assertions, and documentation/runtime agreement. Basis: D1-D12. Verify: only the target validator, existing test surfaces, necessary contract documents, and issue implementation notes changed.

## Acceptance Criteria

The implementation must satisfy planning acceptance cases 1-19. In execution terms:

1. Omitted/empty targets and every authored non-batch target are admitted without override when no unit evidence exists, including all 72 shipped non-batch subroutines and affected phases across all five named blueprints.
2. The shipped `advertising-landing-page` `mockups` ordering (`prep/variant-planner` plus two `validation/*` entries) is admitted because allowed-prep membership is not a firing signal.
3. Valid `batch/*`, `units/*`, and allowed-prep dispatches still pass inside a fired gate with their existing required inputs.
4. Non-empty `work.items`, a present reserved unit-lane key, or an authored/resolved `batch/*`/`units/*` entry fires the gate.
5. A fired dispatch with zero targets, a direct target, an unlisted prep target, or missing lane inputs still fails with its existing mandate or lane-specific diagnostic.
6. Valid overrides remain audited, invalid overrides remain refused, and no shipped blueprint phase needs an override after the fix.
7. Internal-parallel, mixed-mode, missing-infrastructure, all-batch, item-count threshold, and `parallel-unknown` behavior remain unchanged.
8. No production manifest, subroutine, blueprint, schema, or package registration changes are required.
9. All commands in W7 pass and the advisory quality self-check contains no fabricated metric or unrecorded threshold exception.

## Rollout and Residual Risk

- This is a hook and contract change with no migration or feature flag. The regression fence is the rollout control.
- The known residual hole remains: a controller can describe per-unit work as repeated direct no-evidence dispatches. The existing `parallel-unknown` notice and the newly explicit `work.items` controller obligation remain the framework response; this issue does not invent prompt-content inference.
- Exact catalog counts intentionally make future skill/subroutine growth fail the fixture until a maintainer confirms the new shape. That failure is a review prompt, not a production runtime restriction.

## Cleanup and Follow-Up

- No migration residue or compatibility shim should remain.
- `authorized_by` authority semantics stay deferred to a separate issue.
- The two sibling blueprint-contract issues remain independently planned and merged.

## Done Means

The implementation is complete when the validator applies D2 only after resolved dispatch evidence, the fired path is unchanged, stale tests are corrected, the full regression fence and state-inference proof pass, contract prose matches runtime behavior, all out-of-scope production catalogs remain untouched, the advisory quality self-check is complete, and every W7 command exits successfully.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured lookup map; relevant validator, contract, phase parser, registry, and test rows were used to locate live surfaces.
- `.claude/docs/llm-context.md` - framework vocabulary for workspace, blueprint, phase, skill, subroutine, and issue lifecycle grounding.
- `.claude/docs/framework-overview.md` - execution-hierarchy and canonical Agent-spawn context for the affected runtime path.
- `.claude/hooks/validation/validate-parallel-execution.ts` - live mandate implementation, resolved-entry order, admission loop, override behavior, and item-count fallthrough.
- `.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`, `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - rule ordering and external handoff adapter for work items and selected targets.
- `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/subroutine-registry.ts` - existing target-validation boundary and reusable subroutine readers.
- `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/infrastructure/blueprint-resolution.ts` - canonical normalized blueprint phase parser and deterministic package-qualified resolution.
- `.claude/hooks/tests/test-parallel-execution-mandate.ts` - stale mandate expectations and existing public-validator/rule fixture conventions.
- `.claude/hooks/tests/test-batch-prep-enforcement.ts` - existing temp-root state-inference surface.
- `.claude/hooks/tests/test-parallel-with-phase-flow.ts` - confirmed phase-sequence-only coverage; not a mandate test.
- `.claude/workflow/skill-shape-contract.md` - omitted-target, exact-target, and current blanket mandate contracts.
- `.claude/workflow/orchestrator/parallel.md` - current blanket mandate and override runbook language.
- `.claude/workflow/orchestrator/handoff-schema.md` - `subroutines`, `work.items`, and `options.parallel_override` field contracts.
- `.claude/skills/{arch-create-wireframe,write-content,design-create-compositions,test-audit-deliverable,design-create-mockup,design-create-components,test-audit-technical-seo}/subroutines/` - settled shipped catalog and lane-key baseline inherited from the planning synthesis and rechecked by both implementation slots.
- `.claude/workspaces/{seo,website,landing-pages}/blueprints/` - five shipped blueprint phase shapes inherited from the planning synthesis and targeted by the execution fence.
- `advisory-quality-standards.md` - TypeScript, Agent Markdown, complexity, DRY, dead-code, and execution-speed constraints incorporated into W6.

## Doc/Code Tensions

- `skill-shape-contract.md#omitted-target-local-planning` and the handoff-schema `subroutines` row allow omitted/empty targets to delegate local planning, while `validateUnitExecutionEntries` currently refuses zero entries for every `unit_execution` skill. D1-D5 and W2 reconcile the code with the general dispatch contract.
- `skill-shape-contract.md#parallel-execution-mandate-carve-out` and `parallel.md` currently promote a skill capability declaration into a per-dispatch obligation and make `options.parallel_override` the ordinary route through non-batch phases. The five shipped blueprints contain such phases. D9 and W4 reconcile both documents with the dispatch-evidence boundary.
- The planning checklist cites `test-parallel-with-phase-flow.ts` as proof that the mandate sees state-derived targets, but that test never invokes `validateParallelExecution`. W3 replaces the false proof with a real state-inference fixture while keeping the unrelated phase-sequence test green.
- The planning checklist names `validateBlueprintSubroutineCoupling`, but no such symbol exists under `.claude/hooks/`. W4 uses the live `validateSubroutineEntries` and `subroutineFileExists` boundary instead.
- `.claude/docs/reference-index.md` describes the validator broadly as enforcing infrastructure, bounded-batch shape, mandate violations, and overrides. That remains accurate for the planned change; no index drift is currently observed.
- The configured framework vocabulary documents correctly describe blueprint phases as selecting skills and ordered subroutines. No terminology divergence was observed in the implementation synthesis.

## Addendum Log

- 2026-08-07 - Scaffolded during portable seed import.
- 2026-08-07 - Implementation round-2 classification resolved to not required: the remaining signature and fixture differences do not change observable dispatch policy. Slot B synthesized the implementation plan from both positions and rebuttals, chose the minimal call-surface patch, canonical blueprint parser, full-positive/partition-negative fence, and a real state-inference proof, and incorporated applicable advisory quality constraints.
