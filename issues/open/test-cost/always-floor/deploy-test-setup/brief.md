# Brief: deploy-test-setup

## What
Rework test:cf-workers-deploy setup and capture so per-test server, build and capture work is done once per file where cases share it, keeping one real integration case per distinct behavior.

## Why
test:cf-workers-deploy takes 218-227 s on every leaf check, ~30% of it; dozens of cases take 5-15 s each from repeated setup (deploy-core.test.ts:7397-7417; forks/always-floor.md Findings).

## Blocked by
shared-test-browser: consumes its shared capture API (B,C).

## Done-criteria
1. test:cf-workers-deploy keeps covering every behavior it covered before, each named in the report with the case that proves it.
2. Cases sharing identical immutable inputs no longer repeat that server, build or capture setup; the report gives base and head lane timings with command, revisions and load conditions (B).
3. The `test_changed` and `cheap` checks pass.
