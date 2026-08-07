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
- **Decision trigger**: Planning is decided when the phase names (a) the enforcement boundary that replaces "skill declares batching" as the mandate's firing condition, (b) which non-batch partitions become legally dispatchable and by what author-controlled mechanism, (c) whether shipped blueprints and skill manifests are repaired in scope, and (d) what happens to `authorized_by`.

## Scope

1. **Mandate firing condition** — `validate-parallel-execution.ts` currently promotes a skill-scope `unit_execution.batching` declaration into a per-dispatch obligation. Decide the replacement discriminator (resolved scope, resolved subroutine partition, presence of unit inventory, author-declared allowlist, or a combination).
2. **Empty-subroutines branch** — decide whether an omitted/empty `handoff.subroutines` on a `unit_execution` skill stays a mandate violation or returns to the documented delegation encoding.
3. **Non-batch partition reachability** — decide how a skill author declares which of its non-batch entrypoints are legitimate direct dispatches, and the breadth of that admission.
4. **Contract-surface reconciliation** — `skill-shape-contract.md#parallel-execution-mandate-carve-out` currently states the refusal the validator implements; `#omitted-target-local-planning` and `handoff-schema.md` state the delegation the validator refuses. Whichever direction is taken, exactly one of these must change.
5. **Regression fence** — a test asserting that every subroutine a skill ships is reachable under that skill's own declared mandate.
6. **`authorized_by` semantics** — decide whether restoring override rarity is sufficient, or whether the field's authority requirement is separately defined and enforced.

## Non-Goals

- Changing the bounded-batching policy itself (`units_per_agent_per_round`, batch-input requirements, `unit_spec_path` requirement).
- Changing the `parallel_mode: internal` control plane or the `phases/whole-skill-default` rule for internal-parallel skills.
- Solving the two sibling contract failures blocking other phases of `technical-seo-audit`.

## Deliverables

- A decided enforcement model for `unit_execution` dispatch, with named decision IDs.
- The list of surfaces that change: hook, skill manifests, contract docs, blueprints, tests.
- Acceptance criteria expressed as concrete dispatch cases that must pass and must still fail.

## Inputs Reviewed

- `issues/open/unit-execution-mandate-overreach.md` (imported seed; `seed_path` in `state.yaml`)
- `.claude/hooks/validation/validate-parallel-execution.ts`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/orchestrator/parallel.md`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` and the four website/landing-page blueprints
- The seven `unit_execution` skill manifests and their `subroutines/` trees

## Findings

Carried from the seed and re-resolved against live surfaces during import:

- The allowed-partition set is closed by construction. `isBatchSubroutine` matches `batch/*`, `partition === 'units'` matches `units/*`, and `isAllowedPrepSubroutine` returns `false` for any path not starting with `prep/` — so `allowed_prep` can never admit a non-`prep` target (`.claude/hooks/validation/validate-parallel-execution.ts`).
- The empty-entries branch refuses every `unit_execution` skill regardless of `batching`, because the `hasBatching` guard is applied only to the per-entry partition check, not to the zero-entry refusal (`.claude/hooks/validation/validate-parallel-execution.ts`).
- **The blast radius is materially larger than the seed states.** All seven `unit_execution` skills declare `batching`, so every non-batch, non-`units`, non-`allowed_prep` subroutine they ship is unreachable — not only `phases/*`. Counted across the seven skills: 96 subroutine files, of which 8 are `batch/*`, 16 are `units/*`, and 72 are non-batch. Ten of the 72 are listed in `allowed_prep` and pass today, so the currently unreachable set is 62, of which 8 are `phases/whole-skill-*`. The remainder are `validation/*`, `planning/*`, `finalize/*`, `build/*`, `research/*`, `targeted/*`, `analysis/*`, `extraction/*`, `structure/*`, `seo/*`, `conversion/*`, `checks/*`, `reporting/*`, `definition/*`, `patterns/*`.
- **Three of four `technical-seo-audit` phases are undispatchable, not two.** `seo-analysis` declares `validation/spider-findings-ingest` and `validation/spider-findings-triage`; partition `validation` is outside the allowed set, so it is refused on the partition branch just as `seo-spider-preflight` and `seo-spider-crawl` are refused on the empty-entries branch.
- Undispatchable phases in the other shipped blueprints, confirmed by reading their frontmatter: `wireframing` (no subroutines), `content-writing-prep` and `content-writing-execution` (no subroutines), `seo-planning` (`planning/*`), `seo-validation` (`validation/*`), `mockups-refine` (`phases/whole-skill-mockup-refine`) in `local-business-website`, `ecommerce-website`, and `national-brand-website`; `mockups` (`validation/above-the-fold`, `validation/mobile-first`) and `mockups-refine` in `advertising-landing-page`.
- `test-audit-technical-seo` publishes a scope-to-subroutine mapping table (`setup` -> `phases/whole-skill-setup`, `crawl` -> `phases/whole-skill-crawl`, ...) that the mandate makes unusable from both directions: declaring the scope with no subroutines hits the empty branch, and declaring the mapped subroutine explicitly hits the partition branch.
- The handoff envelope already carries `scope` (`handoff-schema.md`), and the validator ignores it entirely. This is the nearest existing primitive for a scope-aware firing condition.
- `validateNonParallelizableSkill` calls the same entry validation with `parallelOverride` hardcoded to `null`, so a `unit_execution` skill without `parallelizable: true` would have no escape at all. None of the seven is currently in that state, but the asymmetry is live in the code.

