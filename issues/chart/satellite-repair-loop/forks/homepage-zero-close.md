# Homepage design zero-work close (#919)

## Question

1. How does network-homepage-design close after a photo-only repair?
   - 1a (recommended) One close command for every entry: `advance-phase --from network-homepage-design --manifest ...`. SKILL.md step 7 loses its enter-blueprint branch. Done when a re-entry after a rewind with nothing owed leaves `units: []` and closes through advance-phase, proven red-first by a fixture; the plan finds and fixes the cause the fixture shows.
   - 1b Same, with design-prep's sameEntry guard (phase check, null check) locked now as the fix.
   - 1c A route that skips homepage design after a photo repair.

### Carries

Signposts 1a, 6a.

## Findings

Research: better-than-training · advance-phase.ts:508-517,715-737 (zero-unit manifests skip the admitted-record rule), design-prep.ts:925-962 (new entry rewrites the manifest to the owed set), SKILL.md:54 (documented enter-blueprint bypass on zero handoffs), hook-state-checkpoint.ts entry stamps (B), design-prep.test.ts:2103 (zero-unit prep inside one entry only), replay-no-design.test.ts and run-satellite-live-replay.ts pooled shortcut (C), read 2026-11-28 · main's code should already close a fresh zero-owed entry, so the reported stale pending row has an unproven cause · moved the cause to a red-first fixture.

- 1a (A,B): the gate's closed state exists; the bypass text is redundant with it.
- 1b (C): C named `null === null` and a missing phase check; B showed the reported manifest held a numeric phase_entered_at, which the null theory does not fit (map-rebuttal-B.md R7). Locking an unconfirmed cause risks fixing the wrong line.
- 1c: new routing for a state the gate already accepts (A,B,C reject).
- The done-criterion runs prep and advance-phase in the loop, so a text-only change cannot pass it (C's concern).
- Baseline: design-prep.test.ts 82 pass 0 fail at a1eaa34974, 2026-11-28.

## Taken

A's pick under full autopilot, not operator words: 1a.

- Reason: signposts 1a (delete the bypass, one close path) and 6a (prove the reported sequence red first).
- Rejected 1b: anchors the plan on a cause the evidence contradicts. Rejected 1c: adds routing.
- Standing dissent: C wanted the guard locked (map-rebuttal-C.md F5).
- Binding: the pooled-only shortcut in run-satellite-live-replay.ts (replay-no-design.test.ts) is excluded; it skips design-prep on legacy fixtures and is not this route.
