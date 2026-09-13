# Where does the resume freshness gate live after the Agent lane is deleted?

## Question
`validateResumeDispatch` is called only from `pretool-agent.ts:37-42`. skill-lane-rebuild's agent-lane-removal leaf deletes that file. `pretool-skill.ts` does not call it. The merged runbook `compact-boundary-resume.md:33` already says the gate is on the Skill lane. Does this chart own a leaf that adds the call to `pretool-skill.ts`, or is the gate allowed to lapse?

### Carries
- skill-lane-rebuild decisions/teardown.md: pretool-agent.ts is deleted. decisions/spawn-authority.md: "pretool-skill plus the handoff validator is the gate".
- agent-lane-removal brief (plan.synthesis, blocked): no mention of the resume gate. Shapes: a contract change to a handed-off leaf is new intake.

## Findings
See ../slots/map-merged.md F1.
- (both) Only enforcement caller is the Agent hook. After teardown only a WARN in `userprompt-controls.ts:122-131` remains.
- (A) A `pretool-skill.ts` call with the same `admin-create-resume-state` exemption is independent of the teardown; both lanes gate until the Agent one is deleted.
- (B) Unclaimed in both territories; must be settled before any predicate branch lands.

## Resolution
Operator 2026-09-12: "1a". This chart owns a leaf that adds the `validateResumeDispatch` call and the `admin-create-resume-state` exemption to `pretool-skill.ts`. Reason: the gate must survive the Agent-lane deletion and the runbook already claims it. Foreclosed: letting the gate lapse to a prompt-time warning.
