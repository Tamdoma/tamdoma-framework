# Implementation Brief

Seed: `issues/open/park-shape-unsatisfiable.md`

Status: Synthesized and repaired after fidelity drift; a fresh implementation-plan fidelity audit is required before execution readiness.

Plan revision: 2026-08-07 synthesis 2.

## Inherited Intent Snapshot

**Requested change** — Remove the park step's unconsumed parked-candidate `mode: "blueprint"` requirement, document the real dispatch-admission rule, and lock `dispatch-valid ⇒ parkable` without weakening either park role or the blueprint continuity validator.

**Execution outcome sought** — A documentation-and-test patch in five existing files: the park skill validates only candidate parse/schema identity plus the invoking handoff's selected role; the dispatch contract matches live admission behavior; a sliced static assertion proves the prose repair; a 16-cell matrix locks the runtime containment invariant; and the reference index describes the changed responsibilities.

**Why this implementation matters now** — The current contracts can make a valid exact-target continuation impossible to park at a context boundary. The repair must land before a stricter worker follows the contradictory instruction literally and discards operator-directed work.

**Constraints and exclusions** — Preserve the `armed_gate` and `reentry_reference` authorization conditions; do not edit `validateBlueprintContinuity`, `predicateParkedHandoffRole`, any schema, or any orchestrator runbook; do not require hand-editing a handoff's `mode`; do not add a production parkability predicate, fallback, schema field, validator exemption, synthetic copy of the old clause, new file, or new dependency; do not merge sibling issue `output-declaration-unrepresentable` into this acceptance surface. Basis: D1-D10.

**Complexity posture** — Prefer the lowest net complexity change that satisfies the issue. Reuse the validator's injected effective-phase context, existing test harnesses, and hook-state facade instead of adding parallel fixture or production abstractions.

**Execution trigger** — Execute only after slot A records a fresh `faithful` fidelity verdict and lifecycle automation advances the issue to `I-ready`.

## Inputs Reviewed

- `planning/plan.md`, including active decisions D1-D10 and their preservation constraints.
- `implementation/a.md` and `implementation/b.md`, including both round-1 rebuttals.
- `issues/open/output-declaration-unrepresentable.md`, read in full during the implementation-position pass for collision analysis.
- The live grounding surfaces listed under `## Grounding Anchors`.
- `advisory-quality-standards.md`, applied below to the changed TypeScript tests and Agent Markdown contracts.

## Judge Synthesis

No real round-2 fork remains. Slot A withdrew its candidate-role wording and production-blueprint matrix mechanism after checking slot B's cited injected-context primitives. Both slots now agree on the observable result: a prose-only contract repair, unchanged production TypeScript, one sliced proof-of-fix assertion, and the full 16-cell runtime regression matrix.

The merged plan adopts slot B's injected synthetic phase and unregistered fixture skill because they isolate the matrix's declared dimensions from production manifests and mutable workspace state. It adopts slot A's hardening: guard the section slice, anchor the asserting item by its `$schema: "handoff-v1"` content rather than ordinal position, assert short distinctive non-consumption clauses instead of one exact paragraph, run the static test red before changing the skill, reset hook state before and after the matrix, and preserve the measured six-valid/two-rejected dispatch truth table.

Planning D1's phrase that the candidate must “carry” the selected role is sharpened against the live artifact model, not superseded: Step 0 obtains `handoff.inputs.parked_handoff_role` from the invoking handoff, Step 2 applies that selected role to the candidate's role-specific evidence, and the resume state persists the role. The parked candidate does not gain a new role field.

## Execution Resolutions

