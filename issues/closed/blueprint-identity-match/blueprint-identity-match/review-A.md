# Review A: blueprint-identity-match

Base `4a579e31b` (origin/main at refresh), reviewed head `7c56ff0d0`.

## Verification evidence

- `check dc1-posttool-qualified-vs-bare: 0` — `implementation/check-dc1-posttool-qualified-vs-bare-1792696953391-2652760.log` (21 pass; qualified-vs-bare handoff advances `phase-a`→`phase-b`, unit records `complete`).
- `check dc2-handoff-route-identity: 0` — `implementation/check-dc2-handoff-route-identity-1792697020141-2685549.log` (19 pass; qualified, bare, repo-path equivalent pairs resolve; unresolvable stays `blueprint-mismatch`).
- `check dc2-resolver-identity: 0` — `implementation/check-dc2-resolver-identity-1792696957456-2658270.log` (113 pass; same pairs at `resolveDraftBlueprintContext`; unresolvable throws `Handoff blueprint mismatch`).
- `check dc3-validator-identity-guards: 0` — `implementation/check-dc3-validator-identity-guards-1792697029645-2688872.log` (289 pass). `check dc3-verification-gates: 0` — `implementation/check-dc3-verification-gates-1792697032821-2698961.log` (36 pass). `check dc3-batch-scripts: 0` — `implementation/check-dc3-batch-scripts-1792697072971-2735492.log` (45 pass).
- `check dc4-posttool-suites: 0` — `implementation/check-dc4-posttool-suites-1792697056431-2722208.log` (31 pass). `bun run hooks:typecheck` clean; `grep -rn 'blueprintNamesMatch\|blueprintFileKey' .claude/hooks --include='*.ts'` outside tests returns only `blueprint-resolution.ts`.
- `akrogon verify` on `7c56ff0d0`: green — `implementation/check-cheap-1792697122434-2760394.log`.
- One filtered run `bun test batch-scripts.test.ts -t "spawned validator honors"` failed (red log `check-dc3-batch-scripts-foreign-spec-1792697060189-2728893.log`) because the filter skipped the fixture-producing earlier test; the unfiltered file is green above. Not a defect, retained as its own log.

AREA.md path check: every name the three AREA.md files reference exists under its area directory (runtime artifacts like `.hook-state.json`, `unit-outcomes.json`, `run-ledger.json` are generated, not checked in). No documented behavior changed: the only doc-facing strings are the unchanged `handoff-blueprint-mismatch` / `blueprint-mismatch` / `Handoff blueprint mismatch` texts, and they still fire for different or unresolvable names (dc2/dc3 logs above).

## Verdict: fix

### Fix F1: state-name vs stored-handoff-name comparisons still diverge downstream of the unblock

Realistic source: batch-lane emits handoffs with `blueprint: <pkg>/<name>` (qualified, via `normalizeHandoffBlueprint`), and a real blueprint phase can be `checkpoint: true`. Before this diff every such dispatch ended `PROGRESSION_BLOCKED` at completion; now it records `completed_at` and progresses. The records' `handoff.blueprint` field keeps the qualified text, while every downstream filter below compares it to `resolution.blueprint` (the bare state name):

- `posttool-core.ts:475` `deleteBlueprintPhaseRecords(state, progression.blueprintName, departed.name)` — `progression.blueprintName` is `resolution.blueprint` (`posttool-core.ts:343`), so departing-phase records written from qualified handoffs are never deleted; `skill_dispatches` accumulates stale completed records.
- `hook-state-checkpoint.ts:392` `latestCompletedPhaseRecord(state, phaseResolution.blueprint, liveGate.phase)` — when the checkpoint command resolves the gate, `commitEntry` is null, `commitKey` is null and `resolveStepOutputs` never runs: the phase's commit candidates/provenance are silently skipped, and the same miss at `:402` leaves the phase's records in place.
- `hook-state-checkpoint.ts:319` `phaseResolution.blueprint !== liveGate.blueprint` — the gate was armed with `progression.blueprintName` (state name) so this one is consistent; not part of the defect.
- `hook-state-checkpoint.ts:947` (`reconcileChecked` fresh-entry guard) — `handoff.blueprint === blueprint` (state name) misses unfinished records filed under the qualified name, so `reconcile-phase` can enter a phase while an unfinished batch record still exists.
- `walk-receipt.ts:57` via `userprompt-controls.ts:107` (`latestCompletedPhaseDispatch(state, gate.blueprint, gate.phase)` where `gate.blueprint` is the state name) — on CONTINUE/CHANGES the deliverable check sees `latest === null` and only consults `openDeliverableProblems` without the dispatch's `log_path`, so a completed qualified-handoff dispatch's failed verification output is not re-attributed at the checkpoint prompt.

Consequence today: stale dispatch records, skipped step-commit provenance at checkpoints, a weakened reconcile guard, and a weakened deliverable refusal — each reachable now that criterion 1 lets the qualified form progress. Criterion 4 requires every hook comparison of a handoff's blueprint against the active workspace blueprint to use the one rule; these compare `record.handoff.blueprint` (handoff text) to a state-resolved name, so the criterion's intent is unmet. The plan's D11 flags this residual explicitly for review; review judges it a defect, not an exclusion, because the design's "owned surfaces" list names implementation loci, and the consequence is live.

Suggested shape (repair seat decides): apply `sameBlueprintIdentity` at the record-filter comparisons that pair a stored `handoff.blueprint` with a state-resolved name (`latestCompletedPhaseRecord`, `deleteBlueprintPhaseRecords`, `reconcileChecked`'s unfinished filter, `latestCompletedPhaseDispatch`), or normalize at write time; whichever removes the mixed-name comparison with the smallest diff.

### Nit N1: `residue-triage.ts:673` compares two handoff texts

`handoff.blueprint !== factHandoff.blueprint` compares the breaking record's handoff name with a same-window replacement's handoff name — not the state name, so outside the leaf's literal scope. It stays strict, so a replacement handoff naming the same blueprint in a different text form never proves coverage and the break stays live. Deferred: reaching it needs two handoffs for one window written in different name forms (a batch retry with a hand-edited or differently-normalized handoff), and no observed run produces that today. Promotes to a Fix if a same-window retry in the other name form is observed to leave a break live despite covering every unit.
