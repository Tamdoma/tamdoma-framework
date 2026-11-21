# Plan: updater-history-walk

Scope: rewrite `readShippedTuples` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` as a fixed-count, chunked git read; drop the file-local 600000 ms spawn bound in `project-wrangler.fixtures.ts`. No package.json, no other timeout overrides, no doc changes.

## Read-first

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (runner; `readShippedTuples` at ~573, `gitTry`/`GIT_MAX_BUFFER` at ~23/67, caller `runUpdateWithGenesis` at ~756, tuple consumers at ~381/417-427/836-866)
- `.claude/skills/admin-factory-update/scripts/root-files.ts` (only sibling import; node builtins only — the copy-alone contract)
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`git`/`gitTry`, `spawnRunner`, `SPAWN_TIMEOUT_MS=120000`, `WORKTREE_ROOT`, `publishFixtureRelease`)
- `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` (OLD_BASE genesis consumer; file-local `SPAWN_TIMEOUT_MS=600000`)
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` (globs `*.fixtures.ts` at load; new files join `test:factory-update` automatically)
- `.claude/skills/admin-factory-update/test/run-with-genesis.ts` (test entry; untouched — signature stays sync)
- `learnings/LESSONS.md` (checked; relevant: 2026-09-13 `bun test <path>` needs `./`, 2026-10-24 Test-Change trailer single lines, 2026-11-18 publishRelease reads refs/heads/main)
- `issues/chart/suite-regrowth/forks/suite-cuts.md` (binding Q1/Q5/Q6 decisions, recorded in design.md)

## Decisions

