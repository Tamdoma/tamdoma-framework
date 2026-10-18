# Plan: block-ledger

Debate: no. This plan comes straight from `brief.md` and `design.md`. Base: AKROGON_BASE 4eb9edec6.

## Read first
- `docs/reference-index.md` and `.claude/hooks/AREA.md`.
- `.claude/hooks/infrastructure/hook-logger.ts` (`emit`, `exitBlock`).
- `.claude/hooks/index.ts` (CLI block at the bottom), `.claude/hooks/pretool/pretool-read.ts` `main`, `.claude/hooks/pretool/pretool-bash-lease.ts` `main`, `.claude/hooks/pretool/pretool-skill.ts` (`appendGuardDecision`, `runAdmission`, `main`, `leaseAdmission`).
- `.claude/hooks/infrastructure/session-lease.ts` `AdmissionOutcome`.
- `.claude/hooks/infrastructure/enforcement/engine.ts` (`makeEnforcementResult`, `mergeRuleResult`, `blockRuleFailure`, `runEnforcement`, `formatResult`), `.claude/hooks/types/index.ts` `EnforcementResult`.
- `.claude/workflow/scripts/contracts-verify.ts` (`verifyContracts`, `runCli`), `.claude/workflow/scripts/shared-utils.ts` `defaultRoot`.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (bunfig test preload), `.claude/hooks/tests/pretool-skill.test.ts` (temp-root Skill fixtures), `.claude/hooks/tests/contracts-verify.test.ts`.
- Lessons: `learnings/LESSONS.md` lines for 2026-09-12 (hook run against a live worktree), 2026-09-13 (`bun test` needs `./`), 2026-09-30 (git fixtures need scratch outside any repo), 2026-10-05 (`bun install` before checks), 2026-10-16 (do not `git stash` in worker worktrees).
- Grounding gaps: none found.

## Decisions
- D1 Writer module. A new file `.claude/hooks/infrastructure/block-ledger.ts` owns the ledger. It exports `LEDGER_FILE = 'tamdoma-blocks.jsonl'`, `TEST_RUN_ENV = 'TAMDOMA_TEST_RUN'`, the `HookBlockRecord` type `{ rule: string; code: string; skill: string | null; session: string | null; attempt: string | null; file: string | null; diagnostic: string }`, and `appendLedgerLine(root, entry)`. The function returns `{ ok: true; path: string } | { ok: false; path: string | null; error: string }`. It resolves `git -C <root> rev-parse --path-format=absolute --git-common-dir` once per process (cached by root) and appends one JSON line with `ts` (ISO) and `test_run` (the env value or null). It never throws. Failures come back as a value because the caller has to refuse anyway (D5). contracts-verify imports it through `../../hooks/infrastructure/block-ledger`, the same route it already uses for `phase-contracts-coverage`. Nothing in production reads the ledger.
- D2 Hook root. Hooks pass `process.env.CLAUDE_PROJECT_DIR ?? process.cwd()` as the root. That is the directory Claude Code runs the hook in, so it avoids `repoRoot()` and its checkout-mismatch throw, and it avoids an import cycle through `paths.ts`. A root that is not inside a git repo makes resolution fail, and that failure is reported like any other write error (D5). This is why most existing hook tests (non-git temp roots) write nothing to any ledger.
- D3 Every exit records (answers the first open question). `exitBlock(record: HookBlockRecord, message?: string): never` takes a required record. It appends the line, reports a failure (D5), prints `message` as before, and exits 2. Because the type requires the record, no block site can compile without one. This removes the class of a site that forgets its line. No site appends on its own.
- D4 Rule id and code for each site. `diagnostic` is the full unshortened text: for an `emit('BLOCK', ...)` site it is `[tamdoma][BLOCK][<code>] <message> <JSON.stringify(meta)>` built before `emit` truncates. It is never empty.
  - `index.ts` manual invocation and stdin Write/Edit refusal: rule `write-validation`, code `failedHook.hook` (or `write-validation` when no failed entry exists), file = target path, diagnostic = the printed message.
  - `index.ts` invalid stdin: rule `hook-input`, code `hook-input-invalid`.
  - `index.ts` top-level catch: rule `fail-closed`, code `pretool-write-error`, diagnostic carries the error message.
  - `pretool-read.ts`: rule `business-read-guard`, code `business-read-undeclared`; rule `artifact-read-guard`, code `artifact-size`. File = the read path in both.
  - `pretool-bash-lease.ts`: rule `bash-lease`, code `selection-writer`, file null. The command is in the diagnostic.
  - `pretool-skill.ts` invalid stdin: rule `hook-input`, code `hook-input-invalid`. Main catch: rule `fail-closed`, code `pretool-skill-error`.
  - Admission refusals in `pretool-skill.ts`. `AdmissionOutcome`'s block arm gains `rule`, `code`, `file` and `diagnostic`, and `main` builds the record by adding `skill` = skillName, `session` = sessionId and `attempt` = `raw.tool_use_id` (string or null).
    - Effort guard: rule `effort-guard`, code = guard reason.
    - Host version: rule `host-version`, code = reason.
    - `resume-dispatch` and `retired-dispatch`: rule = code = that name.
    - Log collision: rule = code `log-collision`. Its empty message gets the diagnostic `pretool-skill.ts runAdmission log-collision: declared log path already holds a DONE log path=<log_path>`, and file = the declared log path.
    - Engine block: rule = `result.blockedBy` (D6), code = first block's code, diagnostic = `formatResult(result)`.
    - Enforcement catch: rule `fail-closed`, code `enforcement-error`, diagnostic `pretool-skill.ts runAdmission enforcement-error: <error message>`.
    - Lease refusals: rule `session-lease`, code `owned-by-other` or `no-owner`.
    - For every admission block except log collision, file = `invocation.handoffPath` or null.
