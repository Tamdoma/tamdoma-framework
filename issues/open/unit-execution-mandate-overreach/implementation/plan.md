# Implementation Brief - unit-execution-mandate-overreach

Status: Amended 2026-08-07 under block `8aaf1d68-034d-4897-aa7b-f18f7f9666df`; a fresh slot A fidelity audit is required before implementation execution resumes.

## Inherited Intent Snapshot

- **Requested change**: Stop a skill-level `unit_execution.batching` capability declaration from forcing every dispatch through the bounded-batch lane. Fire the mandate only when the dispatch itself carries unit evidence.
- **Execution outcome sought**: Shipped blueprint phases with omitted or authored non-batch subroutines dispatch without `options.parallel_override`, while work that actually carries units remains subject to the existing batch, unit, and allowed-prep enforcement.
- **Why this implementation matters now**: The current hook makes a compatibility override—and its required `authorized_by` field—the routine path through first-party blueprint phases that contain no unit inventory.
- **Constraints and exclusions**: Implement planning decisions D1-D12 without changing the batching policy, the `parallel_mode: internal` control plane, item-count thresholds, override authority semantics, manifests, schemas, or shipped blueprints. The operator-authorized verification amendment admits only the exact unchanged repository baselines recorded in W7; it does not import those failures into scope or weaken any issue-owned command.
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
- Regenerated issue-owned entries in `.claude/hooks/checksums.json` for every modified hook TypeScript file.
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
- Operator decision under block `8aaf1d68-034d-4897-aa7b-f18f7f9666df`, including the bounded-baseline precedent in `issues/open/park-shape-unsatisfiable/{planning,implementation}/plan.md`.
- Fresh `hooks:typecheck` and `hooks:selftest` output from the managed issue worktree, plus clean `HEAD` comparisons for all six baseline-owning files named in W7.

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

The block-recovery amendment changes only verification completion. The operator authorized the exact documented unchanged baselines as non-blocking, kept all issue-owned focused checks strict, and required a fresh slot A fidelity audit. D1-D12, the seven-file patch boundary, and every behavioral acceptance case remain unchanged.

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
- **Operator verification amendment — bounded unchanged baselines only**: every issue-owned focused command remains an unconditional zero-exit gate. The three full-repository commands must still run, but may reproduce only the exact W7 outcomes in unchanged out-of-scope files. Any additional or changed failure blocks completion, and a non-zero command must be reported as `baseline failure reproduced`, never as passing.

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

