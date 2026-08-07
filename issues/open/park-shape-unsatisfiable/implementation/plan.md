# Implementation Brief

Seed: `issues/open/park-shape-unsatisfiable.md`

Status: Implementation re-synthesized against amended planning decision D10; a fresh slot A fidelity audit is required before execution.

Plan revision: 2026-08-07 re-synthesis 5.

## Inherited Intent Snapshot

**Requested change** — Remove the park step's unconsumed parked-candidate `mode: "blueprint"` requirement, document the real dispatch-admission rule, and lock `dispatch-valid ⇒ parkable` without weakening either park role or the blueprint continuity validator.

**Execution outcome sought** — A documentation-and-test patch in five existing files: the park skill validates only candidate parse/schema identity plus the invoking handoff's selected role; the dispatch contract matches live admission behavior; a sliced static assertion proves the prose repair; a 16-cell matrix locks the runtime containment invariant; and the reference index describes the changed responsibilities.

**Why this implementation matters now** — The current contracts can make a valid exact-target continuation impossible to park at a context boundary. The repair must land before a stricter worker follows the contradictory instruction literally and discards operator-directed work.

**Constraints and exclusions** — Preserve the `armed_gate` and `reentry_reference` authorization conditions; do not edit `validateBlueprintContinuity`, `predicateParkedHandoffRole`, any schema, or any orchestrator runbook; do not require hand-editing a handoff's `mode`; do not add a production parkability predicate, fallback, schema field, validator exemption, synthetic copy of the old clause, new file, or new dependency; do not merge sibling issue `output-declaration-unrepresentable` into this acceptance surface; do not expand this five-surface issue to repair unrelated lifecycle-script compiler defects. Basis: D1-D10.

**Complexity posture** — Prefer the lowest net complexity change that satisfies the issue. Reuse the validator's injected effective-phase context, existing test harnesses, and hook-state facade instead of adding parallel fixture or production abstractions.

**Execution trigger** — Execute only after slot A records a fresh `faithful` fidelity verdict. The issue is already `I-ready`, so the audit is routed by run status without a lifecycle rewind.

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

The planning amendment changes only D10's verification completion condition. The bounded baseline now has planning-side authority, every executable implementation item carrying it cites D10, and the full-gate reporting language matches planning acceptance criterion 9 and planning `## Done Means`. Decisions D1-D9, the five target surfaces, and the advisory quality constraints remain unchanged; no new implementation fork was introduced.

## Execution Resolutions

1. **Park validation wording** — Step 2 item 4 validates that the parked candidate parses as a JSON object and declares `$schema: "handoff-v1"`, then applies `handoff.inputs.parked_handoff_role` without inference. It does not say the candidate carries a park-role field. Basis: D1, D7.
2. **Boundary wording** — A short paragraph in Step 2 states that this step records a pointer and does not dispatch, and therefore must not assert, infer, or rewrite routing mode, target lists, or phase identity. Basis: D2, D3.
3. **Dispatch documentation** — `### Mode-Independent Dispatch` distinguishes post-admission worker execution from admission. Blueprint-mode exact targets must match the active phase declaration; undeclared exact follow-up targets use a direct handoff retaining `blueprint` and `phase`. Mandatory exact ordered execution remains unchanged. Basis: D4.
4. **Static proof** — The resume-state suite slices Step 2, proves the slice and both role-condition anchors exist, explicitly preserves the `reentry_reference` prohibition on `user_confirmation.proceed: false`, rejects a parked-candidate `mode: "blueprint"` requirement anywhere in the sliced section, keeps the narrower content-anchored check on the `$schema: "handoff-v1"` item, and checks short distinctive clauses for non-consumption. Basis: D5, D7, D8.
5. **Runtime matrix** — The subroutine-contract suite uses `createHandoffValidationContext(() => resolvedEffectivePhases(...))` with one typed synthetic phase and an unregistered fixture skill. Eight literal encodings crossed with two roles produce 16 labeled cells. Basis: D3, D6, D7.
6. **No fallback** — The complete matrix is required. A fixture problem blocks implementation for plan repair; it does not authorize a reduced matrix or locally reconstructed legality table. Basis: D6, D8.
7. **Bounded verification baseline** — The focused and hermeticity commands remain zero-exit gates. `bun run hooks:typecheck` and `bun run hooks:verify` must still be run, but the only permitted non-zero outcome is the exact four-diagnostic baseline in the four unchanged `issues/.scripts/lifecycle/` files listed under `## Verification Steps`. Any additional diagnostic, any change to one of those files, or any failure in an issue-focused command blocks completion. The implementation must report the full commands as baseline-failed rather than claiming they passed. This resolution does not import the unrelated lifecycle defects into this issue. Basis: D10.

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

