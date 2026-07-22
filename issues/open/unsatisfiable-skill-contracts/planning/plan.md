# Planning Brief

Seed: `issues/open/unsatisfiable-skill-contracts.md`

## User Intent Snapshot

- Requested change: Make the shipped Lens connector skill's declared contracts mutually satisfiable — fix the partner-identity comparison field, the log-write refusal, and the failing shipped fixture — and add closure checks so these defect classes fail at verification time, not operator invocation time.
- Outcome sought: A correctly activated install can run every connector subroutine end-to-end, write its execution log, and pass the framework's own validators, with no operator edits to frontmatter, hooks, hook state, or the registry.
- Why this matters now: The shipped skill is unusable as delivered on any tenant whose partner id differs from its display name (the normal case), and the halt it emits recommends a destructive identity rewrite.
- Constraints and exclusions: The stored partner identity stays the partner `id`; enforcement gates must not be weakened to admit broken declarations; the doctor preflight stays read-only; no per-install remediation.
- Decision trigger: The four repair postures are operator-locked (see Decision Framing); planning is approved when both consultants have debated one rebuttal round and the synthesis holds against those locked postures.

## Observed Symptom

Three independent gates refuse the connector as shipped:

1. **Identity comparison refuses a correct identity.** `connectors/doctor` Step 3 confirms "the returned partner `name` matches the partner YAML `name`" — but the YAML `name` field contractually holds the Lens partner `id` ("not the Lens display `name`", per the producing skill). Any tenant whose id and display name differ halts with `INVALID_PARTNER_IDENTITY`, whose remediation names `/admin-activate-partner` — the destructive correction lane.
2. **The skill cannot write its own execution log.** `dev-lens-connector` frontmatter declares `output-type: artifact`; the orchestrator-write guard admits the canonical `logs/<category>/<skill>/` lane only when the owning skill's registry `outputType` is `log`. All six subroutines produce a log as their only durable output, and the skill's checklist requires it.
3. **The shipped fixture fails the handoff validator.** `fixtures/handoffs/client-review.json` declares only `outputs.log_path`; the handoff-outputs validator unconditionally errors when neither `deliverable_path` nor `deliverable_dir` is present.

## Expected Behavior

- An identity recorded per the activation skill's contract passes doctor's verification for any tenant whose partner id and display name differ.
- Every connector subroutine can write its execution log to its handoff's declared log path unmodified.
- Every shipped handoff fixture passes the handoff validator.
- Verification-time closure checks catch: declared output type vs required write lanes; producer-defined field vs consumer comparison field for shared state; shipped fixtures vs their validators.

## Violated Intent / Broken Systemic Contract

**A shipped skill's declared contracts must be mutually satisfiable and must agree with the enforcement surfaces that gate them.** Three sub-contracts, each independently broken: producer/consumer field agreement, output-type/write-lane closure, fixture/validator closure. The gates are working; the declarations are wrong. The deeper pattern is a missing closure check between a skill's declarations and the gates that enforce them — which is why all three shipped together and a fourth instance is likely elsewhere.

## Scope

- The producer/consumer field-agreement defect in the partner-identity verification path (`connectors/doctor` Step 3).
- The output-type/write-lane closure defect preventing the log-producing connector from writing logs.
- The fixture/validator closure defect in `client-review.json` (and any sibling fixture with the same shape).
- The missing automated closure checks that would have caught all three before merge.
- A framework-wide sweep: the new closure checks run against every shipped skill, and defects of the three classes they surface in other skills are fixed within this issue (operator-locked).

## Non-Goals

- Settling install-specific state: no per-install partner YAML, credential, or environment remediation.
- Changing what `admin-activate-partner` stores — the partner `id` remains the addressing identifier.
- Weakening any enforcement gate to admit broken declarations.
- Adding write behavior to the read-only doctor preflight.
- Flipping the connector's `output-type` to `log` as the defect-2 repair (rejected in grill round 1 in favor of the universal log lane).
- Promoting the closure checks to fully blocking for non-Lens skills — that is follow-up work after the fleet is clean.

## Deliverables

- Corrected `connectors/doctor` Step 3 comparison (stored value vs partner record `id`), with the comparison field named explicitly in both skills' prose contracts.
- A resolution of the output-type/write-lane contradiction (declared type honest about deliverables while every skill can write its execution log).
- Shipped fixtures reconciled with the handoff-outputs validator under a settled read-only-subroutine policy.
- Closure checks wired into framework verification for the three defect classes.

## Inputs Reviewed

- Seed report: `issues/open/unsatisfiable-skill-contracts.md` (imported; `seed_path` in `state.yaml`).
- All eleven seed grounding anchors re-resolved against live surfaces during import (see `## Grounding Anchors`, `## Doc/Code Tensions`).

## Findings

