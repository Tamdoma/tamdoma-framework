# Planning Brief - unit-execution-mandate-overreach

## User Intent Snapshot

- **Requested change**: Stop the parallel-execution mandate from refusing dispatches that have no units to partition, so blueprint phases declared against `unit_execution` skills dispatch through their declared shape without `options.parallel_override`.
- **Outcome sought**: A capability declaration (`this skill can batch`) stops acting as a per-dispatch obligation (`this dispatch must batch`), while genuine per-item work stays strictly bound to the bounded-batch lane.
- **Why this matters now**: `options.parallel_override` requires `authorized_by`. When an override is the only route through routine phases of shipped first-party blueprints, an orchestrator must either fabricate an operator authorization that was never given or invent a meaningless token. An exceptional control invoked as a matter of course stops being a control.
- **Constraints and exclusions**:
  - Do not weaken the N-agents protection; bounded batching enforcement stays strict where units exist.
  - Do not resolve this by adding `parallel_mode: internal` to affected skills — the validator short-circuits all `unit_execution` enforcement under that flag, and the two are documented as mutually exclusive control planes.
  - Do not resolve it by hand-listing individual blueprint phases as exempt; that reproduces the contradiction one entry at a time.
  - The `parallel_mode: internal` branch and the `phases/whole-skill-default` rule are separate paths and must not change silently.
  - Sibling issues `output-declaration-unrepresentable` and `intra-phase-dependency-undispatchable` block other phases of the same blueprint through different contracts. Plan them together; do not merge them.
- **Decision trigger**: Planning is decided when the phase names (a) the enforcement boundary that replaces "skill declares batching" as the mandate's firing condition, (b) which non-batch partitions become legally dispatchable and by what author-controlled mechanism, (c) whether shipped blueprints and skill manifests are repaired in scope, and (d) what happens to `authorized_by`. All four are decided below.

## Scope

1. **Mandate firing condition** — `validate-parallel-execution.ts` promotes a skill-scope `unit_execution.batching` declaration into a per-dispatch obligation. Replaced by a per-dispatch unit-evidence predicate (D1, D2).
2. **Empty-subroutines branch** — an omitted/empty `handoff.subroutines` on a `unit_execution` skill returns to the documented delegation encoding when the dispatch carries no unit evidence, and remains a mandate violation when it does (D4, D5).
3. **Non-batch partition reachability** — no author-declared allowlist is added; reachability follows from the predicate not firing (D6).
4. **Contract-surface reconciliation** — `skill-shape-contract.md#parallel-execution-mandate-carve-out` and `parallel.md` move with the hook; `#omitted-target-local-planning` and the `handoff-schema.md` `subroutines` row become true again and are verified unchanged (D9).
5. **Regression fence** — a reachability sweep asserting every subroutine a skill ships is reachable under that skill's own declared mandate, paired with negative cases (D11).
6. **`authorized_by` semantics** — structural check unchanged; authority definition is a separate issue (D12).

## Non-Goals

- Changing the bounded-batching policy itself (`units_per_agent_per_round`, batch-input requirements, `unit_spec_path` requirement).
- Changing the `parallel_mode: internal` control plane or the `phases/whole-skill-default` rule for internal-parallel skills.
- Changing `validateParallelWorkItems` thresholds, its `parallel-unknown` notice, or the `parallel-required` block.
- Defining or enforcing what constitutes valid `authorized_by` authority.
- Solving the two sibling contract failures blocking other phases of `technical-seo-audit`.

## Deliverables

- A decided enforcement model for `unit_execution` dispatch, recorded as decisions D1-D12.
- The list of surfaces that change: hook, contract docs, runbook, tests. Skill manifests and blueprints are explicitly unchanged.
- Acceptance criteria expressed as concrete dispatch cases that must pass and must still fail.

## Inputs Reviewed

