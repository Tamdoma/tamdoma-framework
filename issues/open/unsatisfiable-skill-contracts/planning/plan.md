# Planning Brief

Seed: `issues/open/unsatisfiable-skill-contracts.md`

## User Intent Snapshot

- Requested change: Make the shipped Lens connector skill's declared contracts mutually satisfiable — fix the partner-identity comparison field, the log-write refusal, and the failing shipped fixtures — and add closure checks so these defect classes fail at verification time, not operator invocation time.
- Outcome sought: A correctly activated install can run every connector subroutine end-to-end, write its execution log, and pass the framework's own validators, with no operator edits to frontmatter, hooks, hook state, or the registry.
- Why this matters now: The shipped skill is unusable as delivered on any tenant whose partner id differs from its display name (the normal case), and the halt it emits recommends a destructive identity rewrite.
- Constraints and exclusions: The stored partner identity stays the partner `id`; enforcement gates must not be weakened to admit broken declarations; the doctor preflight stays read-only; no per-install remediation.
- Decision trigger: The four repair postures are operator-locked; both consultants have debated one rebuttal round; this synthesis resolves all remaining forks. Planning advances on operator approval of this brief.

## Observed Symptom

Three gates refuse the connector as shipped, and the consult passes established their true dependency structure:

1. **Identity comparison refuses a correct identity.** `connectors/doctor` Step 3 confirms "the returned partner `name` matches the partner YAML `name`" — but the YAML `name` field contractually holds the Lens partner `id` ("not the Lens display `name`", per the producing skill). Any tenant whose id and display name differ halts with `INVALID_PARTNER_IDENTITY`, whose remediation names the destructive correction lane.
2. **The skill cannot lawfully write its own execution log outside a declared-output window.** `dev-lens-connector` frontmatter declares `output-type: artifact`; the no-window canonical `logs/<category>/<skill>/` lane admits a write only when the owning skill's registry `outputType` is `log` (`validate-orchestrator-work.ts:241`). A validated dispatch *does* open a declared-output window that admits the handoff's exact `outputs.log_path` regardless of output type — but defect 3 prevents any dispatch from validating, so the window never opens. Defect 3 is upstream of defect 2.
3. **The shipped fixtures fail the canonical handoff validator, more broadly than the seed stated.** `client-review.json` and `verify-closures.json` omit the required deliverable output *and* the required canonical identity fields `id` and `skill` (`validateHandoffIdentity`, `validate-handoff-schema.ts:1116-1128`). They pass today only because the connector's fixture runner uses a local duplicate envelope validator that checks a subset of the canonical rules (`verify-connector-fixtures.ts:88-102`).

## Expected Behavior

- An identity recorded per the activation skill's contract passes doctor's verification for any tenant whose partner id and display name differ.
- Every connector subroutine can write its execution log to its handoff's declared log path unmodified, via the canonical log lane, with no dependency on an open window.
- Every shipped handoff fixture passes the canonical handoff validator (not a local subset duplicate); log-only handoffs validate without fabricated deliverables.
- Verification-time closure checks catch: declared output type vs required write lanes; producer-defined field vs consumer comparison field for shared state; shipped fixtures vs their canonical validators.

## Violated Intent / Broken Systemic Contract

**A shipped skill's declared contracts must be mutually satisfiable and must agree with the enforcement surfaces that gate them.** Three sub-contracts broken: producer/consumer field agreement, output-type/write-lane closure, fixture/validator closure. The gates are working; the declarations are wrong. The deeper pattern is a missing closure check between a skill's declarations and the gates that enforce them — compounded by a duplicate local validator that let the drift ship silently.

## Scope

- The producer/consumer field-agreement defect in the partner-identity verification path (`connectors/doctor` Step 3) plus its executable fixture gate.
- The output-type/write-lane closure defect: the no-window canonical log lane's `outputType === 'log'` condition.
- The fixture/validator closure defect: canonical-envelope completion of all Lens handoff fixtures and replacement of the connector runner's duplicate envelope validator with the canonical one.
- An explicit per-subroutine handoff-output posture so log-only handoffs validate lawfully.
- The missing automated closure checks, built by extending the existing live scanners plus one new shared fixture scanner.
- A framework-wide sweep: the closure checks run against every shipped skill; surfaced defects of the three classes are fixed within this issue (operator-locked).
- Documentation updated with behavior: `.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`, affected skill prose, and touched `.claude/docs/reference-index.md` rows.

## Non-Goals