- `connectors/doctor.md` Step 1 (line 29) correctly describes the YAML `name` as "holding the Lens partner id"; Step 3 (line 51) then compares the returned partner `name` against it. The defect is internal to one subroutine file's two steps.
- `admin-activate-partner/SKILL.md` (lines 52, 62, 85) states three times that the stored value is the partner `id`, "not the Lens display `name`", used for login and `/v1/partners/{partnerId}` addressing. The producing contract is unambiguous.
- `validate-orchestrator-work.ts` (line 241) admits the canonical log lane only on an exact-skill-name, category-matched, `outputType === 'log'` registry contract. `skill-registry.ts` resolves `outputType` from `SKILL.md` frontmatter `output-type`, which is `artifact` for the connector.
- The index row for `validate-orchestrator-work.ts` mentions a "path-scoped declared-output-window override inside blocked skill-output classifications" — whether the declared-output window opened by validated handoff dispatch can admit the log write is unverified and must be established during planning positions before choosing the repair for defect 2.
- `validate-handoff-schema.ts` (lines 1150-1156) unconditionally requires exactly one of `deliverable_path` / `deliverable_dir`. Two shipped connector fixtures (`client-review.json`, `verify-closures.json`) must be checked against it; `client-review.json` confirmed failing.

## Decision Framing

All four forks are operator-locked (grill round 1); consultants treat them as settled inputs, not open questions:

1. **Defect 2 repair locus — locked: universal log lane.** The write gate is changed so any registered skill may write its own execution log into its canonical logs lane, independent of declared output type; `output-type` stays honest about deliverables. Consultants must first ground whether the path-scoped declared-output window already admits `outputs.log_path` writes for artifact-typed skills (`pretool-task.ts`, `test-declared-output-window.ts`) and shape the gate change accordingly — the locked posture governs the destination, not the mechanism.
2. **Defect 3 policy — locked: log-only handoff shape.** The handoff validator recognizes a handoff whose subroutine targets are all read-only as valid with only `outputs.log_path`; no fabricated deliverable values. Where the read-only declaration lives (frontmatter, skill-local schema, or validator-known target list) is a consultant design question.
3. **Closure-check rollout — locked: warn-first.** The three closure checks land in the framework verification surface blocking for the Lens connector path and warning for all other skills; promotion to fully blocking is follow-up work once the fleet is clean.
4. **Fourth-instance sweep — locked: full sweep included.** The checks run against every shipped skill during this issue, and surfaced defects of the three classes in other skills are fixed here, not deferred to new issues. Known risk accepted by the operator: issue size is unknown until the checks first run; consultants should propose a bounding rule for pathological findings (e.g. a surfaced defect whose fix is itself a design fork escalates back to the operator).

## Detailed Checklist

- [ ] Workstream A — field agreement:
  - [ ] Change `connectors/doctor.md` Step 3 to compare partner YAML `name` against the partner record's `id`.
  - [ ] Name the comparison field explicitly in both `admin-activate-partner/SKILL.md` and `connectors/doctor.md` prose so the pairing cannot drift silently.
  - [ ] Verify the `INVALID_PARTNER_IDENTITY` halt can only fire on a genuine mismatch and its guidance never recommends rewriting a correct identity.
  - [ ] Update `verify-connector-fixtures.ts` (executable owner of the doctor gate) and its fixtures for the corrected comparison.
- [ ] Workstream B — output-type/write-lane closure (locked: universal log lane):
  - [ ] Establish (from live hook code and tests) whether the declared-output window already admits `outputs.log_path` writes for artifact-typed skills.
  - [ ] Change the write gate so every registered skill may write its own execution log into its canonical logs lane, without weakening the gate for non-log writes.
  - [ ] Prove every connector subroutine can write its execution log via the canonical lane.
- [ ] Workstream C — fixture/validator closure (locked: log-only handoff shape for read-only subroutines):
  - [ ] Design where the read-only declaration lives so the validator can recognize an all-read-only handoff.
  - [ ] Bring `client-review.json`, `verify-closures.json`, and the validator into agreement under that shape.
  - [ ] Confirm the invalid-* fixtures still fail for their intended reasons after the change.
- [ ] Workstream D — closure checks (locked: warn-first rollout):
  - [ ] Add a check: declared output type admits every write lane the skill's subroutines require.
  - [ ] Add a check: consumer comparison fields for shared state match the producing contract's defined field.
  - [ ] Add a check: shipped fixtures pass the validators that judge real invocations of the same shape.
  - [ ] Wire the checks into the framework verification surface: blocking for the Lens connector path, warning for all other skills.
- [ ] Workstream E — fleet sweep (locked: full sweep in this issue):
  - [ ] Run the three closure checks against every shipped skill and record all findings.
  - [ ] Fix each surfaced defect of the three classes in the affected skill within this issue.
  - [ ] Escalate any surfaced defect whose fix opens a real design fork back to the operator instead of deciding it unilaterally.
