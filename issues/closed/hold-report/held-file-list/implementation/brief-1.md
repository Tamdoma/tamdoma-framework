# Brief U1: held-list core — state field, writers, reader, command

Worktree: `/home/ivan/.akrogon/worktrees/framework/held-file-list-u1` (detached at leaf HEAD). Commit your chunk there; return the commit ID.

## 1. Goal

Implement the held-list core of plan.md for leaf `held-file-list`: decisions D1, D2, D4, D6 and the `printHolds` removal from D8. Hook state gains `held_files`, a strict-owned top-level map of normalized path → `HeldFileEntry`. One pure transform writes it; `commitStepOutputs` feeds it on every exit; one pruning reader computes the live list and a runnable script prints it.

## 2. Acceptance criteria

The planned tests in `.claude/hooks/tests/held-files.test.ts` are the contract. You write and edit no test. Of the 10 tests, yours are:

- `C1: every hold reason class lands in the held list; what commits is unchanged`
- `C1: an unproven-root enumeration failure lists the root as a failed-enumeration fact`
- `C1: a git failure mid-commit still lists the computed holds`
- `C3: a stale snapshot write racing a hold write keeps the entry`
- `C4: the reader prunes by git liveness, keeps open holds, shows missing once`
- `C6: the reader command prints the live list and prunes it; empty prints nothing`

These six pass after your change. The four others (`C2` sweep tests, `C5` disabled sweep half, `C6` notice drain) depend on the next unit's code that does not exist yet — their staying red is expected, not a mismatch. If any of your six stays red once you believe the code is correct, return a mismatch naming the test and the expected-vs-actual, never edit the test.

## 3. Read-first list

