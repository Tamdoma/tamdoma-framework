# Design: remove-operator-bootstrap

## Binding decisions, verbatim

### bootstrap-disposition (framework chart legacy-leftovers, operator 2026-09-28)

5 (round 1). Should we delete the unused setup skill `admin-bootstrap-operator-ds`?
- 5a (recommended) Delete it, and its runbook line, after the v1 deletion lands.
- 5b Repair it.


Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Answer 5a. Reason: nothing uses it. Foreclosed: 5b, repairing it.


### Excluded decisions
- `closures` (7a) is an operator step with no code.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: the proof is the grep plus the full checks.
- Negative case: the checks fail if any reference remains.
- End to end: criterion 2 grep output is the artifact.

## Leaf architecture

Owned surfaces: the skill folder, the named reference files, `hooks/checksums.json`.

Dependencies: none. `remove-legacy-route`, which kept the runbook pin, is merged.