- [x] Extend the target suite's late `require` block to obtain `createHandoffValidationContext`, `predicateParkedHandoffRole`, `sha256Digest`, `resolvedEffectivePhases`, and the hook-state facade's `recordProvisionalSpawnAdmission`, `finalizeProvisionalSpawnAdmission`, and `resetState`; import only types statically. Basis: D6, D7. Verify: `bun run hooks:typecheck` exits zero and the diff shows no path-sensitive runtime import before `createTempProjectRoot`.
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

- [x] Run the two focused suites, hermeticity checks, `bun run hooks:typecheck`, and `bun run hooks:verify`; do not substitute a narrower command for either full gate. Basis: D5, D6, D10. Verify: commands 1-4 under `## Verification Steps` exit zero; commands 5-6 either exit zero or reproduce only the bounded baseline below.
- [x] Before accepting that bounded baseline, prove all four reported files are unchanged from the issue worktree's `HEAD` and compare the command output against the exact file, location, and diagnostic-code set below. Any fifth diagnostic, changed diagnostic, issue-target diagnostic, or diff in a baseline file blocks completion. Basis: D10. Verify: `git diff --quiet HEAD -- issues/.scripts/lifecycle/artifact-registry-codec.ts issues/.scripts/lifecycle/cli/cli-self-test-contract.ts issues/.scripts/lifecycle/run-status-boundaries.ts issues/.scripts/lifecycle/run-status-concurrency-self-test.ts` exits zero.
- [x] Inventory every new or modified TypeScript function. Manually report cyclomatic complexity, maximum nesting, physical function lines, and parameter count against advisory limits 10, 4, 50, and 3; report cognitive complexity and Maintainability Index as `not measured` unless an already-installed compatible analyzer computes them. Add no dependency solely for measurement. Basis: D5, D6, D10. Verify: implementation QA evidence names the measured symbols, methods, values, thresholds, and any `AQ-` item.
- [x] Check the TypeScript diff for duplicate changed lines/clone families, unused exports, single-call-site abstractions, information-free comments, and unbounded or repeated hot-loop work. Keep the matrix fixed at 16 cells and reuse existing helpers/facades. Basis: D6, D8, D10. Verify: implementation QA evidence records each applicable Tier-1 dimension, including `not measured` or `not applicable to this diff` where required.
- [x] Check the changed Agent Markdown for one H1, unskipped heading levels, preserved machine-parsed identifiers/paths/lifecycle text, no contradictory duplicated rule, and skill body length under 500 lines. Basis: D1-D4, D9, D10. Verify: `wc -l .claude/skills/admin-create-resume-state/SKILL.md` plus `bun run hooks:verify` and final diff inspection satisfy the Agent Markdown band.
- [x] Record focused-suite wall times and state that no numeric timing budget was declared; verify the matrix performs only the fixed 16-cell work with no unbounded loop. Basis: D6, D10. Verify: implementation QA evidence includes command, workload, wall time, budget status, and hot-loop result.

## Regression Sub-Checklists

### Park-role preservation

- [x] `armed_gate` still requires `user_confirmation.proceed: false`. Basis: D1, D7. Verify: focused resume-state suite exits zero and Step 2 item 5 is unchanged.
- [x] `reentry_reference` still requires finalized authorization and its prose still rejects explicit `proceed: false`. Basis: D1, D7. Verify: the focused resume-state suite's named static assertion fails if the explicit-`proceed: false` prohibition is removed, and Step 2 item 6 is unchanged in this patch.
- [x] `INVALID_HANDOFF` remains the role-condition failure code. Basis: D1, D7. Verify: halt-table diff is empty.

