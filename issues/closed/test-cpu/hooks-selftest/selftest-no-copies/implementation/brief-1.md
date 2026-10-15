# Brief 1 (unit U2): size-fit-copy builds linked, not copied

Worktree: /home/ivan/.akrogon/worktrees/framework/selftest-no-copies-u2
Leaf plan: selftest-no-copies, decisions D2/D4.

## 1. Goal
Rewrite `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` so `makeSizeFitCopy()` builds a linked repo via `createLinkedRepo` instead of `cpSync`-ing the whole `.claude` tree. `pinCopyEnv` drops `createRequire` because linked modules resolve to the live checkout path — the plain top-level `import` of `resetRepoRootCache` binds the same module instance the copy's scripts load.

## 2. Acceptance criteria
1. No `cpSync` of the `.claude` root anywhere in the file; the `.claude` tree is linked.
2. `copyRoot` is a git toplevel (`git init` only, never `git add`/`commit` — consumers need `rev-parse --show-toplevel`, not HEAD).
3. `<copyRoot>/.claude/skills` is a real directory (tests copy `size-fit-batch`, `size-fit-parent`, and the `test-bsf-fat-batch` temp worker into it); every other `.claude` entry resolves read-only to the checkout.
4. `node_modules` stays a directory symlink to the checkout's.
5. `pinCopyEnv` keeps its signature and env/chdir/restore behavior; the cache reset uses a static import of `resetRepoRootCache` from `../../../../skills/_shared/libraries/repo-paths/index` (already imported for `TEST_SPEC_ROOT_ENV`).
6. `makeSizeFitCopy()` return shape `{ copyRoot, cleanup }` unchanged.

## 3. Read-first
- `/home/ivan/.akrogon/worktrees/framework/selftest-no-copies-u2/.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` (current file)
- `/home/ivan/.akrogon/worktrees/framework/selftest-no-copies-u2/.claude/hooks/tests/harness/linked-repo.ts` (the helper to call; note `dirs` vs `links` vs `realDirs`)
- `/home/ivan/.akrogon/worktrees/framework/selftest-no-copies-u2/.claude/hooks/tests/batch-size-fit.test.ts` (consumers: `copyRootForCase`, `runIn`, `copyScript`, `.temp` writes)
- `/home/ivan/.akrogon/worktrees/framework/selftest-no-copies-u2/.claude/hooks/tests/slot-render-fit.test.ts` (consumer: dynamic imports under `copyRoot/.claude/...`)
- ponytail.md of the implement-issue skill.

## 4. Change list and interfaces
Owns: `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` only. Depends on U1 (landed: `createLinkedRepo` exists at `.claude/hooks/tests/harness/linked-repo.ts` on this worktree's HEAD).

Call: `createLinkedRepo('size-fit-', { dirs: ['.claude'], links: ['node_modules'], realDirs: ['.claude/skills'] })` — no `commit`. Then copy the two fixture skills into `<root>/.claude/skills/` (real dir, `cpSync` each `size-fit-batch`/`size-fit-parent` fixture skill — those are small fixture dirs, allowed). Keep the `rev-parse` toplevel assertion. `pinCopyEnv`: replace the `createRequire` block with the module-scope `import { resetRepoRootCache }`.

## 5. Do-not
- Do not add `git add`/`commit` — the copy is never archived; indexing is the cost being removed.
- Do not touch any other file, including consumers or `context-pages.ts`.
- Do not write or edit tests; a planned test that is red or wrong is a mismatch, not a fix.
- Do not change `pinCopyEnv`'s env vars, `process.chdir`, or restore order — the env-cwd guard lesson (2026-10-10) makes that sequence load-sensitive.

Restated: scope is this one file; interface and behavioral changes beyond it return as mismatch with evidence.

## 6. Ordered steps
1. Read the two consumers' usage; confirm `.claude/skills` needs to be real (writeCopyRef never writes under `.claude`, only `.temp`, `.spec`).
2. Rewrite the file per section 4. (≈1 file, <6 turns)
3. Run the targeted command below.

## 7. Commands
- `bun test ./.claude/hooks/tests/slot-render-fit.test.ts` — uses the full pinCopyEnv + dynamic-import path end to end.
- `bun test ./.claude/hooks/tests/selftest-no-copies.test.ts` — the ban case stays red (other owned files unchanged); the builder case must stay green. Report both verdicts verbatim.

## 8. Done-when / evidence / report
File rewritten, imports resolved, commands above run with pasted tail output. Committed on HEAD in your worktree; report the commit ID. Any commit changing an existing `*.test.ts` or `fixtures/` `.ts` file needs a `Test-Change: <path> <source and reason>` trailer — this unit's file is a fixture helper under `fixtures/`, check whether `src/test-files.ts` matches it by reading `/home/ivan/Work/infra/akrogon/src/test-files.ts` and carry the trailer if it does.

Changed files and reasons: <fill>
Tests run: <fill>
Known limitations: <fill>
Unverified criteria: <fill>