- Settling install-specific state: no per-install partner YAML, credential, or environment remediation.
- Changing what `admin-activate-partner` stores — the partner `id` remains the addressing identifier.
- Weakening any enforcement gate to admit broken declarations.
- Adding write behavior to the read-only doctor preflight.
- Flipping the connector's `output-type` to `log` as the defect-2 repair (rejected in grill round 1 in favor of the universal log lane).
- Changing the declared-output window mechanism — it remains the path-scoped authority for handoff-declared outputs.
- Promoting the closure checks to fully blocking for non-Lens skills — follow-up work after the fleet is clean.
- Modeling shared-state bindings beyond the one known partner-identity pairing — the sweep reports other unbound pairings; it does not model them here.

## Deliverables

- Corrected `connectors/doctor` Step 3 comparison (stored value vs partner record `id`), the comparison field named explicitly in both skills' prose, and positive/negative fixtures in the connector runner proving the executable comparison.
- `decideSkillOutputPath` amended: canonical-log-lane admission on exact skill-name and category match, independent of `outputType`; all other classifications preserved.
- A typed `handoff_output_mode: log-only` subroutine-frontmatter posture loaded by `subroutine-registry.ts`; the canonical validator exempts the deliverable requirement only when the handoff explicitly selects subroutines and every selection declares that posture.
- All Lens handoff fixtures completed to the canonical envelope; `client-review.json` declares its real `outputs.deliverable_dir`; `verify-closures.json` stays log-only; the connector runner validates through `validateHandoffSchema` plus Lens-specific checks.
- Closure checks: extended `scanLiveWriteLaneReachability()` (universal-log probe), extended `scanLiveProducerConsumerBindings()` (discriminated shared-state field binding), and one new shared handoff-fixture scanner under the hook validation/test boundary — blocking for the Lens path, structured warnings elsewhere.
- Full-fleet sweep record with each finding fixed, recorded as out-of-class, or escalated.
- Documentation updates matching the changed behavior.

## Inputs Reviewed

- Seed report: `issues/open/unsatisfiable-skill-contracts.md` (imported; `seed_path` in `state.yaml`).
- All eleven seed grounding anchors re-resolved against live surfaces during import.
- Both consultant independent positions plus both rebuttal addendums (one round, as required).
- Live re-verification during rebuttal and synthesis passes of every novel consultant claim (existing scanners, identity-field requirement, duplicate connector validator, verify-closures scratch write).

## Findings

- `connectors/doctor.md` Step 1 (line 29) correctly describes the YAML `name` as "holding the Lens partner id"; Step 3 (line 51) then compares the returned partner `name` against it. The defect is internal to one subroutine file's two steps. The live Lens parser preserves both `id` and `name`, so an unambiguous `record.id` comparison is available (`integrations/lens/shared.ts`).
- `admin-activate-partner/SKILL.md` (lines 52, 62, 85) states three times that the stored value is the partner `id`, used for login and `/v1/partners/{partnerId}` addressing. The producing contract is unambiguous.
- `validate-orchestrator-work.ts:241` admits the canonical log lane only on exact-skill-name, category-matched, `outputType === 'log'` registry contracts; the declared-output window override (`:329`) admits handoff-declared exact paths, including `outputs.log_path`, once a validated dispatch opens it (`declared-output-window.ts:53`, `pretool-task.ts:56-57`). The window never opens for the connector because its fixtures/handoffs fail canonical validation — the dependency chain that orders the repairs.
- `validate-handoff-schema.ts` requires non-empty `id` and `skill` (`validateHandoffIdentity`, 1116-1128) and exactly one deliverable output (1150-1156). Every Lens handoff fixture omits `id`/`skill`; the two nominally valid ones also omit the deliverable. The connector runner's local `validateHandoff` (`verify-connector-fixtures.ts:88-102`) duplicates only a subset of the canonical rules, which is how the drift shipped.
- "Read-only" prose is unsafe as validator authority: `verify-closures.md` calls itself "a read-only audit" (line 27) yet its runner writes `verify-closures.latest.json` to the integration-owned scratch directory (line 41); provision and publish write durable `_lens-review/` state. Only an explicit declared posture can carry the exemption.
- The framework already ships live closure scanners: `scanLiveWriteLaneReachability()` (direct-log probe currently gated on `outputType !== 'log'`, `validate-write-lane-reachability.ts:91`) and `scanLiveProducerConsumerBindings()` (`validate-producer-consumer-bindings.ts:155`), with `ProducesConsumerBinding` typed on `ProducesEntry.consumers` (`contracts.ts:36-46`), reached through `hooks:verify` / `framework:verify`. New standalone runners would duplicate existing owners.

