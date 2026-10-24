# Merged opening map: effort-failure-reruns

## Cause (A,B,C)
Confirmed. `verification-gate-failure.ts:106` admits only when every pinned mismatch matches the spawn; one spawn carries one handoff, so 2+ mismatches on different handoffs (or skills) block every rerun. Reconcile does not clear mismatches (C F2, B F5). Clearing the last entry drains the effort refusal in `advance-phase.ts:691-698` with no change there (B F4, C F5); full close still needs the usual completion coverage (B).

## Fork 1 admission quantifier
- 1a (A,B,C) Admit when the spawn reruns at least one open pinned mismatch; else block listing all (message is then exact, C). Cost: rerun of A runs while B is open; B's work never progressed and close still refuses (C).
- 1b (C rejected, A rejected) Coarsen to skill+phase: lets a same-skill spawn on a new handoff bypass.
- 1c (A,B rejected) Clear all same skill/phase on one verified rerun: erases evidence for work never rerun.
- 1d (C rejected) Operator clear command / per-skill scoping: weakens the veto, no need.

## Fork 2 rerun identity shared by admit and clear
Evidence (A, traced 2026-10-21): `normalize.ts:70` sets `invocation.handoffPath = toolInput.args || null`; `pretool-skill.ts:423` and the dispatch carry the same string; `skill-completion.ts:907` stores `''` as null. So a positional rerun with the same args stores the same raw string both sides. A rerun with no args is admitted today against a failure with a path (`verification-gate-failure.ts:137`, test `effort-failures.test.ts:278`) but its completion has a null path and never clears it (`skill-completion.ts:839`): admitted, never cleared. Path-spelling divergence (normalized at admit, raw at clear) is a second admit-but-never-clear path (A,B,C). The deferred-progression matcher `hook-state-tracking.ts:1595-1602` already uses strict null plus normalization.
- 2a (A,B) One shared predicate for admission and clearing: case-insensitive skill, equal phase, failure path null matches any, else both non-null and equal after `normalizeRepoRelative`. Removes the class. Cost: the admission test at `effort-failures.test.ts:278` becomes a false expectation and is deleted with its reason (a no-args rerun cannot clear it).
- 2b (C) Normalize in clearing only, keep admission's null-invocation wildcard; defer sharing. Cost: keeps the admitted-never-cleared no-args path.
- Differ: C deferred sharing because null semantics differ; the trace shows the admission wildcard admits a run that cannot clear, so the difference is the bug, not a legitimate split (A).

## Fork 3 proof (A,B,C)
Hook tests on real temp hook state through `rule.run`, `completeDispatch` and `pendingRefusals`: two pinned mismatches same skill/phase different handoffs; rerun of each admitted; unrelated spawn and same-skill third handoff blocked; mismatches on two skills, rerun of one admitted; verified rerun under a new dispatch id with a different path spelling clears only its entry; mismatch or unverified rerun keeps it (B Q3); `pendingRefusals` names the remaining entry, then none. Red first on main. No live run.

## Off route
- Slot-rendered reruns (A, C D3): failures from slot dispatches store the slot name; the matcher has no declared-skill candidate. Not #324's path: the block message is built from `failure.skill` (`verification-gate-failure.ts:113`) and named `write-satellite-batch`.
- `no-model-request` rerun does not clear (C F7/D4).
- Unpinned-skill entries ignored at admission but refuse close (C R5).
- Gate/checker layers still match-all on skill+phase (C R3); not the same shape today.

## Pitfalls
- Refusal moved one step later: removed by 2a and the clear criterion (A,B,C).
- Over-admission: kept-blocked neighbour criteria (A,B,C).
- Test reuses the old dispatch id and hides identity bugs: new dispatch id in the clear criterion (B Q2).
