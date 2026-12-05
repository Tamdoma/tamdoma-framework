# Sub-brief 3: stop-refusal U3 — the SubagentHandback PreToolUse gate

Worktree: `/home/ivan/.akrogon/worktrees/framework/stop-refusal-u3` (created at the lane head after U1 lands; A fills the exact commit in section 4 before your launch).

## 1. Goal

A new PreToolUse hook on `SubagentHandback` that denies the call while the worker's log or open-shell obligations are unmet, sharing the two-refusal counter with the stop exit. Plan decisions D9. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/worker-stop-truth/stop-refusal/plan.md` (read it), design at the same folder's `design.md`.

## 2. Numbered acceptance criteria

1. `.claude/hooks/pretool/pretool-handback.ts` exists exporting `handleHandbackPretool(raw: Record<string, unknown>): 'denied' | 'allowed'` and registers in `.claude/settings.json` as a PreToolUse entry with matcher `SubagentHandback`, timeout 8, no `onFailure` (falls open).
2. Denial output is exactly one stdout line: `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":<text>}}`, exit 0. A passing call prints nothing, exit 0.
3. Obligations: log (exactly the stop exit's rule) plus open own shells; `checkExitObligations(dispatch, { transcriptPath: derived, replyText: tool_input.message, includeShells: true })`.
4. The gate denies only when binding exists, obligations are unmet, and `tryIncrementExitRefusal(dispatch.window_key)` returns true; the cap is shared with the stop exit (a dispatch at 2 passes silently).
5. `.claude/hooks/tests/hook-syntax.test.ts` gains `pretool/pretool-handback.ts` in both `CRITICAL_HOOKS` and `ENTRYPOINT_HOOKS` (it runs main at module top level like every other entrypoint hook). This is an existing test file: your commit must carry the `Test-Change:` trailer — `Test-Change: .claude/hooks/tests/hook-syntax.test.ts new hook pretool-handback.ts added to the critical list; no existing expectation changed`.
6. `.claude/hooks/AREA.md` gains one line for `pretool-handback.ts` under Key files, and its `subagentstop-skill.ts` line is corrected: it no longer "never blocks"; it prints a `decision: block` refusal at most twice per dispatch for a missing log. Keep the file inside its contract (at most 40 lines, sections exactly Commands / Key files / Non-obvious patterns / See also).
7. `bun test --isolate --timeout=30000 ./.claude/hooks/tests/handback-refusal.test.ts` fully green (12/12), `hook-syntax.test.ts` green, `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/pretool/pretool-skill.ts` — the entrypoint shape to copy (stdin read, main, exitAllow)
- `.claude/hooks/pretool/pretool-personal-browser.ts` — the `writeHookSpecificOutput` deny precedent (note: you must print ONLY when denying; follow the test's exact JSON shape)
- `.claude/hooks/infrastructure/exit-refusal.ts` — the shared rule U1 landed
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `deriveAgentTranscriptPath`, `tryIncrementExitRefusal`
- `.claude/hooks/tests/handback-refusal.test.ts` — your frozen contract, read it end to end (never edit it)
- `.claude/settings.json` — the PreToolUse registrations
- `.claude/hooks/AREA.md` — its 40-line contract
- The design's decision items 2, 5, 6 and Leaf architecture lines for the gate.
- ponytail rules.

## 4. Change list and needed interfaces

Files you own: `.claude/hooks/pretool/pretool-handback.ts` (new), `.claude/settings.json`, `.claude/hooks/tests/hook-syntax.test.ts` (two list lines, with trailer), `.claude/hooks/AREA.md`. Chunks that must land first: U1 (already in your worktree). Creation commit: 1ed98597ff. Shared test resource: none.

The hook's logic, exactly:

1. Parse stdin JSON; missing/invalid input exits 0 silently (`exitAllow()` pattern from hook-logger).
2. Read `session_id` (accept `sessionId`) and `agent_id` (accept `agentId`); missing either → silent pass.
3. Derive the worker transcript path: `deriveAgentTranscriptPath(transcript_path, sessionId, agentId)` using the payload's `transcript_path` (the main session transcript). When `transcript_path` is absent the transcript path is null.
4. `const state = readHookState(true)`; `const dispatch = resolveExitBinding(sessionId, agentId, derivedPath, state)`; null → silent pass.
5. `const obligations = checkExitObligations(dispatch, { transcriptPath: derivedPath, replyText: tool_input.message string or null, includeShells: true })`; nothing unmet (no `unmetLogPath`, empty `openShellIds`) → silent pass.
6. `tryIncrementExitRefusal(dispatch.window_key)` false → silent pass.
7. Otherwise print exactly `JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: refusalReason(obligations) } })` on stdout (one line) and exit 0. Return `'denied'` from `handleHandbackPretool` for in-process tests; the other paths return `'allowed'`. IMPORTANT: `handleHandbackPretool` itself prints the denial line (the in-process tests capture stdout); `main()` just awaits it. Use `process.stdout.write(line + '\n')` — do not use `console.log` anywhere in this hook either, matching the stop hook's hygiene rule; warnings, if any, go to stderr. Keep the hook free of warning output entirely: any internal failure is a silent pass (the design's fail-open rule for the 8 s timeout class).
8. Every step above is synchronous except stdin reading; wrap nothing in broad catches beyond the per-step guards named.

Registration in `.claude/settings.json` PreToolUse array: `{ "matcher": "SubagentHandback", "hooks": [{ "type": "command", "command": "bun \"$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-handback.ts\"", "timeout": 8 }] }` — no `onFailure` key.

## 5. Do-not, reasons and exceptions

- Never edit any file under `.claude/hooks/tests/` other than the two `hook-syntax.test.ts` list lines section 4 names — the refusal test files are frozen; a red one is a mismatch. Exception: none.
- Do not touch `subagentstop-skill.ts` or anything in `infrastructure/` or `posttool/` — U1/U2 own them. Exception: none.
- Do not alter the existing PostToolUse `SubagentHandback` registration or `lifecycle-posttool.ts` — unchanged by design. Exception: none.
- No configurability, no extra output, no additionalContext fields. Exception: none.
- Never run any `git stash` subcommand — worktrees share one stash. To set work aside: WIP commit, then `git reset --soft <creation commit>` and one final commit. Exception: none.
- Run commands unattended: no prompts, no poll or sleep loops; slow commands run once in the foreground with the timeout above their expected run. Re-express a harness denial inside the same grant; when nothing works return a mismatch with the denial verbatim. Never name an env file path on a command line. Reason: no human answers you. Exception: none.
- A mismatch is returned with evidence and the smallest brief correction. Exception: a revised brief from me.

## 6. Ordered steps

1. Read the test file end to end.
2. Write the hook, register it, update hook-syntax lists and AREA.md.
3. Run `handback-refusal.test.ts` until green (12/12 — including the cross-exit cap case, which drives the real stop hook too; U2 may not have landed yet in your worktree — if `stop-refusal.test.ts`'s handler lacks `'refused'` the cross-exit case cannot fully pass: in that case report it as blocked-by-U2 in your return, do not touch U2's file).
4. Run `hook-syntax.test.ts` and typecheck.
5. ONE commit, message starting `stop-refusal U3:`, with the `Test-Change:` trailer for `hook-syntax.test.ts`.

Advisory size: 4 files, under 30 turns.

## 7. Commands

Run each through `akrogon run-check --name u3-<label> -- <cmd>` from the worktree, citing the printed `check u3-<label>: <exit> <path>` line:

- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/handback-refusal.test.ts` — target 12/12 (see the U2 caveat in step 3).
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/hook-syntax.test.ts` — green.
- `bun run hooks:typecheck` — clean.

## 8. Done-when, evidence and report

Acceptance: criteria 1–7 with pasted check lines. ONE commit on top of the creation commit; report the commit id. Report back whole:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
