# Brief 5: concurrent single-slot launcher sessions for the execution phase (authorized mismatch fix)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-trace`
Authorizes: brief-3 mismatch of 2026-09-26 (in-session Skill calls serialize under `claude -p` 2.1.280)
Evidence (B-verified): run `d8ba21d-20260926T180905Z`, one session, five slot pretools at 20:19:15 / 20:22:15 / 20:25:22 / 20:28:34 / 20:31:28, each receipt embedding the worker's final result. Single-session overlap is unmeasurable on this host.

## 1. Goal

Revise the execution phase to five concurrent single-dispatch launcher sessions (one distinct named slot each), preserving genuine simultaneity with honestly measured hook-mtime overlap. This revises plan D4's single-session shape; the deviation and its reason are recorded in the plan notes for review.

## 2. Numbered acceptance criteria

1. Execution launches five `launchSkillSession` calls concurrently (one `claude -p` process per batch), each prompt invoking exactly one Skill (`meta-batch-slot-N` with batch N's handoff, run-slot-scratch prompt shape), host tier sonnet/high; each session asserts exactly one dispatch for its slot.
2. Slot events, overlap math, receipt shape and checker are unchanged: `slot_events` collected across the five sessions, `max(dispatched_at) < min(stopped_at)` measured from hook mtimes, receipt `sessions[]` holding all eight sessions (prep, five execution, finalize, repair).
3. A green trial run passes the unchanged checker with exit 0, with all five slots genuinely overlapping.
4. Prep, finalize, gates, mutation, repair and receipt logic are untouched except for the execution-phase call shape and session aggregation.
5. Section-7 commands pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/run-batch-lane-trace.ts` (the execution-phase block only)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession` contract; concurrent calls are independent processes, capture scan is keyed by `session_id`)
- `.claude/workflow/scripts/run-slot-scratch.ts` (single-dispatch prompt shape to copy per session)
- Copy this pattern: `Promise.all` over independent session launches with per-session dispatch assertions.

## 4. Change list and needed interfaces

Files: edit `.claude/workflow/scripts/run-batch-lane-trace.ts` (execution phase plus session aggregation) only. No checker, lib, hook, skill or doc changes.

Per-session prompt: `Invoke the Skill tool with skill "meta-batch-slot-N" and args "<handoff>". Then stop.` Slot N serves batch N explicitly (no shared occupancy state exists across sessions; session-scoped claiming makes this contention-free). Keep the 1800s per-session timeout. Concurrent capture writes share `<consumer>/.temp/hook-capture/` with unique per-dispatch filenames; no locking needed. If the subscription rate-limits concurrent sessions, return a mismatch with the rate-limit evidence instead of serializing silently.

## 5. Do-not, reasons and exceptions

- Do not redefine `dispatched_at`/`stopped_at` or touch the overlap math: the measurement stays honest hook mtimes; exception is a revised brief from B.
- Do not touch the checker or its fixtures: they already accept N sessions; any checker change is a mismatch with evidence.
- Do not serialize the five launches to dodge rate limits: simultaneity is the proof; rate-limit evidence comes back as a mismatch.
- Do not touch prep, finalize, gates, mutation or repair logic in this brief: brief-3 owns them and they are green.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: exclusions above hold because only the execution fan-out shape changes while every measurement stays put; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; rewrite the execution block to concurrent single-slot launches with per-session assertions (criteria 1, 2, 4).
2. `wip:`-commit, then trial-run in background with log polling until the unchanged checker exits 0 with measured five-way overlap (criterion 3).
3. Run the section-7 commands; paste results plus the trial receipt path and checker output in the report.

Advisory size: about 1 file and under 8 turns plus trial-run polling. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order:

```bash
bun run hooks:typecheck
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here. The trial live run is this brief's own verification, not this section's regression net.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command results, the trial receipt path, and the trial checker output showing measured overlap. B re-runs at the final HEAD for the recorded evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
