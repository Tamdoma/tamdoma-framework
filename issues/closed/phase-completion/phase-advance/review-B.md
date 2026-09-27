# Review B: phase-advance

Base: `d45be551a`. Reviewed head: `f77c0af99` (worktree clean, no peer review read).
Verdict: `fix` (2 findings, both criterion-14 replay gaps; no wrong behavior found).

## Verification evidence

- Reran nothing: no code changed since B's own green runs at this exact head during implement (`hooks:verify` exit 0, 1840 tests / 0 fail across 119 files; `hooks:typecheck` clean; `hooks:parity` 17/17; `contracts:verify` ok with only the pre-existing `test-audit-backlink-portfolio` warnings).
- Inspected the full diff (32 files, +4053/-311): checkpoint core, posttool check, completion evaluator, bind/registry, both CLIs end to end, guard, resolver, all docs, all three new test files plus updated fixtures.
- No `AREA.md` in the diff, so no area-path audit applies.
- Forbidden surface clean: no `run_id`/`attempt_id`/`lease_scoped`/`SubagentStart`/CLI session identity; `claimDispatch` and terminal predicates keep their shape; CLI evidence is hook state plus named files (no handoff-dir scan, no log reparse).
- Checksums: diff touches only this leaf's hook entries (`batch-lane-fixtures` line is a trailing-comma artifact, hash unchanged); recomputed 7 entries with the exported `generateChecksum`, all current.
- Live-flow spot checks: pretool admission always carries the Skill call's `tool_use_id` (fixtures agree, capture showed no drift), so the strict bind identity match cannot false-reject; the admission throw surfaces through pretool's ERROR catch as a refusal naming handoff plus record; legacy `advancePhase` wrappers have no production callers left.
- Doc sweep: every remaining "auto-advance" sentence (`phase-lifecycle.md`, `verification.md`, mini-blueprint pages, verification-gates) stays true at its abstraction level for ordinary phases; no page instructs a counter hand-edit anymore. No documented behavior changed without a matching doc edit.

## Findings

### F1 (Fix, criterion 14): dual-flag gate has no committed replay

Criterion 14 requires: "A gate carrying both `repairs_with` and `parallelizable` is refused with full coverage and no accepted envelope, and with an accepted envelope and incomplete coverage." No blueprint fixture in the suite combines both flags, so the `decide()` dual branches (the `also parallelizable: pass --manifest` refusal and the combined manifest-plus-gate path) have zero committed coverage; only manual brief-5 probes exercise them. Add both replays through the real CLI on a temp repo.

### F2 (Fix, criterion 14): pending-gate close refusal has no committed replay

Criterion 14 lists "a pending gate" among close refusals. The suite asserts `pending_verification_gate` only hook-side (`phase-advance-replays.test.ts:1127`); no test attempts `advance-phase` close with a pending gate for the phase, so the `pendingRefusals` gate branch is unasserted. Note for repair: category checks precede pending checks in `decide()`, so the test must use a `parallelizable` (or `repairs_with`) phase to reach the pending-gate refusal.

### N1 (Nit): R4 single-dispatch half is not one end-to-end test

Criterion 14 describes three completions on a declared single-dispatch phase (first advances, late two advance nothing). Each mechanic is covered separately (`posttool-progression` passing advance, `r1` stale refusal), but no single test runs the choreography. Cheap to add alongside F1/F2.

### N2 (Nit): TTL-old success half is not one end-to-end test

Criterion 14 wants TTL-old completed generation plus superseding repair to still close. Survival past TTL is proven (`registry: expired unfinished`, 90-day aging) and the close reads no record age, but no test closes successfully with TTL-old records. Cheap to add alongside F1/F2.

### N3 (Nit): `enter-blueprint --at` with a missing value silently means index 0

`advance-phase --from` without a value throws usage (exit 2), but `enter-blueprint --at` as the last argv falls through to `null` and enters at index 0. A user typo should exit 2, not silently pick the first phase.

### N4 (Nit): `parallel-worker-done` text still says "advances the phase"

`posttool-core.ts:491` tells the orchestrator it "advances the phase when all units are complete" while the sibling `repairs-gate-pending` line names the `advance-phase --from` close command. Update the former to name the command for consistency with the docs.

## Tests vs criteria

Replays cover R1-R3, restart trio, 9 of 11 close refusals, registry overlap/expiry/deletion, single-flag gates, effort pair, both races, selection/edits, cohort pair, bind trio, and bindings/entry-phases — all through real entry points on temp repos with state/record/exit-code assertions, no mocks of units under test, no prose assertions beyond literal commands and fixed references. Gaps are F1, F2, N1, N2 above. The capture run is credible (`claude --version` 2.1.280, per-fixture match table, no drift, `main-edit.json` added).

## Open limitations carried

Bash-write bypass, single-dispatch first-completion advance, close trusts its input bytes, repairs-dir lookup ceiling, null time fields omitted from the refusal INFO, held stop left pending on rejected bind, prune exemption when the phase is indeterminable — all stated in the report and accurate.