- [x] Rewrite cases `(a)`, `(f)`, and `(i)` in `.claude/hooks/tests/test-parallel-execution-mandate.ts` to assert no mandate block for `phases/whole-skill-default` with no unit evidence; do not make them green by adding an override. Basis: D1, D5. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-execution-mandate.ts`.
- [x] Add non-empty `work.items` to cases `(c)` and `(d)` so valid and invalid `options.parallel_override` fixtures still enter the fired gate and continue proving D4/D12 notice and refusal behavior. Basis: D4, D12. Verify: the mandate test command asserts the valid notice metadata and invalid-override mandate block.
- [x] Preserve cases `(b)`, `(g)`, `(j)`, and `(k)` as fired-gate/internal-mode baselines except for naming or helper changes required by the expanded fixture. Basis: D4, D8. Verify: the mandate test command passes and the diff shows no weakened expected code.
- [x] Add focused cases for each D2 signal: non-empty `work.items`; present `unit_spec_path`; present `batch_assignments_path`; `batch/*`; and `units/*`. Include blank reserved-key values to prove key presence fires the gate while the existing lane check owns the resulting diagnostic. Basis: D2, D4. Verify: the mandate test command checks the expected mandate, batch-input, or unit-spec result for each case.
- [x] Add explicit non-signal cases for `manifest_path`, `allowed_prep` membership, omitted/empty `subroutines`, and blank-only `work.items`. Basis: D2, D5-D6. Verify: the mandate test command admits each no-evidence dispatch and preserves the expected `parallel-unknown` warning where the public validator falls through to item-count policy.
- [x] Add mixed ordered target cases, including `prep/variant-planner` plus two `validation/*` entries without unit evidence and a direct target mixed into a fired batch/unit dispatch. Basis: D4, D7, D10. Verify: the first is admitted and the fired mixed cases are refused by the existing per-entry admission loop.

### W2 — Implement the dispatch evidence boundary

- [x] Add private `dispatchCarriesUnitEvidence(handoffInputs, workItems, entries)` immediately before `validateUnitExecutionEntries`. Build signal 4 directly from `isBatchSubroutine(entry)` and the `units` partition; do not call or reproduce `allowedUnitExecutionPartition` and do not inspect `fm`, `manifest_path`, manifest patterns, scope, or prompt prose. Basis: D1-D2, D6. Verify: `bun run hooks:typecheck` exits zero or reproduces only W7's exact unchanged TypeScript baseline, and inspection confirms the helper body matches the closed signal list.
- [x] Give work items the same effective non-empty semantics as the adapter/downstream counter and give both reserved keys `!== undefined` presence semantics. Basis: D2. Verify: focused blank-work-item and blank-reserved-key cases in W1 pass under the mandate test command.
- [x] Add `workItems` to `validateUnitExecutionEntries` and thread `params.workItems` from `validateNonParallelizableSkill` and `validateUnitExecutionGate`; do not collapse the existing parameter surface. Basis: D3, D8. Verify: `bun run hooks:typecheck` exits zero or reproduces only W7's exact unchanged TypeScript baseline, and `git --no-pager diff -- .claude/hooks/validation/validate-parallel-execution.ts` confirms the narrow call-surface change.
- [x] Evaluate the predicate after `resolveParallelEntries` and its invalid-selection return, then return `{ allowed: true }` when false before the `entries.length === 0` branch. Basis: D1, D3, D5. Verify: focused omitted-target tests plus the state-inference pair in W3.
- [x] Keep the fired zero-entry branch, loop, `validateBatchInputs`, `hasUnitSpecPath`, `isAllowedPrepSubroutine`, `parallelOverrideNotice`, and `hasValidParallelOverride` behavior unchanged. Basis: D4, D12. Verify: the W1 negative matrix and `git --no-pager diff -- .claude/hooks/validation/validate-parallel-execution.ts`.
- [x] Keep `validateInternalParallelSkill`, `validateBatchedParallelSkill`, the all-batch short-circuit, mixed-mode refusal, `missing-batch-infrastructure`, and `validateParallelWorkItems` unchanged. Basis: D8. Verify: `git --no-pager diff -- .claude/hooks/validation/validate-parallel-execution.ts` confirms preservation; `bun run hooks:selftest` exits zero or reproduces only W7's exact unchanged configured-command baseline after the issue-focused fixtures have exited zero directly.
- [x] Add the requested comment at `validateNonParallelizableSkill`'s `parallelOverride: null` argument, stating only that the no-override asymmetry is deliberate and out of this issue's scope. Basis: D3. Verify: diff inspection confirms no behavior or promised follow-up was added.

### W3 — Add catalog, state-inference, and blueprint regression fences

- [x] Discover every `.claude/skills/*/SKILL.md` declaring `unit_execution` and assert the set equals the settled seven-skill set; then enumerate each settled skill's two-level `subroutines/<partition>/<name>.md` files from disk. Basis: D10-D11. Verify: the mandate test command asserts seven skills and 96 total files.
- [x] Assert the exact catalog split of 8 `batch/*`, 16 `units/*`, and 72 non-batch entries. Dispatch every entry through `validateParallelExecution` with lane-correct inputs: batch keys for `batch/*`, `unit_spec_path` for `units/*`, unit evidence for allowed prep, and no unit evidence for every non-batch entry. Basis: D4-D6, D10-D11. Verify: the mandate test command reports all 96 admits and exactly 72 no-evidence non-batch admits.
- [x] Do not assert absence of warnings for no-evidence non-batch admits; their `parallel-unknown` warning is expected downstream behavior. Basis: D5, D8. Verify: the public-validator sweep asserts `allowed === true` without suppressing or reclassifying the warning.
- [x] Select one real target from every distinct non-batch partition in the catalog and pair it with non-empty `work.items`, asserting `PARALLEL_EXECUTION_MANDATE_CODE`. Basis: D2, D4, D11. Verify: the mandate test command asserts the representative partition set and one refusal per member.
- [x] Use `loadSubroutineInputs` and `resolveSubroutinePath` to assert that `unit_spec_path` is declared only by `units/*`, and `batch_assignments_path` only by `batch/*` or listed `allowed_prep` entries in the seven-skill catalog. Fail with the skill, target, and offending key. Basis: D2, D11. Verify: the mandate test command passes the key-drift guard.
- [x] Extend the existing temp-root state-inference fixture surface with a temp-only phase whose inferred `batch/*` or `units/*` entry fires signal 4 without `work.items`, and a non-batch mirror that remains outside the gate. Do not alter a shipped blueprint. Basis: D3, D11. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-batch-prep-enforcement.ts`.
- [x] Parse the five affected blueprints with package-qualified `parseBlueprintPhases` references. Skip `skill: manual`, preserve ordered `subroutines`, exercise absent targets as omitted-target dispatches, and assert the exact covered phase-name set per blueprint. Basis: D7, D10-D11. Verify: the mandate test command admits all affected phase shapes with no override and no production blueprint changes.
- [x] Keep `.claude/hooks/tests/test-parallel-with-phase-flow.ts` passing but do not cite it as mandate coverage. Basis: D3, D8. Verify: run the phase-flow fixture directly as an unconditional zero-exit gate; do not rely on the full self-test reaching it.

### W4 — Reconcile contract prose

- [x] Rewrite `.claude/workflow/skill-shape-contract.md#parallel-execution-mandate-carve-out` around the four D2 signals and explicit non-signals. State that allowed prep is admission inside a fired gate and name the residual no-evidence direct-dispatch amplification hole. Preserve the separate `parallel_mode: internal` paragraph. Basis: D1-D2, D6, D8-D9. Verify: inspect the section for all four signals, the non-signals, the residual hole, and no blanket refused-partition list.
- [x] Update every blanket statement in `.claude/workflow/orchestrator/parallel.md` that says a `unit_execution` declaration alone mandates batching or makes the override the normal compatibility path. Keep the bounded-batch instructions strict for real unit inventories and preserve the internal-parallel rules. Basis: D1, D8-D9, D12. Verify: search the file for `unit_execution`, `MUST`, `only compatibility path`, and `parallel_override`; no remaining sentence promotes capability to per-dispatch obligation.
- [x] Add one sentence in `.claude/workflow/orchestrator/handoff-schema.md#parallel-execution` stating that a real unit inventory belongs in `work.items`. Leave the `subroutines` and `options.parallel_override` field rows unchanged. Basis: D9, D12. Verify: inspect the section and `git --no-pager diff -- .claude/workflow/orchestrator/handoff-schema.md`.
- [x] Verify `skill-shape-contract.md#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, and the handoff-schema `subroutines` row are correct without edits. Basis: D5, D9. Verify: diff inspection plus `bun run contracts:verify`.
- [x] Use `validateSubroutineEntries` and `subroutineFileExists` when naming the existing target-validation boundary; do not cite the non-existent `validateBlueprintSubroutineCoupling`. Basis: D9. Verify: `grep -R -n "validateBlueprintSubroutineCoupling" .claude/hooks .claude/workflow` returns no newly introduced citation.
- [x] Re-check `.claude/docs/reference-index.md` row for `validate-parallel-execution.ts`; leave it unchanged if its broad summary remains accurate. Basis: D9. Verify: `bun run contracts:verify` and diff inspection.

### W5 — Preserve out-of-scope surfaces

- [x] Produce no diff under `.claude/schemas/`, the seven production `SKILL.md` manifests or subroutine trees, or the five production blueprint files. Basis: D6, D10. Verify: `git --no-pager diff -- .claude/schemas .claude/skills .claude/workspaces` contains no issue-authored changes.
- [x] Produce no `package.json` change and no new test file; extend the already registered fixtures. Basis: D10-D11. Verify: `git --no-pager diff -- package.json` is empty and the new coverage runs through `hooks:selftest`.
- [x] Leave `authorized_by`, override structure, and override notice metadata unchanged. Basis: D12. Verify: W1 override cases pass and the validator diff does not alter `hasValidParallelOverride` or `parallelOverrideNotice`.
- [x] Refresh only the three issue-owned hook entries in `.claude/hooks/checksums.json` after the final TypeScript edits; do not absorb unrelated pre-existing checksum drift exposed by the full generator. Basis: repository hook-integrity contract. Verify: each recorded SHA-256 equals its modified hook file and the checksum diff names only the three issue-owned paths.

### W6 — Advisory quality self-check

- [x] Inventory every modified TypeScript function and Agent Markdown section. Measure cyclomatic complexity, maximum nesting, physical function length, and declared parameter count manually or with already-installed tooling; measure cognitive complexity and maintainability index only with a compatible analyzer, otherwise record `not measured` with the reason. Basis: D8, D10-D11. Verify: the implementation notes contain reproducible methods, values, thresholds, and smallest remedies or justified exceptions.
- [x] Record the signature-width exception for `validateUnitExecutionEntries` and the single-call-site-helper exception for `dispatchCarriesUnitEvidence`; do not “fix” either through an out-of-scope refactor. Basis: D2-D4, D8. Verify: the quality self-check names both current-contract reasons.
- [x] Check for unused imports/helpers, duplicated target/frontmatter parsing, clone families, excessive nesting, information-free comments, and changed Agent Markdown contradictions. Basis: D8-D11. Verify: the written quality self-check plus full `hooks:typecheck` and `hooks:verify` runs; each full command must exit zero or reproduce only W7's exact unchanged TypeScript baseline.
- [x] Record the mandate fixture command's wall time and bounded inventory size, state that no timing budget exists, and inspect the new loops for repeated parsing that can be hoisted. Basis: D11. Verify: the quality self-check reports command, workload, wall time, no-budget status, and hot-loop result.
- [x] Add no dependency solely for advisory measurement. Basis: D8, D10. Verify: `git --no-pager diff -- package.json bun.lock` is empty.

### W7 — Verification sequence

Every issue-owned command below is an unconditional zero-exit gate. The full-repository commands must still be executed and reported honestly; their only permitted non-zero outcomes are the exact unchanged baselines listed after the checklist.

- [x] Run `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-execution-mandate.ts`. Basis: D2-D12. Verify: exit code 0.
- [x] Run `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-batch-prep-enforcement.ts`. Basis: D3-D4, D11. Verify: exit code 0.
- [x] Run `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-with-phase-flow.ts`. Basis: D3, D8. Verify: exit code 0; this is preservation coverage, not mandate coverage.
- [x] Run `bun run hooks:typecheck`. Basis: D1-D12 plus the operator verification amendment. Verify: exit code 0, or exit code 2 with exactly the four TypeScript diagnostics below and clean `HEAD` comparisons for all four named files; report the latter as `baseline failure reproduced`. **Outcome: baseline failure reproduced** — exit code 2 with exactly the four listed diagnostics and unchanged owners.
- [x] Run `bun run hooks:selftest`. Basis: D3-D4, D8, D11 plus the operator verification amendment. Verify: exit code 0, or exit code 1 only because `.claude/hooks/tests/test-hook-syntax.ts` reports `.claude/settings.json (configured-script-resolution): Unresolvable configured command: bun`, with both files unchanged from `HEAD`; report the latter as `baseline failure reproduced`. The direct issue-owned fixtures above must still exit zero. **Outcome: baseline failure reproduced** — exit code 1 with 33 passed and only the listed configured-script-resolution failure; both owners are unchanged.
- [x] Run `bun run hooks:verify`. Basis: D1-D12 plus the operator verification amendment. Verify: exit code 0, or exit code 2 because its typecheck stage reproduces exactly the four TypeScript diagnostics below with the four named files unchanged from `HEAD`; report the latter as `baseline failure reproduced`. **Outcome: baseline failure reproduced** — exit code 2 at typecheck with exactly the four listed diagnostics and unchanged owners.
- [x] Run `bun run contracts:verify`. Basis: D9-D11. Verify: exit code 0.
- [x] Verify the three modified hook files match their entries in `.claude/hooks/checksums.json`. Basis: repository hook-integrity contract. Verify: direct SHA-256 comparison passes for all three paths.
- [x] Prove the six baseline-owning files below are unchanged from the issue worktree's `HEAD`. Basis: operator verification amendment. Verify: `git --no-pager diff --quiet HEAD -- <six paths>` exits zero.
- [x] Inspect `git --no-pager diff` for scope, preservation constraints, stale baseline assertions, and documentation/runtime agreement. Basis: D1-D12. Verify: only the target validator, existing test surfaces, necessary contract documents, the generated checksum registry, and issue implementation notes changed.

The only permitted TypeScript baseline for `hooks:typecheck` and the typecheck stage of `hooks:verify` is:

- `issues/.scripts/lifecycle/artifact-registry-codec.ts(103,69): TS2550` — ES2020 does not expose `String.replaceAll`.
- `issues/.scripts/lifecycle/cli/cli-self-test-contract.ts(38,31): TS1343` — CommonJS does not allow `import.meta`.
- `issues/.scripts/lifecycle/run-status-boundaries.ts(275,42): TS2353` — installed `LoadOptions` does not declare `maxAliases`.
- `issues/.scripts/lifecycle/run-status-concurrency-self-test.ts(75,54): TS1343` — CommonJS does not allow `import.meta`.

The only permitted self-test baseline is the configured-script-resolution failure above, owned by unchanged `.claude/settings.json` and `.claude/hooks/tests/test-hook-syntax.ts`. Any fifth TypeScript diagnostic, changed diagnostic, issue-target diagnostic, different self-test failure, or diff in any of the six baseline-owning files is blocking. An exit-zero result is always acceptable. This exception does not authorize repairing or absorbing those unrelated files into this issue.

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
9. Every issue-owned command in W7 exits zero; each full-repository command either exits zero or reproduces only its exact unchanged W7 baseline, with no fabricated pass claim, metric, or unrecorded threshold exception.

## Rollout and Residual Risk

- This is a hook and contract change with no migration or feature flag. The regression fence is the rollout control.
- The known residual hole remains: a controller can describe per-unit work as repeated direct no-evidence dispatches. The existing `parallel-unknown` notice and the newly explicit `work.items` controller obligation remain the framework response; this issue does not invent prompt-content inference.
- Exact catalog counts intentionally make future skill/subroutine growth fail the fixture until a maintainer confirms the new shape. That failure is a review prompt, not a production runtime restriction.

## Cleanup and Follow-Up

- No migration residue or compatibility shim should remain.
- `authorized_by` authority semantics stay deferred to a separate issue.
- The two sibling blueprint-contract issues remain independently planned and merged.

## Done Means

The implementation is complete when the validator applies D2 only after resolved dispatch evidence, the fired path is unchanged, stale tests are corrected, the full regression fence and state-inference proof pass, contract prose matches runtime behavior, all out-of-scope production catalogs remain untouched, modified hook checksums are current, the advisory quality self-check is complete, every issue-owned W7 command exits zero, and each full-repository command either exits zero or reproduces only its exact unchanged W7 baseline with honest reporting.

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
- `issues/open/park-shape-unsatisfiable/{planning,implementation}/plan.md` - operator-named precedent for exact, unchanged, honestly reported repository baselines while issue-owned checks remain strict.
- `issues/.scripts/lifecycle/{artifact-registry-codec.ts,cli/cli-self-test-contract.ts,run-status-boundaries.ts,run-status-concurrency-self-test.ts}`, `.claude/settings.json`, and `.claude/hooks/tests/test-hook-syntax.ts` - unchanged owners of the two bounded baseline classes.
- `issues/.scripts/lifecycle.ts` and `issues/.scripts/lifecycle/run-status-blocks/run-status-block-operations.ts` - current block attachment and target-qualified implementation-plan-amendment recovery contract.

## Doc/Code Tensions

- `skill-shape-contract.md#omitted-target-local-planning` and the handoff-schema `subroutines` row allowed omitted/empty targets to delegate local planning, while the pre-change `validateUnitExecutionEntries` refused zero entries for every `unit_execution` skill. D1-D5 and W2 reconcile the code with the general dispatch contract.
- `skill-shape-contract.md#parallel-execution-mandate-carve-out` and `parallel.md` formerly promoted a skill capability declaration into a per-dispatch obligation and made `options.parallel_override` the ordinary route through non-batch phases. The five shipped blueprints contain such phases. D9 and W4 reconcile both documents with the dispatch-evidence boundary.
- The planning checklist cites `test-parallel-with-phase-flow.ts` as proof that the mandate sees state-derived targets, but that test never invokes `validateParallelExecution`. W3 replaces the false proof with a real state-inference fixture while keeping the unrelated phase-sequence test green.
- The planning checklist names `validateBlueprintSubroutineCoupling`, but no such symbol exists under `.claude/hooks/`. W4 uses the live `validateSubroutineEntries` and `subroutineFileExists` boundary instead.
- `.claude/docs/reference-index.md` describes the validator broadly as enforcing infrastructure, bounded-batch shape, mandate violations, and overrides. That remains accurate for the planned change; no index drift is currently observed.
- The configured framework vocabulary documents correctly describe blueprint phases as selecting skills and ordered subroutines. No terminology divergence was observed in the implementation synthesis.
- `.claude/hooks/README.md` requires checksum regeneration after hook edits, but the synthesized plan omitted `.claude/hooks/checksums.json`. Independent QA found the omission. The generator also exposed unrelated pre-existing checksum drift, so this issue records only the three hashes created by its own TypeScript changes rather than absorbing unrelated files; the final seven-file diff contains exactly those three issue-owned entries.
- The touched parallel onboarding section said mixed `unit_execution` and `parallel_mode: internal` declarations short-circuit unit enforcement, while the live validator blocks mixed declarations before either lane runs. The wording was corrected to the existing one-control-plane behavior without changing that control plane.
- The original implementation completion language required zero exits from three full-repository commands while the issue simultaneously excluded their unchanged failure owners. The operator resolved block `8aaf1d68-034d-4897-aa7b-f18f7f9666df` by authorizing only the exact W7 baselines as non-blocking, preserving direct issue-owned zero-exit gates and requiring a fresh slot A fidelity audit.

### Quality Self-Check

Assessed changed-file inventory: `.claude/hooks/validation/validate-parallel-execution.ts` (new `dispatchCarriesUnitEvidence`; modified `validateUnitExecutionEntries`, `validateNonParallelizableSkill`, and `validateUnitExecutionGate`), `.claude/hooks/tests/test-parallel-execution-mandate.ts` (new catalog/input helpers and changed or new test callbacks), `.claude/hooks/tests/test-batch-prep-enforcement.ts` (new temp-blueprint writer and state-inference test callback), `.claude/hooks/checksums.json` (three issue-owned generated hash entries), and the changed contract sections in `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/parallel.md`, and `.claude/workflow/orchestrator/handoff-schema.md`. The change creates no new file, export, package dependency, production parser, or production catalog dependency; tests depend on the existing phase parser and subroutine registry readers.

Measurement used an ephemeral TypeScript-compiler AST script over `git diff -U0` to identify changed function-like nodes and count McCabe decision points, maximum lexical control-flow nesting, physical body lines, and declared parameters under `advisory-quality-standards.md`; the script was removed after measurement. `dispatchCarriesUnitEvidence` measured cyclomatic 4, nesting 0, 6 body lines, and 3 parameters. Other modified production functions measured: `validateUnitExecutionEntries` 20 / 3 / 63 / 10; `validateNonParallelizableSkill` 4 / 1 / 16 / 2; and `validateUnitExecutionGate` 9 / 1 / 27 / 1. New named test helpers measured at or below cyclomatic 8, nesting 1, 36 body lines, and 3 parameters; the catalog test callback measured 16 / 3 / 92 / 0, the blueprint callback 6 / 3 / 34 / 0, and all other changed test callbacks measured at or below 5 / 0 / 43 / 0.

- AQ-COMPLEXITY-01 — high — Complexity — `validateUnitExecutionEntries` measured cyclomatic 20 versus the above-15 advisory band (McCabe/NIST), compared with 19 before this patch; the one added branch is the plan-required closed mandate boundary, and the smallest remedy would split the existing fired-path loop, which conflicts with the plan's narrow-diff preservation constraint and is not promoted.
- AQ-COMPLEXITY-02 — high — Complexity — the bounded catalog test callback measured cyclomatic 16 versus the above-15 advisory band; the smallest remedy would extract its sweep and drift-guard stages, but the plan requires one inventory reused across the bounded assertions and this advisory is not promoted.
- AQ-SIZE-01 — low — Function size — `validateUnitExecutionEntries` measured 63 body lines versus 50, compared with 60 before this patch, and the catalog test callback measured 92 versus 50; the smallest remedies are the same out-of-scope production split and test-stage extraction named above.
- AQ-SIGNATURE-01 — medium — Signature width — `validateUnitExecutionEntries` measured 10 parameters versus 3, compared with 9 before this patch; the synthesized plan explicitly requires threading `workItems` through the private positional surface rather than refactoring the fired path.
- AQ-CHURN-01 — medium — Churn and clones — `dispatchCarriesUnitEvidence` has one call site, but the synthesized plan explicitly preserves it as the named closed policy boundary; no other single-use production abstraction or information-free comment was added.
- AQ-COGNITIVE-01 — not measured — Readability — no compatible Sonar cognitive-complexity analyzer is installed, and cyclomatic complexity was not substituted; the smallest optional analyzer is `eslint-plugin-sonarjs` without adding it solely for this issue.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume was not produced by installed tooling, so the Visual Studio rebased Maintainability Index was not fabricated; a compatible Halstead/MI analyzer is the smallest optional measurement path.
- AQ-NESTING-01 — no exceedance — Nesting — the maximum measured changed-function nesting was 3 versus the threshold of 4.
- AQ-DRY-01 — not measured — DRY and elegance — changed-line duplicate density was not produced because no compatible clone-density analyzer is installed; manual diff inspection found no qualifying 100-token/10-line clone family, re-inlined single-source constant, or duplicate target/frontmatter parser, and the smallest optional numeric path is `jscpd` without adding it solely for this issue. The catalog is enumerated once and existing `parseBlueprintPhases`, `loadSubroutineInputs`, and `resolveSubroutinePath` are reused.
- AQ-DEAD-CODE-01 — no exceedance — Dead code — all new imports and helpers are exercised by the focused fixture, no export or dependency was added, and direct fixture execution compiles the changed test surfaces; repository-wide typecheck remains blocked only by four pre-existing `issues/.scripts/` errors outside this diff.
- AQ-AGENT-MARKDOWN-01 — no exceedance — Agent Markdown consistency — the modified contract sections preserve their existing anchors, heading levels, identifiers, field names, and override fields; the parallel runbook now scopes refusal to unit-evidence dispatches, states that mixed `unit_execution` plus `parallel_mode: internal` declarations are blocked before either lane runs, the override example carries `work.items`, and `bun run contracts:verify` exited 0 with only unrelated pre-existing backlink-portfolio warnings.
- AQ-AGENT-MARKDOWN-02 — low — Reference navigation — the modified files measure 182, 662, and 789 lines and had no short contents section before this patch; this pre-existing over-100-line navigation debt was not created or structurally worsened by the local contract corrections, and the smallest remedy is a separate whole-document contents pass rather than expanding this behavioral fix.
- AQ-SPEED-01 — low — Execution speed — the mandate fixture processed the bounded 96-entry inventory and completed 16/16 tests in 0.239 seconds via `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-execution-mandate.ts`; no timing budget exists, inventory discovery is hoisted once, and the loop scan found no unbounded nested recomputation.

Verification context: the focused mandate fixture passed 16/16, the batch-prep fixture passed 26/26, the phase-flow regression fixture passed 7/7, `contracts:verify` passed, direct SHA-256 comparison passed for all three issue-owned checksum entries, and `git diff --check` passed. The complete final diff is exactly seven files with no `.claude/schemas/`, production `.claude/skills/`, shipped blueprint, package, or lockfile changes. `hooks:typecheck` and `hooks:verify` each reproduced exactly the amended four-diagnostic TypeScript baseline, and `hooks:selftest` reproduced exactly the amended configured-script-resolution baseline; all six baseline owners are unchanged from the issue worktree's `HEAD`, so each non-zero full command is recorded as `baseline failure reproduced`. No package or lockfile changed for measurement.

## Review Addendum

### Review - A

- Last review date: 2026-08-07
- Checked by slot: A
- Checker LLM: claude-opus-5[1m] (session-reported model identifier)
- Addendum authored by: A
- Issue state: D-merge
- Merge readiness: merge-ready, advanced to D-merge
- Summary: Re-check of the unchanged seven-file patch at `a88ab719`. I re-ran the full W7 sequence: the three focused fixtures exit 0 (16/16, 26/26, 7/7), `contracts:verify` exits 0, the three full commands reproduce exactly the permitted baselines against six unchanged owners, and all three issue-owned SHA-256 entries match. The completion-record repair is truthful and every Review - A fix item is closed.

#### Fix Checklist

- [x] Bring the W2/W3/W6/W7 completion record in line with the post-amendment verification outcome. Eight checklist items are still unchecked (`W2` items 1, 3, 6; `W3` item 8; `W6` item 3; `W7` items 4, 5, 6) even though each is satisfied, so the plan asserts on its face that implementation and verification are incomplete. This contradicts `## Done Means` and acceptance criterion 9.
  - [x] Check `W2` items 1, 3, and 6. Re-verified: `dispatchCarriesUnitEvidence` is present immediately before `validateUnitExecutionEntries` and reads only `handoffInputs`, `workItems`, and `entries`; `workItems` is threaded from both `validateNonParallelizableSkill` and `validateUnitExecutionGate`; and the validator diff leaves `validateInternalParallelSkill`, `validateBatchedParallelSkill`, the all-batch short-circuit, mixed-mode refusal, `missing-batch-infrastructure`, and `validateParallelWorkItems` untouched (`.claude/hooks/validation/validate-parallel-execution.ts`, 19 changed lines).
  - [x] Check `W3` item 8. `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-with-phase-flow.ts` exits 0 when run directly.
  - [x] Check `W6` item 3. The `### Quality Self-Check` already covers unused imports/helpers, duplicated parsing, clone families, nesting, comments, and Agent Markdown consistency; only its dependent full-command clause was outstanding.
  - [x] Check `W7` items 4, 5, and 6 and record each as `baseline failure reproduced`, the label the `## Decision` amendment clause and the `W7` preamble require. Re-run evidence: `hooks:typecheck` exits 2 with exactly the four listed `issues/.scripts/` diagnostics and no fifth; `hooks:selftest` exits 1 with `33 passed, 1 failed`, the single failure being `.claude/settings.json (configured-script-resolution): Unresolvable configured command: bun`; `hooks:verify` exits 2 at its typecheck stage reproducing the same four diagnostics. `git --no-pager diff --quiet HEAD -- <six baseline-owning paths>` exits 0.
  - [x] Update the closing `Verification context:` paragraph so it states the amendment outcome (`baseline failure reproduced` against unchanged owners) rather than the pre-amendment wording that the three commands are "blocked".

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — high — Complexity — `validateUnitExecutionEntries` measures cyclomatic 20 versus the above-15 advisory band (McCabe/NIST), one branch above its pre-change 19; the smallest remedy is splitting the fired-path admission loop, which the plan's narrow-diff preservation constraint excludes. Confirmed, not promoted.
- AQ-COMPLEXITY-02 — high — Complexity — the catalog test callback measures cyclomatic 16 versus the above-15 band; the smallest remedy is extracting its sweep, representative-partition, and key-drift stages, which conflicts with the plan's single-enumeration requirement. Confirmed, not promoted.
- AQ-SIZE-01 — low — Function size — `validateUnitExecutionEntries` measures 63 body lines and the catalog callback 92 versus the 50-line threshold; same out-of-scope remedies as AQ-COMPLEXITY-01 and AQ-COMPLEXITY-02.
- AQ-SIGNATURE-01 — medium — Signature width — `validateUnitExecutionEntries` measures 10 parameters versus 3; the plan's Judge Synthesis item 1 explicitly requires threading `workItems` through the existing positional surface instead of a `ValidateParallelParams` refactor.
- AQ-CHURN-01 — medium — Churn and clones — `dispatchCarriesUnitEvidence` has one call site; the plan's Judge Synthesis item 2 keeps it as the named closed mandate boundary. No other single-use production abstraction or information-free comment was introduced.
- AQ-COGNITIVE-01 — not measured — Readability — no compatible Sonar cognitive-complexity analyzer is installed and cyclomatic complexity was not substituted; the smallest optional path is `eslint-plugin-sonarjs`, not added solely for this issue.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume is not produced by installed tooling, so the rebased Maintainability Index was not fabricated.
- AQ-DRY-01 — not measured — DRY and elegance — no clone-density analyzer is installed; manual diff inspection found no qualifying 100-token/10-line clone family, and `parseBlueprintPhases`, `loadSubroutineInputs`, and `resolveSubroutinePath` are reused rather than reimplemented.
- AQ-NESTING-01 — no exceedance — Nesting — maximum changed-function nesting is 3 versus the threshold of 4.
- AQ-DEAD-CODE-01 — no exceedance — Dead code — every new import and helper in both fixtures is exercised; no export, dependency, or test-only production API was added.
- AQ-AGENT-MARKDOWN-01 — no exceedance — Agent Markdown consistency — the carve-out anchor, heading levels, block code, and override field names are preserved byte-for-byte where their contract is unchanged, and `bun run contracts:verify` exits 0.
- AQ-AGENT-MARKDOWN-02 — low — Reference navigation — the three modified contract documents remain over 100 lines with no contents section; pre-existing debt, not widened by this diff.
- AQ-SPEED-01 — low — Execution speed — the mandate fixture completes 16/16 tests over the bounded 96-entry inventory in well under a second; no timing budget exists, and catalog discovery is hoisted once per run.

### Review - B

- Last review date: 2026-08-07
- Checked by slot: B
- Checker LLM: gpt-5.6-sol (pair-bound current session)
- Addendum authored by: B
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Slot B rechecked commit `a88ab719` after repair and found no implementation defect. The W2/W3/W6/W7 completion record, all five Review A repair items, exact amended baselines, runtime, tests, docs, checksums, and D1-D12 are now complete.

#### Fix Checklist

- No required fix remains. Slot A's completion-record checklist and all sub-items are verified closed.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — high — Complexity — `validateUnitExecutionEntries` measured cyclomatic 20 versus the above-15 advisory band (McCabe/NIST), compared with 19 before the patch; the smallest remedy is splitting the fired-path loop, which conflicts with the plan's narrow-diff preservation constraint.
- AQ-COMPLEXITY-02 — high — Complexity — the bounded catalog test callback measured cyclomatic 16 versus the above-15 advisory band; the smallest remedy is extracting its sweep and drift-guard stages, an unpromoted test-only restructuring that would add elements to the required single-inventory fence.
- AQ-SIGNATURE-01 — medium — Signature width — `validateUnitExecutionEntries` measured 10 parameters versus 3, compared with 9 before the patch; the plan explicitly requires threading `workItems` through the existing private positional surface.
- AQ-CHURN-01 — medium — Churn and single-use abstractions — `dispatchCarriesUnitEvidence` has one call site; the plan explicitly retains it as the named closed mandate boundary, and no other single-use production abstraction or information-free comment was introduced.
- AQ-SIZE-01 — low — Function size — `validateUnitExecutionEntries` measured 63 body lines and the catalog callback 92 versus the 50-line threshold; the smallest remedies are the same unpromoted, scope-conflicting splits described above.
- AQ-AGENT-MARKDOWN-02 — low — Reference navigation — the modified contract files measure 182, 662, and 789 lines without short contents sections; this is pre-existing navigation debt not widened by the local paragraph replacements.
- AQ-SPEED-01 — low — Execution speed — the mandate fixture processed the bounded 96-entry inventory and passed 16/16 in 0.318 seconds in this review harness; no timing budget exists, inventory discovery is hoisted once, and no unbounded nested recomputation was found.
- AQ-COGNITIVE-01 — not measured — Readability — no compatible Sonar cognitive-complexity analyzer is installed and cyclomatic complexity was not substituted; the smallest optional path is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — installed tooling did not produce Halstead Volume, so the rebased Maintainability Index was not fabricated; a compatible TypeScript Halstead/MI reporter is the smallest optional path.
- AQ-DRY-01 — not measured — DRY and clones — no clone-density analyzer is installed, so changed-line duplicate density was not fabricated; manual inspection found no qualifying 100-token/10-line clone family, duplicate parser, or re-inlined single-source constant, and the smallest optional path is `jscpd`.
- AQ-NESTING-01 — no exceedance — Nesting — maximum measured changed-function nesting was 3 versus the threshold of 4; `dispatchCarriesUnitEvidence` measured 0 and the five-blueprint callback sampled at 3.
- AQ-DEAD-CODE-01 — no exceedance — Dead code — all new imports and helpers execute in focused fixtures, with no new export, dependency, test file, or test-only production API.
- AQ-AGENT-MARKDOWN-01 — no exceedance — Agent Markdown consistency — anchors, identifiers, block codes, field names, and override fields remain consistent with the runtime boundary; `contracts:verify` exited 0 with unrelated existing warnings.

## Addendum Log

- 2026-08-07 - Scaffolded during portable seed import.
- 2026-08-07 - Implementation round-2 classification resolved to not required: the remaining signature and fixture differences do not change observable dispatch policy. Slot B synthesized the implementation plan from both positions and rebuttals, chose the minimal call-surface patch, canonical blueprint parser, full-positive/partition-negative fence, and a real state-inference proof, and incorporated applicable advisory quality constraints.
- 2026-08-07 - Implementation execution self-check recorded the initial six-file patch, focused verification, advisory threshold evidence, and unrelated repository-wide gate blockers before independent QA; checksum repair made the final diff seven files.
- 2026-08-07 - Independent QA found correct runtime behavior but required the omitted hook checksum registry and stronger DRY/Agent-Markdown evidence; the plan was amended to include those repository contracts without absorbing unrelated checksum drift.
- 2026-08-07 - Follow-up QA confirmed the checksum and quality-evidence repairs, then identified and prompted correction of one remaining blanket onboarding sentence in the parallel runbook.
- 2026-08-07 - Slot B final focused QA re-read the complete seven-file diff, verified unit-evidence scoping, the mixed-control-plane block, the override `work.items` example, all three issue-owned SHA-256 entries, and focused 16/16, 26/26, and 7/7 fixtures. Patch review is ready; lifecycle advancement remains ineligible because the recorded W7 repository gates are still unchecked.
- 2026-08-07 - Slot A contract review (claude-opus-5[1m]): independently re-ran all six W7 commands in the issue worktree — three focused fixtures exit 0, `contracts:verify` exits 0, and `hooks:typecheck`/`hooks:selftest`/`hooks:verify` reproduce exactly the amended baselines with all six owning files unchanged; all three issue-owned SHA-256 entries match. The runtime, test, and contract-prose work satisfies D1-D12 and acceptance cases 1-9. One required fix: the plan's own W2/W3/W6/W7 completion record is stale and omits the mandated `baseline failure reproduced` labels. Advisory pass recorded 13 items, 3 not measured for lack of installed analyzers; issue advanced `C-ready -> C-fix`.
- 2026-08-07 - Block recovery amendment under `8aaf1d68-034d-4897-aa7b-f18f7f9666df`: the operator applied the `park-shape-unsatisfiable` bounded-baseline precedent. W7 now admits only the exact four-diagnostic TypeScript baseline and exact configured-command self-test baseline when all six owning files are unchanged; every issue-owned focused command remains a zero-exit gate, non-zero full commands must be reported as `baseline failure reproduced`, D1-D12 and patch scope are unchanged, and execution may resume only after a fresh slot A fidelity audit.
- 2026-08-07 - Slot B contract review (gpt-5.6-sol): no implementation defect found; focused fixtures, contract verification, exact amended baselines, checksums, scope boundaries, and D1-D12 all confirmed. Slot A's completion-record fix remains open, so C-fix holds. Advisory pass recorded 13 items with 3 measurement gaps.
- 2026-08-07 - Repair execution refreshed the stale W2/W3/W6/W7 completion record, recorded all three amended full-command outcomes as `baseline failure reproduced`, and retained the exact unchanged-owner evidence after rerunning the focused and repository verification sequence.
- 2026-08-07 - Slot A independent repair QA confirmed the completion-record repair is truthful and complete; all five Review - A fix items are verified and closed.
- 2026-08-07 - Slot A re-check (claude-opus-5[1m]): verdict merge-ready. Re-ran the whole W7 sequence against unchanged commit `a88ab719` — focused fixtures 16/16, 26/26, 7/7 and `contracts:verify` all exit 0; `hooks:typecheck` and `hooks:verify` exit 2 with exactly the four permitted diagnostics, `hooks:selftest` exits 1 with `33 passed, 1 failed` on the permitted configured-command failure, and all six baseline owners are unchanged; the three issue-owned checksum entries are the only registry changes and each matches its file. Advisory pass re-affirmed the same 13 items with no re-measurement needed (code diff byte-identical); 3 remain not measured for lack of installed analyzers. No required fix.
- 2026-08-07 - Slot B repair re-check (gpt-5.6-sol): no implementation or repair defect found; all required checklists are closed, focused fixtures and contract verification pass, exact amended baselines and checksums reproduce, and the review is merge-ready awaiting the peer verdict. Advisory pass recorded 13 items with 3 measurement gaps.
