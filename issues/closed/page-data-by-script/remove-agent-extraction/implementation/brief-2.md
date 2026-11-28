# Implementation brief 2: emdash `_approved/` strip-line migration (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/remove-agent-extraction-u2` (all reads/edits here only). Leaf branch base commit: `1977de2d90e481b02f133f42171f20ced49d4033`.

## 1. Goal

Remove the `_approved/` mirror layout from the `dev-build-emdash` skill's scripts and fixtures (leaf plan decision D1, criterion 1). The spine rewrite in the framework writes derived data at `src/data/pages/`, `src/data/shared/`, `src/data/<family>/` with no `_approved/` segment; every `_approved`-aware branch in emdash production scripts is dead code serving a deleted layout. The route-buckets test fixture currently stores family collections ONLY under `src/data/_approved/<family>/` — migrate the fixture layout to the spine target and strip the dead branches.

## 2. Numbered acceptance criteria

1. `rg '_approved'` has zero hits anywhere under `.claude/skills/dev-build-emdash/` — scripts, kit, test files, test helpers, fixture trees. (The only allowed `_approved` literal repo-wide is inside `.claude/hooks/tests/removal-pins.test.ts` and any underscore-skip fixture another unit may keep — never in this tree.)
2. The production strip lines are gone, with behavior for spine-layout inputs unchanged: `.claude/skills/dev-build-emdash/scripts/build-seed.ts` `dataFamily()` no longer special-cases `_approved` (line ~744 `if (parts[2] === "_approved") return parts[3] ?? null;`); `.claude/skills/dev-build-emdash/scripts/fill-local.ts` line ~502 `parts[0] === "_approved" ? parts[1] : parts[0` becomes plain `parts[0]`; `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` `isStorefrontDataFile()` line ~601 drops the `_approved` alternative. Grep the whole skill for further occurrences (comments mentioning `_approved` count as hits).
3. `test/fixture-root-routes/src/data/` after migration contains `products/`, `service_locations/`, `services/` beside the existing `pages/` and `shared/`, with the file contents byte-identical to what was under `_approved/` (pure move, no content edit), and the `_approved` directory is gone.
4. The test helper `copyFixture` in `.claude/skills/dev-build-emdash/test/helpers/` no longer performs any `_approved` copy/strip/migration step (find it; the plan notes "fixture copy step" — if copying is plain recursive already, this criterion is satisfied by the fixture move alone).
5. `test/route-buckets.test.ts` lines ~201-211: the synthetic page-map rows name `src/data/service_locations/bed-bugs-town.json` and `src/data/service_locations/termites-town.json` (no `_approved` segment), and the test still passes with the same assertions (SEED_VALIDATE_FAILED behavior preserved — the test proves validation of multi-hyphen slugs, not the mirror).
6. Any other test or fixture file in the emdash tree referencing `_approved` is migrated the same way; no assertion weakening — where an expectation string names a path, it names the spine-layout path after migration.
7. If `spine.test.ts` (the plan's named target) or any other emdash test contains a migration/copy step for `_approved`, it is removed or migrated; if spine.test.ts has no such step (verify — grep shows none), leave it untouched and say so in the report.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/remove-agent-extraction/implementation/scout-approved-readers.md` (read-only, outside your worktree).
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts`, `fill-local.ts`, `scripts/lib/route-families.ts`.
- `.claude/skills/dev-build-emdash/test/helpers/` (copyFixture and friends), `test/route-buckets.test.ts`, `test/served-rest-routes.test.ts`, `test/write-profile.test.ts` (consumers of fixture-root-routes).
- `.claude/skills/dev-build-emdash/test/fixture-root-routes/` tree.
- Pin file `.claude/hooks/tests/removal-pins.test.ts` (read-only green target).

## 4. Change list and needed interfaces

Owned paths: everything under `.claude/skills/dev-build-emdash/`. Nothing else. Do NOT edit: `dev-build-astro` tree, hooks tests other than none, blueprints, package.json, outcome-evaluator files (other units own these).

Chunks that must land first: none. Shared test resources: the emdash tests bind no fixed ports you share with other units; run them as-is.

Commit granularity: 1-3 commits. Any commit touching an existing test file (`test/*.test.ts`, fixture trees consumed as test input) carries a `Test-Change: <exact path> <source and reason>` trailer in the final trailer block, one per changed old test file, citing: "leaf remove-agent-extraction brief criterion N: `_approved` mirror layout deleted; fixture migrated to spine layout, no expectation weakened".

## 5. Do-not, reasons and exceptions

- Do not touch anything outside `.claude/skills/dev-build-emdash/` — other units own those paths; collisions break cherry-picks. Exception: none.
- Do not weaken assertions: a test that passed on base must pass after migration with equivalent meaning. Exception: an expectation string that literally names an `_approved` path changes to the spine path — that is the migration, not weakening.
- Do not keep "backward compatibility" for `_approved` inputs — the layout is deleted repo-wide; dead branches must go, not be guarded. Exception: none.
- Do not run `git stash` — shared across worktrees. Set work aside as a WIP commit, then before returning `git reset --soft 1977de2d90e481b02f133f42171f20ced49d4033` and recommit as your final commit(s). Exception: none.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.
- Some emdash tests are slow (served-page proofs spawn real builds). Run only the targeted ones named in section 7; if one of those is red on the BASE commit too (verify with a scratch copy of the base tree, second worktree or `git show`), report it as pre-existing red with evidence instead of repairing it — exception to the green requirement for that one test only.

Restating: exclusions prevent cross-unit collisions and hidden weakening; only A may authorize deviations.

## 6. Ordered steps

1. `rg '_approved' .claude/skills/dev-build-emdash/` — build the full hit list (scripts, tests, fixtures, comments).
2. Migrate the fixture tree: move `fixture-root-routes/src/data/_approved/{products,service_locations,services}` to `fixture-root-routes/src/data/`; remove the empty `_approved` dir. Use `git mv` so history follows.
3. Strip the dead branches in `build-seed.ts`, `fill-local.ts`, `lib/route-families.ts` and anywhere else the grep found (criterion 2); update comments that mention `_approved`.
4. Migrate `route-buckets.test.ts` page-map rows and any other test reference (criterion 5, 6); check `copyFixture` helpers (criterion 4).
5. Run targeted commands below; iterate.
6. Final `rg '_approved' .claude/skills/dev-build-emdash/` sweep — zero hits.
7. Commit(s), soft-reset squash if needed, report.

Advisory size: about 8-15 files, under 50 turns. Beyond that, return a mismatch with evidence.

## 7. Commands

Run via `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines:

```
akrogon run-check --name u2-route-buckets -- bun test --isolate .claude/skills/dev-build-emdash/test/route-buckets.test.ts
akrogon run-check --name u2-build-seed -- bun test --isolate .claude/skills/dev-build-emdash/test/build-seed.test.ts
akrogon run-check --name u2-pins -- bun test --isolate .claude/hooks/tests/removal-pins.test.ts
```

Pins that must flip green for you: the criterion-1 pin on emdash fixture trees (if present in the pin file). If `served-rest-routes.test.ts` or `write-profile.test.ts` consume the migrated fixture, also run `akrogon run-check --name u2-served-rest -- bun test --isolate .claude/skills/dev-build-emdash/test/served-rest-routes.test.ts` — check what consumes fixture-root-routes first (grep showed write-profile.test.ts:859 does) and include it. Skip playwright/e2e/live tests entirely.

## 8. Done-when, evidence and report

Done when: zero `_approved` hits in the skill tree, strip lines gone, targeted tests green (or pre-existing-red proven), pins flipped where you own them. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check-label log citations>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