1. **Park validation wording** — Step 2 item 4 validates that the parked candidate parses as a JSON object and declares `$schema: "handoff-v1"`, then applies `handoff.inputs.parked_handoff_role` without inference. It does not say the candidate carries a park-role field. Basis: D1, D7.
2. **Boundary wording** — A short paragraph in Step 2 states that this step records a pointer and does not dispatch, and therefore must not assert, infer, or rewrite routing mode, target lists, or phase identity. Basis: D2, D3.
3. **Dispatch documentation** — `### Mode-Independent Dispatch` distinguishes post-admission worker execution from admission. Blueprint-mode exact targets must match the active phase declaration; undeclared exact follow-up targets use a direct handoff retaining `blueprint` and `phase`. Mandatory exact ordered execution remains unchanged. Basis: D4.
4. **Static proof** — The resume-state suite slices Step 2, proves the slice and both role-condition anchors exist, explicitly preserves the `reentry_reference` prohibition on `user_confirmation.proceed: false`, rejects a parked-candidate `mode: "blueprint"` requirement anywhere in the sliced section, keeps the narrower content-anchored check on the `$schema: "handoff-v1"` item, and checks short distinctive clauses for non-consumption. Basis: D5, D7, D8.
5. **Runtime matrix** — The subroutine-contract suite uses `createHandoffValidationContext(() => resolvedEffectivePhases(...))` with one typed synthetic phase and an unregistered fixture skill. Eight literal encodings crossed with two roles produce 16 labeled cells. Basis: D3, D6, D7.
6. **No fallback** — The complete matrix is required. A fixture problem blocks implementation for plan repair; it does not authorize a reduced matrix or locally reconstructed legality table. Basis: D6, D8.

## Concrete Target Surfaces

| Surface | Planned change | Preservation boundary |
|---|---|---|
| `.claude/skills/admin-create-resume-state/SKILL.md` | Rewrite Step 2 item 4 and add the non-consumption paragraph. | Items 5-7, Steps 3-4, halt codes, and `Keep mode: blueprint` remain byte-unchanged. |
| `.claude/workflow/skill-shape-contract.md` | Qualify admission versus worker execution and repair the blueprint follow-up row. | Mandatory exact ordered execution and Direct Mode no-target behavior remain unchanged. |
| `.claude/hooks/tests/test-resume-state-contract.ts` | Add the guarded, section-scoped and content-anchored Step 2 static assertion. | Existing resume-state and runbook tests remain unchanged. |
| `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` | Add the injected-context 16-cell dispatch/park matrix beside the continuity fixtures. | Existing real-blueprint continuity negatives remain unchanged. |
| `.claude/docs/reference-index.md` | Update the four existing rows for the skill, workflow contract, and two test suites. | Add no row and reword no unrelated entry. |

Read-only execution anchors: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/freshness-predicates.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/tests/harness/state-fixtures.ts`, `.claude/hooks/tests/harness/temp-project-root.ts`, `.claude/hooks/tests/test-fixture-consumer-state-isolation.ts`, `.claude/hooks/tests/test-handoff-schema-delta.ts`, and `package.json`.

## Dependencies And Collision Control

- Sibling `output-declaration-unrepresentable` may edit `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`, and `.claude/docs/reference-index.md`. This issue keeps the validator read-only, names its local matrix type/helper after the park-dispatch coordinates, and updates only its own index wording. The sibling's output-policy and log-only acceptance criteria are not imported. Basis: D4, D9.
- The matrix depends on the target suite's temp project root and late `require` ordering. Path-sensitive hook-state, freshness, validator, and path modules must load only after the fixture root has rebound the project/spec environment. Basis: D6, D7.
- The existing real-blueprint continuity tests remain the integration coverage for `readEffectivePhases`; the injected matrix supplements rather than replaces them. Basis: D4, D6.

## Ordered Execution Steps

### 1. Add the proof-of-fix test while the defect is still present

- [x] In `.claude/hooks/tests/test-resume-state-contract.ts`, slice from `### Step 2: Validate Parked Handoff` to `### Step 3: Write Resume State`, assert both boundaries resolve, and assert the slice contains the `armed_gate` condition plus the full `reentry_reference` condition, including its explicit prohibition on `user_confirmation.proceed: false`, before evaluating the repaired contract. Basis: D5, D7. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-resume-state-contract.ts` exits non-zero only on the new park-contract test while the old clause remains, and removing the reentry prohibition from the sliced source makes the named assertion fail.
- [x] Reject a parked-candidate `mode: "blueprint"` requirement anywhere in the sliced Step 2 section. Also locate the asserting numbered item by its `$schema: "handoff-v1"` content, not by item number, and retain the narrower item-scoped routing-mode check as an additional diagnostic. Basis: D5, D8. Verify: the same pre-repair command reports the existing requirement as the section-scoped negative-direction failure; moving or duplicating that requirement elsewhere inside Step 2 still fails, while the legitimate Step 4 workspace-state instruction remains outside the slice.
- [x] Assert short distinctive positive clauses covering both “does not dispatch” and the prohibition on asserting routing mode, target lists, and phase identity; do not pin one full paragraph byte-for-byte. Basis: D2, D5. Verify: the same pre-repair command reports the absent non-consumption language as the positive-direction failure.