- `.claude/hooks/infrastructure/step-commit.ts` — `commitStepOutputs` body (lines ~355–500), `pushHold`, `printHolds`, `failure()`. Transform and reader live here.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData`, `preserveStrictOwnedState` (~line 946; copy the `step_commits`-style clause shape: copy when defined, delete when absent), `mutateHookStateStrict`, `readHookState`.
- `.claude/hooks/infrastructure/git-ops.ts` — `GitResult`, `gitStatusPorcelain`, `gitRun` (untrimmed) for the new helper.
- `.claude/hooks/infrastructure/step-baseline.ts` — `normalizeDeclared`, `literal`, `isBlocklisted`, `isUnderRoots`.
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-exports; add `readLiveHeldFiles`.
- `.claude/hooks/infrastructure/paths.ts` — `normalizeRepoRelative`; `resolveRepoPathField`/`repoRoot` are re-exported from `skills/_shared/libraries/repo-paths`.
- `.claude/hooks/tests/held-files.test.ts` — the exact assertions.
- Existing pattern to copy for the script: any `.claude/hooks/scripts/*.ts` reader-style entrypoint (main-guarded, exits 0).
- `.claude/hooks/userprompt/userprompt-controls.ts` — only to see that `takeCompletionNotices` is a facade member (do not touch it; next unit does).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- `hook-state-core.ts`: `interface HeldFileEntry { kind: 'file' | 'root'; reason: string; step: string; skill: string; commit_key: string; held_at: number; missing_at?: number }`; `HookStateData.held_files?: Record<string, HeldFileEntry>`; one `preserveStrictOwnedState` clause (copy when defined, delete when absent).
- `step-commit.ts`:
  - `HeldEntryInput = { path: string; kind: 'file' | 'root'; reason: string; step: string; skill: string; commit_key: string }`.
  - `export function applyHeldFiles(state: HookStateData, entries: HeldEntryInput[], replace: boolean): void` — pure. Normalizes each `path` (`normalizeRepoRelative`, drop empty/`isBlocklisted`), creates `state.held_files` lazily, never deletes entries. New path: insert with `held_at` stamped by the caller wrapper. Existing path: `replace === true` rewrites reason/step/skill/commit_key and keeps the original `held_at`; `replace === false` skips.
  - `function recordHeldFiles(args: { step: string; skill: string; commitKey: string; holds: StepCommitHold[]; unprovenRoots: { roots: string[]; reason: string }[] }): void` — wraps `mutateHookStateStrict`, calls `applyHeldFiles(state, entries, true)`. `holds` map to `kind:'file'` entries; `unprovenRoots` roots map to `kind:'root'` entries with the caller's reason string as-is.
  - `commitStepOutputs`: move the `!loadGitConfig().enabled` early return above `try` (early return must not reach the finally). Hoist `holds`/`heldPaths` and the collected normalized unproven roots out of `try` (declare before, populate inside; a new `pendingRoots` array). Wrap the existing body in `try { ... } finally { if (holds.length || pendingRoots.length) try { recordHeldFiles(...) } catch (e) { console.error(warn) } }`. On the unproven-root `gitStatusPorcelain` failure path, push that root into `pendingRoots` with reason `<caller reason>; enumeration failed: <git error>` before returning (so the finally still records it). Delete `printHolds` and its call sites. Every return path (`disabled` excepted — above try; `duplicate`, `nothing-changed`, `held`, `committed`, `git-failure`, outer catch) leaves the computed facts.
  - `export function readLiveHeldFiles(): { entries: HeldFileEntry[]; lines: string[] }` — snapshot `held_files` from `readHookState(true)`; empty → `{ entries: [], lines: [] }`. Outside any lock run the two git calls: `gitStatusPorcelain` over all entry paths (literal pathspecs) and `gitLsFilesTracked` over the same. Verdicts per entry, then apply drops/marks in one `mutateHookStateStrict` guarded on entry identity (skip the mutation if the stored entry's reason/commit_key/held_at changed). File: exists && tracked && no porcelain line → drop; !exists && not tracked && no porcelain line → mark `missing_at` on first read (line carries ` (missing)`), drop on next read; else keep. Root (`kind:'root'`): !exists → missing-once; exists && no porcelain path under it → drop; else keep. `exists` = `fs.existsSync(resolveRepoPathField('/' + path))` or equivalent; porcelain "under a root" = path === root or startsWith(root + '/'). Git failure on either call → keep all entries unpruned, still returned. Return lines only for kept entries: `held: <reason> — <path> (step <step>, skill <skill>, commit <key>)` plus ` (missing)` when `missing_at` set.
  - `export` `readLiveHeldFiles` through `hook-state.ts`.
- `git-ops.ts`: `export function gitLsFilesTracked(pathspecs: string[]): GitResult<string[]>` — one `git ls-files -- <paths>` call (2s timeout like `gitStatusPorcelain`), returns trimmed non-empty lines.
- `.claude/hooks/scripts/held-files.ts` (new): prints `readLiveHeldFiles().lines` to stdout, nothing when empty, exit 0. The test spawns it as `bun <abs path>` with cwd = a temp repo and `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` env pointing at it — resolve through the same `paths` machinery other scripts use, never process.cwd().

What commits, what holds, the outcomes, `tryMarkStepCommitted`, `[step-commit]` stderr lines other than the `held:` ones (keep `committed`, `already committed`, `nothing changed`, git-failure logs) — all unchanged.

## 5. Do-not, reasons and exceptions

- Do not change `commitStepOutputs`' signature, outcomes, hold computation, candidate/remainder logic, or the commit itself — the tests pin them; exception: a revised brief.
- Do not touch `hook-state-checkpoint.ts`, `hook-state-tracking.ts`, `advance-phase.ts`, `userprompt-controls.ts`, any test file, or any doc — next units own them; exception: a revised brief.
- Do not add a `tryMarkStepCommitted`-style mark or prune `held_files` in the writer — deletion is reader-only (test C1 checks siblings survive); exception: none, it breaks C1/C3.
- Do not run git inside `mutateHookStateStrict` — lock held; exception: none.
- Do not write or edit tests — a red or wrong planned test returns as a mismatch.
- A planned test that is wrong or stays red once your code is correct: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons restated: correctness of every exit's write is the leaf's core; lock-free git is the deadlock guard; scope limits keep the next wave's files untouched. The only exception to any rule here is a revised brief from A.

## 6. Ordered steps

Advisory: about 5 files, under 20 turns.

1. `hook-state-core.ts`: `HeldFileEntry`, `HookStateData.held_files`, preserve clause (C3).
2. `git-ops.ts`: `gitLsFilesTracked` (C4).
3. `step-commit.ts`: `applyHeldFiles`, `recordHeldFiles`; hoist + `finally` write in `commitStepOutputs`; enumeration-failure root entry; delete `printHolds` (C1, C3).
4. `step-commit.ts`: `readLiveHeldFiles` (C4); export through `hook-state.ts`.
5. `held-files.ts` script (C6 reader test).
6. `bun install` (flock) then run the commands below; iterate until your six tests pass.

## 7. Commands

Run only these (through `akrogon run-check --name u1-<label> -- <cmd>`):

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once, before tests)
- `bun test ./.claude/hooks/tests/held-files.test.ts -t "C1"`
- `bun test ./.claude/hooks/tests/held-files.test.ts -t "C3"`
- `bun test ./.claude/hooks/tests/held-files.test.ts -t "C4"`
- `bun test ./.claude/hooks/tests/held-files.test.ts -t "reader command"`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Six named tests green, typecheck clean, your commit on the worktree branch. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
