# Sub-brief 1: slim verify-history-free.test.ts to its gate test (plan D1–D3)

## 1. Goal

`.claude/hooks/tests/verify-history-free.test.ts` keeps exactly one test — the schema-gate test — rebuilt on a minimal scratch repo, per plan decisions D1, D2, D3 of leaf history-free-without-rerun. The nested `test:satellite-content` rerun, the checkout copy, and the marker-helper test all die here.

## 2. Acceptance criteria

- The file holds one `test(` call: `the schema gate skips with origin/HEAD set, without it, and with a blank AKROGON_BASE`.
- Its scratch repo is built inside the test body: `git init -b main`, `git config user.email/user.name/commit.gpgsign`, one site commit (`index.html`, `git add -A`, `git commit`), `git update-ref refs/remotes/origin/main HEAD`, `git symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/main`, `mkdirSync` of `.claude`, `writeFileSync` of `.claude/installed-release` containing 40 zeros + newline. No helper function builds it; no checkout files are copied.
- Deleted: tests `test:satellite-content exits 0` and `scratch marker writes preserve the installed source marker`; helpers `materializeFramework`, `buildConsumerScratch`, `gitFails`; constants `SUITE_TIMEOUT_MS`, `TEST_TIMEOUT`.
- `spawn` drops its `timeout: SUITE_TIMEOUT_MS` option (keeps `cwd`, `env`, `encoding`). The gate test drops its `TEST_TIMEOUT` third argument.
- fs imports after the edit: `existsSync`, `mkdirSync`, `mkdtempSync`, `rmSync`, `writeFileSync`. Dropped: `cpSync`, `lstatSync`, `readFileSync`, `readdirSync`, `symlinkSync`. Everything else in the import block stays (`execFileSync`, `spawnSync`, `tmpdir`, `join`, `resolve`).
- Kept unchanged in behavior: `WORKTREE`, `GATE`, `MARKER_REL`, `git`, `consumerEnv`, `expectSkip`, `SkipReport`, the `describe` wrapper, the four `expectSkip` calls and the `git symbolic-ref` delete/re-add between them, the `try/finally rmSync`.
- The header comment is rewritten: it states the file proves the schema producer gate reports `skipped: true` in a consumer repo holding only a site commit as `origin/main` and the installed-release marker (with `origin/HEAD` set, without it, and with a blank `AKROGON_BASE`), and that a consumer repo has no framework git history. Drop the paragraph about the nested `bun test` and the respawn guard; one short sentence may note the file still spawns `bun <gate>` (not `bun test`).
- `bun test ./.claude/hooks/tests/verify-history-free.test.ts` passes in the worktree.

## 3. Read-first list

- `.claude/hooks/tests/verify-history-free.test.ts` — the whole file is your scope.
- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` — the gate; you do not edit it, only know `GATE` is spawned as `bun <GATE>` with the scratch as cwd.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/tests/verify-history-free.test.ts` only. No shared test resource; no prerequisite chunks. Worker worktree created at commit `cd021adb3d21c6df66cba68f808a18ac873b86ec` (leaf HEAD).

Interfaces: `spawn(args, cwd, env)` returns `{exitCode, stdout, stderr}`; `expectSkip(label, run)` asserts exit 0, `skipped: true`, reason contains `.claude/installed-release`, `unbumped_paths: []`; `git(cwd, args)` runs `execFileSync('git', args)`. `consumerEnv()` strips `AKROGON_BASE`, `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `CLAUDE_PATH`; the third gate case uses `{ ...base, AKROGON_BASE: '   ' }`.

## 5. Do-not, reasons and exceptions

- Do not write or edit any other file; the unit owns this one path. Exception: none — other files are other units' scope.
- Do not keep `materializeFramework`, `buildConsumerScratch`, `gitFails`, `SUITE_TIMEOUT_MS`, or `TEST_TIMEOUT` in any form: each exists only for deleted tests, and the 300 s bounds existed for the checkout copy and nested suite. Exception: none; keeping dead code fails the leaf's own criterion 2 grep (`materializeFramework`, `cpSync`, `git archive` must be absent).
- Do not build the scratch via a helper or copy the checkout: the criterion requires no checkout copy and the design says the build lives inside the test. Exception: none.
- Do not change `expectSkip`, `consumerEnv`, `WORKTREE`/`GATE`/`MARKER_REL`, or the four gate-case assertions: they are the kept proof. Exception: none.
- Do not run `git stash` — every worktree shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft cd021adb3d21c6df66cba68f808a18ac873b86ec` and make the unit's returned commit once.
- A planned test that is wrong or red is a mismatch returned to A with evidence, never a test fix in your worktree. Exception: a revised brief from A.

Reasons restated: the leaf removes a duplicated suite run, a checkout copy, and helper-only tests; dead code or a helper-built scratch defeats the criterion's own grep and the locked design.

## 6. Ordered steps

1. Read the file; rewrite header comment (criterion: header describes what the file now proves).
2. Delete the two tests and the three helpers plus the two timeout constants; drop the `spawn` timeout option and the test's timeout arg (criterion: one test remains).
3. Rebuild the scratch inline in the gate test per the shape above (criterion: minimal consumer repo).
4. Trim the fs import list (criterion: imports match remaining uses).
5. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then run the command in §7 (criterion: green).
6. Commit once, message `test(history-free-without-rerun): slim verify-history-free to the gate test`, trailer block:
   `Test-Change: .claude/hooks/tests/verify-history-free.test.ts issue #849 + leaf brief: deleted nested suite rerun (criteria 1,4), marker helper test died with materializeFramework, gate test rebuilt on minimal scratch (criteria 2,3); existing expectations changed only by scratch shape`

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/verify-history-free.test.ts` (through `akrogon run-check --name u1-gate-test -- <cmd>`).

No other test command.

## 8. Done-when, evidence and report

Done when the file holds only the gate test, the run-check shows it green, and the commit lands with the `Test-Change` trailer. Report the commit id, the run-check `check` line, and a short excerpt of the bun test output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