### 2. Repair the park and dispatch prose

- [x] Rewrite only Step 2 item 4 in `.claude/skills/admin-create-resume-state/SKILL.md`: require JSON-object parse and `$schema: "handoff-v1"`, then apply `handoff.inputs.parked_handoff_role` without inference. Do not state or imply that the candidate owns a role field. Basis: D1, D7. Verify: `git --no-pager diff -- .claude/skills/admin-create-resume-state/SKILL.md` shows item 4 changed and items 5-7, Steps 3-4, and the halt table unchanged.
- [x] Add the Step 2 non-consumption paragraph after the role checks and before Step 3. It must say the step records a pointer, does not dispatch, and must not assert, infer, or rewrite routing mode, target lists, or phase identity. Basis: D2, D3. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-resume-state-contract.ts` exits zero.
- [x] Rewrite the blueprint follow-up row in `.claude/workflow/skill-shape-contract.md` and qualify only the opening/closing sentences made inaccurate by the live admission rule. Preserve the exact-target execution paragraph's meaning. Basis: D4. Verify: `git --no-pager diff -- .claude/workflow/skill-shape-contract.md` plus inspection against `validateBlueprintContinuity` shows the phase-declaration condition and direct-mode encoding without changing worker execution semantics.

### 3. Add the 16-cell containment matrix

- [ ] Extend the target suite's late `require` block to obtain `createHandoffValidationContext`, `predicateParkedHandoffRole`, `sha256Digest`, `resolvedEffectivePhases`, and the hook-state facade's `recordProvisionalSpawnAdmission`, `finalizeProvisionalSpawnAdmission`, and `resetState`; import only types statically. Basis: D6, D7. Verify: `bun run hooks:typecheck` exits zero and the diff shows no path-sensitive runtime import before `createTempProjectRoot`.
- [x] Define a typed literal eight-row table over `mode`, target state, phase-declaration state, expected dispatch validity, and expected continuity diagnostic; cross it with `armed_gate` and `reentry_reference` during execution to produce exactly 16 labeled cells. Basis: D3, D6, D7. Verify: source inspection counts eight encodings and two roles, and every failure message names all four coordinates.
- [x] For each encoding, construct one `ParsedPhase` whose `subroutines` field represents the declaration coordinate and inject `resolvedEffectivePhases` through `createHandoffValidationContext`. Use the same blueprint/phase identity in the handoff and injected result, an unregistered fixture skill, a valid envelope, and the declared target list verbatim when present. Basis: D4, D6. Verify: no matrix row depends on `writeBlueprintState`, a production skill manifest, or a production blueprint phase; every dispatch verdict comes from the real `validateHandoffSchema`.
- [x] Preserve this dispatch truth table: blueprint/no-target/no-declaration valid; blueprint/targets/no-declaration rejected with `handoff-subroutines-without-phase-controller`; blueprint/no-target/declaration rejected with `phase-subroutines-not-carried`; blueprint/targets/declaration valid; all four direct-mode encodings valid. Assert the literal expected verdict before `!dispatchable || parkable`. Basis: D3, D4, D6. Verify: the focused subroutine-contract command exits zero and no required positive row passes vacuously.
- [x] Write each candidate under the fixture root. For `armed_gate`, set `user_confirmation.proceed: false`. For `reentry_reference`, omit `user_confirmation`, use a unique coordinate-derived handoff ID, and finalize that ID through the hook-state facade before calling `predicateParkedHandoffRole` with a typed `ResumeStateFrontmatter`. Basis: D6, D7. Verify: no reentry cell contains `user_confirmation.proceed`, every dispatch-valid cell is park-ready, and the predicate is called for every cell.
- [x] Call `resetState()` immediately before and after the matrix and retain the suite's final fixture cleanup. Do not add a catch-all cleanup path or suppress ledger errors. Basis: D6, D7. Verify: the focused suite, `test-hooks-selftest-hermeticity.ts`, and `test-fixture-consumer-state-isolation.ts` all exit zero.
- [x] Leave the existing real-blueprint continuity tests unchanged. Basis: D4, D6. Verify: `git --no-pager diff -- .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` shows additive matrix coverage without edits to the existing `phase-subroutines-not-carried`, `handoff-subroutines-without-phase-controller`, or blueprint-mismatch tests.

### 4. Update the reference index and inspect scope

- [x] Update only the existing `.claude/docs/reference-index.md` rows for `admin-create-resume-state`, `skill-shape-contract.md`, `test-resume-state-contract.ts`, and `test-handoff-schema-subroutine-contracts.ts` so they name the repaired park boundary, admission semantics, static proof, and containment matrix. Basis: D9. Verify: `git --no-pager diff -- .claude/docs/reference-index.md` shows four row edits and no added row.
- [x] Confirm the final changed-file set is exactly the five target surfaces and that no sibling issue artifact, validator, schema, runbook, or generated JavaScript changed. Basis: D4, D7-D10. Verify: `git --no-pager diff --name-only` matches the target table after excluding lifecycle-owned issue artifacts.

### 5. Run verification and the advisory quality self-check

- [ ] Run the two focused suites, then `bun run hooks:typecheck`, then `bun run hooks:verify`; do not substitute a narrower command for the full gate. Basis: D5, D6, D10. Verify: every command under `## Verification Steps` exits zero.
- [x] Inventory every new or modified TypeScript function. Manually report cyclomatic complexity, maximum nesting, physical function lines, and parameter count against advisory limits 10, 4, 50, and 3; report cognitive complexity and Maintainability Index as `not measured` unless an already-installed compatible analyzer computes them. Add no dependency solely for measurement. Basis: D5, D6, D10. Verify: implementation QA evidence names the measured symbols, methods, values, thresholds, and any `AQ-` item.
- [x] Check the TypeScript diff for duplicate changed lines/clone families, unused exports, single-call-site abstractions, information-free comments, and unbounded or repeated hot-loop work. Keep the matrix fixed at 16 cells and reuse existing helpers/facades. Basis: D6, D8, D10. Verify: implementation QA evidence records each applicable Tier-1 dimension, including `not measured` or `not applicable to this diff` where required.
- [ ] Check the changed Agent Markdown for one H1, unskipped heading levels, preserved machine-parsed identifiers/paths/lifecycle text, no contradictory duplicated rule, and skill body length under 500 lines. Basis: D1-D4, D9, D10. Verify: `wc -l .claude/skills/admin-create-resume-state/SKILL.md` plus `bun run hooks:verify` and final diff inspection satisfy the Agent Markdown band.
- [x] Record focused-suite wall times and state that no numeric timing budget was declared; verify the matrix performs only the fixed 16-cell work with no unbounded loop. Basis: D6, D10. Verify: implementation QA evidence includes command, workload, wall time, budget status, and hot-loop result.

