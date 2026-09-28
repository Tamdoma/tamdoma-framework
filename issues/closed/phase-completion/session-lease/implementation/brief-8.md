# Brief-8: held barrier tests (session-lease unit 8)

## 1. Goal

Prove the held-lease context rule with a controlled Promise barrier alongside the replay. Plan D11, acceptance 13. Test file only. Needs brief-1 landed.

## 2. Numbered acceptance criteria

1. A nested call receiving the held context reuses the held lease (no second acquire, no release, context stays active).
2. An unrelated call made while admission is suspended at the barrier has no context and acquires normally (waits for the lock, then runs).
3. A rejected admission promise leaves no active context and no lock file; a subsequent call acquires normally.
4. A throwing nested callback leaves no active context and no lock file; a subsequent call acquires normally.
5. `withLeaseOwner` on absent lease and on expired lease (clock past 31m, file present) returns `unowned`, runs zero callbacks, neither renews nor takes.

## 3. Read-first list

- `.claude/hooks/infrastructure/session-lease.ts` `HeldLease`, `withLeaseAdmission`, `withLeaseOwner`, `withLeaseLock` (copy these call shapes)
- `.claude/hooks/tests/hook-state.test.ts` stale-lock plus timeout patterns (copy the temp-spec-root isolation, not the assertions)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read before editing. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Create one file: `.claude/hooks/tests/session-lease-held.test.ts`, `bun:test` only.
- Isolation: per test `mkdtempSync` temp spec root, set `TAMDOMA_TEST_SPEC_ROOT` plus `setTestSpecRoot`, restore in `afterEach`; never touch the live `.spec`.
- Barrier: `let release!:()=>void; const gate=new Promise<void>(r=>release=r)`; start `withLeaseAdmission(sessionA,now,async(held)=>{nestedResult=withLeaseOwner(sessionA,now,held,()=> 'nested'); await gate; return {decision:'allow'};})` without awaiting; while suspended, run the unrelated contender (separate `withLeaseOwner`/`withLeaseLock` with `held:null`, assert it waits then runs after `release()`); assert nested ran without locking (lock file count stays one, `held.active` true inside, false after).
- Rejection/throw cases: admission body returning `Promise.reject` and nested callback throwing; after each assert `held.active===false`, lock file absent, next `withLeaseLock(null,...)` runs.
- Expired/unowned cases: write lease file directly with old `last_seen`, call `withLeaseOwner` with clock past the limit, assert `unowned` plus zero runs plus file bytes unchanged; absent-file case same with no file created.

## 5. Do-not, reasons and exceptions

- Do not edit any implementation, fixture, replay test, or harness file; this unit proves the module plus its contract. Exception: none.
- Do not use the live spec root or fixed temp paths; temp spec root plus `mkdtempSync` only. Exception: none.
- Do not use real timers for the barrier; the controlled Promise gate is the ordering proof. Exception: none.
- Do not change scope or any interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: implementation frozen because the test must prove it; temp isolation only because live state risks the tree; Promise gate only because timers are flaky; scope changes return as mismatch unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (All criteria) Derive the five cases from section 2 before code.
2. (All criteria) Write `session-lease-held.test.ts` per section 4.
3. Run `bun test ./.claude/hooks/tests/session-lease-held.test.ts` from the repo root; fix the test until green.
4. Sensitivity check: temporarily break held reuse (e.g. force nested acquire) to show the reuse assertion red, revert, rerun green; or stash the module to show red then pop to green. Confirm tree restored.
5. Run the section 7 command; paste all results.

Advisory size: 1 file, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. `bun test ./.claude/hooks/tests/session-lease-held.test.ts` is additionally allowed in steps 3-4 only.

## 8. Done-when, evidence and report

Done when the five cases pass, the sensitivity check shows red then green with the tree restored, and every result is pasted. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
