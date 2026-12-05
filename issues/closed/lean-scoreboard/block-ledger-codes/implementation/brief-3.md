# Brief 3 — U3: personal-browser denial writes its block-ledger row

## 1. Goal

Implement plan decisions D5, D6, D7 of leaf `block-ledger-codes` for `.claude/hooks/pretool/pretool-personal-browser.ts`: its denial appends one row to the common-dir block ledger while its exit code (0) and JSON answer (`hookSpecificOutput` deny decision on stdout) stay byte-unchanged.

## 2. Numbered acceptance criteria

1. On the denial path of `pretool-personal-browser.ts` (the `agentId !== null` branch), the hook calls `appendLedgerLine(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), entry)` from `../infrastructure/block-ledger` with `source: 'hook'` and the row: `rule: 'personal-browser'`, `code: 'personal-browser-forbidden'`, `skill: null`, `session: <the stdin session_id or null>`, `attempt: null`, `file: null`, `diagnostic: <the reason text>`.
2. A failed ledger write never changes the hook's behavior: it prints `[tamdoma][ERROR][block-ledger-write-failed] path=<path> error=<error>` on stderr (same shape `exitBlock` prints) and the hook continues to its normal deny answer and exit 0.
3. The JSON answer (`writeHookSpecificOutput('PreToolUse', { permissionDecision: 'deny', permissionDecisionReason: reason })`) and exit code (0) are byte-unchanged. No other behavior changes: pass paths (no agent_id, arch-competition-reader) write nothing.
4. The committed test file `.claude/hooks/tests/pretool-personal-browser.test.ts` passes green at the end of your work (9 tests).

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/hooks/pretool/pretool-personal-browser.ts` — the whole hook is ~50 lines.
- `.claude/hooks/infrastructure/block-ledger.ts` — `appendLedgerLine` signature: `(root: string, entry: LedgerEntry) => LedgerWrite` where `LedgerWrite = { ok: true; path } | { ok: false; path: string | null; error }`.
- `.claude/hooks/infrastructure/hook-logger.ts` — how `exitBlock` prints the write failure, for the same error-line shape.
- `.claude/hooks/tests/pretool-personal-browser.test.ts` — the committed red-first proof; read it to know exactly what is asserted.

## 4. Change list and needed interfaces

Owned path (yours alone): `.claude/hooks/pretool/pretool-personal-browser.ts`.

The stdin session id: `data.sessionId` (string or null, already parsed). The reason string is the existing `reason` variable inside the `agentId !== null` branch.

Exact insertion: inside that branch, after `writeHookSpecificOutput(...)` (or before it — order irrelevant since both write different streams, but ledger first matches the other hooks) and before `process.exit(0)`:

```ts
const write = appendLedgerLine(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), {
  source: 'hook', rule: 'personal-browser', code: 'personal-browser-forbidden',
  skill: null, session: data.sessionId, attempt: null, file: null,
  diagnostic: reason
});
if (!write.ok) console.error(`[tamdoma][ERROR][block-ledger-write-failed] path=${write.path ?? 'unresolved'} error=${write.error}`);
```

(Adjust imports: `appendLedgerLine` from `../infrastructure/block-ledger`.)

The leaf branch commit your worktree was created at: filled by A at wave start; it already contains the test commit.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: a planned test that is wrong or red once your code is correct is a mismatch returned to A with evidence; the exception is a revised brief from A.
- Do not change the JSON answer text or shape, the exit codes, the stderr `emit` line, or which callers pass/are denied (the arch-competition-reader exception is locked) — criterion 4 locks decisions; there is no exception.
- Do not use `exitBlock` — it exits 2, which would break the hook's exit-0 answer protocol (locked design decision); use `appendLedgerLine` directly.
- Do not touch any other hook or validator — other units own them.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: write no command that waits on a human, no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit. Re-express a harness denial inside the same grant and identity; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line. No human answers your commands; there is no exception.
- Stop no process by command-line pattern; stop a run with `akrogon stop-run <run-id>` or return it as stuck.

## 6. Ordered steps

1. Read `.claude/hooks/tests/pretool-personal-browser.test.ts` — the exact contract.
2. Edit `pretool-personal-browser.ts` per section 4.
3. Run `akrogon run-check --name u3-browser -- bun test --isolate ./.claude/hooks/tests/pretool-personal-browser.test.ts` from your worktree root — all 9 tests green. Iterate on your own code only.
4. Commit your chunk as ONE commit on the detached HEAD, e.g. `fix(block-ledger-codes): personal-browser denial appends its block-ledger row` (no Test-Change trailer — you edited no test file).

Advisory size: 1 file, under 15 turns.

## 7. Commands

- `akrogon run-check --name u3-browser -- bun test --isolate ./.claude/hooks/tests/pretool-personal-browser.test.ts`

Run from your worktree root. `bun install` first if `node_modules` is absent in your worktree.

## 8. Done-when, evidence and report

Done when: the section-7 command exits 0 green, the commit exists on your detached HEAD, and your worktree is clean apart from untracked `node_modules`/install residue. Cite the `check <label>: <exit> <path>` line in your report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
