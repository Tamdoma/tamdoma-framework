# Brief: render-fixture-once

## What
Render tests that build the same upstream fixture network in every test build it once per file and copy it where a test mutates it. `record-expectations.ts` builds its fixture sites once per run instead of three times.

- `favicon-e2e.test.ts:88` (11 builds), `run-render-sites.test.ts:75` (7 builds), `operator-photos-e2e.test.ts:127` (4 builds) each build the 4-site upstream fixture per test (E load F1).
- `record-expectations.ts:430,533,677` calls `buildFixtureSites` from scratch for each of its three modes, and `test:renderer-expectations` runs it three times (E load R7).

## Why
Same build, same inputs, repeated 22 times per verify inside `test:render-satellite` (662 CPU-s) plus 3 times in `test:renderer-expectations` (13.6 CPU-s).

## Done-criteria
1. Each of the three test files builds the upstream fixture network at most once per run.
2. A test that mutates its fixture cannot change what another test in the same file sees: each file passes under `bun test --randomize` three runs in a row.
3. `test:renderer-expectations` keeps its three modes (default, old-pin, removed-module) and each still fails on its own break, with fixture sites built once per run.
4. The three test files together use less CPU than on main, and `test:renderer-expectations` no more than on main, measured with bash `time` in alternating main/head runs at the same load and recorded (operator measurement 2026-10-14: three files 64.4/51.6 main vs 45.4/44.6 head, expectations 14.4/13.8 main vs 14.0/14.3 head).