### Dispatch preservation

- [x] `validateBlueprintContinuity` and all files under `.claude/hooks/validation/` remain unmodified. Basis: D4, D8. Verify: `git --no-pager diff --name-only -- .claude/hooks/validation` is empty.
- [x] Existing real-blueprint omitted-target, unexpected-target, ordering, and blueprint-mismatch tests retain their current source and pass. Basis: D4, D6. Verify: focused subroutine-contract suite exits zero and targeted diff inspection shows no edits to those tests.
- [x] Non-empty admitted `handoff.subroutines` remains mandatory exact ordered execution. Basis: D4. Verify: the governing paragraph in `skill-shape-contract.md` is unchanged in meaning and `bun run hooks:verify` exits zero.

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

The pre-repair red run in Ordered Execution Step 1 is expected to exit non-zero and is recorded as proof that D5's assertion detects the live defect. Commands 1-4 and 7-8 in the final sequence must exit zero.

Commands 5-6 must still be executed. They may exit non-zero only when their complete TypeScript diagnostic set is exactly:

- `issues/.scripts/lifecycle/artifact-registry-codec.ts(103,69): TS2550` — ES2020 does not expose `String.replaceAll`.
- `issues/.scripts/lifecycle/cli/cli-self-test-contract.ts(38,31): TS1343` — CommonJS does not allow `import.meta`.
- `issues/.scripts/lifecycle/run-status-boundaries.ts(275,42): TS2353` — installed `LoadOptions` does not declare `maxAliases`.
- `issues/.scripts/lifecycle/run-status-concurrency-self-test.ts(75,54): TS1343` — CommonJS does not allow `import.meta`.

The issue worktree must show no diff in those four files. Record commands 5-6 as `baseline failure reproduced`, including exit code 2 and the four diagnostics; never report them as passing. An exit-zero result is also acceptable. Any other non-zero result is blocking.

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
10. Both focused suites and hermeticity checks pass; typecheck and `bun run hooks:verify` either pass or reproduce only the exact unchanged four-diagnostic baseline, with no issue-target diagnostic and no diff in a baseline file. Basis: D10.

## Done Means

The park skill constrains only candidate identity and the externally selected role evidence it consumes; the workflow contract matches live admission behavior; the section-scoped static assertion proves the prose fix and preserves the stricter reentry prohibition; the injected 16-cell matrix locks `dispatch-valid ⇒ parkable` without production-fixture noise; both authorization guards and all dispatch-side code remain unchanged; index rows are current; advisory evidence is recorded; every issue-focused verification command exits zero; and each full gate either exits zero or honestly reproduces only the exact unchanged four-diagnostic lifecycle baseline.

### Quality Self-Check

Changed-file inventory and method: `git --no-pager diff --name-only`, `git --no-pager diff --stat`, targeted source inspection, manual decision-point counts, focused strict TypeScript checking, `wc -l`, heading scans, and recorded command wall times covered `.claude/skills/admin-create-resume-state/SKILL.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/hooks/tests/test-resume-state-contract.ts`, `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`, and `.claude/docs/reference-index.md`. The change adds no file, export, external dependency, production function, schema value, or clone family. The resume-state test adds a source-contract edge to the changed skill; the matrix adds test-only edges to the existing validator, freshness predicate, hook-state facade, `ParsedPhase` type, effective-phase fixture, and harness surfaces named by the plan.

