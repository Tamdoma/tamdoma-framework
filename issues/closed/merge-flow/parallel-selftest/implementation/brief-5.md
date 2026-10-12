# Worker brief 5 — batch-scripts + handoff-fit live-tree fixture skills

## 1. Goal

Make `.claude/hooks/tests/batch-scripts.test.ts` and `.claude/hooks/tests/handoff-fit.test.ts` stop creating fixture skills under the live `.claude/skills/`. `batch-scripts` writes `test-bsf-scripts-batch` (its inject-context `!` lines point at the live tree, same class as the fixed u4-skill), `handoff-fit` writes `_test-fit-badrender`. Under `--parallel` these race every sibling `cpSync(repoRoot/.claude)` (ENOENT mid-copy) and live-tree scans. Plan: D4, wave 2b U7. Owned paths: the two test files only.

## 2. Acceptance criteria

1. `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u5 && TMPDIR=$(mktemp -d) node_modules/.bin/bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/handoff-fit.test.ts` exits 0.
2. `TMPDIR=$(mktemp -d) node_modules/.bin/bun test --timeout=30000 --parallel=16 ./.claude/hooks/tests` — your fix is green when no failure traces to `test-bsf-scripts-batch` or `_test-fit-badrender` (no ENOENT on those paths, no `?? .claude/skills/test-…` gains in checkout-guard assertions). Failures traced to sibling-owned writers (validate-handoff-schema's write-content swap / fixture skills, already-fixed patterns in unlanded siblings) and the two planned-red `parallel-selftest-exit.test.ts` tests are recorded, not fixed.
3. No `expect` text changes; same scenarios proven.
4. `git status --porcelain` clean after the runs.

## 3. Read-first list

- `.claude/hooks/tests/batch-scripts.test.ts` — `WORKER_DIR = repoRoot/.claude/skills/test-bsf-scripts-batch` at ~36–55, restored in `afterAll`; children run `batch-lane` (cwd = fixture repo) whose `REPO` is `git rev-parse` at spawn, while inject-context anchors to the live tree via `import.meta.dir`.
- `.claude/hooks/tests/handoff-fit.test.ts` — `_test-fit-badrender` at ~line 83; check how the exercised code resolves the skill (`buildSlotRender` / invoked skill path).
- `.claude/hooks/tests/step-commit.test.ts` (current head, committed fix `94adebb8b`) — the exact private-tree pattern to copy: copied `_shared/scripts` closure under the fixture root, template `!` lines rewritten to the copy, `node_modules` symlink for bare imports.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `workerPoolCapacity` reads `REPO/.claude/skills/<skill>/SKILL.md` + `batch-slot-pool.json`; which tree answers depends on child cwd.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `repoRoot()` seams (`setRepoRootOverride` in-process, `CLAUDE_PROJECT_DIR` for children, must be a git root matching child cwd).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Per file, move the fixture skill into the private root the exercised code actually reads:

- For children anchored by `import.meta.dir` (inject-context/template `!` lines): copy the needed script closure into the fixture repo and point the template at it — the step-commit pattern at head.
- For in-process reads: `setRepoRootOverride(fixtureRoot)` where the reader calls `repoRoot()`; restore in `finally`/`afterAll`.
- For children that `git rev-parse` in cwd: ensure the fixture dir is its own git root containing the fixture skill + required constants (`batch-slot-pool.json`).

Keep restored-prior-SKILL semantics where the slot may pre-exist (batch-scripts' `WORKER_SKILL_PRIOR` handling may survive in the private root or become unnecessary if the private root never contains it).

Land-first prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit production scripts, libraries, or other test files — mismatch return instead.
- Do not change `expect` assertions or scenarios — isolation only.
- Do not mask the race (excludes, retries, sleeps) — remove the live write.
- Do not write or edit other tests — worker rule.

Reasons restated: same as siblings — assertions are the contract; production surfaces are the plan's property.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u5`, `bun install --frozen-lockfile --backend=copyfile` under `flock "$(git rev-parse --git-path akrogon-install.lock)"`.
2. Read the read-first list; apply the private-root pattern per file (criteria 1–3).
3. Run criterion 1; iterate to green.
4. Run criterion 2; confirm nothing traces to either file.
5. Commit per file: `fix(batch-scripts): <mechanism>` and `fix(handoff-fit): <mechanism>`, each with `Test-Change: <path> source: parallel run of hooks:selftest wrote fixture skills into live .claude/skills, racing sibling copiers`.
6. Fill the report block.

Advisory size: 2 files, under 20 turns.

## 7. Commands

Changed-test command (run after the commits): `AKROGON_BASE=1a9e863f6d84de5ee199fee475bbeac2a75be6f8 akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-flow/parallel-selftest --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''`

## 8. Done-when, evidence and report

Done when: criteria 1–4 green or sibling-blocked with named causes, commits on detached HEAD, changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