- `issues/open/unit-execution-mandate-overreach.md` (imported seed; `seed_path` in `state.yaml`)
- `.claude/hooks/validation/validate-parallel-execution.ts`
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`, `manifest-enforcement.ts`, `parallel-execution.ts`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/orchestrator/parallel.md`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` and the four website/landing-page blueprints
- The seven `unit_execution` skill manifests and their `subroutines/` trees
- `.claude/hooks/tests/test-parallel-execution-mandate.ts`, `test-batch-prep-enforcement.ts`, `test-parallel-with-phase-flow.ts`

## Findings

Carried from the seed and re-resolved against live surfaces during import, planning positions, and both rebuttal rounds:

- The allowed-partition set is closed by construction. `isBatchSubroutine` matches `batch/*`, `partition === 'units'` matches `units/*`, and `isAllowedPrepSubroutine` returns `false` for any path not starting with `prep/` — so `allowed_prep` can never admit a non-`prep` target (`.claude/hooks/validation/validate-parallel-execution.ts`).
- The empty-entries branch refuses every `unit_execution` skill regardless of `batching`, because the `hasBatching` guard is applied only to the per-entry partition check, not to the zero-entry refusal (`.claude/hooks/validation/validate-parallel-execution.ts`).
- **The blast radius is materially larger than the seed states.** All seven `unit_execution` skills declare `batching`. Counted across the seven skills: 96 subroutine files, of which 8 are `batch/*`, 16 are `units/*`, and 72 are non-batch. Ten of the 72 are listed in `allowed_prep` and pass today, so the currently unreachable set is 62, of which 8 are `phases/whole-skill-*`. The remainder are `validation/*`, `planning/*`, `finalize/*`, `build/*`, `research/*`, `targeted/*`, `analysis/*`, `extraction/*`, `structure/*`, `seo/*`, `conversion/*`, `checks/*`, `reporting/*`, `definition/*`, `patterns/*`.
- **Three of four `technical-seo-audit` phases are undispatchable, not two.** `seo-analysis` declares `validation/spider-findings-ingest` and `validation/spider-findings-triage`; partition `validation` is outside the allowed set, so it is refused on the partition branch just as `seo-spider-preflight` and `seo-spider-crawl` are refused on the empty-entries branch.
- Undispatchable phases in the other shipped blueprints, confirmed by reading their frontmatter: `wireframing` (no subroutines), `content-writing-prep` and `content-writing-execution` (no subroutines), `seo-planning` (`planning/*`), `seo-validation` (`validation/*`), `mockups-refine` (`phases/whole-skill-mockup-refine`) in `local-business-website`, `ecommerce-website`, and `national-brand-website`; `mockups` (`prep/variant-planner`, `validation/above-the-fold`, `validation/mobile-first`) and `mockups-refine` in `advertising-landing-page`.
- `test-audit-technical-seo` publishes a scope-to-subroutine mapping table (`setup` -> `phases/whole-skill-setup`, `crawl` -> `phases/whole-skill-crawl`, ...) that the mandate makes unusable from both directions: declaring the scope with no subroutines hits the empty branch, and declaring the mapped subroutine explicitly hits the partition branch.
- `handoff.work.items` is the envelope's declared enforcement inventory, extracted through a dedicated typed path and already read by `validateParallelWorkItems` (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`).
- `unit_spec_path` and `batch_assignments_path` are framework-reserved unit-lane keys, not open skill payload. `hasUnitSpecPath` reads `unit_spec_path`; `validateBatchInputs` requires `batch_assignments_path` in its fixed `requiredBatchInputs` list; `context-embed.ts` reads `unit_spec_path` to drive unit-spec embedding; `manifest-enforcement.ts` reads `batch_assignments_path` to detect batch execution.
- **The false-positive surface for those two keys is empty across the shipped catalog.** `unit_spec_path` appears in exactly twelve subroutine files, all under `write-content/subroutines/units/`. `batch_assignments_path` appears under `batch/*` on the batch-bearing skills plus three `prep/*` batch-assignment writers and the `_template` example; of those prep entries, `write-content/prep/init-manifest` is a listed `allowed_prep` target and the two `dev-build-astro` entries belong to a skill that is not one of the seven, so the gate never reaches them.
- `manifest_path` is not a reliable unit signal: nine of the ten shipped `allowed_prep` entries declare none of the three keys as inputs, `unit_execution` declares path *patterns* rather than a typed pattern-to-input-key mapping, and `manifest_path` appears in unrelated workflow contracts.
- `validateNonParallelizableSkill` calls the same entry validation with `parallelOverride` hardcoded to `null`, so a `unit_execution` skill without `parallelizable: true` has no escape at all. None of the seven is currently in that state, but the asymmetry is live in the code.
- `validateUnitExecutionEntries` has no mixed-selection concept. Entries are checked one at a time in a loop, and a mixed list is refused today only because the non-batch member trips `hasBatching && !allowedUnitExecutionPartition` — the same check this issue removes.
- `inferPhaseDefaultSubroutines` fills empty handoff entries from the active phase in `.spec/orchestrator/state.md`, so a blueprint phase's declared `subroutines` reach the mandate even when the spawning handoff omitted them.

## Judge Synthesis

Both slots independently reached the same diagnosis: the hook asks *what kind of skill is this?* when the harm it prevents — spawn amplification, one agent per unit where bounded batching would do — is a property of *what kind of dispatch is this?* A capability declaration cannot answer that question, and the framework already carries fields that can. Neither position needed a new manifest surface; both rejected one for the same durable reason, best stated by slot B: a second allowlist would be a duplicate authority over a subroutine catalog the framework already validates on disk through `validateSubroutineEntries` and `subroutineFileExists`.

Two forks survived round 1 and both were resolved in round 2 by evidence rather than by preference.

**F1 — do unit-lane input keys count as evidence when `work.items` is empty?** Slot A held that `unit_spec_path` or `batch_assignments_path` should fire the gate; slot B initially held that only envelope-typed fields may classify, and that a hidden inventory is a controller-contract violation to document and fixture. Round 2 converged: slot A withdrew `manifest_path` and manifest-pattern-derived key detection and enumerated the shipped catalog to show the two remaining keys have zero false-positive surface; slot B independently revised to accept the same two keys on the ground that the live hook already gives them dedicated control-plane meanings, while `manifest_path` does not. The decisive asymmetry both slots reached: a false positive now requires a controller to attach a unit spec or batch-assignment artifact to a supposedly ordinary direct dispatch, while the competing false negative permits exactly the N-spawn amplification the mandate exists to stop. The predicate below is the merged form, identical in both round-2 responses.

**F2 — are mixed bounded/direct target selections refused?** Slot B proposed a mixed-selection refusal in its independent position and withdrew it in round 2. The load-bearing error was not the wording of that rule but the classification underneath it: treating `allowed_prep` membership as a gate-firing signal. Slot B's own round-1 measurement — nine of ten shipped `allowed_prep` entries consume no unit-lane artifact — refutes that reading, and the shipped `mockups` phase of `advertising-landing-page` demonstrates the cost: it orders `prep/variant-planner` alongside two `validation/*` targets, and would be refused after the fix under the firing-signal reading, against the operator lock that all five blueprints pass as written. Both slots landed on the same resolution: `allowed_prep` is an admission list consulted *inside* a fired gate, never a signal that fires it, and no separate mixed-selection predicate is needed. When the evidence predicate is false, any schema-valid authored target list is outside the mandate; when it is true, the existing per-entry admission set constrains every entry, so `batch/* + direct`, `units/* + direct`, and inventory-bearing `allowed_prep + direct` are still refused — for carrying unit evidence with an out-of-lane entry, not for being mixed.

The residual amplification hole is real and is accepted knowingly, not overlooked: a controller can still dispatch per-unit work as N single spawns naming a `targeted/*` or `build/*` subroutine with no `work.items` and neither unit-lane key. This is not a regression — the identical hole exists today for every `parallelizable: true` skill that is not `unit_execution`, `validateParallelWorkItems` still emits its `parallel-unknown` notice on any parallelizable spawn with no `work.items`, and the framework's existing answer is the controller obligation in the handoff contract. It must be stated in the rewritten carve-out rather than left implicit.

Both positions also produced corrections that survive into execution. Slot B's recount (96 files; 8 batch, 16 units, 72 non-batch; 62 currently blocked) corrects the shared brief and both positions without reducing acceptance scope. Slot B's citation of `validateBlueprintSubroutineCoupling` does not resolve to any symbol in `.claude/hooks/validation/` and must be re-grounded before any checklist item rests on it; the underlying point — that handoff-schema validation remains the boundary verifying target existence, syntax, and uniqueness — is independently confirmed through `validateSubroutineEntries` and `subroutineFileExists`.

## Decision

**D1 — The mandate fires from per-dispatch unit evidence, not from the skill's capability declaration.** `fm.unit_execution` and `unit_execution.batching` continue to declare that a skill *can* process a unit inventory; they no longer prove that a given invocation *contains* one.

**D2 — The unit-evidence predicate is a closed four-signal disjunction.** The gate fires when any of these is true:
1. `handoff.work.items` is present and non-empty;
2. `handoff.inputs.unit_spec_path` is present;
3. `handoff.inputs.batch_assignments_path` is present;
4. any resolved subroutine entry is `batch/*` or sits in the `units` partition.

Explicit non-signals, which never fire the gate on their own: `unit_execution` capability declaration, `handoff.inputs.manifest_path`, any `unit_execution` path-pattern metadata (`spec_path_pattern`, `manifest_path_pattern`, `batch_assignments_pattern`), prompt prose, `handoff.scope`, and `allowed_prep` membership.

**D3 — The predicate is evaluated inside `validateUnitExecutionEntries`, after entry resolution.** `params.workItems` is threaded into that function; the predicate is computed over `fm`, `handoffInputs`, and the resolved `entries`; when it is false the function returns `{ allowed: true }` before the zero-entry branch and before the per-entry loop. This placement is chosen because both call sites — `validateUnitExecutionGate` and `validateNonParallelizableSkill` — reach the same function, and because `resolveParallelEntries`/`inferPhaseDefaultSubroutines` must already have run for signal 4 to see state-derived blueprint targets. `validateNonParallelizableSkill` keeps `parallelOverride: null` and inherits the same relief; the asymmetry is documented in a comment rather than changed, because changing it is out of this issue's scope.

**D4 — Inside a fired gate, enforcement is byte-identical to today.** `batch/*` requires `batch_id`, `manifest_path`, and `batch_assignments_path`; `units/*` requires `unit_spec_path`; `prep/*` is admitted only when listed in `unit_execution.allowed_prep`; every other partition is a `PARALLEL_EXECUTION_MANDATE_VIOLATION`; zero resolved entries is a violation, because a dispatch carrying units and naming no target is precisely the amplification case; a valid `options.parallel_override` still short-circuits with its existing audit notice.

**D5 — When the gate does not fire, the dispatch is outside the mandate by construction.** Any schema-valid authored non-batch target list is legal, an omitted or empty `subroutines` array returns to its documented delegation meaning, and the dispatch falls through to `validateParallelWorkItems` unchanged.

**D6 — No new manifest field is added, and `allowed_prep` is an admission list rather than a firing signal.** An `allowed_direct`-style allowlist is rejected because it would duplicate authority over a catalog already validated on disk by `validateSubroutineEntries` and `subroutineFileExists`, and because it would require roughly 72 entries across seven manifests — the hand-listing pattern the brief's constraints forbid, displaced one layer up. `allowed_prep` retains its exact current job: the author-controlled list of prep targets that stay legal inside a dispatch that already carries unit evidence.

**D7 — No mixed-selection refusal is introduced.** Superseded by D2 and D4: mixture is not a predicate. A mixed list is refused when and only when the dispatch carries unit evidence and one entry falls outside the admission set.

**D8 — Untouched surfaces.** `validateInternalParallelSkill` and the `phases/whole-skill-default` rule; the mixed-mode `parallel_mode: internal` + `unit_execution` refusal; the `missing-batch-infrastructure` block in `validateBatchedParallelSkill`; the all-batch short-circuit in `validateUnitExecutionGate`; `validateParallelWorkItems` thresholds, its `parallel-unknown` notice, and its `parallel-required` block; the `options.parallel_override` row in `handoff-schema.md`.

**D9 — Contract text moves with the code.** `.claude/workflow/skill-shape-contract.md#parallel-execution-mandate-carve-out` is rewritten to state the unit-evidence condition, to stop enumerating refused partitions, and to name the residual amplification hole. `.claude/workflow/orchestrator/parallel.md` is corrected so `options.parallel_override` is described as an exception again. `handoff-schema.md` gains one explicit sentence making the controller obligation stated: real unit inventory belongs in `work.items`. `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, and the `handoff-schema.md` `subroutines` row become true again under the new behavior and are verified unchanged, with the check recorded either way.

**D10 — No manifest or blueprint edits ship in this issue.** The chosen direction requires none; every affected phase across the five shipped blueprints passes as written. An edit is permitted only if implementation finds a declaration that is independently invalid under the corrected contract, and any such edit must be recorded explicitly as a cost rather than made silently.

**D11 — The regression fence is a reachability sweep plus paired negative cases plus blueprint phase-shape coverage.** A green reachability sweep alone would be a check over a weakened mandate; the negative cases are what make it meaningful.

**D12 — `authorized_by` keeps its structural non-empty check and its notice metadata; its authority semantics are out of scope.** Restoring override rarity is the fix, and the operative test is that no shipped blueprint phase needs an override after the change. The seed's acceptance criterion requiring `authorized_by` to be satisfiable only by an actual authorizing decision is dropped per the operator lock, not carried unmet.

## Dependencies

- Sibling issues `output-declaration-unrepresentable` and `intra-phase-dependency-undispatchable` touch the same blueprint and produce the same fabrication pressure. Under D10 this issue makes no blueprint edits, so the collision risk is near zero; they remain separate issues.

## Detailed Checklist

### W1 — Enforcement model (`.claude/hooks/validation/validate-parallel-execution.ts`)

- [ ] Add `dispatchCarriesUnitEvidence(handoffInputs, workItems, entries)` implementing the four signals in D2 and nothing else. Basis: D2. Verify: `bun run hooks:typecheck` passes and the function body references only `work.items`, `unit_spec_path`, `batch_assignments_path`, `isBatchSubroutine`, and the `units` partition.
- [ ] Thread `params.workItems` through `validateUnitExecutionGate` and `validateNonParallelizableSkill` into `validateUnitExecutionEntries` as a new parameter. Basis: D3. Verify: `bun run hooks:typecheck`.
- [ ] In `validateUnitExecutionEntries`, after `resolveParallelEntries` returns an array and before the `entries.length === 0` branch, return `{ allowed: true }` when the predicate is false. Basis: D1, D3, D5. Verify: `bun run hooks:selftest` — the new mandate fixtures in W5 cover both branches.
- [ ] Leave the `entries.length === 0` refusal, `validateBatchInputs`, `hasUnitSpecPath`, `isAllowedPrepSubroutine`, the `hasBatching && !allowedUnitExecutionPartition` check, and `parallelOverrideNotice` unchanged inside the fired path. Basis: D4. Verify: `git --no-pager diff .claude/hooks/validation/validate-parallel-execution.ts` shows no edit inside those bodies.
- [ ] Confirm the predicate runs after `inferPhaseDefaultSubroutines`, so state-derived blueprint targets are visible to signal 4. Basis: D3. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-with-phase-flow.ts` passes unchanged.
- [ ] Add a comment at the `parallelOverride: null` argument in `validateNonParallelizableSkill` recording that the asymmetry is known and out of scope. Basis: D3. Verify: the comment is present and no call-site behavior changed.
- [ ] Leave `validateInternalParallelSkill`, the mixed-mode refusal, the `missing-batch-infrastructure` block, the all-batch short-circuit, and `validateParallelWorkItems` untouched. Basis: D8. Verify: `git --no-pager diff` shows no edit to those functions.
- [ ] Do not add any mixed-selection predicate. Basis: D7. Verify: the diff introduces no test of one entry's partition against another's.

### W2 — Author-controlled admission

- [ ] Add no new manifest field and no schema change to `.claude/schemas/skill.schema.yaml`. Basis: D6. Verify: `git --no-pager diff .claude/schemas/` is empty.
- [ ] Confirm `allowed_prep` on all seven manifests admits exactly the prep targets it admits today when the gate fires. Basis: D6. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-batch-prep-enforcement.ts` passes unchanged.

### W3 — Contract reconciliation

- [ ] Rewrite `.claude/workflow/skill-shape-contract.md#parallel-execution-mandate-carve-out` to state the D2 predicate, remove the refused-partition enumeration, and name the residual amplification hole from the judge synthesis. Basis: D9. Verify: the section states all four signals and the explicit non-signals, and contains no list of refused partitions.
- [ ] Correct `.claude/workflow/orchestrator/parallel.md` so `options.parallel_override` is described as an exception rather than the compatibility route through ordinary phases. Basis: D9, D12. Verify: no sentence in the file presents the override as the normal path for a non-batch phase.
- [ ] Add one sentence to `.claude/workflow/orchestrator/handoff-schema.md` `## Parallel Execution` stating the controller obligation: a real unit inventory belongs in `work.items`. Basis: D9. Verify: the sentence is present and the `subroutines` and `options.parallel_override` rows are unedited.
- [ ] Verify `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, and the `handoff-schema.md` `subroutines` row need no edit under the new behavior; record the check result either way in the issue's implementation notes. Basis: D9. Verify: each section is re-read against the D2/D5 behavior and the result is written down.
- [ ] Re-ground slot B's `validateBlueprintSubroutineCoupling` citation before relying on it; if no such symbol exists, restate the point through `validateSubroutineEntries` and `subroutineFileExists`. Basis: D9. Verify: every symbol named in the rewritten contract text resolves in `.claude/hooks/validation/` or `.claude/hooks/infrastructure/`.
- [ ] Update the `.claude/docs/reference-index.md` row for `validate-parallel-execution.ts` if its summary no longer describes the behavior. Basis: D9. Verify: `bun run contracts:verify`.

### W4 — Manifest and blueprint repair

- [ ] Re-run the reachability enumeration across all seven skills and confirm all 72 non-batch subroutines are admitted (10 already-passing `allowed_prep` baselines plus 62 repairs). Basis: D10, D11. Verify: the W5 reachability sweep passes with a count assertion of 72.
- [ ] Dispatch-check all four `technical-seo-audit` phases as written, with no blueprint edit. Basis: D10. Verify: the W5 blueprint phase-shape cases pass.
- [ ] Dispatch-check the affected phases of `local-business-website`, `ecommerce-website`, `national-brand-website`, and `advertising-landing-page` as written, including the `mockups` phase that orders `prep/variant-planner` with two `validation/*` targets. Basis: D7, D10. Verify: the W5 blueprint phase-shape cases pass.
- [ ] If any phase still requires an edit, record it explicitly as a cost of the chosen direction rather than editing silently. Basis: D10. Verify: no diff under `.claude/workspaces/` or `.claude/skills/*/SKILL.md` without a written justification.

### W5 — Regression fence

- [ ] Extend `.claude/hooks/tests/test-parallel-execution-mandate.ts` with a shipped-catalog reachability sweep: for every `unit_execution` skill, every shipped `subroutines/<partition>/<name>.md` is admitted by `validateParallelExecution` under a dispatch shaped for its lane — batch/unit/prep targets with their required inputs, every non-batch target with no `work.items`, no unit-lane key, and no override. Basis: D11. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-execution-mandate.ts`.
- [ ] Add the paired negative cases to the same file: non-empty `work.items` with a non-batch target is refused; `unit_spec_path` with a `targeted/*` target and no `work.items` is refused; `batch_assignments_path` with a non-batch, non-allowed-prep target is refused; `batch/*` without `batch_id`/`manifest_path`/`batch_assignments_path` is refused; `units/*` without `unit_spec_path` is refused; zero resolved entries with non-empty `work.items` is refused; unlisted `prep/*` with `work.items` is refused. Basis: D2, D4, D11. Verify: same command.
- [ ] Add the explicit non-signal cases: `manifest_path` alone does not fire the gate; `allowed_prep` membership alone does not fire the gate; an omitted `subroutines` array with no unit evidence is allowed. Basis: D2, D5, D6. Verify: same command.
- [ ] Add a key-enumeration guard asserting that no subroutine outside the `units` partition declares `unit_spec_path`, and no subroutine outside `batch/*` and `allowed_prep` on the seven skills declares `batch_assignments_path`, so the empty-false-positive claim behind D2 fails loudly if the catalog drifts. Basis: D2, D11. Verify: same command.
- [ ] Add five-blueprint phase-shape coverage for `technical-seo-audit`, `local-business-website`, `ecommerce-website`, `national-brand-website`, and `advertising-landing-page`, including omitted targets, explicit non-batch targets, and the `mockups` allowed-prep-plus-validation ordering. Basis: D7, D10, D11. Verify: same command.
- [ ] Confirm `test-parallel-with-phase-flow.ts` and `test-batch-prep-enforcement.ts` pass unchanged. Basis: D3, D4. Verify: `bun run hooks:selftest`.
- [ ] Register any new test file in `hooks:selftest` in `package.json`, following the existing `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts` invocation pattern; prefer extending `test-parallel-execution-mandate.ts` over adding a file. Basis: D11. Verify: `bun run hooks:selftest` executes the new cases.

