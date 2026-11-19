# Promotion consumers (#693)

## Question

Q1. What happens to #693, whose blueprint requirement head already removed?

### Carries

- Signpost 6a: a seed already fixed at head is closed with what fixed it, not charted.

## Findings

- 25ea36ea5 (#661, leaf issues/closed/main-session-writes/) replaced the append intent in `.claude/workspaces/website/blueprints/technical-seo-fix.md` (`consumption-finalize`). `blueprint-checkpoint-cadence.test.ts:248-254` pins the absence (A,B,C,D,E). Reporting release 04fea969 contains 25ea36ea5 (`git merge-base --is-ancestor`, A,C,D).
- The session read the consumer's `.spec/schema.md`, a selection-time copy that `admin-factory-update` never refreshes (A,C,D).
- `shared-promotion.ts:343` still writes `consumers: []`, and no code reads it (A,B,C,D,E).
- D (low confidence, not run): the new intent's "workspace run state and logs" may have no writable path for a manual phase.

## Taken

A's pick under full autopilot, not operator words: `1a`. Close Tamdoma/tamdoma-framework#693 as delivered by 25ea36ea5. No leaf. The dead `consumers: []` field, the never-refreshed `.spec/schema.md` copy and D's unverified log-path doubt are recorded for the operator. Decided by signpost 6a and the autopilot rule that work the handed chart does not need stays recorded only. Rejected 1b (a leaf cutting the field): it changes three tests and the record shape for no behavior change. Standing dissent: D and E would cut the field.
