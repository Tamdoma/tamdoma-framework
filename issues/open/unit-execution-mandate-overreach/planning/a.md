# Position

Interview scan:

- Scope: `asked` (batch 1, questions 1-2). Locked: fix the general firing condition so all 72 non-batch subroutines become reachable; manifest and blueprint repairs required by the fix ship in this issue and acceptance is proven against all five affected blueprints.
- Decision triggers: `no material fuzz`. The brief's `Decision trigger` names four concrete gates (firing condition, admission mechanism, repair scope, `authorized_by` disposition); questions 1-3 closed the two that were operator-owned, and the remaining two are exactly what the consultant debate exists to settle.
- Acceptance criteria: `asked` (batch 1, question 3). Locked: the `authorized_by` criterion is dropped; override rarity is the test.
- Non-goals: `no material fuzz`. The seed's constraints close the three tempting wrong turns explicitly — no `parallel_mode: internal`, no per-phase exemption lists, no change to the `phases/whole-skill-default` internal-parallel rule — and the brief carries them verbatim.
- Risk and rollout posture: `no material fuzz`. This is a pre-spawn validation hook with no persisted state and no migration surface; the only rollout question is whether a relaxation lets a genuine N-agents dispatch through, which is a design constraint already stated ("do not weaken the N-agents protection") rather than an unanswered operator choice. I carry it below as a named risk.

The defect is a category error in `validate-parallel-execution.ts`, and naming it precisely determines the fix. The hook asks *what kind of skill is this?* when the harm it prevents is a property of *what kind of dispatch is this?*

The harm the mandate exists to prevent is spawn amplification: one agent per unit, when bounded batching would do the same work in a fraction of the spawns. That harm requires units. It is invisible in a dispatch that has none. But the code reads `fm.unit_execution` — a skill-scope manifest field — and from that alone concludes the dispatch is obligated. `validateUnitExecutionEntries` never consults `handoff.work.items`, never consults `handoff.scope`, and consults `handoff.inputs` only *after* it has already decided the dispatch is in scope, and then only to check that the unit-lane targets it demanded carry their required keys (`.claude/hooks/validation/validate-parallel-execution.ts`).

Two consequences follow mechanically, and both are load-bearing for the fix.

First, the allowed set is closed at the source level, not the configuration level. `isAllowedPrepSubroutine` returns `false` before it ever reads `allowed_prep` unless the path starts with `prep/`. No manifest a skill author can write admits any other partition. The seed reads this as "`phases/*` cannot be whitelisted"; it is broader — `validation/*`, `planning/*`, `finalize/*`, `build/*`, `research/*`, `targeted/*`, `analysis/*`, `extraction/*`, `structure/*`, `seo/*`, `conversion/*`, `checks/*`, `reporting/*`, `definition/*`, and `patterns/*` are equally closed out. Because all seven `unit_execution` skills declare `batching`, the count is 72 shipped subroutines, of which the seed's 8 `phases/*` entries are one slice (`.claude/hooks/validation/validate-parallel-execution.ts`; the seven `SKILL.md` manifests and their `subroutines/` trees).

Second, the zero-entry refusal is unconditional in a way the partition refusal is not. The `hasBatching` guard sits on the per-entry check at the bottom of the loop; the `entries.length === 0` branch above it has no such guard, so it refuses *every* `unit_execution` skill regardless of whether the skill declares batching at all (`.claude/hooks/validation/validate-parallel-execution.ts`). That is why the documented delegation encoding — omitted or empty `subroutines` delegates local planning to `SKILL.md` — is unavailable on exactly these seven skills, in direct contradiction of `.claude/workflow/skill-shape-contract.md#omitted-target-local-planning` and the `subroutines` row in `.claude/workflow/orchestrator/handoff-schema.md`.

The framework already encodes the correct discriminator in three places and the hook uses none of them. `handoff.scope` is a first-class envelope field (`.claude/workflow/orchestrator/handoff-schema.md`). `handoff.work.items` is the declared carrier for batch and parallel execution and is already read by `validateParallelWorkItems` in the same file. `unit_execution.spec_path_pattern` and `manifest_path_pattern` name the skill's own unit inventory in its manifest. A dispatch that touches none of these is, by the framework's own vocabulary, not unit work.

