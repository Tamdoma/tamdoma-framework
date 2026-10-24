# Review A: withdrawn-offer-signal

- Base: `bdf91be0b4c964dd0c7f4898ad64e9e122c4e5d3`
- Reviewed head: `ff9c9a8ea9430bdcd39b21171804b97150d99f74`
- Diff: 2 files — `.claude/hooks/infrastructure/effort-evidence.ts` (+14/−9), `.claude/hooks/tests/fork-terminal-stop.test.ts` (+231/−4). No `issues/` files on the branch. `Test-Change:` trailer present on the test commit.
- Debate `no`: no positions/rebuttals expected or present.

## Evidence

- `akrogon verify` on head: green (report cites `check-cheap-1792600101549-3153208.log`).
- Criterion proofs rerun on head `ff9c9a8ea`: c1/c2/c3 each pass via `akrogon run-check` (logs check-c1-…3151520, check-c2-…3151591, check-c3-…3151668); whole file 25/25 (check-suite-…3151872); typecheck exit 0.
- Red-at-base runs recorded on the test commit `628bf00b6` before the fix: c1 `suspended` vs `completed`; c2 `offered` vs `not-offered`; c3 child re-stop `suspended` vs `terminal` — each red for the intended cause.

## Findings against criteria

1. Criterion 1 — held: p11 variant add+remove replays through `expectNotOfferedP11`; final stop `completed`, frozen `offer.state 'not-offered'`, parent counts the child's terminal verdict via `child-not-terminal` resolution.
2. Criterion 2 — held, all five sub-cases named in the brief are asserted on `resolveHandbackOffer` directly: order both directions, both-names `offered`, foreign attribution `unknown`, malformed/other-only `removedNames` no-op. The unattributed-removal `unknown` rides the existing attribution check — verified live at `resolveHandbackOffer` (signal branch runs before the attribution gate).
3. Criterion 3 — held: add-only transcripts reproduce the pre-fix `offered` freeze honestly (a stopped transcript never shrinks, so the corrected code resolves the same value the old code froze); the spawned real `recheck-completion.ts` exits 1 `unresolved` with unchanged ledgers; bottom-up new stops close the dispatch through `handleSubagentStop` under both parent recoveries (A own handback, B own withdrawal). This satisfies the criterion's "normal stop path" alternative; the recheck path is only reachable when completion is still pending, which this scenario's second parent stop forecloses.
4. Design exclusions respected: no frozen re-resolution, no ledger rewrite, no version stamp, no distinct `detail` text — `replaySuspended`, `evaluateAgentStopBefore`, `recordAgentStop`, `handleSubagentStop` all unchanged.
5. Docs: `.claude/hooks/AREA.md:18` says the obligation "is read from the worker transcript's offer evidence (`resolveHandbackOffer`)" — still true; the removal is offer evidence. No other doc names the signal list. `src/test-files.ts` rule satisfied by the trailer.

## Nits

- N1 — Frozen-event fidelity is checked on three fields only: `eventSummary` maps `kind`, `outcome`, `offer.state`; `at`, `message`, and `stop_event_index` are outside the `toEqual` comparison, so a hypothetical rewrite of those fields would pass criterion 3's "no earlier stop event is rewritten". Deferred: no code path today mutates recorded events (`replaySuspended` and `recordAgentStop` only append), so there is no realistic defect to block on. Promote to a Fix if an event-field mutation path appears.

## Fixes

None.

## Operator actions

None. No env names, no grants needed; `akrogon status` shows `env_names: []`.

## Verdict

`nits` — implementation matches locked bindings 1a/2a, all criteria proven green on head, verify green; one deferred coverage nit.
