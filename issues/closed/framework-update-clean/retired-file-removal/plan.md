# Plan: retired-file-removal

Debate off (`debate: "no"`); synthesized directly from brief and locked design. One idempotent rule removes a HEAD-tracked path that some published release shipped and the incoming release dropped, on every update, markerless or stamped.

## Read-first

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `planUpdate`, `ownedPaths`, `readShippedTuples`, `refuseWorktreeClashes`, `runUpdateWithGenesis` shipped block, `--check` preview, no-op exit.
- `.claude/skills/admin-factory-update/scripts/root-files.ts` — `SHARED_ROOT_PATHS` (the excluded set).
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `setupPair`, `runRunner`, `runRunnerWithGenesis`, `snapshotInventory`/`assertTreeUnchanged`, `assertCommitDelta`, `assertMarker`.
- `.claude/skills/admin-factory-update/test/release-publisher.ts` — release commits carry `[prevRelease, main]` parents; the first published release is the fixture-chain genesis.
- `.claude/skills/admin-factory-update/test/markerless-pre-adoption-untouched.fixtures.ts` — pins the defect; flips under `Test-Change:` citing #255.
- `.claude/skills/admin-factory-update/test/retirement.fixtures.ts` + `check-output.fixtures.ts` — existing semantics that must stay green (exact preview lines).
- `.claude/skills/admin-factory-update/test/run-with-genesis.ts` — genesis-injecting entry for fixture chains.
- `.claude/skills/admin-factory-update/SKILL.md` — documents `--check` output lines.
- `learnings/LESSONS.md` — read; no lesson changes this plan.

## Decisions

- D1 (scope of the walk, answers "one walk or two"): one call to `readShippedTuples` per update. Its `paths` argument is the union of the markerless overlap filter's differing paths (markerless runs only) and the retired candidates (all runs). When the union is empty the walk is skipped exactly as today, so stamped consumers with zero candidates never pay the walk.
- D2 (candidate set): `retiredCandidates(head, owned)` = `p` in `head.keys()` with `!owned.has(p)` and `!isProtected(p, SHARED_SET)`. Membership in `owned` already implies non-protected and non-incoming, so the head-set difference minus `isProtected` is the whole predicate. `isProtected` covers the marker, top-level `.spec`, top-level `issues`, and the six shared root files.
- D3 (owned-set truth): today `owned` contains every installed path still at HEAD (the `installed ∈ owned` rule produces the existing remove/local-edit/`--overwrite` behavior), so a retired-file candidate is exactly "outside `owned`". Criterion 6 is untouched by construction.
- D4 (plan shape): `planUpdate` gains `unresolvedRetired: string[]`, sorted. For each sorted candidate: `shipped.has(tupleOf(headEntry))` pushes `{ kind: "remove", path }`; no match pushes the path into `unresolvedRetired`. Unmatched candidates get no operation, no local edit, no refusal — kept regardless of dirty state, and `--overwrite` cannot remove them (no operation exists to overwrite).
- D5 (preview): `--check` prints `unresolved-retired: <path>` for each entry of `plan.unresolvedRetired`, after `local-edit:` lines and before `shared:` lines. `check-output.fixtures.ts` pins the surrounding order. Real runs print nothing for kept candidates.
- D6 (dirty): no change needed. `refuseWorktreeClashes` already refuses any `worktree.dirty` op path, so a dirty matched candidate stops the update with `refusal: <path> dirty` before the checkout. A dirty unmatched candidate has no op, so it is kept (per the 2026-10-17 clarification).
- D7 (commit body, answers "does the update commit body list these removals"): no. Retired removals are not local edits; the existing commit format is unchanged (`framework: update to release <sha> (N files)` plus the local-edit body only when local edits exist).
- D8 (fixture contract consequence): a stamped run with a nonempty candidate union walks to genesis, so every fixture `runRunner` call whose consumer tracks files outside the incoming tree must become `runRunnerWithGenesis(dir, args, pair.oldReleaseSha)` — the first published release is the fixture chain's genesis. Confirmed migration set: `retirement.fixtures.ts` (`ret/mine.md`), `ownership-files.fixtures.ts` (`shared/mine.ts`, `integrations/letters/x.md`, others in `MINE`), `literal-paths.fixtures.ts` (`fw1.txt`, `ab.md`), `install.fixtures.ts` / `root-lock.fixtures.ts` / `root-package-keep.fixtures.ts` (`.npmrc`), `consumer-path.fixtures.ts` r2-run block, `markerless-adopted-then-retired.fixtures.ts` and the flipped `markerless-pre-adoption-untouched.fixtures.ts` (post-adoption `runRunner(consumerDir, [r2])` calls now walk because leftover/sibling candidates exist). `test:factory-update` is the discovery oracle for any missed case; production consumers are unaffected because their chain reaches the real genesis.
- D9 (walk cost, answers the open perf question): no cap. The walk already exists for markerless adoption; stamped runs invoke it only when candidates exist, and `readShippedTuples` reads one `ls-tree` per first-parent commit. Implementation report records before/after wall time of one stamped fixture update with a candidate present.

## Interfaces

- `UpdatePlan` gains `unresolvedRetired: readonly string[]` (sorted).
- `readShippedTuples(incoming, genesis, paths)` — unchanged signature; called once with the union set whenever it is nonempty.
- `--check` gains lines `unresolved-retired: <path>` (after `local-edit:`, before `shared:`).
- No new commands, flags, env, or files outside the listed paths.

