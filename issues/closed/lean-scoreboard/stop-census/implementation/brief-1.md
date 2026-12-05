# Brief 1: stop-census unit 1 — the census scanner, table, census CLI and sampler

## 1. Goal

Build the read-only stop-census machinery in `.claude/scoreboard/` of the framework repo: the transcript/ledger scanner, the embedded class table, the census collector/renderer CLI and the mixed-stop sampler, plus the typecheck/lint/test wiring. Plan decisions D1-D11, D15 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-scoreboard/stop-census/plan.md` — read it first; the decisions below are copied but the plan rules on conflict.

## 2. Numbered acceptance criteria

The planned tests live in `.claude/scoreboard/stop-census.test.ts` (already committed). You write and edit no test. Make these groups green:

1. `scanSessionFile` — every case (hook-error envelopes, echo exclusions, log-route sub-code, UserPromptExpansion, replay exclusions, transcript-internal dedupe, dispatches, usage/cost/cwd/ts, subagent files).
2. `scanLedgerFile` — every case (test_run skip, non-hook rows, spec-path message families, orchestrator-work brackets, log-route sub-codes, loud failure naming the file, post-block-ledger-codes codes verbatim).
3. `collectCensus dedupe and grouping` and `release grouping` — dedupe by tool-use id and ±2 s fallback, distinct-stops counting, version groups by dated marker commits, markerless and dead-cwd consumers in the oldest group.
4. `renderCensus output` — per-consumer numbered output, class subtotals, unlabelled/retired/crash/non-hook lines, dispatch/repeat/batch-round counts and per-100 rates, the no-slash privacy invariant on every non-empty line.
5. `selectMixedStops` — 30-cap evenly spaced, under-10 whole, mixed coverage codes from the class table.
6. `bun run hooks:typecheck` passes with `.claude/scoreboard/**/*.ts` added to the tsconfig include (see §4), and `biome lint .claude` passes for the new files.

The two `committed census artifacts` cases in the same test file are NOT yours: census.md and mixed-read.md are later units. Do not create them, and do not edit the test to skip them.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-scoreboard/stop-census/plan.md` — decisions D1-D15, the interface contracts section (exact exported shapes)
- `.claude/scoreboard/stop-census.test.ts` — the planned tests, your contract
- `.claude/hooks/infrastructure/block-ledger.ts` — ledger row shape, common-dir resolution
- `.claude/hooks/infrastructure/hook-logger.ts` — `[tamdoma][BLOCK][code]` format
- `.claude/hooks/validation/validate-spec-path.ts` and `validate-log-route.ts` — exact refusal message strings and sub-codes
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `-r<round>-b<batch>` handoff id construction
- `issues/chart/lean-scoreboard/forks/false-stop.md` (in the registered checkout `/home/ivan/Work/infra/tamdoma/framework/issues/`, not the worktree — `issues/` is not on the branch) — the class table to embed
- Copy-existing-pattern: `.claude/workflow/scripts/lib/session-trace.ts` for transcript row reading style
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Create, in `.claude/scoreboard/`:

