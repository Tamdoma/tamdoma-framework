# Sub-brief F1: sweep roots derive from the handoff's declared outputs, not only baseline item paths

## 1. Goal

`closingRecordRoots` in `.claude/hooks/infrastructure/hook-state-checkpoint.ts`
(currently ~line 1051) returns `record.baseline?.roots ?? resolveStepOutputs(handoff)`.
`captureStepBaseline` builds `baseline.roots` from `resolveStepOutputs`, which
returns `work.items[].output_path|path` whenever items exist, ignoring
`outputs.deliverable_dir`. A batch handoff declaring both sweeps only the item
files and leaves the declared directory dirty at close.

## 2. Repo / worktree

Worktree: `/home/ivan/.akrogon/worktrees/framework/phase-close-commit-u5`
(detached HEAD `f81db8eb95`). Edit only this worktree. Install deps before
tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 3. Contract

Review finding F1 (leaf `review-B.md`): sweep roots must cover the declared
directory. The declared root contract is `outputs.deliverable_dir` when
present; otherwise item paths (records without `deliverable_dir` keep the
current behavior). Handoffs in `.claude/hooks/tests/phase-close-commit.test.ts`
`makeHandoff` show the shapes. `ParsedHandoff` lives in `.claude/hooks/types/index.ts`.

## 4. Change

In `closingRecordRoots`, when `handoff.outputs.deliverable_dir` is a non-empty
string, derive the record's roots from it (plus `resolveStepOutputs(handoff)`
so item-only shape coverage is unchanged — i.e. union the declared dir with
the current `record.baseline?.roots ?? resolveStepOutputs(handoff)` result is
NOT wanted; the wanted union is: `deliverable_dir` (when declared) UNION the
existing expression result). Reason: the existing expression already returns
item paths or the dir, so unioning the dir covers the batch case and is a
no-op elsewhere. Keep the function pure; `normalizeDeclared` upstream handles
filtering. Keep `deliverable_dir` normalized via `normalizeRepoRelative`
before pushing (it is run through `normalizeDeclared` by the callers anyway —
follow the existing style).

## 5. Forbidden

- Write or edit no test file.
- Do not touch `resolveStepOutputs`, `captureStepBaseline`, or step-commit
  machinery — the step-commit candidacy semantics stay.
- No changes outside `hook-state-checkpoint.ts`.
- No git mutations inside `withProgression` callbacks (none exist here).

## 6. Verify

Run only this, from the worktree root:

`bun test --isolate --timeout=30000 -t "R6" ./.claude/hooks/tests/phase-close-commit.test.ts`

R6 must pass (it is red now: `out-batch/notes.md` stays `??`). Also run the
full file to catch regressions:

`bun test --isolate --timeout=30000 ./.claude/hooks/tests/phase-close-commit.test.ts`

All tests must pass. Then run `bun run hooks:typecheck` — must be clean.

## 7. Commit

One commit, conventional style: `fix(phase-close): sweep the declared
deliverable_dir at close, not only baseline item roots`. Commit only
`hook-state-checkpoint.ts`.

## 8. Report

Return: commit sha, files changed, both test-run results (pass/fail counts),
any deviation from this brief.
