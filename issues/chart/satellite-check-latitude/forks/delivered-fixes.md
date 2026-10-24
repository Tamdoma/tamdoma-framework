# Delivered fixes: who closes #387 and #388

## Question

Q1. #387 (C3 unresolved-background halt) and #388 (C2 declared pair table, C1 margin) are already fixed on the active leaf branch `homepage-chain-recording` (`90c106296`, `a36b9b21e`), whose `sources` hold only #366. Who closes them, and when?

### Carries

- Operator G8 words, relayed: "G7's halt (#388) is resolved on this branch by removing brittle checks, not by adding rules".
- shapes.md: "a later contract change becomes new intake, not an edit to emitted contracts".

## Findings

- 1a pending step: after the leaf lands, the door checks main and runs `akrogon close` for each. (A; B "credit their eventual merge")
- 1b edit the running leaf's `sources` and done-criteria so its merge closes both. (C) Cost: edits an emitted contract of a leaf mid paid run.
- 1c new leaf re-does the fixes on main. Rejected by all: duplicates work and fights the leaf merge. (A,B,C)
- Neither seed's requested fix (a new rule, a published bound) ships; the close note says so. (C)
- Tier: better-than-training, `git show 90c106296 a36b9b21e` read 2026-10-24.

## Taken

A's pick under autopilot, 2026-10-24: 1a. Reason: no duplicate work and no edit to a running leaf's contract. The close runs only after main shows the removals. Rejected: 1b (edits an emitted contract, shapes forbids it), 1c (duplicate). Standing dissent: C preferred 1b.
