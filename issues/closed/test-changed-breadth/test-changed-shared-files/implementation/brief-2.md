# Brief U2: selector extension (test-changed-shared-files)

## 1. Goal

Extend `.claude/workflow/scripts/run-test-changed.ts` so changed paths are accounted for by the path map and package.json script-delta rules. Plan decisions D3, D4.

## 2. Numbered acceptance criteria

AC1. New exports: `interface PathMap { skip: string[]; map: Record<string,string[]> }` (declared in this file), `packageScriptsDelta(before, after, topKeysChanged): { selectAll: boolean; names: string[] }`, `selectionForChanges(scripts, ownership, pathMap, changed, pkg): Selection`.
AC2. Per changed path (after existing `issues/`/`learnings/` filtering): hit under a `skip` key contributes `[]`; hit under a `map` key unions that entry's leaves; ownership-folder matches still union in; `.claude/hooks/checksums.json` selects all only when no other `.claude/hooks/**` path changed; `package.json` applies the script-delta rule; any path with no matching key/folder selects all. A non-empty accounted selection always adds `always` owners.
AC3. `package.json` delta: changed top-level key outside `scripts`, or a removed/renamed scripts key → `selectAll`; edited or added key `k` → `reachableScriptNames(scripts, k) ∩ leaves` unioned across keys (a leaf `k` selects itself).
AC4. CLI: new `--paths <file>` option defaulting to `test-changed-paths.json` beside the script; `package.json` old content via `git show $AKROGON_BASE:package.json`, new via the worktree file; unchanged run output behavior (subset → `bun run --sequential --no-exit-on-error`, select-all → `framework:verify:core`).
AC5. Your tests in `run-test-changed.test.ts` pass in this worktree: `skip-listed change alone selects only always owners`, `mapped shared file selects its scripts plus always owners`, `package.json scripts entry edit selects it, removed key selects all`, `checksums.json with a hook file selects the hook file selection, alone selects all`. Tests needing `test-changed-reads.ts`/`package.json` wiring (skip-violation, stale-entry, unresolvable-root, cheap membership, replay) stay red — U1/U3 own them; do not touch.
AC6. All 13 pre-existing tests still pass — no regression to folder/always/NON_CHANGE semantics.

## 3. Read-first list

- `.claude/workflow/scripts/run-test-changed.ts` — the file you edit: `selectScripts`, `changedPaths`, `parseArgs`, `runCli`, `Selection` type.
- `.claude/workflow/scripts/run-test-changed.test.ts` — new describe block at ~line 280+; `mkRepo2`/`runSelector2` pass `--paths` to the CLI.
- `.claude/workflow/scripts/contracts-verify.ts` — `reachableScriptNames` (reuse via existing import).
- `.claude/workflow/scripts/shared-utils.ts` — `assert`, `defaultRoot`, `normalizeRepoPath`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Own: `.claude/workflow/scripts/run-test-changed.ts` only.

- `packageScriptsDelta(before: Record<string,string>, after: Record<string,string>, topKeysChanged: boolean): { selectAll: boolean; names: string[] }` — D4; `topKeysChanged` is computed by the caller (non-scripts keys differ).
- `selectionForChanges(scripts, ownership, pathMap, changed, pkg)` — pure selection: normalize changed paths, filter NON_CHANGE_PREFIXES, then per path apply skip/map/folder/special rules; `pkg.selectAll` or `pkg.names` merged for a changed `package.json`; checksums rule; unaccounted → all.
- Keep `selectScripts` exported (existing tests import it); `selectionForChanges` may wrap or supersede it internally — existing tests must still pass.
- `causes` in `Selection` gains map/package/checksum causes alongside folder causes so CLI output still explains selections.
- Docstring: update the header comment to describe skip/map/package/checksums rules (the plan's doc checklist names it).

## 5. Do-not, reasons and exceptions

- Do not edit `run-test-changed.test.ts`, `test-changed-reads.ts`, `test-changed-paths.json`, `test-changed-ownership.json`, `package.json`, or anything outside your owned file — other units own them; no exceptions, return a mismatch instead.
- Do not import from `test-changed-reads` — U1 owns it and lands in parallel; declare `PathMap` locally (structural shape only).
- Do not write or edit tests — red or wrong planned tests are a mismatch to A.
- Keep backward CLI behavior when `--paths` absent and the default file missing: fail with a clear message naming the file (the real repo will ship one).
- Return a mismatch with evidence instead of changing scope/interface; exception: revised brief from A. Restated: single owned file, no test edits, no cross-file imports — all return mismatch to A rather than deviation.

## 6. Ordered steps

1. Read listed files; add `PathMap`, `packageScriptsDelta`, `selectionForChanges`, `--paths` parsing, checksums/package rules into `selectScripts`/CLI. (AC1–AC4)
2. `bun install --frozen-lockfile --backend=copyfile`, then run the changed-test command; green = your AC5 tests + all 13 old tests. (AC5, AC6)
3. Update the file docstring. Commit only `run-test-changed.ts`.

Size: 1 file, under ~25 turns.

## 7. Commands

Changed-test command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && bun test ./.claude/workflow/scripts/run-test-changed.test.ts` with `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