- AQ-COMPLEXITY-01 — low — Complexity, nesting, function size, and signature width — manual McCabe decision-point and source-span measurement found `runParkDispatchCell` at cyclomatic 7, nesting 1, 45 physical lines, and 2 parameters; the matrix test callback at 3/2/7/0; the resume-contract test callback at 2/0/22/0 after conservatively counting its nullish fallback; `mentionsBlueprintMode` at 2/0/4/1; the one-line `find` predicate at cyclomatic 2 with 1 parameter; and the one-line injected effective-phase resolver at cyclomatic 1 with 0 parameters. All are within thresholds 10, 4, 50, and 3 from the advisory standards; no remedy is required.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no installed compatible Sonar cognitive-complexity analyzer is configured; the smallest optional analyzer is `eslint-plugin-sonarjs`. Manual control-flow inspection found no nesting above 2.
- AQ-MAINTAINABILITY-01 — low — Maintainability Index — not measured because Halstead Volume was not computed and no installed analyzer supplies the Visual Studio rebased inputs; the smallest optional analyzer is a TypeScript Halstead/MI reporter. No line-count proxy was substituted.
- AQ-DRY-01 — low — DRY and clones — manual changed-line inspection found no clone family meeting 100 tokens and 10 lines and no re-inlined single-source constant; duplicate-line density was not mechanically measured because `jscpd` is not installed. The smallest optional analyzer is `jscpd`.
- AQ-DEAD-CODE-01 — low — Dead code and churn — targeted reference inspection found every new type, constant, and helper consumed, with no new export, file, dependency, dead state, information-free comment, or copied block. The fixed table and helper execute across all 16 cells; no remedy is required.
- AQ-ELEGANCE-01 — low — Elegance — the implementation uses one literal eight-row table and one cell executor, reuses the real validator and role predicate instead of reconstructing legality, and adds no production primitive. No Ousterhout red flag or Beck simple-design violation was found; no remedy is required.
- AQ-PERFORMANCE-01 — low — Execution speed — no numeric timing budget was declared. Recorded wall times were 2.482 seconds for 53 resume-state cases, 4.283 seconds for 78 subroutine-contract cases, 0.560 seconds for 6 hermeticity cases, and 0.672 seconds for 3 fixture-isolation cases. The new matrix performs a fixed eight encodings × two roles with no unbounded loop or repeated pure computation requiring hoisting.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — `wc -l` measured `admin-create-resume-state/SKILL.md` at 138 lines, below the 500-line skill-body threshold, and `skill-shape-contract.md` at 178 lines as a workflow reference. Both retain one H1 and unskipped headings; machine-parsed identifiers, paths, role conditions, and lifecycle text are preserved. The workflow reference's pre-existing length above the approximately 100-line reference band is unchanged debt; the smallest optional remedy is a compact contents list outside this issue. The 729-line reference index retains its existing contents structure and exactly four row edits.
- AQ-TYPING-01 — low — Changed-test typing — `bunx tsc --noEmit --strict --target ES2020 --module commonjs --moduleResolution node --esModuleInterop --skipLibCheck --types bun .claude/hooks/tests/test-resume-state-contract.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` reports only the unchanged pre-existing TS2339 at subroutine-contract line 813. The changed authorization source and schema-item narrowing emit no diagnostic, meeting the threshold of zero changed-code diagnostics; no issue-local remedy remains.
- AQ-VERIFICATION-01 — low — Verification — after QA repairs, the four issue-focused suites exited zero with 53/53, 78/78, 6/6, and 3/3 cases, and deleting only the finalized-authorization clause made the named static contract test fail with exit 1 before byte-for-byte restoration. `bun run hooks:typecheck` and `bun run hooks:verify` each exited 2 with exactly the D10-permitted TS2550, TS1343, TS2353, and TS1343 diagnostics in the four unchanged lifecycle files; `git diff --quiet HEAD -- <four baseline files>` exited zero. The measured result meets the amended bounded-baseline threshold, so no issue-local remedy is required.

## Review Addendum

### Review - qa

- Review date: 2026-08-07
- Reviewer: mandatory independent QA pass
- Checker LLM: OpenAI API QA reviewer; exact model label unavailable in the session
- Verdict: merge-ready for implementation sign-off; no remaining required fixes
- Summary: All four mandatory QA findings are closed. The repaired five-surface implementation satisfies the plan, all 21 main items and all 8 regression items are verified, and no regression, overscope, duplication, naming drift, placement drift, or unresolved mandatory item remains.