- D5 Write failure (answers the fourth open question). When `appendLedgerLine` returns `ok: false`, `exitBlock` prints `[tamdoma][ERROR][block-ledger-write-failed] path=<path or unresolved> error=<error>` to stderr before the original message and still exits 2. Claude Code shows stderr for exit 2. The printed refusal is otherwise unchanged.
- D6 Engine rule id (answers the third open question). Today the id is not on the block object: `DiagnosticEntry` has no rule. `EnforcementResult` gains `blockedBy: string | null`. `makeEnforcementResult` sets it to null, and `runEnforcement` sets it to `rule.id` for the first rule whose merge or `blockRuleFailure` makes `allowed` false. `DiagnosticEntry` is unchanged.
- D7 Other refusal paths (answers the second open question). None exist. `.claude/settings.json` registers PreToolUse hooks (`index.ts`, `pretool-skill.ts`, `pretool-read.ts`, `pretool-bash-lease.ts`), PostToolUse, SubagentStop and UserPromptSubmit. A grep of `.claude/hooks` finds no `permissionDecision: deny`, no PostToolUse `decision: block` and no `process.exit(2)` outside `exitBlock`, except `.claude/hooks/scripts/validate-handoff.ts`, which is a script usage error and not a hook block. The workers re-run that grep after their edits.
- D8 contracts-verify (answers the last open question). `runCli` appends one line per finding after `verifyContracts`, using `{ source: 'contracts-verify', kind, file, sha }`, where sha = `git -C <root> rev-parse HEAD`. Kinds:
  - Coverage findings use their `CoverageFinding.kind` and `path`.
  - Skill-frontmatter, verification-gate and effort-oracle strings use `skill-frontmatter`, `verification-gate` and `effort-oracle`. File = the text before the first `: `, or null when there is no `: `, as in `slot-group-pin-divergent:<name>`. Because these three lists are merged into `skillFrontmatter`, `verifyContracts` builds the three lists separately and keeps the merged field unchanged for current consumers. The implementer may instead tag at collection time, provided the report shape stays the same.
  - `handoffInputDeclarations` → `handoff-input-declaration`, file = text before the first `: `.
  - `singularReferenceHits` → `singular-subroutine-reference`, same file rule.
  - Stale `skill-dependencies.yaml` → `skill-dependencies-stale`, file `.claude/workflow/skill-dependencies.yaml`.
  - Stale log-facts contract → `log-facts-contract-stale`, file `.claude/skills/_shared/log-facts-contract.md`.
  - Subroutine warnings are not findings and get no line.

  `runCli` gains `--root <dir>` (default `defaultRoot()`) so the CLI can run against a temp repo at the real boundary. A ledger write failure prints `contracts: ledger write failed path=… error=…` and leaves the exit code as computed. `verifyContracts` itself never writes, so the in-process tests stay ledger-free.
