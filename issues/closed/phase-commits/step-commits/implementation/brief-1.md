# Brief U1: step-commit core module + primitives + idempotency store

## 1. Goal

Plan D1, D2, D3, D4, D6 (store half), D7. Create the only git-commit entry
`commitStepOutputs`, the short-timeout git primitives it needs, and the
`step_commits` idempotency set in hook state. Purely additive: no file is
deleted and no existing export is removed or renamed in this unit.

## 2. Numbered acceptance criteria

1. `.claude/hooks/infrastructure/step-commit.ts` exports exactly the plan
   interface: `StepCommitArgs { blueprint: string|null; skill: string;
   step: string; index: number; total: number; outputPaths: string[];
   commitKey: string }`, `commitStepOutputs(args): { committed: boolean;
   sha: string|null }`, `resolveStepOutputs(handoff): string[]`,
   `buildStepCommitSubject(b, skill, step, i, total): string`.
2. `buildStepCommitSubject` returns `<blueprint>: <step> done (<i>/<total>)`
   when blueprint is non-null, else `<skill>: done`. Never appends a body,
   trailer, or `Co-Authored-By`. Subject is passed through the existing
   `sanitizeCommitMessage` before use.
3. `resolveStepOutputs` prefers `work.items[].output_path || path` (non-empty
   strings) when `work.items` is a non-empty array, else
   `outputs.deliverable_dir`, else `[]`. Never includes `log_path`. Strips a
   leading `/`, normalizes `\` to `/`, drops empty/unresolvable entries, drops
   blocklisted entries. Never throws on malformed handoff shapes.
4. Blocklist (exactly): `^\.spec/`, `^\.temp/`, `^\.claude/\.env$`,
   `\.token$`, `^node_modules/`, `\.hook-state\.json`. A handoff rooted under
   `.spec/` or `.temp/` therefore resolves to `[]`.
5. `commitStepOutputs` flow: (a) `!loadGitConfig().enabled` returns
   `{committed:false, sha:null}` running no git and marking nothing;
   (b) `tryMarkStepCommitted(commitKey) === false` logs one line and returns
   uncommitted; (c) zero files after normalize+blocklist logs one line and
   returns uncommitted; (d) `git status --porcelain -- <declared>` intersected
   with declared paths; zero changed logs one line and returns uncommitted;
   (e) `git add -- <files>` then `git commit --only -m <subject> -- <files>`;
   success logs `committed <sha7>: <subject>` and returns the sha.
6. Any git failure prints `git <args>`, exit code, and stderr to stdout and
   returns `{committed:false, sha:null}` leaving work uncommitted. The function
   never throws. `index.lock` in stderr retries the failed command up to 3
   total attempts with ~150ms synchronous sleep.
7. `tryMarkStepCommitted(key): boolean` (new in `hook-state-tracking.ts`,
   re-exported from `hook-state.ts`) returns false when the key is already in
   `step_commits: string[]`, else appends in one `mutateHookStateStrict` call
   and returns true. `step_commits` is added to `HookStateData` and to
   `preserveStrictOwnedState` following the existing per-field block pattern.
8. `git-ops.ts` additions only: `gitStatusPorcelain(paths): GitResult<string[]>`,
   `gitCommitOnly(message, paths): GitResult<string>` (sha on success),
   optional `timeoutMs` on the internal runner defaulting to the current 30000
   with new callers passing 2000, and optional `exitCode?: number` on
   `GitResult` (populated from the spawn error `status`). All three never
   throw. No existing export is touched.

## 3. Read-first list

- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/hooks/AREA.md` (commands, test/sandbox rules).
- `.claude/hooks/infrastructure/git-ops.ts` (copy the `git()` execFileSync
  pattern; extend, do not rewrite).
- `.claude/workflow/scripts/git-executor.ts:34-49` (blocklist source to copy).
- `.claude/hooks/infrastructure/hook-state-core.ts:89-95,186-187,413-448`
  (field, state shape, preserve pattern).
- `.claude/hooks/infrastructure/hook-state-tracking.ts:1-60`
  (mutate pattern) and `hook-state.ts:65-111` (re-export block).
- `.claude/hooks/types/index.ts:219-245` (`ParsedHandoff`; `work` arrives via
  the `[key: string]: unknown` index signature, narrow it manually).
- `.claude/skills/_shared/scripts/batch-lane.ts:169-200` (handoff `work.items`
  entries carry `path` and `output_path` like `/.temp/.../out/file`).

## 4. Change list and needed interfaces

Owned paths (this unit only): `step-commit.ts` (new),
`git-ops.ts` (additive), `hook-state-core.ts` (add field + preserve block),
`hook-state-tracking.ts` (add function), `hook-state.ts` (add re-export).
Prerequisites: none. Downstream: U2 imports this unit's exports; keep the
plan's exact names and shapes.

Batch `work.items` entry shape (already live, do not change):
`{ unit_id, path: "/<outdir>/<file>", output_path: same, ... }`.

Sync sleep without new deps: `Atomics.wait(new Int32Array(
new SharedArrayBuffer(4)), 0, 0, 150)`.

## 5. Do-not, reasons and exceptions

- Do not delete files or exports. U3 owns all deletions; early removal breaks
  live importers. Exception: none.
- Do not shrink `git-config.ts`. It keeps working with `{enabled}` reads as
  is. Exception: none, U3 owns it.
- Do not touch `checksums.json`. B regenerates it last. Exception: none.
- Do not add tests. U4 owns `step-commit.test.ts`; verify with a throwaway
  `/tmp` script plus typecheck. Exception: none.
- Do not call `commitStepOutputs` from any hook. U2 owns call sites.
  Exception: none.
- Do not change scope or an interface on conflict; return a mismatch with
  evidence to B instead. Exception: a revised brief from B authorizing it.
- Restated: additive only, no deletions, no tests, no call sites, no
  checksums; mismatch with evidence rather than scope drift, unless B revises
  this brief.

## 6. Ordered steps

1. `git-ops.ts` (AC8): add `exitCode?` to `GitResult`, `timeoutMs` param,
   `gitStatusPorcelain`, `gitCommitOnly`. Keep every existing line otherwise.
2. `hook-state-core.ts` + `hook-state-tracking.ts` + `hook-state.ts` (AC7):
   add `step_commits?: string[]`, preserve block, `tryMarkStepCommitted`,
   re-export. About 5 files, under 10 turns; beyond that return a mismatch,
   not a partial edit.
3. `step-commit.ts` (AC1-AC6): subject builder, blocklist, resolver, flow,
   lock retry, logging. Derive from AC5: no-changes and disabled paths return
   before any write.
4. Verify: `bun run hooks:typecheck` shows no error in touched files;
   throwaway `/tmp/step-smoke.ts` (deleted afterwards) exercises the builder,
   resolver (batch-shaped + dir-shaped + blocked handoffs), and the disabled
   no-op; then section 7 command.

## 7. Commands

Run from the worktree root only:

```sh
bun install
AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run hooks:parity && AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC8 hold, typecheck is clean for touched files, the smoke
output is pasted, and section 7 passes. Commit only the 5 owned paths.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
