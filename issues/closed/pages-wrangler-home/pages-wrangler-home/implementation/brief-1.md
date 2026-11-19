# Brief U1 — wrangler tool folder + resolver

Worktree: `/home/ivan/.akrogon/worktrees/framework/pages-wrangler-home-u1` (detached, creation commit `6875bf319569ebcab5da99f1bc490d38d5c7151f`).

## 1. Goal

Move the repo's pinned wrangler out of root `devDependencies` into a new dedicated tool folder `.claude/tools/pages-wrangler/`, and give the resolver a `pagesWranglerRoot(root)` helper plus a new default for `wranglerRoot()`. Plan decisions D1 and D2; issue pages-wrangler-home (fix for tamdoma-framework#692).

## 2. Numbered acceptance criteria

1. `.claude/tools/pages-wrangler/package.json` exists with exactly `{"private": true, "devDependencies": {"wrangler": "4.54.0"}}` (exact pin, no caret).
2. `.claude/tools/pages-wrangler/bun.lock` exists, is tracked by git, and `bun install --frozen-lockfile --cwd <that dir>` installs `wrangler@4.54.0` (verifiable: `bunx --bun --cwd` no — check `node_modules/wrangler/wrangler-dist/cli.js` exists and `node_modules/.bin/wrangler --version` prints `4.54.0`).
3. Root `package.json` no longer lists `wrangler` under `devDependencies`; nothing else in the root manifest changes.
4. Root `bun.lock` no longer contains a `wrangler` package entry or `wrangler/*` nested entries; `bun install --frozen-lockfile` at repo root still succeeds.
5. `.claude/skills/_shared/libraries/wrangler-bin.ts` exports `pagesWranglerRoot(root: string): string` returning `path.join(root, ".claude", "tools", "pages-wrangler")`, and `wranglerRoot()` returns `process.env["TAMDOMA_WRANGLER_ROOT"] ?? pagesWranglerRoot(repoRoot())` — the env value returned as-is, no normalization. `wranglerBin` and `resolveWrangler` signatures unchanged.
6. The `wrangler-bin.ts` header comment is rewritten to describe both lanes: pages resolves `<repo root>/.claude/tools/pages-wrangler`, workers keeps `<project_root>/node_modules/.bin` via `wranglerBin(projectRoot)`.
7. `bun run skills:typecheck` and `bun run hooks:typecheck` pass in your worktree.
8. `git check-ignore` shows `.claude/tools/pages-wrangler/node_modules/` ignored and `bun.lock` NOT ignored.

## 3. Read-first list

- `.claude/skills/_shared/libraries/wrangler-bin.ts` — the file you edit.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `repoRoot()` it already imports.
- Root `package.json`, `bun.lock`, `.gitignore` (line 9 has `node_modules/`).
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` — the consumer (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Files you own:

- NEW `.claude/tools/pages-wrangler/package.json` — the manifest above.
- NEW `.claude/tools/pages-wrangler/bun.lock` — generate with `bun install --cwd .claude/tools/pages-wrangler` (creates lock + node_modules), then verify `bun install --frozen-lockfile --cwd .claude/tools/pages-wrangler` succeeds.
- `package.json` — delete the `"wrangler": "4.54.0"` line under `devDependencies` only.
- `bun.lock` — regenerate: `bun install --lockfile-only` at repo root, then verify `bun install --frozen-lockfile` exits 0. The lockfile must drop `wrangler` and its dependency closure and nothing else unrelated (spot-check: `grep -c '"wrangler"' bun.lock` should be 0; confirm no other dep referenced it via `git diff bun.lock | grep '^-' | grep -iv wrangler` showing only incidental churn).
- `.claude/skills/_shared/libraries/wrangler-bin.ts` — add `pagesWranglerRoot`, change `wranglerRoot()`, rewrite the header comment. Keep `WRANGLER_ROOT_ENV` export, `wranglerBin(root)` and `resolveWrangler` exactly as-is.

Interface you create:

```ts
export const pagesWranglerRoot = (root: string): string =>
  path.join(root, ".claude", "tools", "pages-wrangler");
export const wranglerRoot = (): string =>
  process.env[WRANGLER_ROOT_ENV] ?? pagesWranglerRoot(repoRoot());
```

Chunks that must land first: none — you are wave 1. Your export is consumed by later units; do not change its name or signature. Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do NOT touch `dev-cf-pages-deploy`, `dev-cf-workers-deploy`, `run-satellite-update-replay.ts`, or any test file — later units own them. If a test reads red because production code you don't own is unmoved, that is expected; return, don't patch.
- Do NOT install anything globally or outside the worktree.
- Do NOT add fields to the tool `package.json` beyond `private` + `devDependencies` (no name/scripts needed — it's an install root only). Exception: if `bun install` refuses a nameless manifest, add `"name": "pages-wrangler"` and report it.
- Do NOT run `git stash` in any form — stash is shared across all worktrees of this repo and a pop can lift a sibling's edit. To compare against base, open a second detached worktree. To set work aside: commit it as WIP, then `git reset --soft 6875bf319` and make your one returned commit.
- Do NOT run `akrogon verify` or the `checks` command — those are A's. Your targeted commands are in section 7.
- If the real npm registry is unreachable or `bun install` fails for environmental reasons after a retry, return a mismatch with the error, don't fabricate the lockfile.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` at the worktree root (deps for typecheck).
2. Write `.claude/tools/pages-wrangler/package.json`; run `bun install --cwd .claude/tools/pages-wrangler`; verify the pin: `bun .claude/tools/pages-wrangler/node_modules/wrangler/bin/wrangler.js --version` → `4.54.0`. (AC1, AC2)
3. Remove `wrangler` from root `package.json` `devDependencies`; `bun install --lockfile-only` at root; `bun install --frozen-lockfile` → exit 0. (AC3, AC4)
4. Edit `wrangler-bin.ts`: add `pagesWranglerRoot`, change `wranglerRoot()`, rewrite the header comment. (AC5, AC6)
5. Run section-7 commands; keep output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines. (AC7, AC8)
6. Commit everything as ONE commit on the detached HEAD with message `feat(pages-wrangler): dedicated .claude/tools/pages-wrangler install root` (or similar), including the tool `package.json` + `bun.lock`. No test files changed → no `Test-Change:` trailer needed.

Advisory size: ~5 files, under 25 turns.

## 7. Commands

```bash
akrogon run-check --name u1-typecheck -- sh -c 'bun run skills:typecheck && bun run hooks:typecheck'
akrogon run-check --name u1-tool-install -- bun install --frozen-lockfile --cwd .claude/tools/pages-wrangler
akrogon run-check --name u1-root-install -- bun install --frozen-lockfile
akrogon run-check --name u1-tool-version -- sh -c 'bun .claude/tools/pages-wrangler/node_modules/wrangler/bin/wrangler.js --version'
```

`akrogon run-check` from inside your worktree keeps the log in the leaf's `implementation/` folder. Also run `git check-ignore -v .claude/tools/pages-wrangler/node_modules/wrangler 2>&1; git check-ignore .claude/tools/pages-wrangler/bun.lock; echo "lock ignored status: $?"` and paste results (bun.lock must NOT be ignored — a non-zero exit or no output means it isn't).

## 8. Done-when, evidence and report

Done when AC1–AC8 hold and your one commit exists on the detached HEAD. Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