#### Severity-Ordered Findings

1. **Closed — High — Typed matrix authorization source.** `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` now records `source: "confirmed-gate"`, which is a legal `SpawnAuthorizationSource`; reentry handoffs still omit `user_confirmation`, and the facade finalizes each coordinate-derived ID. The 78/78 suite passes, and focused strict TypeScript reports no changed-code diagnostic.
2. **Closed — Medium — Finalized-authorization static guard.** `.claude/hooks/tests/test-resume-state-contract.ts` now asserts the distinctive clause ``finalized `authorized_handoffs` record`` inside the guarded Step 2 slice. An isolated scratch mutation deleting only that clause made the named contract test fail with exit 1; the worktree source remained byte-unchanged.
3. **Closed — Medium — Bidirectional Blueprint continuity.** `.claude/workflow/skill-shape-contract.md` now requires an active Blueprint phase's exact non-empty declaration to be carried, permits omission only when the phase declares none, and routes undeclared exact targets through Direct Mode while retaining `blueprint` and `phase`. The unchanged post-admission exact ordered execution paragraph remains intact and matches `validateBlueprintContinuity`.
4. **Closed — Medium — Quality Self-Check typing and dependency evidence.** Schema-item narrowing uses `?? ''`; the refreshed inventory names the added internal test edges to validator, freshness, hook-state, parsed-phase, effective-phase fixture, and harness surfaces. The focused strict TypeScript command now reports only unchanged pre-existing TS2339 at subroutine-contract line 813 and no diagnostic in changed code.

#### Fix Checklist

- [x] Replace the unsupported matrix authorization source with a legal typed source and remove both changed-code focused TypeScript diagnostics.
- [x] Add and mutation-check the missing finalized-`authorized_handoffs` static anchor.
- [x] Repair the Blueprint follow-up row to describe bidirectional phase-target continuity.
- [x] Refresh the Quality Self-Check dependency inventory and changed-test type-check evidence after the fixes.

#### Checklist Bookkeeping

- Main implementation checklist: 21 of 21 items verified and checked. Isolated scratch-copy red proofs restored the old parked-candidate blueprint requirement and separately removed the reentry prohibition, finalized-authorization anchor, and non-consumption paragraph; each mutation failed only the named park-contract test with exit 1, while the worktree source remained untouched. The workflow row, legal reentry cells, and Agent Markdown checks are also complete.
- Regression sub-checklists: 8 of 8 items verified and checked against the actual worktree. The production validator, freshness predicate, schemas, runbooks, role prose, halt code, and existing real-blueprint continuity tests are unchanged.
- Changed-file inventory: raw worktree diff contains the five planned framework files plus the inert worktree copy of this implementation plan; there are no untracked files, new framework files, validator edits, schema edits, runbook edits, package edits, or generated JavaScript edits.
- Quality reproduction: all reported cyclomatic, nesting, physical-line, and parameter values were reproduced; sampled exact added-line duplication showed only syntax-only repeats and no 10-line clone family; all new symbols are consumed; the one static-call-site cell helper is justified by its repeated 16-cell execution. Cognitive complexity, Maintainability Index, and duplicate-line density remain legitimately not measured because compatible analyzer executables are absent from the active installation; no numeric timing budget exists. Heading scans reproduced one H1 and no skipped levels, and line counts reproduced 138/178/729.
- Verification reproduction: 53/53, 78/78, 6/6, and 3/3 passed with exits 0. Focused strict TypeScript exited 2 only for unchanged pre-existing TS2339 at subroutine-contract line 813, with zero changed-code diagnostics. `hooks:typecheck` and `hooks:verify` each exited 2 with exactly the D10-permitted four diagnostics; all four baseline files are unchanged; `git diff --check` exits zero; framework scope is exactly the five planned files. The D10 baseline is accepted and is not a finding.

### Review - B