- `scan.ts` — exports exactly: `ScanStop`, `ScanDispatch`, `ScanRow` (discriminated by `kind`), `SessionScan`, `scanSessionFile(file)`, `scanLedgerFile(file)` per the plan's interface block. Scanner rules per D1/D2: transcript stop only from `tool_result` `is_error: true` content starting `<Pre|Post>ToolUse:<Tool> hook error:` carrying `[tamdoma][BLOCK][<code>]`, or `system`/`informational` rows starting `<UserPromptExpansion|Stop|SubagentStop> operation blocked by hook:`; echoes (Bash/Read output, api-request-blob, queue-operation, attachment, assistant text) never count; `log-route` resolves to the second bracket; transcript-internal dedupe by `(toolUseId, code)` and `(sessionId, code, ts)`; ledger hook rows resolve codes per D3 (`spec-path` by message-family substring of `diagnostic`, `orchestrator-work` by bracket in diagnostic, `log-route` by second bracket, post-block-ledger-codes codes verbatim); `test_run` rows skipped; non-hook rows (`source !== 'hook'`) become `kind: 'non-hook'` rows keyed by `kind` (null → `unclassed`); a hook row missing `ts` or `source` throws an error naming the ledger file. Read line-by-line; pre-filter cheaply before JSON.parse (the live corpus is ~12 GB). Ledger diagnostic text must not survive on `ScanRow` — only the resolved code.
- `class-table.ts` — `CLASS_TABLE_VERSION = '2026-12-03'`, the full embedded mapping from forks/false-stop.md (table + corrections + leaf-review additions): retired (`spec-bash-write`, `spec-bash-unresolved`, `spec-bash-blocked`, `effort-failure`, `pending-log`, `log-collision`); protection (`user-phase-write`, `unconfirmed-termination`, `checkpoint-gate`, `checkpoint-stopped`, `checkpoint-resolution-blocked`, `user-phase-gate`, `progression-tuple`, `selection-writer`, `business-read-undeclared`, `file-read-scope-outside`, `personal-browser-forbidden`, `deploy-accounts`, `partner-identity`, `state-transition`, `spec-path-traversal`, `spec-path-cross-workspace`, `spec-path-no-active-workspace`, `spec-path-framework-owned`); crash (`pretool-write-error`, `enforcement-error`, `pretool-skill-error`, `hook-input-invalid`, `agent-lookup-failed`, `ambiguous-running-skill`, `host-version-unreadable`); form (`log-route` bare, `log-facts-unresolved`, `browser-path-policy`, `artifact-size`, `spec-path-malformed`, `spec-path-unregistered-category`); mixed (`fork-scratch`, `handoff-schema-invalid`, `handoff-invalid`, `orchestrator-write`, `undeclared-agent`, `owned-by-other`, `phase-sequence`, `checkpoint-ambiguous`, `extension-selection-invalid`, `effort-pin-missing`, `model-not-available`, `resume-dispatch`, `retired-dispatch`, `batch`, `selection-fields`, `log-facts-context-missing`, `log-route-file-missing`, `log-route-unknown`, `log-route-skill-unknown`). Export `classify(code)` returning the class or null (unlabelled) and `classTableMixedCodes()`. Export the retired list too — the census header freezes it.
- `census.ts` — `collectCensus({ projectsRoot, ledgerRoots })` and `renderCensus(result)` per the plan plus a CLI (`bun .claude/scoreboard/census.ts [--projects-root <dir>] [--ledger-root <dir>...]`, default `~/.claude/projects` and auto-discovered ledger repos) printing the render. Dedupe and grouping per D4-D6; dispatch/repeat/batch-round counting per D7; output shape and the no-slash invariant per D9. Rates print one decimal (`100.0`); when a group has zero dispatches print `-` for rates. Consumers merge by git root (D5): resolve each session file's `cwd` with `git -C <cwd> rev-parse --show-toplevel` (spawnSync; cache by cwd); unresolved cwds merge into one `unresolved` consumer in the oldest group. Ledger roots passed explicitly; the CLI discovers them as the git common dirs of resolved consumer repos (`git rev-parse --path-format=absolute --git-common-dir`), plus scans for `tamdoma-blocks.jsonl` nowhere else — repos without transcript consumers are out of scope for the CLI (limitation, fine).
- `sample-mixed.ts` — `selectMixedStops(stops, code, cap = 30)` (deterministic evenly spaced by timestamp order: for n > cap pick index round(i*(n-1)/(cap-1)) for i in 0..cap-1, dedupe collisions by scanning forward) plus a CLI `bun .claude/scoreboard/sample-mixed.ts --cache <scan-cache.json> --out <dir>` that reads a scan cache file (see below), groups stops by effective code, selects per mixed code, and writes `<out>/<code>/<NN>.json` per sample `{ code, ts, sessionId, file, toolUseId }`. Also export/define the scan-cache format `writeScanCache`/`readScanCache` in `census.ts` or `scan.ts` (JSON: `{ generatedAt, stops: ScanStop-ish with file, nonHook count, per-repo grouping data }` — minimal, the census CLI's `--cache-out <file>` writes it and `sample-mixed.ts` consumes it; exact shape is yours as long as both agree and it contains every deduped stop with its source file path, session id, ts, code).

Edit (small, exact):

- `tsconfig.hooks.json`: add `".claude/scoreboard/**/*.ts"` to `include`.
- `biome.json`: add `".claude/scoreboard/**/*.ts"` to `files.includes`.
- `package.json`: add script `"test:stop-census": "bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --isolate ./.claude/scoreboard/"` and add `test:stop-census` to the `framework:verify:cheap` command line (alphabetical-ish placement consistent with neighbors).

Strictly typed (the repo runs strict tsc): no `any`, no non-null assertions where a check belongs, return types on every export. Follow `.claude` TS style (single quotes, `.ts` import extensions — check a sibling file). Bun APIs fine.

## 5. Do-not, reasons and exceptions

- Do not write, edit or delete any test file, including the two artifact cases you cannot make green: they belong to later units; a red artifact case is expected at your stage and is not a mismatch. Reason: tests are locked after planning; exception: a revised brief from A.
- Do not create `census.md` or `mixed-read.md` or run the live machine scan: the live census is a later unit. Reason: unit separation; exception: none.
- Do not weaken or "fix" a planned test expectation: if a test is wrong, return a mismatch naming the test, the evidence and the smallest correction. Reason: workers repair code, never tests; exception: a revised brief from A.
- Do not add dependencies; node builtins + bun only. Reason: release-read-only script, YAGNI; exception: none.
- Do not commit anything outside `.claude/scoreboard/` (new files) and the three wiring files (`tsconfig.hooks.json`, `biome.json`, `package.json`); do not touch `release-build.ts` — that is unit 2. Reason: disjoint ownership; exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop — run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn; re-express a harness denial of a command inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line — a value you need that is not declared is a mismatch, not a formulation to work around. The reason is that no human answers a seat's command; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`): the pattern matches every leaf's runs on the host and your own shell. Stop a run with `akrogon stop-run <run-id>`; report a run you cannot stop as stuck.

## 6. Ordered steps

1. Read plan.md and the test file whole. Read the real ledger rows: `head -3 /home/ivan/Work/personal/Stopsol/.git/tamdoma-blocks.jsonl` (or any ledger in plan.md's read-first list) for exact shapes.
2. Write `class-table.ts` (smallest, data only) then `scan.ts`, iterating on `scanSessionFile`/`scanLedgerFile` tests.
3. Write `census.ts`, iterating on the dedupe/grouping/render tests.
4. Write `sample-mixed.ts`, green the sampler tests.
5. Wire `tsconfig.hooks.json`, `biome.json`, `package.json`; run the commands in §7.
6. `git reset --soft` your WIP commits if any into one commit on top of the creation commit and commit. Return the report.

Advisory size: about 5 files created + 3 edited, under 60 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Targeted tests (run from your worktree root):

- `bun test --isolate ./.claude/scoreboard/stop-census.test.ts` — expect all but the two `committed census artifacts` cases green at the end.
- `bun run hooks:typecheck`
- `bun run lint` (or `bunx biome lint .claude` if the script name differs — check package.json)

Keep output of the final full test run through `akrogon run-check --name stop-census-u1-tests -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All cases of §2 green except the two artifact cases; typecheck and lint green; one commit containing exactly your scope; the report links each criterion to its evidence with pasted command results. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
