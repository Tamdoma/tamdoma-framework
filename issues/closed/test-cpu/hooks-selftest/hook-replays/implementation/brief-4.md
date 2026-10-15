# Brief W2-U4: session-lease-replay slim

Worktree: /home/ivan/.akrogon/worktrees/framework/hook-replays-u4
Leaf plan: `plan.md` decision D6 — binding facts copied below.

## 1. Goal

Cut `session-lease-replay.test.ts` (~9.2 s, 10 tests, ~51 spawned bun children) to what only spawned real processes can prove: cross-process lease races and one lease-admission take. Lease state semantics that live in `hook-state`/`session-lease` exports move in-process. (D6.)

## 2. Acceptance criteria

1. Keep spawned (real process boundary): c1's lease-admission refusal under a held lease (exit-2 class through pretool-skill — the take is pretool internals), and two race cases: release∥admission (c6a mechanism) and release∥advance-phase (c6b mechanism). If c6c/c6d prove a distinct mechanism (reconcile/advance overlap), keep ONE of them instead of a second c6 case — justify by the mechanism each tests.
2. Convert in-process what the spawned runs only happened to drive: c5 refresh/throttle/31-minute expiry boundary via `refreshLease`/`leaseNow`/lease reads; c2/c3's post-take state assertions via seeded lease state + `readHookState`; c7 expired-file callback semantics via the lease module directly. If a case genuinely needs a spawned hook to reach its code path (pretool admission again), it stays spawned — justify each keeper in the report.
3. Coverage mapping: every deleted case maps to a named in-process test or a kept spawned case covering the same transition.
4. File ≤ ~4 s in `bun test`.
5. One deliberate break shown red (e.g. release lock released early → race case red), reverted, recorded.
6. Reads `fixtures/subagent-stop-completion/*.json` — keep reading the ones it needs; do NOT delete any (W3-U7 owns deletions; record which payload names the surviving file still reads in your report).

## 3. Read-first list

- `.claude/hooks/tests/session-lease-replay.test.ts` (whole file)
- `.claude/hooks/infrastructure/session-lease.ts` (`refreshLease`, `leaseNow`, `withLeaseLock`, take/release internals)
- `.claude/hooks/infrastructure/hook-state.ts` re-exports + `hook-state-core.ts` (`mutateHookStateStrict`, `readHookState`, `invalidateCache`)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (:16 `setRepoRootOverride`, :21 `resetRepoRootCache`)
- `learnings/history/2026-10-10-env-cwd-guard-vs-in-process-pins.md` (env/cwd rule — prefer `setRepoRootOverride`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/tests/session-lease-replay.test.ts` only.

In-process pinning: `setRepoRootOverride(TEMP_ROOT)` before lease/state calls, `resetRepoRootCache()` in finally; `TAMDOMA_TEST_SPEC_ROOT` env for spec-dir resolution. The file seeds two temp roots (A and the worktree root) — in-process cases that need the second checkout pin to it explicitly and reset between cases.

Shared test resource: `fixtures/subagent-stop-completion/` payloads — read-only for you; W3-U7 deletes files no surviving test reads.

Must land first: nothing.

## 5. Do-not, reasons and exceptions

- Do not export new lease or hook internals — if a transition can't be reached in-process, the case stays spawned (that IS the allowed fallback, not a mismatch).
- Do not weaken assertions; deletions map in the report.
- Do not delete fixtures or touch other test files.
- Restated: scope expansion is a mismatch returned to A with evidence.

## 6. Ordered steps

Advisory: 1 file, under 40 turns.

1. List all 10 cases; per case write which process boundary it needs (lease file through pretool spawn? released CLI spawn? none — pure state?). Keep the minimal spawned set from criterion 1.
2. Convert the rest in-process; verify lease internals are exported first (`grep export .claude/hooks/infrastructure/session-lease.ts`).
3. Green the file; deliberate break; time it.
4. Report the payload filenames still read.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` if node_modules absent.
- `bun test ./.claude/hooks/tests/session-lease-replay.test.ts`

## 8. Done-when, evidence and report

Green file at ≤ ~4 s; coverage mapping; payload-name list for W3-U7; deliberate-break evidence. Commit carries `Test-Change: .claude/hooks/tests/session-lease-replay.test.ts hook-replays plan W2-U4`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
