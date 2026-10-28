# Design: analytics-record-update

## Binding decisions, verbatim

### Progression (issues/chart/progression-evidence/forks/progression.md, `## Taken`; A's autopilot picks, not operator words)

**Q5 (A's pick, A,B agree).** `arch-create-analytics-config` declares exactly `/.spec/shared/business/integrations/google-analytics.yaml` in `produces`; its targeted route records operator-confirmed analytics decisions and public IDs from handoff inputs: reads the existing YAML, changes only the named fields, preserves the rest, validates IDs with the rules `apply-config.md` uses, runs no provider API call. The business write gate and the create-only admin lane stay unchanged; only this integrations file is in scope. Rejected: opening business writes after info-gathering, an overwrite mode in `admin-add-business-records`, a general record editor, re-entering info-gathering, moving IDs to .env.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1-Q4 (owned by pruned-child-terminal, verify-fail-blocks, worker-identity-replace, unrun-checkpoint-skip). General business-record mutation is off route.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criteria 1 and 2 are proven at the real hook boundary in the existing sandbox harness: the pretool handoff admission (the check that printed `handoff-business-path-undeclared`) and `business-write-gate.ts` `decideBusinessWrite` over a temporary consumer with an existing integrations record outside info-gathering. Each refusal in criterion 2 is a consequential negative written at charting; the criterion-1 test fails before the change. Criterion 3 is the writer-checker rule for a model writer: the instructions state the same rule the gate enforces (one literal path) and the build's validation reads. No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/skills/arch-create-analytics-config/SKILL.md` (`produces` entry, targeted route inputs), `.claude/skills/arch-create-analytics-config/subroutines/targeted/apply-change.md` (Domain Notes: the integrations record joins the editable artifacts for operator-confirmed fields only), their tests.

- Gate path relied on, unchanged: `business-write-gate.ts` `matchDeclaredBusinessOutput` (exact declared path) before the photo/video contexts; `decideRecordLaneWrite` create-only lane; `from-client` refusal. Open for the plan: whether the produces-derived declared path needs a matching schema or catalog entry to be admitted (the handoff check that refused the reporter).
- Input interface: the targeted handoff carries the operator-confirmed field values for `ga4.measurement_id`, `ga4.property_id` and `gtm.container_public_id` and the operator's decision text; the plan names the literal input keys in the receiving manifest.
- Consumer: `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` step 2 reads the record and validates with `scripts/analytics-id-rules.js`; unchanged.
- Held disagreement (B leaf review F3): B asks for a recorded real model run of the changed instructions, replayed through the real consumers, under a covering grant. A declined under autopilot: the change is an instruction rule the writer-checker line covers, a paid model launch needs an operator grant the chart would wait on, and the prior chart's leaves used the same rule. The implementer adds no model recording.
