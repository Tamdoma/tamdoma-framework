# Brief 2 — setup-core dispatch log facts (unit U2)

## 1. Goal

`dev-cf-workers-setup` writes its dispatch log at `handoff.outputs.log_path` through `writeLogFacts` instead of bare text, removes an earlier log after the handoff parses, and logs a handled halt as FAILED. Plan decisions D4, D5; criteria C1 (DONE resolves under dispatch context), C2 (halt leaves FAILED body starting with the word FAILED keeping `HALT:`/`Phase:`), C3 (non-halt errors leave no log).

## 2. Numbered acceptance criteria

1. `writeDone(logPath, lines)` becomes `writeSetupLog(logPath, outcome, lines)` which calls `writeLogFacts(logPath, {skill: "dev-cf-workers-setup", outcome, coverage: {kind: "complete"}, units: [], inventory: [], local_plans: []}, `${outcome}\n${lines.join("\n")}\n`)`. All six call sites updated: five success sites pass `"DONE"`, the catch passes `"FAILED"` with `[`HALT: ${error.message}`, `Phase: ${error.phase}`]` — so the FAILED body is `FAILED\nHALT: <code>: <msg>\nPhase: <phase>\n`.
2. `runSetup` removes the file at `handoff.outputs.log_path` with `rm(..., {force: true})` as the first statement after `parseHandoff` returns, inside the `try`, before the action switch. `rm` added to the `fs/promises` import.
3. A parse failure in `parseHandoff` throws before the removal and deletes nothing (behavior unchanged).
4. Planned tests (already committed; do not write or edit tests): `expectSetupDoneFacts` resolves `skill: "dev-cf-workers-setup"`, `result DONE`, `coverage complete`, `units []`, body starting `DONE\n`; `expectSetupFailedFacts` resolves FAILED with body starting `FAILED\n` and containing `HALT: <code>:` and `Phase:`; the non-halt case leaves no file.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` whole file (671 lines): `parseHandoff` line 66, `writeDone` line 100, `runSetup` line 627-671 — the whole edit region.
- `.claude/hooks/infrastructure/log-facts.ts` `writeLogFacts` signature and `LogFactsWrite` (~line 470).
- Pattern to copy: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` line 412 `writeLogFacts` call and import line 5.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` only.

- Import `writeLogFacts` from `../../../hooks/infrastructure/log-facts`; add `rm` to the `fs/promises` import.
- Outcome type: `"DONE" | "FAILED"` suffices (writeSetupLog only ever gets those two).
- `runSetup`: `const { handoff, declared } = await parseHandoff(handoffPath);` then inside the `try` first line `await rm(handoff.outputs.log_path, { force: true });`.

Worktree created at commit `9f20388b5` (leaf branch HEAD, tests already committed). Land-before: none (wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test: a planned test red or wrong returns a mismatch, never a test fix.
- Do not change the halt lines (`HALT:`/`Phase:` content), the error handling structure, SKILL.md, or the agent reply format — locked scope.
- Do not let a `writeLogFacts` `UnresolvedLogFacts` throw become a halt or get swallowed — it propagates.
- No fallbacks, no extra facts fields, no scope creep.
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside, commit it WIP and `git reset --soft <creation commit>` before the final single commit.
- Return a mismatch with evidence rather than changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. Read `setup-core.ts`; make the edits (imports, `writeSetupLog`, six call sites, `runSetup` removal).
2. `bun install --frozen-lockfile --backend=copyfile` in the worktree if `node_modules` is absent.
3. Run the targeted test command in section 7; all tests in the file must pass — the file is small, run the whole file.
4. Commit once on top of the worktree HEAD.

Advisory size: 1 file, under 10 turns.

## 7. Commands

Targeted:
`bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`

Expect 29 tests, all pass. Keep output via `akrogon run-check --name u2-tests -- <cmd>`.

## 8. Done-when, evidence and report

The edits landed, the whole setup test file passes through `akrogon run-check`, one commit carrying the whole unit. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