### W6 — Override authority

- [ ] Drop the `authorized_by` acceptance criterion per the operator lock; leave `hasValidParallelOverride` and `parallelOverrideNotice` unchanged. Basis: D12. Verify: `git --no-pager diff` shows no edit to either function.
- [ ] Confirm no shipped blueprint phase requires `options.parallel_override` after the fix. Basis: D12. Verify: the W5 blueprint phase-shape cases all pass with no override in the handoff.

### Verification

- [ ] `bun run hooks:typecheck`
- [ ] `bun run hooks:selftest`
- [ ] `bun run hooks:verify`
- [ ] `bun run contracts:verify`

## Acceptance Criteria

Stated as concrete dispatch cases against a `unit_execution` skill declaring `batching`.

Must pass without `options.parallel_override`:

1. Omitted or empty `subroutines`, no `work.items`, no unit-lane input key — allowed, delegating local planning to `SKILL.md`.
2. `subroutines: [validation/spider-findings-ingest, validation/spider-findings-triage]`, no `work.items`, no unit-lane key — allowed.
3. `subroutines: [phases/whole-skill-mockup-refine]`, no unit evidence — allowed.
4. `subroutines: [prep/variant-planner, validation/above-the-fold, validation/mobile-first]`, no unit evidence — allowed, as the shipped `advertising-landing-page` `mockups` phase declares it.
5. All 72 non-batch subroutines across the seven skills, each dispatched alone with no unit evidence — allowed.
6. `subroutines: [batch/variant-batch]` with `batch_id`, `manifest_path`, and `batch_assignments_path` — allowed.
7. `subroutines: [units/service-page]` with `unit_spec_path` — allowed.
8. `subroutines: [prep/compute-batch-assignments]` with non-empty `work.items` — allowed, because the target is listed in `allowed_prep`.
9. All four phases of `technical-seo-audit` and every affected phase of the other four shipped blueprints, as written, with no blueprint edit.

