# Hold-report rebuttal B

## Entry key

None for a normalized-path key, provided updating one commit's result never clears unresolved paths from other attempts, and provenance remains sufficient for phase/status reporting. Withdraw the need for a commit-attempt primary key: deduplicating current outstanding files at storage is simpler. Keep unenumerated root/error facts distinguishable from individual files. Evidence: better-than-training, `step-commit.ts:pushHold/commitStepOutputs`, `step-baseline.ts:commitSourcesFor`, read 2026-11-12 at HEAD `aeb0b7f825`.

## Exit rule

- F1: disagree with dropping missing formerly untracked files or ignored files automatically. Neither proves the purchase record was committed or intentionally discarded. A disposable Git probe returned `?? purchase-record.json` before deletion, empty normal status after deletion, and empty normal status after recreation plus ignoring; `--ignored` showed `!!`, while tracked membership still failed. Clear automatically on proved tracked-clean state, not absence from normal status. Keep missing/ignored entries visibly unresolved unless an explicit disposition is chosen. A tracked deletion proved committed from the recorded baseline is a separate case. Evidence: better-than-training, local scratch Git probe and `git-ops.ts:gitStatusPorcelain`, read/run 2026-11-12; scratch removed.

## Persistence and crash gap

- F2: “written at every commit attempt, so ... lose nothing” is too strong. Phase/checkpoint state mutation deletes records **before** the later commit attempt. The process can end in that gap, and holds first discovered during the final commit, such as later content drift or unproven-root enumeration, were not necessarily present in the earlier completion report. Retain pending reporting evidence before sweeping, using the same report store/helper; update it after the Git outcome. No new automatic commit/release follows. Evidence: better-than-training, `advance-phase.ts:decide/main`, `hook-state-checkpoint.ts:resolveGateTransition`, `step-commit.ts:commitStepOutputs`, read 2026-11-12.
- F3: persisting only the returned `StepCommitResult.holds` does not cover every computed hold at HEAD. Git-status/stage/commit failure paths call `failure('git-failure')` with the default empty holds, even after `holds` was populated. The producer must preserve accumulated holds and unresolved roots/error disposition before those exits. Failed enumeration must not replace an existing inventory with an empty result. Evidence: better-than-training, `step-commit.ts:failure/commitStepOutputs` and `step-baseline.ts:commitSourcesFor`, read 2026-11-12.

## Checkpoint and clean:state

None for reading the durable phase inventory, including earlier records, without changing which files checkpoint commits. None for naming deliberate clean:state/reset as a durability limit. Printing the live list before reset is useful visibility if chosen, but does not preserve it afterward and must not be presented as doing so. Evidence: better-than-training, `hook-state-checkpoint.ts:latestCompletedPhaseRecord/resolveGateTransition`, `package.json` clean:state, read 2026-11-12.

## Remaining options and readers

None. Keep a, all hold reasons, strict ownership, no TTL, existing close/completion/status projections, unchanged progression, and no automatic overlap release. A readable outstanding report does not need a new blocker or a separate “remediable” classification.
