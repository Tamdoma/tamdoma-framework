# Intake: hook-test-consolidation

## Scope
Reshape .claude/hooks/tests/ so each source module has one owner test file on the shared harness, remove dead and orphan tests, fix state-leak failures, rewire hooks:selftest and its list assertions, and record the rule in hook docs. One issue, several leaves, blocked by handoff-contract-slim.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#3
- Operator: 2026-09-12 chart-issues invocation ("latest issue pulled from github about testing", slot B named as pane wA:pE)

## Source: Tamdoma/tamdoma-framework#3
# Consolidate the hook test suite by module and drop dead tests

Source: Tamdoma/tamdoma-framework#3
URL: https://github.com/Tamdoma/tamdoma-framework/issues/3

## Problem

The hook test suite under `.claude/hooks/tests/` has grown by accretion. It is not slow (full run is about 35 s), but its shape makes every contract change expensive and gives agents false failures to triage.

Measured on main (64b8d2284), full run in a scratch clone:

| metric | value |
|---|---|
| test files | 118 |
| test lines | 33,230 (source is 29,057) |
| full run | 35 s, 107 files under 1 s |
| failing on main today | 5 files |
| not run by any npm script | 11 files |
| files with a hand-rolled `test()` runner | 19 |
| files that spawn a bun process per case | 22 |

Findings:

1. Tests are organized by feature history, not by module. Fourteen files exercise `validateHandoffSchema`. The handoff-contract-slim leaf changed one contract and had to touch 20+ test files.
2. Five files fail on main: `test-clause-splitting` imports a function that no longer exists; `test-checkpoint-gate`, `test-git-messages`, `test-git-signal-queue` leak hook state between cases; `test-checkpoint-gate-integration` spawns the real posttool hook with `cwd` = the checkout, which commits and merges the live tree (fixed separately by making the sandbox preload disable git automation).
3. Eleven files are not wired into any npm script: `test-checkpoint-gate-integration`, `test-checkpoint-gate`, `test-clause-splitting`, `test-gates-integration`, `test-handoff-schema-blueprint-variant`, `test-lock-ownership`, `test-paragraph-rhythm`, `test-parallel-tracker`, `test-satellite-token-edge-registration`, `test-satellite-token-location-gate`, `test-satellite-token-output-contract`. They run only when an agent runs the whole folder.
4. Nineteen files define their own `test()` and asserts instead of `harness/`, which is why state leaks and harness fixes do not propagate.

## Scope

- Delete the 5 failing files and the other 6 orphans after one pass confirming each is not the only live coverage of something. Move any unique case into the module test that owns it.
- Consolidate by source module: one test file per module under test, shared harness only. Start with the 14 handoff-schema files, then the 9 browser and 7 satellite files.
- Add the rule to the hook test docs: one test file per source module, shared harness only, never spawn the real hooks against `cwd`.
- Keep `hooks:parity`, `hooks:selftest` and `contracts:verify` green and update their file lists.

## Out of scope

Changing what the hooks do. Any behavior change found while consolidating is its own issue.

## Not before

handoff-contract-slim has merged. It rewrites the same test files.

## Agent findings
See slots/map-merged.md for the verified territory map with A/B attribution.