## Regression Sub-Checklists

### Park-role preservation

- [x] `armed_gate` still requires `user_confirmation.proceed: false`. Basis: D1, D7. Verify: focused resume-state suite exits zero and Step 2 item 5 is unchanged.
- [x] `reentry_reference` still requires finalized authorization and its prose still rejects explicit `proceed: false`. Basis: D1, D7. Verify: the focused resume-state suite's named static assertion fails if the explicit-`proceed: false` prohibition is removed, and Step 2 item 6 is unchanged in this patch.
- [x] `INVALID_HANDOFF` remains the role-condition failure code. Basis: D1, D7. Verify: halt-table diff is empty.

### Dispatch preservation

- [x] `validateBlueprintContinuity` and all files under `.claude/hooks/validation/` remain unmodified. Basis: D4, D8. Verify: `git --no-pager diff --name-only -- .claude/hooks/validation` is empty.
- [x] Existing real-blueprint omitted-target, unexpected-target, ordering, and blueprint-mismatch tests retain their current source and pass. Basis: D4, D6. Verify: focused subroutine-contract suite exits zero and targeted diff inspection shows no edits to those tests.
- [ ] Non-empty admitted `handoff.subroutines` remains mandatory exact ordered execution. Basis: D4. Verify: the governing paragraph in `skill-shape-contract.md` is unchanged in meaning and `bun run hooks:verify` exits zero.

