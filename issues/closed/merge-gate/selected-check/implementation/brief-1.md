# Brief 1: selected-check selector changes

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selected-check-u1` (detached at leaf HEAD `5cb74c3c6`).

## 1. Goal

Implement plan decisions D2, D3, D4, D5 for leaf `selected-check` (merge-gate): make `bun run test:changed` select nothing on an empty or issues/-learnings-only diff, run `bun run framework:verify:core` when the selection equals every candidate, and print the selected scripts with the changed paths that caused them.

## 2. Numbered acceptance criteria

1. `selectScripts` drops changed paths under `issues/` and `learnings/` after normalization; an empty effective set returns `selected: []`.
2. Any effective changed path starting with no owned folder selects every candidate leaf (unchanged rule); matched-only paths select owning scripts plus `always` scripts (unchanged).
3. `runCli`: zero selection prints `test:changed: nothing selected`, exits 0; selection == all candidates prints a header plus the effective changed paths (each unowned path visible) and runs `bun run framework:verify:core` once, propagating its exit; partial selection prints header `running N of M leaf scripts` then one line per selected script `  <name> <- <path>[, <path>]` with `(always)` for always-scripts, then the existing sequential run.
4. Unowned registered leaf still fails before running, naming `test-changed-ownership.json`; error text unchanged.
5. New tests in `run-test-changed.test.ts` (fixture git repos under `os.tmpdir()`, real git/bun, existing `mkRepo`/`runSelector`/`fixtureScripts` helpers):
   a. Pure: `selectScripts(scripts, alwaysOwnership, [])` → `selected: []` (replaces the old expectation at ~:182 that empty set selects all).
   b. Real run: changes only under `issues/` and `learnings/` → exit 0, output `nothing selected`.
   c. Real run: `issues/` change + owned `.claude/skills/dev-cf-workers-deploy/` change → selects `test:suite-workers` + `test:scan-all`(always), not `test:suite-pages`; output names the owned changed path.
   d. Real run, select-all uses the alias: fixture where `framework:verify` reaches a leaf `test:all` that `framework:verify:core` does NOT reach (e.g. `framework:verify` sequential alias of `framework:verify:fast framework:verify:core test:all`); a shared-path change (`bun.lock`) must run `framework:verify:core` (visible `$ bun run framework:verify:core`) WITHOUT `test:all` executing. A sequential expansion would run `test:all` — this proves the alias path.
   e. Pure: real `package.json` scripts + real `test-changed-ownership.json` → `scriptOwnership` non-null for every `leafScriptNames` entry (no unowned candidate in the live repo).
6. Existing tests stay green: missing-base (:116), owned-folder (:143), dirty+untracked, shared-path, mixed, unowned-leaf failure, failing-scripts, leaf-set pure test.
7. Owned-folder CLI run with wall time: after code lands, run the selector once against a temp fixture clone of the worktree repo (`git clone --no-hardlinks` or `git worktree`-free copy + `bun install --frozen-lockfile` not needed — selector only needs git + the file) with one committed file under an owned folder (e.g. `.claude/skills/test-verify/`); record the command, output and wall-clock seconds for the report.

## 3. Read-first list

- `run-test-changed.ts` — `selectScripts` :91-121 (bug: `matched.size === 0` selects all), `runCli` :150-190, `changedPaths` :124, imports `reachableScriptNames` from `./contracts-verify`, `assert`/`defaultRoot`/`normalizeRepoPath` from `./shared-utils`.
- `run-test-changed.test.ts` — all helpers and existing cases; pattern to copy: the `fixtureScripts` + `mkRepo` + `runSelector` flow.
- `test-changed-ownership.json` — live ownership entries (edit ONLY if criterion 5e shows a real unowned script; then add the minimal entry and say so).
- `package.json` :11 (`test:changed`), :162-166 (`framework:verify:core` is `bun run --parallel --no-exit-on-error` + core leaves + rest aliases; `framework:verify` sequential fast+core; `framework:verify:fast` sequential).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/workflow/scripts/run-test-changed.ts`, `.claude/workflow/scripts/run-test-changed.test.ts`, and conditionally `test-changed-ownership.json`. Nothing else may change.

- `Selection` gains `causes: Record<string, string[]>`: for each selected script, effective changed paths starting with one of its folders; `[]` allowed (always scripts, select-all alias runs).
- `NON_CHANGE_PREFIXES`: `['issues/', 'learnings/']` module const; exclusion applied inside `selectScripts` on normalized paths so pure tests cover it.
- `runCli` select-all trigger: `selected.length === leafScriptNames(scripts).length` → `spawnSync('bun', ['run', 'framework:verify:core'], {cwd: options.repo, stdio: 'inherit'})`, `return run.status ?? 1`. Print before spawning: header + effective changed paths (include each unowned one) so the run names what caused it.
- `changedPaths()` untouched — exclusion lives in selection, keeping raw diff available.

## 5. Do-not, reasons and exceptions

- Do not edit `issues/config.yaml`, `package.json`, any `framework:verify*` script or files outside the owned three. Reasons: the config edit is a door step on main after siblings merge; verify scripts are owned by sibling leaves. Exception: none — a blocking need returns a mismatch.
- Do not change the unowned-leaf failure message or its exit code; callers/tests pin it. Exception: none.
- Do not weaken or delete an existing test; criterion 2's empty-set update is authorized by this brief (new behavior replaces the old select-all-on-empty). Exception: none.
- Do not run `bun run framework:verify:core` or `framework:verify` yourself — that is A's slow-run proof. Exception: none.
- Do not touch `.env`, `learnings/`, `issues/` artifacts. Exception: none.
- If the real-scripts check (5e) fails, return a mismatch naming the unowned script(s) instead of guessing an owner; the exception is adding the minimal `test-changed-ownership.json` entry when the owning folder is obvious from the script's command (auto-detected `.claude/skills/<name>/` or a real folder the script covers).

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` in the worktree (needed for `bun test` deps and typecheck).
2. Write/adjust tests (criteria 5a–5e + keep existing). Run `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` — new tests red.
3. Implement `NON_CHANGE_PREFIXES` + exclusion + `causes` in `selectScripts`; `runCli` three-branch print/run logic.
4. Re-run the test file until green.
5. `tsc --noEmit -p tsconfig.hooks.json` — zero new errors in owned files.
6. Criterion 7 owned-folder run; record wall time.
7. Commit ONE commit; message ends with the `Test-Change:` trailer block (see §8).
8. Fill §8 report and return.

Advisory size: ~2 files, under 40 turns.

## 7. Commands

Changed-test command (run with `AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188`):

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

plus `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` (note the `./` — bare paths are name filters) and `tsc --noEmit -p tsconfig.hooks.json`.

## 8. Done-when, evidence and report

All criteria green with pasted results; commit ID returned; the owned-folder run's command, output and wall time pasted; any `test-changed-ownership.json` edit justified with the unowned script names.

Commit trailer (final trailer block, mandatory — the commit changes an existing test file):

```
Test-Change: .claude/workflow/scripts/run-test-changed.test.ts added cases for empty/excluded selection, alias select-all, real-scripts ownership; updated empty-set expectation to nothing-selected per brief criterion 5a; no other existing expectation changed
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
