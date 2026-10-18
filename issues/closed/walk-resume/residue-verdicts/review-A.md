# Review A — residue-verdicts (check.review, initial)

- Base: `b800b5792` (`AKROGON_BASE`)
- Reviewed head: `c466b49e1` (plus red-test commit `22995a305`)
- Evidence: `verify leaf c466b49e1…: green` (implementation/check-cheap-1792265245786-1497598.log); leaf test file 9/9 green; 21 adjacent test files green per-file.
- Verdict: **fix**

## Fixes

### F1 — Retirement is not scoped to the phase entry: a run in a later walk/entry retires the previous walk's findings

- **Source (realistic):** `enterBlueprintChecked` (`hook-state-checkpoint.ts:757`) only prunes finished `skill_dispatches` records; `pending_verification_gates`, `triage_problems`, `gate_runs` and `attempt_records` all survive a blueprint switch or a phase re-entry (which stamps a new `phase_entered_at`). Then `recordGateRun`'s retire loop (`hook-state-tracking.ts`) retires any finding of the same skill+gate+phase whose `set_at <= run.at`. A walk-2 dispatch that runs gate `g` in phase `build` for the same units retires walk-1's still-blocking findings into history. Realistic trigger: enter blueprint B, run the same skill/gate/phase as a finding carried over from walk A — the carried finding silently dies.
- **Consequence today:** criterion 3 ("a finding … from one … phase entry or walk is never retired by a run of another") is violated; a blocking finding leaves the active set without its work ever running again. Old behavior deleted findings the same way (so no regression vs `clearGateFindings`), but the leaf's own criterion demands entry scoping, and the implementation stamps `entered_at` on every new run without ever using it to bound retirement. `set_at <= at` alone cannot express entry membership.
- **Criterion/gap:** brief criterion 3; design "same work = same walk, phase entry, skill, gate, unit"; plan D2 ("recording time (`set_at`) against the current phase entry").
- **Direction:** a run with a real `entered_at` should retire only findings whose `set_at >= entered_at` (same entry); runs with null/absent `entered_at` keep today's `set_at <= at` behavior. Orphan problems (no `set_at`) under a known entry have the same hole — choose and document their treatment (conservative: keep live).

### F2 — `hardBreakReplaced` ignores blueprint: a different walk's completed handoff replaces the break

