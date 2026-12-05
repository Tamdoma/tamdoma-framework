# Fork notes: lane-shape (slot C)

## Q1: Change `verify-lane-split` and `verify-collapse` for V3?

**(1) Pick: (a) Supersede both under fresh slugs.** Both are unstarted (`plan.synthesis`) and `verify-lane-split` is stopped, so superseding costs zero rework. `verify-collapse`'s single serial group and coarse roots merge unrelated V3 cache keys, while `verify-lane-split`'s `design.md` still cites the removed `akrogon-review 2a` trial and risks a combined serial lane collapse must re-split. **Cost:** Minor bookkeeping (retire old slugs, redirect `blocked-by` and `verify-input-cache` links, write two briefs).

**(2) Rejected:** **(b) Keep both, re-split in V3** doubles churn on `package.json`, `rerun-named-failures.ts`, and wiring checks. **(c) Supersede only `verify-collapse`** leaves `hooks:selftest` unsplit (24–40% of test-seconds, 0% skip on 397/398 lands) and leaves `verify-lane-split`'s stale trial/single-serial ambiguity.

**(3) Evidence:** `verify-lane-split`/`verify-collapse` `brief.md`, `design.md` (`## Leaf architecture`), `state.yaml`; `verify-input-cache/slots/to-framework-door.md`; `verify-fixture-builds/slots/map-merged.md` (`## V3` K1, `## Leaves proposed`); `package.json`; `run-verify-stages.ts` `lanePlanFor`.

**(4) Pitfalls & removals:**
- **Serial overlap (`flaky 1a`) vs V3 keys:** Parallel area serial lanes violate `flaky 1a`; one `bun test` merges cache keys. **Remover:** Give each area a named `package.json` serial script (`serial:emdash`, `serial:satellite-network`, `serial:site-build`, ...) chained in one `bun run --sequential --no-exit-on-error` runner (`framework:verify:serial`)—either as a top-level stage of `framework:verify` (already parsed by `lanePlanFor`) or expanded one level by V3 inside `:core`.
- **`rerun-named-failures.ts` & `release-build.ts`:** Keep every new script reachable from `framework:verify` with `./` paths so `framework:rerun` resolves failures, and keep `test:stop-census` direct in `:cheap` for `dropScoreboardRefs`.

**(5) Missing questions:**
- `verify-collapse` also puts **surviving custom runners in "one list"** (another merged V3 key)—group custom runners by area too?
- Should `framework:verify:serial` be a top-level stage of `framework:verify` (`lanePlanFor`-native) or a `--sequential` member of `:core` (overlaps fast roots)?
- Benchmark the new lane-split leaf under the live V1 `CPUQuota=1600%`?

## Q2: Who owns the `hooks:selftest` split?

**(1) Pick: The new collapse leaf.** Today `.claude/hooks/tests/` holds 412 files: direct-text scans find 110 apparent pure-hook files, but **transitive local-import closure finds only 40** (70 import `.claude/hooks/` helpers reading `.claude/skills/`, `.claude/workflow/`, `shared/`, or `package.json`). Splitting after all hook trims land avoids merge conflicts and classifies only survivors once. **Cost:** `hooks:selftest` stays whole during `test-trim` (fine because V3 starts after collapse).

**(2) Rejected:** **New lane-split leaf** runs immediately (`blocked-by: []`) alongside `hook-cli-trim-area`, `hook-lane-trim-area`, and `hook-guard-test-audit`, causing file-move/ignore-list churn (`wiring 1a` lesson). **Hook trim-area leaves** each see only one slice of `.claude/hooks/tests/`, avoid shared `package.json` edits, and face `verify-aliases.test.ts` pins.

**(3) Evidence:** `state.yaml` of `verify-lane-split`, `hook-cli-trim-area`, `hook-lane-trim-area`, `hook-guard-test-audit`; `verify-collapse/design.md`; transitive closure scan of `.claude/hooks/tests/` (412 total, 110 direct-pure, 40 transitive-pure).

**(4) Pitfalls & removals:**
- **Static direct-file scan misses transitive helpers/dynamic reads:** **Remover:** Script-classify via TS AST transitive local-import closure + outside-path/spawn scan, **proven objectively** by running the pure-hook lane once in `bwrap` (installed) or a scratch tree omitting `.claude/skills/`, `.claude/workflow/`, `.claude/workspaces/`, `integrations/`, and `shared/`; failures move to cross-area, and `cheap`'s wiring check enforces purity.
- **Callers expecting `hooks:selftest` (`hooks:verify:core`):** Keep `hooks:selftest` as a sequential alias over both split scripts (or update callers).

**(5) Missing question:** Set a minimum pure-hook time floor so collapse skips splitting if post-trim pure-hook runtime is trivial?

## Superseding done-criteria deltas

- **New lane-split leaf:** **Add** separate named serial scripts per area (`emdash`, `satellite-network`) inside one `--sequential --no-exit-on-error` group, benchmarked under V1 quota; **drop** combined cross-area serial lane and `design.md`'s removed `akrogon-review 2a` shadow trial.
- **New collapse leaf:** **Add** area-grouped `bun test` roots, area-partitioned custom runners, area-separate serial scripts in one `--sequential` runner, script-classified + isolation-proven `hooks:selftest` split (guarded by `cheap`), and updated `blocked-by`/`consumes` for the new lane-split slug; **drop** "a few folder roots", single serial group, and single custom-runner list.