## Judge Synthesis And Decision

Both consultants independently found the same load-bearing fact (the declared-output window already admits declared log paths; defect 3 starves it), and the rebuttal round converged rather than diverged. The synthesis adopts each side's strongest elements; no fork required operator escalation.

**Settled (operator-locked, unchanged):** universal log lane for defect 2; log-only handoff shape for defect 3; warn-first closure-check rollout; full fleet sweep with in-issue fixes.

**Fork resolutions from the rebuttal round:**

1. **Repair order — Claude's ordering adopted (Codex concurred in rebuttal).** Defect 1 first (mechanical), then defect 3 (canonical handoff validity, which also restores the window path), then defect 2 (gate change). Both writer paths — window-admitted and canonical-lane — must be regression-proven.
2. **Universal log lane mechanism — agreed by both.** Remove only the `outputType === 'log'` condition from `decideSkillOutputPath`'s canonical-log branch; keep exact-name lookup, category match, malformed-entry refusal, and all deliverables/qa/browser-automation classifications; leave the window untouched. Frame in docs as a static-contract simplification, not the sole enabler of connector logging.
3. **Log-only declaration surface — Codex's placement adopted, with Claude's guard.** A typed `handoff_output_mode: log-only` field in subroutine frontmatter, loaded by the existing `subroutine-registry.ts` (not `produces`, whose vocabulary is output keys/paths; not `inputs.variants`, whose vocabulary is required inputs). The validator exempts the deliverable only when the handoff explicitly selects subroutines and every selection declares the posture; empty, mixed, locally planned, or undeclared selections keep the requirement. Guard: the closure check cross-verifies declared posture against declared outputs — a log-only subroutine must not carry a deliverable-class output declaration — so the field cannot drift.
4. **Closure-check substrate — Codex's reuse adopted (Claude withdrew new runners).** Extend `scanLiveWriteLaneReachability()` to probe canonical logs for every valid registered skill; extend the `ProducesConsumerBinding` model with a discriminated shared-state field case (`stored_field`/`record_field`) verified by `scanLiveProducerConsumerBindings()`; add only the genuinely missing shared handoff-fixture scanner under the same hook validation/test boundary. The Lens fixture runner switches to `validateHandoffSchema` plus Lens-specific layering.
5. **Binding minimality — Claude's boundary adopted.** The binding extension lands as the minimal discriminated variant needed for the partner-identity pairing; the fleet sweep only *reports* unbound shared-state pairings elsewhere (warn lane). Registry metadata proves declaration agreement; connector fixtures prove the executable comparison — metadata alone is not claimed to prove runtime behavior.
6. **Fixture normalization order — Codex's diagnostic rule adopted.** Complete the canonical envelope (`id`, `skill`, mode/output/confirmation fields as applicable) on every Lens fixture first, then require nominal fixtures to pass canonically and each `invalid-*` fixture to fail *for its named diagnostic*, not merely fail.
7. **Sweep bounding — merged.** Mechanically equivalent in-class findings are fixed in this issue; out-of-class failures are recorded, not absorbed; a finding whose fix requires a new semantic contract or changes runtime ownership escalates to the operator. Warn findings carry stable finding codes so warn-first cannot decay into permanent noise.

## Detailed Checklist

- [ ] Workstream A — field agreement (first):
  - [ ] Change `connectors/doctor.md` Step 3 to compare partner YAML `name` against the partner record's `id`; name the comparison field explicitly in both `admin-activate-partner/SKILL.md` and `connectors/doctor.md` prose.
  - [ ] Verify `INVALID_PARTNER_IDENTITY` fires only on genuine mismatch and never recommends rewriting a correct identity.
  - [ ] Add connector-runner fixtures: positive (id matches, display name differs) and negative (id mismatch) proving the executable comparison targets `record.id`.
- [ ] Workstream B — canonical handoff validity (second; restores the window path):
  - [ ] Add typed `handoff_output_mode: log-only` parsing to `subroutine-registry.ts`; closed value set; malformed values rejected.
  - [ ] Amend `validate-handoff-schema.ts` deliverable requirement: exempt only when the handoff explicitly selects ≥1 subroutine and every selection declares log-only; empty/mixed/local-planned/undeclared selections unchanged.
  - [ ] Mark `connectors/doctor` and `connectors/verify-closures` log-only; keep provision, publish, pull, resolve deliverable-bearing.
  - [ ] Complete every `fixtures/handoffs/*.json` to the canonical envelope (`id`, `skill`, and applicable mode/output/confirmation fields).
  - [ ] Move `client-review.json`'s real deliverable into `outputs.deliverable_dir`; keep `verify-closures.json` log-only.
  - [ ] Replace the connector runner's duplicate envelope validator with `validateHandoffSchema` plus Lens-specific target/input layering.
  - [ ] Assert each `invalid-*` fixture fails with its named diagnostic after envelope normalization.