- D1: Fixed-count one-pass read. `readShippedTuples` keeps its sync signature and early `paths.size === 0` return, keeps the shallow check and `fetch --unshallow` verbatim, then runs four git processes total: `rev-parse --is-shallow-repository` (existing), `rev-list --first-parent <incoming>` (chain membership), `ls-tree -r -z <genesis>` (seed set), `log -m --first-parent --raw --no-renames --no-abbrev -z --format=%H <genesis>..<incoming>` (post-genesis changes). Verified live: `-m --first-parent` emits exactly one diff block per commit — the first-parent diff — as `SHA\0` followed by `(:<old> <new> <oldsha> <newsha> <status>\0<path>\0)*`; identical to `--diff-merges=first-parent` output.
- D2: Chunked output reads. New helper inside `run-factory-update.ts` runs git via `spawnSync` with stdout redirected to a temp file (`stdio: ["ignore", fd, "pipe"]`), so no git output ever passes `execFileSync`'s `GIT_MAX_BUFFER`. The file is parsed by repeated fixed-size `readSync` calls (`HISTORY_CHUNK_BYTES = 512 * 1024`, exported — the parity fixture sizes its multi-chunk premise against the real value) feeding a record-at-a-time NUL parser that carries partial records across chunks. Used uniformly for `rev-list`, `ls-tree` and `log` outputs; `gitTry` keeps the buffer for every other small call.
- D3: Fold is a union, matching the old reader exactly: genesis `ls-tree` set plus every `A`/`M`/`T` record's `<path>\0<newmode>\0<newsha>` tuple and every `D` record's `<path>` deletion, all filtered to `paths`. `--no-renames` means no `R`/`C` records; `T` (typechange) folded as `M`. Set semantics make commit order irrelevant.
- D4: Chain membership is first-parent, not any-ancestry: `rev-list --first-parent <incoming>` must contain `genesis` (covers `incoming == genesis`). `merge-base --is-ancestor` is rejected — it passes a genesis reachable only through a second parent.
- D5: Messages. Failed read step: `Failed to read release history at <genesis>: <git stderr slice>` — used for `ls-tree`, `rev-list` and `log` failures, exit 1 via `failBoth`. Off-chain: `Genesis <genesis> is not on the first-parent release chain of <incoming>`. Shallow-unshallow message kept verbatim. The per-commit walk messages ("Missing object", "Cannot read commit", "Release history ended") go; no fixture asserts them (design Messages).
- D6: No `-- <paths>` limiting (design open question): `wanted` filtering stays in the parser as today, so argv stays a fixed flag set; a markerless `wanted` near the whole tree adds no argument bloat. The `--format=%H`/`-z`/`--raw` combination has no pathspec risk because there are no `--` args at all.
- D7: Equivalence test materializes the base reader: `$AKROGON_BASE` (40-hex) else `git merge-base HEAD main`, `git ls-tree`/`git show` the base `scripts/` into temp, spawn a probe importing its `readShippedTuples` (design open question). `import.meta.main` makes import safe; the probe runs with cwd = the synthetic repo because `gitTry` uses `process.cwd()`.
- D8: Own tests are four new `*.fixtures.ts` files (they join `test:factory-update` for free) plus shared `history-read-harness.ts`: synthetic repos (`git init -qb main`), a PATH git shim that appends one line per spawn to `$GIT_COUNT_LOG` for the process count, and a spawned `bun probe.ts` that imports a given module path and prints sorted tuples (keeps `failBoth`'s `process.exit` contained).
- D9: `project-wrangler.fixtures.ts` drops `const SPAWN_TIMEOUT_MS = 600000` and imports the value from `fixture-harness.ts`, which exports its existing 120000 constant. `bun-pin-drop.fixtures.ts` (different genesis, install-dominated spawns) and `replay-consumer.ts` (`replay:` script, outside `test:factory-update`) keep their overrides — outside the brief's "old-genesis consumer fixture".
- D10: Sync signature kept; `test/run-with-genesis.ts` unchanged (design's conditional owned file not needed).
- D11: No doc affected. `SKILL.md` documents flags and update semantics only; the history-read mechanism has no prose contract, and no other doc names it.

## File/criterion checklist (implementation units)

Serial-solo: a single unit owns every product edit (all inside `scripts/run-factory-update.ts` + `test/` fixture changes already committed at plan). Every wave holds one unit, so implement-issue's rule has A implement it, no workers.

- U1: `scripts/run-factory-update.ts` — chunked `gitStdoutToFile` helper + `HISTORY_CHUNK_BYTES` export; `readShippedTuples` per D1-D6; caller untouched. Owns `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`. Test files already land in the plan-phase commit (listed below); U1 needs no other unit.

Test-side files committed before product code (this pass): `test/history-read-harness.ts`, `test/history-read-count.fixtures.ts`, `test/history-read-parity.fixtures.ts`, `test/history-read-refusals.fixtures.ts`, `test/history-read-alone.fixtures.ts` (new); `test/fixture-harness.ts` (export `SPAWN_TIMEOUT_MS`), `test/project-wrangler.fixtures.ts` (import it) (changed).

Docs affected: none (D11).

## Verification per criterion

C1 — fixed git process count. Boundary: spawned probe running `readShippedTuples` under a PATH git shim. Before: per-commit reader (small=8, large=18 processes). After: identical count on 4-commit vs 9-commit chains. Catches: any per-commit git call returning to the read path. Command: `bun .claude/skills/admin-factory-update/test/history-read-count.fixtures.ts`. Size: seconds. Rerun: any change to `readShippedTuples`, the chunked reader, or the harness/probe.
Condition trace: D1/D2 could reintroduce a git spawn inside the fold loop or parser — the count case fails on it (red shown). Parser and fold read only the temp file — no spawn site exists inside loops.

C2 — same tuple set. Boundary: same probe, base reader materialized from `$AKROGON_BASE`/`merge-base`. Before: identical sets (old vs old). After: identical sets on a two-release merge history, plus `bun run test:factory-update` green with unchanged fixtures. Catches: union-fold misses (dropped paths, second-parent leakage, mode/sha field mixups). Commands: `bun .claude/skills/admin-factory-update/test/history-read-parity.fixtures.ts` and `bun run test:factory-update`. Size: seconds / ~2 min after. Rerun: reader or parser changes; suite rerun on any updater change.
Condition trace: D3 could drop `D` records or leak second-parent diffs — the merge-history parity case fails on it (red shown via a dropped-path break). Ordering: set equality makes order unobservable. `wanted` filtering is identical on both sides.

C3 — full set over multi-chunk output. Boundary: same probe on a 9000-record first commit; output ~2.7 MB over 512 KiB chunks, records 302 bytes starting at byte 42 so no chunk boundary can sit on a record edge (split guaranteed by construction, asserted). Catches: buffered-read caps and record-boundary assumptions in the chunk parser. Command: same parity fixture (chunked block). Size: ~30 s (fixture build dominates). Rerun: chunk-reader or parser changes.
Condition trace: D2 could rejoin records only at NUL boundaries assuming alignment, or read the whole file at once — the straddle premise plus the GIT_MAX_BUFFER break red covers both (red shown: buffered read fails `Missing object` on this fixture).

C4 — refusal messages. Boundary: probe exit code and output. Before: exit 1 but "Release history ended at <cur> before reaching genesis <g>" (no git stderr, no incoming name). After: failed read names genesis + git stderr; off-chain names incoming + genesis. Shallow refusal unchanged (suite fixtures). Command: `bun .claude/skills/admin-factory-update/test/history-read-refusals.fixtures.ts` and `bun run test:factory-update`. Size: seconds. Rerun: readStep/message changes.
Condition trace: D5 could name the wrong value (cur vs genesis vs incoming) or drop stderr — the two cases pin each name independently (both red naturally on current code).

C5 — scripts/-only copy. Boundary: `cpSync` of `scripts/` into empty temp, probe against the copy. Before: already self-contained. After: unchanged. Catches: any import escaping `scripts/` (the release-runner copy contract). Command: `bun .claude/skills/admin-factory-update/test/history-read-alone.fixtures.ts`. Size: seconds. Rerun: any import change in the runner.
Condition trace: D2's helper lives in the same file; a break importing `../test/fixture-harness` shows the fixture red (`Cannot find module` from the copied path).

C6 — old-genesis case under 120 s. Boundary: `project-wrangler.fixtures.ts` run. Before: ~490 s, needed the file-local 600000 bound. After: history read ~0.3 s, harness 120000 bound applies. Command: `bun .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` (and inside the suite). Size: ~2-3 min after. Rerun: reader or fixture changes.
Condition trace: D9 only removes a bound; the fixture's own assertions are unchanged. Red shown against the fault it guards: the same fixture under 120000 ms times out on the per-commit reader.

C7 — suite time drop. Boundary: `bun run test:factory-update` solo in this worktree, before vs after, each with host load recorded. Before: run `factory-update-baseline` (run c81ad22a, in progress at plan time, load 25.28/32.14/30.53 at start). After: implementation report records the same command and load. Command: `bun run test:factory-update`. Size: ~9 min before, ~2 min after. Rerun: once per side in the leaf worktree.

## Planned-test red evidence (plan-phase runs, all via `akrogon run-check`)

- count: exit 1 — `git process count differs by history length: small=8 large=18` (natural red on the per-commit reader). Log: `implementation/check-history-read-count-1795287434074-161945.log`.
- parity (merge equivalence): exit 1 — `tuple set differs from the base reader on a merge history` under a temporary break dropping `dropped*` paths (reverted); needed temporary `HISTORY_CHUNK_BYTES` export for import (reverted — implementation adds it permanently). Log: `implementation/check-history-read-parity-merge-1795287451096-226705.log`.
- parity (chunked): exit 1 — `new read failed on chunked history: Missing object reading release history at <sha>` under a temporary `GIT_MAX_BUFFER=2048` (reverted), proving a buffered read dies on this fixture's output. Log: `implementation/check-history-read-parity-chunked-1795287465181-241906.log`.
- refusals: exit 1 — `failed-read message carries no git stderr: Release history ended at <sha> before reaching genesis ffff…` (natural red; off-chain case also fails naming incoming, reached after). Log: `implementation/check-history-read-refusals-1795287442830-194091.log`.
- alone: exit 1 — `Cannot find module '../test/fixture-harness' from '<tmp>/alone/run-factory-update.ts'` under a temporary outside import (reverted). Log: `implementation/check-history-read-alone-1795287474141-252798.log`.
- project-wrangler under 120000 ms: exit 1 — `spawnSync bun ETIMEDOUT` at the `--genesis <OLD_BASE>` updater spawn, exactly the criterion-6 fault on the per-commit reader. Log: `implementation/check-project-wrangler-120s-1795287608065-254764.log`.

## Notes for review

- Brief/design agreement holds. Design open questions answered: no `-- <paths>` limiting (D6); base reader built by materializing `git show <base>:scripts/…` at `$AKROGON_BASE`/merge-base (D7).
- `HISTORY_CHUNK_BYTES` is exported (not env-tunable) solely so the parity fixture asserts its multi-chunk premise against the real read size; no GIT_MAX_BUFFER knob added, per design.
- `bun-pin-drop.fixtures.ts` keeps its 600000 ms bound: its consumer sits at a published release with `RELEASE_GENESIS` walk (~1 min scale), not the OLD_BASE full-history walk the brief names; replay-consumer.ts is outside `test:factory-update`. Flagged so B can check the scope call.
- Paid launches: none this pass; no grants consumed. Count lines: none.

## Baseline run records

- `factory-update-baseline` (criterion 7, before): run c81ad22a-158c-4812-8a43-ea3562f51151, exit 0 — `60 passed, 0 skipped, 0 failed`; launched 19:54:35, log written 20:04:11, ~9 min 46 s wall; host load 25.28/32.14/30.53 at start. Logs: `implementation/capture-factory-update-baseline-c81ad22a-158c-4812-8a43-ea3562f51151-{out,err}.log`. The after-run records the same command and load in the implementation report.