Must still fail:

10. Non-empty `work.items` with `subroutines: [targeted/apply-change]` — `PARALLEL_EXECUTION_MANDATE_VIOLATION`.
11. Non-empty `work.items` with omitted `subroutines` — mandate violation.
12. `unit_spec_path` present, no `work.items`, `subroutines: [targeted/apply-change]` — mandate violation.
13. `batch_assignments_path` present, no `work.items`, `subroutines: [build/assemble]` — mandate violation.
14. `subroutines: [batch/variant-batch]` missing any of `batch_id`, `manifest_path`, `batch_assignments_path` — `batch-inputs-missing`.
15. `subroutines: [units/service-page]` without `unit_spec_path` — `unit-spec-missing`.
16. Non-empty `work.items` with `subroutines: [prep/not-listed]` — mandate violation.

Must remain unchanged:

17. `parallel_mode: internal` skills dispatching `phases/whole-skill-default` without an override are still refused.
18. A skill declaring both `parallel_mode: internal` and `unit_execution` is still refused as mixed-mode.
19. `validateParallelWorkItems` still emits `parallel-unknown` when a parallelizable spawn carries no `work.items`, and still blocks at `parallel_mandatory_min_items`.

## Done Means

Implementation planning may begin once this brief is approved. The issue is done when D1-D12 are implemented on the surfaces named in W1-W6, cases 1-19 hold, the four verification commands pass, and no diff exists under `.claude/workspaces/`, `.claude/skills/*/SKILL.md`, or `.claude/schemas/` without a written justification recorded against D10.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the validator, contract, and blueprint rows.
- `.claude/hooks/validation/validate-parallel-execution.ts` - live enforcement contract for the mandate, the allowed-partition set, the empty-entries branch, the per-entry loop, the call-site structure, and override acceptance.
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` - second live reader of `handoff.inputs.unit_spec_path`, establishing the key as framework-reserved.
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` - live reader of `batch_assignments_path` as a batch-execution signal.
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - typed extraction path for `handoff.work.items`.
- `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/subroutine-registry.ts` - existing boundary validating subroutine target existence, syntax, and uniqueness; the duplicate-authority argument against a second allowlist.
- `.claude/workflow/skill-shape-contract.md` - durable contract for `handoff.subroutines` semantics, blueprint phase target encoding, and the parallel-execution mandate carve-out.
- `.claude/workflow/orchestrator/handoff-schema.md` - envelope field definitions for `subroutines`, `scope`, `work.items`, and `options.parallel_override`.
- `.claude/workflow/orchestrator/parallel.md` - runbook framing of the mandate and its override as the sole compatibility path.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` - the reported failing blueprint; source of the phase declarations.
- `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` - additional shipped blueprints declaring phases against affected skills; source of the `mockups` mixed-ordering case.
- `.claude/skills/{arch-create-wireframe,write-content,design-create-compositions,test-audit-deliverable,design-create-mockup,design-create-components,test-audit-technical-seo}/SKILL.md` and their `subroutines/` trees - the seven `unit_execution` manifests, the `allowed_prep` lists, and the shipped subroutine inventory used for the reachability and key-enumeration counts.
- `.claude/schemas/skill.schema.yaml` - `unit_execution` block shape; source of the finding that path patterns do not map to handoff input keys.
- `.claude/hooks/tests/test-parallel-execution-mandate.ts`, `test-batch-prep-enforcement.ts`, `test-parallel-with-phase-flow.ts` - existing fixtures the fence extends and must not regress.
- `package.json` - `hooks:typecheck`, `hooks:selftest`, `hooks:verify`, `contracts:verify` script definitions and the `hooks:selftest` registration pattern.

## Doc/Code Tensions

- `handoff-schema.md` and `skill-shape-contract.md#omitted-target-local-planning` document omitted/empty `subroutines` as delegating local planning to `SKILL.md`, while `validateUnitExecutionEntries` refuses zero entries on every `unit_execution` skill. The documented default encoding is unavailable on those skills (diverged; resolved by D5).
- `skill-shape-contract.md#parallel-execution-mandate-carve-out` explicitly states that `phases/*`, `finalize/*`, `analysis/*`, `validation/*`, `build/*`, and `targeted/*` are refused, so the validator matches that section. The real divergence is between that carve-out and (a) the shipped subroutine catalogs of the seven skills and (b) the delegation rule in the same document (diverged; resolved term: a contract-internal contradiction, not a validator bug alone; resolved by D9).
- `parallel.md` and `skill-shape-contract.md` frame `options.parallel_override` as a compatibility carve-out for collapsed runs, while it is the only route through three of four phases of the shipped `technical-seo-audit` blueprint and through named phases of four other shipped blueprints (diverged; resolved by D1 and D9).
- `handoff-schema.md` requires `authorized_by` on `parallel_override` without defining what constitutes valid authority, while the mandate's reach makes the field mandatory where no authorizing decision exists (underspecified; scoped out by D12 and deferred to a separate issue).
- `unit_execution` declares path patterns (`spec_path_pattern`, `manifest_path_pattern`, `batch_assignments_pattern`) with no typed mapping to handoff input keys, so no schema surface authorizes deriving `manifest_path` from `manifest_path_pattern` (`.claude/schemas/skill.schema.yaml`; underspecified — recorded as the reason D2 names its two keys literally rather than deriving them).
- Slot B's `validateBlueprintSubroutineCoupling` does not resolve to any symbol in `.claude/hooks/validation/`; the point it was cited for is independently confirmed through `validateSubroutineEntries` and `subroutineFileExists` (diverged; W3 carries the re-grounding obligation).
- The seed states "eight unreachable subroutines" and "two of four phases." Live counts are 62 currently unreachable subroutines out of 72 non-batch entries, and three of four phases (diverged; the seed undercounts because it scopes the problem to the `phases/*` partition rather than to all non-batch partitions).
- `.claude/docs/reference-index.md` rows for `validate-parallel-execution.ts`, `skill-shape-contract.md`, `parallel.md`, `handoff-schema.md`, and `technical-seo-audit.md` match live reality; no index drift observed.
- The bounded-batching rationale and its enforcement against genuine per-item work are internally consistent and correct; the conflict is the mandate's reach into non-unit dispatches, not the batching policy (confirmed).

