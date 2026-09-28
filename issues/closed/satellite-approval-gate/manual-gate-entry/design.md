# Design: manual-gate-entry

## Binding decisions, verbatim

### gate-arming (framework chart satellite-approval-gate, operator 2026-09-28)

2 (round 1). When a site is waiting for your approval, what should set up the "approval gate" so the approve command works?
- 2a (recommended) Stepping into any manual approval step creates the gate.
- 2b The approve command creates and clears the gate in one go.


Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Answer 2a. Reason: one fix covers every manual step now and later. Foreclosed: 2b, the approve command arming its own gate.


### Excluded decisions
- Status report changes belong to `status-current-state`.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: criterion 5 runs the real advance and the real approve script.
- Negative and edge cases: criterion 5.
- End to end: criterion 5 plus the fixture assertion in criterion 4. The implementation report records the commands and exit codes.

## Leaf architecture

Owned surfaces: `hooks/infrastructure/hook-state-checkpoint.ts` (arming function), `hooks/infrastructure/hook-state.ts` (public export) (B), `hooks/posttool/posttool-core.ts`, `workflow/scripts/advance-phase.ts`, `workflow/scripts/enter-blueprint.ts`, `workspaces/seo/satellite-network/test/run-fixture-network.ts`, hook tests, `hooks/checksums.json`.

Exclusions: `resolve-gate.ts` logic stays as is. v1 blueprint is out of scope.

Dependencies: none.
