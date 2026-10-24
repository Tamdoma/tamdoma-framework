# Split

## Question

Q1. How are #362, #368 and #369 handed off, and does #369's guard depend on #368?

### Carries

- [dilutor-swap-baseline](dilutor-swap-baseline.md) Taken.

## Findings

- #368's repair changes bodies on existing networks, and #369's guard then refuses `keep` on those pages. The guard is correct on its own. (A,B)
- Fork exchange 2026-10-23: `slots/split-B.md`, `slots/split-merged.md`, `slots/split-rebuttal-B.md`. Tier: better-than-training, inspected code, read 2026-10-23.
- No leaf consumes another's output: #369 is tested with an edited fixture, and the shared `verify-network.ts` file does not order #362 and #368. (A,B)
- The guard compares the recorded hash with the current body and does not know the cause, so one changed-body case covers an h1 removal and a dilutor link swap; no combined release check. (A; B withdrew its proposal in rebuttal)

## Taken

A's pick (autopilot, 2026-10-23): **three standalone issues, one leaf each, no `blocked-by`, debate no.** Reason: three independently checkable outcomes with no output dependency; an epic or merge adds review and rollback scope without removing an interface.

- #362 → `satellite-predeploy-dilutor-swap`
- #368 → `satellite-verify-body-h1`
- #369 → `satellite-photo-keep-guard`

Rejected: merge all three (mixes a cycle-lifecycle change with two narrow fixes); epic with ordered children (a shared incident is not a dependency); #369 first (release caution, not a code dependency); a combined release check (one changed-body case already proves the cause-agnostic guard). Standing consultant dissent: none.