### Artifact and scope preservation

- [x] `.claude/schemas/resume-state.schema.yaml`, Step 3, Step 4, and both orchestrator runbooks remain unchanged. Basis: D1, D2, D7, D8. Verify: `git --no-pager diff --name-only` contains none of those paths.
- [x] No production primitive, schema value, fallback, dependency, new file, or new reference-index row is introduced. Basis: D8, D9. Verify: final diff and package manifest inspection show none.

## Advisory Quality Constraints

- **TypeScript tests** — New or modified functions target cyclomatic complexity ≤10, cognitive complexity ≤15 when measured, nesting ≤4, body length ≤50 lines, and ≤3 parameters. Prefer typed literal data and simple iteration over branch-heavy builders. Report rather than fabricate unavailable metrics.
- **DRY and dead code** — Reuse `createHandoffValidationContext`, `resolvedEffectivePhases`, `predicateParkedHandoffRole`, and the hook-state facade. Add no unused export, dependency, duplicate legality table, or single-use abstraction without a named need.
- **Execution speed** — The matrix is bounded to 16 cells. Record focused-suite wall time and inspect for repeated I/O or pure computation that can be hoisted; no numeric timing budget is declared.
- **Agent Markdown** — Keep one H1, preserve heading order and machine-parsed literals, keep the skill under 500 lines, and avoid duplicating admission details outside the authoritative section.
- **Precedence** — Any advisory measurement that also proves a regression, missed Basis/Verify item, or unjustified complexity growth is blocking under this plan; otherwise retain its `AQ-` status unless the operator promotes it.

## Verification Steps

Run in order:

1. `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-resume-state-contract.ts`
2. `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`
3. `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-hooks-selftest-hermeticity.ts`
4. `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-fixture-consumer-state-isolation.ts`
5. `bun run hooks:typecheck`
6. `bun run hooks:verify`
7. `git --no-pager diff --check`
8. `git --no-pager diff --name-only`

The pre-repair red run in Ordered Execution Step 1 is expected to exit non-zero and is recorded as proof that D5's assertion detects the live defect. Every command in this final verification sequence must exit zero.

## Rollout And Cleanup

- No migration, runtime rollout, install-tree deployment, or schema synchronization is required. Basis: D8, D10.
- Remove no fixture or state manually outside the suite's existing temp-root cleanup; the matrix resets only its fixture-local hook state. Basis: D6, D7.
- Leave no scratch mutation used for the red/green proof. Basis: D5, D8. Verify: final diff contains only the five target surfaces plus lifecycle-owned issue artifacts.

## Acceptance Criteria

1. Step 2 no longer requires or infers parked-candidate blueprint mode and applies the selected role from `handoff.inputs.parked_handoff_role` without inventing a candidate role field. Basis: D1.
2. Step 2 explicitly says it records a pointer without dispatching and must not assert, infer, or rewrite routing mode, target lists, or phase identity. Basis: D2, D3.
3. `skill-shape-contract.md` describes blueprint admission accurately while preserving mandatory exact ordered execution after admission. Basis: D4.
4. The guarded static test fails when the non-consumption clauses disappear or a parked-candidate `mode: "blueprint"` requirement appears anywhere in the sliced Step 2 section; it retains the content-anchored `$schema` item check as an additional diagnostic and ignores the legitimate Step 4 workspace-state mode instruction. Basis: D5, D8.
5. The matrix contains exactly 16 labeled cells, asserts the six-valid/two-rejected dispatch truth table before the implication, and proves every dispatch-valid encoding park-ready under both legal roles through the real validator and role predicate. Basis: D3, D6, D7.
6. Legal reentry cells omit `user_confirmation`; armed cells use `proceed: false`; finalized authorization is fixture-local and reset after the matrix; and the static Step 2 assertion fails if the `reentry_reference` prohibition on explicit `user_confirmation.proceed: false` is removed. Basis: D7.
7. Existing production validator, freshness predicate, schemas, authorization conditions, runbooks, and real-blueprint continuity tests are unchanged. Basis: D4, D7, D8.
8. Exactly four existing reference-index rows are current and no new row is added. Basis: D9.
9. Advisory quality evidence is complete for changed TypeScript and Agent Markdown surfaces without installing measurement-only dependencies. Basis: D10.
10. Both focused suites, hermeticity checks, typecheck, and `bun run hooks:verify` pass. Basis: D10.

