# Brief: W1-A batch-lane writer family

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-u1

## 1. Goal

Plan decisions D3+D4: every `.temp` scratch writer this unit owns creates a fresh `mkdtemp` root under `os.tmpdir()` (or a `createScratchRepo` root for spawned children that resolve `.temp` repo-relative), unique per run, removed at normal exit, so `hooks:selftest` leaves no new ignored entries and two concurrent runs cannot collide.

## 2. Numbered acceptance criteria

1. Each owned file no longer writes under `<checkout>/.temp`; its scratch sits in a per-run `mkdtemp` root under `os.tmpdir()` (or under `createScratchRepo(...)` root) and that root is absent after the test file runs.
2. One new writer-route test in `batch-size-fit.test.ts` (extend that file, no new file): run two `makeSizeFitCopy()` results concurrently-style (create A, create B, assert A's root still exists while B operates), assert each `copyRoot` is under `os.tmpdir()`, disjoint, and both `cleanup()`s leave the roots absent.
3. `bun test ./<file>` passes for every owned file listed in §4 (run from the worktree root, `./` prefix required).
4. `git status --porcelain --ignored` after running owned tests shows no new `!!` entry vs before the run.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/harness/scratch-repo.ts` (new helper, already committed on this branch — import it)
- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` (the mkdtemp pattern to move)
- `.claude/hooks/tests/harness/temp-project-root.ts` (cleanup contract precedent)
- `.claude/hooks/tests/batch-size-fit.test.ts` — the `copyTemp`/`runIn`/`writeCopyRef` pattern shows `.temp` inside a scratch copy is correct; only the copy's *parent* moves.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`CLAUDE_PROJECT_DIR` beats walk-up)

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` — `mkdtempSync(join(repoRoot, '.temp/size-fit-'))` → `mkdtempSync(join(os.tmpdir(), 'size-fit-'))`; drop the `mkdirSync(<repo>/.temp)` line. Keep `git init -q` inside the copy root.
- `.claude/hooks/tests/batch-size-fit.test.ts` — `fixtureRoot = repoRoot/.temp/batch-size-fit-test` → `createScratchRepo('batch-size-fit-').root` (register cleanup); all `run(cmd)` spawns get `cwd: scratchRoot, env: {...process.env, CLAUDE_PROJECT_DIR: scratchRoot}`; `.temp/...` *strings* inside manifests/handoffs stay (consumer contract under the scratch root). `copyTemp` etc. already correct. Add the AC-2 test.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts:26` — same move: `fixtureRoot` → `createScratchRepo('batch-lane-fixtures-').root`; spawned `run`/`runCreate`/`runRepair` get `cwd`/`CLAUDE_PROJECT_DIR` = scratch root. `.temp/batch-lane-fixtures-test/...` argument strings may stay ONLY if they resolve inside the scratch root; otherwise rewrite as `<scratch>/.temp/...` equivalents.
- `.claude/hooks/tests/batch-lane-rewrite.test.ts:23` — same move; `copyInto(..., '.temp/website-inputs')` at :303 writes into the consumer/fixture — verify dest resolves under the scratch root, not the checkout.
- `.claude/hooks/tests/batch-scripts.test.ts:27` — `fixtureRoot` → scratch repo; `WORKER_DIR` currently writes a SKILL.md into the real `.claude/skills/` — keep it under the real tree (afterAll already removes it; it is transient tracked-tree churn, not ignored scratch) UNLESS the scratch `.claude` symlink makes it land in the real tree anyway — it does; that is acceptable and unchanged. Spawned `run` gets `cwd: scratchRoot, CLAUDE_PROJECT_DIR: scratchRoot`.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts:34` — `fixtureRoot` → `createScratchRepo('gate-repairs-adapter-').root`; child `cwd`/env updated.
- `.claude/hooks/tests/inject-schema-facts.test.ts:16` — `fixtureRoot` → `createScratchRepo('inject-schema-facts-').root`; child `cwd`/env updated.

Prerequisites: `harness/scratch-repo.ts` is already committed on the lane — import `{ createScratchRepo }` from `./harness/scratch-repo`. Shared test resource: none (each file gets its own mkdtemp). Owned paths: the 7 files above only.

## 5. Do-not, reasons, exceptions

- Do not edit `package.json`, `run-with-root-state-guard.ts`, `dispatch-costs.ts`, or any file outside §4 — other units own them; return a mismatch instead.
- Do not remove `.temp/` *strings* that feed the consumer path contract (handoff `log_path`/`deliverable_dir` fields, `/.temp/`-rooted refs under a scratch root) — they are the contract, not scratch. Exception: a string that also names the *real* checkout path (e.g., `path.join(repoRoot, '.temp', ...)`) must move.
- Do not add `git commit` of `.temp` outputs or weaken assertions to pass.
- Do not run `bun test` without the `./` prefix (lesson: bare path is a name filter that silently runs zero tests).
- If a file needs more than the listed move (e.g., a second hidden writer), fix it in the same file and report it; if it needs a file outside §4, return a mismatch with the evidence.

Restating: exclude all edits outside §4 except inside-file fixes; keep contract strings; return mismatch instead of widening scope.

## 6. Ordered steps

Advisory size: 7 files, ≤35 turns.

1. `size-fit-copy.ts`: move `mkdtemp` parent to `os.tmpdir()`, drop the `.temp` mkdir; verify `git init` still targets the copy root. AC1.
2. `batch-size-fit.test.ts`: scratch-repo fixtureRoot + spawn cwd/env; keep `<copy>/.temp` semantics; add AC-2 test. AC1, AC2.
3. `batch-lane-fixtures.test.ts`, `batch-lane-rewrite.test.ts`, `batch-scripts.test.ts`: same move. AC1.
4. `gate-repairs-adapter.test.ts`, `inject-schema-facts.test.ts`: same move. AC1.
5. Run each owned file: `bun test ./.claude/hooks/tests/<file>` (from worktree root). Record ignored-entry before/after for AC4.
6. Typecheck touch: `bun run hooks:typecheck:state-fixtures` should stay green (helper already committed).

## 7. Commands

Changed-test command (run from the worktree root):

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/batch-size-fit.test.ts
bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts
bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts
bun test ./.claude/hooks/tests/batch-scripts.test.ts
bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts
bun test ./.claude/hooks/tests/inject-schema-facts.test.ts
```

Run `bun install --frozen-lockfile` first in your worktree (new worktree, no node_modules).

## 8. Done-when, evidence and report

All §4 files run green; AC1-4 proven with pasted `git status --porcelain --ignored` before/after; commit(s) on your branch with `Test-Change:` trailers for every changed `*.test.ts` (format: `Test-Change: .claude/hooks/tests/<file> <reason — e.g. moved scratch root to os.tmpdir per check-scratch plan>`). Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
