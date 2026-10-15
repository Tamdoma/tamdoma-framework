# Brief 2 (unit U3): driver-failure-mode runs on linked repos

Worktree: /home/ivan/.akrogon/worktrees/framework/selftest-no-copies-u3
Leaf plan: selftest-no-copies, decision D3.

## 1. Goal
Replace both whole-tree repo copies in `.claude/hooks/tests/driver-failure-mode.test.ts` (`prepareRecorder` and the `run-batch-lane-trace` case's inline repo build) with `createLinkedRepo`. Every assertion stays; only the fixture build changes.

## 2. Acceptance criteria
1. No `cpSync` of `.claude` or `integrations` and no `git add` of `.claude` in this file; repo fixtures come from `createLinkedRepo`.
2. The recorder cases still assert: stub claude exit 1, owned mkdtemp scratch and consumer `.temp/mockup-*` link gone, consumer holds no stray non-`.claude`/`.spec` files, flock released (second run fails identically), `git restore --worktree` on the fixture path, `expectNoNewEntries` after each case.
3. The `run-batch-lane-trace` case still asserts: exit 1 with 'claude exited 1', one run dir under the caller holder with `failure.json` (exit_code 1, source_revision = repo HEAD), `failure-state/workspaces/trace/orchestrator/state.md` and `handoffs/trace-prep-001.json` present, no receipt/consumer inside the run dir, no `batch-lane-trace-*` dir under TMPDIR.
4. Both effort-guard cases are untouched (they already run on the live checkout).
5. `CONSUMER_ROOT` rewrite still lands on a real writable file at `<repo>/.claude/workflow/scripts/lib/context-acceptance-consumer.ts`.

## 3. Read-first
- Worktree `.claude/hooks/tests/driver-failure-mode.test.ts` (all of it)
- Worktree `.claude/hooks/tests/harness/linked-repo.ts` (call signature)
- Worktree `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (why `git archive` must see committed symlinks: `createAcceptanceConsumer` requires a clean worktree, archives HEAD, materializes real scratch-skill dirs, `rewriteInjectors` skips symlinked skill dirs)
- Worktree `.claude/workflow/scripts/run-batch-lane-trace.ts` (`buildConsumer` does `cp -a .claude` — preserves links; `assertCleanTree` needs the commit)
- ponytail.md of the implement-issue skill.

## 4. Change list and interfaces
Owns: `.claude/hooks/tests/driver-failure-mode.test.ts` only. Depends on U1 (landed).

Build each scratch repo as:
```ts
const repo = createLinkedRepo('driver-failure-repo-', {
  dirs: ['.claude', 'integrations'],
  links: ['node_modules'],
  realDirs: ['.claude/hooks/tests/fixtures/mockup-bundle', '.claude/hooks/tests/fixtures/mockup-video'],
  realFiles: [
    '.claude/workflow/scripts/lib/context-acceptance-consumer.ts',
    '.claude/hooks/tests/driver-failure-mode.test.ts',
    'package.json', 'bun.lock', '.gitignore',
  ],
  commit: true,
});
```
Adjust: `prepareRecorder` keeps its `{ root, consumer }` return and the HOME trust stub; the `git init`/`git add`/`git commit` block is replaced by `commit: true`. The consumer path rewrite uses `writeFileSync` on `join(repo.root, '.claude/workflow/scripts/lib/context-acceptance-consumer.ts')` (real file because it is in `realFiles`). Keep `.git/info/exclude` or equivalent handling if needed — with `commit: true`, node_modules link is committed; check `git status` cleanliness expectations stay intact (`.gitignore` copy is in `realFiles`; if a dirty-status issue appears from the symlinked node_modules, exclude it from `commit` via the helper's behavior or note the mismatch). The run-batch-lane-trace case uses the same repo build (the realDirs/realFiles it doesn't need are harmless: they cost two small real dirs).

`createLinkedRepo` root is the repo itself — delete the inner `mkdirSync(root)`/`cpSync`/`symlinkSync`/`execFileSync git` block.

## 5. Do-not
- Do not weaken, reorder, or delete assertions; the leaf's whole point is the same coverage on cheaper fixtures.
- Do not touch `run-effort-guard-live` cases, `stubBin`, `expectNoNewEntries`, or other files.
- Do not write or edit other tests; a red or wrong planned test is a mismatch returned with evidence.
- Do not pass a shared TMPDIR between cases differently than today.

Restated: only the fixture-build internals change; anything needing an assertion change returns as mismatch.

## 6. Ordered steps
1. Read the file end to end and the two consumer scripts' build paths.
2. Replace both repo builds with `createLinkedRepo` calls; keep env/TMPDIR/stub logic identical. (≈1 file, <8 turns)
3. Run the targeted command. If a failure traces to fixture shape (e.g. consumer `bun install` not stubbed, archive of links), fix the call options; if it traces to a planned assertion being wrong, return a mismatch.

## 7. Commands
- `bun test ./.claude/hooks/tests/driver-failure-mode.test.ts` (slow: real driver spawns, up to several minutes; run it to completion)
- `bun test ./.claude/hooks/tests/selftest-no-copies.test.ts` — the ban case must lose this file's two entries; report remaining offenders verbatim (recorder-proof-isolation's is expected until the other unit lands).

## 8. Done-when / evidence / report
Both repo builds linked, file committed in your worktree, targeted command output pasted, commit ID reported. This file is test-matched; carry `Test-Change: .claude/hooks/tests/driver-failure-mode.test.ts fixture build switched to createLinkedRepo per leaf plan D3; assertions unchanged` on the commit.

Changed files and reasons: <fill>
Tests run: <fill>
Known limitations: <fill>
Unverified criteria: <fill>