- [ ] Workstream C — universal log lane (third):
  - [ ] Remove only the `outputType === 'log'` condition from `decideSkillOutputPath`'s canonical-log branch; preserve exact-name, category, malformed-entry, and all other classifications.
  - [ ] Prove every connector subroutine writes its execution log via the canonical lane; regression-prove both writer paths (canonical lane and declared-output window) against `test-declared-output-window.ts` and orchestrator-write tests, extended with an artifact-typed-skill log-write fixture.
- [ ] Workstream D — closure checks (warn-first):
  - [ ] Extend `scanLiveWriteLaneReachability()` direct-log probe from `outputType === 'log'` contracts to every valid registered skill; update `test-write-lane-reachability.ts`.
  - [ ] Extend `ProducesConsumerBinding` with the minimal discriminated shared-state field case (`stored_field`/`record_field`); register the partner YAML `name` → Lens record `id` pairing; teach `scanLiveProducerConsumerBindings()` to verify it; cover malformed bindings.
  - [ ] Add the shared handoff-fixture scanner (non-`invalid-*` fixtures pass `validateHandoffSchema`; `invalid-*` fixtures fail) under the hook validation/test boundary.
  - [ ] Add the posture/output cross-check: a log-only subroutine must not declare a deliverable-class output.
  - [ ] Wire severity: Lens-connector/activate-partner findings block; other skills emit structured warnings with stable finding codes.
- [ ] Workstream E — fleet sweep:
  - [ ] Run all closure checks against every shipped skill; record all findings with their codes.
  - [ ] Fix mechanically equivalent in-class findings in this issue; record out-of-class failures without absorbing them.
  - [ ] Escalate any finding whose fix requires a new semantic contract or changes runtime ownership.
- [ ] Workstream F — documentation:
  - [ ] Update `.claude/docs/validation.md` (canonical logs valid for every registered skill; window remains exact handoff authority), `.claude/workflow/orchestrator/handoff-schema.md` (log-only posture rule), affected skill prose, and touched `.claude/docs/reference-index.md` rows.
- [ ] Regression: `test-declared-output-window.ts`, `test-write-lane-reachability.ts`, `test-producer-consumer-bindings.ts`, handoff invariants/subroutine-contract tests, and the connector fixture runner pass; `bun run hooks:verify` and `bun run framework:verify` green.

## Acceptance Criteria

- An identity recorded per the activation skill's contract passes the connector's preflight for a tenant whose partner id and display name differ; the halt fires only on genuine mismatch and never recommends rewriting a correct identity.
- Every connector subroutine writes its execution log to the declared log path with no frontmatter/hook/registry/hook-state modification, via the canonical lane, proven for both writer paths.
- Every shipped Lens handoff fixture passes the canonical validator through the connector runner; all-log-only handoffs validate with only `outputs.log_path` and no fabricated deliverable; `client-review.json` declares its real deliverable; each `invalid-*` fixture fails for its named diagnostic.
- A verification check fails for each of the three closure classes when violated: blocking on the Lens connector path, structured warnings with stable codes elsewhere.
- The full-fleet run completes with every surfaced finding fixed, recorded out-of-class, or explicitly escalated.
- Documentation matches the changed behavior.

## Constraints And Exclusions

- The stored partner identity remains the addressing identifier; no fix changes what the producer stores.
- Enforcement gates are not weakened: the universal log lane admits only a skill's own exact-name, category-matched execution-log lane; deliverables/qa/browser-automation classifications and the declared-output window are unchanged.
- Log-only handoffs never declare fabricated deliverable values; the exemption requires explicit per-subroutine declared posture, never prose inference.
- The doctor preflight remains read-only.
- No fix requires operators to edit framework-owned frontmatter, hook code, hook state, or the registry.
- Excluded: per-install remediation; shared-state binding modeling beyond the partner-identity pairing.
- Operator-locked (grill round 1): universal log lane; log-only handoff shape; warn-first rollout; full fleet sweep with in-issue fixes.

## Done Means

