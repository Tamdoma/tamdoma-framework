# Brief 1 — deploy-core dispatch log facts (unit U1)

## 1. Goal

`dev-cf-workers-deploy` writes its dispatch log at `handoff.outputs.log_path` through `writeLogFacts` instead of bare `DONE` text, removes an earlier log once the handoff parses, and writes a FAILED facts log on a handled halt. Plan decisions D1, D2, D3; criteria C1 (DONE resolves under dispatch context), C2 (halt leaves FAILED, never DONE), C3 (non-halt failures leave no log).

## 2. Numbered acceptance criteria

1. `writeDone` writes `writeLogFacts(logPath, {skill: "dev-cf-workers-deploy", outcome: "DONE", coverage: {kind: "complete"}, units: [], inventory: [], local_plans: []}, `DONE\nLog: ${evidencePath}\n`)`. Before that call it removes `path.join(path.dirname(logPath), DEPLOY_ERROR_NAME)` with `rm(..., {force: true})` so publishing DONE is the last fallible step. `local_plans` stays `[]`.
2. `writeFailure` order: `rm(logPath, {force: true})`, then `writeJsonAtomic(errorPath, payload, deployErrorSchema)` exactly as today (payload unchanged), then `writeLogFacts` with the same shape but `outcome: "FAILED"` and body `` `HALT: ${error.message}\nPhase: ${error.phase}\nError: ${errorPath}\n` ``. `DeployHalt.message` already prefixes `<code>: `; do not add the code again.
3. `parseHandoff` removes the file at the resolved `handoff.outputs.log_path` (`rm(..., {force: true})`) as its last step before returning — after all path resolution, reached by every `require*Handoff` caller before their action-kind check. A parse or schema failure halts before the removal and deletes nothing.
4. Planned tests (already committed on the leaf branch; do not write or edit tests): `expectDoneFacts` resolves `skill: "dev-cf-workers-deploy"`, `result DONE`, `coverage complete`, `units []`, body `DONE\nLog: <evidence>`; `expectFailedFacts` resolves FAILED with body `HALT: <code>:`, `Phase:`, `Error: <abs error path>`; the new non-halt/wrong-action tests leave no file; the malformed-handoff pin keeps its stale DONE.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` lines 168-276: `resolveDeployPathField`, `parseHandoff`, `is*/require*Handoff`, `writeDone`, `writeFailure` — this is the whole edit region.
- `.claude/hooks/infrastructure/log-facts.ts` `writeLogFacts` signature and `LogFactsWrite` shape (~line 470).
- Pattern to copy: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` line 412 `writeLogFacts` call and its import line 5.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` only.

- Import `writeLogFacts` from `../../../hooks/infrastructure/log-facts` (same relative form the pages script uses).
- `writeDone(logPath, evidencePath)`: mkdir stays harmless to drop (writeLogFacts mkdirs itself) — simplest faithful change: `await rm(errorPath, {force: true})` then the `writeLogFacts` call; no try/catch (force covers ENOENT).
- `writeFailure(logPath, runId, error, readiness?, recovery?, wranglerInvocations?)`: prepend `await rm(logPath, {force: true})` before `writeJsonAtomic`, append the FAILED `writeLogFacts` call after it.
- `parseHandoff`: capture the resolved `log_path` and `await rm(resolvedLogPath, {force: true})` just before `return {...}` — restructure the return only as much as needed.
- `rm` is already imported from `fs/promises`. `DEPLOY_ERROR_NAME` already imported.

Worktree created at commit `9f20388b5` (leaf branch HEAD, tests already committed). Land-before: none (wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test: a planned test red or wrong returns a mismatch, never a test fix.
- Do not change `runJoin*` ordering, the evidence files, `workers-deploy-error.json` payload or schema, SKILL.md, or the `DONE\nLog:` agent reply — locked scope.
- Do not convert a `writeLogFacts` `UnresolvedLogFacts` throw into a halt — it must propagate (map-merged M4).
- Do not add fallbacks, retries or extra fields (`units`/`inventory`/`local_plans` stay `[]`).
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside, commit it WIP and `git reset --soft <creation commit>` before the final single commit.
- Return a mismatch with evidence rather than changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the edit region and the pages pattern; make the three edits (import, `writeDone`, `writeFailure`, `parseHandoff` tail).
2. `bun install --frozen-lockfile --backend=copyfile` in the worktree if `node_modules` is absent.
3. Run the targeted test command in section 7; every named test must pass. A red planned test after your code is correct is a mismatch return.
4. Commit once on top of the worktree HEAD.

Advisory size: 1 file, under 12 turns.

## 7. Commands

Targeted (the brief's own planned tests only):
`bun test --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "prep clears the error file|halted prep rerun|non-halt prep error|wrong deploy action|malformed handoff|review_deploy config-only|bring_up dry run records|creates resources then persists|join bring_up waits on deployments|join go-live checks every offer route|join go-live fails a 500|join prep on an emdash hub passes|join prep halts FORM_DELIVERY_FAILED|go_live dry run previews"`

Expect ~14 tests run, all pass. Keep output via `akrogon run-check --name u1-tests -- <cmd>`.

## 8. Done-when, evidence and report

The three edits landed, targeted tests all pass through `akrogon run-check`, one commit carrying the whole unit. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
