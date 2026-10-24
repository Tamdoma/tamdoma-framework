# Opening map, slot A: effort-failure-reruns

## Cause check (confirmed)

- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:106` computes `unmatched = entries.filter(f => !isEffortFailureRerun(invocation, f))` and blocks when non-empty (107-117). A spawn carries one handoff path, so with two mismatch entries on different handoffs no spawn empties `unmatched`. Confirmed by reading; tier better-than-training, 2026-10-21.
- The only clear on a rerun is `clearMatchingEffortFailures` (`.claude/hooks/posttool/skill-completion.ts:828`), reached only by a verified record from an admitted dispatch (`:917-919`). `advance-phase.ts:691-698` refuses close while any entry for the phase is not accepted-current. So the deadlock is total.
- Original intent: `issues/closed/opus-effort-tiers/effort-dispatch-guard/design.md:102` "A Skill spawn is blocked while any effort failure exists, unless it is a re-run of the failed dispatch's skill and phase (and handoff path, when present)." Written for one failure; the code generalised it to "every failure". The two-failure test (`effort-failures.test.ts:242`) only covers an unrelated spawn.

## Forks

### F1 admission predicate
- 1a (pick) Admit when the spawn reruns at least one open mismatch failure (`entries.some(isEffortFailureRerun)`); otherwise block listing all. Others keep blocking unrelated spawns and phase close. Cost: none found. Later: a rerun of X runs while Y on another skill is open; Y still holds close, so nothing builds on Y.
- 1b Admit when skill and phase match every failure, ignoring handoff. Rejected: still deadlocks across skills, and loosens the handoff scope the guard was built with.
- 1c One verified rerun clears every failure of the same skill and phase. Rejected: discards evidence for 8 handoffs whose output was written at the wrong effort.

### F2 one matcher for admit and clear
- Admission normalises paths (`normalizeRepoRelative`, rule:136-139) and admits when the invocation has no handoff path; clearing compares raw strings (`skill-completion.ts:836-841`). A rerun admitted under a differently-shaped path then verifies but clears nothing: the same deadlock one step later.
- 2a (pick) One shared predicate on (skill, phase, handoff path) used by both. Removes the class. Cost: decide the null-handoff case once (admission treats a null invocation path as a match; clearing must not let a handoff-less run clear a handoff-scoped failure, or must, by the same rule).
- 2b Leave clearing alone. Rejected: keeps an admit-but-never-clear path.

### F3 proof
- Hook tests through the real rule and `completeDispatch` on temp hook state (existing pattern in `effort-failures.test.ts`): two mismatches on different handoffs, rerun of one admitted, verified record clears only it, the other still blocks an unrelated spawn and `advance-phase` close; second rerun clears; close admitted. Red first on main. No live run.

## Practitioner questions
- Does the block message stay truthful? It says "Re-run ... to clear" for each; after 1a it is.
- Slot-rendered reruns: failure.skill is `dispatch.skill`, which can be a `meta-batch-slot-N` name (`skill-completion.ts:858`), and isEffortFailureRerun checks only `invocation.skillName`, unlike `isGateRerun` (rule:46-50) which also accepts the handoff's declared skill. A slot failure rerun via another slot never matches. Not #324's path (skill was write-satellite-batch). Off route unless a peer finds it on the same path.

## Pitfalls
- Moving the refusal one step later (F2). Removed by 2a and a criterion that the rerun's verified record clears the entry.
- Over-admitting: an unrelated spawn must stay blocked. Removed by keeping the existing two-failure unrelated-spawn case as a criterion.
