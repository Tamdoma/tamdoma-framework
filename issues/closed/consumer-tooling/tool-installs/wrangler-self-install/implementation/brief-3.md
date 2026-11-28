# Sub-brief U3: wrangler self-install in the pages runner

Worktree: `/home/ivan/.akrogon/worktrees/framework/wrangler-self-install-u3` (created at leaf HEAD `fadbd113a7`, detached).

## 1. Goal

Implement plan decisions D1–D5 in `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`: `assertWranglerVersion` self-installs the pinned tool folder on any non-`ok` probe when `package.json` exists, and halts unchanged otherwise.

## 2. Acceptance criteria

- `assertWranglerVersion(expected, install?)` accepts an installer `(root: string) => { exitCode: number; output: string } | Promise<same>`; the default is a real install. Callers (both preflights) keep one argument.
- Any probe status other than `ok` with `<root>/package.json` present: one `console.log` line `installing wrangler <expected> into <root>` (exact format — a committed fixture asserts this substring), one installer call, one re-probe. Second `missing` → `WRANGLER_NOT_INSTALLED`; second `failed`/`mismatch` → `WRANGLER_VERSION_MISMATCH`. These halts carry the install output through `redact`, the second probe's `redact`ed stderr where present, `context` fields as today (`wrangler_bin` / `exit_code` / `expected`+`actual`), and message text containing `bun install --frozen-lockfile --cwd <root>` for a manual offline retry.
- `<root>/package.json` absent: no install call, no printed line. Each status maps to today's halt code; the message names the path `<root>/package.json` and contains no `bun install` text. Context fields unchanged.
- Default installer: `rmSync(<root>/node_modules, {recursive:true, force:true})`; `spawnSync(process.execPath, ["install","--frozen-lockfile","--cwd",root], {encoding:"utf8"})` with no `env` key (inherits the process environment so proxy/registry variables reach it); on `result.error !== undefined` or non-zero `status`, `rmSync` `node_modules` again; returns `{ exitCode, output }` with `output` = stdout + stderr.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` — the file you edit; `redact` is already imported.
- `.claude/skills/_shared/libraries/wrangler-bin.ts` — `resolveWrangler`, `WranglerProbe`, `wranglerRoot`, `wranglerBin`; unchanged.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`runInstall`, ~line 735) — the shape to mirror minus stdio-inherit and process exit.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (~line 1774 on) — the committed tests that pin your messages and context.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

One file: `wrangler-runner.ts`. Chunks that must land first: the committed tests (already on your HEAD). Owned paths: `wrangler-runner.ts` only. No shared test resource. Worktree creation commit: `fadbd113a7`.

`resolveWrangler({root, expected, env: {PATH: process.env.PATH}})` returns `{status: 'ok'|'missing'|'failed'|'mismatch', ...}`; reuse it for both probes.

## 5. Do-not, reasons and exceptions

- Do not touch `wrangler-bin.ts`, the preflights, `run-network.ts`, the workers runner, the updater's `runInstall`, or any test file — the shared resolver is out of scope and workers write no tests; a wrong or red planned test is a mismatch return, not an edit.
- Do not add an install lock, retries on the install, or a fallback when `package.json` is absent — locked decisions 5 and 2.
- Do not add `env` to the install spawn — inheriting the process environment is required (design correction B W4).
- Do not keep `bun install` text in the no-manifest halt messages — the committed tests assert its absence there.
- Never run `git stash`; to set work aside commit it, then `git reset --soft fadbd113a7` and make the one unit commit before returning.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `cd` to the worktree; `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `wrangler-runner.ts`: installer type, default `installWranglerTool`, new `assertWranglerVersion` flow per section 2.
3. Run the targeted test command; all 81 tests pass including the 7 previously-red cases. (criterion 2, 3)
4. Commit the single-file change on the detached HEAD; no `Test-Change` trailer needed (product file only).

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `akrogon run-check --name u3-deploy-core -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`

No other test command; A runs criterion proofs and `checks` separately.

## 8. Done-when, evidence and report

All section-2 criteria met; `u3-deploy-core` exits 0 with the four new installer cases and the three rewritten halt tests green; one commit on the detached HEAD touching only `wrangler-runner.ts`. Cite the `check u3-deploy-core: <exit> <path>` line in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
