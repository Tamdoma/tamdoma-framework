# Planning Brief

Seed: `issues/open/park-shape-unsatisfiable.md`

## User Intent Snapshot

**Requested change** — Make the park step's parked-handoff validation stop asserting a routing dimension it does not consume, so that any handoff the dispatch layer accepts can also be parked across a context boundary.

**Outcome sought** — A focused, single-purpose continuation that names exact execution targets on a blueprint phase declaring no target controller can be parked through `admin-create-resume-state` without violating any documented assertion, and resumed with full fidelity in the next session.

**Why this matters now** — The conflict fires at a context boundary, when the operator has already decided to stop. The worker's only two moves are halt (destroying operator-directed work at exactly the moment it becomes unrecoverable) or proceed while violating a documented assertion. The park that surfaced this survived only because the worker classified the assertion as unsatisfiable rather than merely unmet and recorded the deviation; a stricter implementation would have been correct by the letter of its contract and destroyed the work.

**Constraints and exclusions** — Do not relax the check that a parked handoff is unauthorized (`armed_gate` requires `user_confirmation.proceed: false`; `reentry_reference` requires a finalized ledger record). Do not weaken `validateBlueprintContinuity`'s target-controller rule. Do not resolve this by requiring operators to hand-edit a handoff's `mode` before parking, which would make the artifact misstate how the work must actually be dispatched. The specific park that surfaced this is already remediated locally and is out of scope. Sibling issue `output-declaration-unrepresentable` covers a different unrepresentable park shape — plan them jointly, do not merge them.

**Decision trigger** — Planning is complete when both consultants agree on: (a) what the park step's parked-handoff validation is actually allowed to assert, (b) whether the shared vocabulary between parkability and dispatchability is a code primitive or a documented contract, and (c) the shape and reach of the joint intersection test.

## Scope

Named live surfaces this issue touches or reads.

The park-side assertion (the surface the seed says owns the fix):

- `.claude/skills/admin-create-resume-state/SKILL.md`
  - Step 2 "Validate Parked Handoff", item 4 (L71) — `Validate $schema: "handoff-v1", mode: "blueprint", and the selected role without inferring it.` This is the blueprint-mode assertion at issue.
  - Step 2 items 5-7 (L72-74) — the role conditions (`armed_gate` / `reentry_reference`) that are explicitly load-bearing and stay.
  - Step 3 (L76-98) — the resume-state write. Nothing here reads `mode`.
  - Step 4 (L100-108) — parks workspace runtime state and keeps `mode: blueprint`. This is the *workspace* mode, a different field from the parked handoff's `mode`; whether the Step 2 assertion was written by conflation with this line is an open question for the position passes.
  - Halt table (L123-132) — `INVALID_HANDOFF` is the code the assertion raises.

The dispatch-side rule (explicitly not to be changed):

- `.claude/hooks/validation/validate-handoff-schema.ts`
  - `validateBlueprintContinuity` (L199-247) — gated on `h.mode === 'blueprint'` (L206). At L233-236 it errors `handoff-subroutines-without-phase-controller: handoff.subroutines is non-empty but blueprint phase declares none`. This is the rule that forces exact-target work off blueprint mode when the phase declares no `subroutines:`.
  - `resolveHandoffPhaseContext` (L173-197) — returns early for non-blueprint handoffs (L178-180), which is why direct mode escapes the rule entirely.
  - Mode enum (L1156-1157) — `blueprint` and `direct` are the only legal values.
  - Blueprint-mode field requirements (L1225-1229) — blueprint mode additionally requires `blueprint` and `phase`.

Consumers of the parked handoff after the boundary (evidence that `mode` is unconsumed):

- `.claude/schemas/resume-state.schema.yaml` (v1.2.0) — the full field list. It carries `parked_handoff_role`, path, digest, dispatch cue, registers. There is no mode field anywhere in the schema.
- `.claude/workflow/orchestrator/compact-boundary-resume.md`
  - `## Park Before Compact` (L11-19) — selects the park shape as `armed_gate` or `reentry_reference` only; mode is never mentioned as a park precondition.
  - `## Resume After Compact` step 4 (L26) — re-verifies path, digest, timestamp, and role condition. Not mode.
- `.claude/workflow/orchestrator/startup.md` L156-157 — the same resume readiness check: path, digest, freshness timestamp, park role. Not mode.
- `.claude/hooks/validation/freshness-predicates.ts` — resume-state freshness and role-specific handoff evidence. Contains no reference to `mode`.

The documented dispatch contract (source of a live contradiction, see `## Doc/Code Tensions`):