- Last review date: 2026-08-07
- Checked by slot: B
- Checker LLM: OpenAI API reviewer; exact model label unavailable in the session
- Addendum authored by: B
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: No blocking findings. Commit `e9b36ddf` satisfies the five-surface implementation contract, preserves the named production boundaries, and reproduces every issue-owned verification gate plus only the exact D10-permitted full-gate baseline.

#### Fix Checklist

- [x] No required fixes; the implementation contract and regression checklist are fully verified.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-B01 — low — Complexity evidence — manual McCabe recount measured `runParkDispatchCell` at 7, the matrix callback at 3, `mentionsBlueprintMode` at 2, the `find` predicate at 2, the injected resolver at 1, and the resume-contract callback at 1 versus the threshold of 10. The Quality Self-Check conservatively reports the last callback as 2 by counting `??`, while the active standard explicitly excludes nullish coalescing; smallest remedy: correct that one evidence value to 1.
- AQ-READABILITY-B01 — low — Cognitive complexity — not measured because no compatible Sonar cognitive-complexity analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-B01 — low — Maintainability Index — not measured because Halstead Volume was not computed and no installed analyzer supplies the formula inputs; the smallest optional remedy is a TypeScript Halstead/MI reporter.
- AQ-DRY-B01 — low — Duplicate-line density — not mechanically measured because `jscpd` is absent; manual changed-line inspection found no 100-token/10-line clone family, re-inlined single-source constant, unused export, file, or dependency. The smallest optional analyzer is `jscpd`.
- AQ-PERFORMANCE-B01 — low — Execution speed — no numeric timing budget was declared. Reviewer runs measured 2.304 seconds for 53 resume-state cases, 4.582 seconds for 78 subroutine-contract cases, 0.168 seconds for 6 hermeticity cases, and 0.289 seconds for 3 isolation cases; the added matrix is a fixed 8 × 2 loop with no unbounded work. Smallest remedy: declare a focused-suite timing budget if one is operationally required.

### Review - A

- Last review date: 2026-08-07
- Checked by slot: A
- Checker LLM: claude-opus-5[1m] (Claude Code session model)
- Addendum authored by: A
- Issue state: C-ready
- Merge readiness: merge-ready, advanced to D-merge
- Summary: No blocking findings. Worktree commit `e9b36ddf` changes exactly the five planned surfaces, the static proof and 16-cell matrix are non-vacuous against the live validator and role predicate, and every issue-owned gate reproduced zero-exit with only the exact D10 baseline on the two full gates.

#### Fix Checklist

