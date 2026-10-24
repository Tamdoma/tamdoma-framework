# Block advice for an old-phase problem

## Question

Q1. Should this leaf also change the Skill rule's "Re-run its skill to resolve it" advice when the blocking problem belongs to a phase other than the current one?

### Carries

- [fix-location](fix-location.md) Taken: unaccepted old-phase problems and bindings-voided acceptances still block.

## Findings

- The advice at verification-gate-failure.ts:90 is wrong after an advance: `recordGateRun` retires only same-phase problems (hook-state-tracking.ts:1481-1483), so rerunning in the new phase never clears it. (C D4, F5)
- After the fix the remaining old-phase blocks are an unaccepted problem leaking past close or a bindings change after close. Neither has been observed. (C)
- The destination names accepted residue only. (A)

## Taken

A's pick under autopilot, 2026-10-21: 1b, leave the message unchanged in this leaf.

Reason: the destination is accepted residue not blocking; the remaining old-phase block cases are unobserved, and changing advice for them adds a branch with no reported failure. Removing over adding.

Rejected: 1a change the message now (C): useful for a future stall, but widens scope without an observed case.

Standing dissent: C proposed the message change (map-C D4); not restated in C's rebuttal. Recorded under Off route.
