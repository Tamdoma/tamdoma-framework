# step-outcome proposed final shape (A's pick under full autopilot), 2026-11-23

Corrections against the merged notes are marked [changed] or [added].

## Q1 outcome record
1. Script steps: `verify-rendered-review.ts` and `prepare-rendered-review.ts` write their log on every exit from one exit path through `writeLogFacts`. Success writes `result: DONE`. A thrown halt writes `result: FAILED` plus one new log fact `halt: <CODE>` and the halt message in the body. [changed: no `HALT` outcome value; B,C] The hand-written log blocks are deleted. Completion surfaces a log's `halt` code as that halt instead of `LOG_RESULT_FAILED`.
2. Model workers: `subagentstop-skill.ts` refuses the worker's stop once when the bound dispatch's declared `outputs.log_path` is absent, naming the path. Once only (the payload's `stop_hook_active`, or the hook's own record of a prior refusal for that stop). Runs before `completeDispatch` claims the record, never on a suspended stop. [added, C] When the stop arrives before the dispatch is bound (the `PendingSkillStop` path), no refusal is attempted. Charting probe before handoff: a forked skill worker refused at SubagentStop continues and can write a file.
3. Wording: a returned run with no log is recorded `NO_LOG: returned without its log`. "killed run" stays only for dead-session closes. [added, B] Every reader of the old prefix follows: `recheck-completion.ts` replay kind and `skill-completion.ts` recheck hint.
Signposts: 3a one halt rule; 4a the refusal is a spend guard that replaces a paid rerun.

## Q2 halt order
Evidence-validity halts (missing, stale, invalid review) stay fail-fast. [added, B] Repair-required findings (page content, entry photo, converged home photos) are collected; the design-request merge runs and writes; then one halt names every class with its route and the requests written; no `repairs.json` envelope on that halt. [changed: decided now, C] Per-site `design` findings always write `design-review-request.json`. A `same_design` pair involving a site in a halting convergence group writes no `homepage-design-blocked.json` row and consumes no design allowance in that round. The two assertions pinning the old order go.

## Q3 admission fact
Delete `currentPhaseDoneLogPath`, its branch and `hasDoneLog`. Admission reads the saved phase. The admission refusal names the open phase and its recheck command. `recheck-completion.ts` `eligibility` says "phase <x> is not current (<y>)" for a mismatch instead of "completion already passed". [changed: C's `processProgression` return sentence dropped, B R4] The pre-entry refusal stays. The branch's allow tests go, keeping one proof that next-slot is refused despite a DONE log while same-slot, backward and recorded-skip admits pass.

## Q4 worker shells
A worker's stop that carries its handback while an own shell still runs is refused once, naming id and command, through the same refusal point and once-rule as Q1.2. [added, B R5] A worker with no handback (not offered, or none made) is never refused for a shell: its stop suspends as today, and the suspension notice is queued for `shell-running` as it is for `child-not-terminal`. The hook kills nothing. [kept against C] No `run.md` line: the refusal reaches the worker at the moment for every skill. One leaf with Q1.2 (one refusal point, one probe), standing dissent C.

## Q5 uncommitted files
[changed: B + C3, rejecting A's completion refusal; B,C]
1. When a slot closes (never mid-slot while a sibling phase of that slot runs), the close commits every changed, blocklist-filtered path under the closing slot's declared roots: each dispatch's `outputs.deliverable_dir`, or the blueprint binding's root when a phase's handoffs carry none.
2. `blueprintCommitPosition` stops skipping `actor: system` phases (only `user` stays skipped), so foundation-init commits.
3. Deleted as redundant: `stageDeletedDispatchFiles` and root holds at close, `resolveRetryTransfers` and `terminal_snapshot`.
4. Per-dispatch step commits stay as progress commits. `held_files` stays; its liveness check already prunes entries the close commits. Deleting `held_files` is recorded only, not built here.
Done-criterion shape: a fixture walk with a halted first attempt, a new-id retry, an `actor: system` phase and an undeclared side file under the phase root ends with the root clean in `git status` and no root hold.
