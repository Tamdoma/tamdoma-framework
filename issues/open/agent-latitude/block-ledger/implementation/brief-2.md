# Brief 2: U2 hook block sites

## 1. Goal
Every hook refusal appends one ledger line through `exitBlock` (plan D3, D4, D5, D6, D7, D10 and the 2026-10-16 Implementation notes in `plan.md`). Wave 2, runs beside U3 (contracts-verify). Needs U1, already landed in your starting HEAD.

## 2. Acceptance criteria
Planned tests in `.claude/hooks/tests/block-ledger.test.ts`, `describe('hook blocks append to the common-dir ledger')`:
1. C1/C2 log-collision: a refusal from a linked worktree and from the main checkout lands in one `<common dir>/tamdoma-blocks.jsonl`, fields `source: 'hook'`, `rule`/`code` `log-collision`, `skill`, `session`, `attempt`, `file` = declared log path, `diagnostic` naming `pretool-skill` and `log-collision`.
2. C1 allowed call: appends nothing.
3. C2 bash-lease: rule `bash-lease`, code `selection-writer`, diagnostic contains `selection-writer`.
4. C4: with a directory at the ledger path, exit is still 2, stderr still has `[tamdoma][BLOCK][selection-writer]`, and stderr names the ledger path and `EISDIR`.
5. C5: `test_run` is `label-x` with `TAMDOMA_TEST_RUN=label-x`, and `bun-test` when inherited from the preload.
6. C6 effort guard: one line, rule `effort-guard`, code `effort-pin-missing`, diagnostic contains `effort-guard-decisions.jsonl` and the record's `recorded_at`. The decision record is unchanged.
7. `bun run hooks:typecheck` passes, and the regression test files in section 7 pass.
8. No hook refuses by a path other than `exitBlock` (D7): rerun the grep in step 6 and report its result.

The two `contracts-verify` tests in the same file belong to U3 and stay red in your worktree. That is expected.

## 3. Read first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/block-ledger/plan.md` decisions D2 to D7, D10, and `## Implementation notes`.
- `.claude/hooks/infrastructure/block-ledger.ts` (U1, your writer)
- `.claude/hooks/infrastructure/hook-logger.ts` (`emit`, `kv`, `exitBlock`)
- `.claude/hooks/pretool/pretool-skill.ts` (`appendGuardDecision`, `runAdmission`, `main`, `leaseAdmission`)
- `.claude/hooks/infrastructure/session-lease.ts` (`AdmissionOutcome`)
- `.claude/hooks/infrastructure/enforcement/engine.ts` (`makeEnforcementResult`, `mergeRuleResult`, `blockRuleFailure`, `runEnforcement`), `.claude/hooks/types/index.ts` (`EnforcementResult`)
- `.claude/hooks/index.ts` (CLI block at the bottom), `.claude/hooks/pretool/pretool-read.ts` `main`, `.claude/hooks/pretool/pretool-bash-lease.ts`
- `.claude/hooks/AREA.md`

## 4. Change list and interfaces
From U1:
```ts
export interface HookBlockRecord { rule: string; code: string; skill: string | null; session: string | null; attempt: string | null; file: string | null; diagnostic: string }
export type LedgerEntry = ({ source: 'hook' } & HookBlockRecord) | { source: 'contracts-verify'; kind: string; file: string | null; sha: string };
export type LedgerWrite = { ok: true; path: string } | { ok: false; path: string | null; error: string };
export function appendLedgerLine(root: string, entry: LedgerEntry): LedgerWrite;
```
Changes:
- `hook-logger.ts`: `exitBlock(record: HookBlockRecord, message?: string): never`. Root = `process.env.CLAUDE_PROJECT_DIR ?? process.cwd()`. Append `{ source: 'hook', ...record }`. On `ok: false`, `console.error('[tamdoma][ERROR][block-ledger-write-failed] path=<path or unresolved> error=<error>')` before printing `message`. Then print `message` if non-empty and `process.exit(2)` as today. Also export one pure helper returning the untruncated `[tamdoma][BLOCK][<code>] <message> <JSON.stringify(meta)>` line (meta part omitted when no meta), for `emit('BLOCK', ...)` sites to pass as `diagnostic`. `emit` itself is unchanged.
- Rule id and code for each site (D4):
  - `index.ts` manual invocation and stdin Write/Edit refusal: rule `write-validation`, code `failedHook.hook` (or `write-validation` when no failed entry), file = target path, diagnostic = the printed message.
  - `index.ts` invalid stdin: rule `hook-input`, code `hook-input-invalid`. Top-level catch: rule `fail-closed`, code `pretool-write-error`, diagnostic carries the error message.
  - `pretool-read.ts`: rule `business-read-guard`, code `business-read-undeclared`; rule `artifact-read-guard`, code `artifact-size`. File = the read path in both.
  - `pretool-bash-lease.ts`: rule `bash-lease`, code `selection-writer`, file null, diagnostic = the printed message plus the command.
  - `pretool-skill.ts` invalid stdin: rule `hook-input`, code `hook-input-invalid`. Main catch: rule `fail-closed`, code `pretool-skill-error`.
  - Session and attempt at non-Skill sites come from parsed stdin (`sessionId`, `raw.tool_use_id` when a string), else null. Skill is null outside `pretool-skill.ts`.
