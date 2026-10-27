# Chart: framework

## Destination

A `bun test` run started from a framework package.json script never lets one test file's global stubs (fetch, Bun.spawn, Bun.sleep, module state) reach another test file, and a new multi-file script cannot quietly drop that isolation.

Route: direct (operator words 2026-10-27: "you fix it, slot b also checks the work")

## Forks taken

1. Mechanism and scope (A's pick, autopilot). Add `--isolate` to every `bun test` invocation in package.json scripts that is not already isolated, keeping paths, timeouts, wrappers, chains and worker counts unchanged. Accepted isolation per invocation: `--isolate`, or `--parallel[=N]` without `--no-isolate`. Rejected: bunfig key (Bun ignores it, probe in map-merged.md), launcher, preload restore, per-test fixes, adding `--parallel` everywhere. Reason: one flag removes the whole leak class at the boundary already present. Consultant: agrees (map-B D1, D2, D5).
2. Guard owner (A's pick, autopilot). One test in `.claude/hooks/tests/verify-aliases.test.ts` reads the live package.json and asserts every `bun test` invocation is isolated, reusing `bunTestInvocations`. It runs in hooks:selftest inside framework:verify:core. Rejected: contracts-verify finding (needs a second command parser and report wiring for the same invariant). Reason: smallest change, reuses the existing per-invocation parser, matches "read the source and assert the property". Consultant: listed it as the smaller alternative (map-B D3), no dissent.
3. Evidence (A's pick, autopilot). The guard test fails on main (58 unsafe scripts) and passes after. Guard cases: safe, unsafe, wrapped, chained (one safe call cannot hide an unsafe one), parallel, `--no-isolate`. Bun's isolation behavior is proven by the charting probe (map-merged.md Evidence), not a committed test. Changed suites run once after the fix, with any red file investigated alone. No rerun of the contaminated 60-minute emdash baseline (B rebuttal, adopted).

## Open forks

none

## Fog

- Runtime cost of per-file preload rerun on the slowest suites. Measured during implementation and recorded in direct/report.md.

## Off route

- Plans and reviews citing raw `bun test <dir>` instead of the package script: akrogon skill guidance, destination Tamdoma/akrogon, not this repo.
- Within-file leaks in `launch-sequence.test.ts` (later tests in the same file still see its stubs). Recorded, not widened.

## Pending steps

none

## Mode record

- mode autopilot on 2026-10-27T15:20Z, door pane wA:pMT, A session 69b6035c-9fff-4715-867c-95f1019a9cdc. Operator words: "chart the issue for framework here with slot b consultant on autopilot and manual mode (you fix it, slot b also checks the work)". Autopilot normally excludes the direct route. The operator named direct explicitly, so direct is taken on the operator's words, not A's pick.

## Direct attempt

- branch: bun-test-isolation
- worktree: /home/ivan/.akrogon/worktrees/framework/bun-test-isolation
- base: aac40283dedd0dc1d965e7de6b30d4ea018ca723
- head: pending
- rounds used / fix_rounds: 0 / 8
- push attempts: 0 / 2
- done: none
- not done: all
- trigger: none
- review files: none
- landed SHA: pending