One correction to the seed's framing matters for where the repair lands. The seed reads this as validator-versus-skill-catalog drift, but `.claude/workflow/skill-shape-contract.md#parallel-execution-mandate-carve-out` states the refusal explicitly, naming `phases/*`, `finalize/*`, `analysis/*`, `validation/*`, `build/*`, and `targeted/*` as refused partitions. The validator implements its contract faithfully. The contradiction is *inside* `skill-shape-contract.md`: the carve-out at line 118 refuses what the delegation rule at line 84 promises, and the shipped skill catalogs were authored against the promise. This is not a hook bug to patch quietly; it is a contract decision, and the contract text must move with the code.

Two more live details the debate should not miss. `validateNonParallelizableSkill` calls the same entry validation with `parallelOverride` hardcoded to `null`, so a `unit_execution` skill that is not `parallelizable: true` would have no escape at all — none of the seven is currently in that state, but the asymmetry is real code. And `inferPhaseDefaultSubroutines` fills empty handoff entries from the active phase in `.spec/orchestrator/state.md`, which means a blueprint phase's declared `subroutines` reach the mandate even when the spawning handoff omitted them; that inference path must keep working under any fix, or blueprint-declared targets stop being enforced.

The blast radius is not theoretical. Three of four `technical-seo-audit` phases are refused, not two — `seo-analysis` names `validation/spider-findings-ingest` and `validation/spider-findings-triage`, and `validation` is outside the allowed set (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`). Across the other four shipped blueprints, `wireframing`, `content-writing-prep`, `content-writing-execution`, `seo-planning`, `seo-validation`, `mockups`, and `mockups-refine` are all refused as written.

# Recommended Direction

**Gate the mandate on per-dispatch unit evidence, not on the skill's capability declaration.**

Replace the `if (!context.fm.unit_execution)` firing condition with a predicate over the handoff. The unit-execution gate fires when, and only when, the dispatch carries unit evidence — any one of:

1. `handoff.work.items` is present and non-empty;
2. `handoff.inputs` carries `unit_spec_path`, `manifest_path`, or `batch_assignments_path`;
3. any resolved subroutine sits in the `batch/*` or `units/*` partition.

When the gate fires, enforcement is exactly what ships today, unchanged: targets must be `batch/*`, `units/*`, or a listed `unit_execution.allowed_prep` entry; `batch/*` still requires `batch_id`, `manifest_path`, and `batch_assignments_path`; `units/*` still requires `unit_spec_path`; a zero-entry dispatch is still refused, because a dispatch carrying units and naming no target is precisely the amplification case the mandate exists to catch.

When the gate does not fire, the dispatch is outside the mandate by construction. Any partition is legal, an empty `subroutines` array returns to its documented delegation meaning, and the dispatch falls through to `validateParallelWorkItems`, which keeps the existing item-count recommendation and block thresholds untouched.

Three properties make this the right shape for this codebase rather than merely a working one.

**It needs no new manifest surface.** The seed floats an author-controlled allowlist analogous to `allowed_prep`. Under unit-evidence gating, no such field is needed: all 72 subroutines become reachable without a single manifest edit, and adding a partition to a skill later requires no manifest change. The alternative would have required roughly 72 entries across seven manifests, which is the "hand-listing individual exemptions" pattern the brief's own constraints forbid, displaced one layer up.

**It preserves `allowed_prep` with its original meaning intact.** Prep subroutines that genuinely operate on the unit inventory — `prep/compute-batch-assignments`, `prep/extract-unit-specs`, `prep/compute-audit-batches` — carry `manifest_path` or the unit-spec path in their inputs, so the gate fires for them and `allowed_prep` is still what authorizes them. The field does not become vestigial; it keeps doing exactly the job it was added for, only now on the dispatches it was always about.

**It needs no blueprint edits to satisfy the acceptance criteria.** `seo-spider-preflight` and `seo-spider-crawl` carry no units and no unit inputs, so they pass with no subroutines declared. `seo-analysis` names `validation/*` targets with no unit evidence, so it passes as written. The same holds for `wireframing`, `content-writing-prep`, `seo-planning`, `seo-validation`, and both `mockups` phases. Under the operator's question-2 lock, blueprint repair ships if the fix requires it — and the strongest argument for this direction is that it requires none. Any competing direction should be measured by how many of the five shipped blueprints it forces to change.

Contract text moves with the code. `.claude/workflow/skill-shape-contract.md#parallel-execution-mandate-carve-out` is rewritten to state the unit-evidence condition and to stop enumerating refused partitions; `#omitted-target-local-planning` and the `subroutines` row in `handoff-schema.md` need no edit, because the fix makes them true again; `.claude/workflow/orchestrator/parallel.md` line 45 is corrected to match.

# Risks

Severity-ordered.

**1. Amplification bypass by evidence omission.** An orchestrator that wants to avoid batching can dispatch per-unit work as N single spawns naming a `targeted/*` or `build/*` subroutine with no `work.items` and no unit inputs. Nothing in the proposed gate catches that. Smallest safe mitigation: this is not a regression — the identical hole exists today for every `parallelizable: true` skill that is not `unit_execution`, and `validateParallelWorkItems` is the framework's only existing answer to it — but it must be stated in the rewritten carve-out rather than left implicit. Verification: a negative fixture asserting that a dispatch carrying non-empty `work.items` plus a `targeted/*` target is still refused with `PARALLEL_EXECUTION_MANDATE_VIOLATION`.

**2. `manifest_path` may not be a unit signal on every skill.** Evidence rule 2 assumes `manifest_path` in `inputs` implies unit inventory. That holds for the six skills declaring `manifest_path_pattern`, but the key is generic enough that a skill could carry it for another purpose, which would pull a non-unit dispatch into the gate and re-create a narrower version of this bug. Smallest safe fix: scope rule 2 to keys the skill's own `unit_execution` block declares (`spec_path_pattern`, `manifest_path_pattern`, `batch_assignments_pattern`) rather than to bare key names. Verification: enumerate every `inputs` key named `manifest_path` across the seven manifests' declared input lists and confirm each is the unit manifest.

**3. Contract-text drift if only the hook changes.** `skill-shape-contract.md` currently states the refusal the fix removes. Leaving it in place would leave the framework asserting a rule the enforcement no longer implements — the same failure mode as the original defect, mirrored. Verification: `bun run contracts:verify` plus a read of the rewritten carve-out against the new predicate.

**4. Loss of the `inferPhaseDefaultSubroutines` path.** If the gate is restructured carelessly, the state-derived inference of blueprint phase targets can be skipped, silently un-enforcing blueprint-declared batch targets. Verification: an existing-behavior fixture in `.claude/hooks/tests/test-parallel-with-phase-flow.ts` must still pass unchanged.

**5. Reachability fence gives false confidence.** A test asserting every shipped subroutine is reachable proves nothing about whether unit work is still bounded. It must be paired with the negative cases in risk 1, or it becomes a green check over a weakened mandate.

**6. Sibling-issue collision on the same blueprint.** `output-declaration-unrepresentable` and `intra-phase-dependency-undispatchable` touch `technical-seo-audit`. Under this direction that risk is near zero because no blueprint edit is required; a direction that edits blueprints inherits a real merge conflict.

# Simpler Alternative

**Delete the partition refusal; condition the zero-entry refusal on `work.items`.**

Two edits inside `validateUnitExecutionEntries`, no new predicate and no new concept:

1. Remove the `hasBatching && !allowedUnitExecutionPartition` block entirely. Batch and unit targets keep their input validation from the branches above it; every other partition simply falls through.
2. Change `if (entries.length === 0)` to refuse only when `handoff.work.items` is non-empty.

This satisfies both operator locks: all 72 subroutines become reachable, no manifest changes, no blueprint changes, and genuine batch dispatches still fail without `batch_id`, `manifest_path`, and `batch_assignments_path`.

What it gives up is a stated principle. Enforcement becomes "we check batch inputs when batch targets are named, and we refuse empty targets when items are present" — true and useful, but not a rule anyone can apply to the next skill. The contract text would have to describe the two remaining checks rather than a condition, and the next author who adds a lane will face the same question with no principle to consult. It also drops `allowed_prep` to decoration: with the partition refusal gone, prep targets pass whether or not they are listed, so a field that currently carries real authorial intent stops meaning anything.

I recommend the primary direction, but this alternative is genuinely close, and if the debate finds evidence rule 2 too fragile to define cleanly, this is the fallback I would take over inventing a manifest allowlist.

# Checklist

**W1 — Enforcement model** (`.claude/hooks/validation/validate-parallel-execution.ts`)

- [ ] Add a `dispatchCarriesUnitEvidence(fm, params, resolvedEntries)` predicate implementing the three evidence rules, with rule 2 scoped to the keys the skill's `unit_execution` block declares.
- [ ] Move the `validateUnitExecutionGate` / `validateNonParallelizableSkill` firing condition from `fm.unit_execution` to `fm.unit_execution && dispatchCarriesUnitEvidence(...)`.
- [ ] Leave `validateBatchInputs`, `hasUnitSpecPath`, `isAllowedPrepSubroutine`, and the `hasBatching` partition check byte-identical inside the fired path.
- [ ] Confirm `resolveParallelEntries` and `inferPhaseDefaultSubroutines` still run before the predicate, so state-derived blueprint targets are visible to it.
- [ ] Settle the `parallelOverride: null` asymmetry in `validateNonParallelizableSkill` explicitly — either justify it in a comment or make it symmetric.
- [ ] Leave `validateInternalParallelSkill` and the mixed-mode refusal untouched.

**W2 — Author-controlled admission**

- [ ] Record the decision that no new manifest field is added, with the reason (evidence gating makes an allowlist unnecessary and an allowlist would reproduce the forbidden hand-listing pattern).
- [ ] Confirm `allowed_prep` on all seven manifests still admits exactly the prep targets it admits today under the fired path.

**W3 — Contract reconciliation**

- [ ] Rewrite `.claude/workflow/skill-shape-contract.md#parallel-execution-mandate-carve-out` to state the unit-evidence condition, remove the refused-partition enumeration, and name the residual amplification hole from risk 1.
- [ ] Update `.claude/workflow/orchestrator/parallel.md` line 45 and the collapsed-run paragraph so `options.parallel_override` is described as an exception again.
- [ ] Verify `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, and the `handoff-schema.md` `subroutines` row need no edit under the new behavior; record the check either way.
- [ ] Leave the `options.parallel_override` row in `handoff-schema.md` unchanged.
- [ ] Update the `.claude/docs/reference-index.md` row for `validate-parallel-execution.ts` if its summary no longer describes the behavior.

**W4 — Manifest and blueprint repair**

- [ ] Re-run the reachability enumeration across all seven skills and confirm 72 of 72 non-batch subroutines are admitted.
- [ ] Dispatch-check all four `technical-seo-audit` phases as written, with no blueprint edit.
- [ ] Dispatch-check the affected phases of `local-business-website`, `ecommerce-website`, `national-brand-website`, and `advertising-landing-page` as written.
- [ ] If any phase still requires an edit, record it explicitly as a cost of the chosen direction rather than editing silently.

**W5 — Regression fence**

- [ ] Extend `.claude/hooks/tests/test-parallel-execution-mandate.ts` (or add a sibling following the `test-write-lane-reachability.ts` naming pattern and register it in `hooks:selftest`) with a reachability case: for every `unit_execution` skill, every shipped `subroutines/<partition>/<name>.md` is admitted by `validateParallelExecution` under a dispatch shaped for that partition.
- [ ] Add the paired negative cases: non-empty `work.items` with a non-batch target is refused; `batch/*` without `batch_id`/`manifest_path`/`batch_assignments_path` is refused; `units/*` without `unit_spec_path` is refused; zero entries with non-empty `work.items` is refused.
- [ ] Confirm `test-parallel-with-phase-flow.ts` and `test-batch-prep-enforcement.ts` pass unchanged.

**W6 — Override authority**

- [ ] Drop the `authorized_by` acceptance criterion per the operator lock; record the drop and the reason in `## Addendum Log`.
- [ ] Confirm no shipped blueprint phase requires `options.parallel_override` after the fix; that is the operative rarity test.

**Verification**

- [ ] `bun run hooks:typecheck`
- [ ] `bun run hooks:selftest`
- [ ] `bun run hooks:verify`
- [ ] `bun run contracts:verify`

## Rebuttal Addendum

Pending rebuttal against slot B's independent position.

## Fidelity Audit

Not applicable until implementation synthesis exists.

## Addendum Log

- 2026-08-07 - Slot A independent planning position written after the position interview. Operator locks 1-A, 2-A, 3-A applied.
