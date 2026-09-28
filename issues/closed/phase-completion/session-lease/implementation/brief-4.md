# Brief-4: CLI approval plus release (session-lease unit 4)

## 1. Goal

Serialize CLI and approval writers on the lease lock and ship the release script. Plan D8, D9. Four files. Needs brief-1 landed.

## 2. Numbered acceptance criteria

1. `approveCheckpoint` in `hook-state-checkpoint.ts` runs its existing `withProgression` call inside `withLeaseLock(null,(held)=>...)` with no owner check; satellite `resolve-gate.ts` scripts and `userprompt-controls` approval need no edits.
2. `advance-phase.ts` and `enter-blueprint.ts` wrap their `withProgression` call the same way with no owner check; usage strings and exit codes unchanged.
3. `.claude/workflow/scripts/release-session-lease.ts` takes no args, reads no session variable, takes the lease lock, deletes the lease file when present, releases the lock, prints the previous owner (`session_id` plus last-seen ISO) or `no lease held` when absent, exits 0 in both cases.
4. After release returns, no former-owner binding or progression can land; races serialize on the lease lock with no deadlock.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` `approveCheckpoint`/`withProgression` call (copy this wrap shape)
- `.claude/workflow/scripts/advance-phase.ts` and `enter-blueprint.ts` `withProgression` call sites
- `.claude/hooks/infrastructure/session-lease.ts` `withLeaseLock` plus lock helpers (copy for the release script)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read before editing. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Edit `hook-state-checkpoint.ts`: import `withLeaseLock`; wrap only the `withProgression<ApprovalOutcome>(...)` call in `approveCheckpoint`; no other hunk.
- Edit `advance-phase.ts`: import `withLeaseLock` from `../../hooks/infrastructure/session-lease`; wrap the `decision = withProgression<AdvanceDecision>(...)` call; same for `enter-blueprint.ts` `result = withProgression<BlueprintEntryResult>(...)`.
- New `release-session-lease.ts`: `#!/usr/bin/env bun`, imports lease path plus acquire/release/read helpers (export them from `session-lease.ts` if not already exported, without changing their behavior), prints `Released session lease held by <session_id> (last seen <ISO>)` or `No session lease held`, exit 0. No `--help` surface beyond usage on unexpected args (exit 2).
- No satellite edits, no `userprompt-controls` logic edit in this unit (refresh comes later).

## 5. Do-not, reasons and exceptions

- Do not add an owner check to CLI or approval; any caller can only perform the valid advance because evidence is phase-bound. Exception: none.
- Do not add a session arg or session env read to the release script; takeover is an unauthenticated release by design. Exception: none.
- Do not touch pretool, posttool, progression, refresh sites, tests, fixtures, or checksums. Exception: the minimal export additions in `session-lease.ts` for path/lock/read helpers if needed.
- Do not change scope or any interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: no owner check because phase binding already constrains the writer; no session input on release because it is unauthenticated by design; other surfaces frozen except minimal helper exports; scope changes return as mismatch unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (Criterion 1) Wrap `approveCheckpoint` per section 4.
2. (Criterion 2) Wrap the two CLI calls per section 4.
3. (Criteria 3-4) Write the release script; temp smoke on a temp repo: release prints owner and deletes, second release prints no-lease, next admission takes free.
4. Delete temp smoke; confirm `git status --short` shows only the four files plus earlier briefs.
5. Run the section 7 command and paste results.

Advisory size: 4 files, under 14 turns.

## 7. Commands

```bash
export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. This is the only suite command for this unit.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, temp smoke is deleted, the diff is the four files, and the section 7 result is pasted. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
