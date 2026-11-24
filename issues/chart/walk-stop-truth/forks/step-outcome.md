# Step outcome and phase close

## Question

Q1 (#854, #848). A step that ends without its log is recorded today as `NO_LOG ... killed run` (`.claude/hooks/posttool/skill-completion.ts`, the killed-run branch). `verify-rendered-review.ts` writes its log only on success, by hand, and a `GateHalt` reaches `main().catch` with no log. A forked model worker (`test-audit-deliverable`) returned findings and wrote no log. Who writes the outcome record of a step on a halt or error exit, and what does completion say when no record exists?

Q2 (#862). `verify-rendered-review.ts` throws `PHOTO_REPAIR_REQUIRED` from `mergeReviewFindings` and from the home-photo convergence check before `mergeVarietyFindings` writes design requests. Commit 57872ac966 chose that order. Does the gate collect every recorded finding, write what it can route and halt once, or keep today's order?

Q3 (#859). `validate-phase-sequence.ts` admits the next slot when a DONE log exists for the current phase, while `recheck-completion.ts` `eligibility` refuses a completion whose phase is no longer current (`completion already passed`). Which single fact admits a next-phase dispatch, and what happens to a completion that passed while its phase was not yet current?

Q4 (#858). `hook-state-tracking.ts` marks a worker stop `suspended` while any shell it launched is still running (`shell-running`). A worker handed back DONE while its own `pgrep -f` wait loop (which matched itself) kept running, and the phase never closed. How do a worker's shells end so that a finished step closes and no real background process escapes phase close?

Q5 (#802). A walk reached `completed` with about 410 network files never committed and no `foundation-init done` commit. A `kind: root` hold from the halted first foundation-init dispatch stayed in `held_files`. The commit path (`step-commit.ts` `commitStepOutputs`) only records holds, and only the held-list reader releases them. What leaves a passing step's files uncommitted, and what makes every passing step's files committed by phase close?

### Carries

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/INTAKE.md (seeds #802, #848, #854, #858, #859, #862).
- Signposts (session, A's picks): /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/forks/signposts.md. 1a one home per fact, 3a one executable contract every side imports (one halt rule: every step records its own outcome, halt code included), 4a hooks keep hard safety and spend guards only, 5a a test exists only as a done-criterion's proof and the leaf deletes what it makes redundant, 8a new walks only.
- Lock, seed decision #836 (forks/seed-836.md): fix in the framework; make builds cheaper and catch the mistake earlier by removing or simplifying a step rather than adding another check. It binds #836 only.
- Operator instruction (2026-11-23, every chart): remove code and redundancies rather than add; systems view, loops and stocks; learn from previous merge mistakes; no flaky or redundant tests.
- Related fork: forks/hook-misfires.md (#801, #836).

## Findings

Blind notes slots/step-outcome-A.md, -B.md, -C.md; merged slots/step-outcome-merged.md; rebuttals slots/step-outcome-rebuttal-B.md, -C.md (2026-11-23). Research tier: better-than-training (HEAD code, consumer transcripts, consumer git history).

- #848 transcript (Buffalo `3b1c7061`, subagent `agent-a23035b7bcd8a3646`): 54 Bash calls, no write to the log, no refusal, `end_turn`; the stop hook printed `killed-run-no-log` at exit 0. The skill's log rule is stated; the worker skipped it (A,B,C).
- #802 probe (A, read-only clone of MDConsultingNY/rejuvenations-boutique-medspa): 404 of 410 hand-committed files were never in any walk commit; walk commits landed in the same folders. Causes: narrow `work.items` outputs (`step-baseline.ts` `resolveStepOutputs`), baseline absorption of uncommitted files, and `actor: system` phases never committing (`skill-completion.ts` `blueprintCommitPosition`). The root hold is staged for every unfrozen system-phase record, not by the halt (B R6). The reported cause is not the cause.
- Full positions, evidence and pitfalls: the merged file.

## Charting proofs

- Stop-refusal probe (Q1.2, Q4), 2026-11-23, door t1xr. Command: `akrogon run-check --name stop-refusal-probe --holder <chart>/direct --sessions 1 -- sh -c "cd <scratch> && claude -p 'Run the probe-fork skill.' --model claude-haiku-5-5 ..."` against a scratch project with a `context: fork` skill that backgrounds `sleep 900` and a SubagentStop hook that blocks once. n=1, reason: the only way to observe that a forked worker refused at SubagentStop continues, writes a file and can stop its shell. Result: the host's permission layer denied the launch before it ran (needs row N5, observed denied). Nothing ran, nothing to clean up, no session used. Limits: proves nothing about the harness. The refusal parts are cut at handoff (below).

## Taken

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and one final-shape check (slots/step-outcome-final-shape.md, -final-check-B.md, -final-check-C.md). Signposts that decided: 3a (one halt rule, one admission fact), 1a (one home for phase position and for uncommitted files), 4a, 5a, and the operator's "remove before add".

Q1 outcome record.
1. `verify-rendered-review.ts` and `prepare-rendered-review.ts` write their log on every exit after the handoff is read, from one exit path through `writeLogFacts`. Success: `result: DONE`, `coverage: complete`. Halt: `result: FAILED`, `coverage: complete`, one new log fact `halt: <CODE>`, the halt message in the body. A failed log write never replaces the halt's own message and exit code. The hand-written log blocks go. Completion surfaces a log's `halt` code as that halt instead of `LOG_RESULT_FAILED`.
2. Stop refusal for a missing model-worker log: decided, then cut at handoff because its required probe could not run (N5 denied). Lands in Off route. Shape kept for re-charting: refuse before `recordAgentStop` (pre-judge with `evaluateAgentStop`, write no stop event for a refused stop); refuse only a `terminal` stop with a bound dispatch whose declared log is absent; one refusal names every unmet obligation; once per stop.
3. A run that returned without its log is recorded `NO_LOG: returned without its log`; "killed run" stays only for dead-session closes. Every reader of the old prefix follows: `recheck-completion.ts` replay kind, `skill-completion.ts` recheck hint, `advance-phase.ts` `isKilledRecord`, `stop-excluded-worker.ts`.
Rejected: completer writes the log from the reply (observer writes the owner's truth); per-skill prose (#731, past mistake 4); a `HALT` outcome value (splits failure handling across readers; B,C).

Q2 halt order. Evidence-validity halts (missing, stale, invalid review) stay fail-fast. Repair-required findings (page content, entry photo, converged home photos) are collected; the design-request merge runs and writes as today (a request, or a blocked row when the allowance is spent); then one halt names every class with its route and the requests written; no `repairs.json` envelope on that halt. A `same_design` pair involving a site in a halting convergence group writes no row and consumes no allowance in that round. The assertions pinning the old order go.
Rejected: today's order (four masked rounds, #862); photo findings as envelope entries (changes the envelope contract for every consumer).

Q3 admission fact. Delete `currentPhaseDoneLogPath`, its branch and `hasDoneLog`; admission reads the saved phase. The admission refusal names the open phase, and adds the recheck command only when an open record exists for it. `recheck-completion.ts` `eligibility` says "phase <x> is not current (<y>)" instead of "completion already passed". The pre-entry refusal stays. The branch's allow tests go, keeping one proof that next-slot is refused despite a DONE log while same-slot, backward and recorded-skip admits pass.
Rejected: replaying a passed completion (relaxes the prior-visit guard); keeping both facts.

Q4 worker shells. The suspension notice is queued for `shell-running` as it is for `child-not-terminal`, naming the shell id and description (`backgroundTasksOf` keeps `description`). The hook kills nothing. The refusal of a handed-back stop with a running own shell is cut with Q1.2 (same probe, N5); its re-charting shape: refuse a `suspended` stop whose conditions hold `shell-running` and whose entry holds a handback, and probe that the worker's tool list can stop a shell.
Rejected: ignore shells once handed back (a real process escapes phase close); the hook kills (no pid); a `run.md` line (per-skill prose; standing dissent C, who would add it beside the hook).

Q5 uncommitted files. 
1. When a slot closes, including the advance to `completed`, the close commits every changed, blocklist-filtered path under the closing slot's declared roots: each closing dispatch's `outputs.deliverable_dir`, plus `advance-phase --manifest`'s `output_dir`. No fallback root: a phase that declares none sweeps nothing. `deleteBlueprintPhaseRecords` returns the swept roots inside the state callback, and one commit helper runs after the write at its three call sites.
2. Deleted as redundant: `stageDeletedDispatchFiles` and root holds at close. `resolveRetryTransfers` and `terminal_snapshot` stay (direct-mode retries need them; B P12).
3. No change to `blueprintCommitPosition`: the slot-close commit covers `actor: system` phases (B P11). A system phase whose handoff declares no root is an `Open for the plan:` question, answered against the fixture.
4. Per-dispatch step commits stay. `held_files` stays; deleting it is recorded only.
Rejected: A's completion refusal on held entries (blind to the 404 never-held files; B,C); per-unit output declarations (a second list of what each script writes; B, C after rebuttal); a fallback to the blueprint `artifact_root` (sweeps other networks).

- Correction 2026-11-23 after the leaf review (A's pick, one batch):
  - Q4: the notice is a branch of its own, outside the `child-not-terminal` re-judge gate, and queues only when the stopping worker has handed back and a condition is `shell-running`. A mid-run wait on an own shell before handback is the normal case and stays silent (B S1, C).
  - Q5: closing roots are collected by a pure helper on every advance, including `completed`; `deleteBlueprintPhaseRecords` stays skipped at `completed`, where the walk receipt needs the records (C). The close-time call of `stageDeletedDispatchFiles` and its root holds go; `rewindChecked` keeps its call (C).
  - Q1.3: the hook code `killed-run-no-log` and its "treating the run as killed" message are renamed with the record (B H1).

Leaves: halt-record (Q1.1, Q1.3, Q2), admission-reads-phase (Q3), shell-stall-notice (Q4 notice), phase-close-commit (Q5). No dependencies.