- [x] No required fixes; contract items, regression sub-checklists, and verification evidence all reproduce.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-AGENT-MARKDOWN-A01 — low — Agent Markdown — `.claude/workflow/skill-shape-contract.md` measures 178 lines with no table of contents, above the roughly 100-line reference band in the advisory standards; this is unchanged pre-existing debt that the two-line edit does not worsen. Smallest remedy: add a short contents list in a separate issue.
- AQ-PERFORMANCE-A01 — low — Execution speed — no numeric timing budget is declared for the hook suites. Reviewer-measured wall times were 2.290 s for 53 resume-state cases and 4.498 s for 78 subroutine-contract cases; the added matrix is a fixed eight-encoding × two-role loop with no unbounded or hoistable pure work. Smallest remedy: declare a focused-suite budget if one is operationally required.
- AQ-READABILITY-A01 — low — Cognitive complexity — not measured; no Sonar-compatible cognitive-complexity analyzer is installed (`node_modules` contains no `eslint-plugin-sonarjs`). Smallest optional analyzer: `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-A01 — low — Maintainability Index — not measured; Halstead Volume was not computed and no installed analyzer supplies the Visual Studio rebased inputs. Smallest optional remedy: a TypeScript Halstead/MI reporter.
- AQ-DRY-A01 — low — Duplicate-line density — not mechanically measured; `jscpd` is absent from the installation. Manual inspection of the added lines found no clone family meeting both 100 tokens and 10 lines and no re-inlined single-source constant. Smallest optional analyzer: `jscpd`.
- AQ-COMPLEXITY-A01 — low — Complexity evidence — independent manual McCabe recount reproduces `runParkDispatchCell` at cyclomatic 7, nesting 1, 45 physical lines (242-286), and 2 parameters; the matrix callback at 3/2/7/0; `mentionsBlueprintMode` at 2/0/4/1; the `find` predicate at 2 with 1 parameter; and the injected resolver at 1 with 0 parameters. No Tier-1 threshold (10/4/50/3) is exceeded. The one divergence from the Quality Self-Check is the resume-contract callback, measured 1 here because the advisory measurement rules exclude nullish coalescing, versus the conservatively reported 2; this matches slot B's AQ-COMPLEXITY-B01. Smallest remedy: correct that single evidence value.

Dead code and churn found no threshold exceedance: every new type, constant, helper, and late `require` binding is consumed, and the change adds no export, file, dependency, schema value, or information-free comment. Elegance found no Ousterhout red flag or Beck simple-design violation. Python, CSS, HTML/accessibility, and web-performance bands are not applicable to this diff, which touches only TypeScript tests and Agent Markdown.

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
- `tsconfig.hooks.json` — ES2020/CommonJS typecheck boundary that exposes the unrelated lifecycle-script baseline.
- `issues/.scripts/lifecycle.ts` — configured lifecycle command surface used to fresh-read phase and status and to resolve the attached block.
- `issues/.scripts/lifecycle/lifecycle-repository.ts` — block resolution invalidates implementation synthesis and routes the amended plan to fidelity audit without rewinding `state.yaml`.
- `issues/.scripts/lifecycle/run-status-blocks/run-status-block-operations.ts` — strict block-resolution input and implementation-plan-amendment record invalidation.
- `issues/.scripts/lifecycle/artifact-registry-codec.ts` — unchanged source of the baseline TS2550 diagnostic.
- `issues/.scripts/lifecycle/cli/cli-self-test-contract.ts` — unchanged source of one baseline TS1343 diagnostic.
- `issues/.scripts/lifecycle/run-status-boundaries.ts` — unchanged source of the baseline TS2353 diagnostic.
- `issues/.scripts/lifecycle/run-status-concurrency-self-test.ts` — unchanged source of the second baseline TS1343 diagnostic.
- `.claude/settings.json` — unchanged live hook configuration inspected during an exploratory downstream self-test run.
- `.claude/hooks/tests/test-hook-syntax.ts` — unchanged self-test surface whose configured-command parser does not accept the live SessionStart/Stop `command` plus `args` shape.

## Doc/Code Tensions

- `admin-create-resume-state/SKILL.md` Step 2 currently requires parked-candidate `mode: "blueprint"`, while `validateBlueprintContinuity` rejects blueprint mode with exact targets when the active phase declares none. The direct encoding remains dispatch-valid. Repaired by D1-D3 without changing validator code.
- `skill-shape-contract.md` says dispatch is mode-independent without distinguishing admission, while live blueprint admission compares exact targets with the active phase declaration. Repaired doc-side by D4.
- Planning D1 says the candidate “carries” the selected role, while the live skill obtains the role from `handoff.inputs.parked_handoff_role` and the resume-state schema persists it. This implementation brief sharpens D1 to apply the invoking role without adding a candidate field.
- Planning Workstream 1's bare-token verification contradicts D2's required routing-mode sentence. The implementation assertion instead rejects the parked-candidate requirement across the sliced Step 2 section, retains the `$schema` item check as an additional diagnostic, and asserts the required non-consumption clauses.
- Step 2's `reentry_reference` prose rejects explicit `proceed: false`, while `predicateParkedHandoffRole` checks only finalized authorization on that branch. Recorded but not repaired; legal matrix rows omit confirmation and the static assertion preserves the prose condition.
- The live ES2020/CommonJS typecheck boundary reports four diagnostics in unchanged lifecycle-script files outside this issue's five target surfaces. Amended planning decision D10 and this implementation brief now align on permitting only that exact baseline, keeping all issue-focused commands blocking, and forbidding a false full-gate pass claim.
- An exploratory direct `hooks:selftest` run reached unchanged `test-hook-syntax.ts` and rejected the unchanged SessionStart/Stop `command: "bun"` plus `args` entries in `.claude/settings.json`, because that test accepts only command strings containing a `$CLAUDE_PROJECT_DIR/...ts` path. This separate config/test mismatch is outside the block's four-diagnostic route and outside this issue's five target surfaces; it is recorded, not imported into the permitted baseline or repaired here.

## Addendum Log

- 2026-08-07 — Scaffolded during portable seed import. No implementation content until planning approval.
- 2026-08-07 — Auto round-2 classification found no observable behavior or policy fork after slot A conceded the role-field and matrix-mechanism disagreements; no round 2 required.
- 2026-08-07 — Slot B synthesized implementation revision 1, adopting injected-context isolation, hardened static assertions, the measured matrix truth table, explicit advisory quality constraints, and no fallback.
- 2026-08-07 — Slot B repaired fidelity-audit attempt 1 drift in revision 2: restored D5's section-scoped negative assertion and D7's durable static assertion for the `reentry_reference` explicit-`proceed: false` prohibition; all other execution decisions remain unchanged.
- 2026-08-07 — Slot B re-synthesized revision 2 after fidelity repair, re-evaluated both implementation positions and rebuttals, aligned the target-surface and tension summaries with the repaired static-test scope, found no new fork, and routed the plan to a fresh fidelity audit.
- 2026-08-07 — Slot B amended revision 3 to resolve block `b722b784-419a-4fa7-829f-0f3c32d4ce63`: focused issue gates remain zero-exit requirements, while full typecheck and hook verification may reproduce only the exact four-diagnostic baseline in unchanged out-of-scope lifecycle files; any additional failure remains blocking.
- 2026-08-07 — Fidelity audit attempt 3 found that revision 3 changed D10's completion condition without planning-side authority and added one reverse-join item without a `Basis:`. The operator selected the planning-amendment path over expanding this issue to repair unrelated lifecycle scripts. Slot B recorded the ownership hold and made no unauthorized planning edit; implementation repair resumes after slot A amends D10, planning acceptance criterion 9, and planning `## Done Means`.
- 2026-08-07 — Slot B completed fidelity repair 4 after slot A amended D10, planning acceptance criterion 9, and planning `## Done Means`: the bounded baseline now cites active decision D10 in the execution resolution, reverse-join checklist item, and implementation acceptance criterion; the repair is routed to slot B implementation re-synthesis, which refreshes the join before a fresh slot A fidelity audit.
- 2026-08-07 — Slot B completed implementation re-synthesis 5 after fidelity repair 4: both implementation positions and round-1 rebuttals were re-evaluated against amended planning D10, the forward and reverse joins were refreshed without changing D1-D9 or the target surfaces, no new fork remained, and the plan was routed to a fresh slot A fidelity audit.
- 2026-08-07 — Implementation execution resumed the existing managed-worktree patch after planning D10 was amended, re-ran all focused suites, reproduced only the exact unchanged four-diagnostic full-gate baseline, and refreshed the advisory quality evidence for independent QA.
- 2026-08-07 — Implementation repaired the mandatory QA findings by using a typed authorization source, adding a mutation-proven finalized-authorization anchor, stating bidirectional Blueprint continuity, and adding focused changed-test type evidence; all affected gates were rerun.
- 2026-08-07 — Mandatory independent QA recorded a required-fix verdict: 15/21 main items and 8/8 regression items verified; four open fixes cover typed reentry evidence, the finalized-authorization static anchor, bidirectional admission prose, and refreshed quality evidence.
- 2026-08-07 — Slot A (claude-opus-5[1m]) contract review: no blocking findings, merge-ready; 6 advisory items recorded; cognitive complexity, Maintainability Index, and duplicate-line density remain not measured because no compatible analyzer is installed, and no timing budget is declared.
- 2026-08-07 — Slot B review by OpenAI API reviewer found no blocking findings and recorded merge-ready awaiting peer verdict; five advisory items remain, with cognitive complexity, Maintainability Index, duplicate density, and a numeric timing budget not measured or undeclared.