## Done Means

The park skill constrains only candidate identity and the externally selected role evidence it consumes; the workflow contract matches live admission behavior; the section-scoped static assertion proves the prose fix and preserves the stricter reentry prohibition; the injected 16-cell matrix locks `dispatch-valid ⇒ parkable` without production-fixture noise; both authorization guards and all dispatch-side code remain unchanged; index rows are current; advisory evidence is recorded; and every final verification command exits zero.

### Quality Self-Check

Changed-file inventory and method: `git --no-pager diff --name-only`, `git --no-pager diff --stat`, targeted source inspection, manual decision-point counts, `wc -l`, heading scans, and focused test wall times covered the five planned framework surfaces plus this implementation-plan evidence block. The change adds no file, export, dependency, production function, schema value, or clone/dependency relationship.

- AQ-COMPLEXITY-01 — low — Complexity, nesting, function size, and signature width — manual measurement of the new TypeScript functions found `runParkDispatchCell` at cyclomatic 7 (three conditional object expressions, two `if` branches, and one short-circuit implication), nesting 1, 45 physical lines, and 2 parameters; the matrix test callback at cyclomatic 3, nesting 2, 7 lines, and 0 parameters; the resume-contract test callback at cyclomatic 1, nesting 0, 21 lines, and 0 parameters; `mentionsBlueprintMode` at cyclomatic 2, nesting 0, 4 lines, and 1 parameter; the one-line `find` predicate at cyclomatic 2 with 1 parameter; and the one-line injected effective-phase resolver at cyclomatic 1 with 0 parameters. All are within thresholds 10, 4, 50, and 3 (McCabe/NIST and the advisory standards); no remedy is required.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no installed compatible Sonar cognitive-complexity analyzer is configured; the smallest optional analyzer is `eslint-plugin-sonarjs`. Manual control-flow inspection found no nesting above 2.
- AQ-MAINTAINABILITY-01 — low — Maintainability Index — not measured because Halstead Volume was not computed and no installed analyzer supplies the Visual Studio rebased inputs; the smallest optional analyzer is a TypeScript Halstead/MI reporter. No line-count proxy was substituted.
- AQ-DRY-01 — low — DRY and clones — manual changed-line inspection found zero clone families meeting 100 tokens and 10 lines and zero re-inlined single-source constants; duplicate-line density was not mechanically measured because `jscpd` is not installed. The smallest optional analyzer is `jscpd`.
- AQ-DEAD-CODE-01 — low — Dead code and churn — targeted reference counts found every new type, constant, and helper consumed, with no new export, file, dependency, dead state, information-free comment, or copied block. The table and helper are issue-specific and execute across all 16 cells; no remedy is required.
- AQ-ELEGANCE-01 — low — Elegance — focused tests pass, intent is carried by one literal eight-row table and one cell executor, validator and role-predicate logic are reused rather than reconstructed, and no production element was added. No Ousterhout red flag or Beck simple-design violation was found.
- AQ-PERFORMANCE-01 — low — Execution speed — no numeric timing budget was declared. The resume-state suite completed in 2.242 seconds and the 78-case subroutine-contract suite in 3.606 seconds; the new matrix performs a fixed eight encodings × two roles with no unbounded loop or repeated pure computation requiring hoisting.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — `wc -l` measured `admin-create-resume-state/SKILL.md` at 138 lines, below the 500-line skill-body band, and `skill-shape-contract.md` at 178 lines as a workflow reference. The skill and contract each retain one H1 and unskipped headings; the contract remains above the approximately 100-line reference band without a short contents list, a pre-existing advisory condition whose smallest optional remedy is a compact contents list. `reference-index.md` is 729 lines with an existing contents list, and its four edited rows preserve row shape, identifiers, paths, and section organization. No contradictory duplicate rule was found.
- AQ-VERIFICATION-01 — high — Verification — both focused suites, hook self-test hermeticity, and fixture-consumer isolation pass, but `bun run hooks:typecheck` and therefore `bun run hooks:verify` stop on four unchanged `issues/.scripts/lifecycle/**` compiler errors: ES2020 `replaceAll`, CommonJS `import.meta` in two files, and the unsupported `LoadOptions.maxAliases` property. Those files are outside this issue's five-file contract and unchanged by this work; the smallest remedy is a separate implementation-plan repair or dependency/configuration fix for the lifecycle TypeScript baseline before this issue can satisfy its full gate.