- Admission (`session-lease.ts` + `pretool-skill.ts`): `AdmissionOutcome`'s block arm becomes `{ decision: 'block'; message: string; rule: string; code: string; file: string | null; diagnostic: string }`. `main` builds the record by adding `skill` = skillName, `session` = sessionId, `attempt` = `raw.tool_use_id` (string or null).
  - Effort guard and host version: rule `effort-guard` / `host-version`, code = `decision.reason`, diagnostic = `<absolute path of specPath('orchestrator','effort-guard-decisions.jsonl')>#recorded_at=<record.recorded_at>&tool_use_id=<id or null>`, using the same record object passed to `appendGuardDecision` (build it once). `appendGuardDecision` and the record shape stay unchanged (D10).
  - `resume-dispatch`, `retired-dispatch`: rule = code = that name, diagnostic = the printed message.
  - Log collision: rule = code `log-collision`, file = declared log path, message stays `''`, diagnostic = `pretool-skill.ts runAdmission log-collision: declared log path already holds a DONE log path=<log_path>`.
  - Engine block: rule = `result.blockedBy`, code = first block's code, diagnostic = `formatResult(result)`.
  - Enforcement catch: rule `fail-closed`, code `enforcement-error`, diagnostic `pretool-skill.ts runAdmission enforcement-error: <error message>`. Keep the existing `console.error`.
  - Lease refusals in `leaseAdmission`: rule `session-lease`, code `owned-by-other` or `no-owner`.
  - File for every admission block except log collision = `invocation.handoffPath` or null.
- Engine (D6): `EnforcementResult` gains `blockedBy: string | null`. `makeEnforcementResult` sets null. `runEnforcement` sets it to `rule.id` for the first rule whose merge or `blockRuleFailure` makes `allowed` false. `DiagnosticEntry` unchanged. If `blockedBy` is null on a blocked result anyway, use rule `enforcement`.
- `.claude/hooks/AREA.md`: one line naming `infrastructure/block-ledger.ts` (the common-dir block ledger written by `exitBlock`). Keep the file at most 40 lines with its four sections.

Owned paths: `hook-logger.ts`, `index.ts`, `pretool-read.ts`, `pretool-bash-lease.ts`, `pretool-skill.ts`, `session-lease.ts`, `enforcement/engine.ts`, `types/index.ts`, `.claude/hooks/AREA.md`. U3 owns `.claude/workflow/scripts/contracts-verify.ts`. No shared test resource (tests use temp repos).

## 5. Do-not, reasons and exceptions
- Do not edit any test file, including existing ones that build `EnforcementResult` or `AdmissionOutcome` literals (`registry-path-normalization.test.ts`, `skill-invocation-guard.test.ts`). If typecheck or a regression test breaks there, return a mismatch with the error. Reason: tests are locked after planning and need a `Test-Change` trailer from A. Exception: none for workers.
- Do not change what a refusal prints, except the added `block-ledger-write-failed` line on write failure. Reason: criterion 4 and the design keep the printed refusal unchanged. Exception: none.
- Do not change the effort-guard record or `appendGuardDecision`. Reason: D10, criterion 6. Exception: none.
- Do not let a ledger failure change the exit code or throw. Reason: a refused action must stay refused. Exception: none.
- Do not add a per-site append outside `exitBlock`. Reason: D3, one place removes the forgotten-line class. Exception: none.
- Do not touch `contracts-verify.ts`. Reason: U3 owns it. Exception: a revised brief from A.
- Never use `git stash`. Reason: the stash stack is shared across sessions. Exception: none.

Reasons restated: locked tests, unchanged printed refusals, unchanged guard record, refusals that survive ledger errors, one append site, U3 ownership, shared stash. Exceptions only through a revised brief from A.

## 6. Ordered steps
1. `hook-logger.ts`: new `exitBlock` signature and the diagnostic helper (criteria 4, 5).
2. `types/index.ts` and `engine.ts`: `blockedBy` (D6).
3. `session-lease.ts` and `pretool-skill.ts`: richer block arm, every admission site, `main` and its catch (criteria 1, 2, 6).
4. `index.ts`, `pretool-read.ts`, `pretool-bash-lease.ts` (criterion 3).
5. `AREA.md` line.
6. Run `grep -rnE "permissionDecision|\"decision\"\s*:\s*['\"]block|process\.exit\(2\)" .claude/hooks --include=*.ts | grep -v /tests/` and confirm the only `process.exit(2)` hits are `exitBlock` and `scripts/validate-handoff.ts` (criterion 8).
7. Run the commands in section 7. Commit with `feat(block-ledger): every hook refusal appends its ledger line`.

Advisory size: about 9 files, under 40 turns.

## 7. Commands
Run `bun install --frozen-lockfile --backend=copyfile` once in your worktree first.
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u2-ledger -- bun test --timeout=60000 ./.claude/hooks/tests/block-ledger.test.ts -t "hook blocks"`
- `akrogon run-check --name u2-regress -- bun test --timeout=60000 ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/engine.test.ts ./.claude/hooks/tests/pretool-bash-lease.test.ts ./.claude/hooks/tests/skill-invocation-guard.test.ts ./.claude/hooks/tests/registry-path-normalization.test.ts`
If one of those regression files does not exist, say so and skip it. Note `./` is required in `bun test` paths.

## 8. Done-when and report
Criteria 1 to 8 met, one commit, each command cited by its `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