## Judge Synthesis

Pending. Both slots write independent positions first.

## Frozen Fork Brief - F-round2-mandate-scope

Temporary section written at round-2 classification. Both slots read this brief and their own consultant file, do not read the peer's round-2 response, and answer under `### Rebuttal Round 2` inside their existing `## Rebuttal Addendum`. Final synthesis replaces this section with structured preservation in `## Addendum Log`.

Round 1 converged on the load-bearing decision: the mandate fires from per-dispatch evidence rather than the skill's `unit_execution.batching` capability declaration; no second manifest allowlist is added; batch-input, unit-spec, and allowed-prep checks stay unchanged inside the fired gate; `parallel_mode: internal` and the `phases/whole-skill-default` rule are untouched; the carve-out in `skill-shape-contract.md` and the `parallel.md` runbook move with the hook; `authorized_by` authority semantics stay out of scope. Two disagreements survive that change observable dispatch outcomes.

### Fork F1 - Does an explicit unit-lane input key, absent `work.items`, constitute unit evidence?

Unresolved choices: whether `handoff.inputs.unit_spec_path` or `handoff.inputs.batch_assignments_path`, present on a dispatch whose `work.items` is empty and whose targets are all non-batch, fires the unit-execution gate.

Quoted round-1 claims:

- Slot A, `planning/a.md` `### Rebuttal Round 1`: "I concede `manifest_path` and hold the rest. `unit_spec_path` and `batch_assignments_path` are not generic: each exists solely to serve the bounded lane, and the validator already treats them that way ... A dispatch carrying either key is carrying unit-lane state by construction."
- Slot A, same section: "a controller that resolves a unit spec and then dispatches one agent per unit at `targeted/apply-change` with `unit_spec_path` in inputs and no `work.items` is classified as non-unit work and allowed — N spawns, no batching, no notice, no override."
- Slot B, `planning/b.md` `### Rebuttal Round 1`: "`work.items` is the envelope's declared enforcement inventory and is passed to `validateParallelExecution` through a dedicated typed extraction path, while `handoffInputs` is an open skill payload whose key names carry skill-local meaning."
- Slot B, same section: "If a controller performs real unit work, the contract requires it to encode that inventory in `work.items` rather than asking the validator to guess from arbitrary `inputs` names."

Consequence: the two models differ on exactly one dispatch shape — empty `work.items`, non-batch targets, a unit-lane input key present. Slot A's model refuses it with `PARALLEL_EXECUTION_MANDATE_VIOLATION`; slot B's model allows it as ordinary direct work. Slot A's model closes an N-spawn bypass that requires no bounded target; slot B's model keeps the classifier reading only envelope-typed fields and accepts the bypass as a controller-contract obligation enforced by documentation and fixtures rather than by the hook. A false positive under slot A's model re-creates the present defect on a narrower surface; a false negative under slot B's model leaves the amplification the mandate exists to prevent reachable.

Evidence on record from round 1, both directions: slot A's `manifest_path` concession is already made and is not part of this fork. Slot B established that nine of the ten shipped `allowed_prep` entries declare none of these keys as inputs, and that `unit_execution` declares path *patterns* rather than a typed pattern-to-input-key mapping. Slot A established that `hasUnitSpecPath` reads `unit_spec_path` for no other purpose and `validateBatchInputs` requires `batch_assignments_path` for no other purpose, and that `handoff-schema.md` `## Parallel Execution` justifies reading `work.items.length` rather than prompt text on the ground that self-reported intent is not trustworthy for enforcement. Neither slot has yet addressed whether an absent `work.items` is or is not the same class of self-report.

### Fork F2 - Is a mixed bounded/direct target selection refused?