## Review Addendum

### Review - qa

- Last review date: 2026-08-07
- Reviewer: mandatory independent QA
- Verdict: repaired implementation findings are closed; the unrelated mandatory full gate remains open, so this issue is not ready for `C-ready`
- Checklist bookkeeping: the repaired static-proof items and TypeScript inventory are checked above; the late-require/typecheck item, full-gate item, Agent Markdown/full-verify item, and exact-execution/full-verify regression item remain unchecked.

#### Findings

1. **Closed — the sliced static proof now enforces the full non-consumption contract.** The test asserts `must not assert, infer, or rewrite`, lowercases each Step 2 line and detects independent `blueprint` and `mode` mentions before the narrower item assertions. The green suite passed 53/53; prohibition reversal, equivalent wording, the pre-repair item-4 clause, and reentry explicit-false removal each failed only `parking skill validates identity and role without consuming dispatch shape` at 52/53. The source was restored byte-for-byte and no scratch artifact remains.
2. **High — the mandatory full gate remains red.** Follow-up QA reproduced the same four unchanged `issues/.scripts/lifecycle/**` compiler errors in `bun run hooks:typecheck`; `bun run hooks:verify` stops at the same gate. The errors are outside this issue's five-file scope, but the plan explicitly requires both commands to exit zero, so the full-gate checklist and dependent regression items remain unchecked. Do not repair that unrelated baseline in this issue; resolve it separately or formally amend the implementation contract before advancing.
3. **Closed — AQ-COMPLEXITY-01 and AQ-AGENT-MARKDOWN-01 are reproducible and complete.** Manual source-span and decision-point recount reproduced 7/1/45/2 for `runParkDispatchCell`, 3/2/7/0 for the matrix callback, 1/0/21/0 for the resume callback, 2/0/4/1 for `mentionsBlueprintMode`, 2/0/one-line/1 for the `find` predicate, and 1/0/one-line/0 for the injected resolver. Agent Markdown classification is 138 lines for the skill body, 178 for the workflow reference without a contents list, and 729 for the reference index with a contents list.

#### Fix Checklist

- [x] Harden the Step 2 static proof against both reproduced passing mutants and make its section-scoped negative independently observable.
  - [x] Assert the `must not assert, infer, or rewrite` prohibition as a distinctive positive clause.
  - [x] Reject semantically equivalent parked-candidate blueprint-mode requirements, not only same-line `mode:` plus `blueprint` syntax.
  - [x] Re-run the green suite and scratch mutations for prohibition reversal, equivalent blueprint-mode wording, the old pre-repair clause, and reentry explicit-false removal.
- [x] Refresh the one existing Quality Self-Check with corrected measurements and the omitted resolver callback.
- [ ] Keep the mandatory full-gate items unchecked until `bun run hooks:typecheck` and `bun run hooks:verify` both exit zero under the active plan.

## Grounding Anchors

