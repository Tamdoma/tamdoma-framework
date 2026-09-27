# Brief-5: refresh fan-out (session-lease unit 5)

## 1. Goal

Refresh the lease from every remaining session event. Plan D6. Ten files, one hunk each. Needs brief-1 landed.

## 2. Numbered acceptance criteria

1. Each covered entry calls `refreshLease(sessionId,leaseNow())` once after stdin is parsed, guarded by `sessionId!==null`, wrapped so it never throws or blocks the hook outcome.
2. Covered files: `subagentstop-skill.ts`, `posttool-taskstop-skill.ts`, `posttool-failure-skill.ts`, `posttool-read.ts`, `pretool-read.ts`, `pretool-grep.ts`, `pretool-bash-astro-init.ts`, `pretool-web-surface.ts`, `index.ts` Write/Edit, `userprompt-controls.ts`.
3. `posttool-git-executor.ts` is untouched (derived queue drain that discards stdin, not a session signal).
4. Non-owning sessions never change the lease; throttled (under 60s) and absent/unparsable cases write nothing (already proven by the module; this unit only wires the calls).

## 3. Read-first list

- `.claude/hooks/infrastructure/session-lease.ts` `refreshLease`/`leaseNow` (copy this one-line call shape)
- `.claude/hooks/posttool/subagentstop-skill.ts` stdin parse plus `captureHookStdin` (copy this placement: immediately after)
- `.claude/hooks/index.ts` Write/Edit stdin block and `userprompt-controls.ts` stdin block (same placement)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read before editing. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- One hunk per file in section 2: `import {refreshLease,leaseNow} from '../infrastructure/session-lease'` (adjust relative depth per dir), then after stdin parse and `captureHookStdin` add `try{const sid=(hookData as {sessionId?:string|null}).sessionId??(raw as {session_id?:string}).session_id??null; if(typeof sid==='string'&&sid!=='') refreshLease(sid,leaseNow());}catch{}` using each file's existing session variable when present (`hookData.sessionId`, `stdinResult.data.sessionId`, `sessionId`).
- `pretool-skill.ts` and `posttool-skill.ts` already refresh from brief-3; do not touch them here.
- No signature changes, no logic changes, no message changes.

## 5. Do-not, reasons and exceptions

- Do not touch `posttool-git-executor.ts`, progression, CLI, release, admission, binding, tests, fixtures, or checksums. Exception: none.
- Do not let refresh throw or change any allow/block outcome; it is fire-and-forget. Exception: none.
- Do not create the lease from refresh; `refreshLease` already never creates. Exception: none.
- Do not change scope or any interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: excluded surfaces stay frozen because other units own them; refresh never affects outcomes because it is observational; no creation because only admission takes; scope changes return as mismatch unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (Criteria 1-2) Apply the one hunk to the ten files in section 2, using each file's existing session variable.
2. (Criterion 3) Confirm `posttool-git-executor.ts` has no diff.
3. Temp smoke on a temp repo: owner Read refreshes (last_seen moves when old), non-owner Read leaves owner, throttled second Read writes nothing; delete smoke.
4. Confirm `git status --short` shows only the ten files plus earlier briefs.
5. Run the section 7 command and paste results.

Advisory size: 10 files, under 16 turns (one hunk each).

## 7. Commands

```bash
export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. This is the only suite command for this unit.

## 8. Done-when, evidence and report

Done when all ten entries refresh per criterion 1, the executor is untouched, temp smoke is deleted, and the section 7 result is pasted. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