A fresh install following the documented activation and preflight sequence completes every connector subroutine, writes every log, all shipped fixtures validate canonically, and the three closure classes are caught by automated verification — blocking on the Lens path, warning fleet-wide.

## Grounding Anchors

- `.claude/docs/reference-index.md` - index lookup for skills, hooks, and workflow rows relevant to this issue (partial read: Skills section and grepped rows for the cited surfaces).
- `.claude/skills/dev-lens-connector/SKILL.md` - connector frontmatter (`output-type: artifact`) and per-subroutine input variants.
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` - the consumer comparison defect (Step 1 vs Step 3) and halt codes.
- `.claude/skills/dev-lens-connector/subroutines/connectors/verify-closures.md` - "read-only audit" prose vs scratch-artifact write; grounds the explicit-posture decision.
- `.claude/skills/dev-lens-connector/fixtures/handoffs/client-review.json` - shipped fixture missing `id`/`skill` and deliverable output; `deliverable_dir` currently an input.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - local duplicate envelope validator; executable owner of the doctor gate.
- `.claude/skills/admin-activate-partner/SKILL.md` - producing contract: stored `name` holds the partner `id`, correction lane semantics.
- `.claude/hooks/validation/validate-orchestrator-work.ts` - canonical-log-lane gate and declared-output-window override.
- `.claude/hooks/validation/validate-handoff-schema.ts` - identity-field and deliverable requirements on handoff outputs.
- `.claude/hooks/validation/validate-write-lane-reachability.ts` - existing write-lane scanner whose direct-log probe the plan extends.
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts` - existing binding scanner the field-agreement check extends.
- `.claude/hooks/pretool/declared-output-window.ts` / `.claude/hooks/pretool/pretool-task.ts` - window construction and opening at validated dispatch.
- `.claude/hooks/infrastructure/skill-registry.ts` - frontmatter-to-registry `outputType` resolution.
- `.claude/hooks/infrastructure/subroutine-registry.ts` - canonical loader for subroutine frontmatter; home of the new posture field.
- `.claude/hooks/types/contracts.ts` - `ProducesEntry` / `ProducesConsumerBinding` types the binding extension builds on.
- `issues/.scripts/lifecycle.ts` - lifecycle phase and transition authority.
- `issues/config.yaml` - grounding configuration for this issue.

## Doc/Code Tensions

- **Confirmed (the defect):** `admin-activate-partner/SKILL.md:52,85` defines the stored value as the partner `id`, explicitly not the display `name`; `connectors/doctor.md:51` compares it against the returned partner `name`. Resolved term: the stored value is the **partner id**; consumers must compare against the record's `id`.
- **Confirmed (the defect):** connector frontmatter `output-type: artifact` vs `validate-orchestrator-work.ts:241` admitting the no-window log lane only for `outputType === 'log'`.
- **Confirmed (the defect, broadened in consult):** Lens fixtures fail the canonical validator on missing `id`/`skill` (`validate-handoff-schema.ts:1116-1128`) as well as the deliverable requirement (`:1150-1156`); the connector runner's duplicate subset validator (`verify-connector-fixtures.ts:88-102`) masked this.
- **Resolved (consult round):** the declared-output window built at validated Task dispatch includes `outputs.log_path` among its exact admitted paths (`declared-output-window.ts:53`, opened from `pretool-task.ts:56-57`) and overrides the blocked classification (`validate-orchestrator-work.ts:329`). The seed's claim that the log write "is refused every time" holds only because defect 3 rejects the handoff before dispatch — defect 3 is upstream of defect 2.
- **Confirmed (prose vs behavior):** `verify-closures.md:27` claims "read-only audit" while line 41 documents a scratch-artifact write — grounds the decision that only explicit declared posture, never prose, carries the log-only exemption.

## Addendum Log

- 2026-07-22: Imported from portable seed `issues/open/unsatisfiable-skill-contracts.md`; all seed anchors re-resolved against live surfaces; three defects confirmed.
- 2026-07-22: Grill round 1 — operator locked universal log lane (defect 2), log-only handoff shape for read-only subroutines (defect 3), warn-first closure-check rollout, and full fleet sweep within this issue.
- 2026-07-22: Both independent positions and both rebuttal addendums completed (one round).
- 2026-07-22: Planning synthesis — all seven forks resolved on evidence (repair order, one-condition gate change, subroutine-frontmatter posture with cross-check guard, scanner reuse, binding minimality, fixture diagnostic rule, sweep bounding); no operator escalation required.