- `.claude/docs/reference-index.md` — configured lookup map; relevant skill, workflow, and test rows were spot-checked against live surfaces.
- `.claude/docs/llm-context.md` — vocabulary for Workspace Resume State, blueprint phases, skills, subroutines, and config-grounded issue work.
- `.claude/docs/framework-overview.md` — vocabulary for session-boundary continuity and hermetic hook-test execution.
- `.claude/skills/admin-create-resume-state/SKILL.md` — live park contract, invoking role input, candidate validation, unchanged role checks, and workspace-state mode instruction.
- `.claude/workflow/skill-shape-contract.md` — live mode-independent execution wording and blueprint follow-up row targeted by D4.
- `.claude/schemas/resume-state.schema.yaml` — persisted `parked_handoff_role` belongs to resume state, not the parked candidate.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live injected validation context and blueprint continuity truth table.
- `.claude/hooks/validation/freshness-predicates.ts` — live role predicate and `ResumeStateFrontmatter` type.
- `.claude/hooks/infrastructure/hook-state.ts` — aggregate reset and finalized-admission facade for reentry cells.
- `.claude/hooks/infrastructure/phase-actor.ts` — typed `ParsedPhase.subroutines` declaration coordinate.
- `.claude/hooks/tests/harness/state-fixtures.ts` — existing `resolvedEffectivePhases` fixture helper.
- `.claude/hooks/tests/harness/temp-project-root.ts` — project/spec rebinding and cleanup boundary.
- `.claude/hooks/tests/test-fixture-consumer-state-isolation.ts` — precedent proving injected phase resolution is independent of consumer workspace state.
- `.claude/hooks/tests/test-handoff-schema-delta.ts` — precedent for a valid unregistered fixture skill under injected context.
- `.claude/hooks/tests/test-resume-state-contract.ts` — existing normative skill-source assertions and resume fixture helpers.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — target matrix home and unchanged real-blueprint continuity fixtures.
- `package.json` — verification graph showing both target suites under `hooks:selftest` and the full `hooks:verify` gate.

## Doc/Code Tensions

- `admin-create-resume-state/SKILL.md` Step 2 currently requires parked-candidate `mode: "blueprint"`, while `validateBlueprintContinuity` rejects blueprint mode with exact targets when the active phase declares none. The direct encoding remains dispatch-valid. Repaired by D1-D3 without changing validator code.
- `skill-shape-contract.md` says dispatch is mode-independent without distinguishing admission, while live blueprint admission compares exact targets with the active phase declaration. Repaired doc-side by D4.
- Planning D1 says the candidate “carries” the selected role, while the live skill obtains the role from `handoff.inputs.parked_handoff_role` and the resume-state schema persists it. This implementation brief sharpens D1 to apply the invoking role without adding a candidate field.
- Planning Workstream 1's bare-token verification contradicts D2's required routing-mode sentence. The implementation assertion instead rejects the parked-candidate requirement across the sliced Step 2 section, retains the `$schema` item check as an additional diagnostic, and asserts the required non-consumption clauses.
- Step 2's `reentry_reference` prose rejects explicit `proceed: false`, while `predicateParkedHandoffRole` checks only finalized authorization on that branch. Recorded but not repaired; legal matrix rows omit confirmation and the static assertion preserves the prose condition.

## Addendum Log

- 2026-08-07 — Scaffolded during portable seed import. No implementation content until planning approval.
- 2026-08-07 — Auto round-2 classification found no observable behavior or policy fork after slot A conceded the role-field and matrix-mechanism disagreements; no round 2 required.
- 2026-08-07 — Slot B synthesized implementation revision 1, adopting injected-context isolation, hardened static assertions, the measured matrix truth table, explicit advisory quality constraints, and no fallback.
- 2026-08-07 — Slot B repaired fidelity-audit attempt 1 drift in revision 2: restored D5's section-scoped negative assertion and D7's durable static assertion for the `reentry_reference` explicit-`proceed: false` prohibition; all other execution decisions remain unchanged.
- 2026-08-07 — Slot B re-synthesized revision 2 after fidelity repair, re-evaluated both implementation positions and rebuttals, aligned the target-surface and tension summaries with the repaired static-test scope, found no new fork, and routed the plan to a fresh fidelity audit.
- 2026-08-07 — Implementation pass completed the five planned framework surfaces and focused regression evidence; full typecheck/verify remains blocked by four unchanged lifecycle-script compiler errors recorded in AQ-VERIFICATION-01.
- 2026-08-07 — QA repair pass hardened the Step 2 static proof against prohibition reversal and equivalent blueprint-mode wording, reproduced all four mutation failures, and refreshed advisory measurements; the unrelated full-gate block remains.