- [ ] Regression: existing hook tests (`test-declared-output-window.ts`, `test-validate-handoff-schema-invariants.ts`, connector fixture runner) pass unchanged where behavior is preserved.

## Acceptance Criteria

- An identity recorded per the activation skill's contract passes the connector's preflight for a tenant whose partner id and display name differ.
- The invalid-identity halt fires only on genuine mismatch; its remediation never recommends rewriting a correct stored identity.
- Every connector subroutine writes its execution log to the declared log path with no frontmatter/hook/registry/hook-state modification, via the universal-log-lane gate change.
- Every shipped handoff fixture passes the handoff validator; all-read-only handoffs validate with only `outputs.log_path` and no fabricated deliverable.
- A verification check fails for each of the three closure classes when violated: blocking on the Lens connector path, warning elsewhere.
- The full-fleet closure-check run completes with every surfaced defect of the three classes either fixed in this issue or explicitly escalated to the operator.

## Constraints And Exclusions

- The stored partner identity remains the addressing identifier; no fix changes what the producer stores.
- Enforcement gates are not weakened to admit broken declarations; the universal log lane admits only a skill's own execution log, nothing else.
- Read-only handoffs never declare fabricated deliverable values.
- The doctor preflight remains read-only.
- No fix requires operators to edit framework-owned frontmatter, hook code, hook state, or the registry.
- Excluded: per-install remediation.
- Operator-locked (grill round 1): universal log lane for defect 2; log-only handoff shape for read-only subroutines; warn-first closure-check rollout; full fleet sweep with fixes in this issue.

## Done Means

A fresh install following the documented activation and preflight sequence completes every connector subroutine, writes every log, all shipped fixtures validate, and the three closure classes are caught by automated verification.

## Grounding Anchors

- `.claude/docs/reference-index.md` - index lookup for skills, hooks, and workflow rows relevant to this issue (partial read: Skills section and grepped rows for the cited surfaces; other sections not needed this pass).
- `.claude/skills/dev-lens-connector/SKILL.md` - connector frontmatter (`output-type: artifact`) and per-subroutine input variants.
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` - the consumer comparison defect (Step 1 vs Step 3) and halt codes.
- `.claude/skills/dev-lens-connector/fixtures/handoffs/client-review.json` - shipped fixture declaring only `log_path`.
- `.claude/skills/admin-activate-partner/SKILL.md` - producing contract: stored `name` holds the partner `id`, correction lane semantics.
- `.claude/hooks/validation/validate-orchestrator-work.ts` - canonical-log-lane gate requiring `outputType === 'log'`.
- `.claude/hooks/validation/validate-handoff-schema.ts` - unconditional deliverable requirement on handoff outputs.
- `.claude/hooks/infrastructure/skill-registry.ts` - frontmatter-to-registry `outputType` resolution (via index row; live read pending in consultant passes).
- `issues/.scripts/lifecycle.ts` - `createIssueState` used for issue materialization.
- `issues/config.yaml` - grounding configuration for this import.

## Doc/Code Tensions

- **Confirmed (the defect):** `admin-activate-partner/SKILL.md:52,85` defines the stored value as the partner `id`, explicitly not the display `name`; `connectors/doctor.md:51` compares it against the returned partner `name`. Resolved term per the producing contract and integration guide: the stored value is the **partner id**; consumers must compare against the record's `id`.
- **Confirmed (the defect):** connector frontmatter `output-type: artifact` vs `validate-orchestrator-work.ts:235-248` admitting the log lane only for `outputType === 'log'` — the skill's own checklist obligation contradicts the enforced permission.
- **Confirmed (the defect):** `client-review.json` declares only `outputs.log_path` vs `validate-handoff-schema.ts:1152` requiring a deliverable path or dir.
- **Resolved (Claude planning pass):** the declared-output window built at validated Task dispatch includes `outputs.log_path` among its exact admitted paths (`declared-output-window.ts:53`, opened from `pretool-task.ts:56-57`) and overrides the blocked log-lane classification (`validate-orchestrator-work.ts:329`). The seed's claim that the log write "is refused every time" holds only because defect 3 rejects the handoff before dispatch, so the window never opens — defect 3 is upstream of defect 2. The base lane rule (`outputType === 'log'`, `validate-orchestrator-work.ts:241`) remains the contradiction for writes outside an open window; which writer path the connector's log write actually takes must be verified during implementation.

## Addendum Log

- 2026-07-22: Imported from portable seed `issues/open/unsatisfiable-skill-contracts.md`; all seed anchors re-resolved against live surfaces; three defects confirmed.
- 2026-07-22: Grill round 1 — operator locked universal log lane (defect 2), log-only handoff shape for read-only subroutines (defect 3), warn-first closure-check rollout, and full fleet sweep within this issue.
