# Brief U2 — pages deploy lane on the tool folder

Worktree: `/home/ivan/.akrogon/worktrees/framework/pages-wrangler-home-u2` (detached, creation commit `32d8b8e599d01e2eae987e726f2268231977f3d5`).

## 1. Goal

Point the pages deploy lane's wrangler resolution and its two halt messages at the new tool folder. Plan decision D3. Test-side edits are already committed on the lane (`deploy-core.test.ts`, `network-deploy.test.ts`, `_helpers/site-fixture.ts`, `_helpers/network-fixture.ts`) — you implement the product side only.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` resolves the wrangler binary at `wranglerBin(wranglerRoot())` — unchanged call shape, but `wranglerRoot()` now returns `<repo root>/.claude/tools/pages-wrangler` when `TAMDOMA_WRANGLER_ROOT` is unset (the change already exists in `wrangler-bin.ts` on your base).
2. The `WRANGLER_NOT_INSTALLED` halt message and the `WRANGLER_VERSION_MISMATCH` halt message each name `bun install --frozen-lockfile --cwd <wranglerRoot()>` — the literal flag `--cwd` plus the resolved absolute tool path. The `failed`-probe branch keeps its existing `redact(stderr)` text.
3. The spawn comment in `wrangler-runner.ts` describes the tool path (`.claude/tools/pages-wrangler`), not the repo-root `.bin`.
4. `bun run skills:typecheck` passes; `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` and `./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` are fully green (94 tests).
5. No test file changes in your commit.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` — the only file you edit.
- `.claude/skills/_shared/libraries/wrangler-bin.ts` — `wranglerRoot()`, `pagesWranglerRoot`, `wranglerBin`, `resolveWrangler` (do not edit).
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` — `halt` signature.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — the expected message shape: tests assert the halt text contains `bun install --frozen-lockfile --cwd` and the absolute tool folder.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Files you own:

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` — resolution comment + the two halt texts.

Interface (already on your base, from `wrangler-bin.ts`):

```ts
export const pagesWranglerRoot = (root: string): string;
export const wranglerRoot = (): string;   // env ?? pagesWranglerRoot(repoRoot())
```

Exact expected message shape (from the committed tests — read them): the runner currently composes the recovery line; tests want the command to read `bun install --frozen-lockfile --cwd <absolute tool folder>` where `<absolute tool folder>` is `wranglerRoot()`'s return value at call time. Keep whatever surrounding wording the tests don't pin.

Chunks that must land first: U1's `pagesWranglerRoot` export (already on your creation commit). Shared test resources: none — the deploy tests use `mkdtemp` fixture dirs; a sibling worker runs a different suite concurrently, so never run its files.

## 5. Do-not, reasons and exceptions

- Do NOT touch `wrangler-bin.ts`, the helpers under `test/_helpers/`, or any `*.test.ts` — tests are locked; a red or wrong planned test is a mismatch you return with evidence, not something you fix.
- Do NOT add install machinery to the runner — the design is: halt names the command, the operator runs it. No auto-install, no fallback.
- Do NOT run `git stash` in any form — stash is shared across all worktrees; to compare with base, open another worktree. To set work aside: WIP commit, `git reset --soft 32d8b8e599d01e2eae987e726f2268231977f3d5`, one returned commit.
- Do NOT run `akrogon verify`, the `checks` command, or test files outside section 7.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` at the worktree root.
2. Read `wrangler-runner.ts` and the committed tests' message assertions (`deploy-core.test.ts`, grep `frozen-lockfile`).
3. Edit the halt texts + spawn comment. (AC1–AC3)
4. Run section-7 commands via `akrogon run-check`, cite `check <label>: <exit> <path>` lines. (AC4)
5. One commit on the detached HEAD, e.g. `fix(cf-pages-deploy): resolve wrangler from the pages tool folder`. No test changes → no `Test-Change:` trailer.

Advisory size: 1 file, under 15 turns.

## 7. Commands

```bash
akrogon run-check --name u2-deploy -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts
akrogon run-check --name u2-network -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts
akrogon run-check --name u2-typecheck -- bun run skills:typecheck
```

## 8. Done-when, evidence and report

Done when AC1–AC5 hold, all three commands exit 0, and your one commit exists. Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