Unresolved choices: whether a handoff whose ordered `subroutines` list combines a bounded-lane entry (`batch/*`, `units/*`, or a listed `allowed_prep` target) with a non-batch target is refused, allowed, or refused only under a narrower condition.

Quoted round-1 claims:

- Slot B, `planning/b.md` `# Recommended Direction` item 5: "Keep mixed bounded/direct selections refused. A handoff should not combine `batch/*` or `units/*` with an unrelated direct procedure and thereby blur which execution contract owns the run."
- Slot B, same position, dispatch matrix row 4: "`any | allowed prep | allow with existing prep contract`."
- Slot A, `planning/a.md` `### Rebuttal Round 1`: "rule 5 is a *new* refusal — nothing in `validateUnitExecutionEntries` today refuses a selection for being mixed ... the added behavior has no shipped case demonstrating the harm it prevents."
- Slot A, same section: "If it is kept, it must be narrowed to 'bounded target plus a target that is neither bounded nor listed in `allowed_prep`,' and the `advertising-landing-page` phase must be an explicit passing fixture."

Consequence: one shipped blueprint phase sits on the boundary. The `mockups` phase of `advertising-landing-page` declares `prep/variant-planner`, `validation/above-the-fold`, and `validation/mobile-first` in one ordered list (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:51-57`), and `prep/variant-planner` is a listed `allowed_prep` entry on `design-create-mockup` (`.claude/skills/design-create-mockup/SKILL.md:91-93`). Under a strict reading of slot B's rule 5 combined with slot B's rule 3 (an allowed-prep entry selects the bounded lane directly), that phase is refused after the fix, which contradicts the operator lock that acceptance is proven against all five affected blueprints as written. Under slot A's model the gate does not fire for that phase at all, because it carries no `work.items`, so the mixed shape is never reached. The fork is not only whether mixed selections are harmful; it is whether the mandate introduces a refusal that does not exist in `validateUnitExecutionEntries` today, in the same change that removes one.

Evidence on record from round 1: slot B has not responded to the `advertising-landing-page` counter-example, which was raised in slot A's rebuttal. Slot B's own matrix row 4 and rule 5 have not been reconciled with each other. Neither slot has produced a shipped or hypothetical case where a mixed selection produces the ownership ambiguity rule 5 names.

## Decision

Pending planning synthesis.

## Dependencies

- Sibling issues `output-declaration-unrepresentable` and `intra-phase-dependency-undispatchable` touch the same blueprint and produce the same fabrication pressure. Coordinate scope so the three do not overwrite each other's blueprint edits; they remain separate issues.

## Detailed Checklist

Pending planning synthesis. Draft workstreams:

- **W1 Enforcement model**: decide firing condition; specify the exact branch changes in `validate-parallel-execution.ts`.
- **W2 Author-controlled admission**: decide the manifest surface a skill uses to declare legitimate non-batch entrypoints; specify how it composes with `allowed_prep`.
- **W3 Contract reconciliation**: decide which of `skill-shape-contract.md#parallel-execution-mandate-carve-out`, `#omitted-target-local-planning`, and `handoff-schema.md` is amended, and to what wording.
- **W4 Manifest and blueprint repair**: decide whether the seven manifests and the affected blueprint phases are edited in this issue's scope.
- **W5 Regression fence**: reachability test over shipped subroutines versus declared mandate.
- **W6 Override authority**: decide the disposition of `authorized_by`.

## Acceptance Criteria

Carried from the seed, pending sharpening by planning:

- A blueprint phase declaring no subroutines dispatches on a `unit_execution` skill without an override.
- The shipped `phases/*` subroutines on `design-create-components`, `design-create-mockup`, and `test-audit-technical-seo` are reachable through a legal dispatch.
- All four phases of `technical-seo-audit` dispatch as written.
- Genuine per-item work on the same skills still enters the batching lane and is still refused when it tries to bypass it.
- A test asserts that every subroutine a skill ships is reachable under that skill's own declared mandate.
- `authorized_by` on `parallel_override` is only satisfiable by an actual authorizing decision.

## Done Means

Planning is done when both consultant positions and all owed rebuttal rounds exist, synthesis records numbered decisions covering W1-W6, and the acceptance criteria are restated as concrete pass/fail dispatch cases.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the validator, contract, and blueprint rows.
- `.claude/hooks/validation/validate-parallel-execution.ts` - live enforcement contract for the mandate, the allowed-partition set, the empty-entries branch, and override acceptance.
- `.claude/workflow/skill-shape-contract.md` - durable contract for `handoff.subroutines` semantics, blueprint phase target encoding, and the parallel-execution mandate carve-out.
- `.claude/workflow/orchestrator/handoff-schema.md` - envelope field definitions for `subroutines`, `scope`, and `options.parallel_override`.
- `.claude/workflow/orchestrator/parallel.md` - runbook framing of the mandate and its override as the sole compatibility path.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` - the reported failing blueprint; source of the phase declarations.
- `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` - additional shipped blueprints declaring phases against affected skills.
- `.claude/skills/{arch-create-wireframe,write-content,design-create-compositions,test-audit-deliverable,design-create-mockup,design-create-components,test-audit-technical-seo}/SKILL.md` and their `subroutines/` trees - the seven `unit_execution` manifests and the shipped subroutine inventory used for the reachability count.

## Doc/Code Tensions

- `handoff-schema.md` and `skill-shape-contract.md#omitted-target-local-planning` document omitted/empty `subroutines` as delegating local planning to `SKILL.md`, while `validateUnitExecutionEntries` refuses zero entries on every `unit_execution` skill. The documented default encoding is unavailable on those skills (diverged).
- The seed records the doc/code tension as "validator versus skill subroutine tables." Re-resolved: `skill-shape-contract.md#parallel-execution-mandate-carve-out` explicitly states that `phases/*`, `finalize/*`, `analysis/*`, `validation/*`, `build/*`, and `targeted/*` are refused, so the validator matches that section. The real divergence is between that carve-out and (a) the shipped subroutine catalogs of the seven skills and (b) the delegation rule in the same document (diverged; resolved term: this is a contract-internal contradiction, not a validator bug alone).
- `parallel.md` and `skill-shape-contract.md` frame `options.parallel_override` as a compatibility carve-out for collapsed runs, while it is the only route through three of four phases of the shipped `technical-seo-audit` blueprint and through named phases of four other shipped blueprints (diverged).
- `handoff-schema.md` requires `authorized_by` on `parallel_override` without defining what constitutes valid authority, while the mandate's reach makes the field mandatory where no authorizing decision exists (underspecified).
- The seed states "eight unreachable subroutines" and "two of four phases." Live counts are 62 currently unreachable subroutines out of 72 non-batch entries, and three of four phases (diverged; the seed undercounts because it scopes the problem to the `phases/*` partition rather than to all non-batch partitions).
- `.claude/docs/reference-index.md` rows for `validate-parallel-execution.ts`, `skill-shape-contract.md`, `parallel.md`, `handoff-schema.md`, and `technical-seo-audit.md` match live reality; no index drift observed.
- The bounded-batching rationale and its enforcement against genuine per-item work are internally consistent and correct; the conflict is the mandate's reach into non-unit dispatches, not the batching policy (confirmed).

## Addendum Log

- 2026-08-07 - Imported from `issues/open/unit-execution-mandate-overreach.md`. Grounding anchors re-resolved against live surfaces; the seed's scope figures were corrected upward (8 -> 72 unreachable subroutines; 2 -> 3 undispatchable `technical-seo-audit` phases) and recorded under `## Findings` and `## Doc/Code Tensions`.
- 2026-08-07 - Operator scope lock (position interview): the fix targets the general firing condition, not the `phases/*` partition. All 72 shipped non-batch subroutines across the seven `unit_execution` skills must be reachable through a legal dispatch; the seed's `phases/*`-only framing of the acceptance criteria is superseded.
- 2026-08-07 - Operator scope lock (position interview): manifest and blueprint repairs required by the chosen fix ship inside this issue, and the acceptance criteria are proven against all five affected shipped blueprints, not `technical-seo-audit` alone.
- 2026-08-07 - Round-2 classification (slot A, synthesizing slot): `orchestrator.rebuttal_rounds: auto` resolved to `required`. Two surviving disagreements change observable dispatch outcomes and are frozen as F1 (unit-lane input keys as evidence absent `work.items`) and F2 (refusal of mixed bounded/direct target selections). Both slots owe `### Rebuttal Round 2` before synthesis.
- 2026-08-07 - Grounding correction accepted into the shared brief from `planning/b.md`: the seven trees hold 96 subroutine files (8 `batch/*`, 16 `units/*`, 72 non-batch). Ten of the 72 are listed in `allowed_prep` and already pass today, so the currently blocked set is 62, not 72. Acceptance scope is unchanged: all 72 non-batch entries must be reachable through a legal dispatch.
- 2026-08-07 - Operator scope lock (position interview): the `authorized_by` acceptance criterion is out of scope. Restoring override rarity is the fix; defining and enforcing valid override authority is a separate issue. Planning synthesis must drop that criterion rather than carry it unmet.
