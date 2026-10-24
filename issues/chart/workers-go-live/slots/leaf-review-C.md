# Leaf review: workers-go-live (slot C)

Against origin/main ff9c9a8ea, 2026-10-21.

## sitemap-root-alias

none

## go-live-preflight

- Design test guidance misses two harness changes the criteria need, so criteria 2 and 4 cannot pass against the current shared fixtures as described. (a) The EmDash go-live fixture seeds `.build-published.json` and never commits anything: criterion 2 requires a git-committed `src/emdash/csp-policy.json`, and criterion 3 makes every existing `emdash go-live` test halt in preflight until `prepareEmdashGoLiveFixture` creates a real git HEAD carrying that file. Evidence: test file `prepareEmdashGoLiveFixture` ends in `writePublishedBuildIdentity(fixture)`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:6815`; `createFixture` does no git init, `:846`. (b) The shared Wrangler shim prints nothing (`#!/bin/sh\nexit 0`, `:852`), so criterion 4's version check in every mode halts `WRANGLER_VERSION_MISMATCH` on every static `config_declared` dry run, even with smoke and identity seeded, until the shim prints the pinned version. The design's Standing design section names only smoke and identity seeding. Say both harness changes are in-leaf, in `createFixture` / `prepareEmdashGoLiveFixture`, or the implementer must guess whether editing shared helpers used by the whole suite is in scope.
- Criterion 4's EmDash halts are unqualified, but today they only fire inside the `config_declared` plus `emdash` attach branch (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:3874`). Read literally, the brief moves `production_trigger_uuid`, `d1_database_id` and `session_kv_id` presence to preflight for every EmDash `go_live` including `api_preserved`, which never reaches `attachEmdashGoLiveConfig` today. That is a new halt, not a move. The static Wrangler check in the same criterion is qualified to `config_declared`; the EmDash checks need the matching branch condition stated, or a sentence saying the widening is intended.