## Checklist — waves

Serial-solo: every unit shares `run-factory-update.ts` or test files in the same directory; one unit total.

### Wave 1 — U1: retired-removal rule (serial-solo, A implements)

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — D1, D2, D4, D5 (planner + preview + single provenance walk).
- `.claude/skills/admin-factory-update/test/retired-leftover.fixtures.ts` — new (criteria 1, 2, 5-issues).
- `.claude/skills/admin-factory-update/test/retired-unresolved.fixtures.ts` — new (criteria 3, 4, 5-shared, 7).
- `.claude/skills/admin-factory-update/test/markerless-pre-adoption-untouched.fixtures.ts` — flip expectations (criteria 1, 5-marker/issues), `Test-Change:` trailer citing #255.
- `.claude/skills/admin-factory-update/test/retirement.fixtures.ts`, `ownership-files.fixtures.ts`, `literal-paths.fixtures.ts`, `install.fixtures.ts`, `root-lock.fixtures.ts`, `root-package-keep.fixtures.ts`, `consumer-path.fixtures.ts`, `markerless-adopted-then-retired.fixtures.ts` — runner migration per D8, only where the consumer holds candidates (suite run confirms).
- `.claude/skills/admin-factory-update/SKILL.md` — `--check` bullet names `unresolved-retired:` lines.
- Shared test resources: none (fixtures run in `os.tmpdir()`).
- Prerequisites: none.

Docs: `SKILL.md` one line; no other agent or human doc states the old preview format or the adoption lock.

## Criterion proofs

| # | Proof test / command | Boundary | Before → after | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | `bun .claude/skills/admin-factory-update/test/markerless-pre-adoption-untouched.fixtures.ts` (flipped) + `retired-leftover.fixtures.ts` | real updater on cloned fixture consumer | `shared/legacy.md` tracked and shipped in R0, dropped in R1 → removed; `shared/mine.md` consumer-authored → intact | removal skipped on markerless adoption; consumer file deleted | minutes | any change to planUpdate/candidate code |
| 2 | `bun .claude/skills/admin-factory-update/test/retired-leftover.fixtures.ts` | real updater, `marker: R1`, incoming R1 | leftover present → removed on same-release rerun; second run prints `Already at ... nothing to do` with zero new commits | no-op guard swallowing the removal; non-idempotent rerun | minutes | same |
| 3 | `bun .claude/skills/admin-factory-update/test/retired-unresolved.fixtures.ts` | real updater | unmatched candidate (clean or dirty) → kept; `--check` prints `unresolved-retired:`; `--overwrite` exit 0, file kept | unmatched file removed; preview silent; `--overwrite` deletes it | minutes | same |
| 4 | `retired-unresolved.fixtures.ts` pair B | real updater | committed tuple matches shipped, worktree edited → `refusal: <path> dirty`, exit 1, tree unchanged | silent skip or silent removal of dirty file | minutes | same |
| 5 | `protected-paths.fixtures.ts` (existing, `.spec`/`issues`), flipped fixture (`issues/consumer-note.md` survives), `retired-leftover.fixtures.ts` (marker asserted each run), `retired-unresolved.fixtures.ts` (dropped `README.md` kept; `consumer-only/note.md` kept) | real updater | protected/shared/consumer-history paths → all intact | candidate set leaking past `isProtected`/`excluded` | minutes | same |
| 6 | `bun .claude/skills/admin-factory-update/test/retirement.fixtures.ts` + `lifecycle-edits.fixtures.ts` (existing, runner migration only) | real updater | installed-owned retired file: unedited removed, edited stops exit 2, `--overwrite` removes | regression of today's installed-owned behavior | minutes | same |
| 7 | `retired-unresolved.fixtures.ts` (`--check` run asserts `remove:` + `unresolved-retired:` lines and zero inventory change) + `check-output.fixtures.ts` (existing exact-line suite) | real updater `--check` | preview printed, `assertTreeUnchanged` | preview missing a planned removal or writing anyway | minutes | same |

Suite: `bun run test:factory-update` runs every fixture; `akrogon run-check --name cheap -- sh -c '...'` per repo `checks` runs the cheap gate before merge.

Red evidence (commit e81701704, tests only):

- `retired-leftover-red` exit 1: `leftover not removed by same-release update` — `check retired-leftover-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-retired-leftover-red-1792261226854-1602087.log`
- `retired-unresolved-red` exit 1: `check missing removal line` (`--check` printed only `shared:` lines) — `check retired-unresolved-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-retired-unresolved-red-1792261230117-1607248.log`
- `pre-adoption-flip-red` exit 1: `adoption did not remove retired shipped file` — `check pre-adoption-flip-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-clean/retired-file-removal/implementation/check-pre-adoption-flip-red-1792261230158-1607251.log`

## Notes for review

- Accepted cost per design: a consumer still using a verbatim retired file loses it; recoverable from git history and named removals in the preview.
- Standing limit: files dropped before the release genesis are unreachable (`stray-rule-loading` chart owns that space).
- A stamped consumer tracking extra files now walks release history whenever candidates exist (D8); fixtures must inject the chain's genesis, production already has it.
- No credentials, env values, or outside services are required; `akrogon status` shows no `Missing:` entries for this leaf.

## Implementation notes

- 2026-10-17 check.repair B: qualify retired candidates by published path membership before tuple matching, as brief What and design decision 1.1 require; D2/D4 omitted that condition (review-B F1).