- `.claude/workflow/skill-shape-contract.md` `### Mode-Independent Dispatch` (L78-96) — states the dispatch discriminator is `handoff.subroutines`, not `handoff.mode`, and its origin table (L92) lists "Blueprint follow-up dispatch inside an active phase | omitted or empty unless explicitly targeted".
- `.claude/workflow/orchestrator/invoke-contract.md` L54, L101, L118 — `--subroutines` is repeatable and a non-empty ordered array is mandatory exact execution.

Test and registry surfaces the joint test would live near:

- `.claude/hooks/tests/test-resume-state-contract.ts` — existing regression suite for resume-state versions, park roles, freshness predicates, and resume-dispatch blocking.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — existing regression suite for subroutine handoff validation across selected manifests.
- `.claude/docs/reference-index.md` — rows for every added or materially re-described file.

## Non-Goals

- Relaxing the unauthorized-handoff guard in either park role.
- Weakening, narrowing, or exempting `validateBlueprintContinuity`'s target-controller rule.
- Requiring or documenting an operator hand-edit of a handoff's `mode` before parking.
- Retroactive remediation of the specific park that surfaced this.
- Merging this issue with `output-declaration-unrepresentable`.
- Introducing a general "acknowledged deviation" override in park or dispatch validation.

## Deliverables

- A corrected parked-handoff validation contract in `admin-create-resume-state/SKILL.md` Step 2 that asserts only what the park step depends on: a well-formed, parseable `handoff-v1` artifact carrying the named park role and satisfying that role's authorization condition.
- A decision, recorded with a decision ID, on how parkability and dispatchability share one vocabulary — whether that is a shared code predicate, a single documented contract section both sides cite, or something narrower.
- A joint test asserting that parkable and dispatchable shapes intersect for every supported consumer shape, failing when any shape's intersection is empty.
- Preserved role conditions and preserved dispatch-side behavior, regression-locked.
- Resolution of the `skill-shape-contract.md` L92 contradiction recorded in `## Doc/Code Tensions` — either the doc row or the validator is wrong, and this issue must say which without changing the validator.
- `.claude/docs/reference-index.md` rows for every added or materially re-described file.

## Inputs Reviewed

