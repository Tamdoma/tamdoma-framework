# Brief-1: lease module (session-lease unit 1)

## 1. Goal

Create the lease mechanism all later units wire. Plan D1, D2, D5. One new file, no wiring, no tests, no fixtures.

## 2. Numbered acceptance criteria

1. `.claude/hooks/infrastructure/session-lease.ts` exists with header comment `lease lock -> hook-state lock, never reverse`, constants `LEASE_IDLE_MS = 31*60*1000` and `LEASE_REFRESH_THROTTLE_MS = 60*1000`, file `rootSpecPath('orchestrator','session-lease.json')` holding `{session_id:string,last_seen:number}`, lock path is lease path plus `.lock` with O_EXCL acquire (5s timeout, 50ms retry, 10s stale removal, PID ownership check on release).
2. `isLeaseScoped(skillName:string,hasHandoff:boolean):boolean` is pure and true when `isSlotSkillName(skillName)`, or registry `argumentKind` for `skillName` is `handoff` and `hasHandoff`, or `skillName` is `admin-activate-workspace`.
3. `withLeaseAdmission(sessionId,now,fn)` takes the lease lock, takes the free-or-owned lease, awaits `fn(held)`, deactivates and releases in `finally` on allow, block, and exception; otherwise returns the refusal without running `fn`; never exits the process; taking from a previous owner emits one INFO naming that owner.
4. `withLeaseOwner(sessionId,now,held,fn)` runs `fn` only when `sessionId` owns the lease; `withLeaseLock(held,fn)` runs with no owner check; `held:null` means outermost acquire/create/release, given `held` means validate `active` plus same lease path and run without locking, never deactivating; absent or `now-last_seen>LEASE_IDLE_MS` returns `unowned`, runs zero callbacks, never takes or renews; owner check never takes.
5. `refreshLease(sessionId,now)` never throws: unlocked read skips on absent, unparsable, non-owner, or `last_seen` under 60s old; otherwise locks, re-reads, writes `last_seen=now` only if still owner; never creates.
6. `leaseNow()` returns finite numeric `TAMDOMA_TEST_NOW_MS` when set, else `Date.now()`; unparsable lease file treated as absent with one WARN.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-core.ts` acquire/releaseLock (copy this O_EXCL pattern)
- `.claude/hooks/infrastructure/paths.ts` `rootSpecPath`, `rootSpecDir`
- `.claude/hooks/infrastructure/skill-registry.ts` `argumentKind`, `getSkillByName`
- `.claude/hooks/infrastructure/hook-logger.ts` `emit`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read before editing. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- New file only: `.claude/hooks/infrastructure/session-lease.ts`.
- Types: `HeldLease={lease_path:string;active:boolean}`, `AdmissionOutcome={decision:'allow'}|{decision:'block';message:string}`, `LeaseResult<Result>={status:'owner';value:Result}|{status:'refused';reason:'owned-by-other';owner:string;last_seen:number}|{status:'refused';reason:'unowned'}`.
- Functions: `leaseNow():number`, `isLeaseScoped`, `withLeaseAdmission(sessionId:string,now:number,fn:(held:HeldLease)=>Promise<AdmissionOutcome>):Promise<LeaseResult<AdmissionOutcome>>`, `withLeaseOwner<Result>(sessionId:string,now:number,held:HeldLease|null,fn:(held:HeldLease)=>Result):LeaseResult<Result>`, `withLeaseLock<Result>(held:HeldLease|null,fn:(held:HeldLease)=>Result):Result`, `refreshLease(sessionId:string,now:number):void`, plus internal `leasePath()`, `acquireLeaseLock():boolean`, `releaseLeaseLock():void`, `readLeaseFile():{session_id:string;last_seen:number}|null`.
- Refusal message built by callers, not here; this module returns `owner` plus `last_seen` for the message. INFO on takeover via `emit('INFO','session-lease-takeover',...)`; WARN on unparsable via `emit('WARN',...)`.

## 5. Do-not, reasons and exceptions

- Do not wire any caller; later units own pretool, posttool, progression, CLI, and refresh call sites, and early wiring breaks the sequential proof. Exception: none.
- Do not create or edit test, fixture, or checksum files; the test units own them and B regenerates checksums last. A temp smoke script for red/green is allowed and must be deleted before returning. Exception: none beyond that.
- Do not cache the lease file; every check reads disk so separate processes see take/release immediately. Exception: none.
- Do not change scope or any interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: no wiring because later units prove it in order; no test/fixture/checksum edits because those units own them (temp smoke deleted excepted); no cache because cross-process visibility matters; scope changes return as mismatch unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (All criteria) Derive temp smoke cases before code: take free, refuse owned-by-other, unowned absent, unowned expired, never-take on owner check, nested held reuse, refresh throttle/owner-only, unparsable-as-absent, `leaseNow` env override.
2. (Criteria 1-2,6) Write the file shape, constants, lock pair, `leaseNow`, `isLeaseScoped`.
3. (Criteria 3-5) Write the three wrappers plus `refreshLease` per section 4.
4. Run the temp smoke script to show red before (file missing) then green after; delete the script; confirm `git status --short` shows exactly one new file.
5. Run the section 7 command and paste results.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. This is the only suite command for this unit.

## 8. Done-when, evidence and report

Done when the module meets criteria 1-6, the temp smoke showed red then green and is deleted, the tree shows one new file, and the section 7 result is pasted. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