- D9 Test-run marker. The variable is `TAMDOMA_TEST_RUN`. `spec-sandbox-preload.ts` sets `process.env.TAMDOMA_TEST_RUN ??= 'bun-test'`, so every `bun test` process and every child spawned with `...process.env` writes marked lines. This removes the class of unmarked lines from test runs.
- D10 Effort-guard record. `appendGuardDecision` and its record are unchanged. The two guard block sites keep the record they append and set diagnostic = `<absolute effort-guard-decisions.jsonl path>#recorded_at=<record.recorded_at>&tool_use_id=<id or null>`.
- Brief/design conflicts: none.

## Units and waves
- Wave 1
  - U1 Writer and marker.
    - Owns `.claude/hooks/infrastructure/block-ledger.ts` (new) and `.claude/hooks/tests/harness/spec-sandbox-preload.ts`.
    - No shared test resource. No prerequisite.
- Wave 2
  - U2 Hook block sites.
    - Owns `.claude/hooks/infrastructure/hook-logger.ts`, `.claude/hooks/index.ts`, `.claude/hooks/pretool/pretool-read.ts`, `.claude/hooks/pretool/pretool-bash-lease.ts`, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/infrastructure/session-lease.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/types/index.ts` and `.claude/hooks/AREA.md` (one line naming `block-ledger.ts`).
    - Also owns any existing test that constructs `EnforcementResult` or `AdmissionOutcome` literals and breaks typecheck.
    - Needs U1.
  - U3 contracts-verify lines.
    - Owns `.claude/workflow/scripts/contracts-verify.ts`.
    - Needs U1.
- U2 and U3 have disjoint paths and no shared resource, so they share wave 2. This plan is not serial-solo.
- Docs: `.claude/hooks/AREA.md` gets one line for the ledger writer (in U2). No other agent or human doc is affected.

## Done-criteria → proof
All new cases are in `.claude/hooks/tests/block-ledger.test.ts` (new, committed before product code). Its fixture is a temp git repo under `os.tmpdir()` with one commit, plus a linked worktree added by `git worktree add`. Skill fixtures follow the pattern in `pretool-skill.test.ts`. The ledger is read from `<temp>/.git/tamdoma-blocks.jsonl`. Run command:
`akrogon run-check --name block-ledger -- bun test --timeout=60000 ./.claude/hooks/tests/block-ledger.test.ts`
Size: about a minute. Rerun on any change to the owned paths.

1. C1, hook block from a worktree and from the registered checkout.
   - Boundary: `pretool-skill.ts` spawned with a log-collision fixture and `session_id`/`tool_use_id`.
   - Before: no ledger file.
   - After the run from the linked worktree: exactly one line with source `hook`, rule and code `log-collision`, skill, session, attempt, file = the log path, and a non-empty diagnostic.
   - The same refusal from the registered checkout makes two lines in the same file.
   - An allowed call (a non-framework skill) adds nothing.
   - Catches: blocks that leave no history, and lines written per worktree.
2. C2, block outside the engine.
   - Covered by the log-collision case, which has an empty message and is outside the engine.
   - A second case spawns `pretool-bash-lease.ts` with `agent_id` and a `select-mockup.ts` command and expects rule `bash-lease`, code `selection-writer`, and a diagnostic that names the code.
   - Catches: a site that exits without its line.
3. C3, contracts-verify.
   - Boundary: `bun .claude/workflow/scripts/contracts-verify.ts --root <temp repo>`. The temp repo uses the minimal tree from `contracts-verify.test.ts` with one bad SKILL.md frontmatter, committed.
   - After: one line per finding in the report. The expected count comes from an in-process `verifyContracts(<temp>)` call, counted over every report list and stale flag. Every line has kind, file, and sha = the temp HEAD.
   - Clean run: CLI `--root <this worktree>` with a unique `TAMDOMA_TEST_RUN` label adds no line carrying that label to this repo's common-dir ledger.
   - Catches: findings that are lost when verify logs are deleted.
4. C4, write failure.
   - A directory is created at `<temp>/.git/tamdoma-blocks.jsonl`, then the bash-lease block runs.
   - Expected: exit is still 2, stderr still holds `[tamdoma][BLOCK][selection-writer]`, and stderr names the ledger path and the error (`EISDIR`).
   - Catches: a write error that turns a block into an allow or hides itself.
5. C5, test-run marker.
   - (a) In the same file, a spawn with `TAMDOMA_TEST_RUN=label-x` writes `test_run: "label-x"`. A spawn that inherits the preload writes `"bun-test"`.
   - (b) Suite proof in a disposable clone, so no other session's real blocks land in the same ledger:
     `akrogon run-check --name suite-marker -- sh -c 'd=$(mktemp -d) && git clone -q --local . "$d/c" && cd "$d/c" && bun install --frozen-lockfile --backend=copyfile >/dev/null && bun run hooks:selftest; L="$(git rev-parse --path-format=absolute --git-common-dir)/tamdoma-blocks.jsonl"; test ! -f "$L" || ! grep -q "\"test_run\":null" "$L"'`
     The clone has its own `.git`. Pass means no unmarked line.
   - Size: minutes. Rerun on any change to the test preload or the writer.
   - Catches: tests polluting the real ledger.
6. C6, effort-guard block.
   - Boundary: `pretool-skill.ts` with the `admin-factory-update` SKILL.md made a fork with no pin (the case from `pretool-skill.test.ts`).
   - After: one ledger line with rule `effort-guard`, code `effort-pin-missing` and a diagnostic that points to `effort-guard-decisions.jsonl` with the record's `recorded_at`.
   - The decision record keeps exactly the existing `effort-guard-decision/v1` key set.
   - Catches: duplicated record fields, and a guard block with no line.

Regression checks: `bun run hooks:typecheck`, `bun test ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/engine.test.ts ./.claude/hooks/tests/pretool-bash-lease.test.ts`, and the configured `cheap` check. No `merge_checks` are added.

## Red evidence
Run `check block-ledger: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/block-ledger/implementation/check-block-ledger-1792158871328-1621693.log` at base 4eb9edec6: 6 fail, 2 pass. Every hook reached its expected exit and code, so each red is the missing ledger behavior.
- C1/C2 log-collision: exit 2 with `[tamdoma][BLOCK][log-collision]`, but `one line per refusal Expected: 1 Received: 0`.
- C2 bash-lease: exit 2, ledger lines `Expected: 1 Received: 0`.
- C4: exit 2, but stderr lacks the ledger path (`Received: "[tamdoma][BLOCK][selection-writer] select-mockup.ts refuses forked callers (agent_id present)\n"`).
- C5: no lines, so `['label-x','bun-test']` is not matched.
- C6: guard block exit 2, ledger lines `Expected: 1 Received: 0`.
- C3 findings: the CLI ignores `--root` and verifies the source checkout, so the exit is 0, not 1, and no lines are written.
- C1 allowed call and C3 clean run pass at base. Both are negative guards. A deliberate break that appends on allow, or on zero findings, turns them red.
- C5(b) suite-marker proof is run at check time, not at plan time, because it is minutes long and only meaningful after U1/U2 land.

## Implementation notes
2026-10-16
- Refines D4: every non-Skill site fills `session` and `attempt` from its stdin (`sessionId`, `raw.tool_use_id`) when it has parsed stdin, and null otherwise (invalid stdin, manual invocation). `skill` is null outside `pretool-skill.ts`.
- Refines D4: `hook-logger.ts` gains one exported pure helper that returns the untruncated `[tamdoma][BLOCK][<code>] <message> <JSON meta>` line, and `emit` keeps its truncated print. Every `emit('BLOCK', ...)` site passes that helper's string as `diagnostic`.
- Refines D2: `exitBlock` resolves its root as `process.env.CLAUDE_PROJECT_DIR ?? process.cwd()` itself, so no site passes a root.
- Corrects the C5(b) proof command: `git clone --local` hardlinks objects and failed across devices (`Invalid cross-device link`), after which the command read the registered repo's ledger instead of the clone's. The command now uses `--no-hardlinks`, and `set -e` covers the clone, cd and install, so a failed setup is red. It still uses the same runner and checks the same thing.
- Extends U2's ownership of existing tests broken by its interface change. `.claude/hooks/tests/run-with-root-state-guard.test.ts` copies `hook-logger.ts` and its imports into a fixture root, and `hook-logger.ts` now imports `./block-ledger`. The fixture's dependency list gains `block-ledger.ts`, and no assertion changes. Real source: the selftest run in check-suite-marker-1792159596456-1753633.log failed with `Cannot find module './block-ledger'`.

2026-10-16 check.repair: Preserve singular-reference finding paths directly rather than applying D8's colon parser, as brief done-criterion 3 and the design ledger interface require a file per finding. Prove it with one CLI reproduction in the existing block-ledger test runner.