- `issues/open/park-shape-unsatisfiable.md` (seed report).
- The live surfaces enumerated under `## Scope`, read during the import grounding pass.
- `.claude/docs/reference-index.md` (partial: lines 1-156 read directly; the skills, workflow, schema, and hooks rows for this issue's anchors located by targeted search rather than full read).
- `issues/open/output-declaration-unrepresentable.md` (sibling seed, first 30 lines — enough to confirm it is a distinct park-artifact expressiveness defect, not the same one).

## Findings

To be written from the consultant positions in `a.md` and `b.md`.

## Judge Synthesis

Pending planning synthesis.

## Decision

Pending planning synthesis.

## Dependencies

- Sibling issue `output-declaration-unrepresentable` also concerns a handoff artifact unable to express a legitimate state, and touches handoff validation. Landing both independently risks two competing vocabularies for overlapping fields; the seed explicitly asks for joint planning.
- Any change to `admin-create-resume-state/SKILL.md` is a skill-contract change and interacts with `.claude/workflow/skill-shape-contract.md`.
- A joint intersection test needs a stable definition of "supported consumer shape", which does not exist as a named framework concept today.

## Detailed Checklist

Pending planning synthesis. The synthesized brief must satisfy `authoring-reference.md` `## Checklist Quality Bar`.

## Acceptance Criteria

- An exact-target continuation that the dispatch layer accepts can be parked without violating any documented assertion in `admin-create-resume-state/SKILL.md`.
- The park step's parked-handoff validation constrains only properties the park step actually depends on; a handoff valid for dispatch is valid for parking.
- A joint test asserts that parkable and dispatchable shapes intersect for every supported consumer shape, and fails if any shape's intersection is empty. (Open: "supported consumer shape" is undefined today and must be given a concrete enumeration before this criterion is testable.)
- Both park role conditions are unchanged and still refuse an already-authorized `armed_gate` handoff and a `reentry_reference` handoff with no finalized ledger record.
- `validateBlueprintContinuity` is byte-unchanged in behavior; existing dispatch fixtures still pass.
- Existing park shapes continue to behave as today, regression-locked.
- (Open, carried from the seed) "No boundary operation can reach a state where the only options are violating a documented rule or discarding operator work" — as written this is a global unfalsifiable claim rather than a testable criterion. It needs either a bounded enumeration of boundary operations or demotion to a design principle.

## Done Means

Pending planning synthesis.

## Grounding Anchors

- `.claude/docs/reference-index.md` — configured `grounding.index`; first lookup surface for framework file purpose and related docs.
- `.claude/skills/admin-create-resume-state/SKILL.md` — live contract for the park step's parked-handoff validation, park roles, halt codes, and workspace-state park.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live contract for the blueprint target-controller rule, mode enum, and blueprint-mode field requirements.
- `.claude/schemas/resume-state.schema.yaml` — live schema for the artifact the park writes; evidence that no mode field is persisted.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — vocabulary source for park shapes and the park/resume runbook.
- `.claude/workflow/orchestrator/startup.md` — live resume-readiness check consumed after the boundary.
- `.claude/hooks/validation/freshness-predicates.ts` — live resume freshness and handoff-evidence predicates; searched for mode dependence and found none.
- `.claude/workflow/skill-shape-contract.md` — vocabulary source for `### Mode-Independent Dispatch` and the dispatch-origin table.
- `.claude/workflow/orchestrator/invoke-contract.md` — vocabulary source for `--subroutines` selection and exact-target execution.
- `.claude/hooks/validation/validate-phase-sequence.ts` — read partially while probing whether direct mode changes downstream validation; result unresolved, see `## Doc/Code Tensions`.

## Doc/Code Tensions

- `admin-create-resume-state/SKILL.md:71` requires the parked handoff to declare `mode: "blueprint"`, while `validate-handoff-schema.ts:206,233-236` rejects a blueprint-mode handoff carrying non-empty `subroutines` when the resolved phase declares none. For an exact-target continuation on such a phase the two preconditions have an empty intersection. Both sides confirmed against live code this pass (diverged).
- The park step asserts `mode` but never reads it. `resume-state.schema.yaml` v1.2.0 has no mode field; `compact-boundary-resume.md:14,26` and `startup.md:157` re-verify path, digest, freshness, and role only; `freshness-predicates.ts` contains no `mode` reference. The assertion constrains a dimension no consumer of the park artifact depends on (confirmed).
- `skill-shape-contract.md:78-96` states plainly that "the discriminator for dispatch behavior is the presence and non-emptiness of `handoff.subroutines`, not `handoff.mode`", and its origin table row at L92 anticipates "Blueprint follow-up dispatch inside an active phase ... unless explicitly targeted". `validate-handoff-schema.ts:233-236` refuses exactly that shape. The documented mode-independent-dispatch contract and the live validator disagree, which means the seed's premise that the dispatch rule "is enforcing a real contract" is at least contestable. The seed's constraint forbids changing the validator; it does not forbid recording that the doc and the code disagree (diverged).
- `compact-boundary-resume.md:11-19` presents parking the next-phase handoff as an ordinary four-step operation with no documented behavior for a handoff whose only legal dispatch shape its own validation refuses (diverged).
- The role conditions in `SKILL.md:72-73` are internally consistent and correctly scoped to authorization state; nothing in this issue disturbs them (confirmed).
- Whether encoding a blueprint-phase continuation as `mode: direct` has downstream consequences is **unresolved**. `validate-phase-sequence.ts:646-647` short-circuits to `allowed: true` for a `direct` target, but that target kind is resolved from canonical runtime state (`resolveMissingCanonicalBlueprint`, L218-232), not from `handoff.mode`, so the short-circuit may not be reachable from a direct-mode handoff in a blueprint workspace. This must be settled in the position passes before any recommendation treats direct mode as a cost-free encoding.
- The seed's `## Grounding Anchors` list resolved fully: all six named files exist and carry the contracts attributed to them. No seed-asserted contract resolved to nothing.

## Addendum Log

- 2026-08-07 — Imported from `issues/open/park-shape-unsatisfiable.md` through `consult-issue`. Seed grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`.
- 2026-08-07 — Scope lock (operator, position interview): the fix narrows the park step's parked-handoff validation only. No shared parkability/dispatchability predicate is introduced in code; the shared vocabulary is achieved by the park step ceasing to hold a routing opinion.
- 2026-08-07 — Scope lock (operator, position interview): the `skill-shape-contract.md` / `validate-handoff-schema.ts` contradiction is resolved by repairing the documentation row to describe actual validator behavior. `validate-handoff-schema.ts` is not edited by this issue. If the documented contract is judged correct on the merits, that is a separate issue.
- 2026-08-07 — Scope lock (operator, position interview): "supported consumer shape" in acceptance criterion 3 means the cross product of the two park roles and the legal handoff encodings (mode × `subroutines` state × phase declaration state), not the 216 shipped blueprint phases.
- 2026-08-07 — Scope lock (operator, position interview): the seed's global "no boundary operation can reach…" criterion is demoted to a stated design principle and removed from the testable acceptance criteria.
- 2026-08-07 — Established fact (slot A position pass): `mode: direct` may legally carry `blueprint` and `phase` (`validate-handoff-schema.ts:1224-1231` constrains blueprint mode only), and `validate-phase-sequence.ts:319-336` resolves its target from those fields rather than from `handoff.mode`. The forced direct-mode encoding is therefore not validation-poor, which closes the open question recorded in `## Doc/Code Tensions`.
