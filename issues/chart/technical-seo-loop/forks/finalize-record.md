# Finalize record (#926)

## Question

The fix walk's last step (`consumption-finalize`, a step the main session runs with no skill) is told to write "logs", but the write guard only lets registered skills write logs. What should that step record?

Research: better-than-training · `.claude/workspaces/website/blueprints/technical-seo-fix.md:121`, `hooks/validation/validate-orchestrator-work.ts` logs branch, read 2026-11-28 · the step is the only manual phase asking for a log; deferred items live in `execution-plan.md` (`:96`), applied files in the apply log, PASS in the verify log, and nothing reads `logs/manual` or `consumption.md` · it made deletion the recommendation.

- 1a (recommended) Delete the write ask: the step reports the outcome to the operator at its checkpoint, naming the apply log, the verify log and the consumer folder. Nothing new to keep in sync.
- 1b Name `user/technical-seo-fix/<site-slug>/consumption.md` as the record. Writable, but a second copy of facts that already have homes and no reader.
- 1c Drop only "and logs", keep "workspace run state". That phrase names no file the step can write.

Pitfalls avoided: a guard opened to `logs/manual/` would let every main-session write into the log lane; 1a removes the ask instead of widening the guard.

Reply `1a`.

Challenge check: C first held 1c and conceded 1a in rebuttal; A first held 1b and drops it (no reader, B E3; C rebuttal 1).

### Carries

Signposts 1a (one home per fact, remove before adding).

## Findings

Merged notes: ../slots/map-merged.md F1. Peers: B O1, C conceded O1 (map-rebuttal-C.md 1).

## Taken

A's pick under full autopilot, not operator words: 1a. Reason: signpost 1 (one home per fact; remove the cause). Rejected: 1b (dead file), 1c (unwritable wording), a guard branch for `manual` (widens the log lane). Standing dissent: none.
