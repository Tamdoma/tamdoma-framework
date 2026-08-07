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

### Rebuttal Round 1

Slot B and I converged on the load-bearing decision independently: the mandate must fire from per-dispatch unit evidence rather than the skill's capability declaration, no new manifest allowlist is added, and the contract text moves with the hook. I treat that as settled and spend this round on the three places where B's version and mine differ in observable behavior.

**1. B's rule 5 (refuse mixed bounded/direct selections) breaks a shipped blueprint phase, and B's own matrix contradicts it.**

This is the one substantive defect I found. B's `# Recommended Direction` item 5 refuses a handoff that combines a bounded target with "an unrelated direct procedure," while row 4 of B's own dispatch matrix says `any | allowed prep | allow with existing prep contract`. The two readings diverge on exactly one shape: allowed-prep plus a non-batch target in the same ordered list.

That shape ships. The `mockups` phase of `advertising-landing-page` declares `prep/variant-planner`, `validation/above-the-fold`, and `validation/mobile-first` in one array (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`), and `prep/variant-planner` is a listed `allowed_prep` entry on the target skill (`.claude/skills/design-create-mockup/SKILL.md`). Under the strict reading of B's rule 5, that phase is refused after the fix — which contradicts B's own claim that "the five affected blueprints already use the framework's two legal target encodings" and violates the operator's question-2 lock that acceptance is proven against all five blueprints as written.

I do not think B intends that outcome; I think rule 5 is under-specified rather than wrong-headed. But the specification matters, because rule 5 is a *new* refusal — nothing in `validateUnitExecutionEntries` today refuses a selection for being mixed. Today a mixed list is refused only as a side effect of the per-entry partition check that both of us are removing. So B is proposing to add an enforcement behavior in the same change that removes one, and the added behavior has no shipped case demonstrating the harm it prevents. My position: drop rule 5. If a mixed selection genuinely blurs execution ownership, that is a separate contract question with its own evidence, and adding it here spends the issue's risk budget on a hypothetical while breaking a real phase. If it is kept, it must be narrowed to "bounded target plus a target that is neither bounded nor listed in `allowed_prep`," and the `advertising-landing-page` phase must be an explicit passing fixture.

**2. B is right about `manifest_path`; B is wrong to drop input-key evidence entirely.**

B's classifier recognizes exactly two signals: non-empty `work.items`, or an explicit `batch/*`, `units/*`, or allowed-prep target. My position proposed a third — unit-inventory keys in `handoff.inputs` — and I flagged its fragility myself. B's implicit objection lands on the weakest member of that set: `manifest_path` is a generic enough key name that keying on it could pull non-unit dispatches back into the gate and re-create a narrower version of this very bug.

I concede `manifest_path` and hold the rest. `unit_spec_path` and `batch_assignments_path` are not generic: each exists solely to serve the bounded lane, and the validator already treats them that way — `hasUnitSpecPath` reads `unit_spec_path` for nothing else, and `validateBatchInputs` requires `batch_assignments_path` for nothing else (`.claude/hooks/validation/validate-parallel-execution.ts`). A dispatch carrying either key is carrying unit-lane state by construction.

The behavioral gap this closes is real. Under B's two-signal classifier, a controller that resolves a unit spec and then dispatches one agent per unit at `targeted/apply-change` with `unit_spec_path` in inputs and no `work.items` is classified as non-unit work and allowed — N spawns, no batching, no notice, no override. That is the exact failure the mandate was built to prevent, reachable without touching a bounded target. B's risk 1 acknowledges the hole and answers it with documentation: make the envelope contract state that controllers must put real inventories in `work.items`. Documentation is the right complement but the wrong sole control here, because the framework's own posture on this question is already settled in the opposite direction — `handoff-schema.md` states that hooks use `work.items.length` "instead of parsing prompt text" precisely because self-reported intent is not trustworthy enough to enforce against (`.claude/workflow/orchestrator/handoff-schema.md` `## Parallel Execution`). An omitted `work.items` is self-report by absence.

Narrowing my rule to `unit_spec_path` or `batch_assignments_path` costs nothing B is defending and closes the cheapest bypass. I hold it.

**3. B's grounding is strong; one cited symbol does not exist.**

I checked B's citations against live surfaces rather than assuming them. `subroutineFileExists` and `validateSubroutineEntries` are real, and B is right that existence, syntax, and uniqueness of explicit targets are already enforced at the handoff-schema boundary (`.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/subroutine-registry.ts`). That is a better argument against a second allowlist than the one I gave, and I adopt it: my position argued an allowlist would be too large to maintain; B's argument is that it would be a *duplicate authority* over a catalog the framework already validates on disk. The second reason is the durable one and should carry into synthesis.

`.claude/schemas/skill.schema.yaml`, `skill-shape-contract.md#subroutine-as-execution-procedure`, `#skill-md-allowed-content`, and `handoff-schema.md` `## Parallel Execution` and `### Parallel Mandate Override` all resolve. `validateBlueprintSubroutineCoupling`, cited in B's risk 3, does not appear anywhere in `.claude/hooks/validation/` (searched `validate-handoff-schema.ts` and the validation directory). The point B makes with it — that handoff-schema validation must remain the boundary verifying blueprint/handoff target equality — may still be true under a different symbol name, but implementation cannot rely on that citation as written and should re-resolve it before building a checklist item on it.

**Where I moved, and where I did not.**

Moved: `manifest_path` is out of the evidence set. The anti-duplication argument against a manifest allowlist is B's, and it is better than mine.

Not moved: unit-inventory input keys stay as evidence, narrowed to `unit_spec_path` and `batch_assignments_path`. Rule 5 should be dropped, or narrowed with the `advertising-landing-page` phase as a passing fixture.

Unchanged in both positions and safe for synthesis to treat as agreed: gate on dispatch evidence not skill capability; preserve batch-input, unit-spec, and allowed-prep checks inside the fired gate unchanged; leave `parallel_mode: internal` and the mixed-mode refusal untouched; no new manifest field; no blueprint or manifest edits expected; rewrite `skill-shape-contract.md#parallel-execution-mandate-carve-out` and the `parallel.md` runbook while leaving `#omitted-target-local-planning` and the `handoff-schema.md` `subroutines` row as-is; extend `test-parallel-execution-mandate.ts` with a shipped-catalog reachability sweep plus paired negative cases; drop the `authorized_by` acceptance criterion per the operator lock.

### Rebuttal Round 2

Answering the frozen fork brief `F-round2-mandate-scope` in `planning/plan.md`. Both forks were re-grounded against live surfaces in this pass rather than argued from the round-1 record.

**F1 — unit-lane input keys as evidence when `work.items` is empty.**

The fork asks whether keying on `unit_spec_path` or `batch_assignments_path` re-creates the present category error on a narrower surface. That is an empirical question about the shipped catalog, and the catalog answers it.

Across all `.claude/skills/*/subroutines/` trees, `unit_spec_path` appears in exactly twelve files, every one of them under `write-content/subroutines/units/` (`.claude/skills/write-content/subroutines/units/`). No subroutine in any other partition, on any skill, declares it. `batch_assignments_path` appears under `batch/*` on seven skills plus three `prep/*` targets — `write-content/prep/init-manifest`, `dev-build-astro/prep/compute-batch-assignments`, `dev-build-astro/prep/compute-content-batch-assignments` — and the `_template` batch example (`.claude/skills/write-content/subroutines/prep/init-manifest.md`, `.claude/skills/dev-build-astro/subroutines/prep/`, `.claude/skills/_template/subroutines/_example-batch.md`). Every one of those is a bounded-lane surface by construction: the prep targets exist to write the batch-assignments file the lane consumes, and `dev-build-astro` is not one of the seven `unit_execution` skills, so the gate never reaches it at all.

The false-positive surface for the narrowed rule is therefore empty across the shipped catalog. B's concern is well-formed and I do not think it was wrong to raise — it is exactly right about `manifest_path`, which I conceded in round 1 — but for these two keys the harm it predicts has no instance, and the measurement is cheap to re-run as a fixture.

The two keys are also not "an open skill payload whose key names carry skill-local meaning." They are framework-reserved by name in three separate enforcement surfaces: `hasUnitSpecPath` reads `handoffInputs.unit_spec_path` (`.claude/hooks/validation/validate-parallel-execution.ts`), `validateBatchInputs` requires `batch_assignments_path` in its fixed `requiredBatchInputs` list (same file), the context-embed rule reads `handoffInputs.unit_spec_path` to drive unit-spec embedding (`.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`), and the manifest-enforcement rule reads `inputs.batch_assignments_path` to detect batch execution (`.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts`). A skill cannot repurpose either name without colliding with enforcement it does not own. B's general principle — do not infer a control plane from arbitrary payload names — is right, and these two names are not arbitrary payload; they are the same names the enforcement layer already treats as unit-lane state.

B's remaining structural objection stands and I accept its narrowed form: deriving `manifest_path` from `manifest_path_pattern` would be a validator-invented naming convention, because `unit_execution` declares path patterns and not a typed pattern-to-input-key mapping (`.claude/schemas/skill.schema.yaml`). That is why my rule names the two keys literally rather than deriving them from the manifest block. The scoping-to-the-block idea from my own position is withdrawn; it was the weaker construction of the same intent.

On the asymmetry the brief flags as unaddressed: an absent `work.items` is self-report by absence, and `handoff-schema.md` `## Parallel Execution` already states the framework's reason for not trusting self-report — hooks read `work.items.length` rather than parsing prompt text (`.claude/workflow/orchestrator/handoff-schema.md`). B's answer is that the controller obligation is a contract to document and fixture. That is a real answer for the ordinary case and I do not dismiss it. It is not sufficient for the adversarial case, because the same controller that would omit `work.items` is the one the fixture cannot reach. Reading a second, framework-reserved unit-lane key costs one boolean and closes the cheapest omission path. `validateParallelWorkItems` still emits its `parallel-unknown` notice on any parallelizable spawn with no `work.items`, so the residual case remains visible even when the gate does not fire (`.claude/hooks/validation/validate-parallel-execution.ts`).

**Position on F1: hold, narrowed to the two literal keys `unit_spec_path` and `batch_assignments_path`, with the empty-false-positive claim carried into the regression fence as an enumeration test.** If synthesis prefers B's two-signal classifier, the cost is a stated and accepted bypass, not a hidden one, and the carve-out text must name it — which is a materially worse outcome than one extra boolean, but not a disqualifying one.

**F2 — mixed bounded/direct target selections.**

Re-reading `validateUnitExecutionEntries` confirms the mechanism precisely. The function has no mixed-selection concept. Entries are checked one at a time in a loop, and a mixed list is refused today only because the non-batch member trips `hasBatching && !allowedUnitExecutionPartition` at the bottom of the loop — the same check both positions remove (`.claude/hooks/validation/validate-parallel-execution.ts`). Rule 5 would therefore add a refusal, in the change that removes one, with no shipped case demonstrating the ownership ambiguity it names.

Re-grounding the counter-example strengthens it and moves the defect earlier than rule 5. The `mockups` phase of `advertising-landing-page` declares `prep/variant-planner`, `validation/above-the-fold`, and `validation/mobile-first` in one ordered list (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`), and `prep/variant-planner` is a listed `allowed_prep` entry on `design-create-mockup` (`.claude/skills/design-create-mockup/SKILL.md`). B's rule 3 states that an `allowed_prep` entry "selects the bounded-lane prep surface directly." Combined with B's whole-handoff classification, that alone pulls the phase into the mandate, at which point the two `validation/*` co-entries are refused — before rule 5 is consulted. So the fork is not only about rule 5's wording. The load-bearing question is whether `allowed_prep` membership is a *gate-firing signal* or an *admission list consulted inside a fired gate*.

It should be the second, and B's own round-1 evidence is the reason. B counted that nine of the ten shipped `allowed_prep` entries declare none of `manifest_path`, `batch_assignments_path`, or `unit_spec_path` as inputs. That count refuted my round-1 claim that allowed-prep targets carry unit-lane keys, and I accept the correction — but it also refutes treating prep membership as proof of unit work, because a prep target that consumes no unit-lane artifact is, on B's own measurement, not carrying unit inventory. `prep/variant-planner` plans variants; nothing about dispatching it says the run is per-item.

That resolves what my round-1 position left loose. `allowed_prep` is not vestigial under evidence gating and it is not a firing signal either: it is the author-controlled list of prep targets that remain legal *inside* a dispatch that already carries unit evidence. Under a dispatch with `work.items`, an unlisted prep target still fails, which is exactly what `test-batch-prep-enforcement.ts` asserts today (`.claude/hooks/tests/test-batch-prep-enforcement.ts`). Under a dispatch with no unit evidence, a prep target is ordinary direct work like any other authored subroutine. That reading keeps B's rule 3 meaningful, keeps my rule 2 meaningful, and lets the shipped `mockups` phase pass as written.

**Position on F2: drop rule 5, and read `allowed_prep` membership as an admission list rather than a gate-firing signal.** If synthesis keeps a mixed-selection refusal anyway, it must be narrowed to "a `batch/*` or `units/*` target co-listed with a target that is neither bounded nor in `allowed_prep`," and the `advertising-landing-page` `mockups` phase must ship as an explicit passing fixture. I would still not add it in this issue: it is a new policy with no demonstrated harm, and the issue's risk budget is better spent on the reachability sweep and the negative cases.

**What I concede outright.** B's nine-of-ten `allowed_prep` measurement is correct and my round-1 justification for `allowed_prep` was wrong. B's 96/8/16/72 recount is correct and the currently blocked set is 62, not 72 — already folded into the shared brief. The `manifest_path` evidence rule is gone. Scoping key detection to `unit_execution` pattern declarations is withdrawn. B's duplicate-authority argument against a second allowlist supersedes my maintenance-burden argument and should be the reason recorded in synthesis.

**What remains for synthesis to settle.** Only F1's two-key rule. F2 I regard as resolvable on the evidence above without a further round: the shipped blueprint decides it, and the `allowed_prep` reading that saves the phase is one B's own count supports.

## Fidelity Audit

Not applicable until implementation synthesis exists.

## Addendum Log

- 2026-08-07 - Slot A independent planning position written after the position interview. Operator locks 1-A, 2-A, 3-A applied.
- 2026-08-07 - Slot A rebuttal round 2 answered the frozen fork brief `F-round2-mandate-scope`. F1 held with the evidence set narrowed to the two literal keys `unit_spec_path` and `batch_assignments_path`, backed by a shipped-catalog enumeration showing zero false-positive surface. F2 answered by rejecting rule 5 and reclassifying `allowed_prep` membership as an admission list rather than a gate-firing signal. Conceded: the nine-of-ten `allowed_prep` input measurement, the 62-not-72 recount, `manifest_path` as evidence, and manifest-pattern-derived key detection.