- **Source (realistic):** `hardBreakReplaced` (residue-triage.ts) checks other-window candidates for `phase === fact.phase` and `skill === factSkill` (plus unit coverage), but never `handoff.blueprint === factHandoff.blueprint`. Two blueprint walks that share a phase name and skill — e.g. two runs of the same feature blueprint, or a phase named `build` in different blueprints — let walk B's completed attempt replace walk A's break. `recordSuperseded` right below compares `handoff.blueprint` explicitly; the same gate applies here and was missed.
- **Consequence today:** a hard break in walk A unblocks in walk B: criterion 3's "walk" leg and criterion 4's "for the same phase and skill" (read against design's same-work identity) both break. Also feeds F1-adjacent leaks through `problemBlocking` and `supersededWindows`.
- **Criterion/gap:** brief criterion 3; design "same workspace walk"; `recordSuperseded` precedent.
- **Direction:** when the fact handoff carries a blueprint, require the candidate handoff's blueprint to equal it.

### F3 — `uncoveredRequiredGates` picks one matching run before testing currency: a stale earlier run masks a current one

- **Source (realistic):** the new code does `Object.values(state.gate_runs).find(skill+gate+phase)` and then tests `entered_at`, `runArtifactsCurrent`, `buildCurrent` on that single hit (`advance-phase.ts:607-612`). Unit-scoped keys make multiple runs per (skill, gate, phase) possible — e.g. u1's run recorded with artifacts sha X, then u2's run recorded with artifacts sha Y after the artifact changed. If u1's (now-stale) entry was inserted first, `.find` returns it, currency fails, and the gate is reported missing while u2's current run exists. Insertion-order dependent, but a real two-dispatch flow produces it.
- **Consequence today:** phase close refuses naming a required gate that did run against the accepted revision — a false refusal (over-blocking, not a coverage demotion).
- **Criterion/gap:** plan D4 ("scans `gate_runs` values matching skill/gateId/phase") — the scan must consider every matching record, not the first.
- **Direction:** fold the whole predicate (entry + currency) into `.some(...)` / `.find(...)`.

### F4 — Two planned one-line edits never landed

- **Source (realistic):** (a) plan D8: the comment at `advance-phase.ts:211-215` still says the coverage rule "never consults acceptance" while `acceptedCoverageUnits` (`:393`) does exactly that — diff shows the comment unchanged. (b) plan checklist U2: `residue-triage.md` got the retired/history line but not the second planned line — "in a blueprint entry an acceptance with no entry stamp does not excuse" (D6). Both are planned doc steps left undone.
- **Consequence today:** a reader of `:215` still learns the wrong contract (acceptance never consulted); an operator reading `residue-triage.md` does not learn that `--entered-at null` answers void under a blueprint entry.
- **Criterion/gap:** plan D8 + U2 doc checklist; `residueDisposition` D6 behavior exists but is undocumented.

## Nits

- **N1 — `readBlockingProblems` exported but never called; `--print-report` inlines the filter.** One-liner dead API; either wire it into the report or drop it.
- **N2 — `breakHandoffUnitIds` re-implements `handoffUnitIds` (advance-phase) including the `work.items`→top-level→`inputs.unit_id` fallback chain.** Justified by the import cycle; flag for consolidation if a third copy appears.
- **N3 — `failGate` pushes a `produced` key even when `setPendingVerificationGate` returns `retired` (no problem written).** The key then fails every `residueDisposition` lookup, so a stale-suppressed finding still yields `GATE_FAILED` — same behavior as before, just noted.
- **N4 — Orphan checker problems with no evaluator binding and no pending entry stay live under unit-scoped runs.** Conservative (never wrongly retired); history may accumulate where legacy data lacks scope fields.
- **N5 — `pending.set_at > now` ties retirement to wall-clock; two runs recorded in the same ms with a finding stamped between them keep the finding.** Sub-ms, single-writer per gate; conservative direction.
- **N6 — `completeDispatch` `produced` includes config-shape keys (`config:<step>`) for binding-resolve failures.** `gateExcused` correctly treats them as non-problems; the `failedGate` lookup just yields `unknown` — equivalent message fidelity to the old `getPendingVerificationGate` read.
- **N7 — `runner-error` findings are not added to `produced`, so `failedGate`/`failedGateId` reads `unknown` instead of `runner-error`.** Message-fidelity nit on the runner-exception path only.
- **N8 — `attemptEvidenceClear` never counts unattributed checker problems (location is `checker:<gate>:<fid>`, never a log path).** A failed attempt whose only problem is an unattributed checker finding can read clear through zero attributed problems? No — `attributed.length === 0` → `false`, so it stays not-clear (conservative). Nit only for a dispatch-attributed checker problem on attempt W surviving retirement while W's leftover is accepted: the checker problem still attributes to W and blocks `attemptEvidenceClear`. Retired problems are excluded correctly.
- **N9 — `GateRun.entered_at === null` writes on direct-mode runs; `uncoveredRequiredGates` legacy branch reads `entered_at === undefined`.** Distinction preserved correctly; just noting null-vs-undefined is load-bearing in two reads.
- **N10 — `hardBreakReplaced` collects other-window candidates from `skill_dispatches` keys and `attempt_records.dispatch_id`; `phaseRecords` from `blueprintPhaseRecords` are not consulted.** `triageRefusals` callers pass records separately (`supersededWindows` covers the proven-complete path), so no gap found; noted for the next reader.

## Checks summary

- `akrogon verify` on head: green (log `implementation/check-cheap-1792265245786-1497598.log`).
- `bun test ./.claude/hooks/tests/residue-verdicts.test.ts`: 9/9 pass at head.
- Per-file regression: residue-disposition-branches, residue-gate-runner, residue-hard-break, phase-advance-decisions, residue-repair, residue-triage, phase-close-obligations, unit-outcome-spine, userprompt-deliverable-gate, close-attempt-records, dispatch-outcome, failure-path-close, retirement-dispatch, retirement-signals, hook-state, phase-advance-replays, stop-excluded-worker, deliverable-notice, check-residue-acceptance, check-residue-triage-proof — all green individually. Batched runs of multiple temp-root files fail on `AKROGON_BASE` too (pre-existing `beforeAll`/`afterAll` env pollution, not this diff).
- AREA.md sweep: no `AREA.md` in the diff; `docs/reference-index.md` unchanged and no changed paths touch it.
- Doc check: `residue-triage.md` partially updated (retirement line present, null-stamp line missing — F4b). No other docs name the changed contracts.
