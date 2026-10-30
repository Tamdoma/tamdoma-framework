# hook-work rebuttal, slot C (disagreements only)

## X1. A's Q3 finding does more than the merged notes record: it rejects B's pick outright and makes Q3 a dependency of Q1 and Q2.

I accept A's finding and verified it (tier: source on HEAD, 2026-10-29): `reconcilePendingInline` runs inside `runAdmission` and calls `completeDispatch` at `pretool-skill.ts:175` and `:192`, so a pending inline completion runs `runVerificationGates` inside the 8 s fail-closed admission hook. The caller set is wider than the merged notes say: `completeDispatch` is also called from `posttool-taskstop-skill.ts:164` (PostToolUse TaskStop matcher, timeout 8) and `posttool-failure-skill.ts:91`, besides PostToolUse Skill, SubagentStop, and the unbounded `effort-evidence-reconcile.ts` script.

Write instead three things the merged notes do not say. One, B's pick is rejected, not open pending a paid proof: raising the PostToolUse and SubagentStop timeouts to about 900 s leaves at least three 8 s hook callers, and the pretool one cannot be raised without making every admission wait on gate runs behind a fail-closed block. Proving the host honours 900 s answers a question that no longer decides anything. Two, C's pick as merged names the wrong fix point: consume-vs-execute cannot live in any hook, it must be a mode inside `completeDispatch` itself, defaulting to consume-only, with execute passed explicitly only by unbounded callers (`recheck-completion.ts`, `effort-evidence-reconcile.ts`). Then a hook caller nobody listed still cannot execute gates. Three, Q1 and Q2 cannot meet their own success condition while this path exists: admission can still exceed 8 s and block an unrelated Skill call because a previous inline dispatch is being completed inside it. The consume-only default must land in the same leaf as, or before, the admission-cost work.

## X2. A's option "gates leave all hooks; an explicit command runs them" is under-scoped as written.

`completeDispatch` does more than gates: completion records, notices and phase progression are judged on the same pass, with gate outcome as an input (tier: source on HEAD, `skill-completion.ts` gate block feeding the completion result). Moving gate execution to a later explicit command therefore also needs a rule for what progression does between completion and that command, or a phase can advance on a completion whose gates have never run. The merged option names no such rule and no `advance-phase` change.

Write instead: the explicit-command home already exists as the fallback (`recheck-completion.ts`, `effort-evidence-reconcile.ts`, both unbounded). As a primary route it is a bigger change than C's pick, not a simpler one, because it must also move or defer progression. Worker-lifetime execution keeps gate outcome available at the moment `completeDispatch` already consumes it.

## X3. B's Q1 bootstrap has no existing command to run.

The merged differ says records written before the fix are bootstrapped "outside the hook through an existing reconcile/close command". No standalone reconcile command exists (tier: source search on HEAD, 2026-10-29): `reconcileDeniedDispatchesInState` is called only from admission and from inside `advance-phase.ts` during a phase-close attempt, which a session whose every Skill dispatch is blocked cannot be asked to perform as a cursor-seeding step, and should not perform as a side effect of one.

Write instead: either scope a new bootstrap step (a command, or a step in the consumer snapshot updater that installs the new hook code) as part of B's option and price it, or take C's position: one substring-filtered full scan on the first post-upgrade admission, run outside the state lock, after which every record carries a cursor. As merged, B's option is a destination with no path.

## X4. The registry differ is resolvable now, against my own cache pick.

The merged notes leave B's walk removal and C's persistent JSON cache as co-equal picks. The walk is the defect (tier: source and scratch measurement on HEAD, 2026-10-29): `findSkillFiles` recurses into every directory under `.claude/skills`, which is 4,724 directories in this repo, to find 100 `SKILL.md` files, 95 of them at `skills/<name>/SKILL.md` and 5 at `skills/_shared/libraries/<name>/SKILL.md`. A full warm build here takes 46 ms, so the 1.8 s in #479's consumer profile is the recursive walk and file reads under cold, loaded conditions, not the parse work a cache would save. A fingerprint cache also has to stat its way to validity on that same cold filesystem and adds an invalidation file to every consumer install.

Write instead: discover at the two fixed depths and delete the recursion. Only if a cold consumer-shaped measurement after that still shows a material registry cost does a cache earn its place. C withdraws cache-first.
