# Chart: hook-test-consolidation

## Destination
`.claude/hooks/tests/` holds one test file per hook source module, all on `harness/`, no file spawns the real hooks against the checkout cwd, every file is wired into `hooks:selftest`, and `hooks:parity`, `hooks:selftest`, `contracts:verify` are green. Rule recorded in `.claude/hooks/AREA.md`. Runner is bun:test.

## Decisions So Far
- [Module granularity](decisions/module-granularity.md): one test file per hook source file, named `<module>.test.ts`
- [Runner and harness contract](decisions/runner-contract.md): bun:test with `--isolate`, root bunfig preload, harness and `&&` chain removed
- [Orphan and failing-file disposition](decisions/orphan-disposition.md): audit each of 15, delete dead, fold unique, wire sole-coverage, delete `hooks:test-git`
- [State-leak reset mechanism](decisions/state-leak-reset.md): opt-in `resetHookState()` for intra-file cases
- [Split and sequencing](decisions/split-and-sequencing.md): one issue, prune-and-runner leaf first, area leaves in parallel behind it, all blocked by handoff-contract-slim

## Open Decisions
(none)

## Not Yet Specified
- Routing the 18 to 25 spawn-per-case files through `harness/run-hook.ts`: run-hook serves 4 files today and its contract may not fit the large spawn files. Needs a measured fit before it can be a question.

## Out Of Scope
- Changing hook behavior (seed).
- Merging `fixtures/` and `harness/fixtures/`: no reported pain.
- LESSONS.md conflict markers on main: grounding gap, not this issue.

## Territory map
See slots/map-merged.md.

Handed off 2026-09-12
