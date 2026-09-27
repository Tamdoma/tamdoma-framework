# Brief-7: replay R5 (session-lease unit 7)

## 1. Goal

Prove the leaf through replay R5: recorded payloads through the real entry points on temp repos. Plan D10, acceptance 12. Test file only. Needs brief-1 through brief-6 landed.

## 2. Numbered acceptance criteria

1. B refused with no state change (byte-identical hook state), B succeeds after 31 idle minutes via `TAMDOMA_TEST_NOW_MS` and at once after `release-session-lease.ts`; refusal names owner, last-seen, and the release script.
2. Fork event carrying A's `session_id` plus `agent_id` is not refused; B reads and non-lease-scoped Skills never refused and never take; positional fork binds with no lease held and while another owns it.
3. After release and B's take, A's late receipt, late stop, and nested Skill rebind nothing and advance nothing.
4. B's `admin-activate-workspace` refused while A owns; on a leaseless checkout it takes the lease and succeeds; workspace switch keeps the owner; linked worktree (second temp root) takes its own lease.
5. Delayed A refresh after B's take leaves B owner; 59s-throttled `last_seen` still held at event+30m and free only past event+31m.
6. Release racing admission, binding, hook completion, `advance-phase`, and checkpoint approval finishes without deadlock with no former-owner landing after release returns; release during awaited enforcement waits and lands after the record exists; blocked admission leaves no lock file; in-admission reconcile reaching progression finishes without deadlock; release contender runs async without blocking the admission continuation.
7. Post-release pre-take late binding/completion return `unowned`, rebind and advance nothing, leave the file absent; expired file with clock past the limit runs zero callbacks with no renew/take.

## 3. Read-first list

- `.claude/hooks/tests/subagent-stop-completion.test.ts` (copy this spawn harness: mkdtemp, `CLAUDE_PROJECT_DIR`, `spawnSync bun <entry>`, rewritten payloads)
- `.claude/hooks/tests/phase-advance-replays.test.ts` (copy its temp-spec-root plus CLI spawn shape)
- `.claude/hooks/tests/fixtures/subagent-stop-completion/` `run-a-pretool.json`, `run-a-posttool.json`, `run-a-subagentstop.json`, `activate-pretool.json`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read before editing. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Create one file: `.claude/hooks/tests/session-lease-replay.test.ts`, `bun:test` only.
- Harness: `SOURCE_ROOT=process.cwd()`, `TEMP_ROOT=mkdtempSync(join(os.tmpdir(),'session-lease-'))`, `TEST_SPEC_ROOT=join(TEMP_ROOT,'.spec')`, set `CLAUDE_PROJECT_DIR=TEMP_ROOT` plus `TAMDOMA_TEST_SPEC_ROOT=TEST_SPEC_ROOT` in parent and per-spawn env; per case `spawnSync('bun',[join(SOURCE_ROOT,'.claude/hooks/<entry>')],{cwd:TEMP_ROOT,input:JSON.stringify(payload),encoding:'utf8',timeout:15000,env:{...process.env,CLAUDE_PROJECT_DIR:TEMP_ROOT,TAMDOMA_TEST_SPEC_ROOT:TEST_SPEC_ROOT,TAMDOMA_TEST_MODE:'true',...(clock?{TAMDOMA_TEST_NOW_MS:String(clock)}:{})}})`; exit 0 allow, exit 2 block; second temp root for worktrees; async release via `Bun.spawn` (not `spawnSync`) with stdout awaited after admission continues.
- Payloads: session A is the recorded fixtures; session B is the same JSON with `session_id` replaced; the test file says so in a comment. Lease file direct writes for idle/boundary setup via `rootSpecPath` equivalent (`join(TEST_SPEC_ROOT,'orchestrator','session-lease.json')`).
- Assertions on observable state (exit codes, refusal strings, lease file bytes, dispatch records, phase index, lock-file absence), not wording except literal commands, numbers, fixed references.

## 5. Do-not, reasons and exceptions

- Do not edit any implementation, fixture, or harness file; this unit proves landed code. Exception: none.
- Do not run hooks with cwd set to the live worktree or checkout; temp repos only. Exception: none.
- Do not use fixed temp paths; `mkdtempSync` plus join only. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: implementation frozen because the test must prove it; temp cwd only because live cwd risks the tree; mkdtemp only because fixed names are guessable and symlink-prone; scope changes return as mismatch unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (All criteria) Derive the case matrix from section 2 before code; keep the seven groups in test names.
2. (All criteria) Write `session-lease-replay.test.ts` per section 4.
3. Run `bun test ./.claude/hooks/tests/session-lease-replay.test.ts` from the repo root; fix the test until green.
4. Sensitivity check: `git stash push -- .claude/hooks/infrastructure/session-lease.ts`, rerun to show red on the refuse cases, then `git stash pop` and rerun to green; confirm tree restored with empty stash. If the stash fails, stop and report.
5. Run the section 7 command; paste all results.

Advisory size: 1 file, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. `bun test ./.claude/hooks/tests/session-lease-replay.test.ts` is additionally allowed in steps 3-4 only.

## 8. Done-when, evidence and report

Done when the seven groups pass through the real entries, the sensitivity check shows red-without-module and green-with-module, the tree is restored, and every result is pasted. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
