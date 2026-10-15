# Implementation report: test-changed-shared-files

## Changed files and reasons

- `.claude/workflow/scripts/run-test-changed.ts` — `PathMap`/`PackageDelta` types, `packageScriptsDelta` (D4), `selectionForChanges` (D3: skip/map/folder/checksums/package rules), `--paths` CLI (default `<repo>/.claude/workflow/scripts/test-changed-paths.json`), `git show $AKROGON_BASE:package.json` delta, docstring update.
- `.claude/workflow/scripts/test-changed-reads.ts` (new) — D2 resolver (`computeReadSets`), `loadPathMap`, `expectedPathMap`, `checkPathsFile`, CLI with `--repo/--ownership/--paths/--write`.
- `.claude/workflow/scripts/test-changed-paths.json` (new) — generated map (685 keys) + hand `skip` list (empty today).
- `.claude/workflow/scripts/test-changed-ownership.json` — 27 `always` leaves (repoAll readers proven by resolver).
- `package.json` — `test:changed-reads`, `test:changed-paths:write`, cheap membership.
- `.claude/workflow/scripts/run-test-changed.test.ts` — planned tests (committed at plan.synthesis) + A's pkgdel fixture correction.
- `.claude/hooks/tests/verify-aliases.test.ts` — frozen cheap baseline gains `test:changed-reads`.

## Workers (3+1, wave W1 + repair)

| Worker | Commit | Landed as | Report |
|--------|--------|-----------|--------|
| U1 resolver+check+data | `58e0efddd1` | `d52002dba` | resolver, 625-key map, 27 always leaves, check ok |
| U2 selector | `af7e2de9ad` | `cc0fcaf4a` | all rules; flagged pkgdel test defect (A-corrected) |
| U3 wiring | `429420e635` | `cd2cf9257` | 3 package.json edits |
| U4 resolver repair | `e9fa11b0a7` | `324840a51` | point-reads record exact paths; `.claude/` key 111→8; replay 11 select-alls |

Lane commits: `f137a72db` (repo-scoped default `--paths`, empty-reach delta fix), `4adf8093e` (test correction), `0a2058f33` (frozen baseline).

## Tests run and results

| Command | Commit | Result |
|---------|--------|--------|
| `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` | `0a2058f33` | 22 pass / 0 fail |
| `bun run test:changed-reads` | `0a2058f33` | `test:changed-reads: ok` |
| `bun run hooks:typecheck` | `0a2058f33` | clean |
| `akrogon run-check --name cheap` | `0a2058f33` | exit 0 (`test:changed-reads` inside composition, `ok`) |
| `akrogon run-check --name selftest` | `0a2058f33` | exit 0 — 3732 pass / 0 fail / 256 files / 86.28s |
| `akrogon run-check --name test_changed` | `cd2cf9257`+ | exit 0 — all 138 selected (unaccounted paths this leaf adds), `framework:verify:core` run passed (~280s) |

## Done-criterion → evidence

1. Skip-only → `always` only; leaf reading skip fails check — `skip-listed change alone selects only always owners`, `reference check fails when a leaf script reads a skip-listed path` (green).
2. Mapped file → listed + `always`; stale entry fails; unresolvable root widens — `mapped shared file...`, `stale shared-file entry`, `unresolvable path read counts under its resolvable root` (green).
3. Scripts edit → script+reachers+`always`; removed/non-scripts → all — `package.json scripts entry edit selects it, removed key selects all` (green after A's fixture correction).
4. `checksums.json` + hook file → hook selection; alone → all — `checksums.json with a hook file...` (green).
5. Reference check in `framework:verify:cheap`, stale fails — cheap-run output shows `test:changed-reads | test:changed-reads: ok` inside the sequential list; fixture stale-entry test green.
6. Frozen replay ≤13 select-all — `frozen ranges select all leaf scripts in at most 13 ranges` green: **11** select-all ranges.

## In-branch repairs during implement

- U2 mismatch: pkgdel fixture deleted a `verify:core`-referenced script → A corrected to `fast:leaf` (commit `4adf8093e`, `Test-Change` trailer).
- Selector: default `--paths` leaked the real repo map into fixtures; empty-reach script edits wrongly selected all (commit `f137a72db`).
- Resolver too wide: point fs calls recorded dir subtrees → `.claude/` key covered 111 leaves, replay 27/27 all (commit `324840a51`, worker U4).
- Frozen cheap baseline needed `test:changed-reads` (commit `0a2058f33`, `Test-Change` trailer).

## Known limitations

- Resolver is a heuristic scanner (regex, no AST): expression-bodied arrows, `cwd:` options and shell-string spawn args are approximated; param reads with no resolvable call site fall back to `repoAll` → `always` (27 leaves today).
- `computeReadSets` on the real repo takes ~14s inside `framework:verify:cheap`.
- The paths map keys every read-root; paths read only by `always` leaves need no key (they run anyway).
- Selector `--paths` default tolerates a missing file as empty map (keeps pre-existing fixture behavior).

## Unverified criteria

None. All six done-criteria have green proof above.

## Refresh record

Branch refreshed onto `origin/main` before units and after all commits landed; no conflicts, no movement (base stayed `92b9f3131`). Base: `92b9f313162b73f26b369313bebe09d8449ab2c9`; head: `0a2058f33`.

## check.fix — B F3 (plan correction + repair)

- Plan correction: `plan.md` D4 now specifies reverse reachability (edited key plus the scripts that reach it over `bun run` edges) with an executable check naming the caller fixture. The brief's "scripts that can reach it" means callers; `reachableScriptNames` walked callees.
- Reproduction: `157d5ffe1` — pkg test fixture amends its base so `test:suite-workers` runs `bun run test:suite-pages`; editing only `test:suite-pages` then must select the caller. Before: `running 2 of 3 leaf scripts` with `test:suite-workers` absent (exit 1 on the assertion). `Test-Change` trailer cites B F3.
- Fix: `d09a6f323` — `reacherScriptNames` (reverse `bun run` map, BFS) replaces forward reachability in `packageScriptsDelta`. After: `bun test` 25 pass / 0 fail / 140 assertions.
- Proofs at `d09a6f323`: `bun run test:changed-reads` → `ok`; `bun run hooks:typecheck` → clean; `cheap` exit 0; `selftest` exit 0 (3732 pass / 0 fail / 256 files / 83.57s); `test_changed` exit 0 (all leaves selected; `framework:verify:core` green, 237s).
- Handoff: prior reviewed base `92b9f313162b73f26b369313bebe09d8449ab2c9`, prior reviewed head `0a2058f338decebe8863e578fd9d722aa5da78bb`; handed-off base unchanged, handed-off head `d09a6f323`. Branch was not refreshed (base unchanged since implement).
