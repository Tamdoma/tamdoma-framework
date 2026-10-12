# Worker brief 1 — step-commit u4-skill checkout race

## 1. Goal

Make `.claude/hooks/tests/step-commit.test.ts` stop mutating the live checkout. It transiently creates `.claude/skills/u4-skill/` in the repo root so the spawned `inject-context` child (anchored to the live `.claude` via `import.meta.dir`) can resolve the fixture skill. Under `bun test --parallel` that transient directory races every sibling worker that copies `.claude/` (`ENOENT` under `producer-consumer-bindings`, `hook-state`) and leaks a phantom skill into live-tree scans. Plan: D4, RC1 in implementation note N3. Owned paths: `.claude/hooks/tests/step-commit.test.ts` only.

## 2. Acceptance criteria

1. `step-commit.test.ts` passes standalone: `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u1 && TMPDIR=$(mktemp -d) node_modules/.bin/bun test --isolate ./.claude/hooks/tests/step-commit.test.ts` exits 0.
2. Run the full suite under `--parallel`: `TMPDIR=$(mktemp -d) node_modules/.bin/bun test --timeout=30000 --parallel=16 ./.claude/hooks/tests`. Your fix is green when no failure traces to `u4-skill` or this file (no `ENOENT` on `.claude/skills/` in `producer-consumer-bindings`/`hook-state`/`driver-failure-mode`, no phantom-skill errors). Failures traced to the sibling-owned stage-1 rename in `prereq-fails.test.ts` (`checkout gained entries ... D .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1`) and the two planned-red tests in `parallel-selftest-exit.test.ts` are recorded in the report, not fixed.
3. No assertion text in the test changes (design scope rule). Setup and wiring may change.
4. `git status --porcelain` shows no residue in the worktree after the test run beyond the commit.

## 3. Read-first list

- `.claude/hooks/tests/step-commit.test.ts` — the test; around line 263 it does `fs.mkdirSync(<checkoutRoot>/.claude/skills/u4-skill)` then `fs.rmSync` in `finally`.
- `.claude/skills/_shared/scripts/inject-context.ts` and `context-build.ts` — `const root = join(import.meta.dir, '..','..','..','..')`; skill resolution is live-tree only.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `const REPO = execFileSync('git','rev-parse','--show-toplevel')` runs in the child cwd (`tmpDir`, a git repo), so batch-lane reads `tmpDir`'s `.claude`. Only the `inject-context` template line inside `U4_SKILL_MD` reaches the live tree.
- `.claude/skills/_shared/scripts/context-pages.ts`, `check-batch-reads.ts`, `repairs-envelope.ts`, `gate-repairs.ts`, `unit-outcomes.ts` — context-build imports to replicate if copying the script.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

In `step-commit.test.ts`: rewrite the `U4_SKILL_MD` template so its `!` backtick lines invoke an inject-context copy that lives under `tmpDir` (e.g. `bun <tmpDir>/.claude/skills/_shared/scripts/inject-context.ts`), copy `inject-context.ts` plus its transitive `_shared` imports into `tmpDir/.claude/skills/_shared/scripts/` (same relative layout so `import.meta.dir` resolves `tmpDir` as root), copy `hooks/infrastructure/handoff-route.ts`, `log-facts.ts`, `libraries/repo-paths/` and whatever the copied files import under the same relative paths, keep `tmpDir/.claude/skills/u4-skill/SKILL.md` (already created in tmpDir at line ~38), and delete the checkoutSkillDir create/remove block at ~line 262–276. The spawned `bun batch-lane ...` cwd stays `tmpDir`. Verify the copy is complete by running criterion 1; add missing transitive imports the child errors name. Minimum-diff alternative acceptable if it kills the live-tree write equally well.

Land-first prerequisites: none. Shared test resource: none (private TMPDIR per run).

## 5. Do-not, reasons and exceptions

- Do not edit any file outside `step-commit.test.ts` — other failing files belong to sibling workers; the exception is a revised brief from A.
- Do not change any `expect(...)` assertion, test name, or the scenario being proven (two batch handoffs commit only their own outputs) — the design limits the fix to state isolation; the exception is a mismatch return with evidence.
- Do not make inject-context or batch-lane accept an env/arg root override — production scripts are out of scope; the exception is a mismatch return.
- Do not write or edit any other test — worker rule; planned-test problems return as a mismatch.

Reasons restated: assertion edits hide real regressions; production-script changes exceed the leaf's owned surface.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u1`, `bun install --frozen-lockfile --backend=copyfile` under `flock "$(git rev-parse --git-path akrogon-install.lock)"`.
2. Read the test and the inject-context import chain (criterion 1, 2).
3. Apply the change (criterion 1, 2).
4. Run criterion 1's command; iterate until green.
5. Run criterion 2's full parallel command; confirm zero failures outside the two planned-red tests.
6. Commit only this file; message `fix(step-commit): bind inject-context invocation to the fixture tree` (adjust wording to actual mechanism) with trailer `Test-Change: .claude/hooks/tests/step-commit.test.ts source: parallel run of hooks:selftest at 445a5a7b5 raced sibling .claude readers via transient u4-skill in the checkout`.
7. Fill the report block.

Advisory size: 1 file, under 15 turns.

## 7. Commands

Changed-test command (run after the commit): `AKROGON_BASE=1a9e863f6d84de5ee199fee475bbeac2a75be6f8 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''`

## 8. Done-when, evidence and report

Done when: criteria 1–4 green, commit exists on the detached HEAD, changed-test command output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
