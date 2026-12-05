# Sub-brief 2: stop-refusal U2 — the plain-reply stop refusal

Worktree: `/home/ivan/.akrogon/worktrees/framework/stop-refusal-u2` (created at the lane head after U1 lands; A fills the exact commit in section 4 before your launch).

## 1. Goal

Wire the shared exit-refusal rule into the SubagentStop hook: refuse a terminal, not-handed-back stop while its log obligation is unmet, at most twice per dispatch. Plan decisions D8, D10. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/worker-stop-truth/stop-refusal/plan.md` (read it), design at the same folder's `design.md`.

## 2. Numbered acceptance criteria

1. `handleSubagentStop` returns `'refused'` (added to `StopOutcome`) for a terminal, not-handed-back stop whose bound dispatch has an unmet log obligation and a counter increment succeeds.
2. A refused stop prints exactly one stdout line: `{"decision":"block","reason":<text>}` with `<text>` from `refusalReason`; it writes no ledger stop event, refreshes the session lease, never claims the dispatch, never queues notices.
3. A handed-back stop, a suspended stop, an unbound stop, a claimed/completed dispatch, and a dispatch past two refusals all take today's exact paths (suspended/held/completed) with no refusal.
4. Every warning in `subagentstop-skill.ts` moves from `console.log` to `console.error`; the only `console.log` left in the file prints the refusal decision JSON (so the file still contains the string `console.log` exactly once — the static test asserts the absence of warnings on stdout by checking there are no `console.log` *warning* call sites; see the test).
5. `bun test --isolate --timeout=30000 ./.claude/hooks/tests/stop-refusal.test.ts` is fully green (20/20), including the spawned-hook stdout case.
6. No existing test regresses: `subagent-stop-handler.test.ts`, `subagent-stop-completion.test.ts`, `fork-terminal-stop.test.ts`, `crashed-child-stop.test.ts`, `stop-rejudge-ledger-order.test.ts`, `stop-excluded-worker.test.ts`, `lost-receipt-replay.test.ts` stay green.
7. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/posttool/subagentstop-skill.ts` — the file you change, whole
- `.claude/hooks/infrastructure/exit-refusal.ts` — the shared rule U1 landed (read its real exports; your inputs: `resolveExitBinding`, `checkExitObligations`, `refusalReason`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStop`, `readLedgerEntry`, `tryIncrementExitRefusal`, `deriveAgentTranscriptPath` if needed
- `.claude/hooks/tests/stop-refusal.test.ts` — the frozen planned tests; read them first, they are your exact contract (never edit them)
- The design's `Leaf architecture` subagentstop section and decision items 3, 6, 8
- ponytail rules: shortest correct diff, no unrequested abstraction.

## 4. Change list and needed interfaces

Files you own: `.claude/hooks/posttool/subagentstop-skill.ts` only. Chunks that must land first: U1 (your worktree is created with it already merged). Creation commit: 1ed98597ff. Shared test resource: none.

Required change, in order inside `handleSubagentStop` (design correction item 8 / plan D8):

1. Keep the existing first block exactly: resolve the handback offer, and when unknown with a transcript path present, run `waitForForkComplete` and re-resolve.
2. NEW refusal pre-judge, before `recordAgentStop`:
   - `const verdict = evaluateAgentStop(readHookState(true), sessionId, agentId, { offer, last_assistant_message: lastAssistantMessage ?? undefined, background_tasks: backgroundTasks })` — the same inputs `recordAgentStop` will receive.
   - The refusal fires only when ALL of: `verdict.outcome === 'terminal'`; the ledger entry read directly — `readLedgerEntry(readHookState(true), sessionId, agentId)?.handback` — is undefined (never refuse a handed-back stop); `resolveExitBinding(sessionId, agentId, agentTranscriptPath, readHookState(true))` returns a dispatch; `checkExitObligations(dispatch, { transcriptPath: agentTranscriptPath, replyText: lastAssistantMessage, includeShells: false })` reports `unmetLogPath !== null`; and `tryIncrementExitRefusal(dispatch.window_key)` returns true (the increment IS the counting — count at the refusal moment, never earlier).
   - On refusal: print `JSON.stringify({ decision: 'block', reason: refusalReason(obligations) })` with `console.log` as the single stdout line; refresh the lease in the same try/catch shape the post-stop refresh uses today (`try { refreshLease(sessionId, leaseNow()); } catch {}`); return `'refused'` immediately — no `recordAgentStop`, no hold, no notices, no completion.
   - Read state once per use; do not cache a stale snapshot across the wait.
3. Everything after stays exactly as today, with `console.log` warnings converted to `console.error` (same format strings). The module header comment line "Always exits 0: a stop hook never blocks the worker shutdown" is corrected per the design: the hook still exits 0, but the printed `decision: block` JSON refuses the worker's ending once or twice per dispatch for a missing log — rewrite that sentence to say so.
4. `'refused'` joins the `StopOutcome` union.

Note the offer wait runs BEFORE the refusal judgment by design: the still-flushing test proves the decision follows it. Note also: the counter increments even for a prompt-bound (unbound) dispatch — `window_key` exists either way.

The static hygiene test greps the literal string `console.log` in the file and expects it absent — look at the test: `expect(source.includes('console.log'), ...).toBe(false)`. Hmm — resolve this by reading the test: it requires the decision print to avoid the literal `console.log` token too. Use `process.stdout.write(line + '\n')` for the decision JSON instead, so no `console.log` token remains anywhere in the file. The spawned test only sees stdout either way.

## 5. Do-not, reasons and exceptions

- Never edit any file under `.claude/hooks/tests/` — a red planned test with correct product code is a mismatch returned to me. Exception: none.
- Do not touch `hook-syntax.test.ts`, `AREA.md`, `settings.json`, `pretool-handback.ts` or anything in `infrastructure/` — U1/U3 own them. Exception: none.
- Do not change `recordAgentStop`, `evaluateAgentStop`, the suspension path, `queueShellStallNotice` or completion — the capped exit reaches exactly today's path. Exception: none.
- No extra fallbacks or catches beyond what exists plus the lease refresh pattern; no configurability. Exception: none.
- Never run any `git stash` subcommand — worktrees share one stash. To set work aside: WIP commit, then `git reset --soft <creation commit>` and one final commit. Exception: none.
- Run commands unattended: no prompts, no poll or sleep loops; slow commands run once in the foreground with the timeout above their expected run. Re-express a harness denial inside the same grant; when nothing works return a mismatch with the denial verbatim. Never name an env file path on a command line. Reason: no human answers you. Exception: none.
- A mismatch is returned with evidence and the smallest brief correction, never fixed by changing scope. Exception: a revised brief from me.

## 6. Ordered steps

1. Read the test file end to end; derive the exact contract.
2. Implement the refusal pre-judge and the hygiene conversion.
3. Run `stop-refusal.test.ts` repeatedly until green.
4. Run the regression list and typecheck.
5. Commit everything as ONE commit, message starting `stop-refusal U2:`.

Advisory size: 1 file, under 30 turns.

## 7. Commands

Run each through `akrogon run-check --name u2-<label> -- <cmd>` from the worktree, citing the printed `check u2-<label>: <exit> <path>` line:

- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/stop-refusal.test.ts` — target: 20 pass / 0 fail.
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/subagent-stop-handler.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts` — green.
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/fork-terminal-stop.test.ts ./.claude/hooks/tests/crashed-child-stop.test.ts ./.claude/hooks/tests/stop-rejudge-ledger-order.test.ts` — green.
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/stop-excluded-worker.test.ts ./.claude/hooks/tests/lost-receipt-replay.test.ts` — green.
- `bun run hooks:typecheck` — clean.

## 8. Done-when, evidence and report

Acceptance: criteria 1–7 with pasted check lines. ONE commit on top of the creation commit; report the commit id. Report back whole:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
