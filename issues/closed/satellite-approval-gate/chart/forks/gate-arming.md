# Gate arming

## Question
2 (round 1). When a site is waiting for your approval, what should set up the "approval gate" so the approve command works?
- 2a (recommended) Stepping into any manual approval step creates the gate.
- 2b The approve command creates and clears the gate in one go.

### Carries
- Seed #100 reporter offered both ways.
- live-replay (satellite-route) stops at a pending network-human-gate and does not approve.

## Findings
- `posttool-core.ts:399-411` arms only on a completing skill. `resolve-gate.ts:187-189` needs an armed gate. The fixture arms it by hand (`run-fixture-network.ts:803-806`) (A, B, C).
- B and C both preferred arming on entry: one owner for every manual checkpoint, no duplicated authority.

## Taken
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Answer 2a. Reason: one fix covers every manual step now and later. Foreclosed: 2b, the approve command arming its own gate.
