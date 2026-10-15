# Brief W1-U2: subagentstop handler + subagent-stop split

Worktree: /home/ivan/.akrogon/worktrees/framework/hook-replays-u2
Leaf plan: read `plan.md` in the leaf folder (decisions D2, D3, D5) — binding facts copied below.

## 1. Goal

Extract the stop-hook body into an exported in-process handler, then move `subagent-stop-completion.test.ts` (~43 s, 47 tests, ~147 spawned children) coverage that only needs the handler off the spawn path. Spawned runs stay for hooks that have no exported handler and for the wire-level cases. (D2, D3, D5.)

## 2. Acceptance criteria

1. `.claude/hooks/posttool/subagentstop-skill.ts`: `export async function handleSubagentStop(raw: Record<string, unknown>): Promise<'held'|'completed'|'noop'>` holds everything after stdin parsing — refreshLease try/catch, dispatch resolution, hold, fork-evidence wait, completeDispatch. `main` keeps `readHookStdinJson` + `captureHookStdin` + calls the handler + `exitAllow()`, and `main` runs only under `if (import.meta.main)`. Behavior identical: same console warnings, same exit-0 contract.
2. `.claude/hooks/tests/subagent-stop-handler.test.ts` (seed exists — currently exits 0 with zero tests because importing the hook runs `main` → `exitAllow()`; the guard makes it run) covers in-process: unknown-agent hold + TTL prune, duplicated-stop no-op, no-log non-success + pending cleared, residue+HALT veto, effort evidence statuses (verified/mismatch/unverified; deferred vs immediate progression), delivery-checkpoint gate arming, delivery failure-record cases a–d where the outcome is a state write, ack-path cases where posttool-read isn't the subject.
3. `subagent-stop-completion.test.ts` keeps spawned runs only for: posttool-skill drain wiring (one held-stop→receipt-drain case covers 2c/delivery-e/effort-h's mechanism), posttool receipt binding (`2a` expected_pin), the failure-hook class (one spawned posttool-failure case), the taskstop pair (match-complete + unknown no-op), the userprompt dedup pair (3a/3b — stdout is the assertion), `effort-g`'s `verification-gate-pass` print, and one reconcile-driven pair (reconcile `main` is private). Aim ≤ ~12 spawned cases total.
4. Coverage mapping: every deleted spawned case maps to a named in-process test or a kept spawned case covering the same outcome — recorded in the report.
5. The two files together ≤ ~15 s in `bun test`.
6. One deliberate break: make `handleSubagentStop` skip `holdPendingStop` → the in-process hold case must go red; make `main` print nothing on the kept spawned case's expected output → red; revert both, record.

## 3. Read-first list

- `.claude/hooks/posttool/subagentstop-skill.ts` (:44-96 the body to move; `exitAllow` at hook-logger.ts:247 exits)
- `.claude/hooks/tests/subagent-stop-completion.test.ts` (whole file; reuse its seeding helpers)
- `.claude/hooks/tests/subagent-stop-handler.test.ts` (committed seed — extend, do not change its seed expectations)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (:522 resolveDispatchByAgent, :744 holdPendingStop, :772 drainPendingStop)
- `.claude/hooks/posttool/skill-completion.ts` (:158 completeDispatch, :1404/:1484 `verification-gate-pass` print)
- `.claude/hooks/infrastructure/effort-evidence.ts` (:405 waitForForkComplete, 5 s FORK_WAIT_MS poll)
- `.claude/hooks/tests/harness/paged-prompt.ts` (`forkPromptEntry` — pure TS, in-process safe)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (:16 setRepoRootOverride)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/hooks/posttool/subagentstop-skill.ts`
- `.claude/hooks/tests/subagent-stop-completion.test.ts`
- `.claude/hooks/tests/subagent-stop-handler.test.ts`

`handleSubagentStop(raw)`: takes the parsed stdin JSON (`hookData.raw` — camelCase fields arrive as raw snake/camel both; the existing `firstNonEmptyString([raw.session_id, raw.sessionId])` pattern stays). Return `'noop'` for missing session/agent ids, `'held'` when `resolveDispatchByAgent` finds nothing and the stop is held, `'completed'` after `completeDispatch`. Warnings print via `console.log` as today.

State seeding: the old file's `mutateHookStateStrict`/`readHookState` imports and `setTestSpecRoot` already work in-process — the seed test proves it once the export lands. Per-test root pinning: `setRepoRootOverride(TEMP_ROOT)` + `resetRepoRootCache()` in finally (D3).

Must land first: nothing. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not export pretool-skill/posttool-skill/taskstop/failure/userprompt handlers — the design names exactly one product export here; a test needing another returns a mismatch.
- Do not weaken assertions or drop outcome coverage silently — every deletion maps in the report table.
- Do not keep a spawned case "because it was spawned" — keep only where the spawn IS the boundary under test (drain wiring, receipt binding, taskstop match, failure text, dedup output, gate-pass print, reconcile loop).
- Do not touch `.claude/hooks/tests/fixtures/subagent-stop-completion/` — W3-U7 owns deletions.
- Restated: scope/interface expansion is a mismatch returned to A with evidence.

## 6. Ordered steps

Advisory: ~3 files, under 60 turns.

1. Extract the handler + `import.meta.main` guard. The seed file's zero-test silent exit becomes a real red or green — run it and confirm the test now executes (it should pass if 'noop'/'held' fits; if it fails on a real semantic, report as mismatch evidence).
2. Inventory the 47 cases against plan.md's retained table; write in-process cases in the handler file for everything in criterion 2.
3. Slim the completion file to the kept spawned list; run green.
4. Deliberate breaks per criterion 6; record.
5. Time both files.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` if node_modules absent.
- `bun test ./.claude/hooks/tests/subagent-stop-handler.test.ts`
- `bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts`
- `tsc --noEmit -p tsconfig.hooks.json`

## 8. Done-when, evidence and report

Green both files + typecheck; handler export reviewable as a pure move; coverage mapping table; timings; deliberate-break evidence. Commits touching existing `tests/` files carry `Test-Change: <path> hook-replays plan W1-U2` trailers; the product file needs none.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
