# Intake: update-dropped-paths

## Scope

After `bun run framework:update` on a fresh main clone, paths the release drops (`RELEASE_DROPS`) are removed or listed, and `bun run hooks:typecheck` passes on the updated consumer. One chart, #1065 alone.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1065
- Operator: door message 2026-12-14 (switch-on)

## Source: Tamdoma/tamdoma-framework#1065

# hooks:typecheck fails after framework:update on a fresh main clone: release-dropped .claude/scoreboard (35 files) stays tracked and unlisted, bench-parallel.ts imports a stripped hooks/tests fixture

Source: Tamdoma/tamdoma-framework#1065
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1065

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

In a fresh consumer started from a clone of `main`, `bun run hooks:typecheck` fails after `bun run framework:update` to release `f8ffd00413ff90ab4597b9cde98c89275d51860b`, with one error:

```
.claude/scoreboard/bench-parallel.ts(33,8): error TS2307: Cannot find module '../hooks/tests/fixtures/client-voice-spine/scripts/capture-shared' or its corresponding type declarations.
```

After the update, HEAD still tracks 35 files under `.claude/scoreboard/`. `git ls-tree -r tamdomasource/release -- .claude/scoreboard` lists 0 files, so the release does not ship that folder. The same holds for `.claude/test-growth/url-indexing-quote-pair-hooks.md` and `.claude/hooks/tests/README.md`. The rest of `.claude/hooks/tests/` was removed. `bun run framework:update --check` lists none of these paths: there is no `remove:` and no `unresolved-retired:` line for them, and it exits 0. Before the update, `--check` printed 10 `unresolved-retired:` paths (e.g. `.claude/workflow/scripts/run-satellite-live-replay.ts`, `.claude/hooks/tests/manual-phase-close.test.ts`). Those were removed by hand, which left this single error.

## Location

Consumer framework update (`admin-factory-update`, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`), followed by `bun run hooks:typecheck` (`tsconfig.hooks.json` includes `.claude/scoreboard/**/*.ts`).

## Reproduction

1. Make a shallow clone of `Tamdoma/tamdoma-framework` `main` at `e47a8577eb` into a new project root, then run `bun install`.
2. Run `bun run framework:update`. Output: `Updated to f8ffd00413ff90ab4597b9cde98c89275d51860b (15174 files).` and exit 0.
3. Remove the 10 `unresolved-retired:` paths that `--check` listed and commit.
4. Run `bun run hooks:typecheck`. The single TS2307 above appears.
5. `git ls-tree -r --name-only HEAD -- .claude/scoreboard | wc -l` gives 35. The same command on `tamdomasource/release` gives 0.

Frequency: deterministic on this consumer.

## Expected behavior

After the update, the consumer tree matches the release for framework-owned paths. A path the release drops (`RELEASE_DROPS` in `release-build.ts`: `.claude/scoreboard`, `.claude/hooks/tests`, `.claude/test-growth`) is either removed or listed for the operator, and `bun run hooks:typecheck` passes on the release snapshot.

## Urgency

Low to medium. A fresh consumer's main verification command (`hooks:typecheck`, named in getting-started) fails right after the documented install and update, and the leftover dev files go unreported. Workaround: delete `.claude/scoreboard/`, `.claude/test-growth/` and `.claude/hooks/tests/README.md` by hand. That workaround is not verified here.

## Suspected cause

Supported hypothesis, agent's view. `release-build.ts` drops `.claude/scoreboard` and `.claude/hooks/tests` from the release. In `run-factory-update.ts` (around lines 1055–1110), HEAD paths outside the owned set become "retired candidates" and are resolved through shipped release tuples. On a markerless first update (`installedTree === null`), a path that never appeared in any release has no shipped tuple. It then seems to be kept without either a `remove:` or an `unresolved-retired:` line. This follows getting-started's documented install (git clone of the framework repo, then /admin-factory-update), which seeds the consumer with dev-only paths that no release ever shipped. `bench-parallel.ts` then fails the typecheck because its `../hooks/tests/fixtures/...` import was stripped by the same drop list.
Files read: `.claude/scoreboard/bench-parallel.ts` (lines 1–45), `tsconfig.hooks.json`, `.claude/skills/admin-factory-update/scripts/release-build.ts` (`RELEASE_DROPS`, `buildReleaseCommit`), `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (retired-candidate walk, `--check` output). These are the consumer's copies at release f8ffd004, not the destination source at main.
Not inspected: how `plan.unresolvedRetired` vs. silent keep is decided for paths with no shipped tuple. If those paths are deliberately classed as consumer-owned, the hypothesis would be wrong and the defect would instead be that `tsconfig.hooks.json` in the release still includes `.claude/scoreboard/**`. The `issues/` tree (about 8.4k tracked files also absent from the release) was kept too. That may be intended and is not claimed here.
Related reports: Tamdoma/tamdoma-framework#255 (closed; retired files left behind when migrating without an installed-release marker; same area, different case: never-shipped dev paths from a main clone), Tamdoma/tamdoma-framework#781 (closed; markerless first update behaviour). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-12-12 (none), "bench-parallel" (#1015, unrelated), "scoreboard markerless" (none), "fresh clone update" (#605, unrelated), "markerless first update" (limit 10).

## Source: operator door message 2026-12-14 (switch-on)

yes, chart both, full autopilot. Slot b: pi gpt astra 6.3 high effort. Akrogon next when you're done with each chart.

Earlier in the same door, 2026-12-14, scope every chart:

ok, make sure to run akrogon next when you're done with each chart and notify the w-framework watcher agent.

## Agent findings

none yet
