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
- **The blast radius is materially larger than the seed states.** All seven `unit_execution` skills declare `batching`, so every non-batch, non-`units`, non-`allowed_prep` subroutine they ship is unreachable — not only `phases/*`. Counted across the seven skills: 72 unreachable subroutines, of which 8 are `phases/whole-skill-*`. The remainder are `validation/*`, `planning/*`, `finalize/*`, `build/*`, `research/*`, `targeted/*`, `analysis/*`, `extraction/*`, `structure/*`, `seo/*`, `conversion/*`, `checks/*`, `reporting/*`, `definition/*`, `patterns/*`.
- **Three of four `technical-seo-audit` phases are undispatchable, not two.** `seo-analysis` declares `validation/spider-findings-ingest` and `validation/spider-findings-triage`; partition `validation` is outside the allowed set, so it is refused on the partition branch just as `seo-spider-preflight` and `seo-spider-crawl` are refused on the empty-entries branch.
- Undispatchable phases in the other shipped blueprints, confirmed by reading their frontmatter: `wireframing` (no subroutines), `content-writing-prep` and `content-writing-execution` (no subroutines), `seo-planning` (`planning/*`), `seo-validation` (`validation/*`), `mockups-refine` (`phases/whole-skill-mockup-refine`) in `local-business-website`, `ecommerce-website`, and `national-brand-website`; `mockups` (`validation/above-the-fold`, `validation/mobile-first`) and `mockups-refine` in `advertising-landing-page`.
- `test-audit-technical-seo` publishes a scope-to-subroutine mapping table (`setup` -> `phases/whole-skill-setup`, `crawl` -> `phases/whole-skill-crawl`, ...) that the mandate makes unusable from both directions: declaring the scope with no subroutines hits the empty branch, and declaring the mapped subroutine explicitly hits the partition branch.
- The handoff envelope already carries `scope` (`handoff-schema.md`), and the validator ignores it entirely. This is the nearest existing primitive for a scope-aware firing condition.
- `validateNonParallelizableSkill` calls the same entry validation with `parallelOverride` hardcoded to `null`, so a `unit_execution` skill without `parallelizable: true` would have no escape at all. None of the seven is currently in that state, but the asymmetry is live in the code.

## Judge Synthesis

Pending. Both slots write independent positions first.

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
- The seed states "eight unreachable subroutines" and "two of four phases." Live counts are 72 unreachable non-batch subroutines and three of four phases (diverged; the seed undercounts because it scopes the problem to the `phases/*` partition rather than to all non-batch partitions).
- `.claude/docs/reference-index.md` rows for `validate-parallel-execution.ts`, `skill-shape-contract.md`, `parallel.md`, `handoff-schema.md`, and `technical-seo-audit.md` match live reality; no index drift observed.
- The bounded-batching rationale and its enforcement against genuine per-item work are internally consistent and correct; the conflict is the mandate's reach into non-unit dispatches, not the batching policy (confirmed).

## Addendum Log

- 2026-08-07 - Imported from `issues/open/unit-execution-mandate-overreach.md`. Grounding anchors re-resolved against live surfaces; the seed's scope figures were corrected upward (8 -> 72 unreachable subroutines; 2 -> 3 undispatchable `technical-seo-audit` phases) and recorded under `## Findings` and `## Doc/Code Tensions`.
- 2026-08-07 - Operator scope lock (position interview): the fix targets the general firing condition, not the `phases/*` partition. All 72 shipped non-batch subroutines across the seven `unit_execution` skills must be reachable through a legal dispatch; the seed's `phases/*`-only framing of the acceptance criteria is superseded.
- 2026-08-07 - Operator scope lock (position interview): manifest and blueprint repairs required by the chosen fix ship inside this issue, and the acceptance criteria are proven against all five affected shipped blueprints, not `technical-seo-audit` alone.
- 2026-08-07 - Operator scope lock (position interview): the `authorized_by` acceptance criterion is out of scope. Restoring override rarity is the fix; defining and enforcing valid override authority is a separate issue. Planning synthesis must drop that criterion rather than carry it unmet.
