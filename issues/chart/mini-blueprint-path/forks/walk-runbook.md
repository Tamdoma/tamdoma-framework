# What the walk runbook says about closing a review

## Question

Q1. Which `mini-blueprint-plan.md` lines does this chart change: only what the repair change needs (1a), or also the checkpoint and resume claims with a handoff-id rule (1b)?

### Carries

forks/gate-route.md. Signposts. Leaf repair-round-bound criterion 5 edits the same file.

## Findings

B F5, D16-D18; C item 5. `skill-completion.ts` `evaluateSkillCompletion` returns `progression: null` for direct handoffs; an out-of-slot blueprint completion is refused; neither writes `checkpoint_gate` or a state row (B). Buffalo state holds no Recent-Actions rows (B).

## Taken

A's pick under autopilot, 2026-11-22: 1a. The #816 leaf states in `mini-blueprint-plan.md` that every walk phase handoff is drafted through `draft`, that a walk review closes on a fresh run writing `repairs: []` or on the round bound and never through `advance-phase.ts`, and replaces "auto-advances after deterministic verification passes" for review phases with the Repair Lane exit. Reason: needed for the handed outcome; the rest is not reported by a seed. Rejected: 1b (outside #816 and #820; recorded under Off route). Standing dissent: B (delete the false claims here).

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md X4)

A's correction under autopilot: the close rule points at `workflow/orchestrator/parallel.md` "Repair Lane" only and names no round bound. The bound arrives through that pointer when repair-round-bound lands, so the two leaves do not write the same sentence.