## Addendum Log

- 2026-08-07 - Imported from `issues/open/unit-execution-mandate-overreach.md`. Grounding anchors re-resolved against live surfaces; the seed's scope figures were corrected upward and recorded under `## Findings` and `## Doc/Code Tensions`.
- 2026-08-07 - Operator scope lock (position interview): the fix targets the general firing condition, not the `phases/*` partition. All 72 shipped non-batch subroutines across the seven `unit_execution` skills must be reachable through a legal dispatch; the seed's `phases/*`-only framing of the acceptance criteria is superseded.
- 2026-08-07 - Operator scope lock (position interview): manifest and blueprint repairs required by the chosen fix ship inside this issue, and the acceptance criteria are proven against all five affected shipped blueprints, not `technical-seo-audit` alone. Resolved by D10: the chosen direction requires no such repair, and the acceptance cases prove all five blueprints as written.
- 2026-08-07 - Operator scope lock (position interview): the `authorized_by` acceptance criterion is out of scope. Restoring override rarity is the fix; defining and enforcing valid override authority is a separate issue. Planning synthesis drops that criterion (D12) rather than carrying it unmet.
- 2026-08-07 - Round-2 classification (slot A, synthesizing slot): `orchestrator.rebuttal_rounds: auto` resolved to `required`. Two surviving disagreements changed observable dispatch outcomes and were frozen as F1 and F2 in `## Frozen Fork Brief - F-round2-mandate-scope`.
- 2026-08-07 - Grounding correction accepted into the shared brief from `planning/b.md`: the seven trees hold 96 subroutine files (8 `batch/*`, 16 `units/*`, 72 non-batch). Ten of the 72 are listed in `allowed_prep` and already pass today, so the currently blocked set is 62, not 72. Acceptance scope is unchanged: all 72 non-batch entries must be reachable through a legal dispatch.
- 2026-08-07 - Fork F1 preserved (temporary frozen-fork section replaced by this entry). Question: does an explicit unit-lane input key, absent `work.items`, constitute unit evidence? Slot A round 1: "`unit_spec_path` and `batch_assignments_path` are not generic: each exists solely to serve the bounded lane, and the validator already treats them that way." Slot B round 1: "`work.items` is the envelope's declared enforcement inventory ... while `handoffInputs` is an open skill payload whose key names carry skill-local meaning." Consequence: the two models differed on exactly one dispatch shape — empty `work.items`, non-batch targets, a unit-lane key present — refused under one and allowed under the other, with the N-spawn amplification bypass at stake. Disposition: resolved by convergence in round 2. Slot A withdrew `manifest_path` and manifest-pattern-derived detection and enumerated the shipped catalog to show zero false-positive surface for the two remaining keys; slot B independently revised to accept the same two keys because the live hook already gives them dedicated control-plane meanings. Adopted as D2 signals 2 and 3, with `manifest_path` and pattern metadata recorded as explicit non-signals.
- 2026-08-07 - Fork F2 preserved (temporary frozen-fork section replaced by this entry). Question: is a mixed bounded/direct target selection refused? Slot B independent position rule 5: "Keep mixed bounded/direct selections refused." Slot A round 1: "rule 5 is a *new* refusal — nothing in `validateUnitExecutionEntries` today refuses a selection for being mixed ... the added behavior has no shipped case demonstrating the harm it prevents." Consequence: the shipped `advertising-landing-page` `mockups` phase orders `prep/variant-planner` with two `validation/*` targets and would be refused after the fix under the reading that `allowed_prep` membership fires the gate, against the operator lock that all five blueprints pass as written. Disposition: resolved by convergence in round 2. Slot B withdrew the rule; both slots landed on `allowed_prep` as an admission list consulted inside a fired gate rather than a firing signal. Adopted as D6 and D7; the `mockups` ordering ships as acceptance case 4.
- 2026-08-07 - Planning synthesis (slot A). Decisions D1-D12 recorded; no unresolved fork remains. Awaiting operator approval to begin implementation planning.
